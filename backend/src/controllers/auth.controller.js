import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import {
  createPasswordResetToken,
  matchesAdminUsername,
  normalizeAdminEmail,
  resetAdminPassword,
  setAdminPassword,
  verifyAdminPassword,
} from '../services/auth.service.js'
import { sendPasswordResetEmail } from '../services/email.service.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

const validateNewPassword = (newPassword) => {
  if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  }
  if (newPassword.length > MAX_PASSWORD_LENGTH) {
    throw new ApiError(400, `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters`)
  }
}

export const login = async (req, res) => {
  const { username, password } = req.body ?? {}

  if (!username || !password) {
    throw new ApiError(400, 'Email and password are required')
  }

  const isUsernameValid = matchesAdminUsername(username)
  const isPasswordValid = await verifyAdminPassword(password)

  if (!isUsernameValid || !isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const token = jwt.sign(
    { sub: env.adminUsername, role: 'admin' },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )

  res.status(200).json(
    new ApiResponse(200, { token, username: env.adminUsername }, 'Logged in successfully'),
  )
}

export const me = (req, res) => {
  res.status(200).json(
    new ApiResponse(200, { username: req.user.username, role: req.user.role }, 'Authenticated'),
  )
}

export const forgotPassword = async (req, res) => {
  const rawEmail = req.body?.email ?? req.body?.username ?? ''
  const email = normalizeAdminEmail(rawEmail)
  if (!email) {
    throw new ApiError(400, 'Enter your admin email address')
  }

  // Always answer with the same message so the endpoint never reveals whether
  // an address belongs to the admin account.
  const genericMessage =
    'If that email matches the admin account, a password reset link has been sent.'

  if (matchesAdminUsername(email)) {
    const token = await createPasswordResetToken()
    const resetUrl = `${env.clientUrl.replace(/\/$/, '')}/studio-7f3a9c?reset=${token}`
    try {
      await sendPasswordResetEmail(resetUrl)
    } catch (error) {
      console.error('[auth] Failed to send reset email:', error.message)
      throw new ApiError(502, 'Could not send the reset email right now. Please try again.')
    }
  }

  res.status(200).json(new ApiResponse(200, null, genericMessage))
}

export const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body ?? {}
  validateNewPassword(newPassword)
  await resetAdminPassword(token, newPassword)
  res.status(200).json(new ApiResponse(200, null, 'Password updated. You can sign in now.'))
}

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {}
  if (!currentPassword) {
    throw new ApiError(400, 'Current password is required')
  }
  validateNewPassword(newPassword)
  const valid = await verifyAdminPassword(currentPassword)
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect')
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password')
  }
  await setAdminPassword(newPassword)
  res.status(200).json(new ApiResponse(200, null, 'Password changed successfully'))
}
