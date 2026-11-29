import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { windowApplications } from '../applications/windowApplications'
import type { WindowApplication } from '../applications/windowApplications'
import launcherIcon from '../assets/icons/vitravell.svg'
import { activeWindow, taskbarWindow, useWindowManager, windowManager } from '../state/useWindowManager'
import { formatDesktopClock } from '../system/desktopClock'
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
  const runningApps = useWindowManager(useShallow((state) => state.windows.map((window) => window.applicationId)))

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
      <div className="taskbar__apps" role="group" aria-label="Taskbar applications">
        {Object.values(windowApplications).map((application) => (
          application && (application.pinned || runningApps.includes(application.options.applicationId))
            ? <TaskbarApplication key={application.options.applicationId} application={application} />
            : null
        ))}
      </div>
      <div className="taskbar__tray" role="group" aria-label="System tray">
        <DesktopClock />
      </div>
    </footer>
  )
}

function TaskbarApplication({ application }: { application: WindowApplication }) {
  const { options, icon } = application
  const active = useWindowManager((state) => activeWindow(state.windows)?.applicationId === options.applicationId)
  const status = useWindowManager((state) => taskbarWindow(state.windows, options.applicationId)?.minimized)
  const action = active ? 'Minimize' : status === true ? 'Restore' : status === false ? 'Focus' : 'Open'

  return (
    <button
      type="button"
      className="taskbar__button taskbar__app"
      aria-pressed={active}
      data-running={status !== undefined}
      title={`${action} ${options.title}`}
      onClick={() => windowManager.getState().activateTaskbar(options)}
    >
      <img src={icon} alt="" draggable={false} />
      <span>{options.title}</span>
    </button>
  )
}
