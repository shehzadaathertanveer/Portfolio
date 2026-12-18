import { useRef, useState } from 'react'
import { MAX_PROJECT_IMAGES, uploadImagesToCloudinary } from '../../utils/cloudinary'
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

const uploadButtonClass = (disabled) =>
  `inline-flex cursor-pointer items-center rounded-lg border border-gold/40 px-4 py-2 text-xs font-semibold text-gold-light transition-colors hover:border-gold hover:bg-gold/[0.06] ${
    disabled ? 'pointer-events-none opacity-50' : ''
  }`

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
  const [uploading, setUploading] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState(null)
  const [dragIndex, setDragIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const coverRef = useRef(null)
  const fileRef = useRef(null)
  const isEditing = Boolean(initialValues?.id)

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const hasCover = form.imageUrl.trim().length > 0
  const galleryUrls = splitUrls(form.images)
  const galleryCount = galleryUrls.length
  const totalImages = (hasCover ? 1 : 0) + galleryCount
  const galleryLimit = Math.max(0, MAX_PROJECT_IMAGES - (hasCover ? 1 : 0))
  const busy = uploading !== null

  const handleFiles = async (files, target) => {
    const list = Array.from(files ?? []).filter(Boolean)
    if (list.length === 0) return
    setUploadError(null)

    const nonImages = list.filter((file) => !String(file.type || '').startsWith('image/'))
    if (nonImages.length > 0) {
      setUploadError('Only image files can be uploaded.')
      if (target === 'cover' && coverRef.current) coverRef.current.value = ''
      if (target === 'gallery' && fileRef.current) fileRef.current.value = ''
      return
    }

    if (target === 'cover') {
      if (galleryCount >= MAX_PROJECT_IMAGES) {
        setUploadError(
          `This project already has the maximum of ${MAX_PROJECT_IMAGES} images. Remove a gallery image before adding a cover.`,
        )
        if (coverRef.current) coverRef.current.value = ''
        return
      }
    } else {
      const remaining = MAX_PROJECT_IMAGES - totalImages
      if (remaining <= 0) {
        setUploadError(
          `This project already has the maximum of ${MAX_PROJECT_IMAGES} images. Remove one before uploading another.`,
        )
        if (fileRef.current) fileRef.current.value = ''
        return
      }
    }

    const filesToUpload =
      target === 'cover' ? list.slice(0, 1) : list.slice(0, MAX_PROJECT_IMAGES - totalImages)
    const skipped = list.length - filesToUpload.length

    setUploading(target)
    setUploadProgress(0)
    try {
      const urls = await uploadImagesToCloudinary(filesToUpload, setUploadProgress)
      if (target === 'cover') {
        setForm((prev) => ({ ...prev, imageUrl: urls[0] ?? prev.imageUrl }))
      } else {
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
      }
      if (skipped > 0) {
        setUploadError(
          `Uploaded ${filesToUpload.length} image${filesToUpload.length === 1 ? '' : 's'}; ${skipped} skipped because a project can hold up to ${MAX_PROJECT_IMAGES} images.`,
        )
      }
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(null)
      setUploadProgress(0)
      if (coverRef.current) coverRef.current.value = ''
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removeCover = () => {
    setUploadError(null)
    setForm((prev) => ({ ...prev, imageUrl: '' }))
  }

  const removeGalleryImage = (removeIndex) => {
    setUploadError(null)
    setForm((prev) => {
      const list = splitUrls(prev.images)
      list.splice(removeIndex, 1)
      return { ...prev, images: list.join('\n') }
    })
  }

  const moveGalleryImage = (from, to) => {
    setUploadError(null)
    setForm((prev) => {
      const list = splitUrls(prev.images)
      if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= list.length ||
        to >= list.length
      ) {
        return prev
      }
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      return { ...prev, images: list.join('\n') }
    })
  }

  const endDrag = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const handleDragStart = (event, imageIndex) => {
    if (busy) {
      event.preventDefault()
      return
    }
    setDragIndex(imageIndex)
    setDragOverIndex(imageIndex)
    event.dataTransfer.effectAllowed = 'move'
    try {
      event.dataTransfer.setData('text/plain', String(imageIndex))
    } catch {
      /* some browsers restrict dataTransfer reads; state is enough */
    }
  }

  const handleDragOver = (event, imageIndex) => {
    if (dragIndex === null || busy) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDragOverIndex((current) => (current === imageIndex ? current : imageIndex))
  }

  const handleDrop = (event, imageIndex) => {
    if (dragIndex === null || busy) {
      endDrag()
      return
    }
    event.preventDefault()
    if (dragIndex !== imageIndex) moveGalleryImage(dragIndex, imageIndex)
    endDrag()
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

        <div className="sm:col-span-2">
          <p className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
            Cover image
          </p>
          <p className="mb-2 text-xs text-mist/65">
            Uploaded straight to Cloudinary — no links to paste. This cover is what hangs on the
            project wall.
          </p>
          {hasCover ? (
            <div className="flex flex-col gap-3 rounded-xl border border-gold/15 bg-ink/50 p-3 sm:flex-row sm:items-center">
              <img
                src={optimizeCloudinary(form.imageUrl, 480)}
                alt="Cover preview"
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-lg border border-white/10 bg-ink object-cover sm:w-40"
              />
              <div className="flex flex-wrap gap-2">
                <label className={uploadButtonClass(busy)}>
                  {uploading === 'cover' ? `Uploading… ${uploadProgress}%` : 'Replace cover'}
                  <input
                    ref={coverRef}
                    id="pf-upload-cover"
                    type="file"
                    accept="image/*"
                    onChange={(event) => handleFiles(event.target.files, 'cover')}
                    disabled={busy}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={removeCover}
                  disabled={busy}
                  className="inline-flex items-center rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-mist transition-colors hover:border-red-400/50 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Remove cover
                </button>
              </div>
            </div>
          ) : (
            <label
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-gold/30 bg-ink/40 px-4 py-7 text-center transition-colors hover:border-gold/60 hover:bg-gold/[0.04] ${
                busy ? 'pointer-events-none opacity-50' : 'cursor-pointer'
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-light">
                {uploading === 'cover' ? `Uploading… ${uploadProgress}%` : 'Upload cover image'}
              </span>
              <span className="text-xs text-mist/65">PNG, JPG or WebP — sent securely to Cloudinary</span>
              <input
                ref={coverRef}
                id="pf-upload-cover"
                type="file"
                accept="image/*"
                onChange={(event) => handleFiles(event.target.files, 'cover')}
                disabled={busy}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                Gallery images ({galleryCount}/{galleryLimit})
              </p>
              <p className="mt-1 text-xs text-mist/65">
                Upload up to {MAX_PROJECT_IMAGES} images per project including the cover. Extras
                appear in the fullscreen viewer; the server sends them to Cloudinary securely
                ({totalImages}/{MAX_PROJECT_IMAGES} added). Drag the thumbnails or use the arrows to
                set the order they appear in the viewer — the cover stays first.
              </p>
            </div>
            <label className={uploadButtonClass(busy || totalImages >= MAX_PROJECT_IMAGES)}>
              {uploading === 'gallery' ? `Uploading… ${uploadProgress}%` : 'Upload images'}
              <input
                ref={fileRef}
                id="pf-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => handleFiles(event.target.files, 'gallery')}
                disabled={busy || totalImages >= MAX_PROJECT_IMAGES}
                className="sr-only"
              />
            </label>
          </div>

          {galleryCount > 0 && (
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {galleryUrls.map((url, imageIndex) => {
                const isDragging = dragIndex === imageIndex
                const isDropTarget =
                  dragIndex !== null && dragOverIndex === imageIndex && !isDragging
                const viewerPosition = imageIndex + 1 + (hasCover ? 1 : 0)
                return (
                  <li
                    key={`${url}-${imageIndex}`}
                    draggable={!busy}
                    onDragStart={(event) => handleDragStart(event, imageIndex)}
                    onDragOver={(event) => handleDragOver(event, imageIndex)}
                    onDrop={(event) => handleDrop(event, imageIndex)}
                    onDragEnd={endDrag}
                    className={`group relative overflow-hidden rounded-lg border bg-ink transition-[border-color,box-shadow,opacity] ${
                      isDragging
                        ? 'border-gold/70 opacity-45'
                        : 'border-white/10'
                    } ${
                      isDropTarget ? 'ring-2 ring-gold/70' : ''
                    } ${busy ? '' : 'cursor-grab active:cursor-grabbing'}`}
                  >
                    <img
                      src={optimizeCloudinary(url, 480)}
                      alt={`Gallery image ${imageIndex + 1}`}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <span
                      className="pointer-events-none absolute left-1.5 top-1.5 inline-flex min-w-6 items-center justify-center rounded-md border border-white/15 bg-ink/85 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-gold-light"
                      aria-label={`Viewer position ${viewerPosition}`}
                      data-order={viewerPosition}
                    >
                      {String(viewerPosition).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(imageIndex)}
                      disabled={busy}
                      aria-label={`Remove gallery image ${imageIndex + 1}`}
                      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-ink/85 text-xs text-parchment transition-colors hover:border-red-400/60 hover:text-red-300 disabled:opacity-50"
                    >
                      ✕
                    </button>
                    <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => moveGalleryImage(imageIndex, imageIndex - 1)}
                        disabled={busy || imageIndex === 0}
                        aria-label={`Move gallery image ${imageIndex + 1} earlier`}
                        title="Move earlier in the viewer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-ink/90 text-base leading-none text-parchment shadow-[0_6px_14px_-8px_rgba(0,0,0,0.9)] transition-colors hover:border-gold hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:text-parchment sm:h-6 sm:w-6 sm:text-sm"
                      >
                        <span aria-hidden="true">‹</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGalleryImage(imageIndex, imageIndex + 1)}
                        disabled={busy || imageIndex === galleryCount - 1}
                        aria-label={`Move gallery image ${imageIndex + 1} later`}
                        title="Move later in the viewer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-ink/90 text-base leading-none text-parchment shadow-[0_6px_14px_-8px_rgba(0,0,0,0.9)] transition-colors hover:border-gold hover:text-gold-light disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:text-parchment sm:h-6 sm:w-6 sm:text-sm"
                      >
                        <span aria-hidden="true">›</span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {uploadError && (
            <p role="alert" className="mt-2 text-xs text-red-300">
              {uploadError}
            </p>
          )}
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
          disabled={saving || busy}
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
