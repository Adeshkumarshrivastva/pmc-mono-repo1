import { prisma } from '../../lib/db';
import { getErrorMessage } from '../../lib/utils';
import { author, clinicDate, isObjectId, phoneDigitsOf } from './billing.lib';
// Lazily assigns the manual drag order the first time it's needed, from the existing
// recordDate/createdAt order, so every record ends up with a sortOrder without a migration step.
async function ensureSortOrderBackfilled() {
    const unordered = await prisma.oldRecord.findFirst({ where: { sortOrder: null }, select: { id: true } });
    if (!unordered)
        return;
    const all = await prisma.oldRecord.findMany({
        orderBy: [{ recordDate: 'asc' }, { createdAt: 'asc' }],
        select: { id: true },
    });
    await prisma.$transaction(all.map((record, index) => prisma.oldRecord.update({ where: { id: record.id }, data: { sortOrder: index } })));
}
// On edit every field is overwritten, so clearing a field in the form clears it in the record
function recordData(input) {
    return {
        pmcId: input.pmcId ?? null,
        recordDate: input.recordDate ? clinicDate(input.recordDate) : null,
        name: input.name ?? null,
        age: input.age ?? null,
        gender: input.gender ?? null,
        mobile: input.mobile ?? null,
        mobileDigits: phoneDigitsOf(input.mobile),
        email: input.email ?? null,
        idProof: input.idProof ?? null,
        // Without an ID type there is nothing to attach the photos to
        idFront: input.idProof ? (input.idFront ?? null) : null,
        idBack: input.idProof ? (input.idBack ?? null) : null,
        service: input.service ?? null,
        report: input.report ?? null,
        prescriptionImages: input.prescriptionImages,
    };
}
export async function createOldRecord(c, input) {
    try {
        const { id, name } = author(c);
        const record = await prisma.oldRecord.create({
            data: { ...recordData(input), createdById: id, createdByName: name },
        });
        return c.json({ record }, 201);
    }
    catch (error) {
        return c.json({ error: `Failed to save the record - ${getErrorMessage(error)}` }, 500);
    }
}
export async function listOldRecords(c, query) {
    try {
        await ensureSortOrderBackfilled();
        const search = query.search;
        const digits = search?.replace(/\D/g, '') ?? '';
        const where = search
            ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { pmcId: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    ...(digits.length >= 3 ? [{ mobileDigits: { contains: digits } }] : []),
                ],
            }
            : {};
        const [total, records] = await Promise.all([
            prisma.oldRecord.count({ where }),
            prisma.oldRecord.findMany({
                where,
                // Oldest first (record #1, #2, #3…), manually re-orderable via drag-and-drop
                // (see reorderOldRecords) — sortOrder is the sole ranking key once backfilled.
                orderBy: [{ sortOrder: 'asc' }, { recordDate: 'asc' }, { createdAt: 'asc' }],
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
        ]);
        return c.json({
            data: records,
            pagination: {
                page: query.page,
                pageSize: query.pageSize,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
            },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load old records - ${getErrorMessage(error)}` }, 500);
    }
}
export async function updateOldRecord(c, id, input) {
    try {
        if (!isObjectId(id))
            return c.json({ error: 'Record not found' }, 404);
        const existing = await prisma.oldRecord.findUnique({ where: { id }, select: { id: true } });
        if (!existing)
            return c.json({ error: 'Record not found' }, 404);
        const record = await prisma.oldRecord.update({
            where: { id },
            data: recordData(input),
        });
        return c.json({ record });
    }
    catch (error) {
        return c.json({ error: `Failed to update the record - ${getErrorMessage(error)}` }, 500);
    }
}
// Drag-and-drop reorder of one page's worth of records. The dragged page is always a contiguous
// slice of the global sortOrder sequence, so only the up-to-pageSize slots on that page ever need
// to be reassigned — records on other pages are untouched.
export async function reorderOldRecords(c, input) {
    try {
        await ensureSortOrderBackfilled();
        const { page, pageSize, ids } = input;
        const current = await prisma.oldRecord.findMany({
            orderBy: [{ sortOrder: 'asc' }, { recordDate: 'asc' }, { createdAt: 'asc' }],
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: { id: true, sortOrder: true },
        });
        const currentIds = new Set(current.map((record) => record.id));
        if (ids.length !== current.length || !ids.every((id) => currentIds.has(id))) {
            return c.json({ error: 'This page changed in the meantime - please reload and try again' }, 409);
        }
        const slots = current.map((record) => record.sortOrder).sort((a, b) => a - b);
        await prisma.$transaction(ids.map((id, index) => prisma.oldRecord.update({ where: { id }, data: { sortOrder: slots[index] } })));
        return c.json({ success: true });
    }
    catch (error) {
        return c.json({ error: `Failed to reorder records - ${getErrorMessage(error)}` }, 500);
    }
}
