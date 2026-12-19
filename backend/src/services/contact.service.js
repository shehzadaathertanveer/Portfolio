import { Message } from '../models/Message.js'

export const contactService = {
  create: (payload) => Message.create(payload),

  getAll: () => Message.find().sort({ createdAt: -1 }),

  getById: (id) => Message.findById(id),

  markAsRead: (id) =>
    Message.findByIdAndUpdate(id, { read: true }, { returnDocument: 'after' }),

  remove: (id) => Message.findByIdAndDelete(id),

  updateEmailStatus: (id, status, provider = '', error = '') =>
    Message.findByIdAndUpdate(
      id,
      { emailStatus: status, emailProvider: provider, emailError: String(error).slice(0, 300) },
      { returnDocument: 'after' },
    ),
}
