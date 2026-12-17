import { Router } from 'express'
import * as settingController from '../controllers/setting.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const router = Router()

router
  .route('/')
  .get(asyncHandler(settingController.getSettings))
  .put(protect, asyncHandler(settingController.updateSettings))

export default router
