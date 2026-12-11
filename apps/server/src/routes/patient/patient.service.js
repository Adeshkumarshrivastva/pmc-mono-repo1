import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { render } from '@react-email/render';
import { prisma } from '../../lib/db';
import dayjs from '../../lib/dayjs';
import TrialSessionEmail from '../../emails/trial-session-email';
import { config } from '../../config';
import { createLogger } from '../../lib/logger';
import { getErrorMessage } from '../../lib/utils';
const sesClient = new SESv2Client();
const logger = createLogger('trial-session-email');
export async function getPatients(c) {
    const page = Number(c.req.query('page') || '1');
    const pageSize = Number(c.req.query('pageSize') || '10');
    const filter = c.req.query('filter');
    const skip = (page - 1) * pageSize;
    const whereClause = {};
    if (filter) {
        const now = dayjs();
        let startDate;
        if (filter === 'day') {
            startDate = now.startOf('day').toDate();
        }
        else if (filter === 'week') {
            startDate = now.subtract(7, 'days').startOf('day').toDate();
        }
        else if (filter === 'month') {
            startDate = now.subtract(30, 'days').startOf('day').toDate();
        }
        else {
            startDate = new Date(0);
        }
        whereClause.createdAt = { gte: startDate };
    }
    const [patients, total] = await Promise.all([
        prisma.patient.findMany({
            where: whereClause,
            skip,
            take: pageSize,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: {
                        id: true,
                        phoneNumber: true,
                    },
                },
            },
        }),
        prisma.patient.count({ where: whereClause }),
    ]);
    return c.json({ patients, total });
}
export async function getPatientByUserId(c) {
    const patient = await prisma.patient.findUnique({
        where: { userId: c.get('user')?.id },
    });
    return c.json(patient);
}
export async function updatePatientByUserId(c, input) {
    const userId = c.get('user')?.id;
    if (!userId) {
        return c.json({ error: 'Unauthorized' }, 401);
    }
    const patient = await prisma.patient.update({
        where: { userId },
        data: {
            name: input.name,
            email: input.email || null,
            phoneNumber: input.phoneNumber,
            timezone: input.timezone,
        },
    });
    return c.json(patient);
}
export async function getPatientBookings(c, input) {
    try {
        const userId = c.var.user?.id;
        if (!userId) {
            return c.json({ error: 'Missing userId' }, 400);
        }
        const patient = await prisma.patient.findUnique({
            where: { userId },
            select: { id: true },
        });
        if (!patient) {
            return c.json({ error: 'Patient profile not found' }, 404);
        }
        const bookingsWhereInput = {
            patientId: patient.id,
        };
        const now = dayjs().toDate();
        if (input.period === 'upcoming') {
            bookingsWhereInput.OR = [
                { startDateTime: { gte: now } },
                { startDateTime: { lt: now }, endDateTime: { gt: now } },
            ];
        }
        else if (input.period === 'past') {
            bookingsWhereInput.endDateTime = { lt: now };
        }
        else if (input.period === 'fixed') {
            bookingsWhereInput.startDateTime = { gte: input.startDate };
            bookingsWhereInput.endDateTime = { lte: input.endDate };
        }
        const bookings = await prisma.booking.findMany({
            where: bookingsWhereInput,
            include: {
                expert: { include: { user: true } },
                prescription: true,
                payments: true,
            },
            orderBy: input.period === 'past' ? { endDateTime: 'desc' } : { startDateTime: 'asc' },
        });
        return c.json({ success: true, bookings });
    }
    catch {
        return c.json({ error: 'Failed to fetch booking' }, 500);
    }
}
export async function getPatientDashboard(c) {
    try {
        const userId = c.var.user?.id;
        if (!userId) {
            return c.json({ error: 'Missing userId' }, 400);
        }
        const patient = await prisma.patient.findUnique({
            where: { userId },
            select: {
                id: true,
                name: true,
                email: true,
                phoneNumber: true,
                timezone: true,
            },
        });
        if (!patient) {
            return c.json({ error: 'Patient profile not found' }, 404);
        }
        const now = dayjs().toDate();
        const [totalBookings, upcomingBookings, completedBookings, recentBookings] = await Promise.all([
            prisma.booking.count({ where: { patientId: patient.id } }),
            prisma.booking.findMany({
                where: {
                    patientId: patient.id,
                    OR: [{ startDateTime: { gte: now } }, { startDateTime: { lt: now }, endDateTime: { gt: now } }],
                },
                include: {
                    expert: { include: { user: true } },
                    service: true,
                },
                orderBy: { startDateTime: 'asc' },
                take: 3,
            }),
            prisma.booking.count({
                where: { patientId: patient.id, status: 'COMPLETED' },
            }),
            prisma.booking.findMany({
                where: { patientId: patient.id },
                include: {
                    expert: { include: { user: true } },
                    service: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 5,
            }),
        ]);
        return c.json({
            success: true,
            patient,
            stats: {
                totalBookings,
                upcomingBookingsCount: upcomingBookings.length,
                completedBookings,
            },
            upcomingBookings,
            recentBookings,
        });
    }
    catch {
        return c.json({ error: 'Failed to fetch dashboard data' }, 500);
    }
}
export async function sendTrialSessionEmail(c, input) {
    try {
        const htmlContent = await render(TrialSessionEmail({ input }));
        await sesClient.send(new SendEmailCommand({
            FromEmailAddress: config.email.emailSender,
            Destination: {
                ToAddresses: [input.email],
                CcAddresses: ['helpdesk@positivemindcare.com'],
            },
            Content: {
                Simple: {
                    Subject: { Data: 'Your Trial Session is Booked' },
                    Body: {
                        Html: { Data: htmlContent },
                    },
                },
            },
        }));
        return c.json({ success: true });
    }
    catch (error) {
        logger.error(`Failed to send trial session email: ${getErrorMessage(error)}`);
        return c.json({ error: 'Failed to send email' }, 500);
    }
}
