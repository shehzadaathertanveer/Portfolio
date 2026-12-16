import { ApiError } from '../utils/ApiError.js'

const checkRule = (value, rule, label) => {
  const errors = []

  if (value === undefined || value === null || value === '') {
    if (rule.required) errors.push(`${label} is required`)
    return errors
  }

  if (rule.type === 'array') {
    if (!Array.isArray(value)) errors.push(`${label} must be an array`)
    return errors
  }

  if (rule.type && typeof value !== rule.type) {
    errors.push(`${label} must be a ${rule.type}`)
    return errors
  }

  if (rule.type === 'string') {
    if (rule.minLength && value.trim().length < rule.minLength) {
      errors.push(`${label} must be at least ${rule.minLength} characters`)
    }
    if (rule.maxLength && value.length > rule.maxLength) {
      errors.push(`${label} cannot exceed ${rule.maxLength} characters`)
    }
    if (rule.pattern && !rule.pattern.test(value)) {
      errors.push(rule.message ?? `${label} is invalid`)
    }
  }

  return errors
}

/**
 * Lightweight body validator.
 *
 * @param {Record<string, object>} schema - field -> rule map
 * @param {{ partial?: boolean }} options - partial skips `required` checks (for updates)
 */
export const validate = (schema, { partial = false } = {}) => (req, _res, next) => {
  const errors = []

  for (const [field, rule] of Object.entries(schema)) {
    const label = field.charAt(0).toUpperCase() + field.slice(1)
    const effectiveRule = partial ? { ...rule, required: false } : rule
    errors.push(...checkRule(req.body?.[field], effectiveRule, label))
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors))
  }

  return next()
}
