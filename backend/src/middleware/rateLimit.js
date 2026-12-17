import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

// Rate limits protect the public API on Render. They are skipped outside
// production so local development and end-to-end tests are never throttled.
const skip = () => !env.isProduction

const jsonLimitHandler = (message) => (_req, res) => {
  res.status(429).json({
    statusCode: 429,
    success: false,
    message,
    errors: [],
  })
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: jsonLimitHandler('Too many requests. Please slow down and try again shortly.'),
})

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: jsonLimitHandler('Too many sign-in attempts. Please wait a few minutes and try again.'),
})

export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: jsonLimitHandler('You have sent several messages already. Please try again a little later.'),
})
