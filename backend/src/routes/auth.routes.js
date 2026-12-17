import { Router } from 'express'
import * as authController from '../controllers/auth.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const router = Router()

router.post('/login', asyncHandler(authController.login))
router.post('/forgot-password', asyncHandler(authController.forgotPassword))
router.post('/reset-password', asyncHandler(authController.resetPassword))
router.post('/change-password', protect, asyncHandler(authController.changePassword))
router.get('/me', protect, asyncHandler(authController.me))

export default router
