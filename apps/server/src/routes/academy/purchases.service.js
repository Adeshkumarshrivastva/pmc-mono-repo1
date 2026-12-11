import { prisma } from '../../lib/db';
import { razorpayInstance, verifyPaymentSignature } from '../../lib/razorpay';
import { getErrorMessage } from '../../lib/utils';
import { sendPurchaseConfirmationEmail } from '../../lib/purchase-mailer';
/**
 * Self-healing substitute for a Razorpay dashboard webhook: a PENDING purchase means the
 * checkout succeeded but the synchronous confirmPurchase() call right after it (network blip,
 * closed tab, etc.) never landed. Rather than relying on that one-shot call — or a webhook,
 * which this clinic doesn't have configured — every access check below re-asks Razorpay
 * itself whether the order was actually paid, and flips PENDING -> PAID the moment it finds
 * a captured payment. Called from hasAccess() (academy.access.ts), so both the website and
 * the app self-correct the same way the next time they check access, poll, or list purchases.
 */
export async function reconcilePurchase(purchase) {
    if (purchase.status !== 'PENDING' || !purchase.razorpayOrderId)
        return purchase;
    try {
        const { items } = await razorpayInstance.orders.fetchPayments(purchase.razorpayOrderId);
        const captured = items.find((payment) => payment.status === 'captured');
        if (!captured)
            return purchase;
        const updated = await prisma.purchase.update({
            where: { id: purchase.id },
            data: { status: 'PAID', paidAt: new Date(Number(captured.created_at) * 1000) },
            include: { material: { select: { title: true } } },
        });
        sendPurchaseConfirmationEmail({
            to: updated.email,
            name: updated.name,
            itemTitle: updated.material.title,
            amount: updated.amount,
            kind: 'academy',
        }).catch((error) => console.error('Academy purchase email failed (reconcile):', error));
        return updated;
    }
    catch (error) {
        console.error(`Failed to reconcile purchase ${purchase.id}:`, error);
        return purchase;
    }
}
/**
 * Raises a real Razorpay order to unlock one material. Confirmation (and the
 * actual `status: 'PAID'` flip) happens either in
 * webhooks.service.ts#academyPurchaseConfirmation once Razorpay calls back
 * (needs a webhook registered in the Razorpay dashboard), or synchronously in
 * confirmPurchase() below right after the checkout modal succeeds — this only
 * ever creates a PENDING purchase.
 *
 * Replaces the academy-demo's `POST /api/payment/confirm`, which trusted the
 * client's own "I've Paid" tap against a static UPI QR code with no gateway
 * callback to verify against. That was a confirmed, deliberate shortcut for
 * the demo; this server already runs real Razorpay orders for bookings, so
 * materials get the same real confirmation instead of carrying the shortcut
 * forward.
 */
export async function createPurchaseOrder(c, input) {
    try {
        const identity = c.get('academyIdentity');
        const material = await prisma.courseMaterial.findUnique({ where: { id: input.materialId } });
        if (!material)
            return c.json({ error: 'Material not found' }, 404);
        // Part 2+ of a sequential course (price: 0) is earned via the previous
        // part's quiz, never paid for — reject rather than silently charging
        // `material.price || 99` below, which would happen since 0 is falsy.
        if (material.courseGroup && material.order !== null && material.order > 1) {
            return c.json({ error: 'This part is unlocked by quiz, not payment' }, 400);
        }
        const alreadyPaid = await prisma.purchase.findFirst({
            where: { identity, materialId: material.id, status: 'PAID' },
        });
        if (alreadyPaid)
            return c.json({ error: 'Already purchased' }, 409);
        const amount = material.price || 99;
        const purchase = await prisma.purchase.create({
            data: {
                identity,
                materialId: material.id,
                name: input.name,
                email: input.email.toLowerCase(),
                phone: input.phone,
                reason: input.reason,
                amount,
                status: 'PENDING',
            },
        });
        const razorpayOrder = await razorpayInstance.orders.create({
            amount: amount * 100,
            currency: 'INR',
            notes: {
                kind: 'academy_material_purchase',
                purchaseId: purchase.id,
                materialId: material.id,
            },
        });
        await prisma.purchase.update({
            where: { id: purchase.id },
            data: { razorpayOrderId: razorpayOrder.id },
        });
        return c.json({ success: true, purchaseId: purchase.id, razorpayOrder });
    }
    catch (error) {
        return c.json({ error: `Failed to start purchase - ${getErrorMessage(error)}` }, 500);
    }
}
/**
 * Confirms a purchase right after the Razorpay checkout modal succeeds, using Razorpay's documented
 * client-side signature check (order_id + "|" + payment_id, HMAC'd with the key secret) instead of
 * waiting on a dashboard webhook — same cryptographic guarantee, no webhook setup required.
 */
