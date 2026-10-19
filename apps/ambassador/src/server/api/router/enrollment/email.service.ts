import { getAppUrl } from '@/lib/base-path'
import { sendSms } from '@/server/sms'

interface SendApprovalEmailInput {
  email: string
  name: string
  mobileNumber: string
}

function getEnvValue(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]
    if (value) {
      return value
    }
  }
  return undefined
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getLoginLink() {
  const baseUrl = getEnvValue('AMBASSADOR_LOGIN_URL') || getAppUrl()

  return baseUrl.endsWith('/signin')
    ? baseUrl
    : `${baseUrl.replace(/\/$/, '')}/signin`
}

async function sendEmail(payload: {
  from: string
  to: string
  subject: string
  html: string
  text: string
}) {
  const smtpUser = getEnvValue('EMAIL_USER', 'ZOHO_EMAIL_USER')
  const smtpPass = getEnvValue('EMAIL_PASSWORD', 'ZOHO_EMAIL_PASSWORD')

  // Use SMTP if credentials are configured
  if (smtpUser && smtpPass) {
    const nodemailer = await import('nodemailer')
    const host = getEnvValue('EMAIL_HOST') || 'smtp.zoho.in'
    const port = parseInt(getEnvValue('EMAIL_PORT') || '587', 10)

    console.log(
      `📧 [mail] Sending "${payload.subject}" to ${payload.to} via Zoho SMTP (${host}:${port})...`,
    )

    const transporter = nodemailer.default.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: smtpUser, pass: smtpPass },
    })

    try {
      const info = await transporter.sendMail({
        from: payload.from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      })

      console.log(
        `✅ [mail] Sent to ${payload.to} via Zoho SMTP (messageId: ${info.messageId})`,
      )
      return true
    } catch (error) {
      console.error(`❌ [mail] Zoho SMTP send failed for ${payload.to}:`, error)
      return false
    }
  }

  // Fallback to Resend API
  const apiKey = getEnvValue('RESEND_API_KEY')
  if (!apiKey) {
    console.warn(
      `⚠️ [mail] No email credentials configured (EMAIL_USER/EMAIL_PASSWORD or RESEND_API_KEY). Skipping email to ${payload.to}.`,
    )
    return false
  }

  console.log(
    `📧 [mail] Sending "${payload.subject}" to ${payload.to} via Resend API...`,
  )

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await response.json()

  if (!response.ok) {
    console.warn(`❌ [mail] Resend API error for ${payload.to}: ${JSON.stringify(data)}`)
    return false
  }

  console.log(`✅ [mail] Sent to ${payload.to} via Resend API (id: ${data?.id ?? 'n/a'})`)
  return true
}

export async function sendApprovalEmail(input: SendApprovalEmailInput) {
  try {
    const from =
      getEnvValue(
        'EMAIL_FROM',
        'EMAIL_SENDER',
        'RESEND_EMAIL_FROM',
      ) || 'no-reply@positivemindcare.com'

    const emailTemplate = getApprovalEmailTemplate(input)

    const sent = await sendEmail({
      from,
      to: input.email,
      subject: emailTemplate.subject,
      html: emailTemplate.html,
      text: emailTemplate.text,
    })

    if (sent) {
      console.log(`✅ [mail] Welcome/approval email sent to ${input.email}`)
    } else {
      console.warn(`❌ [mail] Welcome/approval email NOT sent to ${input.email}`)
    }

    return sent
  } catch (error) {
    console.error(`❌ [mail] Error sending approval email to ${input.email}:`, error)
    return false
  }
}

