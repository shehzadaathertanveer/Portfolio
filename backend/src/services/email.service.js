import nodemailer from 'nodemailer'
import { env, isSmtpConfigured } from '../config/env.js'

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
    })
  }
  return transporter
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
  const mailer = getTransporter()
  if (!mailer) {
    console.warn('[email] SMTP is not configured; contact notification skipped.')
    return { skipped: true }
  }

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

  return mailer.sendMail({
    from: `"Shehzada Ather Portfolio" <${env.smtp.user}>`,
    to: env.contactEmail,
    replyTo: `"${name}" <${email}>`,
    subject: `Portfolio message from ${name}: ${subject}`,
    text,
    html,
  })
}

export const sendPasswordResetEmail = async (resetUrl) => {
  const mailer = getTransporter()
  if (!mailer) {
    throw new Error('Email service is not configured')
  }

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

  return mailer.sendMail({
    from: `"Shehzada Ather Portfolio" <${env.smtp.user}>`,
    to: env.contactEmail,
    subject: 'Reset your portfolio studio password',
    text: `Reset your studio password (valid for 30 minutes, one use only):\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html,
  })
}
