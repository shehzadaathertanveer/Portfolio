import { Router } from 'express'
import net from 'node:net'
import authRoutes from './auth.routes.js'
import contactRoutes from './contact.routes.js'
import feedRoutes from './feed.routes.js'
import projectRoutes from './project.routes.js'
import settingRoutes from './setting.routes.js'
import uploadRoutes from './upload.routes.js'
import visitRoutes from './visit.routes.js'
import { env, isSmtpConfigured } from '../config/env.js'
import { ApiResponse } from '../utils/ApiResponse.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, { status: 'ok', uptime: process.uptime() }, 'Backend is running'),
  )
})

const probeTcp = (host, port, timeoutMs = 5000) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port })
    let settled = false
    const finish = (status, detail = '') => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve({ host, port, status, detail })
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish('open'))
    socket.once('timeout', () => finish('timeout'))
    socket.once('error', (error) => finish('blocked', error.code || error.message))
  })

// Public, secret-free view of how outgoing mail is configured. Render's free
// instances block SMTP ports, so `?probe=1` reports whether the configured
// relay and Brevo's alternate port are actually reachable from this host.
router.get('/health/mail', async (req, res) => {
  const info = {
    providers: {
      resend: Boolean(env.resendApiKey),
      brevo: Boolean(env.brevoApiKey),
      smtp: isSmtpConfigured,
    },
    smtp: isSmtpConfigured ? { host: env.smtp.host, port: env.smtp.port } : null,
    mailFrom: Boolean(env.mailFrom),
    contactEmail: Boolean(env.contactEmail),
  }
  if (req.query.probe === '1') {
    const targets = []
    if (isSmtpConfigured) targets.push([env.smtp.host, env.smtp.port])
    targets.push(['smtp-relay.brevo.com', 2525])
    info.probes = await Promise.all(targets.map(([host, port]) => probeTcp(host, port)))
  }
  res.status(200).json(new ApiResponse(200, info, 'Mail configuration'))
})

router.use('/auth', authRoutes)
router.use('/projects', projectRoutes)
router.use('/contact', contactRoutes)
router.use('/visits', visitRoutes)
router.use('/feeds', feedRoutes)
router.use('/settings', settingRoutes)
router.use('/uploads', uploadRoutes)

export default router
