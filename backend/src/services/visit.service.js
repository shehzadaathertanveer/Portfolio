import { Visit } from '../models/Visit.js'

const DAY_MS = 24 * 60 * 60 * 1000
const pad = (value) => String(value).padStart(2, '0')
const localDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const startOfDay = (date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export const visitService = {
  create: (payload) => Visit.create(payload),

  getStats: async () => {
    const now = new Date()
    const todayStart = startOfDay(now)
    const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS)
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

    const [totalVisits, visitorIds, todayVisits, weekRows] = await Promise.all([
      Visit.countDocuments(),
      Visit.distinct('visitorId'),
      Visit.countDocuments({ createdAt: { $gte: todayStart } }),
      Visit.aggregate([
        { $match: { createdAt: { $gte: weekStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone },
            },
            visits: { $sum: 1 },
          },
        },
      ]),
    ])

    const counts = new Map(weekRows.map((row) => [row._id, row.visits]))
    const last7Days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(weekStart.getTime() + index * DAY_MS)
      const key = localDateKey(day)
      return {
        date: key,
        label: day.toLocaleDateString('en-US', { weekday: 'short' }),
        visits: counts.get(key) ?? 0,
      }
    })

    return {
      totalVisits,
      uniqueVisitors: visitorIds.filter(Boolean).length,
      todayVisits,
      last7Days,
    }
  },
}
