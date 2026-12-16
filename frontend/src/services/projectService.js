import axiosClient from '../api/axiosClient'

export const projectService = {
  getAll: (params) => axiosClient.get('/projects', { params }),
  getById: (id) => axiosClient.get(`/projects/${id}`),
  create: (payload) => axiosClient.post('/projects', payload),
  update: (id, payload) => axiosClient.put(`/projects/${id}`, payload),
  remove: (id) => axiosClient.delete(`/projects/${id}`),
}
