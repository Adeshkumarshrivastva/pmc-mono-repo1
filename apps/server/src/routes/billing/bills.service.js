import { generateBillPDF } from '../../lib/bill-pdf';
import { prisma } from '../../lib/db';
import { getErrorMessage } from '../../lib/utils';
import { billPdfFilename, loadBillPdfData, prepareBillShare, ShareError } from './bill-delivery';
import { author, billStatusFor, clinicDate, collector, findBill, findBillPayment, genCode, isUniqueViolation, nextBillNumber, syncPaidAmount, } from './billing.lib';
import { createClinicPatient, findClinicPatient } from './patients.service';
function billSearchWhere(search) {
    if (!search)
        return {};
    const digits = search.replace(/\D/g, '');
    return {
        OR: [
            { number: { contains: search, mode: 'insensitive' } },
            { patientName: { contains: search, mode: 'insensitive' } },
            { doctor: { contains: search, mode: 'insensitive' } },
            ...(digits.length >= 3 ? [{ patientPhone: { contains: digits } }] : []),
        ],
    };
}
export async function listBills(c, query) {
    try {
        const scoped = {
            ...billSearchWhere(query.search),
            ...(query.patientId && { patientId: query.patientId }),
            ...((query.from || query.to) && {
                billDate: {
                    ...(query.from && { gte: clinicDate(query.from) }),
                    ...(query.to && { lte: clinicDate(query.to) }),
                },
            }),
        };
        const where = { ...scoped, ...(query.status && { status: query.status }) };
        const [total, bills, byStatus, totals] = await Promise.all([
            prisma.bill.count({ where }),
            prisma.bill.findMany({
                where,
                orderBy: [{ billDate: 'desc' }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
            prisma.bill.groupBy({ by: ['status'], where: scoped, _count: { _all: true } }),
            prisma.bill.aggregate({ _sum: { amount: true, paidAmount: true }, _count: { _all: true } }),
        ]);
        const countOf = (status) => byStatus.find((row) => row.status === status)?._count._all ?? 0;
        const billed = totals._sum.amount ?? 0;
        const collected = totals._sum.paidAmount ?? 0;
        return c.json({
            data: bills,
            pagination: {
                page: query.page,
                pageSize: query.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
            },
            counts: { ALL: countOf('PENDING') + countOf('PAID'), PENDING: countOf('PENDING'), PAID: countOf('PAID') },
            stats: {
                totalBills: totals._count._all,
                billed,
                collected,
                outstanding: Math.max(0, billed - collected),
            },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load bills - ${getErrorMessage(error)}` }, 500);
    }
}
export async function getBill(c, idOrNumber) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        const [payments, patient] = await Promise.all([
            prisma.billPayment.findMany({ where: { billId: bill.id }, orderBy: { createdAt: 'asc' } }),
            prisma.clinicPatient.findUnique({ where: { id: bill.patientId } }),
        ]);
        return c.json({ bill, payments, patient });
    }
    catch (error) {
        return c.json({ error: `Failed to load bill - ${getErrorMessage(error)}` }, 500);
    }
}
export async function createBill(c, input) {
    try {
        const user = author(c);
        // Lines are typed in by hand, so they aren't linked to a price-list entry
        const items = input.items.map((line) => ({
            serviceId: '',
            name: line.name,
            category: 'OTHER',
            quantity: line.quantity,
            price: line.price,
        }));
        const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
        const discount = Math.round(Math.min(subtotal, input.discount));
        const amount = Math.max(0, subtotal - discount);
        // A Razorpay payment that already went through is the source of truth for what was paid
        let linkedPayment = null;
        if (input.paymentId) {
            linkedPayment = await findBillPayment(input.paymentId);
            if (!linkedPayment)
                return c.json({ error: 'The linked payment was not found' }, 400);
            if (linkedPayment.status !== 'SUCCESS')
                return c.json({ error: 'That payment has not completed yet' }, 400);
            if (linkedPayment.billId)
                return c.json({ error: 'That payment is already attached to another bill' }, 400);
        }
        else if (input.amountReceived > amount) {
            return c.json({ error: 'Amount received is more than the bill total' }, 400);
        }
        else if (input.amountReceived > 0 && input.paymentMode === 'ONLINE') {
            return c.json({ error: 'Choose Cash, UPI or Card for a payment received at the counter' }, 400);
        }
        if (input.number && (await prisma.bill.findUnique({ where: { number: input.number } }))) {
            return c.json({ error: `Bill number ${input.number} is already in use — pick another` }, 409);
        }
        const patient = input.patientId
            ? await findClinicPatient(input.patientId)
            : await createClinicPatient(input.newPatient, user.id);
        if (!patient)
            return c.json({ error: 'Patient not found' }, 400);
        const receivedAtCounter = linkedPayment ? 0 : input.amountReceived;
        const paidAmount = linkedPayment ? Math.min(amount, linkedPayment.amount) : receivedAtCounter;
        const paymentMode = linkedPayment?.method ?? input.paymentMode;
        let bill = null;
        for (let attempt = 0; attempt < 5 && !bill; attempt++) {
            try {
                bill = await prisma.bill.create({
                    data: {
                        number: input.number ?? (await nextBillNumber()),
                        patientId: patient.id,
                        patientName: patient.name,
                        patientPhone: patient.phone,
                        doctor: input.doctor,
                        billDate: clinicDate(input.billDate),
                        items,
                        subtotal,
                        discount,
                        amount,
                        paidAmount,
                        status: billStatusFor(amount, paidAmount),
                        paymentMode,
                        notes: input.notes,
                        createdById: user.id,
                        createdByName: user.name,
                    },
                });
            }
            catch (error) {
                // An auto number collided with a hand-typed one — claim the next
                if (!isUniqueViolation(error) || input.number)
                    throw error;
            }
        }
        if (!bill)
            return c.json({ error: 'Could not allocate a bill number' }, 500);
        if (linkedPayment) {
            await prisma.billPayment.update({
                where: { id: linkedPayment.id },
                data: { billId: bill.id, billNumber: bill.number, patientName: bill.patientName },
            });
        }
        else if (receivedAtCounter > 0) {
            // Money taken at the counter still gets a ledger row, so daily collections add up
            await prisma.billPayment.create({
                data: {
                    code: genCode('TXN'),
                    billId: bill.id,
                    billNumber: bill.number,
                    patientName: bill.patientName,
                    method: input.paymentMode,
                    amount: receivedAtCounter,
                    status: 'SUCCESS',
                    reference: input.paymentMode === 'CASH' ? 'CASH' : genCode('REF'),
                    collectedById: user.id,
                    collectedByName: user.name,
                },
            });
        }
        // The PDF goes to the patient on WhatsApp + email in the background — saving doesn't wait on it
        return c.json({ bill }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to create bill - ${getErrorMessage(error)}` }, 500);
    }
}
export async function attachPaymentToBill(c, idOrNumber, input) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        const payment = await findBillPayment(input.paymentId);
        if (!payment)
            return c.json({ error: 'The payment was not found' }, 400);
        if (payment.status !== 'SUCCESS')
            return c.json({ error: 'That payment has not completed yet' }, 400);
        if (payment.billId && payment.billId !== bill.id) {
            return c.json({ error: 'That payment is already attached to another bill' }, 400);
        }
        if (payment.billId !== bill.id) {
            const due = bill.amount - bill.paidAmount;
            if (payment.amount > due)
                return c.json({ error: 'That payment is more than the balance due' }, 400);
            await prisma.billPayment.update({
                where: { id: payment.id },
                data: { billId: bill.id, billNumber: bill.number, patientName: bill.patientName },
            });
        }
        return c.json({ bill: await syncPaidAmount(bill, payment.method) });
    }
    catch (error) {
        return c.json({ error: `Failed to record payment - ${getErrorMessage(error)}` }, 500);
    }
}
// Cash / UPI / Card at the counter: booked straight onto the bill, after checking the balance
export async function recordManualPayment(c, idOrNumber, input) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        if (input.amount > bill.amount - bill.paidAmount) {
            return c.json({ error: 'That is more than the balance due' }, 400);
        }
        const payment = await prisma.billPayment.create({
            data: {
                code: genCode('TXN'),
                billId: bill.id,
                billNumber: bill.number,
                patientName: bill.patientName,
                method: input.method,
                amount: input.amount,
                status: 'SUCCESS',
                reference: input.reference ?? (input.method === 'CASH' ? 'CASH' : genCode('REF')),
                ...collector(c),
            },
        });
        return c.json({ payment, bill: await syncPaidAmount(bill, input.method) }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to record payment - ${getErrorMessage(error)}` }, 500);
    }
}
export async function downloadBillPdf(c, idOrNumber) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        const pdf = await generateBillPDF(await loadBillPdfData(bill));
        return c.body(new Uint8Array(pdf), 200, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${billPdfFilename(bill)}"`,
        });
    }
    catch (error) {
        return c.json({ error: `Failed to make the PDF - ${getErrorMessage(error)}` }, 500);
    }
}
// "Send on WhatsApp" on the bill page: returns the PDF link + message, the portal opens reception's own WhatsApp
export async function shareBill(c, idOrNumber) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        return c.json(await prepareBillShare(c, bill));
    }
    catch (error) {
        if (error instanceof ShareError)
            return c.json({ error: error.message }, 400);
        return c.json({ error: `Failed to prepare the bill - ${getErrorMessage(error)}` }, 500);
    }
}
export async function updateBill(c, idOrNumber, input) {
    try {
        const bill = await findBill(idOrNumber);
        if (!bill)
            return c.json({ error: 'Bill not found' }, 404);
        const updated = await prisma.bill.update({
            where: { id: bill.id },
            data: {
                ...('doctor' in input && { doctor: input.doctor ?? null }),
                ...(input.notes !== undefined && { notes: input.notes || null }),
            },
        });
        return c.json({ bill: updated });
    }
    catch (error) {
        return c.json({ error: `Failed to update bill - ${getErrorMessage(error)}` }, 500);
    }
}
