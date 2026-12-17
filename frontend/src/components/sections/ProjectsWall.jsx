import { useCallback, useState } from 'react'
import { useProjects } from '../../hooks/useProjects'
import Button from '../common/Button'
import Loader from '../common/Loader'
import BrickWall from '../projects/BrickWall'
import ProjectFrame from '../projects/ProjectFrame'
import ProjectLightbox from '../projects/ProjectLightbox'

const ProjectsWall = () => {
  const { projects, loading, error, refetch } = useProjects()
  const [selected, setSelected] = useState(null)

  const handleOpen = useCallback((project, index, button) => {
    const shell = button.querySelector('.frame-shell') ?? button
    const rect = shell.getBoundingClientRect()
    setSelected({
      key: `${project.id ?? project.title}-${index}`,
      project,
      index,
      origin: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    })
  }, [])

  const handleClose = useCallback(() => setSelected(null), [])

  return (
    <section id="projects" className="castle-section relative isolate overflow-hidden py-20 sm:py-24 lg:py-28">
      <div className="absolute inset-0 -z-20" aria-hidden="true">
        <BrickWall />
      </div>
      <div className="wall-light pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="reveal-up mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
            The Gallery
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
          </p>
          <h2 className="mt-4 text-balance font-serif text-4xl leading-[1.02] text-parchment sm:text-5xl lg:text-[3.6rem]">
            Work hung in the <span className="italic text-gold-light">great hall</span>.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist sm:text-[15px]">
            Selected projects, framed like portraits. Open a frame to view the full piece —
            its cover first, then the rest of the gallery — or step through to the live build
            and source.
          </p>
        </div>

        {loading && (
          <div className="mt-14">
            <Loader label="Hanging the frames…" />
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto mt-14 max-w-xl rounded-2xl border border-red-400/25 bg-ink/85 p-6 text-center">
            <p className="font-medium text-red-300">Could not load the projects wall</p>
            <p className="mt-1 text-sm text-mist">{error}</p>
            <Button variant="outline" className="mt-4" onClick={refetch}>
              Try Again
            </Button>
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className="mx-auto mt-14 max-w-xl rounded-2xl border border-dashed border-gold/25 bg-ink/75 p-10 text-center">
            <p className="font-serif text-2xl text-parchment">The wall is quiet for now.</p>
            <p className="mt-2 text-sm text-mist">
              New pieces are being framed — check back shortly.
            </p>
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="mt-14 grid grid-cols-1 gap-x-7 gap-y-12 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
            {projects.map((project, index) => (
              <ProjectFrame
                key={project.id ?? `${project.title}-${index}`}
                project={project}
                index={index}
                onOpen={handleOpen}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <ProjectLightbox
          key={selected.key}
          project={selected.project}
          index={selected.index}
          origin={selected.origin}
          onClose={handleClose}
        />
      )}
    </section>
  )
}

export default ProjectsWall
