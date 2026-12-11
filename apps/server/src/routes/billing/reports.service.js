import { prisma } from '../../lib/db';
import dayjs from '../../lib/dayjs';
import { getErrorMessage } from '../../lib/utils';
import { CLINIC_TIMEZONE, clinicDay, startOfClinicDay } from './billing.lib';
const METHODS = ['CASH', 'UPI', 'CARD', 'ONLINE', 'INSURANCE'];
function byMethod(payments) {
    const totals = Object.fromEntries(METHODS.map((method) => [method, 0]));
    for (const payment of payments)
        totals[payment.method] += payment.amount;
    return totals;
}
// What the reception dashboard shows for billing
export async function getBillingSummary(c) {
    try {
        const todayStart = startOfClinicDay();
        const tomorrowStart = dayjs(todayStart).add(1, 'day').toDate();
        const [billsToday, paymentsToday, pendingBills, patientsToday, recentBills, totalPatients] = await Promise.all([
            prisma.bill.findMany({ where: { billDate: { gte: todayStart, lt: tomorrowStart } }, select: { amount: true, patientId: true } }),
            prisma.billPayment.findMany({
                where: { status: 'SUCCESS', createdAt: { gte: todayStart, lt: tomorrowStart } },
                select: { method: true, amount: true },
            }),
            prisma.bill.findMany({
                where: { status: 'PENDING' },
                select: {
                    id: true,
                    number: true,
                    patientName: true,
                    patientPhone: true,
                    amount: true,
                    paidAmount: true,
                    billDate: true,
                },
            }),
            prisma.clinicPatient.findMany({ where: { createdAt: { gte: todayStart, lt: tomorrowStart } }, select: { id: true } }),
            prisma.bill.findMany({ orderBy: { createdAt: 'desc' }, take: 6 }),
            prisma.clinicPatient.count(),
        ]);
        const dues = pendingBills
            .map((bill) => ({ ...bill, due: bill.amount - bill.paidAmount }))
            .sort((a, b) => b.due - a.due);
        return c.json({
            today: {
                bills: billsToday.length,
                billed: billsToday.reduce((sum, bill) => sum + bill.amount, 0),
                collected: paymentsToday.reduce((sum, payment) => sum + payment.amount, 0),
                collectedByMethod: byMethod(paymentsToday),
                newPatients: patientsToday.length,
                // Everyone who walked in today: registered today or billed today, each counted once
                patientsInClinic: new Set([
                    ...patientsToday.map((patient) => patient.id),
                    ...billsToday.flatMap((bill) => (bill.patientId ? [bill.patientId] : [])),
                ]).size,
            },
            outstanding: dues.reduce((sum, bill) => sum + bill.due, 0),
            pendingBills: dues.length,
            topDues: dues.slice(0, 5),
            recentBills,
            totalPatients,
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load billing summary - ${getErrorMessage(error)}` }, 500);
    }
}
export async function getBillingReports(c, yearInput) {
    try {
        const now = dayjs().tz(CLINIC_TIMEZONE);
        const year = yearInput ?? now.year();
        const yearStart = dayjs.tz(`${year}-01-01`, CLINIC_TIMEZONE).toDate();
        const yearEnd = dayjs.tz(`${year + 1}-01-01`, CLINIC_TIMEZONE).toDate();
        const monthStart = now.startOf('month').toDate();
        const [allBills, yearPayments, monthPayments, totalPatients] = await Promise.all([
            prisma.bill.findMany({
                select: { patientId: true, amount: true, paidAmount: true, status: true, billDate: true, items: true },
            }),
            prisma.billPayment.findMany({
                where: { status: 'SUCCESS', createdAt: { gte: yearStart, lt: yearEnd } },
                select: { method: true, amount: true, createdAt: true },
            }),
            prisma.billPayment.findMany({
                where: { status: 'SUCCESS', createdAt: { gte: monthStart } },
                select: { method: true, amount: true },
            }),
            prisma.clinicPatient.count(),
        ]);
        // Every figure below belongs to the chosen year only
        const yearBills = allBills.filter((bill) => dayjs(bill.billDate).tz(CLINIC_TIMEZONE).year() === year);
        const billed = yearBills.reduce((sum, bill) => sum + bill.amount, 0);
        const collected = yearBills.reduce((sum, bill) => sum + bill.paidAmount, 0);
        const pending = yearBills.filter((bill) => bill.status === 'PENDING');
        const monthlyBilled = Array(12).fill(0);
        for (const bill of yearBills) {
            const day = dayjs(bill.billDate).tz(CLINIC_TIMEZONE);
            if (day.year() === year)
                monthlyBilled[day.month()] += bill.amount;
        }
        const monthlyCollected = Array(12).fill(0);
        for (const payment of yearPayments) {
            monthlyCollected[dayjs(payment.createdAt).tz(CLINIC_TIMEZONE).month()] += payment.amount;
        }
        const serviceRevenue = new Map();
        for (const bill of yearBills) {
            for (const item of bill.items) {
                // Hand-typed lines have no serviceId, so group them by name
                const key = item.serviceId || `name:${item.name.trim().toLowerCase()}`;
                const entry = serviceRevenue.get(key) ?? {
                    name: item.name,
                    category: item.category,
                    revenue: 0,
                    quantity: 0,
                };
                entry.revenue += item.quantity * item.price;
                entry.quantity += item.quantity;
                serviceRevenue.set(key, entry);
            }
        }
        return c.json({
            year,
            collectedThisMonth: monthPayments.reduce((sum, payment) => sum + payment.amount, 0),
            collectedThisMonthByMethod: byMethod(monthPayments),
            collectedInYear: yearPayments.reduce((sum, payment) => sum + payment.amount, 0),
            collectedInYearByMethod: byMethod(yearPayments),
            // False when nothing at all was billed or collected in this year
            hasData: yearBills.length > 0 || yearPayments.length > 0,
            billed,
            collected,
            outstanding: pending.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paidAmount), 0),
            pendingCount: pending.length,
            paidCount: yearBills.length - pending.length,
            billCount: yearBills.length,
            collectionRate: billed > 0 ? (collected / billed) * 100 : 0,
            patientsBilled: new Set(yearBills.map((bill) => bill.patientId)).size,
            totalPatients,
            monthlyBilled,
            monthlyCollected,
            topServices: [...serviceRevenue.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load reports - ${getErrorMessage(error)}` }, 500);
    }
}
// Day log: per clinic day, the bills raised, money collected and patients registered
export async function getDayLog(c, days) {
    try {
        const since = dayjs(startOfClinicDay())
            .subtract(days - 1, 'day')
            .toDate();
        const [bills, payments, patients] = await Promise.all([
            prisma.bill.findMany({
                where: { billDate: { gte: since } },
                select: {
                    id: true,
                    number: true,
                    patientName: true,
                    status: true,
                    amount: true,
                    paidAmount: true,
                    billDate: true,
                },
                orderBy: { createdAt: 'asc' },
            }),
            prisma.billPayment.findMany({
                where: { status: 'SUCCESS', createdAt: { gte: since } },
                select: { amount: true, method: true, createdAt: true },
            }),
            prisma.clinicPatient.findMany({
                where: { createdAt: { gte: since } },
                select: { id: true, code: true, name: true, createdAt: true },
            }),
        ]);
        const map = new Map();
        const entry = (date) => {
            let day = map.get(date);
            if (!day) {
                day = { date, bills: [], billed: 0, collected: 0, dues: 0, patients: [] };
                map.set(date, day);
            }
            return day;
        };
        for (const bill of bills) {
            const day = entry(clinicDay(bill.billDate));
            day.bills.push(bill);
            day.billed += bill.amount;
            day.dues += Math.max(0, bill.amount - bill.paidAmount);
        }
        for (const payment of payments)
            entry(clinicDay(payment.createdAt)).collected += payment.amount;
        for (const patient of patients)
            entry(clinicDay(patient.createdAt)).patients.push(patient);
        const result = [...map.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
        return c.json({
            days: result,
            totals: {
                activeDays: result.length,
                bills: bills.length,
                billed: bills.reduce((sum, bill) => sum + bill.amount, 0),
                collected: payments.reduce((sum, payment) => sum + payment.amount, 0),
                patientsAdded: patients.length,
            },
        });
    }
    catch (error) {
        return c.json({ error: `Failed to load day log - ${getErrorMessage(error)}` }, 500);
    }
}
