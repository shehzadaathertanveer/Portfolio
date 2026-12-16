import { visitService } from '../services/visit.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const trackVisit = async (req, res) => {
  const { visitorId, path, referrer } = req.body ?? {}
  const normalizedId =
    typeof visitorId === 'string' && visitorId.trim().length > 0
      ? visitorId.trim().slice(0, 80)
      : 'anonymous'

  const visit = await visitService.create({
    visitorId: normalizedId,
    path: typeof path === 'string' && path.trim() ? path.trim().slice(0, 200) : '/',
    referrer: typeof referrer === 'string' ? referrer.trim().slice(0, 500) : '',
  })

  res.status(201).json(new ApiResponse(201, { id: visit.id }, 'Visit recorded'))
}

export const getVisitStats = async (_req, res) => {
  const stats = await visitService.getStats()
  res.status(200).json(new ApiResponse(200, stats, 'Visitor stats fetched'))
}
