import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

export const protect = (req, _res, next) => {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Not authorized, no token provided'))
  }

  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret)
    if (payload.sub !== env.adminUsername || payload.role !== 'admin') {
      throw new Error('Invalid token subject')
    }
    req.user = { username: payload.sub, role: payload.role }
    return next()
  } catch {
    return next(new ApiError(401, 'Not authorized, token invalid or expired'))
  }
}
