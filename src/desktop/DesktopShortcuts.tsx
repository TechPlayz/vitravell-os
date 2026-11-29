import { LockKeyhole } from 'lucide-react'
import { windowApplications } from '../applications/windowApplications'
import { useDesktopShell } from '../state/useDesktopShell'
import { windowManager } from '../state/useWindowManager'
import { desktopShortcuts } from '../system/desktopShortcuts'
import type { DesktopShortcutId } from '../system/desktopShortcuts'

export function DesktopShortcuts() {
  const { selectedShortcut, selectShortcut } = useDesktopShell()

  function openShortcut(id: DesktopShortcutId) {
    const application = windowApplications[id]
    if (!application) return
    selectShortcut(id)
    windowManager.getState().launch(application.options)
  }

  return (
    <ul className="desktop-shortcuts" aria-label="Desktop shortcuts">
      {desktopShortcuts.map(({ id, label, icon, available }) => (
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
