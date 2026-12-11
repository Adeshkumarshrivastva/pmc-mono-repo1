import { prisma } from '../../lib/db';
import dayjs from '../../lib/dayjs';
import { razorpayInstance } from '../../lib/razorpay';
import { handlePostBooking } from '../../lib/post-booking';
import { createLogger } from '../../lib/logger';
import { getErrorMessage } from '../../lib/utils';
const logger = createLogger('booking-service');
export async function createBooking(c, input) {
    const userId = c.var.user?.id;
    if (!userId) {
        return c.json({ error: 'Missing userId' }, 400);
    }
    const user = await prisma.user.findUnique({
        where: {
            id: userId,
        },
    });
    if (!user) {
        return c.json({ error: 'User not found' }, 404);
    }
    const expert = await prisma.expert.findFirst({
        where: {
            id: input.expertId,
            isDeleted: false,
        },
        select: {
            id: true,
            userId: true,
        },
    });
    if (!expert) {
        return c.json({ error: 'Expert not found' }, 404);
    }
    if (user.role !== 'PATIENT') {
        return c.json({ error: 'Only patients can book services' }, 403);
    }
    const service = await prisma.service.findUnique({
        where: {
            id: input.serviceId,
        },
    });
    if (!service) {
        return c.json({ error: 'Service not found' }, 404);
    }
    if (service.expertId !== expert.id) {
        return c.json({ error: 'Service does not belong to the provided expert' }, 409);
    }
    let patient = await prisma.patient.findFirst({
        where: {
            userId: user.id,
        },
    });
    if (!patient) {
        patient = await prisma.patient.create({
            data: {
                userId: user.id,
                name: input.patientName,
                email: input.patientEmail,
                phoneNumber: user.phoneNumber,
            },
        });
    }
    if (patient.name !== input.patientName || patient.email !== input.patientEmail) {
        await prisma.patient.update({
            where: {
                id: patient.id,
            },
            data: {
                name: input.patientName,
                email: input.patientEmail,
            },
        });
    }
    const startDateTime = new Date(input.startDateTime);
    const endDateTime = dayjs(startDateTime).add(service.durationInMinutes, 'minutes').toDate();
    // Availability/conflict checks (past date, expert hours, blocked dates, overlapping
    // bookings) disabled at the user's explicit request: any patient can book any slot.
    let servicePrice = service.price;
    if (service.additionalCharges && service.additionalCharges.length > 0) {
        const startMinutes = startDateTime.getUTCHours() * 60 + startDateTime.getUTCMinutes();
        const applicableCharges = service.additionalCharges.filter((ac) => {
            const chargeStart = new Date(ac.startTime);
            const chargeEnd = new Date(ac.endTime);
            const chargeStartMinutes = chargeStart.getUTCHours() * 60 + chargeStart.getUTCMinutes();
            const chargeEndMinutes = chargeEnd.getUTCHours() * 60 + chargeEnd.getUTCMinutes();
            return startMinutes >= chargeStartMinutes && startMinutes < chargeEndMinutes;
        });
        const additionalAmount = applicableCharges.reduce((sum, charge) => sum + charge.price, 0);
        servicePrice += additionalAmount;
    }
    try {
        const result = await prisma.$transaction(async (tx) => {
            const draftBooking = await tx.booking.create({
                data: {
                    status: 'DRAFT',
                    startDateTime: input.startDateTime,
                    endDateTime: endDateTime,
                    expertId: expert.id,
                    patientId: patient.id,
                    patientName: input.patientName,
                    patientEmail: input.patientEmail,
                    serviceId: service.id,
                    serviceName: service.name,
                    servicePrice: servicePrice,
                    serviceDurationInMinutes: service.durationInMinutes,
                    serviceBufferTimeAfterInMinutes: service.bufferTimeAfterInMinutes,
                    serviceBufferTimeBeforeInMinutes: service.bufferTimeBeforeInMinutes,
                    serviceCurrency: service.currency,
                    preBookingQnA: input.prebookingQnA,
                    mode: input.mode,
                    inPersonLocation: input.mode === 'IN_PERSON' ? service.inPersonLocation : null,
                },
            });
            const pendingPayment = await tx.payment.create({
                data: {
                    status: 'PENDING',
                    expertId: expert.id,
                    patientId: patient.id,
                    serviceId: service.id,
                    serviceName: service.name,
                    serviceCurrency: service.currency,
                    servicePrice: servicePrice,
                    bookingId: draftBooking.id,
                    paymentMode: service.paymentMode,
                    // TODO: Later, we will take the partial payment amount as input from the patient
                    amountPaid: servicePrice,
                    isPartialPayment: false,
                    amountCurrency: 'INR',
                },
            });
            return { draftBooking, pendingPayment };
        });
        if (service.paymentMode === 'ONLINE') {
            const razorpayOrder = await razorpayInstance.orders.create({
                amount: result.pendingPayment.amountPaid * 100,
                currency: result.pendingPayment.serviceCurrency,
                notes: {
                    bookingId: result.draftBooking.id,
                    serviceId: service.id,
                    serviceName: service.name,
                    servicePrice: service.price,
                    expertId: expert.id,
                    patientId: patient.id,
                    paymentId: result.pendingPayment.id,
                    bookingMode: input.mode,
                },
            });
            await prisma.payment.update({
                where: {
                    id: result.pendingPayment.id,
                },
                data: {
                    razorpayOrderId: razorpayOrder.id,
                },
            });
            return c.json({
                success: true,
                bookingId: result.draftBooking.id,
                paymentMode: 'ONLINE',
                razorpayOrder: razorpayOrder,
            });
        }
        else {
            const bookingWithRelations = await prisma.booking.findUnique({
                where: { id: result.draftBooking.id },
                include: {
                    expert: {
                        include: {
                            user: true,
                        },
                    },
                    patient: {
                        include: {
                            user: true,
                        },
                    },
                    service: true,
                },
            });
            if (!bookingWithRelations) {
                return c.json({ error: 'Booking not found after creation' }, 500);
            }
            const { googleCalendarEvent } = await handlePostBooking({
                booking: bookingWithRelations,
                orderId: null, // No Razorpay order for offline payments
            });
            await prisma.booking.update({
                where: {
                    id: result.draftBooking.id,
                },
                data: {
                    status: 'BOOKED',
                    virtualLocation: bookingWithRelations.mode === 'VIRTUAL' && googleCalendarEvent?.meetLink
                        ? {
                            type: 'google_meet',
                            meetLink: googleCalendarEvent.meetLink,
                        }
                        : null,
                    calendarEventId: googleCalendarEvent?.eventId ?? null,
                },
            });
            return c.json({
                success: true,
                bookingId: result.draftBooking.id,
                paymentMode: service.paymentMode,
                razorpayOrder: null,
            });
        }
    }
    catch (error) {
        logger.error(`Failed to create booking: ${getErrorMessage(error)}`);
        return c.json({ error: 'Failed to create booking' }, 500);
    }
}
export async function getAllBookings(c) {
    const page = Number(c.req.query('page') || '1');
    const pageSize = Number(c.req.query('pageSize') || '10');
    const period = c.req.query('period') || 'upcoming';
    const skip = (page - 1) * pageSize;
    const now = new Date();
    const periodFilter = period === 'upcoming'
        ? {
            OR: [
                { startDateTime: { gte: now } },
                // currently ongoing bookings
                { startDateTime: { lt: now }, endDateTime: { gt: now } },
            ],
        }
        : {
            startDateTime: {
                lt: now,
            },
        };
    const [bookings, total] = await Promise.all([
        prisma.booking.findMany({
            where: periodFilter,
            skip,
            take: pageSize,
            orderBy: {
                createdAt: 'desc',
            },
            include: {
                expert: {
                    include: {
                        user: {
                            select: {
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
                patient: {
                    include: {
                        user: {
                            select: {
                                name: true,
                                email: true,
                                phoneNumber: true,
                            },
                        },
                    },
                },
                service: {
                    select: {
                        name: true,
                        price: true,
                        currency: true,
                    },
                },
            },
        }),
        prisma.booking.count({
            where: periodFilter,
        }),
    ]);
    return c.json({
        data: bookings,
        pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
        },
    });
}
export async function getBookingStats(c) {
    const now = dayjs().toDate();
    const allBookingsQuery = prisma.booking.count();
    const upcomingBookingsQuery = prisma.booking.count({
        where: {
            status: 'BOOKED',
            OR: [
                { startDateTime: { gte: now } },
                // currently ongoing bookings
                { startDateTime: { lt: now }, endDateTime: { gt: now } },
            ],
        },
    });
    const completedBookingsQuery = prisma.booking.count({
        where: {
            status: 'COMPLETED',
        },
    });
    const cancelledBookingsQuery = prisma.booking.count({
        where: {
            status: 'CANCELLED',
        },
    });
    const stats = await Promise.all([
        allBookingsQuery,
        upcomingBookingsQuery,
        completedBookingsQuery,
        cancelledBookingsQuery,
    ]);
    return c.json(stats);
}
export async function getBookingWithPayments(c, bookingId) {
    const booking = await prisma.booking.findUnique({
        where: {
            id: bookingId,
        },
        include: {
            payments: true,
            expert: {
                include: { user: true },
            },
            patient: {
                include: { user: true },
            },
            service: true,
        },
    });
    if (!booking) {
        return c.json({ error: 'Booking not found' }, 404);
    }
    return c.json({ success: true, booking });
}
