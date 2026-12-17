import axiosClient from '../api/axiosClient'

export const settingService = {
  get: () => axiosClient.get('/settings'),
  update: (payload) => axiosClient.put('/settings', payload),
}
