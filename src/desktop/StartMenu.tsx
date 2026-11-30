import { ChevronLeft, ChevronRight, FolderOpen, HelpCircle, Image, LockKeyhole, Monitor, RotateCw, Search, Settings } from 'lucide-react'
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { applications, findApplications, getApplication } from '../applications/applicationRegistry'
import type { Application } from '../applications/applicationRegistry'
import guestIcon from '../assets/icons/guest.svg'
import { useDesktopShell } from '../state/useDesktopShell'

const destinations = [
  { applicationId: 'computer', Icon: Monitor },
  { applicationId: 'documents', Icon: FolderOpen },
  { applicationId: 'pictures', Icon: Image },
  { label: 'Settings', Icon: Settings },
  { applicationId: 'about', label: 'Help', Icon: HelpCircle },
]

export function nextStartIndex(index: number, count: number, direction: -1 | 1) {
  if (!count) return -1
  if (index < 0) return direction === 1 ? 0 : count - 1
  return (index + direction + count) % count
}

function AppRows({ entries, onLaunch }: { entries: readonly Application[]; onLaunch: (id: string) => void }) {
  return entries.map((app) => (
    <button
      type="button"
      className="start-app"
      key={app.id}
      data-start-nav=""
      data-app-id={app.id}
      disabled={!app.available}
      title={app.available ? app.description : `${app.description} · Unavailable`}
      onClick={() => onLaunch(app.id)}
    >
      <img src={app.icon} alt="" draggable={false} />
      <span>{app.name}</span>
      {!app.available && <LockKeyhole size={12} aria-label="Unavailable" />}
    </button>
  ))
}

export function StartMenu({ onLaunch, onSession }: {
  onLaunch: (id: string) => void
  onSession: (kind: 'lock' | 'restart') => void
}) {
  const [query, setQuery] = useState('')
  const [allApps, setAllApps] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const recents = useDesktopShell((state) => state.recentApps)
  const recentApps = recents.map(getApplication).filter((app): app is Application => app?.available === true)
  const pinned = applications.filter((app) => app.startPin)
  const searching = query.trim().length > 0
  const matches = findApplications(query)

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return
    const rows = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[data-start-nav]:not(:disabled)') ?? [])
    const index = rows.findIndex((row) => row === document.activeElement)

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const next = nextStartIndex(index, rows.length, event.key === 'ArrowUp' ? -1 : 1)
      if (next >= 0) {
        event.preventDefault()
        rows[next].focus()
      }
    } else if (event.key === 'Enter' && event.target instanceof HTMLInputElement && searching) {
      rows.find((row) => row.dataset.appId)?.click()
    }
  }

  return (
    <div className="start-menu" onKeyDown={navigate}>
      <div className="start-menu__columns">
        <div className="start-menu__catalog" ref={list}>
          <div className="start-menu__lists">
            {searching || allApps ? (
              <section aria-label={searching ? 'Search results' : 'All Applications'}>
                <h2>{searching ? 'Search results' : 'All Applications'}</h2>
                {matches.length ? <AppRows entries={matches} onLaunch={onLaunch} /> : <p role="status">No applications found.</p>}
              </section>
            ) : (
              <>
                <section aria-label="Pinned applications">
                  <h2>Pinned</h2>
                  <AppRows entries={pinned} onLaunch={onLaunch} />
                </section>
                <section aria-label="Recently launched">
                  <h2>Recently launched</h2>
                  {recentApps.length
                    ? <AppRows entries={recentApps} onLaunch={onLaunch} />
                    : <p>No recent applications.</p>}
                </section>
              </>
            )}
          </div>
          <button className="start-menu__navigation" type="button" data-start-nav="" onClick={() => {
            setQuery('')
            setAllApps(!(allApps || searching))
          }}>
            {allApps || searching ? <><ChevronLeft size={14} aria-hidden="true" /> Back</> : <>All Applications <ChevronRight size={14} aria-hidden="true" /></>}
          </button>
        </div>
        <aside className="start-menu__places" aria-label="Guest destinations">
          <div className="guest-profile">
            <img src={guestIcon} alt="" />
            <span>Guest</span>
          </div>
          {destinations.map(({ applicationId, label, Icon }) => {
            const app = applicationId ? getApplication(applicationId) : undefined
            const name = label ?? app?.name
            if (!name) return null
            return (
              <button type="button" key={name} disabled={!app?.available} title={app?.available ? app.name : `${name} (unavailable)`}
                onClick={app?.available ? () => onLaunch(app.id) : undefined}>
                <Icon size={15} aria-hidden="true" />
                <span>{name}</span>
              </button>
            )
          })}
        </aside>
      </div>
      <div className="start-menu__footer">
        <label className="start-menu__search">
          <Search size={15} aria-hidden="true" />
          <input type="search" aria-label="Search applications" placeholder="Search applications" value={query}
            onChange={(event) => setQuery(event.target.value)} data-overlay-focus="" />
        </label>
        <div className="start-menu__session" aria-label="Virtual session">
          <button type="button" className="overlay-tool" aria-label="Lock Vitravell" title="Lock Vitravell" onClick={() => onSession('lock')}>
            <LockKeyhole size={15} aria-hidden="true" />
          </button>
          <button type="button" className="overlay-tool" aria-label="Restart Vitravell" title="Restart Vitravell" onClick={() => onSession('restart')}>
            <RotateCw size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
