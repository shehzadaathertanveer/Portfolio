import { useState } from 'react'
import LunaPanel from './LunaPanel'
import MessageInbox from './MessageInbox'
import ProjectManager from './ProjectManager'
import SiteSettingsPanel from './SiteSettingsPanel'
import VisitStats from './VisitStats'

const TABS = [
  { id: 'projects', label: 'Projects' },
  { id: 'messages', label: 'Messages' },
  { id: 'luna', label: 'Luna' },
  { id: 'settings', label: 'Site & Security' },
]

const AdminDashboard = ({ username, onLogout }) => {
  const [tab, setTab] = useState('projects')

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            The Studio
          </p>
          <h1 className="mt-2 break-words font-serif text-3xl leading-tight text-parchment sm:text-4xl">
            Welcome back, <span className="italic text-gold-light">{username}</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist">
            Hang new pieces on the wall, update links, read every note sent from your
            portfolio, and keep an eye on the studio cat.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-fit shrink-0 rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-mist transition-colors hover:border-red-400/50 hover:text-red-300"
        >
          Log out
        </button>
      </div>

      <div className="mt-8">
        <VisitStats onUnauthorized={onLogout} />
      </div>

      <div className="mt-8 flex w-fit max-w-full flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-1.5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:px-5 ${
              tab === item.id
                ? 'bg-gold text-ink'
                : 'text-mist hover:text-gold-light'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'projects' && <ProjectManager onUnauthorized={onLogout} />}
        {tab === 'messages' && <MessageInbox onUnauthorized={onLogout} />}
        {tab === 'luna' && <LunaPanel onUnauthorized={onLogout} />}
        {tab === 'settings' && <SiteSettingsPanel onUnauthorized={onLogout} />}
      </div>
    </div>
  )
}

export default AdminDashboard
