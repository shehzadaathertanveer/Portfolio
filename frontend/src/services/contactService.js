import axiosClient from '../api/axiosClient'

export const contactService = {
  send: (payload) => axiosClient.post('/contact', payload),
  getAll: () => axiosClient.get('/contact'),
  markAsRead: (id) => axiosClient.patch(`/contact/${id}/read`),
  resend: (id) => axiosClient.post(`/contact/${id}/resend`),
  remove: (id) => axiosClient.delete(`/contact/${id}`),
}
