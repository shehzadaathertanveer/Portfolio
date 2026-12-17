import { useRef, useState } from 'react'
import {
  MAX_PROJECT_IMAGES,
  uploadImagesToCloudinary,
} from '../../utils/cloudinary'
import { optimizeCloudinary } from '../../utils/images'

const toFormState = (project) => ({
  title: project?.title ?? '',
  description: project?.description ?? '',
  techStack: (project?.techStack ?? []).join(', '),
  imageUrl: project?.imageUrl ?? '',
  images: (project?.images ?? []).join('\n'),
  liveUrl: project?.liveUrl ?? '',
  repoUrl: project?.repoUrl ?? '',
  featured: project?.featured ?? false,
  order: project?.order ?? 0,
})

const splitUrls = (value) =>
  value
    .split(/[\n,]/)
    .map((url) => url.trim())
    .filter(Boolean)

const Field = ({ label, htmlFor, hint, className = '', children }) => (
  <div className={className}>
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist"
    >
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-xs text-mist/65">{hint}</p>}
  </div>
)

const ProjectForm = ({
  initialValues,
  saving,
  error,
  onSubmit,
  onCancel,
  starredCount = 0,
  starLimit = 4,
}) => {
  const [form, setForm] = useState(() => toFormState(initialValues))
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState(null)
  const fileRef = useRef(null)
  const isEditing = Boolean(initialValues?.id)

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const hasCover = form.imageUrl.trim().length > 0
  const galleryCount = splitUrls(form.images).length
  const totalImages = (hasCover ? 1 : 0) + galleryCount
  const galleryLimit = Math.max(0, MAX_PROJECT_IMAGES - (hasCover ? 1 : 0))

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) return
    setUploadError(null)
    const remaining = MAX_PROJECT_IMAGES - totalImages
    if (remaining <= 0) {
      setUploadError(
        `This project already has the maximum of ${MAX_PROJECT_IMAGES} images. Remove one before uploading another.`,
      )
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    const filesToUpload = files.slice(0, remaining)
    const skipped = files.length - filesToUpload.length
    setUploading(true)
    try {
      const urls = await uploadImagesToCloudinary(filesToUpload, setUploadProgress)
      setForm((prev) => {
        const gallery = splitUrls(prev.images)
        const queue = [...urls]
        let nextCover = prev.imageUrl.trim()
        if (!nextCover && queue.length > 0) nextCover = queue.shift()
        const limit = Math.max(0, MAX_PROJECT_IMAGES - (nextCover ? 1 : 0))
        const nextGallery = [...gallery, ...queue].slice(0, limit)
        return {
          ...prev,
          imageUrl: nextCover,
          images: nextGallery.join('\n'),
        }
      })
      if (skipped > 0) {
        setUploadError(
          `Uploaded ${filesToUpload.length} image${filesToUpload.length === 1 ? '' : 's'}; ${skipped} skipped because a project can hold up to ${MAX_PROJECT_IMAGES} images.`,
        )
      }
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
      setUploadProgress(0)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cover = form.imageUrl.trim()
    const limit = Math.max(0, MAX_PROJECT_IMAGES - (cover ? 1 : 0))
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      techStack: form.techStack
        .split(',')
        .map((tech) => tech.trim())
        .filter(Boolean),
      imageUrl: cover,
      images: splitUrls(form.images).slice(0, limit),
      liveUrl: form.liveUrl.trim(),
      repoUrl: form.repoUrl.trim(),
      featured: form.featured,
      order: Number(form.order) || 0,
    })
  }

  const starDisabled = !form.featured && starredCount >= starLimit

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-2xl border border-gold/20 bg-ink-card/85 p-5 shadow-[0_30px_70px_-40px_rgba(0,0,0,0.9)] sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-parchment">
          {isEditing ? 'Edit project' : 'Hang a new project'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold uppercase tracking-[0.14em] text-mist transition-colors hover:text-gold-light"
        >
          Close ✕
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *" htmlFor="pf-title" className="sm:col-span-2">
          <input
            id="pf-title"
            name="title"
            type="text"
            required
            maxLength={120}
            value={form.title}
            onChange={handleChange}
            placeholder="My Awesome Project"
            className="contact-input"
          />
        </Field>

        <Field
          label="Description *"
          htmlFor="pf-description"
          hint="Shown beneath the zoomed frame (max 2000 characters)."
          className="sm:col-span-2"
        >
          <textarea
            id="pf-description"
            name="description"
            required
            maxLength={2000}
            rows={3}
            value={form.description}
            onChange={handleChange}
            placeholder="What does this project do? What problem does it solve?"
            className="contact-input resize-y"
          />
        </Field>

        <Field
          label="Tech stack"
          htmlFor="pf-techStack"
          hint="Comma separated, e.g. JavaScript, Node.js, MongoDB"
          className="sm:col-span-2"
        >
          <input
            id="pf-techStack"
            name="techStack"
            type="text"
            value={form.techStack}
            onChange={handleChange}
            placeholder="JavaScript, Tailwind CSS, Express, MongoDB"
            className="contact-input"
          />
        </Field>

        <Field
          label="Cover image URL"
          htmlFor="pf-imageUrl"
          hint="Only this cover image appears on the frame. Cloudinary URLs are optimized automatically."
          className="sm:col-span-2"
        >
          <input
            id="pf-imageUrl"
            name="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={handleChange}
            placeholder="https://res.cloudinary.com/your-cloud/image/upload/..."
            className="contact-input"
          />
          {form.imageUrl.trim().startsWith('http') && (
            <span className="mt-2 block overflow-hidden rounded-lg border border-white/10 bg-ink">
              <img
                src={optimizeCloudinary(form.imageUrl, 700)}
                alt="Cover preview"
                className="aspect-[16/10] w-full object-cover"
              />
            </span>
          )}
        </Field>

        <Field
          label={`Gallery images (${galleryCount}/${galleryLimit})`}
          htmlFor="pf-images"
          hint={`One image URL per line. Up to ${MAX_PROJECT_IMAGES} images per project including the cover; the cover stays on the frame.`}
          className="sm:col-span-2"
        >
          <textarea
            id="pf-images"
            name="images"
            rows={3}
            value={form.images}
            onChange={handleChange}
            placeholder={'https://res.cloudinary.com/your-cloud/image/upload/shot-1.png\nhttps://res.cloudinary.com/your-cloud/image/upload/shot-2.png'}
            className="contact-input resize-y font-mono text-xs"
          />
        </Field>

        <div className="rounded-xl border border-gold/15 bg-ink/50 p-4 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                Cloudinary uploads
              </p>
              <p className="mt-1 text-xs text-mist/65">
                Upload up to {MAX_PROJECT_IMAGES} images per project (including the cover). The
                server sends them to Cloudinary securely and only the image URLs are saved
                ({totalImages}/{MAX_PROJECT_IMAGES} added).
              </p>
            </div>
            <label
              className={`inline-flex cursor-pointer items-center rounded-lg border border-gold/40 px-4 py-2 text-xs font-semibold text-gold-light transition-colors hover:border-gold hover:bg-gold/[0.06] ${
                uploading || totalImages >= MAX_PROJECT_IMAGES
                  ? 'pointer-events-none opacity-50'
                  : ''
              }`}
            >
              {uploading ? `Uploading… ${uploadProgress}%` : 'Upload images'}
              <input
                ref={fileRef}
                id="pf-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleUpload}
                disabled={uploading || totalImages >= MAX_PROJECT_IMAGES}
                className="sr-only"
              />
            </label>
          </div>
          {uploadError && <p className="mt-2 text-xs text-red-300">{uploadError}</p>}
        </div>

        <Field label="Live demo URL" htmlFor="pf-liveUrl">
          <input
            id="pf-liveUrl"
            name="liveUrl"
            type="url"
            value={form.liveUrl}
            onChange={handleChange}
            placeholder="https://myproject.com"
            className="contact-input"
          />
        </Field>

        <Field label="Repository URL" htmlFor="pf-repoUrl">
          <input
            id="pf-repoUrl"
            name="repoUrl"
            type="url"
            value={form.repoUrl}
            onChange={handleChange}
            placeholder="https://github.com/you/project"
            className="contact-input"
          />
        </Field>

        <Field label="Display order" htmlFor="pf-order" hint="Lower numbers appear first.">
          <input
            id="pf-order"
            name="order"
            type="number"
            value={form.order}
            onChange={handleChange}
            className="contact-input"
          />
        </Field>

        <div className="flex flex-col justify-end pb-1">
          <label
            htmlFor="pf-featured"
            className={`inline-flex items-start gap-2.5 text-sm ${
              starDisabled ? 'cursor-not-allowed text-mist/55' : 'cursor-pointer text-parchment/85'
            }`}
          >
            <input
              id="pf-featured"
              name="featured"
              type="checkbox"
              checked={form.featured}
              onChange={handleChange}
              disabled={starDisabled}
              className="mt-0.5 h-4 w-4 accent-[#c8a96a] disabled:opacity-40"
            />
            <span>
              Star this project
              <span className="mt-0.5 block text-xs text-mist/65">
                {starDisabled
                  ? `All ${starLimit} star slots are used — unstar another project first.`
                  : `Starred work is flashed in the intro. ${starredCount}/${starLimit} used.`}
              </span>
            </span>
          </label>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center justify-center rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Project'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center rounded-lg border border-white/10 px-5 py-2.5 text-sm font-semibold text-parchment transition-colors hover:border-gold/50 hover:text-gold-light"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default ProjectForm
