import nodemailer, { type Transporter } from 'nodemailer'
import { env } from './env'

let transporter: Transporter | null = null

export const isMailerConfigured = () => Boolean(env.SMTP_USER && env.SMTP_PASS)

// SMTP (Gmail by default): bill PDFs and booking confirmations
export async function sendMail(params: {
  to: string
  cc?: string[]
  subject: string
  html: string
  fromName?: string
  attachments?: { filename: string; content: Buffer; contentType?: string }[]
}) {
  if (!isMailerConfigured()) throw new Error('SMTP_USER / SMTP_PASS are not set')
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  })
  await transporter.sendMail({
    from: env.SMTP_FROM ?? (params.fromName ? `"${params.fromName}" <${env.SMTP_USER}>` : env.SMTP_USER),
    to: params.to,
    cc: params.cc,
    subject: params.subject,
    html: params.html,
    attachments: params.attachments,
  })
}
