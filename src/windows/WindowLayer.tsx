import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { getApplication, isWindowApplication } from '../applications/applicationRegistry'
import { activeWindow, useWindowManager, windowManager } from '../state/useWindowManager'
import { snapBounds } from './windowGeometry'

export function focusManagedFrame(frame: HTMLElement | null | undefined) {
  if (!frame || frame.contains(document.activeElement)) return
  const target = frame.querySelector<HTMLElement>('[data-window-autofocus]') ?? frame
  target.focus({ preventScroll: true })
}

export function WindowLayer({ workspaceRef }: { workspaceRef: RefObject<HTMLDivElement | null> }) {
  const layer = useRef<HTMLDivElement>(null)
  const previousActive = useRef<string | undefined>(undefined)
  const windows = useWindowManager((state) => state.windows)
  const workspace = useWindowManager((state) => state.workspace)
  const interaction = useWindowManager((state) => state.interaction)
  const activeId = activeWindow(windows)?.id

  useLayoutEffect(() => {
    const element = layer.current!
    function measureWorkspace() {
      windowManager.getState().setWorkspace({ width: element.clientWidth, height: element.clientHeight })
    }
    const observer = new ResizeObserver(measureWorkspace)
    measureWorkspace()
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (activeId) {
      const activeFrame = layer.current?.querySelector<HTMLElement>(`[data-window-id="${activeId}"]`)
      focusManagedFrame(activeFrame)
    } else if (previousActive.current && (
      document.activeElement === document.body || layer.current?.contains(document.activeElement)
    )) {
      workspaceRef.current?.focus({ preventScroll: true })
    }
    previousActive.current = activeId
  }, [activeId, workspaceRef])

  const snap = interaction?.snap ? snapBounds(interaction.snap, workspace) : null
  const stacking = windows.map((window, stack) => ({ window, stack }))
  // Focus changes update CSS stacking without moving captured pointer targets in the DOM.
  stacking.sort((a, b) => a.window.id < b.window.id ? -1 : 1)

  return (
    <div className="window-layer" ref={layer}>
      <div className="window-layer__windows">
        {stacking.map(({ window, stack }) => {
          const application = getApplication(window.applicationId)
          if (!application || !isWindowApplication(application)) return null
          return <application.Frame key={window.id} window={window} stack={stack} active={window.id === activeId} />
        })}
      </div>
      {interaction && <div className="window-layer__shield" aria-hidden="true" />}
      {snap && <div className="window-layer__snap" aria-hidden="true" style={{ left: snap.x, top: snap.y, width: snap.width, height: snap.height }} />}
    </div>
  )
}
