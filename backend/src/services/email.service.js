import nodemailer from 'nodemailer'
import { env, isSmtpConfigured } from '../config/env.js'
import { Setting } from '../models/Setting.js'

let transporter = null

const getTransporter = () => {
  if (!isSmtpConfigured) return null
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      // Never let an unreachable SMTP port hang a request or a background job.
      connectionTimeout: 7000,
      greetingTimeout: 7000,
      socketTimeout: 12000,
      dnsTimeout: 5000,
    })
  }
  return transporter
}

const fetchWithTimeout = async (url, options, timeoutMs) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

const readProviderError = async (response) => {
  let detail = ''
  try {
    const body = await response.text()
    try {
      const parsed = JSON.parse(body)
      detail = parsed.message || parsed.error || parsed.error?.message || body
    } catch {
      detail = body
    }
  } catch {
    /* ignore body read failure */
  }
  return `${response.status} ${String(detail).slice(0, 180)}`.trim()
}

const senderHeader = (address = env.mailFrom || env.smtp.user || 'onboarding@resend.dev') => {
  if (address.includes('<')) return address
  return `Shehzada Ather Portfolio <${address}>`
}

const parseSender = (value) => {
  const raw = String(value || '').trim()
  const match = raw.match(/^(.*?)\s*<([^>]+)>\s*$/)
  if (match) {
    return {
      name: match[1].trim() || 'Shehzada Ather Portfolio',
      email: match[2].trim(),
    }
  }
  return { name: 'Shehzada Ather Portfolio', email: raw }
}

let brevoSendersCache = null
let brevoSendersFetchedAt = 0

// Brevo only accepts senders that are verified on the account. MAIL_FROM is
// optional: when it is missing (or points at an unverified address) fall back
// to one of the account's active senders so notifications keep flowing.
const resolveBrevoSender = async () => {
  const configured = parseSender(env.mailFrom || env.smtp.user)
  if (brevoSendersCache && Date.now() - brevoSendersFetchedAt < 10 * 60 * 1000) {
    return brevoSendersCache
  }
  try {
    const response = await fetchWithTimeout(
      'https://api.brevo.com/v3/senders',
      {
        headers: { 'api-key': env.brevoApiKey, Accept: 'application/json' },
      },
      9000,
    )
    if (response.ok) {
      const data = await response.json().catch(() => ({}))
      const active = (data.senders || []).filter(
        (sender) => sender?.email && sender.active !== false,
      )
      if (active.length > 0) {
        const preferred = [configured.email, env.smtp.user]
          .filter(Boolean)
          .map((email) => email.toLowerCase())
        const match = active.find((sender) =>
          preferred.includes(String(sender.email).toLowerCase()),
        )
        const chosen = match || active[0]
        brevoSendersCache = {
          name: configured.name || 'Shehzada Ather Portfolio',
          email: chosen.email,
        }
        brevoSendersFetchedAt = Date.now()
        if (configured.email && configured.email.toLowerCase() !== chosen.email.toLowerCase()) {
          console.warn(
            `[email] Brevo sender ${configured.email} is not verified; using ${chosen.email} instead.`,
          )
        }
        return brevoSendersCache
      }
    }
  } catch (error) {
    console.error('[email] Could not load Brevo senders:', error.message)
  }
  if (!configured.email) {
    throw new Error('Brevo requires MAIL_FROM or a verified sender address')
  }
  return configured
}

const deliverViaResend = async ({ to, replyTo, subject, text, html }) => {
  const response = await fetchWithTimeout(
    'https://api.resend.com/emails',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // Without a verified custom domain, Resend accepts its onboarding
        // sender for messages addressed to the account owner.
        from: env.mailFrom ? senderHeader() : 'Shehzada Ather Portfolio <onboarding@resend.dev>',
        to: [to],
        reply_to: replyTo,
        subject,
        text,
        html,
      }),
    },
    9000,
  )
  if (!response.ok) throw new Error(`Resend failed: ${await readProviderError(response)}`)
  return { provider: 'resend' }
}

const deliverViaBrevo = async ({ to, replyToName, replyToEmail, subject, text, html }) => {
  // Brevo requires a verified sender address. Prefer MAIL_FROM, but fall back
  // to an active sender on the account when it is missing or unverified.
  const sender = await resolveBrevoSender()
  const response = await fetchWithTimeout(
    'https://api.brevo.com/v3/smtp/email',
    {
      method: 'POST',
      headers: {
        'api-key': env.brevoApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to }],
        replyTo: { name: replyToName || 'Portfolio visitor', email: replyToEmail || to },
        subject,
        htmlContent: html,
        textContent: text,
      }),
    },
    9000,
  )
  if (!response.ok) throw new Error(`Brevo failed: ${await readProviderError(response)}`)
  return { provider: 'brevo' }
}

