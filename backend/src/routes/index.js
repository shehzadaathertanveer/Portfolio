import { Router } from 'express'
import authRoutes from './auth.routes.js'
import contactRoutes from './contact.routes.js'
import feedRoutes from './feed.routes.js'
import projectRoutes from './project.routes.js'
import settingRoutes from './setting.routes.js'
import uploadRoutes from './upload.routes.js'
import visitRoutes from './visit.routes.js'
import { ApiResponse } from '../utils/ApiResponse.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, { status: 'ok', uptime: process.uptime() }, 'Backend is running'),
  )
})

router.use('/auth', authRoutes)
router.use('/projects', projectRoutes)
router.use('/contact', contactRoutes)
router.use('/visits', visitRoutes)
router.use('/feeds', feedRoutes)
router.use('/settings', settingRoutes)
router.use('/uploads', uploadRoutes)

export default router
