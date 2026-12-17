import { Router } from 'express'
import * as uploadController from '../controllers/upload.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { uploadProjectImages } from '../middleware/upload.js'

const router = Router()

router.post(
  '/images',
  protect,
  uploadProjectImages,
  asyncHandler(uploadController.uploadProjectImages),
)

export default router
