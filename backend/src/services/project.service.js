import { Project } from '../models/Project.js'

export const projectService = {
  getAll: ({ featured } = {}) => {
    const filter = {}
    if (featured !== undefined) {
      filter.featured = featured === 'true'
    }
    return Project.find(filter).sort({ order: 1, createdAt: -1 })
  },

  getById: (id) => Project.findById(id),

  create: (payload) => Project.create(payload),

  update: (id, payload) =>
    Project.findByIdAndUpdate(id, payload, {
      returnDocument: 'after',
      runValidators: true,
    }),

  remove: (id) => Project.findByIdAndDelete(id),
}
