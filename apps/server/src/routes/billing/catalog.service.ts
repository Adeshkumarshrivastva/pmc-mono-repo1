import type { C } from '../../lib/context'
import { prisma } from '../../lib/db'
import { getErrorMessage } from '../../lib/utils'
import { getClinicProfile, isObjectId, PROFILE_KEY } from './billing.lib'
import type { UpdateProfileInput } from './billing.input'
import type { BillingServiceCategory } from '../../generated/prisma'

type ServiceInput = { name: string; category: BillingServiceCategory; price: number }

export async function listBillingServices(c: C, search?: string) {
  try {
    const [services, bills] = await Promise.all([
      prisma.billingService.findMany({
        where: search ? { name: { contains: search, mode: 'insensitive' } } : {},
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
      prisma.bill.findMany({ select: { items: true } }),
    ])

    const timesBilled = new Map<string, number>()
    for (const bill of bills) {
      for (const item of bill.items) {
        timesBilled.set(item.serviceId, (timesBilled.get(item.serviceId) ?? 0) + item.quantity)
      }
    }

    return c.json({
      services: services.map((service) => ({ ...service, timesBilled: timesBilled.get(service.id) ?? 0 })),
    })
  } catch (error) {
    return c.json({ error: `Failed to load services - ${getErrorMessage(error)}` }, 500)
  }
}

export async function createBillingService(c: C, input: ServiceInput) {
  try {
    const service = await prisma.billingService.create({ data: input })
    return c.json({ service }, 201)
  } catch (error) {
    return c.json({ error: `Failed to add service - ${getErrorMessage(error)}` }, 500)
  }
}

export async function updateBillingService(c: C, id: string, input: Partial<ServiceInput>) {
  try {
    if (!isObjectId(id) || !(await prisma.billingService.findUnique({ where: { id } }))) {
      return c.json({ error: 'Service not found' }, 404)
    }
    const service = await prisma.billingService.update({ where: { id }, data: input })
    return c.json({ service })
  } catch (error) {
    return c.json({ error: `Failed to update service - ${getErrorMessage(error)}` }, 500)
  }
}

// Past bills keep their own snapshot of the line, so removing a service never changes history
export async function deleteBillingService(c: C, id: string) {
  try {
    if (!isObjectId(id) || !(await prisma.billingService.findUnique({ where: { id } }))) {
      return c.json({ error: 'Service not found' }, 404)
    }
    await prisma.billingService.delete({ where: { id } })
    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to remove service - ${getErrorMessage(error)}` }, 500)
  }
}

async function profileWithPatientSeq<T extends object>(profile: T) {
  const counter = await prisma.clinicCounter.findUnique({ where: { key: 'patient' } })
  return { ...profile, nextPatientSeq: (counter?.seq ?? 0) + 1 }
}

export async function getProfile(c: C) {
  try {
    return c.json({ profile: await profileWithPatientSeq(await getClinicProfile()) })
  } catch (error) {
    return c.json({ error: `Failed to load clinic profile - ${getErrorMessage(error)}` }, 500)
  }
}

export async function updateProfile(c: C, input: UpdateProfileInput) {
  try {
    await getClinicProfile()
    const { nextPatientSeq, ...data } = input
    if (nextPatientSeq !== undefined) {
      // The patient counter holds the last number handed out
      await prisma.clinicCounter.upsert({
        where: { key: 'patient' },
        create: { key: 'patient', seq: nextPatientSeq - 1 },
        update: { seq: nextPatientSeq - 1 },
      })
    }
    const profile = await prisma.clinicProfile.update({ where: { key: PROFILE_KEY }, data })
    return c.json({ profile: await profileWithPatientSeq(profile) })
  } catch (error) {
    return c.json({ error: `Failed to update clinic profile - ${getErrorMessage(error)}` }, 500)
  }
}

// Doctors to pick from on bills and prescriptions (free text is still allowed)
export async function listDoctors(c: C) {
  try {
    const experts = await prisma.expert.findMany({
      where: { isDeleted: false },
      select: { id: true, name: true, type: true },
      orderBy: { name: 'asc' },
    })
    return c.json({ doctors: experts })
  } catch (error) {
    return c.json({ error: `Failed to load doctors - ${getErrorMessage(error)}` }, 500)
  }
}
