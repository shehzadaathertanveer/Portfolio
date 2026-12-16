import { Message } from '../models/Message.js'

export const contactService = {
  create: (payload) => Message.create(payload),

  getAll: () => Message.find().sort({ createdAt: -1 }),

  markAsRead: (id) =>
    Message.findByIdAndUpdate(id, { read: true }, { returnDocument: 'after' }),

  remove: (id) => Message.findByIdAndDelete(id),
}
