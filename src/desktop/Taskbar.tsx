import { Bell, PanelBottom, SlidersHorizontal } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { applications, isWindowApplication, launchApplication, launchOptions } from '../applications/applicationRegistry'
import type { WindowApplication } from '../applications/applicationRegistry'
import launcherIcon from '../assets/icons/vitravell.svg'
import { useNotifications } from '../state/useNotifications'
import { activeWindow, taskbarWindow, useWindowManager, windowManager } from '../state/useWindowManager'
import { formatDesktopClock } from '../system/desktopClock'
import type { DesktopOverlays } from './useDesktopOverlays'
import { useDesktopTime } from './useDesktopTime'
import './taskbar.css'

function DesktopClock({ overlays }: { overlays: DesktopOverlays }) {
  const now = useDesktopTime()
  const { time, date } = formatDesktopClock(now)

  return (
    <button type="button" className="taskbar__button taskbar__clock-trigger" aria-label={`UTC clock and calendar, ${time}, ${date}`}
      aria-haspopup="dialog" aria-expanded={overlays.active?.kind === 'calendar'}
      onClick={(event) => overlays.toggle('calendar', event.currentTarget)}>
      <time className="taskbar__clock" dateTime={now.toISOString()}>
        <span>{time} <span className="taskbar__zone">UTC</span></span>
        <span>{date}</span>
      </time>
    </button>
  )
}

export function Taskbar({ overlays, disabled }: { overlays: DesktopOverlays; disabled: boolean }) {
  const runningApps = useWindowManager(useShallow((state) => state.windows.map((window) => window.applicationId)))
  const showingDesktop = useWindowManager((state) => state.showDesktopIds !== null)
  const visibleWindows = useWindowManager((state) => state.windows.some((window) => !window.minimized))
  const unread = useNotifications((state) => state.notices.filter((notice) => !notice.read).length)
  const notificationsLabel = unread ? `Notifications (${unread} unread)` : 'Notifications'

  return (
    <footer className="taskbar material-glass material-taskbar" aria-label="Taskbar" inert={disabled}>
      <button type="button" className="taskbar__button taskbar__launcher" aria-label="Start" title="Start"
        aria-haspopup="dialog" aria-expanded={overlays.active?.kind === 'start'}
        onClick={(event) => overlays.toggle('start', event.currentTarget)}>
        <img src={launcherIcon} alt="" draggable={false} />
      </button>
      <div className="taskbar__apps" role="group" aria-label="Taskbar applications">
        {applications.map((app) => (
          isWindowApplication(app) && (app.taskbarPin || runningApps.includes(app.id))
            ? <TaskbarApplication key={app.id} application={app} overlays={overlays} />
            : null
        ))}
      </div>
      <div className="taskbar__tray" role="group" aria-label="System tray">
        <button type="button" className="taskbar__button taskbar__utility" aria-label="Virtual system controls" title="Virtual system controls"
          aria-haspopup="dialog" aria-expanded={overlays.active?.kind === 'quick-settings'}
          onClick={(event) => overlays.toggle('quick-settings', event.currentTarget)}>
          <SlidersHorizontal size={15} aria-hidden="true" />
        </button>
        <button type="button" className="taskbar__button taskbar__utility" aria-label={notificationsLabel} title={notificationsLabel}
          aria-haspopup="dialog" aria-expanded={overlays.active?.kind === 'notifications'}
          onClick={(event) => overlays.toggle('notifications', event.currentTarget)}>
          <Bell size={15} aria-hidden="true" />
          {unread > 0 && <span className="taskbar__unread" aria-hidden="true" />}
        </button>
        <DesktopClock overlays={overlays} />
      </div>
      <button type="button" className="taskbar__button taskbar__show-desktop"
        aria-label="Show Desktop" aria-pressed={showingDesktop} title={showingDesktop ? 'Restore windows' : 'Show Desktop'}
        disabled={!showingDesktop && !visibleWindows}
        onClick={() => {
          overlays.dismiss()
          windowManager.getState().toggleShowDesktop()
        }}>
        <PanelBottom size={13} aria-hidden="true" />
      </button>
    </footer>
  )
}

function TaskbarApplication({ application, overlays }: { application: WindowApplication; overlays: DesktopOverlays }) {
  const { id, name, icon } = application
  const active = useWindowManager((state) => activeWindow(state.windows)?.applicationId === id)
  const status = useWindowManager((state) => taskbarWindow(state.windows, id)?.minimized)
  const running = status !== undefined
  const action = active ? 'Minimize' : status === true ? 'Restore' : status === false ? 'Focus' : 'Open'

  return (
    <button type="button" className="taskbar__button taskbar__app" aria-pressed={active} data-running={running}
      aria-haspopup={running ? 'dialog' : undefined}
      title={`${action} ${name}`}
      onPointerEnter={(event) => {
        if (running && event.pointerType === 'mouse') overlays.showPreview(event.currentTarget, id)
      }}
      onPointerLeave={overlays.leavePreview}
      onKeyDown={(event) => {
        if (running && event.key === 'ArrowUp') {
          event.preventDefault()
          overlays.showPreview(event.currentTarget, id, true)
        }
      }}
      onClick={() => {
        overlays.dismiss()
        if (running) windowManager.getState().activateTaskbar(launchOptions(application))
        else launchApplication(id)
      }}>
      <img src={icon} alt="" draggable={false} />
      <span>{name}</span>
    </button>
  )
}
