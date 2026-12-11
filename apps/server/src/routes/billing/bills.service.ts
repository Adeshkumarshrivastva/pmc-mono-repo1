import type z from 'zod'
import type { C } from '../../lib/context'
import { generateBillPDF } from '../../lib/bill-pdf'
import { prisma } from '../../lib/db'
import { getErrorMessage } from '../../lib/utils'
import type { Prisma } from '../../generated/prisma'
import { billPdfFilename, loadBillPdfData, prepareBillShare, ShareError } from './bill-delivery'
import {
  author,
  billStatusFor,
  clinicDate,
  collector,
  findBill,
  findBillPayment,
  genCode,
  isUniqueViolation,
  nextBillNumber,
  syncPaidAmount,
} from './billing.lib'
import { createClinicPatient, findClinicPatient } from './patients.service'
import type {
  attachPaymentInput,
  billManualPaymentInput,
  CreateBillInput,
  ListBillsQuery,
  updateBillInput,
} from './billing.input'


function billSearchWhere(search: string | undefined): Prisma.BillWhereInput {
  if (!search) return {}
  const digits = search.replace(/\D/g, '')
  return {
    OR: [
      { number: { contains: search, mode: 'insensitive' } },
      { patientName: { contains: search, mode: 'insensitive' } },
      { doctor: { contains: search, mode: 'insensitive' } },
      ...(digits.length >= 3 ? [{ patientPhone: { contains: digits } }] : []),
    ],
  }
}

export async function listBills(c: C, query: ListBillsQuery) {
  try {
    const scoped: Prisma.BillWhereInput = {
      ...billSearchWhere(query.search),
      ...(query.patientId && { patientId: query.patientId }),
      ...((query.from || query.to) && {
        billDate: {
          ...(query.from && { gte: clinicDate(query.from) }),
          ...(query.to && { lte: clinicDate(query.to) }),
        },
      }),
    }
    const where: Prisma.BillWhereInput = { ...scoped, ...(query.status && { status: query.status }) }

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
    ])

    const countOf = (status: 'PENDING' | 'PAID') => byStatus.find((row) => row.status === status)?._count._all ?? 0
    const billed = totals._sum.amount ?? 0
    const collected = totals._sum.paidAmount ?? 0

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
    })
  } catch (error) {
    return c.json({ error: `Failed to load bills - ${getErrorMessage(error)}` }, 500)
  }
}

export async function getBill(c: C, idOrNumber: string) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)
    const [payments, patient] = await Promise.all([
      prisma.billPayment.findMany({ where: { billId: bill.id }, orderBy: { createdAt: 'asc' } }),
      prisma.clinicPatient.findUnique({ where: { id: bill.patientId } }),
    ])
    return c.json({ bill, payments, patient })
  } catch (error) {
    return c.json({ error: `Failed to load bill - ${getErrorMessage(error)}` }, 500)
  }
}

export async function createBill(c: C, input: CreateBillInput) {
  try {
    const user = author(c)

    // Lines are typed in by hand, so they aren't linked to a price-list entry
    const items = input.items.map((line) => ({
      serviceId: '',
      name: line.name,
      category: 'OTHER' as const,
      quantity: line.quantity,
      price: line.price,
    }))
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
    const discount = Math.round(Math.min(subtotal, input.discount))
    const amount = Math.max(0, subtotal - discount)

    // A Razorpay payment that already went through is the source of truth for what was paid
    let linkedPayment = null
    if (input.paymentId) {
      linkedPayment = await findBillPayment(input.paymentId)
      if (!linkedPayment) return c.json({ error: 'The linked payment was not found' }, 400)
      if (linkedPayment.status !== 'SUCCESS') return c.json({ error: 'That payment has not completed yet' }, 400)
      if (linkedPayment.billId) return c.json({ error: 'That payment is already attached to another bill' }, 400)
    } else if (input.amountReceived > amount) {
      return c.json({ error: 'Amount received is more than the bill total' }, 400)
    } else if (input.amountReceived > 0 && input.paymentMode === 'ONLINE') {
      return c.json({ error: 'Choose Cash, UPI or Card for a payment received at the counter' }, 400)
    }

    if (input.number && (await prisma.bill.findUnique({ where: { number: input.number } }))) {
      return c.json({ error: `Bill number ${input.number} is already in use — pick another` }, 409)
    }

    const patient = input.patientId
      ? await findClinicPatient(input.patientId)
      : await createClinicPatient(input.newPatient!, user.id)
    if (!patient) return c.json({ error: 'Patient not found' }, 400)

    const receivedAtCounter = linkedPayment ? 0 : input.amountReceived
    const paidAmount = linkedPayment ? Math.min(amount, linkedPayment.amount) : receivedAtCounter
    const paymentMode = linkedPayment?.method ?? input.paymentMode

    let bill = null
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
        })
      } catch (error) {
        // An auto number collided with a hand-typed one — claim the next
        if (!isUniqueViolation(error) || input.number) throw error
      }
    }
    if (!bill) return c.json({ error: 'Could not allocate a bill number' }, 500)

    if (linkedPayment) {
      await prisma.billPayment.update({
        where: { id: linkedPayment.id },
        data: { billId: bill.id, billNumber: bill.number, patientName: bill.patientName },
      })
    } else if (receivedAtCounter > 0) {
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
      })
    }

    // The PDF goes to the patient on WhatsApp + email in the background — saving doesn't wait on it

    return c.json({ bill }, 201)
  } catch (error) {
    return c.json({ error: `Failed to create bill - ${getErrorMessage(error)}` }, 500)
  }
}

