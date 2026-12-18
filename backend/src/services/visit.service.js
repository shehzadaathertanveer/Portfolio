import { Visit } from '../models/Visit.js'

const DAY_MS = 24 * 60 * 60 * 1000
// A visitor counts as "online" while their presence heartbeat is this fresh.
const LIVE_WINDOW_MS = 2 * 60 * 1000
const pad = (value) => String(value).padStart(2, '0')
const localDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const startOfDay = (date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

// Small, dependency-free User-Agent readout. It is intentionally coarse:
// enough to tell Chrome-on-Android from Safari-on-iPhone behind one Wi-Fi IP.
const parseUserAgent = (userAgent = '') => {
  const value = String(userAgent || '')
  if (!value.trim()) {
    return { browser: 'Unknown', os: 'Unknown', device: 'Unknown' }
  }

  const isBot = /bot|crawler|spider|crawling|slurp|bingpreview|headless/i.test(value)

  let browser = 'Other'
  if (isBot) browser = 'Bot'
  else if (/Edg(?:e|A|iOS)?\//.test(value)) browser = 'Edge'
  else if (/OPR\/|Opera/.test(value)) browser = 'Opera'
  else if (/SamsungBrowser\//.test(value)) browser = 'Samsung Internet'
  else if (/Firefox\/|FxiOS\//.test(value)) browser = 'Firefox'
  else if (/Chrome\/|CriOS\//.test(value)) browser = 'Chrome'
  else if (/Safari\//.test(value) && /Version\//.test(value)) browser = 'Safari'
  else if (/curl|wget|python|node|axios/i.test(value)) browser = 'Script'

  let os = 'Other'
  if (/Windows NT/i.test(value)) os = 'Windows'
  else if (/Android/i.test(value)) os = 'Android'
  else if (/iPhone|iPad|iPod/i.test(value)) os = 'iOS'
  else if (/Mac OS X|Macintosh/i.test(value)) os = 'macOS'
  else if (/CrOS/i.test(value)) os = 'ChromeOS'
  else if (/Linux/i.test(value)) os = 'Linux'

  let device = 'Desktop'
  if (isBot) device = 'Bot'
  else if (/iPad|Tablet/i.test(value) || (/Android/i.test(value) && !/Mobile/i.test(value))) {
    device = 'Tablet'
  } else if (/Mobi|iPhone|iPod|Android/i.test(value)) {
    device = 'Mobile'
  }

  return { browser, os, device }
}

// Browsers that block storage all send "anonymous"; keep those apart using
// the network + browser signature instead of merging everyone. Shared by the
// visitor directory, unique counts and live presence so all numbers agree.
const VISITOR_KEY_EXPR = {
  $cond: [
    { $in: [{ $ifNull: ['$visitorId', ''] }, ['', 'anonymous']] },
    {
      $concat: [
        'ip:',
        { $ifNull: ['$ip', ''] },
        '|ua:',
        { $ifNull: ['$userAgent', ''] },
      ],
    },
    '$visitorId',
  ],
}

const countDistinctVisitors = async (match) => {
  const pipeline = []
  if (match && Object.keys(match).length > 0) pipeline.push({ $match: match })
  pipeline.push(
    { $addFields: { visitorKey: VISITOR_KEY_EXPR } },
    { $group: { _id: '$visitorKey' } },
    { $count: 'total' },
  )
  const rows = await Visit.aggregate(pipeline)
  return rows[0]?.total ?? 0
}

export const visitService = {
  create: (payload) => Visit.create(payload),

  // Permanently wipes every tracked visit / presence record for a clean slate.
  clearAll: () => Visit.deleteMany({}),

  heartbeat: async ({ visitorId = 'anonymous', path = '/', ip = '', userAgent = '' }) => {
    const now = new Date()
    // Anonymous browsers cannot be told apart by storage, so pin them to the
    // network they came from when looking for the visit to refresh.
    const filter =
      visitorId === 'anonymous' ? { visitorId, ip } : { visitorId }
    const latest = await Visit.findOne(filter).sort({ createdAt: -1 }).select('_id')
    if (latest) {
      await Visit.updateOne(
        { _id: latest._id },
        { $set: { lastSeenAt: now, path } },
      )
      return { id: latest._id, created: false }
    }
    const created = await Visit.create({
      visitorId,
      path,
      ip,
      userAgent,
      lastSeenAt: now,
    })
    return { id: created._id, created: true }
  },

  getLive: async () => {
    const since = new Date(Date.now() - LIVE_WINDOW_MS)
    const rows = await Visit.aggregate([
      { $match: { lastSeenAt: { $gte: since } } },
      { $sort: { lastSeenAt: 1 } },
      { $addFields: { visitorKey: VISITOR_KEY_EXPR } },
      {
        $group: {
          _id: '$visitorKey',
          visitorId: { $last: '$visitorId' },
          ip: { $last: '$ip' },
          path: { $last: '$path' },
          userAgent: { $last: '$userAgent' },
          lastSeenAt: { $last: '$lastSeenAt' },
        },
      },
      { $sort: { lastSeenAt: -1 } },
      { $limit: 100 },
    ])

    const visitors = rows.map((row) => ({
      id: row._id,
      visitorId: row.visitorId || 'anonymous',
      ip: row.ip || '',
      path: row.path || '/',
      lastSeenAt: row.lastSeenAt,
      userAgent: row.userAgent || '',
      ...parseUserAgent(row.userAgent),
    }))

    return {
      online: visitors.length,
      windowSeconds: Math.round(LIVE_WINDOW_MS / 1000),
      visitors,
    }
  },

  getVisitors: async () => {
    const onlineSince = new Date(Date.now() - LIVE_WINDOW_MS)
    const rows = await Visit.aggregate([
      { $addFields: { visitorKey: VISITOR_KEY_EXPR } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$visitorKey',
          visits: { $sum: 1 },
          firstVisit: { $first: '$createdAt' },
          lastVisit: { $last: '$createdAt' },
          lastSeenAt: { $max: '$lastSeenAt' },
          ip: { $last: '$ip' },
          firstIp: { $first: '$ip' },
          userAgent: { $last: '$userAgent' },
          lastPath: { $last: '$path' },
          referrer: { $last: '$referrer' },
          paths: { $addToSet: '$path' },
          rawVisitorId: { $last: '$visitorId' },
        },
      },
      { $sort: { lastVisit: -1 } },
      { $limit: 500 },
    ])

    const sharedByIp = new Map()
    for (const row of rows) {
      if (!row.ip) continue
      sharedByIp.set(row.ip, (sharedByIp.get(row.ip) ?? 0) + 1)
    }

    const visitors = rows.map((row) => {
      const ip = row.ip || ''
      const firstIp = row.firstIp || ip
      const seenAt = row.lastSeenAt || row.lastVisit
      return {
        id: row._id,
        visitorId: row.rawVisitorId || 'anonymous',
        ip,
        firstIp,
        visits: row.visits,
        firstVisit: row.firstVisit,
        lastVisit: row.lastVisit,
        lastSeenAt: seenAt,
        lastPath: row.lastPath || '/',
        referrer: row.referrer || '',
        paths: (row.paths || []).filter(Boolean).sort(),
        userAgent: row.userAgent || '',
        ...parseUserAgent(row.userAgent),
        sharedIpVisitors: ip ? sharedByIp.get(ip) : 0,
        returning: row.visits > 1,
        online: Boolean(seenAt && new Date(seenAt) >= onlineSince),
      }
    })

    return {
      totalVisitors: visitors.length,
      totalVisits: visitors.reduce((sum, visitor) => sum + visitor.visits, 0),
      uniqueIps: new Set(rows.map((row) => row.ip).filter(Boolean)).size,
      returningVisitors: visitors.filter((visitor) => visitor.returning).length,
      onlineVisitors: visitors.filter((visitor) => visitor.online).length,
      visitors,
    }
  },

  getStats: async () => {
    const now = new Date()
    const todayStart = startOfDay(now)
    const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS)
    const onlineSince = new Date(now.getTime() - LIVE_WINDOW_MS)
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

    const [totalVisits, uniqueVisitors, todayVisits, onlineVisitors, weekRows] =
      await Promise.all([
        Visit.countDocuments(),
        countDistinctVisitors(),
        Visit.countDocuments({ createdAt: { $gte: todayStart } }),
        countDistinctVisitors({ lastSeenAt: { $gte: onlineSince } }),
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
      uniqueVisitors,
      todayVisits,
      onlineVisitors,
      last7Days,
    }
  },
}
