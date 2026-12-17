import crypto from 'node:crypto'
import { env } from '../config/env.js'
import { Setting } from '../models/Setting.js'
import { ApiError } from '../utils/ApiError.js'

const SITE_KEY = 'site'
const SECRET_FIELDS =
  '+adminPasswordHash +adminPasswordSalt +resetTokenHash +resetTokenExpiresAt'
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000

const safeEqual = (a, b) => {
  const bufferA = Buffer.from(String(a))
  const bufferB = Buffer.from(String(b))
  if (bufferA.length !== bufferB.length) return false
  return crypto.timingSafeEqual(bufferA, bufferB)
}

const hashPassword = (password, salt) => {
  const derived = crypto.scryptSync(String(password), salt, 64)
  return derived.toString('hex')
}

const hashResetToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex')

const getSettingsWithSecrets = () =>
  Setting.findOneAndUpdate(
    { key: SITE_KEY },
    { $setOnInsert: { key: SITE_KEY } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  ).select(SECRET_FIELDS)

export const normalizeAdminEmail = (value = '') => String(value).trim().toLowerCase()

export const matchesAdminUsername = (candidate) =>
  safeEqual(normalizeAdminEmail(candidate), normalizeAdminEmail(env.adminUsername))

export const verifyAdminPassword = async (password) => {
  if (typeof password !== 'string' || password.length === 0) return false
  const settings = await getSettingsWithSecrets()
  if (settings?.adminPasswordHash && settings?.adminPasswordSalt) {
    const derived = hashPassword(password, settings.adminPasswordSalt)
    return safeEqual(derived, settings.adminPasswordHash)
  }
  return safeEqual(password, env.adminPassword)
}

export const setAdminPassword = async (newPassword) => {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = hashPassword(newPassword, salt)
  await Setting.findOneAndUpdate(
    { key: SITE_KEY },
    {
      $set: {
        adminPasswordHash: hash,
        adminPasswordSalt: salt,
        resetTokenHash: '',
        resetTokenExpiresAt: null,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
}

export const createPasswordResetToken = async () => {
  const token = crypto.randomBytes(32).toString('hex')
  const tokenHash = hashResetToken(token)
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
  await Setting.findOneAndUpdate(
    { key: SITE_KEY },
    { $set: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
  return token
}

export const resetAdminPassword = async (token, newPassword) => {
  if (!token || typeof token !== 'string') {
    throw new ApiError(400, 'This reset link is invalid or has expired')
  }
  const settings = await getSettingsWithSecrets()
  const storedHash = settings?.resetTokenHash
  const expiresAt = settings?.resetTokenExpiresAt
  if (!storedHash || !expiresAt || new Date(expiresAt).getTime() < Date.now()) {
    throw new ApiError(400, 'This reset link is invalid or has expired')
  }
  const candidateHash = hashResetToken(token)
  if (!safeEqual(candidateHash, storedHash)) {
    throw new ApiError(400, 'This reset link is invalid or has expired')
  }
  await setAdminPassword(newPassword)
}
