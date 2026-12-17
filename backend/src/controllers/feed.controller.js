import { feedService } from '../services/feed.service.js'
import { ApiResponse } from '../utils/ApiResponse.js'

export const trackFeed = async (req, res) => {
  const { visitorId } = req.body ?? {}
  const normalizedId =
    typeof visitorId === 'string' && visitorId.trim().length > 0
      ? visitorId.trim().slice(0, 80)
      : 'anonymous'

  const feed = await feedService.create({ visitorId: normalizedId })
  res.status(201).json(new ApiResponse(201, { id: feed.id }, 'Luna has been fed'))
}

export const getFeedStats = async (_req, res) => {
  const stats = await feedService.getStats()
  res.status(200).json(new ApiResponse(200, stats, 'Feed stats fetched'))
}
