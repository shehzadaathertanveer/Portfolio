import mongoose from 'mongoose'

const visitSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    path: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '/',
    },
    referrer: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
)

visitSchema.index({ createdAt: -1 })

export const Visit = mongoose.model('Visit', visitSchema)
