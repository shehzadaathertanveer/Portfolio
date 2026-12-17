import { DEFAULT_SOCIALS, Setting } from '../models/Setting.js'

const SITE_KEY = 'site'
const DEFAULT_CAT_NAME = 'Luna'

const getOrCreate = async () => {
  const existing = await Setting.findOne({ key: SITE_KEY })
  if (existing) return existing
  return Setting.create({ key: SITE_KEY, catName: DEFAULT_CAT_NAME, socials: { ...DEFAULT_SOCIALS } })
}

const withDefaults = (doc) => {
  const json = doc.toJSON()
  return {
    ...json,
    socials: {
      ...DEFAULT_SOCIALS,
      ...(json.socials ?? {}),
    },
  }
}

export const settingService = {
  getSettings: async () => withDefaults(await getOrCreate()),

  updateSettings: async ({ catName, socials } = {}) => {
    const current = await getOrCreate()
    const update = {}
    if (catName !== undefined) update.catName = catName
    if (socials !== undefined) {
      const existing = current.toObject().socials ?? {}
      update.socials = {
        ...DEFAULT_SOCIALS,
        ...existing,
        ...socials,
      }
    }
    const updated = await Setting.findOneAndUpdate(
      { key: SITE_KEY },
      { $set: update },
      { returnDocument: 'after', runValidators: true },
    )
    return withDefaults(updated)
  },
}
