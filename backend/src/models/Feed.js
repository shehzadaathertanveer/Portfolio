import mongoose from 'mongoose'

const feedSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
)

feedSchema.index({ createdAt: -1 })

export const Feed = mongoose.model('Feed', feedSchema)