export async function attachPaymentToBill(c: C, idOrNumber: string, input: z.infer<typeof attachPaymentInput>) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)
    const payment = await findBillPayment(input.paymentId)
    if (!payment) return c.json({ error: 'The payment was not found' }, 400)
    if (payment.status !== 'SUCCESS') return c.json({ error: 'That payment has not completed yet' }, 400)
    if (payment.billId && payment.billId !== bill.id) {
      return c.json({ error: 'That payment is already attached to another bill' }, 400)
    }

    if (payment.billId !== bill.id) {
      const due = bill.amount - bill.paidAmount
      if (payment.amount > due) return c.json({ error: 'That payment is more than the balance due' }, 400)
      await prisma.billPayment.update({
        where: { id: payment.id },
        data: { billId: bill.id, billNumber: bill.number, patientName: bill.patientName },
      })
    }

    return c.json({ bill: await syncPaidAmount(bill, payment.method) })
  } catch (error) {
    return c.json({ error: `Failed to record payment - ${getErrorMessage(error)}` }, 500)
  }
}

// Cash / UPI / Card at the counter: booked straight onto the bill, after checking the balance
export async function recordManualPayment(c: C, idOrNumber: string, input: z.infer<typeof billManualPaymentInput>) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)
    if (input.amount > bill.amount - bill.paidAmount) {
      return c.json({ error: 'That is more than the balance due' }, 400)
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
    })
    return c.json({ payment, bill: await syncPaidAmount(bill, input.method) }, 201)
  } catch (error) {
    return c.json({ error: `Failed to record payment - ${getErrorMessage(error)}` }, 500)
  }
}

export async function downloadBillPdf(c: C, idOrNumber: string) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)
    const pdf = await generateBillPDF(await loadBillPdfData(bill))
    return c.body(new Uint8Array(pdf), 200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${billPdfFilename(bill)}"`,
    })
  } catch (error) {
    return c.json({ error: `Failed to make the PDF - ${getErrorMessage(error)}` }, 500)
  }
}

// "Send on WhatsApp" on the bill page: returns the PDF link + message, the portal opens reception's own WhatsApp
export async function shareBill(c: C, idOrNumber: string) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)
    return c.json(await prepareBillShare(c, bill))
  } catch (error) {
    if (error instanceof ShareError) return c.json({ error: error.message }, 400)
    return c.json({ error: `Failed to prepare the bill - ${getErrorMessage(error)}` }, 500)
  }
}

