import { useEffect, useState } from 'react'
import launcherIcon from '../assets/icons/vitravell.svg'
import { useDesktopShell } from '../state/useDesktopShell'
import { formatDesktopClock } from '../system/desktopClock'
import { materialPreviewShortcut } from '../system/desktopShortcuts'
import './taskbar.css'

function DesktopClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const { time, date } = formatDesktopClock(now)

  return (
    <time className="taskbar__clock" dateTime={now.toISOString()}>
      <span>{time} <span className="taskbar__zone">UTC</span></span>
      <span>{date}</span>
    </time>
  )
}

export function Taskbar() {
  const preview = useDesktopShell((state) => state.preview)
  const togglePreview = useDesktopShell((state) => state.togglePreview)
  const { label, icon } = materialPreviewShortcut
  const action = preview === 'visible' ? 'Hide' : preview === 'hidden' ? 'Restore' : 'Open'

  return (
    <footer className="taskbar material-glass material-taskbar" aria-label="Taskbar">
      <button
        type="button"
        className="taskbar__button taskbar__launcher"
        aria-label="Vitravell launcher (unavailable)"
        title="Vitravell launcher (unavailable)"
        disabled
      >
        <img src={launcherIcon} alt="" draggable={false} />
      </button>
      <div className="taskbar__apps" role="group" aria-label="Pinned applications">
        <button
          type="button"
          className="taskbar__button taskbar__app"
          aria-pressed={preview === 'visible'}
          data-running={preview !== 'closed'}
          title={`${action} ${label}`}
          onClick={togglePreview}
        >
          <img src={icon} alt="" draggable={false} />
          <span>{label}</span>
        </button>
      </div>
      <div className="taskbar__tray" role="group" aria-label="System tray">
        <DesktopClock />
      </div>
    </footer>
  )
}
