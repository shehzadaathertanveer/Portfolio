import { Setting } from '../models/Setting.js'

const SITE_KEY = 'site'
const DEFAULT_CAT_NAME = 'Luna'

const getOrCreate = async () => {
  const existing = await Setting.findOne({ key: SITE_KEY })
  if (existing) return existing
  return Setting.create({ key: SITE_KEY, catName: DEFAULT_CAT_NAME })
}

export const settingService = {
  getSettings: () => getOrCreate(),

  updateSettings: async ({ catName }) => {
    await getOrCreate()
    return Setting.findOneAndUpdate(
      { key: SITE_KEY },
      { $set: { catName } },
      { returnDocument: 'after', runValidators: true },
    )
  },
}
