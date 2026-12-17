import axiosClient from '../api/axiosClient'

export const feedService = {
  track: (payload) => axiosClient.post('/feeds', payload),
  getStats: () => axiosClient.get('/feeds/stats'),
}
