import axiosClient from '../api/axiosClient'

export const contactService = {
  send: (payload) => axiosClient.post('/contact', payload),
  getAll: () => axiosClient.get('/contact'),
  markAsRead: (id) => axiosClient.patch(`/contact/${id}/read`),
  remove: (id) => axiosClient.delete(`/contact/${id}`),
}
