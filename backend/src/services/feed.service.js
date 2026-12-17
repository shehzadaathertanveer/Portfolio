import { Feed } from '../models/Feed.js'

const DAY_MS = 24 * 60 * 60 * 1000
const pad = (value) => String(value).padStart(2, '0')
const localDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const startOfDay = (date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

export const feedService = {
  create: (payload) => Feed.create(payload),

  getStats: async () => {
    const todayStart = startOfDay(new Date())
    const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS)
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

    const [totalFeeds, feeders, todayFeeds, weekRows] = await Promise.all([
      Feed.countDocuments(),
      Feed.distinct('visitorId'),
      Feed.countDocuments({ createdAt: { $gte: todayStart } }),
      Feed.aggregate([
        { $match: { createdAt: { $gte: weekStart } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone },
            },
            feeds: { $sum: 1 },
          },
        },
      ]),
    ])

    const counts = new Map(weekRows.map((row) => [row._id, row.feeds]))
    const last7Days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(weekStart.getTime() + index * DAY_MS)
      const key = localDateKey(day)
      return {
        date: key,
        label: day.toLocaleDateString('en-US', { weekday: 'short' }),
        feeds: counts.get(key) ?? 0,
      }
    })

    return {
      totalFeeds,
      uniqueFeeders: feeders.filter(Boolean).length,
      todayFeeds,
      last7Days,
    }
  },
}
