import { LockKeyhole } from 'lucide-react'
import { useEffect, useState } from 'react'
import fullBin from '../assets/icons/recycle-bin-full.svg'
import { applications, launchApplication } from '../applications/applicationRegistry'
import { useDesktopShell } from '../state/useDesktopShell'
import { filesystem } from '../system/filesystem/filesystem'
import { useFilesystemVersion } from '../system/filesystem/useFilesystemVersion'

export function DesktopShortcuts() {
  const { selectedShortcut, selectShortcut } = useDesktopShell()
  const [binFull, setBinFull] = useState(false)
  const version = useFilesystemVersion()
  useEffect(() => {
    let stale = false
    filesystem.read((tree) => tree.recycled().length > 0)
      .then((result) => { if (!stale) setBinFull(result) })
      .catch(() => { if (!stale) setBinFull(false) })
    return () => { stale = true }
  }, [version])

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
              <img src={id === 'recycle-bin' && binFull ? fullBin : icon} alt="" draggable={false} />
              {!available && <LockKeyhole className="desktop-shortcut__lock" size={13} aria-hidden="true" />}
            </span>
            <span>{label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
