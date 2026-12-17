// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode ?? 500
  let message = err.message || 'Internal server error'
  let errors = err.errors ?? []

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}: ${err.value}`
    errors = []
  }

  // Mongoose schema validation failed
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = 'Validation failed'
    errors = Object.values(err.errors).map((e) => e.message)
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Each image must be 15 MB or smaller.'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'You can upload up to 12 images at once.'
          : 'Image upload failed. Please try again.'
    errors = []
  }

  // Duplicate key
  if (err.code === 11000) {
    statusCode = 409
    const fields = Object.keys(err.keyValue ?? {}).join(', ')
    message = `Duplicate value for: ${fields}`
    errors = []
  }

  if (statusCode >= 500) {
    console.error('[error]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  })
}
