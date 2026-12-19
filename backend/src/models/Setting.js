import mongoose from 'mongoose'

export const DEFAULT_SOCIALS = Object.freeze({
  github: 'https://github.com/shehzadaathertanveer',
  linkedin: 'https://www.linkedin.com/in/shehzada-ather',
  email: 'shehzadaathertanveer@gmail.com',
  phone: '',
})

const socialsSchema = new mongoose.Schema(
  {
    github: { type: String, trim: true, maxlength: 400, default: DEFAULT_SOCIALS.github },
    linkedin: { type: String, trim: true, maxlength: 400, default: DEFAULT_SOCIALS.linkedin },
    email: { type: String, trim: true, lowercase: true, maxlength: 160, default: DEFAULT_SOCIALS.email },
    phone: { type: String, trim: true, maxlength: 40, default: DEFAULT_SOCIALS.phone },
  },
  { _id: false },
)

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
    socials: {
      type: socialsSchema,
      default: () => ({ ...DEFAULT_SOCIALS }),
    },
    // Admin password overrides (the initial password lives in .env and is used
    // until the owner changes it from the studio). Reset tokens are one-time.
    adminPasswordHash: { type: String, default: '', select: false },
    adminPasswordSalt: { type: String, default: '', select: false },
    resetTokenHash: { type: String, default: '', select: false },
    resetTokenExpiresAt: { type: Date, default: null, select: false },
    // Optional server-side mail credential for deployments where Render env
    // vars cannot be edited. Never returned by the API.
    brevoApiKey: { type: String, default: '', select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id
        delete ret._id
        delete ret.adminPasswordHash
        delete ret.adminPasswordSalt
        delete ret.resetTokenHash
        delete ret.resetTokenExpiresAt
        delete ret.brevoApiKey
        return ret
      },
    },
  },
)

export const Setting = mongoose.model('Setting', settingSchema)
