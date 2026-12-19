import { Router } from 'express'
import * as contactController from '../controllers/contact.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { contactLimiter } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const contactSchema = {
  name: { required: true, type: 'string', minLength: 2, maxLength: 80 },
  email: {
    required: true,
    type: 'string',
    maxLength: 120,
    pattern: /^\S+@\S+\.\S+$/,
    message: 'Please provide a valid email address',
  },
  subject: { type: 'string', maxLength: 150 },
  message: { required: true, type: 'string', minLength: 10, maxLength: 2000 },
}

router
  .route('/')
  .get(protect, asyncHandler(contactController.listMessages))
  .post(contactLimiter, validate(contactSchema), asyncHandler(contactController.sendMessage))

router.patch('/:id/read', protect, asyncHandler(contactController.markMessageRead))
router.post('/:id/resend', protect, asyncHandler(contactController.resendMessageNotification))
router.delete('/:id', protect, asyncHandler(contactController.deleteMessage))

export default router
