import { useState } from 'react'

const toFormState = (project) => ({
  title: project?.title ?? '',
  description: project?.description ?? '',
  techStack: (project?.techStack ?? []).join(', '),
  imageUrl: project?.imageUrl ?? '',
  liveUrl: project?.liveUrl ?? '',
  repoUrl: project?.repoUrl ?? '',
  featured: project?.featured ?? false,
  order: project?.order ?? 0,
})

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

const ProjectForm = ({ initialValues, saving, error, onSubmit, onCancel }) => {
  const [form, setForm] = useState(() => toFormState(initialValues))
  const isEditing = Boolean(initialValues?.id)

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      techStack: form.techStack
        .split(',')
        .map((tech) => tech.trim())
        .filter(Boolean),
      imageUrl: form.imageUrl.trim(),
      liveUrl: form.liveUrl.trim(),
      repoUrl: form.repoUrl.trim(),
      featured: form.featured,
      order: Number(form.order) || 0,
    })
  }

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
          hint="Comma separated, e.g. React, Node.js, MongoDB"
          className="sm:col-span-2"
        >
          <input
            id="pf-techStack"
            name="techStack"
            type="text"
            value={form.techStack}
            onChange={handleChange}
            placeholder="React, Tailwind CSS, Express, MongoDB"
            className="contact-input"
          />
        </Field>

        <Field
          label="Cover image URL"
          htmlFor="pf-imageUrl"
          hint="Optional. Leave empty for a generated editorial cover."
          className="sm:col-span-2"
        >
          <input
            id="pf-imageUrl"
            name="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={handleChange}
            placeholder="https://..."
            className="contact-input"
          />
        </Field>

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

        <div className="flex items-end pb-2">
          <label
            htmlFor="pf-featured"
            className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-parchment/85"
          >
            <input
              id="pf-featured"
              name="featured"
              type="checkbox"
              checked={form.featured}
              onChange={handleChange}
              className="h-4 w-4 accent-[#c8a96a]"
            />
            Feature this project on the wall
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
          disabled={saving}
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
