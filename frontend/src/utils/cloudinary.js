import axiosClient from '../api/axiosClient'

export const MAX_PROJECT_IMAGES = 12

/**
 * Uploads images to Cloudinary through the authenticated backend route. The
 * server signs the Cloudinary request, so no API secret ever reaches the
 * browser, and only the returned secure URLs are stored with the project.
 */
export const uploadImagesToCloudinary = async (files, onProgress) => {
  const list = Array.from(files ?? []).filter(Boolean)
  if (list.length === 0) {
    throw new Error('Choose at least one image first.')
  }
  if (list.length > MAX_PROJECT_IMAGES) {
    throw new Error(`You can upload up to ${MAX_PROJECT_IMAGES} images at once.`)
  }

  const form = new FormData()
  list.forEach((file) => form.append('images', file))

  try {
    const response = await axiosClient.post('/uploads/images', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100))
        }
      },
    })
    const urls = response?.data?.urls
    if (!Array.isArray(urls) || urls.length === 0) {
      throw new Error('Upload finished but no image URLs were returned.')
    }
    return urls
  } catch (err) {
    throw new Error(err.message || 'Upload failed. Check your connection.')
  }
}

// Kept for any callers that upload a single image and only need its URL.
export const uploadToCloudinary = async (file, onProgress) => {
  const [url] = await uploadImagesToCloudinary([file], onProgress)
  return url
}
