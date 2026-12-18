import axiosClient from '../api/axiosClient'

export const visitService = {
  track: (payload) => axiosClient.post('/visits', payload),
  heartbeat: (payload) => axiosClient.post('/visits/heartbeat', payload),
  getStats: () => axiosClient.get('/visits/stats'),
  getVisitors: () => axiosClient.get('/visits/visitors'),
  getLive: () => axiosClient.get('/visits/live'),
  clearAll: () => axiosClient.delete('/visits'),
}
