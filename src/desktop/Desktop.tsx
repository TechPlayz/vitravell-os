import { useCallback, useRef, useState } from 'react'
import { useDesktopShell } from '../state/useDesktopShell'
import { WindowLayer } from '../windows/WindowLayer'
import { DesktopContextMenu } from './DesktopContextMenu'
import { DesktopShortcuts } from './DesktopShortcuts'
import { Taskbar } from './Taskbar'
import './desktop.css'

export function Desktop() {
  const selectShortcut = useDesktopShell((state) => state.selectShortcut)
  const refreshDesktop = useDesktopShell((state) => state.refreshDesktop)
  const workspace = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)

  const dismissMenu = useCallback((restoreFocus = false) => {
    setMenu(null)
    if (restoreFocus) workspace.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className="desktop" aria-label="Vitravell desktop">
      <div
        className="desktop-workspace"
        ref={workspace}
        tabIndex={0}
        aria-label="Desktop workspace"
        role="region"
        onClick={(event) => {
          if (event.target === event.currentTarget) selectShortcut(null)
        }}
        onContextMenu={(event) => {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          setMenu({ x: event.clientX, y: event.clientY })
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            const workspaceBounds = event.currentTarget.getBoundingClientRect()
            setMenu({ x: workspaceBounds.left + 12, y: workspaceBounds.top + 12 })
          }
        }}
      >
        <DesktopShortcuts />
        <WindowLayer workspaceRef={workspace} />
      </div>
      <Taskbar />
      {menu && (
        <DesktopContextMenu
          anchor={menu}
          onDismiss={dismissMenu}
          onRefresh={() => {
            refreshDesktop()
            dismissMenu(true)
          }}
        />
      )}
    </main>
  )
}
