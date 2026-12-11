import { createHmac, timingSafeEqual } from 'node:crypto';
import { toDataURL } from 'qrcode';
import { config } from '../../config';
import { prisma } from '../../lib/db';
import { createLogger } from '../../lib/logger';
import { razorpayInstance } from '../../lib/razorpay';
import { getErrorMessage } from '../../lib/utils';
import { collector, findBill, findBillPayment, genCode, getClinicProfile, RECEPTION_ORDER_KIND, syncPaidAmount, } from './billing.lib';
const logger = createLogger('billing-payments');
function describe(payment) {
    const method = payment.method ?? null;
    const detail = method === 'card' && payment.card
        ? `${payment.card.network ?? 'Card'}${payment.card.last4 ? ` ••${payment.card.last4}` : ''}`
        : method === 'upi'
            ? (payment.vpa ?? null)
            : method === 'netbanking'
                ? (payment.bank ?? null)
                : method === 'wallet'
                    ? (payment.wallet ?? null)
                    : null;
    return { onlineMethod: method, onlineDetail: detail };
}
function signatureIsValid(orderId, paymentId, signature) {
    const expected = Buffer.from(createHmac('sha256', config.payment.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex'));
    const received = Buffer.from(signature);
    return expected.length === received.length && timingSafeEqual(expected, received);
}
// Captures an authorized payment if needed and books the ledger row as SUCCESS
async function settle(row, payment) {
    const paise = row.amount * 100;
    if (Number(payment.amount) !== paise)
        throw new Error('The amount paid does not match the order');
    if (payment.status === 'authorized') {
        await razorpayInstance.payments.capture(payment.id, paise, 'INR');
    }
    const updated = await prisma.billPayment.update({
        where: { id: row.id },
        data: { status: 'SUCCESS', razorpayPaymentId: payment.id, reference: payment.id, ...describe(payment) },
    });
    if (updated.billId) {
        const bill = await prisma.bill.findUnique({ where: { id: updated.billId } });
        if (bill)
            await syncPaidAmount(bill, 'ONLINE');
    }
    return updated;
}
// Raises a Razorpay order and a PENDING ledger row; the portal then opens Razorpay checkout
export async function createRazorpayOrder(c, input) {
    try {
        let bill = null;
        if (input.billId) {
            bill = await findBill(input.billId);
            if (!bill)
                return c.json({ error: 'Bill not found' }, 404);
            if (input.amount > bill.amount - bill.paidAmount) {
                return c.json({ error: 'That is more than the balance due' }, 400);
            }
        }
        const code = genCode('TXN');
        let order;
        try {
            order = await razorpayInstance.orders.create({
                amount: input.amount * 100,
                currency: 'INR',
                receipt: code,
                notes: { kind: RECEPTION_ORDER_KIND, paymentCode: code, billNumber: bill?.number ?? input.billNumber ?? '' },
            });
        }
        catch (error) {
            logger.error(`Razorpay order failed: ${getErrorMessage(error)}`);
            return c.json({ error: 'Could not start the Razorpay payment. Please try again.' }, 502);
        }
        const payment = await prisma.billPayment.create({
            data: {
                code,
                method: 'ONLINE',
                amount: input.amount,
                status: 'PENDING',
                razorpayOrderId: order.id,
                // Collecting for an existing bill: the row belongs to it from the start, so a payment
                // that succeeds even if this browser tab dies still lands on the bill
                billId: bill?.id,
                billNumber: bill?.number ?? input.billNumber,
                patientName: bill?.patientName ?? input.patientName,
                ...collector(c),
            },
        });
        return c.json({ payment, order: { id: order.id, amount: Number(order.amount), currency: order.currency } }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to start payment - ${getErrorMessage(error)}` }, 500);
    }
}
// Razorpay checkout success handler → verify the signature, then confirm with Razorpay itself
export async function verifyRazorpayPayment(c, paymentId, input) {
    try {
        const row = await findBillPayment(paymentId);
        if (!row || row.method !== 'ONLINE' || !row.razorpayOrderId)
            return c.json({ error: 'Payment not found' }, 404);
        if (row.status === 'SUCCESS')
            return c.json({ payment: row });
        if (!signatureIsValid(row.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature)) {
            return c.json({ error: 'The payment could not be verified' }, 400);
        }
        let payment;
        try {
            payment = (await razorpayInstance.payments.fetch(input.razorpayPaymentId));
        }
        catch (error) {
            logger.error(`Razorpay fetch failed for ${input.razorpayPaymentId}: ${getErrorMessage(error)}`);
            return c.json({ error: 'Could not reach Razorpay to confirm the payment. Use "Check status" on the bill.' }, 502);
        }
        if (payment.order_id !== row.razorpayOrderId) {
            return c.json({ error: 'The payment does not belong to this order' }, 400);
        }
        if (payment.status !== 'captured' && payment.status !== 'authorized') {
            return c.json({ error: `The payment is ${payment.status}` }, 400);
        }
        return c.json({ payment: await settle(row, payment) });
    }
    catch (error) {
        return c.json({ error: `Failed to confirm payment - ${getErrorMessage(error)}` }, 500);
    }
}
// When checkout closes without a success callback, or to re-check a pending row: ask Razorpay
// what happened to the order. Stays PENDING while an attempt is still in progress.
export async function syncRazorpayPayment(c, paymentId) {
    try {
        const row = await findBillPayment(paymentId);
        if (!row || row.method !== 'ONLINE' || !row.razorpayOrderId)
            return c.json({ error: 'Payment not found' }, 404);
        if (row.status !== 'PENDING')
            return c.json({ payment: row });
        let attempts;
        try {
            const result = await razorpayInstance.orders.fetchPayments(row.razorpayOrderId);
            attempts = (result.items ?? []);
        }
        catch (error) {
            logger.error(`Razorpay order lookup failed for ${row.razorpayOrderId}: ${getErrorMessage(error)}`);
            return c.json({ error: 'Could not reach Razorpay. Try again in a moment.' }, 502);
        }
        const paid = attempts.find((attempt) => attempt.status === 'captured' || attempt.status === 'authorized');
        if (paid)
            return c.json({ payment: await settle(row, paid) });
        if (attempts.some((attempt) => attempt.status === 'created'))
            return c.json({ payment: row });
        const failed = await prisma.billPayment.update({ where: { id: row.id }, data: { status: 'FAILED' } });
        return c.json({ payment: failed });
    }
    catch (error) {
        return c.json({ error: `Failed to check payment - ${getErrorMessage(error)}` }, 500);
    }
}
// ── UPI QR + card kiosk (taken at the counter, confirmed by hand) ────────────
const UPI_VPA = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z]{2,64}$/i;
// The link a UPI QR encodes and that GPay / PhonePe / Paytm open. Amount is fixed to 2 dp.
function buildUpiUri(opts) {
    const parts = [
        `pa=${encodeURIComponent(opts.pa)}`,
        `pn=${encodeURIComponent(opts.pn)}`,
        `am=${encodeURIComponent(opts.am.toFixed(2))}`,
        'cu=INR',
    ];
    if (opts.tn)
        parts.push(`tn=${encodeURIComponent(opts.tn.slice(0, 80))}`);
    if (opts.tr)
        parts.push(`tr=${encodeURIComponent(opts.tr)}`);
    return `upi://pay?${parts.join('&')}`;
}
// Collecting for a saved bill checks the balance up front; for an unsaved one the row stays unattached
async function resolveCollectTarget(input) {
    if (!input.billId)
        return { bill: null, error: null };
    const bill = await findBill(input.billId);
    if (!bill)
        return { bill: null, error: { message: 'Bill not found', status: 404 } };
    if (input.amount > bill.amount - bill.paidAmount) {
        return { bill: null, error: { message: 'That is more than the balance due', status: 400 } };
    }
    return { bill, error: null };
}
const attachFields = (input, bill) => ({
    billId: bill?.id,
    billNumber: bill?.number ?? input.billNumber,
    patientName: bill?.patientName ?? input.patientName,
});
// Books a PENDING UPI row and returns the clinic UPI QR for it; staff confirm once the patient has paid
export async function createUpiQrPayment(c, input) {
    try {
        const { bill, error } = await resolveCollectTarget(input);
        if (error)
            return c.json({ error: error.message }, error.status);
        const profile = await getClinicProfile();
        const pa = profile.upiVpa.trim();
        if (!UPI_VPA.test(pa))
            return c.json({ error: 'Add the clinic UPI ID in Settings before taking UPI payments.' }, 400);
        const code = genCode('TXN');
        const attach = attachFields(input, bill);
        const uri = buildUpiUri({
            pa,
            pn: (profile.upiName || profile.name || 'Clinic').trim(),
            am: input.amount,
            tn: attach.billNumber || 'Clinic bill',
            tr: code,
        });
        const qr = await toDataURL(uri, { margin: 1, width: 320, errorCorrectionLevel: 'M' });
        const payment = await prisma.billPayment.create({
            data: {
                code,
                method: 'UPI',
                amount: input.amount,
                status: 'PENDING',
                upiApp: input.app,
                upiUri: uri,
                ...attach,
                ...collector(c),
            },
        });
        return c.json({ payment, qr }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to start UPI payment - ${getErrorMessage(error)}` }, 500);
    }
}
// Books a PENDING card row while the patient taps / inserts their card on the kiosk machine
export async function createCardPayment(c, input) {
    try {
        const { bill, error } = await resolveCollectTarget(input);
        if (error)
            return c.json({ error: error.message }, error.status);
        const payment = await prisma.billPayment.create({
            data: {
                code: genCode('TXN'),
                method: 'CARD',
                amount: input.amount,
                status: 'PENDING',
                ...attachFields(input, bill),
                ...collector(c),
            },
        });
        return c.json({ payment }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to start card payment - ${getErrorMessage(error)}` }, 500);
    }
}
async function bookSuccess(row, data) {
    const updated = await prisma.billPayment.update({ where: { id: row.id }, data: { status: 'SUCCESS', ...data } });
    if (updated.billId) {
        const bill = await prisma.bill.findUnique({ where: { id: updated.billId } });
        if (bill)
            await syncPaidAmount(bill, updated.method);
    }
    return updated;
}
// "Payment received" on a pending UPI QR
export async function confirmUpiPayment(c, paymentId) {
    try {
        const row = await findBillPayment(paymentId);
        if (!row || row.method !== 'UPI')
            return c.json({ error: 'Payment not found' }, 404);
        if (row.status === 'SUCCESS')
            return c.json({ payment: row });
        if (row.status !== 'PENDING')
            return c.json({ error: 'This payment can no longer be confirmed' }, 400);
        return c.json({ payment: await bookSuccess(row, { reference: row.reference || genCode('UTR', 12) }) });
    }
    catch (error) {
        return c.json({ error: `Failed to confirm payment - ${getErrorMessage(error)}` }, 500);
    }
}
// Staff read the approval off the kiosk slip: approved books it, declined voids it
export async function settleCardPayment(c, paymentId, input) {
    try {
        const row = await findBillPayment(paymentId);
        if (!row || row.method !== 'CARD')
            return c.json({ error: 'Payment not found' }, 404);
        if (row.status !== 'PENDING')
            return c.json({ error: 'This payment has already been settled' }, 400);
        if (input.outcome === 'declined') {
            return c.json({ payment: await prisma.billPayment.update({ where: { id: row.id }, data: { status: 'FAILED' } }) });
        }
        const approvalCode = input.approvalCode?.toUpperCase();
        return c.json({
            payment: await bookSuccess(row, {
                approvalCode: approvalCode ?? null,
                cardLast4: input.last4 || null,
                reference: approvalCode || genCode('RRN', 12),
            }),
        });
    }
    catch (error) {
        return c.json({ error: `Failed to settle payment - ${getErrorMessage(error)}` }, 500);
    }
}
// The popup was closed before the payment went through: void the pending row
export async function cancelPendingPayment(c, paymentId) {
    try {
        const row = await findBillPayment(paymentId);
        if (!row)
            return c.json({ error: 'Payment not found' }, 404);
        if (row.status === 'SUCCESS')
            return c.json({ error: 'That payment already went through' }, 400);
        if (row.status !== 'PENDING')
            return c.json({ payment: row });
        return c.json({ payment: await prisma.billPayment.update({ where: { id: row.id }, data: { status: 'FAILED' } }) });
    }
    catch (error) {
        return c.json({ error: `Failed to cancel payment - ${getErrorMessage(error)}` }, 500);
    }
}
