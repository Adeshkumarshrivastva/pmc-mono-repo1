'use server'

import { getPayloadClient } from '@/payload/client'
import { getUserSession } from '@/lib/auth'
import { redirect } from 'next/navigation'

export async function submitDailyUpdate(formData: FormData) {
  try {
    const session = await getUserSession()

    if (!session) {
      redirect('/signin')
    }

    const email = session.user.email
    if (!email) {
      redirect('/signin')
    }

    const date = formData.get('date') as string
    const personName = formData.get('personName') as string
    const personMobile = formData.get('personMobile') as string
    const personEmail = formData.get('personEmail') as string | null
    const description = formData.get('description') as string
    const taskId = formData.get('taskId') as string | null
    const photo = formData.get('photo') as string | null
    const pdfUrl = formData.get('pdfUrl') as string | null
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'daily-updates',
      data: {
        ambassadorEmail: email,
        task: taskId || undefined,
        date,
        personName,
        personMobile,
        personEmail: personEmail || undefined,
        description,
        photo: photo || undefined,
        pdfUrl: pdfUrl || undefined,
        status: 'submitted',
      },
    })

    return { success: true }
  } catch (error) {
    console.error(error)
    return { success: false, error: 'Failed to submit daily update' }
  }
}