export async function confirmPurchase(c, purchaseId, input) {
    try {
        const identity = c.get('academyIdentity');
        const purchase = await prisma.purchase.findUnique({ where: { id: purchaseId } });
        if (!purchase || purchase.identity !== identity)
            return c.json({ error: 'Purchase not found' }, 404);
        if (purchase.razorpayOrderId !== input.razorpayOrderId) {
            return c.json({ error: 'Order id mismatch' }, 400);
        }
        if (purchase.status === 'PAID')
            return c.json({ success: true, message: 'Already confirmed' });
        const valid = verifyPaymentSignature(input.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature);
        if (!valid)
            return c.json({ error: 'Invalid payment signature' }, 400);
        const updated = await prisma.purchase.update({
            where: { id: purchaseId },
            data: { status: 'PAID', paidAt: new Date() },
            include: { material: { select: { title: true } } },
        });
        // Best-effort — the purchase is already confirmed either way.
        sendPurchaseConfirmationEmail({
            to: updated.email,
            name: updated.name,
            itemTitle: updated.material.title,
            amount: updated.amount,
            kind: 'academy',
        }).catch((error) => console.error('Academy purchase email failed:', error));
        return c.json({ success: true });
    }
    catch (error) {
        return c.json({ error: `Failed to confirm purchase - ${getErrorMessage(error)}` }, 500);
    }
}
/** The current visitor's own purchase history. */
export async function myPurchases(c) {
    const identity = c.get('academyIdentity');
    const purchases = await prisma.purchase.findMany({
        where: { identity, status: 'PAID' },
        include: { material: { select: { title: true } } },
        orderBy: { paidAt: 'desc' },
    });
    return c.json({
        purchases: purchases.map((p) => ({
            id: p.id,
            materialId: p.materialId,
            materialTitle: p.material.title,
            amount: p.amount,
            paidAt: p.paidAt,
        })),
    });
}
/** Admin-only: every buyer's details, for follow-up. */
export async function allPurchases(c) {
    const purchases = await prisma.purchase.findMany({
        where: { status: 'PAID' },
        include: { material: { select: { title: true } } },
        orderBy: { paidAt: 'desc' },
        take: 200,
    });
    return c.json({
        purchases: purchases.map((p) => ({
            id: p.id,
            name: p.name,
            email: p.email,
            phone: p.phone,
            reason: p.reason,
            materialTitle: p.material.title,
            amount: p.amount,
            paidAt: p.paidAt,
        })),
    });
}
/** Admin-only: quick dashboard numbers. */
export async function purchaseStats(c) {
    const [materials, paidPurchases, revenue, certificates] = await Promise.all([
        prisma.courseMaterial.count(),
        prisma.purchase.count({ where: { status: 'PAID' } }),
        prisma.purchase.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
        prisma.quizAttempt.count({ where: { passed: true } }),
    ]);
    return c.json({
        materials,
        purchases: paidPurchases,
        revenue: revenue._sum.amount || 0,
        certificates,
    });
}
