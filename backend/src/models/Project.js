import mongoose from 'mongoose'

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    techStack: {
      type: [String],
      default: [],
    },
    // Cover image shown on the gallery frame (Cloudinary URL recommended).
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    // Extra gallery shots shown in the lightbox slider. The cover is always first.
    images: {
      type: [String],
      default: [],
    },
    liveUrl: {
      type: String,
      trim: true,
      default: '',
    },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id
        delete ret._id
        return ret
      },
    },
  },
)

export const Project = mongoose.model('Project', projectSchema)
