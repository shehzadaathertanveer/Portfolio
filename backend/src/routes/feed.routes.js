import { Router } from 'express'
import * as feedController from '../controllers/feed.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const feedSchema = {
  visitorId: { type: 'string', maxLength: 80 },
}

router.post('/', validate(feedSchema), asyncHandler(feedController.trackFeed))
router.get('/stats', protect, asyncHandler(feedController.getFeedStats))

export default router
