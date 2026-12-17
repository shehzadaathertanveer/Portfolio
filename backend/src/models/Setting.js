import mongoose from 'mongoose'

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'site',
    },
    catName: {
      type: String,
      trim: true,
      minlength: [1, 'The cat needs a name'],
      maxlength: [24, 'The cat name cannot exceed 24 characters'],
      default: 'Luna',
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

export const Setting = mongoose.model('Setting', settingSchema)