// Fixes a wrongly made bill. Totals are recalculated here; if the received amount or mode was
// wrong, the hand-typed ledger rows are corrected too so day log and reports stay right.
export async function updateBill(c: C, idOrNumber: string, input: z.infer<typeof updateBillInput>) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)

    // Lines that keep their name keep their price-list link
    const items =
      input.items?.map((line) => {
        const previous = bill.items.find((item) => item.name === line.name)
        return {
          serviceId: previous?.serviceId ?? '',
          name: line.name,
          category: previous?.category ?? ('OTHER' as const),
          quantity: line.quantity,
          price: line.price,
        }
      }) ?? bill.items
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
    const discount = Math.round(Math.min(subtotal, input.discount ?? bill.discount))
    const amount = Math.max(0, subtotal - discount)

    const paidAmount = input.amountReceived ?? bill.paidAmount
    if (paidAmount > amount) {
      return c.json({ error: `Amount received (Rs. ${paidAmount}) is more than the bill total (Rs. ${amount})` }, 400)
    }
    const amountChanged = paidAmount !== bill.paidAmount
    const modeChanged = Boolean(input.paymentMode) && input.paymentMode !== bill.paymentMode
    const paymentMode = input.paymentMode ?? bill.paymentMode

    const ledger = []
    if (amountChanged || modeChanged) {
      const payments = await prisma.billPayment.findMany({
        where: { billId: bill.id, status: 'SUCCESS' },
        orderBy: { createdAt: 'asc' },
      })
      // Razorpay money is real and is never rewritten
      const online = payments.filter((payment) => payment.method === 'ONLINE')
      const counter = payments.filter((payment) => payment.method !== 'ONLINE')
      const onlineTotal = online.reduce((sum, payment) => sum + payment.amount, 0)
      const counterMode = input.paymentMode ?? (bill.paymentMode === 'ONLINE' ? 'CASH' : bill.paymentMode)

      if (amountChanged) {
        if (paidAmount < onlineTotal) {
          return c.json({ error: `Rs. ${onlineTotal} was paid online, so the received amount can't be less` }, 400)
        }
        ledger.push(prisma.billPayment.deleteMany({ where: { id: { in: counter.map((payment) => payment.id) } } }))
        if (paidAmount > onlineTotal) {
          const user = author(c)
          ledger.push(
            prisma.billPayment.create({
              data: {
                code: genCode('TXN'),
                // Keeps the correction on the day the money was originally taken
                createdAt: counter[0]?.createdAt,
                billId: bill.id,
                billNumber: bill.number,
                patientName: bill.patientName,
                method: counterMode,
                amount: paidAmount - onlineTotal,
                status: 'SUCCESS',
                reference: counterMode === 'CASH' ? 'CASH' : genCode('REF'),
                collectedById: counter[0]?.collectedById ?? user.id,
                collectedByName: counter[0] ? counter[0].collectedByName : user.name,
              },
            }),
          )
        }
      } else {
        ledger.push(
          prisma.billPayment.updateMany({
            where: { id: { in: counter.map((payment) => payment.id) } },
            data: { method: counterMode },
          }),
        )
      }
    }

    // The patient's copy is out of date once anything printed on it changes
    const reprint = Boolean(input.items) || discount !== bill.discount || amountChanged

    await prisma.$transaction([
      ...ledger,
      prisma.bill.update({
        where: { id: bill.id },
        data: {
          ...(input.doctor !== undefined && { doctor: input.doctor || null }),
          ...(input.notes !== undefined && { notes: input.notes || null }),
          ...(input.billDate && { billDate: clinicDate(input.billDate) }),
          items,
          subtotal,
          discount,
          amount,
          paidAmount,
          status: billStatusFor(amount, paidAmount),
          paymentMode,
          ...(reprint && { whatsappSentAt: null }),
        },
      }),
    ])
    return c.json({ bill: await findBill(bill.id) })
  } catch (error) {
    return c.json({ error: `Failed to update bill - ${getErrorMessage(error)}` }, 500)
  }
}

// Removes a bill made by mistake, along with its counter payments (so collections stay right)
export async function deleteBill(c: C, idOrNumber: string) {
  try {
    const bill = await findBill(idOrNumber)
    if (!bill) return c.json({ error: 'Bill not found' }, 404)

    await prisma.$transaction([
      // A Razorpay payment (older bills) is money actually received: it stays in the ledger, unattached
      prisma.billPayment.updateMany({
        where: { billId: bill.id, method: 'ONLINE', status: 'SUCCESS' },
        data: { billId: null },
      }),
      prisma.billPayment.deleteMany({
        where: { billId: bill.id, NOT: { method: 'ONLINE', status: 'SUCCESS' } },
      }),
      prisma.bill.delete({ where: { id: bill.id } }),
    ])
    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to delete bill - ${getErrorMessage(error)}` }, 500)
  }
}
