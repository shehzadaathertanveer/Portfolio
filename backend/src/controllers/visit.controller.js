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

const readClient = (req) => ({
  ip: normalizeIp(req.ip || req.socket?.remoteAddress),
  userAgent:
    typeof req.get === 'function' && typeof req.get('user-agent') === 'string'
      ? req.get('user-agent').trim().slice(0, 400)
      : '',
})

const readVisitorId = (value) =>
  typeof value === 'string' && value.trim().length > 0
    ? value.trim().slice(0, 80)
    : 'anonymous'

const readPath = (value) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, 200) : '/'

export const trackVisit = async (req, res) => {
  const { visitorId, path, referrer } = req.body ?? {}
  const { ip, userAgent } = readClient(req)

  const visit = await visitService.create({
    visitorId: readVisitorId(visitorId),
    path: readPath(path),
    referrer: typeof referrer === 'string' ? referrer.trim().slice(0, 500) : '',
    ip,
    userAgent,
  })

  res.status(201).json(new ApiResponse(201, { id: visit.id }, 'Visit recorded'))
}

export const heartbeatVisit = async (req, res) => {
  const { visitorId, path } = req.body ?? {}
  const { ip, userAgent } = readClient(req)

  const result = await visitService.heartbeat({
    visitorId: readVisitorId(visitorId),
    path: readPath(path),
    ip,
    userAgent,
  })

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { id: result.id, created: result.created },
        result.created ? 'Presence recorded' : 'Presence updated',
      ),
    )
}

export const getVisitLive = async (_req, res) => {
  const live = await visitService.getLive()
  res.status(200).json(new ApiResponse(200, live, 'Live visitors fetched'))
}

export const getVisitStats = async (_req, res) => {
  const stats = await visitService.getStats()
  res.status(200).json(new ApiResponse(200, stats, 'Visitor stats fetched'))
}

export const getVisitVisitors = async (_req, res) => {
  const visitors = await visitService.getVisitors()
  res.status(200).json(new ApiResponse(200, visitors, 'Visitors fetched'))
}

export const resetVisitHistory = async (_req, res) => {
  const result = await visitService.clearAll()
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { deleted: result?.deletedCount ?? 0 },
        'Visitor history cleared',
      ),
    )
}
