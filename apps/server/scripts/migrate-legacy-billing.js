/* eslint-disable no-console */
/*
 * One-off import of the standalone Pmc-billing-software data (Mongo `pmc_billing`)
 * into the reception billing models: price list, clinic profile, patients, bills,
 * payments ledger and prescriptions.
 *
 *   bun scripts/migrate-legacy-billing.ts           # dry run — only prints what it would do
 *   bun scripts/migrate-legacy-billing.ts --apply   # writes to DATABASE_URL
 *
 * LEGACY_BILLING_DATABASE_URL overrides the source (default: local pmc_billing).
 *
 * Safe to re-run: every record keeps its old Mongo _id, and anything already present
 * (same id, or a clashing PAT/RX/bill/TXN code made in the new desk) is left untouched.
 */
import { PrismaClient, } from '../src/generated/prisma';
import { prisma } from '../src/lib/db';
import { PROFILE_KEY, clinicDate, getClinicProfile, phoneDigitsOf } from '../src/routes/billing/billing.lib';
const APPLY = process.argv.includes('--apply');
const SOURCE_URL = process.env.LEGACY_BILLING_DATABASE_URL ?? 'mongodb://127.0.0.1:27017/pmc_billing';
const legacy = new PrismaClient({ datasourceUrl: SOURCE_URL });
// Old records have no staff id on them
const IMPORTED_BY = { id: 'legacy-billing-import', name: 'Old billing software' };
const CATEGORY = {
    Consultation: 'CONSULTATION',
    'Lab Test': 'LAB_TEST',
    Procedure: 'PROCEDURE',
    'Room Charges': 'ROOM_CHARGES',
    Pharmacy: 'PHARMACY',
    Package: 'PACKAGE',
    Other: 'OTHER',
};
// The old app took Card and UPI at the counter, outside Razorpay — same as the desk does now
const METHOD = { Cash: 'CASH', Card: 'CARD', UPI: 'UPI', Insurance: 'INSURANCE' };
const GENDER = { Male: 'MALE', Female: 'FEMALE', Other: 'OTHER' };
// The old app's seeded defaults — never the clinic's own settings, so not worth carrying over
const LEGACY_SEED_PROFILE = { tagline: 'Tech Billing Software' };
const DEFAULT_PROFILE_TEXT = { name: 'Positive Mind Care', billPrefix: 'BILL-', currency: 'INR' };
const stats = {};
const warnings = [];
function tally(kind, outcome) {
    stats[kind] ??= { created: 0, skipped: 0 };
    stats[kind][outcome]++;
}
async function readAll(collection) {
    const docs = [];
    // Page by _id — a single find batch caps at 16 MB and prescriptions carry photos
    for (;;) {
        const last = docs.at(-1)?._id.$oid;
        const result = (await legacy.$runCommandRaw({
            find: collection,
            filter: last ? { _id: { $gt: { $oid: last } } } : {},
            sort: { _id: 1 },
            limit: 50,
        }));
        const batch = result.cursor.firstBatch;
        docs.push(...batch);
        if (batch.length < 50)
            return docs;
    }
}
const idOf = (doc) => doc._id.$oid;
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);
const int = (value) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null);
const money = (value) => int(value) ?? 0;
const createdAtOf = (doc) => typeof doc.createdAt === 'string' ? new Date(doc.createdAt) : new Date(parseInt(idOf(doc).slice(0, 8), 16) * 1000);
const dayOf = (doc, field) => /^\d{4}-\d{2}-\d{2}$/.test(doc[field] ?? '') ? clinicDate(doc[field]) : createdAtOf(doc);
async function migrateServices() {
    const services = await readAll('services');
    // Old bill lines point at SVC-xxxx codes; codes were reused after the demo catalog was
    // cleared, so a line only maps to a service when the names still agree.
    const serviceByCode = new Map();
    for (const doc of services) {
        serviceByCode.set(doc.id, { id: idOf(doc), name: doc.name });
        if (await prisma.billingService.findUnique({ where: { id: idOf(doc) } })) {
            tally('services', 'skipped');
            continue;
        }
        if (APPLY) {
            await prisma.billingService.create({
                data: {
                    id: idOf(doc),
                    name: doc.name.trim(),
                    category: CATEGORY[doc.category] ?? 'OTHER',
                    price: money(doc.price),
                    createdAt: createdAtOf(doc),
                },
            });
        }
        tally('services', 'created');
    }
    return serviceByCode;
}
async function migrateProfile() {
    const [old] = await readAll('profile');
    if (!old)
        return;
    const current = await getClinicProfile();
    // Only fill fields the new desk still has at their defaults — never undo an edit made there
    const data = {};
    for (const field of ['name', 'tagline', 'email', 'phone', 'registrationNo', 'address', 'currency', 'billPrefix']) {
        const value = text(old[field]);
        const untouched = current[field] === (DEFAULT_PROFILE_TEXT[field] ?? '');
        if (value && untouched && value !== current[field] && value !== LEGACY_SEED_PROFILE[field])
            data[field] = value;
    }
    const oldSeq = int(old.nextBillSeq) ?? 0;
    if (oldSeq > current.nextBillSeq)
        data.nextBillSeq = oldSeq;
    console.log('Clinic profile updates:', Object.keys(data).length ? data : 'none');
    if (APPLY && Object.keys(data).length) {
        await prisma.clinicProfile.update({ where: { key: PROFILE_KEY }, data });
    }
}
async function migratePatients() {
    const patients = await readAll('patients');
    const patientIdByCode = new Map();
    for (const doc of patients) {
        const id = idOf(doc);
        if (await prisma.clinicPatient.findUnique({ where: { id } })) {
            patientIdByCode.set(doc.id, id);
            tally('patients', 'skipped');
            continue;
        }
        if (await prisma.clinicPatient.findUnique({ where: { code: doc.id } })) {
            warnings.push(`Patient ${doc.id} (${doc.name}) skipped — that code is already used by a different patient`);
            tally('patients', 'skipped');
            continue;
        }
        if (doc.bloodGroup)
            warnings.push(`Patient ${doc.id} (${doc.name}): blood group ${doc.bloodGroup} not kept — no such field now`);
        if (APPLY) {
            await prisma.clinicPatient.create({
                data: {
                    id,
                    code: doc.id,
                    name: doc.name.trim(),
                    age: int(doc.age),
                    gender: GENDER[doc.gender] ?? null,
                    phone: text(doc.phone),
                    phoneDigits: phoneDigitsOf(doc.phone),
                    email: text(doc.email),
                    address: text(doc.address),
                    guardianName: text(doc.guardianName),
                    registeredOn: dayOf(doc, 'date'),
                    status: doc.status === 'Inactive' ? 'INACTIVE' : 'ACTIVE',
                    createdAt: createdAtOf(doc),
                },
            });
        }
        patientIdByCode.set(doc.id, id);
        tally('patients', 'created');
    }
    return patientIdByCode;
}
async function migrateBills(patientIdByCode, serviceByCode) {
    const bills = await readAll('bills');
    const imported = [];
    const billIdByNumber = new Map();
    for (const doc of bills) {
        const id = idOf(doc);
        const patientId = patientIdByCode.get(doc.patientId);
        if (!patientId) {
            warnings.push(`Bill ${doc.id} skipped — its patient ${doc.patientId} was not imported`);
            tally('bills', 'skipped');
            continue;
        }
        if (await prisma.bill.findUnique({ where: { id } })) {
            billIdByNumber.set(doc.id, id);
            tally('bills', 'skipped');
            continue;
        }
        if (await prisma.bill.findUnique({ where: { number: doc.id } })) {
            warnings.push(`Bill ${doc.id} skipped — that bill number is already used in the new desk`);
            tally('bills', 'skipped');
            continue;
        }
        const method = METHOD[doc.paymentMode] ?? 'CASH';
        const createdAt = createdAtOf(doc);
        if (APPLY) {
            await prisma.bill.create({
                data: {
                    id,
                    number: doc.id,
                    patientId,
                    patientName: doc.patientName,
                    patientPhone: text(doc.patientPhone),
                    doctor: text(doc.doctor),
                    billDate: dayOf(doc, 'date'),
                    items: (doc.items ?? []).map((item) => {
                        const service = serviceByCode.get(item.serviceId);
                        return {
                            serviceId: service && service.name === item.service ? service.id : item.serviceId,
                            name: item.service,
                            category: CATEGORY[item.category] ?? 'OTHER',
                            quantity: int(item.quantity) ?? 1,
                            price: money(item.price),
                        };
                    }),
                    subtotal: money(doc.subtotal),
                    discount: money(doc.discount),
                    amount: money(doc.amount),
                    paidAmount: money(doc.paidAmount),
                    status: doc.status === 'Paid' ? 'PAID' : 'PENDING',
                    paymentMode: method,
                    notes: text(doc.notes),
                    createdById: IMPORTED_BY.id,
                    createdByName: IMPORTED_BY.name,
                    createdAt,
                },
            });
        }
        billIdByNumber.set(doc.id, id);
        imported.push({ id, number: doc.id, paidAmount: money(doc.paidAmount), method, createdAt });
        tally('bills', 'created');
    }
    return { billIdByNumber, imported };
}
async function migratePayments(billIdByNumber) {
    const payments = await readAll('payments');
    const coveredByBill = new Map();
    for (const doc of payments) {
        const id = idOf(doc);
        // Linked only through billId, as in the old app — billNo alone was sometimes a different patient's bill
        const billId = doc.billId ? (billIdByNumber.get(doc.billId) ?? null) : null;
        const status = doc.status === 'success' ? 'SUCCESS' : 'FAILED';
        if (billId && status === 'SUCCESS')
            coveredByBill.set(billId, (coveredByBill.get(billId) ?? 0) + money(doc.amount));
        if (await prisma.billPayment.findUnique({ where: { id } })) {
            tally('payments', 'skipped');
            continue;
        }
        if (await prisma.billPayment.findUnique({ where: { code: doc.id } })) {
            warnings.push(`Payment ${doc.id} skipped — that code is already used in the new desk`);
            tally('payments', 'skipped');
            continue;
        }
        const onlineMethod = doc.method === 'Card' ? 'card' : doc.method === 'UPI' ? 'upi' : null;
        const onlineDetail = doc.method === 'Card' && doc.cardLast4
            ? `${doc.cardBrand ?? 'Card'} ••${doc.cardLast4}`
            : doc.method === 'UPI'
                ? text(doc.upiId)
                : null;
        // A card/UPI attempt the old app left pending can never finish now
        const reference = [text(doc.reference), doc.status === 'pending' ? 'Never completed in the old billing software' : null]
            .filter(Boolean)
            .join(' · ');
        if (APPLY) {
            await prisma.billPayment.create({
                data: {
                    id,
                    code: doc.id,
                    billId,
                    billNumber: text(doc.billNo) ?? text(doc.billId),
                    patientName: text(doc.patientName),
                    method: METHOD[doc.method] ?? 'CASH',
                    amount: money(doc.amount),
                    status,
                    reference: reference || null,
                    onlineMethod,
                    onlineDetail,
                    collectedById: IMPORTED_BY.id,
                    collectedByName: IMPORTED_BY.name,
                    createdAt: createdAtOf(doc),
                },
            });
        }
        tally('payments', 'created');
    }
    return coveredByBill;
}
// Reports and the day log count money from the ledger, so a bill the old app marked paid
// without a ledger row gets one for the uncovered amount.
async function backfillLedger(imported, coveredByBill) {
    for (const bill of imported) {
        const missing = bill.paidAmount - (coveredByBill.get(bill.id) ?? 0);
        if (missing <= 0)
            continue;
        const code = `TXN-L${bill.id.slice(-8).toUpperCase()}`;
        if (await prisma.billPayment.findUnique({ where: { code } })) {
            tally('ledger backfill', 'skipped');
            continue;
        }
        if (APPLY) {
            await prisma.billPayment.create({
                data: {
                    code,
                    billId: bill.id,
                    billNumber: bill.number,
                    method: bill.method,
                    amount: missing,
                    status: 'SUCCESS',
                    reference: 'Collected in the old billing software',
                    collectedById: IMPORTED_BY.id,
                    collectedByName: IMPORTED_BY.name,
                    createdAt: bill.createdAt,
                },
            });
        }
        tally('ledger backfill', 'created');
    }
}
function medicinesNote(items) {
    if (!items?.length)
        return null;
    const lines = items.map((item, index) => {
        const detail = [item.dose, item.frequency, item.timing, item.duration, item.notes].map(text).filter(Boolean);
        return `${index + 1}. ${item.name}${detail.length ? ` — ${detail.join(' · ')}` : ''}`;
    });
    return `Medicines:\n${lines.join('\n')}`;
}
async function migratePrescriptions(patientIdByCode) {
    const prescriptions = await readAll('prescriptions');
    for (const doc of prescriptions) {
        const id = idOf(doc);
        const patientId = patientIdByCode.get(doc.patientId);
        if (!patientId) {
            warnings.push(`Prescription ${doc.id} skipped — its patient ${doc.patientId} was not imported`);
            tally('prescriptions', 'skipped');
            continue;
        }
        if (await prisma.clinicPrescription.findUnique({ where: { id } })) {
            tally('prescriptions', 'skipped');
            continue;
        }
        if (await prisma.clinicPrescription.findUnique({ where: { number: doc.id } })) {
            warnings.push(`Prescription ${doc.id} skipped — that RX number is already used in the new desk`);
            tally('prescriptions', 'skipped');
            continue;
        }
        const photos = Array.isArray(doc.photos) ? doc.photos : [];
        if (APPLY) {
            await prisma.clinicPrescription.create({
                data: {
                    id,
                    number: doc.id,
                    patientId,
                    patientName: doc.patientName,
                    patientAge: int(doc.patientAge),
                    patientGender: GENDER[doc.patientGender] ?? null,
                    patientPhone: text(doc.patientPhone),
                    patientAddress: text(doc.patientAddress),
                    doctor: text(doc.doctor),
                    prescribedOn: dayOf(doc, 'date'),
                    complaint: text(doc.complaint),
                    investigation: text(doc.investigation),
                    diagnosis: text(doc.diagnosis),
                    advice: text(doc.advice),
                    // The new form has no medicine list; keep the old one readable in the note
                    note: [text(doc.note), medicinesNote(doc.items)].filter(Boolean).join('\n\n') || null,
                    followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(doc.followUpDate ?? '') ? clinicDate(doc.followUpDate) : null,
                    photos,
                    photoCount: photos.length,
                    createdById: IMPORTED_BY.id,
                    createdByName: IMPORTED_BY.name,
                    createdAt: createdAtOf(doc),
                },
            });
        }
        tally('prescriptions', 'created');
    }
}
// New PAT-/RX- codes must carry on after the highest imported one
async function bumpCounter(key, prefix, codes) {
    const highest = Math.max(0, ...codes.map((code) => Number(code.replace(`${prefix}-`, ''))).filter(Number.isFinite));
    const current = (await prisma.clinicCounter.findUnique({ where: { key } }))?.seq ?? 0;
    if (highest <= current)
        return;
    console.log(`Counter ${key}: ${current} → ${highest}`);
    if (APPLY) {
        await prisma.clinicCounter.upsert({ where: { key }, create: { key, seq: highest }, update: { seq: highest } });
    }
}
async function main() {
    console.log(`${APPLY ? 'APPLYING' : 'DRY RUN (pass --apply to write)'} — ${SOURCE_URL} → reception billing\n`);
    const serviceByCode = await migrateServices();
    await migrateProfile();
    const patientIdByCode = await migratePatients();
    const { billIdByNumber, imported } = await migrateBills(patientIdByCode, serviceByCode);
    const coveredByBill = await migratePayments(billIdByNumber);
    await backfillLedger(imported, coveredByBill);
    await migratePrescriptions(patientIdByCode);
    await bumpCounter('patient', 'PAT', [...patientIdByCode.keys()]);
    await bumpCounter('prescription', 'RX', (await readAll('prescriptions')).map((doc) => doc.id));
    console.log();
    console.table(stats);
    if (warnings.length)
        console.log(`\nWarnings:\n- ${warnings.join('\n- ')}`);
}
main()
    .catch((error) => {
    console.error(error);
    process.exitCode = 1;
})
    .finally(async () => {
    await legacy.$disconnect();
    await prisma.$disconnect();
});
