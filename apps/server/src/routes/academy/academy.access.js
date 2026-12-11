import { prisma } from '../../lib/db';
import { reconcilePurchase } from './purchases.service';
/**
 * Shared "can this identity see/download this material" check — used by the
 * materials, quiz and purchases services so the three can't drift apart.
 * Ported from the academy-demo's `utils/access.js`.
 *
 * - Order 0 of a group: free intro/preview — open to everyone, no payment or
 *   quiz needed.
 * - Order 1 of a group, or a plain (non-grouped) material: access = a PAID
 *   Purchase for this exact material.
 * - Grouped, order > 1 materials: access is earned, not paid for — granted
 *   once the identity has passed the quiz for the previous part in the same
 *   courseGroup.
 */
export async function hasAccess(identity, material) {
    if (material.courseGroup && material.order === 0)
        return true;
    if (material.courseGroup && material.order !== null && material.order > 1) {
        const prev = await prisma.courseMaterial.findFirst({
            where: { courseGroup: material.courseGroup, order: material.order - 1 },
        });
        if (!prev)
            return false;
        const prevAttempt = await prisma.quizAttempt.findFirst({
            where: { identity, materialId: prev.id, passed: true },
        });
        return !!prevAttempt;
    }
    // All attempts, not just the latest: a failed confirm can leave an earlier attempt stuck
    // PENDING even after a later retry succeeded (or, rarer, the visitor was charged twice for
    // the same material) — every PENDING row needs its own chance to reconcile against Razorpay.
    const purchases = await prisma.purchase.findMany({
        where: { identity, materialId: material.id },
        orderBy: { createdAt: 'desc' },
    });
    if (purchases.length === 0)
        return false;
    if (purchases.some((purchase) => purchase.status === 'PAID'))
        return true;
    let unlocked = false;
    for (const purchase of purchases) {
        const reconciled = await reconcilePurchase(purchase);
        if (reconciled.status === 'PAID')
            unlocked = true;
    }
    return unlocked;
}
