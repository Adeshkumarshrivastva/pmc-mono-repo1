import { nanoid } from 'nanoid';
import { prisma } from '../../lib/db';
import { getErrorMessage } from '../../lib/utils';
import { sendPurchaseConfirmationEmail } from '../../lib/purchase-mailer';
// Idempotent: re-saving the same reception user in the CMS just refreshes the name / level.
// The person signs in with a phone-number OTP like everyone else; the role decides what they see.
export async function grantReceptionAccess(c, input) {
    try {
        const { phoneNumber, name, level, previousPhoneNumber } = input;
        let existing = await prisma.user.findUnique({ where: { phoneNumber } });
        if (!existing && previousPhoneNumber && previousPhoneNumber !== phoneNumber) {
            const previous = await prisma.user.findUnique({ where: { phoneNumber: previousPhoneNumber } });
            if (previous?.role === 'RECEPTION')
                existing = previous;
        }
        if (existing && (existing.role === 'ADMIN' || existing.role === 'EXPERT')) {
            return c.json({ error: `${phoneNumber.slice(2)} already belongs to an admin or expert account` }, 409);
        }
        const now = new Date();
        const user = existing
            ? await prisma.user.update({
                where: { id: existing.id },
                data: { name, phoneNumber, phoneNumberVerified: true, role: 'RECEPTION', receptionLevel: level, updatedAt: now },
            })
            : await prisma.user.create({
                data: {
                    id: nanoid(),
                    name,
                    email: `${phoneNumber}@pmc.com`,
                    emailVerified: false,
                    phoneNumber,
                    phoneNumberVerified: true,
                    role: 'RECEPTION',
                    receptionLevel: level,
                    createdAt: now,
                    updatedAt: now,
                },
            });
        // A changed level takes effect on the next sign-in
        if (existing && existing.receptionLevel !== level) {
            await prisma.session.deleteMany({ where: { userId: user.id } });
        }
        return c.json({ success: true, userId: user.id });
    }
    catch (error) {
        return c.json({ error: `Failed to grant reception access - ${getErrorMessage(error)}` }, 500);
    }
}
// Idempotent: a number that isn't (or is no longer) reception is a no-op. The user stays as a patient.
export async function revokeReceptionAccess(c, phoneNumber) {
    try {
        const user = await prisma.user.findUnique({ where: { phoneNumber } });
        if (!user || user.role !== 'RECEPTION')
            return c.json({ success: true });
        await prisma.user.update({ where: { id: user.id }, data: { role: 'PATIENT', receptionLevel: null } });
        await prisma.session.deleteMany({ where: { userId: user.id } });
        return c.json({ success: true });
    }
    catch (error) {
        return c.json({ error: `Failed to revoke reception access - ${getErrorMessage(error)}` }, 500);
    }
}
export async function sendPurchaseEmail(c, input) {
    const sent = await sendPurchaseConfirmationEmail(input);
    return c.json({ success: sent });
}
