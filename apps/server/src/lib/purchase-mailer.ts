import nodemailer, { type Transporter } from 'nodemailer'
import { env } from './env'

let transporter: Transporter | null = null

function isConfigured() {
  return Boolean((env.PURCHASE_EMAIL_USER && env.PURCHASE_EMAIL_PASS) || (env.SMTP_USER && env.SMTP_PASS))
}

function getTransporter() {
  if (transporter) return transporter
  const user = env.PURCHASE_EMAIL_USER || env.SMTP_USER
  const pass = env.PURCHASE_EMAIL_PASS || env.SMTP_PASS
  const host = env.PURCHASE_EMAIL_HOST || (env.PURCHASE_EMAIL_USER ? 'smtp.zoho.in' : env.SMTP_HOST)
  const port = env.PURCHASE_EMAIL_PORT || (env.PURCHASE_EMAIL_USER ? 587 : env.SMTP_PORT)
  transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
  return transporter
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

export type PurchaseEmailInput = {
  to: string
  name: string
  itemTitle: string
  amount: number
  kind: string
}

// Confirmation email sent right after a successful purchase (academy material, package,
// card). Never throws — a notification failure must not surface as a purchase failure.
export async function sendPurchaseConfirmationEmail(input: PurchaseEmailInput): Promise<boolean> {
  if (!isConfigured()) {
    console.warn(`[purchase-mail] No email credentials configured, skipping email to ${input.to}`)
    return false
  }

  const name = escapeHtml(input.name || 'there')
  const itemTitle = escapeHtml(input.itemTitle)
  const amount = formatAmount(input.amount)
  const subject = `Congratulations! Your purchase of ${input.itemTitle} is confirmed — Positive Mind Care`

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; padding: 0; background-color: #f4f4f4; font-family: Arial, sans-serif; }
    .wrapper { max-width: 580px; margin: 30px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background-color: #385246; padding: 28px 40px; text-align: center; }
    .header h1 { margin: 0; color: #ffffff; font-size: 20px; }
    .body { padding: 28px 40px; color: #333333; font-size: 15px; line-height: 1.7; }
    .details { background: #eaf4ec; border-left: 4px solid #385246; border-radius: 4px; padding: 14px 20px; margin: 18px 0; }
    .details td { padding: 4px 8px; font-size: 14px; }
    .details td:first-child { font-weight: bold; color: #385246; white-space: nowrap; padding-right: 16px; }
    .footer { background: #f0f3f4; padding: 18px 40px; font-size: 13px; color: #666; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header"><h1>🎉 Congratulations, ${name}!</h1></div>
    <div class="body">
      <p>Thank you for your purchase. Your payment has been received and confirmed.</p>
      <table class="details">
        <tr><td>Item</td><td>${itemTitle}</td></tr>
        <tr><td>Amount Paid</td><td>${amount}</td></tr>
      </table>
      <p>Our team will reach out to you shortly if any further action is needed.</p>
    </div>
    <div class="footer">Positive Mind Care Research Center</div>
  </div>
</body>
</html>`

  const text = `Congratulations, ${input.name || 'there'}!\n\nThank you for your purchase. Your payment has been received and confirmed.\n\nItem: ${input.itemTitle}\nAmount Paid: ${amount}\n\nOur team will reach out to you shortly if any further action is needed.\n\nPositive Mind Care Research Center`

  try {
    const from = env.PURCHASE_EMAIL_FROM || env.SMTP_FROM || env.PURCHASE_EMAIL_USER || env.SMTP_USER
    await getTransporter().sendMail({ from, to: input.to, subject, html, text })
    console.log(`[purchase-mail] Sent to ${input.to} (${input.kind})`)
    return true
  } catch (error) {
    console.error(`[purchase-mail] Failed to send to ${input.to}:`, error)
    return false
  }
}
