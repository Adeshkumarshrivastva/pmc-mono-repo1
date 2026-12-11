import { Prisma } from '../../generated/prisma';
import { prisma } from '../../lib/db';
import dayjs from '../../lib/dayjs';
export const CLINIC_TIMEZONE = 'Asia/Kolkata';
export const PROFILE_KEY = 'clinic-profile';
// Marks Razorpay orders raised by the reception desk (confirmed at checkout, not by webhook)
export const RECEPTION_ORDER_KIND = 'reception-bill';
export async function findBill(idOrNumber) {
    if (isObjectId(idOrNumber)) {
        const bill = await prisma.bill.findUnique({ where: { id: idOrNumber } });
        if (bill)
            return bill;
    }
    return prisma.bill.findUnique({ where: { number: idOrNumber.trim() } });
}
export async function findBillPayment(idOrCode) {
    if (isObjectId(idOrCode)) {
        const payment = await prisma.billPayment.findUnique({ where: { id: idOrCode } });
        if (payment)
            return payment;
    }
    return prisma.billPayment.findUnique({ where: { code: idOrCode.trim().toUpperCase() } });
}
const DEFAULT_PROFILE = {
    name: 'Positive Mind Care',
    tagline: '',
    email: '',
    phone: '',
    registrationNo: '',
    address: '',
    currency: 'INR',
    billPrefix: 'BILL-',
    nextBillSeq: 1001,
    upiVpa: '',
    upiName: '',
};
export function author(c) {
    const user = c.var.user;
    return { id: user.id, name: user.name || null };
}
export function collector(c) {
    const { id, name } = author(c);
    return { collectedById: id, collectedByName: name };
}
// A bill's paid amount is always the sum of its successful ledger rows
export async function syncPaidAmount(bill, lastMethod) {
    const paid = await prisma.billPayment.aggregate({
        where: { billId: bill.id, status: 'SUCCESS' },
        _sum: { amount: true },
    });
    const paidAmount = Math.min(bill.amount, paid._sum.amount ?? 0);
    return prisma.bill.update({
        where: { id: bill.id },
        data: { paidAmount, status: billStatusFor(bill.amount, paidAmount), paymentMode: lastMethod },
    });
}
export function isUniqueViolation(error) {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
export async function getClinicProfile() {
    return prisma.clinicProfile.upsert({
        where: { key: PROFILE_KEY },
        create: { key: PROFILE_KEY, ...DEFAULT_PROFILE },
        update: {},
    });
}
// Short, unambiguous random id like TXN-7K2M9QX4 (no 0/O/1/I)
export function genCode(prefix, length = 8) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < length; i++)
        out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return `${prefix}-${out}`;
}
async function nextCounter(key) {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const counter = await prisma.clinicCounter.upsert({
                where: { key },
                create: { key, seq: 1 },
                update: { seq: { increment: 1 } },
            });
            return counter.seq;
        }
        catch (error) {
            // Two first-ever upserts racing on the unique key: the loser just retries as an update
            if (!isUniqueViolation(error) || attempt === 2)
                throw error;
        }
    }
    throw new Error('Could not allocate a sequence number');
}
export async function nextSequentialCode(key, prefix) {
    return `${prefix}-${String(await nextCounter(key)).padStart(4, '0')}`;
}
// Claims the next bill number atomically off the clinic profile ($inc).
export async function nextBillNumber() {
    await getClinicProfile();
    const profile = await prisma.clinicProfile.update({
        where: { key: PROFILE_KEY },
        data: { nextBillSeq: { increment: 1 } },
    });
    return `${profile.billPrefix}${profile.nextBillSeq - 1}`;
}
// "7", "pat7", "PAT-7" and "pat-0007" all mean PAT-0007 — numbers get read off a card in a hurry.
export function normalisePatientCode(input) {
    const raw = input.trim().toUpperCase().replace(/\s+/g, '');
    const digits = raw.replace(/^PAT-?/, '');
    return /^\d+$/.test(digits) ? `PAT-${digits.padStart(4, '0')}` : raw;
}
export function phoneDigitsOf(phone) {
    const digits = (phone ?? '').replace(/\D/g, '');
    if (!digits)
        return null;
    return digits.length > 10 ? digits.slice(-10) : digits;
}
export const isObjectId = (value) => /^[a-f\d]{24}$/i.test(value);
// Calendar dates (yyyy-mm-dd) are clinic-local days; store them as IST midnight.
export function clinicDate(isoDay) {
    return dayjs.tz(isoDay, CLINIC_TIMEZONE).toDate();
}
export function clinicDay(date) {
    return dayjs(date).tz(CLINIC_TIMEZONE).format('YYYY-MM-DD');
}
export function startOfClinicDay(date = new Date()) {
    return dayjs(date).tz(CLINIC_TIMEZONE).startOf('day').toDate();
}
export function billStatusFor(amount, paidAmount) {
    return paidAmount >= amount ? 'PAID' : 'PENDING';
}