function getApprovalEmailTemplate(input: SendApprovalEmailInput) {
  const ambassadorName = escapeHtml(input.name)
  const ambassadorEmail = escapeHtml(input.email)
  const loginLink = getLoginLink()

  const subject =
    'Congratulations! You Are Now an Ambassador — Positive Mind Care Research Center'

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f4f4f4; font-family: Arial, sans-serif; }
    .wrapper { max-width: 620px; margin: 30px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background-color: #1a5276; padding: 32px 40px; text-align: center; }
    .header h1 { margin: 0; color: #ffffff; font-size: 22px; letter-spacing: 0.5px; }
    .header p { margin: 6px 0 0; color: #aed6f1; font-size: 13px; }
    .body { padding: 32px 40px; color: #333333; font-size: 15px; line-height: 1.7; }
    .body p { margin: 0 0 16px; }
    .credentials { background: #eaf4fb; border-left: 4px solid #1a5276; border-radius: 4px; padding: 16px 20px; margin: 20px 0; }
    .credentials table { width: 100%; border-collapse: collapse; }
    .credentials td { padding: 5px 8px; font-size: 14px; }
    .credentials td:first-child { font-weight: bold; color: #1a5276; white-space: nowrap; padding-right: 16px; }
    .credentials a { color: #1a5276; word-break: break-all; }
    .highlight { font-weight: bold; color: #1a5276; }
    .section-title { font-weight: bold; color: #1a5276; }
    .footer { background: #f0f3f4; padding: 20px 40px; font-size: 13px; color: #666; border-top: 1px solid #ddd; }
    .footer strong { color: #333; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>Positive Mind Care Research Center</h1>
      <p>Ambassador Program</p>
    </div>
    <div class="body">
      <p>Dear <span class="highlight">${ambassadorName}</span>,</p>

      <p>Warm congratulations! We are excited to welcome you as an <span class="highlight">Ambassador of Positive Mind Care Research Center</span>.</p>

      <p>By embracing this role, you demonstrate your belief in the power of positive thinking and mental well-being, which strengthens our mission each day. As an Ambassador, you will lead by example, inspiring others to spread awareness and positivity within your community.</p>

      <p>Your login credentials are as follows:</p>
      <div class="credentials">
        <table>
          <tr>
            <td>Login ID</td>
            <td>${ambassadorEmail}</td>
          </tr>
          <tr>
            <td>Login via</td>
            <td>OTP sent to your registered mobile number</td>
          </tr>
          <tr>
            <td>Login Link</td>
            <td><a href="${loginLink}">${loginLink}</a></td>
          </tr>
        </table>
      </div>

      <p>Please log in to the portal to access your personalized Dashboard, where you can upload your progress daily or at least twice a week. Your responsibilities include engaging with individuals in your neighborhood, raising awareness about mental health, discussing early symptoms, conducting quick screenings using Positive Mind Care Online Screening tools, and connecting individuals to experts when needed.</p>

      <p><span class="section-title">Target:</span> Your target is to meet as many people as possible, focusing on vulnerable sections of society to create maximum awareness. Your performance will be measured by the number of online tests completed, with a goal of at least <strong>100 tests per month</strong>.</p>

      <p><span class="section-title">Rewards:</span> Upon successfully achieving your monthly targets, you will receive a stipend of <strong>Rs 2,000</strong>. Additionally, upon completing your internship, you will be awarded a <strong>Certificate</strong>. If you exceed your targets by 50%, your name will be featured in our <strong>Star Performers List</strong> and promoted on our social media platforms and website.</p>

      <p>Together, let's create a world where every mind is heard, valued, and cared for. Once again, congratulations on this achievement. We are proud of you!</p>
    </div>
    <div class="footer">
      <p style="margin:0"><strong>Best regards,</strong><br />Sandra Srivastava<br />Positive Mind Care Research Center</p>
    </div>
  </div>
</body>
</html>`

  const text = `${subject}

Dear ${input.name},

Warm congratulations! We are excited to welcome you as an Ambassador of Positive Mind Care Research Center.

By embracing this role, you demonstrate your belief in the power of positive thinking and mental well-being, which strengthens our mission each day. As an Ambassador, you will lead by example, inspiring others to spread awareness and positivity within your community.

Your login credentials are as follows:
  Login ID   : ${input.email}
  Login via  : OTP sent to your registered mobile number
  Login Link : ${loginLink}

Please log in to the portal to access your personalized Dashboard, where you can upload your progress daily or at least twice a week. Your responsibilities include engaging with individuals in your neighborhood, raising awareness about mental health, discussing early symptoms, conducting quick screenings using Positive Mind Care Online Screening tools, and connecting individuals to experts when needed.

Target: Your target is to meet as many people as possible, focusing on vulnerable sections of society to create maximum awareness. Your performance will be measured by the number of online tests completed, with a goal of at least 100 tests per month.

Rewards: Upon successfully achieving your monthly targets, you will receive a stipend of Rs 2,000. Additionally, upon completing your internship, you will be awarded a Certificate. If you exceed your targets by 50%, your name will be featured in our Star Performers List and promoted on our social media platforms and website.

Together, let's create a world where every mind is heard, valued, and cared for. Once again, congratulations on this achievement. We are proud of you!

Best regards,
Sandra Srivastava
Positive Mind Care Research Center`

  return { subject, html, text }
}

export async function sendUnderReviewEmail(input: { email: string; name: string }) {
  try {
    const from =
      getEnvValue(
        'EMAIL_FROM',
        'EMAIL_SENDER',
        'RESEND_EMAIL_FROM',
      ) || 'no-reply@positivemindcare.com'

    const ambassadorName = escapeHtml(input.name)
    const subject =
      'Your Ambassador Application is Under Review — Positive Mind Care Research Center'

    const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .badge { display: inline-block; background: #f0a500; color: #fff; padding: 4px 12px; border-radius: 4px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <p>Dear ${ambassadorName},</p>
    <p>Thank you for submitting your application to become an Ambassador of <strong>Positive Mind Care Research Center</strong>.</p>
    <p>Your profile is currently <span class="badge">Under Review</span>. Our team will carefully evaluate your application and get back to you shortly.</p>
    <p>Once your application is reviewed and approved, you will receive a confirmation email with your login credentials and next steps.</p>
    <p>If you have any questions in the meantime, feel free to reach out to us.</p>
    <p><strong>Best regards,</strong><br />Sandra Srivastava<br />Positive Mind Care Research Center</p>
  </div>
</body>
</html>`

    const text = `Dear ${input.name},

Thank you for submitting your application to become an Ambassador of Positive Mind Care Research Center.

Your profile is currently Under Review. Our team will carefully evaluate your application and get back to you shortly.

Once your application is reviewed and approved, you will receive a confirmation email with your login credentials and next steps.

Best regards,
Sandra Srivastava
Positive Mind Care Research Center`

    const sent = await sendEmail({ from, to: input.email, subject, html, text })

    if (sent) {
      console.log(`✅ [mail] Under-review email sent to ${input.email}`)
    } else {
      console.warn(`❌ [mail] Under-review email NOT sent to ${input.email}`)
    }

    return sent
  } catch (error) {
    console.error(`❌ [mail] Error sending under-review email to ${input.email}:`, error)
    return false
  }
}

export async function sendApprovalSMS(input: SendApprovalEmailInput) {
  try {
    const message = `Dear ${input.name}, Congratulations! You are now an Official Ambassador of Positive Mind Care Research Center. Login to your dashboard to get started. Thank you - PSTVMC`

    if (
      process.env.NODE_ENV === 'development' &&
      !process.env.SMS_API_BASE_URL
    ) {
      console.log(` [DEV] Approval SMS for ${input.mobileNumber}: ${message}`)
      return true
    }

    return await sendSms({ to: input.mobileNumber, message })
  } catch (error) {
    console.error(' Error sending approval SMS:', error)
    return false
  }
}
