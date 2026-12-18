import { Router } from 'express'
import * as visitController from '../controllers/visit.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const visitSchema = {
  visitorId: { type: 'string', maxLength: 80 },
  path: { type: 'string', maxLength: 200 },
  referrer: { type: 'string', maxLength: 500 },
}

router.post('/', validate(visitSchema), asyncHandler(visitController.trackVisit))
router.post('/heartbeat', validate(visitSchema), asyncHandler(visitController.heartbeatVisit))
router.delete('/', protect, asyncHandler(visitController.resetVisitHistory))
router.get('/stats', protect, asyncHandler(visitController.getVisitStats))
router.get('/visitors', protect, asyncHandler(visitController.getVisitVisitors))
router.get('/live', protect, asyncHandler(visitController.getVisitLive))

export default router
