import crypto from 'node:crypto'
import { env, isCloudinaryConfigured } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const CLOUDINARY_FOLDER = 'portfolio/projects'

const signUpload = (timestamp) => {
  const toSign = `folder=${CLOUDINARY_FOLDER}&timestamp=${timestamp}${env.cloudinary.apiSecret}`
  return crypto.createHash('sha1').update(toSign).digest('hex')
}

const uploadOne = async (file) => {
  if (!file?.buffer?.length) {
    throw new ApiError(400, 'One of the selected files is empty.')
  }
  const timestamp = Math.floor(Date.now() / 1000)
  const form = new FormData()
  form.append(
    'file',
    new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' }),
    file.originalname || 'image',
  )
  form.append('api_key', env.cloudinary.apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', CLOUDINARY_FOLDER)
  form.append('signature', signUpload(timestamp))

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
    { method: 'POST', body: form },
  )

  let body = null
  try {
    body = await response.json()
  } catch {
    // Handled below.
  }

  if (!response.ok || !body?.secure_url) {
    throw new ApiError(
      502,
      body?.error?.message || 'Cloudinary rejected one of the images. Please try again.',
    )
  }
  return body.secure_url
}

export const uploadImagesToCloudinary = async (files = []) => {
  if (!isCloudinaryConfigured) {
    throw new ApiError(503, 'Image uploads are not configured on the server yet.')
  }
  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError(400, 'Choose at least one image to upload.')
  }

  // Small concurrency window keeps uploads fast without flooding Cloudinary.
  const results = new Array(files.length)
  const concurrency = 3
  let cursor = 0
  const worker = async () => {
    while (cursor < files.length) {
      const index = cursor
      cursor += 1
      results[index] = await uploadOne(files[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, worker))
  return results
}
