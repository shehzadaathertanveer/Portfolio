import axiosClient from '../api/axiosClient'

export const visitService = {
  track: (payload) => axiosClient.post('/visits', payload),
  getStats: () => axiosClient.get('/visits/stats'),
  getVisitors: () => axiosClient.get('/visits/visitors'),
}
