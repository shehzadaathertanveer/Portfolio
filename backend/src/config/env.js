import dotenv from 'dotenv'

dotenv.config({ quiet: true })

const requiredVars = ['MONGO_URI', 'JWT_SECRET', 'ADMIN_USERNAME', 'ADMIN_PASSWORD']

for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
}

const stripTrailingSlash = (value) => String(value).trim().replace(/\/+$/, '')

// CLIENT_URL accepts a comma-separated list so production, preview and local
// frontends can all talk to the same API. Links in emails use the first URL.
const clientUrls = (process.env.CLIENT_URL ?? 'http://localhost:5173')
  .split(',')
  .map(stripTrailingSlash)
  .filter(Boolean)

if (clientUrls.length === 0) {
  clientUrls.push('http://localhost:5173')
}

const nodeEnv = process.env.NODE_ENV ?? 'development'

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  clientUrl: clientUrls[0],
  clientUrls,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  adminUsername: process.env.ADMIN_USERNAME,
  adminPassword: process.env.ADMIN_PASSWORD,
  contactEmail: process.env.CONTACT_EMAIL || process.env.ADMIN_USERNAME,
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME ?? '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY ?? '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET ?? '').trim(),
  },
  smtp: {
    host: (process.env.SMTP_HOST ?? '').trim(),
    port: Number(process.env.SMTP_PORT) || 465,
    user: (process.env.SMTP_MAIL ?? '').trim(),
    pass: (process.env.SMTP_PASSWORD ?? '').trim(),
  },
  // HTTPS mail APIs. Render's free instances block outbound SMTP ports, so
  // these are used first when present and SMTP becomes a local fallback.
  resendApiKey: (process.env.RESEND_API_KEY ?? '').trim(),
  brevoApiKey: (process.env.BREVO_API_KEY ?? '').trim(),
  mailFrom: (process.env.MAIL_FROM ?? '').trim(),
}

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret,
)

export const isSmtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass)

// Fail fast on unsafe production configuration instead of silently booting a
// weak or broken deployment.
if (env.isProduction) {
  if (!process.env.CLIENT_URL) {
    throw new Error('Missing required environment variable: CLIENT_URL')
  }
  if (clientUrls.some((url) => !/^https?:\/\//i.test(url))) {
    throw new Error('CLIENT_URL must contain absolute http(s) URLs')
  }
  if (env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production')
  }
  if (env.adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters in production')
  }
  if (!isSmtpConfigured && !env.resendApiKey && !env.brevoApiKey) {
    console.warn(
      '[env] No email provider is configured — contact notifications and password resets will not be sent. Set RESEND_API_KEY, BREVO_API_KEY or SMTP credentials.',
    )
  }
  if (!isCloudinaryConfigured) {
    console.warn('[env] Cloudinary is not configured — project image uploads are disabled.')
  }
}
