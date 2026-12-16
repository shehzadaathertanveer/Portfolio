import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

const safeEqual = (a, b) => {
  const bufferA = Buffer.from(String(a))
  const bufferB = Buffer.from(String(b))
  if (bufferA.length !== bufferB.length) return false
  return crypto.timingSafeEqual(bufferA, bufferB)
}

export const login = (req, res) => {
  const { username, password } = req.body ?? {}

  if (!username || !password) {
    throw new ApiError(400, 'Username and password are required')
  }

  const isValid =
    safeEqual(username, env.adminUsername) && safeEqual(password, env.adminPassword)

  if (!isValid) {
    throw new ApiError(401, 'Invalid username or password')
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
