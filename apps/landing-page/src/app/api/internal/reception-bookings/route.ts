import { promises as fs } from 'fs'
import path from 'path'
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { isInternalRequest } from '@/lib/internal-auth'
import type { Store } from '@/lib/mind-check/store'

export const dynamic = 'force-dynamic'

// Same file lib/mind-check/store.ts writes; read directly so a GET never creates it.
async function readPackageOrders(): Promise<Store['orders']> {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), 'data', 'records.json'), 'utf-8')
    return (JSON.parse(raw) as Partial<Store>).orders ?? []
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

// Website bookings for the reception desk in apps/server (server-to-server only).
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayloadClient()
  const [appointments, outings, packageOrders] = await Promise.all([
    payload.find({
      collection: 'appointments',
      pagination: false,
      depth: 0,
      sort: '-createdAt',
      overrideAccess: true,
    }),
    payload.find({
      collection: 'leads',
      where: { serviceName: { equals: 'Outing Booking' } },
      pagination: false,
      depth: 0,
      sort: '-createdAt',
      overrideAccess: true,
    }),
    readPackageOrders(),
  ])

  return NextResponse.json({
    trialSessions: appointments.docs.map((doc) => ({
      id: doc.id,
      fullName: doc.fullName,
      phone: doc.phone,
      email: doc.email ?? null,
      dateTime: doc.dateTime ?? null,
      amount: doc.amount ?? null,
      currency: doc.currency ?? 'INR',
      paymentStatus: doc.paymentStatus ?? null,
      category: doc.category ?? null,
      message: doc.message ?? null,
      createdAt: doc.createdAt,
    })),
    packageOrders: packageOrders.map((order) => ({
      id: order.id,
      name: order.customer?.name ?? '',
      phone: order.customer?.phone ?? '',
      email: order.customer?.email || null,
      city: order.customer?.city || null,
      items: (order.items ?? []).map((item) => ({ name: item.name, price: item.price })),
      total: order.total ?? 0,
      currency: order.currency ?? 'INR',
      status: order.status,
      createdAt: order.createdAt,
    })),
    outings: outings.docs.map((doc) => ({
      id: doc.id,
      fullName: doc.fullName,
      phone: doc.phone,
      email: doc.email ?? null,
      message: doc.message ?? null,
      createdAt: doc.createdAt,
    })),
  })
}
