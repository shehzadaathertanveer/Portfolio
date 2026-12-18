import { visitService } from '../services/visit.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'

// Express already resolves the real client address through `trust proxy`.
// Normalise the IPv4-mapped IPv6 form that Node sockets often report.
const normalizeIp = (raw) => {
  let value = typeof raw === 'string' ? raw.trim() : ''
  if (!value) return ''
  if (value.startsWith('::ffff:')) value = value.slice(7)
  if (value === '::1') value = '127.0.0.1'
  return value.slice(0, 64)
}

export const trackVisit = async (req, res) => {
  const { visitorId, path, referrer } = req.body ?? {}
  const normalizedId =
    typeof visitorId === 'string' && visitorId.trim().length > 0
      ? visitorId.trim().slice(0, 80)
      : 'anonymous'

  const ip = normalizeIp(req.ip || req.socket?.remoteAddress)
  const userAgent =
    typeof req.get('user-agent') === 'string' ? req.get('user-agent').trim().slice(0, 400) : ''

  const visit = await visitService.create({
    visitorId: normalizedId,
    path: typeof path === 'string' && path.trim() ? path.trim().slice(0, 200) : '/',
    referrer: typeof referrer === 'string' ? referrer.trim().slice(0, 500) : '',
    ip,
    userAgent,
  })

  res.status(201).json(new ApiResponse(201, { id: visit.id }, 'Visit recorded'))
}

export const getVisitStats = async (_req, res) => {
  const stats = await visitService.getStats()
  res.status(200).json(new ApiResponse(200, stats, 'Visitor stats fetched'))
}

export const getVisitVisitors = async (_req, res) => {
  const visitors = await visitService.getVisitors()
  res.status(200).json(new ApiResponse(200, visitors, 'Visitors fetched'))
}
