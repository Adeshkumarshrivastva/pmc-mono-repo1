import { prisma } from '../../lib/db';
import { getErrorMessage } from '../../lib/utils';
import { generatePrescriptionPDF } from '../../lib/prescription-pdf';
import { buildShareUrl } from './bill-delivery';
import { author, clinicDate, getClinicProfile, isObjectId, isUniqueViolation, nextSequentialCode, phoneDigitsOf, } from './billing.lib';
import { createClinicPatient, findClinicPatient } from './patients.service';
async function findPrescription(idOrNumber) {
    if (isObjectId(idOrNumber)) {
        const rx = await prisma.clinicPrescription.findUnique({ where: { id: idOrNumber } });
        if (rx)
            return rx;
    }
    return prisma.clinicPrescription.findUnique({ where: { number: idOrNumber.trim().toUpperCase() } });
}
export async function listPrescriptions(c, query) {
    try {
        const withPhotos = query.withPhotos === 'true';
        const where = {
            ...(query.patientId && { patientId: query.patientId }),
            ...(withPhotos && { photoCount: { gt: 0 } }),
            ...(query.search && {
                OR: [
                    { number: { contains: query.search, mode: 'insensitive' } },
                    { patientName: { contains: query.search, mode: 'insensitive' } },
                    { diagnosis: { contains: query.search, mode: 'insensitive' } },
                    { doctor: { contains: query.search, mode: 'insensitive' } },
                ],
            }),
        };
        const [total, prescriptions] = await Promise.all([
            prisma.clinicPrescription.count({ where }),
            prisma.clinicPrescription.findMany({
                where,
                orderBy: [{ prescribedOn: 'desc' }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
                // Photos are large data URLs: only the gallery view asks for them
                omit: { photos: !withPhotos },
            }),
        ]);
        return c.json({
            data: prescriptions.map((rx) => ({ ...rx, photos: 'photos' in rx ? rx.photos : [] })),
            pagination: {
                page: query.page,
                pageSize: query.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
            },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load prescriptions - ${getErrorMessage(error)}` }, 500);
    }
}
export async function getPrescription(c, idOrNumber) {
    try {
        const prescription = await findPrescription(idOrNumber);
        if (!prescription)
            return c.json({ error: 'Prescription not found' }, 404);
        const patient = await prisma.clinicPatient.findUnique({ where: { id: prescription.patientId } });
        return c.json({ prescription, patient });
    }
    catch (error) {
        return c.json({ error: `Failed to load prescription - ${getErrorMessage(error)}` }, 500);
    }
}
export async function createPrescription(c, input) {
    try {
        const user = author(c);
        if (input.number && (await prisma.clinicPrescription.findUnique({ where: { number: input.number } }))) {
            return c.json({ error: `Prescription number ${input.number} is already in use — pick another` }, 409);
        }
        // A walk-in is registered on the spot, carrying whatever the form captured for this visit
        const patient = input.patientId
            ? await findClinicPatient(input.patientId)
            : await createClinicPatient({
                ...input.newPatient,
                age: input.newPatient.age ?? input.patientAge,
                gender: input.newPatient.gender ?? input.patientGender,
                phone: input.newPatient.phone ?? input.patientPhone,
                address: input.newPatient.address ?? input.patientAddress,
            }, user.id);
        if (!patient)
            return c.json({ error: 'Patient not found' }, 400);
        // A value typed on the form for this visit wins; otherwise fall back to the register
        const data = {
            patientId: patient.id,
            patientName: patient.name,
            patientAge: input.patientAge ?? patient.age,
            patientGender: input.patientGender ?? patient.gender,
            patientPhone: input.patientPhone ?? patient.phone,
            patientAddress: input.patientAddress ?? patient.address,
            doctor: input.doctor,
            prescribedOn: clinicDate(input.prescribedOn),
            complaint: input.complaint,
            investigation: input.investigation,
            diagnosis: input.diagnosis,
            advice: input.advice,
            note: input.note,
            followUpDate: input.followUpDate ? clinicDate(input.followUpDate) : null,
            photos: input.photos,
            photoCount: input.photos.length,
            createdById: user.id,
            createdByName: user.name,
        };
        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                const prescription = await prisma.clinicPrescription.create({
                    data: { ...data, number: input.number ?? (await nextSequentialCode('prescription', 'RX')) },
                    omit: { photos: true },
                });
                return c.json({ prescription }, 201);
            }
            catch (error) {
                if (!isUniqueViolation(error) || input.number)
                    throw error;
            }
        }
        return c.json({ error: 'Could not allocate a prescription number' }, 500);
    }
    catch (error) {
        return c.json({ error: `Failed to save prescription - ${getErrorMessage(error)}` }, 500);
    }
}
export async function deletePrescription(c, idOrNumber) {
    try {
        const prescription = await findPrescription(idOrNumber);
        if (!prescription)
            return c.json({ error: 'Prescription not found' }, 404);
        await prisma.clinicPrescription.delete({ where: { id: prescription.id } });
        return c.json({ success: true });
    }
    catch (error) {
        return c.json({ error: `Failed to delete prescription - ${getErrorMessage(error)}` }, 500);
    }
}
const MAX_PRESCRIPTION_PHOTOS = 6;
export async function addPrescriptionPhotos(c, idOrNumber, input) {
    try {
        const prescription = await findPrescription(idOrNumber);
        if (!prescription)
            return c.json({ error: 'Prescription not found' }, 404);
        const photos = [...prescription.photos, ...input.photos];
        if (photos.length > MAX_PRESCRIPTION_PHOTOS) {
            return c.json({ error: `Up to ${MAX_PRESCRIPTION_PHOTOS} photos per prescription — ${prescription.photos.length} already attached` }, 400);
        }
        const updated = await prisma.clinicPrescription.update({
            where: { id: prescription.id },
            data: { photos, photoCount: photos.length },
        });
        return c.json({ prescription: updated });
    }
    catch (error) {
        return c.json({ error: `Failed to upload the photo - ${getErrorMessage(error)}` }, 500);
    }
}
// Reception sends the prescription from their own WhatsApp: the portal opens wa.me with this message.
// Here we make the PDF link (the doctor's handwritten copy when one was uploaded, otherwise the printed
// form) and the text, addressed to the number saved with the prescription.
export async function sharePrescription(c, idOrNumber, input) {
    try {
        const prescription = await findPrescription(idOrNumber);
        if (!prescription)
            return c.json({ error: 'Prescription not found' }, 404);
        const patient = await prisma.clinicPatient.findUnique({ where: { id: prescription.patientId } });
        const phone = phoneDigitsOf(prescription.patientPhone) ?? phoneDigitsOf(patient?.phone);
        if (!phone || phone.length < 10)
            return c.json({ error: 'No mobile number on file for this patient' }, 400);
        const handwritten = input.copy === 'handwritten' || (input.copy === 'auto' && prescription.photos.length > 0);
        if (handwritten && prescription.photos.length === 0) {
            return c.json({ error: 'No handwritten copy has been uploaded yet' }, 400);
        }
        const profile = await getClinicProfile();
        const link = buildShareUrl(c, handwritten ? 'rxh' : 'rx', prescription.id, `${prescription.number}.pdf`);
        await prisma.clinicPrescription.update({ where: { id: prescription.id }, data: { whatsappSentAt: new Date() } });
        return c.json({
            copy: handwritten ? 'handwritten' : 'printed',
            phone: `91${phone}`,
            link,
            message: `Hi ${prescription.patientName}, your prescription ${prescription.number} from ${profile.name} is ready. View it here: ${link}`,
        });
    }
    catch (error) {
        return c.json({ error: `Failed to prepare the prescription - ${getErrorMessage(error)}` }, 500);
    }
}
// "Download" on the prescription page: the printed letterhead form as a PDF file
export async function downloadPrescriptionPdf(c, idOrNumber) {
    try {
        const prescription = await findPrescription(idOrNumber);
        if (!prescription)
            return c.json({ error: 'Prescription not found' }, 404);
        const patient = await prisma.clinicPatient.findUnique({ where: { id: prescription.patientId } });
        const pdf = await generatePrescriptionPDF({ prescription, patient, profile: await getClinicProfile() });
        return c.body(new Uint8Array(pdf), 200, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${prescription.number}.pdf"`,
        });
    }
    catch (error) {
        return c.json({ error: `Failed to make the PDF - ${getErrorMessage(error)}` }, 500);
    }
}
