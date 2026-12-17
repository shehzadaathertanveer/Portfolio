import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { apiLimiter } from './middleware/rateLimit.js'
import routes from './routes/index.js'

const app = express()

// Render terminates TLS and forwards requests through a proxy; trusting one
// hop lets Express and express-rate-limit read the real client IP.
app.set('trust proxy', 1)
app.disable('x-powered-by')

const toOrigin = (value) => {
  try {
    return new URL(value).origin
  } catch {
    return value
  }
}

const allowedOrigins = new Set(env.clientUrls.map(toOrigin))
if (!env.isProduction) {
  // Vite dev (5173) and preview (4173) may both be used locally.
  ;['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173'].forEach(
    (origin) => allowedOrigins.add(origin),
  )
}

app.use(
  helmet({
    // The API is consumed cross-origin by the GitHub Pages frontend.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header: curl, health checks, server-to-server requests.
      if (!origin) return callback(null, true)
      return callback(null, allowedOrigins.has(origin))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
)
app.use('/api', apiLimiter)
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)

export default app
