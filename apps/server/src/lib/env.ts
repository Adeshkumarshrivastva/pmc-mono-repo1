import { z } from 'zod'

export const NodeEnv = {
  production: 'production',
  development: 'development',
} as const

export const env = z
  .object({
    BETTER_AUTH_SECRET: z.string(),
    DATABASE_URL: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
    GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string(),
    GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: z.string(),
    GOOGLE_CALENDAR_EMAIL: z.string(),
    JWT_SECRET: z.string(),
    NODE_ENV: z.enum([NodeEnv.development, NodeEnv.production]).default(NodeEnv.development),
    RAZORPAY_KEY_ID: z.string(),
    RAZORPAY_KEY_SECRET: z.string(),
    // Secret set in the Razorpay dashboard (Webhooks). Required to accept payment webhooks.
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    WHATSAPP_API_KEY_SECRET: z.string(),
    WHATSAPP_LICENCE_NUMBER_SECRET: z.string(),
    WHATSAPP_TEST_NUMBER_SECRET: z.string(),
    EMAIL_SENDER: z.string(),
    SMS_API_BASE_URL: z.string(),
    SMS_UNAME: z.string(),
    SMS_PASS: z.string(),
    SMS_SENDER_ID: z.string(),
    BROWSERLESS_WS_ENDPOINT: z.string(),
    S3_ACCESS_KEY: z.string(),
    S3_SECRET_KEY: z.string(),
    S3_REGION: z.string(),
    S3_BUCKET: z.string(),
    // Set only for self-hosted S3-compatible storage (e.g. MinIO). Leave
    // unset to use real AWS S3 (s3.<region>.amazonaws.com) as before.
    S3_ENDPOINT: z.string().optional(),
    S3_PORT: z.coerce.number().optional(),
    S3_USE_SSL: z
      .string()
      .optional()
      .transform((val) => (val === undefined ? true : val === 'true')),
    CORS_ORIGIN: z.string().optional(),
    // Dev-only override: sends real SMS/WhatsApp OTPs even when NODE_ENV !==
    // 'production', so the phoneNumber flow can be tested end-to-end on a
    // real phone without flipping NODE_ENV (which also changes cookie
    // sameSite/secure attributes used by the web portal). See lib/auth.ts.
    FORCE_REAL_OTP_SMS: z.string().optional(),
    // Shared with the landing page (Payload CMS) so it can grant/revoke reception
    // access server-to-server. Internal routes are disabled while this is unset.
    INTERNAL_API_SECRET: z.string().optional(),
    // Base URL of the ambassador portal incl. its base path (e.g. http://ambassador:3000/ambassador-app). Used to
    // give approved ambassadors free academy courses; the feature is off while this is unset.
    AMBASSADOR_APP_URL: z.string().optional(),
    // Base URL of the landing page (website + Payload CMS). The reception desk pulls
    // website bookings (trial sessions, package orders, outings) from it.
    LANDING_PAGE_URL: z.string().optional(),
    // HRMS module (apps/hrms): secret shared with it for one-click sign-in from reception. HRMS_URL is
    // only needed when it is not at <portal host>/hrms-app (local development).
    HRMS_URL: z.string().optional(),
    HRMS_SSO_SECRET: z.string().optional(),
    // Public base URL of this API (same as the portal's VITE_PUBLIC_API_BASE_URL). Links
    // sent to patients (e.g. the bill PDF on WhatsApp) point here.
    PUBLIC_API_BASE_URL: z.string().optional(),
    // SMTP mailbox that emails bills to patients — a Gmail / Google Workspace address with
    // an App Password works as-is. Bill emails are skipped while SMTP_USER/SMTP_PASS are unset.
    SMTP_HOST: z.string().default('smtp.gmail.com'),
    SMTP_PORT: z.coerce.number().default(465),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    // Optional display sender, e.g. "Positive Mind Care <billing@positivemindcare.com>"
    SMTP_FROM: z.string().optional(),
    // Dedicated mailbox for purchase confirmation emails (academy materials, packages,
    // cards) — kept separate from the billing SMTP_* mailbox above. Falls back to
    // SMTP_HOST/SMTP_USER/SMTP_PASS/SMTP_FROM when unset.
    PURCHASE_EMAIL_HOST: z.string().optional(),
    PURCHASE_EMAIL_PORT: z.coerce.number().optional(),
    PURCHASE_EMAIL_USER: z.string().optional(),
    PURCHASE_EMAIL_PASS: z.string().optional(),
    PURCHASE_EMAIL_FROM: z.string().optional(),
  })
  .parse(process.env)
