import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

export const MAX_PROJECT_IMAGES = 12
export const MAX_IMAGE_SIZE = 15 * 1024 * 1024

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: MAX_PROJECT_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype?.startsWith('image/')) {
      cb(new ApiError(400, 'Only image files can be uploaded.'))
      return
    }
    cb(null, true)
  },
})

export const uploadProjectImages = upload.array('images', MAX_PROJECT_IMAGES)
