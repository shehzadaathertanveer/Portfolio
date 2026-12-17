import { Project } from '../models/Project.js'
import { ApiError } from '../utils/ApiError.js'

export const MAX_STARRED_PROJECTS = 4
export const MAX_PROJECT_IMAGES = 12
const urlPattern = /^https?:\/\/.+/

const sanitizePayload = (payload = {}) => {
  const next = { ...payload }
  if (typeof next.imageUrl === 'string') next.imageUrl = next.imageUrl.trim()
  if (Array.isArray(next.images)) {
    next.images = next.images
      .map((url) => String(url).trim())
      .filter((url) => urlPattern.test(url))
  }
  return next
}

const assertStarLimit = async (payload, currentId) => {
  if (payload?.featured !== true) return
  const filter = { featured: true }
  if (currentId) filter._id = { $ne: currentId }
  const count = await Project.countDocuments(filter)
  if (count >= MAX_STARRED_PROJECTS) {
    throw new ApiError(
      400,
      `You can star up to ${MAX_STARRED_PROJECTS} projects. Unstar one first.`,
    )
  }
}

const assertImageLimit = (imageUrl, images) => {
  const total = (imageUrl ? 1 : 0) + (images?.length ?? 0)
  if (total > MAX_PROJECT_IMAGES) {
    throw new ApiError(400, `You can add up to ${MAX_PROJECT_IMAGES} images per project.`)
  }
}

export const projectService = {
  getAll: ({ featured } = {}) => {
    const filter = {}
    if (featured !== undefined) {
      filter.featured = featured === 'true'
    }
    return Project.find(filter).sort({ featured: -1, order: 1, createdAt: -1 })
  },

  getById: (id) => Project.findById(id),

  create: async (payload) => {
    const data = sanitizePayload(payload)
    await assertStarLimit(data)
    assertImageLimit(data.imageUrl, data.images)
    return Project.create(data)
  },

  update: async (id, payload) => {
    const data = sanitizePayload(payload)
    await assertStarLimit(data, id)
    const existing = await Project.findById(id)
    if (!existing) return null
    const nextImageUrl =
      data.imageUrl !== undefined ? data.imageUrl : (existing.imageUrl ?? '')
    const nextImages = data.images !== undefined ? data.images : (existing.images ?? [])
    assertImageLimit(String(nextImageUrl).trim(), nextImages)
    return Project.findByIdAndUpdate(id, data, {
      returnDocument: 'after',
      runValidators: true,
    })
  },

  remove: (id) => Project.findByIdAndDelete(id),
}
