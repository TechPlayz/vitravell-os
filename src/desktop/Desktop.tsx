import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { launchApplication } from '../applications/applicationRegistry'
import { useAppearance } from '../state/useAppearance'
import { useDesktopShell } from '../state/useDesktopShell'
import { windowManager } from '../state/useWindowManager'
import { restartVirtualSession } from '../system/virtualSession'
import { focusManagedFrame, WindowLayer } from '../windows/WindowLayer'
import { DesktopContextMenu } from './DesktopContextMenu'
import { DesktopOverlaySurface } from './DesktopOverlaySurface'
import { DesktopShortcuts } from './DesktopShortcuts'
import { LockScreen, RestartConfirmation } from './SessionOverlays'
import { StartMenu } from './StartMenu'
import { Taskbar } from './Taskbar'
import { TaskbarPreviews } from './TaskbarPreviews'
import { CalendarFlyout, NotificationFlyout, QuickSettings } from './TrayFlyouts'
import { isModal, useDesktopOverlays } from './useDesktopOverlays'
import type { DesktopOverlay } from './useDesktopOverlays'
import './desktop.css'

export function Desktop() {
  const selectShortcut = useDesktopShell((state) => state.selectShortcut)
  const refreshDesktop = useDesktopShell((state) => state.refreshDesktop)
  const workspace = useRef<HTMLDivElement>(null)
  const { tint, transparency, animations } = useAppearance()
  const overlays = useDesktopOverlays()
  const { active, departing, dismiss, open } = overlays
  const modal = isModal(active)
  const displayedOverlay = active ?? departing
  const materialStyle = { '--glass-transparency-offset': (transparency - 50) * 0.004 } as CSSProperties

  function focusWindow(id: string) {
    dismiss()
    windowManager.getState().restoreAndFocus(id)
    focusManagedFrame(workspace.current?.querySelector<HTMLElement>(`[data-window-id="${id}"]`))
  }

  function overlayContents(overlay: DesktopOverlay) {
    switch (overlay.kind) {
      case 'context':
        return <DesktopContextMenu onRefresh={() => {
          refreshDesktop()
          dismiss(true)
        }} />
      case 'start':
        return <StartMenu onLaunch={(applicationId) => {
          const id = launchApplication(applicationId)
          if (id) focusWindow(id)
        }} onSession={overlays.showModal} />
      case 'quick-settings':
        return <QuickSettings />
      case 'calendar':
        return <CalendarFlyout />
      case 'notifications':
        return <NotificationFlyout />
      case 'preview':
        return <TaskbarPreviews applicationId={overlay.applicationId} onFocus={focusWindow} onEmpty={dismiss} />
      case 'lock':
        return <LockScreen onUnlock={() => dismiss(true)} />
      case 'restart':
        return <RestartConfirmation onCancel={() => dismiss(true)} onRestart={() => {
          restartVirtualSession()
          overlays.resetSession()
        }} />
    }
  }

  return (
    <main className="desktop" aria-label="Vitravell desktop" data-tint={tint} data-animations={animations} style={materialStyle}>
      <div
        className="desktop-workspace"
        ref={workspace}
        tabIndex={0}
        aria-label="Desktop workspace"
        role="region"
        inert={modal}
        onClick={(event) => {
          if (event.target === event.currentTarget) selectShortcut(null)
        }}
        onContextMenu={(event) => {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          open({ kind: 'context', anchor: event.currentTarget, point: { x: event.clientX, y: event.clientY } })
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            const workspaceBounds = event.currentTarget.getBoundingClientRect()
            open({
              kind: 'context', anchor: event.currentTarget,
              point: { x: workspaceBounds.left + 12, y: workspaceBounds.top + 12 },
            })
          }
        }}
      >
        <DesktopShortcuts />
        <WindowLayer workspaceRef={workspace} />
      </div>
      <Taskbar overlays={overlays} disabled={modal} />
      {displayedOverlay && (
        <DesktopOverlaySurface key={displayedOverlay.kind} overlay={displayedOverlay} coordinator={overlays} closing={!active}>
          {overlayContents(displayedOverlay)}
        </DesktopOverlaySurface>
      )}
    </main>
  )
}
