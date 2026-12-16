import { Router } from 'express'
import * as authController from '../controllers/auth.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const router = Router()

router.post('/login', authController.login)
router.get('/me', protect, asyncHandler(authController.me))

export default router
