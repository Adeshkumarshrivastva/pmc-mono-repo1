import { PDFDocument, StandardFonts } from 'pdf-lib'
import type { ClinicPatient, ClinicPrescription, ClinicProfile } from '../generated/prisma'
import { A4, COLOR, LEFT, PdfWriter, RIGHT, embedLogo } from './bill-pdf'
import dayjs from './dayjs'

const CLINIC_TIMEZONE = 'Asia/Kolkata'
const GENDER_LABELS = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' } as const

const day = (date: Date) => dayjs(date).tz(CLINIC_TIMEZONE).format('DD-MM-YYYY')

export type PrescriptionPdfData = {
  prescription: ClinicPrescription
  patient: ClinicPatient | null
  profile: ClinicProfile
}

// The letterhead prescription as reception prints it: details filled in, the medicines left blank
// for the doctor to write by hand.
export async function generatePrescriptionPDF({ prescription: rx, patient, profile }: PrescriptionPdfData) {
  const doc = await PDFDocument.create()
  doc.setTitle(rx.number)
  doc.setAuthor(profile.name)
  const [regular, bold, logo] = await Promise.all([
    doc.embedFont(StandardFonts.Helvetica),
    doc.embedFont(StandardFonts.HelveticaBold),
    embedLogo(doc),
  ])
  const pdf = new PdfWriter(doc, regular, bold)

  // Header
  let textX = LEFT
  if (logo) {
    const height = 52
    const width = (logo.width / logo.height) * height
    pdf.page.drawImage(logo, { x: LEFT, y: pdf.y - height, width, height })
    textX = LEFT + width + 14
  }
  pdf.text(profile.name, textX, pdf.y - 20, { size: 17, bold: true, color: COLOR.brand })
  pdf.text(profile.phone ?? '', textX, pdf.y - 38, { size: 10, color: COLOR.muted })
  pdf.y -= 64
  pdf.rule(pdf.y)
  pdf.y -= 22

  pdf.text(`Patient ID: ${patient?.code ?? '-'}`, LEFT, pdf.y, { size: 10, color: COLOR.muted })
  pdf.text(`Date: ${day(rx.prescribedOn)}`, RIGHT, pdf.y, { size: 10, align: 'right', bold: true })
  pdf.y -= 26

  const line = (label: string, value: string) => {
    for (const [i, row] of pdf.wrap(value || '-', RIGHT - LEFT - 80, 11).entries()) {
      pdf.ensure(16)
      if (i === 0) pdf.text(`${label}:`, LEFT, pdf.y, { size: 11, bold: true, color: COLOR.muted })
      pdf.text(row, LEFT + 80, pdf.y, { size: 11 })
      pdf.y -= 16
    }
  }
  line('Name', rx.patientName)
  line(
    'Age / Gender',
    [rx.patientAge != null ? String(rx.patientAge) : '', rx.patientGender ? GENDER_LABELS[rx.patientGender] : '']
      .filter(Boolean)
      .join(' / '),
  )
  line('Phone', rx.patientPhone ?? '')
  line('Address', rx.patientAddress ?? '')
  line('Doctor', rx.doctor ?? '')
  pdf.y -= 4
  pdf.rule(pdf.y)
  pdf.y -= 20

  if (rx.complaint) line('Complaint', rx.complaint)
  if (rx.investigation) line('Investigation', rx.investigation)
  if (rx.diagnosis) line('Diagnosis', rx.diagnosis)

  // Space for the handwritten medicines
  pdf.y -= 14
  pdf.text('Rx', LEFT, pdf.y, { size: 24, bold: true, color: COLOR.brand })

  if (rx.followUpDate) {
    pdf.text(`Follow-up: ${day(rx.followUpDate)}`, LEFT, 70, { size: 11, bold: true })
  }
  pdf.text('Doctor signature', RIGHT, 70, { size: 10, align: 'right', color: COLOR.muted })

  return Buffer.from(await doc.save())
}

// The doctor's handwritten page(s), photographed and uploaded, as one PDF (one photo per page).
export async function generateHandwrittenPDF(title: string, photos: string[]) {
  const doc = await PDFDocument.create()
  doc.setTitle(title)
  for (const photo of photos) {
    const [, mime, base64] = /^data:(image\/[\w+.-]+);base64,(.*)$/s.exec(photo) ?? []
    if (!base64) continue
    const bytes = Buffer.from(base64, 'base64')
    const image = mime === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)
    const scale = Math.min((A4[0] - 40) / image.width, (A4[1] - 40) / image.height, 1)
    const width = image.width * scale
    const height = image.height * scale
    const page = doc.addPage(A4)
    page.drawImage(image, { x: (A4[0] - width) / 2, y: (A4[1] - height) / 2, width, height })
  }
  return Buffer.from(await doc.save())
}
