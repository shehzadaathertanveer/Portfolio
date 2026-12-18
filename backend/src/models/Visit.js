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
    // Captured server-side so the studio owner can tell visitors apart even
    // when the same browser storage is cleared or a connection is shared.
    ip: {
      type: String,
      trim: true,
      maxlength: 64,
      default: '',
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    // Refreshed by the lightweight presence heartbeat while the visitor has
    // the tab open, so the studio can show who is on the site right now.
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
)

visitSchema.index({ createdAt: -1 })
visitSchema.index({ lastSeenAt: -1 })

export const Visit = mongoose.model('Visit', visitSchema)
