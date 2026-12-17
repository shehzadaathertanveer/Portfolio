import { settingService } from '../services/setting.service.js'
import { ApiError } from '../utils/ApiError.js'
import { ApiResponse } from '../utils/ApiResponse.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const normalizeUrl = (value) => {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

const sanitizeSocials = (input) => {
  if (input === undefined) return undefined
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ApiError(400, 'Socials must be an object')
  }
  const socials = {}
  for (const key of ['github', 'linkedin', 'email', 'phone']) {
    if (input[key] === undefined) continue
    if (typeof input[key] !== 'string') {
      throw new ApiError(400, `socials.${key} must be a string`)
    }
    socials[key] = input[key].trim()
  }
  if (socials.github !== undefined) socials.github = normalizeUrl(socials.github).slice(0, 400)
  if (socials.linkedin !== undefined) socials.linkedin = normalizeUrl(socials.linkedin).slice(0, 400)
  if (socials.email !== undefined) {
    const email = socials.email.replace(/^mailto:/i, '').trim().toLowerCase()
    if (email && !EMAIL_PATTERN.test(email)) {
      throw new ApiError(400, 'Please provide a valid contact email address')
    }
    socials.email = email.slice(0, 160)
  }
  if (socials.phone !== undefined) socials.phone = socials.phone.slice(0, 40)
  return socials
}

export const getSettings = async (_req, res) => {
  const settings = await settingService.getSettings()
  res.status(200).json(new ApiResponse(200, settings, 'Settings fetched'))
}

export const updateSettings = async (req, res) => {
  const { catName, socials } = req.body ?? {}
  const update = {}

  if (catName !== undefined) {
    if (typeof catName !== 'string') throw new ApiError(400, 'Validation failed')
    const trimmed = catName.trim()
    if (!trimmed) throw new ApiError(400, 'Validation failed', ['The cat needs a name'])
    update.catName = trimmed
  }

  const nextSocials = sanitizeSocials(socials)
  if (nextSocials !== undefined) update.socials = nextSocials

  if (Object.keys(update).length === 0) {
    throw new ApiError(400, 'Nothing to update')
  }

  const settings = await settingService.updateSettings(update)
  res.status(200).json(new ApiResponse(200, settings, 'Settings updated'))
}
