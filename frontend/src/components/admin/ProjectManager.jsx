import { useCallback, useEffect, useState } from 'react'
import { projectService } from '../../services/projectService'
import Button from '../common/Button'
import Loader from '../common/Loader'
import ProjectForm from './ProjectForm'

const ProjectManager = ({ onUnauthorized }) => {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)

  const handleError = useCallback(
    (err) => {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    },
    [onUnauthorized],
  )

  useEffect(() => {
    let cancelled = false

    const loadProjects = async () => {
      try {
        const response = await projectService.getAll()
        if (cancelled) return
        setProjects(response.data ?? [])
        setError(null)
      } catch (err) {
        if (!cancelled) handleError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProjects()
    return () => {
      cancelled = true
    }
  }, [reloadKey, handleError])

  const refresh = useCallback(() => {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }, [])

  const openCreate = () => {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (project) => {
    setEditing(project)
    setFormError(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
    setFormError(null)
  }

  const handleSubmit = async (payload) => {
    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        await projectService.update(editing.id, payload)
      } else {
        await projectService.create(payload)
      }
      setFormOpen(false)
      setEditing(null)
      refresh()
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      const details = err.errors?.length ? ` (${err.errors.join('; ')})` : ''
      setFormError(`${err.message}${details}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) return
    try {
      await projectService.remove(project.id)
      setProjects((prev) => prev.filter((item) => item.id !== project.id))
      if (editing?.id === project.id) closeForm()
    } catch (err) {
      handleError(err)
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl leading-tight text-parchment">
            Projects{' '}
            <span className="ml-1 align-middle rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-0.5 font-sans text-xs font-semibold text-gold-light">
              {projects.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-mist">
            Everything here appears on your public wall in real time.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          + Add Project
        </Button>
      </div>

      {formOpen && (
        <ProjectForm
          key={editing?.id ?? 'new'}
          initialValues={editing}
          saving={saving}
          error={formError}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      )}

      {loading && <Loader label="Loading projects..." />}

      {!loading && error && (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/[0.06] p-5">
          <p className="text-sm text-red-300">{error}</p>
          <Button variant="outline" className="mt-4" onClick={refresh}>
            Try Again
          </Button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gold/25 bg-ink-card/50 p-10 text-center">
          <p className="font-serif text-2xl text-parchment">The wall is empty.</p>
          <p className="mt-2 text-sm text-mist">
            Click <span className="font-semibold text-gold-light">+ Add Project</span> to hang the
            first frame.
          </p>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <ul className="space-y-3">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-ink-card/70 p-4 backdrop-blur-sm sm:flex-row sm:items-start sm:justify-between sm:p-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-serif text-xl leading-tight text-parchment">{project.title}</h3>
                  {project.featured && (
                    <span className="rounded-full border border-gold/30 bg-gold/[0.1] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-light">
                      Featured
                    </span>
                  )}
                  <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-mist">
                    order #{project.order ?? 0}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-mist">
                  {project.description}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mist/75">
                  {project.techStack?.length > 0 && <span>{project.techStack.join(' · ')}</span>}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-gold transition-colors hover:text-gold-light"
                    >
                      Live ↗
                    </a>
                  )}
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-gold transition-colors hover:text-gold-light"
                    >
                      Code ↗
                    </a>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(project)}
                  className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/50 hover:text-gold-light"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(project)}
                  className="rounded-lg border border-red-400/25 px-3.5 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/10"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default ProjectManager
