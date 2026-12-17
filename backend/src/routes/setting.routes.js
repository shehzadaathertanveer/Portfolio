import { Router } from 'express'
import * as settingController from '../controllers/setting.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const settingsSchema = {
  catName: { required: true, type: 'string', minLength: 1, maxLength: 24 },
}

router
  .route('/')
  .get(asyncHandler(settingController.getSettings))
  .put(protect, validate(settingsSchema), asyncHandler(settingController.updateSettings))

export default router
