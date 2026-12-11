import { Hono } from 'hono';
import { generateBillPDF } from '../../lib/bill-pdf';
import { prisma } from '../../lib/db';
import { generateHandwrittenPDF, generatePrescriptionPDF } from '../../lib/prescription-pdf';
import { isObjectId, getClinicProfile } from './billing.lib';
import { isValidShareSignature, loadBillPdfData } from './bill-delivery';
// Public (no login) — the patient opens the link reception sent on WhatsApp. The HMAC in the URL is
// the only key, so links can't be guessed; the PDF is drawn when it is opened.
export const shareApp = new Hono().get('/:kind/:id/:sig/:filename', async (c) => {
    const { kind, id, sig } = c.req.param();
    if (!['bill', 'rx', 'rxh'].includes(kind) || !isObjectId(id) || !isValidShareSignature(kind, id, sig)) {
        return c.json({ error: 'This link is not valid' }, 404);
    }
    let pdf = null;
    if (kind === 'bill') {
        const bill = await prisma.bill.findUnique({ where: { id } });
        if (bill)
            pdf = await generateBillPDF(await loadBillPdfData(bill));
    }
    else {
        const prescription = await prisma.clinicPrescription.findUnique({ where: { id } });
        if (prescription) {
            pdf =
                kind === 'rxh'
                    ? await generateHandwrittenPDF(prescription.number, prescription.photos)
                    : await generatePrescriptionPDF({
                        prescription,
                        patient: await prisma.clinicPatient.findUnique({ where: { id: prescription.patientId } }),
                        profile: await getClinicProfile(),
                    });
        }
    }
    if (!pdf)
        return c.json({ error: 'Not found' }, 404);
    return c.body(new Uint8Array(pdf), 200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${c.req.param('filename').replace(/[^\w.-]+/g, '_')}"`,
    });
});
