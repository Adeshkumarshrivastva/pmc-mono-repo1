import { prisma } from '../../lib/db';
import { getErrorMessage } from '../../lib/utils';
import { loadSourceBookings } from '../reception/reception.sources';
import { author, clinicDate, isObjectId, isUniqueViolation, nextSequentialCode, normalisePatientCode, phoneDigitsOf, startOfClinicDay, } from './billing.lib';
export async function findClinicPatient(idOrCode) {
    if (isObjectId(idOrCode)) {
        const patient = await prisma.clinicPatient.findUnique({ where: { id: idOrCode } });
        if (patient)
            return patient;
    }
    return prisma.clinicPatient.findUnique({ where: { code: normalisePatientCode(idOrCode) } });
}
export async function createClinicPatient(input, createdById) {
    for (let attempt = 0; attempt < 5; attempt++) {
        const code = await nextSequentialCode('patient', 'PAT');
        try {
            return await prisma.clinicPatient.create({
                data: {
                    code,
                    name: input.name,
                    age: input.age,
                    gender: input.gender,
                    phone: input.phone,
                    phoneDigits: phoneDigitsOf(input.phone),
                    email: input.email,
                    address: input.address,
                    guardianName: input.guardianName,
                    registeredOn: input.registeredOn ? clinicDate(input.registeredOn) : startOfClinicDay(),
                    createdById,
                },
            });
        }
        catch (error) {
            // A code already taken (e.g. counter reset) — take the next one
            if (!isUniqueViolation(error))
                throw error;
        }
    }
    throw new Error('Could not allocate a patient number');
}
export function patientSearchWhere(search) {
    if (!search)
        return {};
    const digits = search.replace(/\D/g, '');
    return {
        OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { guardianName: { contains: search, mode: 'insensitive' } },
            { code: normalisePatientCode(search) },
            ...(digits.length >= 3 ? [{ phoneDigits: { contains: digits } }] : []),
        ],
    };
}
export async function listClinicPatients(c, query) {
    try {
        const where = {
            ...patientSearchWhere(query.search),
            ...(query.status && { status: query.status }),
        };
        const [total, patients, activeCount, inactiveCount] = await Promise.all([
            prisma.clinicPatient.count({ where }),
            prisma.clinicPatient.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
            prisma.clinicPatient.count({ where: { status: 'ACTIVE' } }),
            prisma.clinicPatient.count({ where: { status: 'INACTIVE' } }),
        ]);
        const bills = await prisma.bill.findMany({
            where: { patientId: { in: patients.map((patient) => patient.id) } },
            select: { patientId: true, amount: true, paidAmount: true, billDate: true },
        });
        const data = patients.map((patient) => {
            const own = bills.filter((bill) => bill.patientId === patient.id);
            return {
                ...patient,
                stats: {
                    billCount: own.length,
                    totalBilled: own.reduce((sum, bill) => sum + bill.amount, 0),
                    dues: own.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paidAmount), 0),
                    lastVisit: own.reduce((latest, bill) => (!latest || bill.billDate > latest ? bill.billDate : latest), null),
                },
            };
        });
        return c.json({
            data,
            pagination: {
                page: query.page,
                pageSize: query.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
            },
            counts: { active: activeCount, inactive: inactiveCount, all: activeCount + inactiveCount },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load patients - ${getErrorMessage(error)}` }, 500);
    }
}
export async function createPatient(c, input) {
    try {
        const phoneDigits = phoneDigitsOf(input.phone);
        if (phoneDigits && !input.allowDuplicate) {
            const existing = await prisma.clinicPatient.findFirst({
                where: { phoneDigits, name: { equals: input.name, mode: 'insensitive' } },
                select: { id: true, code: true, name: true },
            });
            if (existing) {
                return c.json({ error: `${existing.name} with this phone is already registered as ${existing.code}`, existing }, 409);
            }
        }
        const patient = await createClinicPatient(input, author(c).id);
        return c.json({ patient }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to register patient - ${getErrorMessage(error)}` }, 500);
    }
}
export async function getClinicPatient(c, idOrCode) {
    try {
        const patient = await findClinicPatient(idOrCode);
        if (!patient)
            return c.json({ error: 'Patient not found' }, 404);
        const [bills, prescriptions] = await Promise.all([
            prisma.bill.findMany({ where: { patientId: patient.id }, orderBy: { billDate: 'desc' } }),
            prisma.clinicPrescription.findMany({
                where: { patientId: patient.id },
                orderBy: { prescribedOn: 'desc' },
                omit: { photos: true },
            }),
        ]);
        return c.json({
            patient,
            bills,
            prescriptions,
            stats: {
                billCount: bills.length,
                totalBilled: bills.reduce((sum, bill) => sum + bill.amount, 0),
                totalPaid: bills.reduce((sum, bill) => sum + bill.paidAmount, 0),
                dues: bills.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paidAmount), 0),
            },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load patient - ${getErrorMessage(error)}` }, 500);
    }
}
// Portal + website bookings made with the same phone number (loaded separately: the
// website source can be slow, and the patient page shouldn't wait on it).
export async function getClinicPatientBookings(c, idOrCode) {
    try {
        const patient = await findClinicPatient(idOrCode);
        if (!patient)
            return c.json({ error: 'Patient not found' }, 404);
        if (!patient.phoneDigits || patient.phoneDigits.length < 10) {
            return c.json({ bookings: [], websiteError: null });
        }
        const { bookings, websiteError } = await loadSourceBookings();
        const matching = bookings
            .filter((booking) => phoneDigitsOf(booking.phone) === patient.phoneDigits)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map((booking) => ({
            source: booking.source,
            externalId: booking.externalId,
            title: booking.title,
            patientName: booking.patientName,
            createdAt: booking.createdAt,
            sessionAt: booking.sessionAt,
            bookingStatus: booking.bookingStatus,
            paymentStatus: booking.paymentStatus,
            amount: booking.amount,
            currency: booking.currency,
        }));
        return c.json({ bookings: matching, websiteError });
    }
    catch (error) {
        return c.json({ error: `Failed to load bookings - ${getErrorMessage(error)}` }, 500);
    }
}
export async function updateClinicPatient(c, idOrCode, input) {
    try {
        const patient = await findClinicPatient(idOrCode);
        if (!patient)
            return c.json({ error: 'Patient not found' }, 404);
        // Deactivation is one-way, as in the billing desk: an inactive record stays inactive
        if (patient.status === 'INACTIVE' && input.status === 'ACTIVE') {
            return c.json({ error: 'This patient was deactivated and cannot be made active again' }, 400);
        }
        const updated = await prisma.clinicPatient.update({
            where: { id: patient.id },
            data: {
                ...(input.name !== undefined && { name: input.name }),
                ...(input.age !== undefined && { age: input.age }),
                ...(input.gender !== undefined && { gender: input.gender }),
                ...('phone' in input && { phone: input.phone ?? null, phoneDigits: phoneDigitsOf(input.phone) }),
                ...('email' in input && { email: input.email ?? null }),
                ...('address' in input && { address: input.address ?? null }),
                ...('guardianName' in input && { guardianName: input.guardianName ?? null }),
                ...(input.registeredOn && { registeredOn: clinicDate(input.registeredOn) }),
                ...(input.status && { status: input.status }),
            },
        });
        return c.json({ patient: updated });
    }
    catch (error) {
        return c.json({ error: `Failed to update patient - ${getErrorMessage(error)}` }, 500);
    }
}