// Last-resort HTTPS relay that needs no account. FormSubmit may first send an
// activation email to the owner; once activated it forwards every message.
const deliverViaFormSubmit = async ({ to, name, email, subject, text }) => {
  const response = await fetchWithTimeout(
    `https://formsubmit.co/ajax/${encodeURIComponent(to)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        // Cloudflare fronts formsubmit.co and rejects bare Node requests with a
        // "Just a moment..." challenge. A normal browser shape gets through.
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Origin: 'https://formsubmit.co',
        Referer: 'https://formsubmit.co/',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
      },
      body: JSON.stringify({
        name,
        email,
        message: text,
        _subject: subject,
        _template: 'box',
        _captcha: 'false',
      }),
    },
    12000,
  )
  if (!response.ok) throw new Error(`FormSubmit failed: ${await readProviderError(response)}`)
  const data = await response.json().catch(() => ({}))
  if (String(data.success).toLowerCase() === 'false') {
    throw new Error(`FormSubmit failed: ${String(data.message || 'rejected').slice(0, 160)}`)
  }
  return { provider: 'formsubmit' }
}

const deliverViaSmtp = async ({ to, replyTo, subject, text, html }) => {
  const mailer = getTransporter()
  if (!mailer) throw new Error('SMTP is not configured')
  await mailer.sendMail({
    from: senderHeader(),
    to,
    replyTo,
    subject,
    text,
    html,
  })
  return { provider: 'smtp' }
}

// Try HTTPS providers first (work on Render), then the keyless HTTPS relay in
// production (Render blocks SMTP ports), and keep local SMTP first outside
// production where it is the most reliable option.
const deliverMail = async (payload) => {
  const errors = []
  const attempt = async (label, fn) => {
    try {
      return await fn()
    } catch (error) {
      errors.push(error)
      console.error(`[email] ${label} delivery failed:`, error.message)
      return null
    }
  }

  if (env.resendApiKey) {
    const result = await attempt('Resend', () => deliverViaResend(payload))
    if (result) return result
  }
  if (env.brevoApiKey) {
    const result = await attempt('Brevo', () => deliverViaBrevo(payload))
    if (result) return result
  }

  const fallbacks = env.isProduction
    ? [
        ['HTTPS fallback', payload.formSubmit ? () => deliverViaFormSubmit(payload.formSubmit) : null],
        ['SMTP', isSmtpConfigured ? () => deliverViaSmtp(payload) : null],
      ]
    : [
        ['SMTP', isSmtpConfigured ? () => deliverViaSmtp(payload) : null],
        ['HTTPS fallback', payload.formSubmit ? () => deliverViaFormSubmit(payload.formSubmit) : null],
      ]

  for (const [label, fn] of fallbacks) {
    if (!fn) continue
    const result = await attempt(label, fn)
    if (result) return result
  }

  if (errors.length === 0) {
    console.warn('[email] No email provider is configured; message skipped.')
    return { skipped: true, provider: '' }
  }
  // Keep every provider failure in the stored error so the admin panel shows
  // the real cause (e.g. blocked SMTP + FormSubmit Cloudflare 403).
  throw new Error(errors.map((error) => error.message).join(' | '))
}

// Load an optional Brevo key stored in the private settings field when the
// deployment cannot set environment variables. Environment values still win.
export const loadRuntimeMailConfig = async () => {
  if (env.brevoApiKey) return
  try {
    const doc = await Setting.findOne({ key: 'site' }).select('+brevoApiKey').lean()
    const key = String(doc?.brevoApiKey || '').trim()
    if (key) {
      env.brevoApiKey = key
      console.log('[email] Loaded Brevo API key from portfolio settings.')
    }
  } catch (error) {
    console.error('[email] Could not load runtime mail config:', error.message)
  }
}

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const cleanHeader = (value = '') => String(value).replace(/[\r\n]+/g, ' ').trim()

const shell = ({ preheader, eyebrow, title, body }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#070b14;color:#f4efe4;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070b14;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0e1626;border:1px solid rgba(200,169,106,0.28);border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:26px 30px 18px;border-bottom:1px solid rgba(255,255,255,0.07);background:linear-gradient(160deg,#111b2e 0%,#0b1322 100%);">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1;color:#f4efe4;">SA<span style="color:#c8a96a;">.</span></div>
                <div style="margin-top:10px;font-size:11px;letter-spacing:2.6px;text-transform:uppercase;color:#c8a96a;font-weight:700;">${escapeHtml(eyebrow)}</div>
                <h1 style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.15;font-weight:400;color:#f4efe4;">${escapeHtml(title)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 30px 30px;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 30px;border-top:1px solid rgba(255,255,255,0.07);font-size:11px;line-height:1.6;color:#7f8ba0;">
                Sent from your portfolio at <span style="color:#c8a96a;">${escapeHtml(env.clientUrl)}</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

const button = (href, label) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 22px;border-radius:10px;background:#c8a96a;color:#070b14;font-size:13px;font-weight:700;letter-spacing:0.4px;text-decoration:none;">${escapeHtml(label)}</a>`

export const sendContactNotification = async (message) => {
  const name = cleanHeader(message.name)
  const email = cleanHeader(message.email)
  const subject = cleanHeader(message.subject) || 'No subject'
  const sentAt = new Date(message.createdAt ?? Date.now()).toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Karachi',
  })
  const adminUrl = `${env.clientUrl.replace(/\/$/, '')}/studio-7f3a9c`

  const html = shell({
    preheader: `${name}: ${subject}`,
    eyebrow: 'New portfolio message',
    title: 'Someone left a note in the keep',
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:18px;">
        <tr>
          <td style="padding:14px 16px;border-radius:12px;background:#0a1120;border:1px solid rgba(255,255,255,0.07);">
            <div style="font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:#97a1b3;font-weight:700;">From</div>
            <div style="margin-top:4px;font-size:16px;color:#f4efe4;font-weight:600;">${escapeHtml(name)}</div>
            <div style="margin-top:3px;font-size:13px;"><a href="mailto:${escapeHtml(email)}" style="color:#e6d2a4;text-decoration:none;">${escapeHtml(email)}</a></div>
            <div style="margin-top:12px;font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:#97a1b3;font-weight:700;">Subject</div>
            <div style="margin-top:3px;font-size:15px;color:#f4efe4;">${escapeHtml(subject)}</div>
            <div style="margin-top:12px;font-size:12px;color:#7f8ba0;">${escapeHtml(sentAt)} (PKT)</div>
          </td>
        </tr>
      </table>
      <div style="padding:16px 18px;border-left:3px solid #c8a96a;border-radius:0 12px 12px 0;background:#0a1120;color:#e7e3da;font-size:15px;line-height:1.65;white-space:pre-wrap;word-break:break-word;">${escapeHtml(message.message)}</div>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;">
        <tr>
          <td>${button(adminUrl, 'Open Admin Panel →')}</td>
        </tr>
      </table>
      <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#97a1b3;">
        Reply straight to ${escapeHtml(name)} at <a href="mailto:${escapeHtml(email)}" style="color:#e6d2a4;">${escapeHtml(email)}</a>, or open the studio inbox to mark this message as read.
      </p>
    `,
  })

  const text = [
    `New portfolio message from ${name} <${email}>`,
    `Subject: ${subject}`,
    `Received: ${sentAt} (PKT)`,
    '',
    message.message,
    '',
    `Open the admin panel: ${adminUrl}`,
  ].join('\n')

  const subjectLine = `Portfolio message from ${name}: ${subject}`
  return deliverMail({
    to: env.contactEmail,
    replyTo: `"${name}" <${email}>`,
    replyToName: name,
    replyToEmail: email,
    subject: subjectLine,
    text,
    html,
    formSubmit: {
      to: env.contactEmail,
      name,
      email,
      subject: subjectLine,
      text,
    },
  })
}

export const sendPasswordResetEmail = async (resetUrl) => {
  const html = shell({
    preheader: 'Reset your studio password',
    eyebrow: 'Studio security',
    title: 'Reset your password',
    body: `
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#d7dbe3;">
        We received a request to reset the password for the portfolio admin panel. Click the button below to choose a new password. This link is valid for <strong style="color:#e6d2a4;">30 minutes</strong> and can only be used once.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 20px;">
        <tr>
          <td>${button(resetUrl, 'Reset Password →')}</td>
        </tr>
      </table>
      <p style="margin:0 0 10px;font-size:12px;line-height:1.6;color:#97a1b3;">
        If the button does not open, paste this link into your browser:
      </p>
      <p style="margin:0;padding:12px 14px;border-radius:10px;background:#0a1120;border:1px solid rgba(255,255,255,0.07);font-size:12px;line-height:1.5;word-break:break-all;color:#e6d2a4;font-family:Consolas,Menlo,monospace;">${escapeHtml(resetUrl)}</p>
      <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#97a1b3;">
        If you did not request this, you can safely ignore this email — your password will not change.
      </p>
    `,
  })

  const text = `Reset your studio password (valid for 30 minutes, one use only):\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`
  const result = await deliverMail({
    to: env.contactEmail,
    replyTo: env.contactEmail,
    replyToName: 'Portfolio admin',
    replyToEmail: env.contactEmail,
    subject: 'Reset your portfolio studio password',
    text,
    html,
  })
  if (result?.skipped) throw new Error('Email service is not configured')
  return result
}
