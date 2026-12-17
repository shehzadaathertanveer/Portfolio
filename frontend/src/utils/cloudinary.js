const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim()
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim()

export const cloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET)

/**
 * Unsigned Cloudinary upload used by the studio project form. Returns the
 * secure URL so it can be stored as a cover or gallery image.
 */
export const uploadToCloudinary = (file, onProgress) =>
  new Promise((resolve, reject) => {
    if (!cloudinaryConfigured) {
      reject(new Error('Cloudinary is not configured.'))
      return
    }
    if (!file) {
      reject(new Error('Choose an image first.'))
      return
    }
    const form = new FormData()
    form.append('file', file)
    form.append('upload_preset', UPLOAD_PRESET)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'))
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && body.secure_url) {
          resolve(body.secure_url)
        } else {
          reject(new Error(body?.error?.message ?? 'Cloudinary rejected the upload.'))
        }
      } catch {
        reject(new Error('Unexpected response from Cloudinary.'))
      }
    }
    xhr.send(form)
  })
