import { LockKeyhole } from 'lucide-react'
import { applications, launchApplication } from '../applications/applicationRegistry'
import { useDesktopShell } from '../state/useDesktopShell'

export function DesktopShortcuts() {
  const { selectedShortcut, selectShortcut } = useDesktopShell()

  function openShortcut(id: string) {
    if (launchApplication(id)) selectShortcut(id)
  }

  return (
    <ul className="desktop-shortcuts" aria-label="Desktop shortcuts">
      {applications.filter((app) => app.desktop).map(({ id, name: label, icon, available }) => (
        <li key={id}>
          <button
            type="button"
            className="desktop-shortcut"
            aria-label={available ? label : `${label} (unavailable)`}
            aria-pressed={selectedShortcut === id}
            data-available={available}
            title={available ? label : `${label} (unavailable)`}
            onClick={() => selectShortcut(id)}
            onDoubleClick={available ? () => openShortcut(id) : undefined}
            onKeyDown={(event) => {
              if (available && event.key === 'Enter') {
                event.preventDefault()
                openShortcut(id)
              }
            }}
          >
            <span className="desktop-shortcut__art">
              <img src={icon} alt="" draggable={false} />
              {!available && <LockKeyhole className="desktop-shortcut__lock" size={13} aria-hidden="true" />}
            </span>
            <span>{label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
