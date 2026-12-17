import { Router } from 'express'
import * as authController from '../controllers/auth.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { authLimiter } from '../middleware/rateLimit.js'

const router = Router()

router.post('/login', authLimiter, asyncHandler(authController.login))
router.post('/forgot-password', authLimiter, asyncHandler(authController.forgotPassword))
router.post('/reset-password', authLimiter, asyncHandler(authController.resetPassword))
router.post('/change-password', protect, authLimiter, asyncHandler(authController.changePassword))
router.get('/me', protect, asyncHandler(authController.me))

export default router
