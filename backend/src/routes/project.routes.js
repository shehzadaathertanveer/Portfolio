import { Router } from 'express'
import * as projectController from '../controllers/project.controller.js'
import { protect } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const urlPattern = /^https?:\/\/.+/

const projectSchema = {
  title: { required: true, type: 'string', maxLength: 120 },
  description: { required: true, type: 'string', maxLength: 2000 },
  techStack: { type: 'array' },
  imageUrl: { type: 'string', maxLength: 500, pattern: urlPattern, message: 'Image URL must start with http:// or https://' },
  images: { type: 'array' },
  liveUrl: { type: 'string', maxLength: 500, pattern: urlPattern, message: 'Live URL must start with http:// or https://' },
  repoUrl: { type: 'string', maxLength: 500, pattern: urlPattern, message: 'Repo URL must start with http:// or https://' },
  featured: { type: 'boolean' },
  order: { type: 'number' },
}

router
  .route('/')
  .get(asyncHandler(projectController.listProjects))
  .post(protect, validate(projectSchema), asyncHandler(projectController.createProject))

router
  .route('/:id')
  .get(asyncHandler(projectController.getProject))
  .put(protect, validate(projectSchema, { partial: true }), asyncHandler(projectController.updateProject))
  .delete(protect, asyncHandler(projectController.deleteProject))

export default router
