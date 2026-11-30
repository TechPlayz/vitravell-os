import { Copy, Layers2, Minus, Square, X } from 'lucide-react'
import { useId } from 'react'
import type { KeyboardEventHandler, ReactNode } from 'react'
import { useWindowManager, windowManager } from '../state/useWindowManager'
import type { FrameAppearance, GlassTint } from '../types/material'
import type { ManagedWindow, ResizeEdge } from '../types/window'
import { useWindowPointer } from './useWindowPointer'
import { windowBounds } from './windowGeometry'
import './window.css'

export interface ManagedFrameProps {
  window: ManagedWindow
  active: boolean
  stack: number
}

interface WindowFrameProps extends ManagedFrameProps {
  appearance?: FrameAppearance
  tint?: GlassTint
  contentModal?: boolean
  onKeyDown?: KeyboardEventHandler<HTMLElement>
  children: ReactNode
}

const resizeEdges: ResizeEdge[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']

export function WindowFrame({ window, active, stack, appearance, tint, children, onKeyDown, contentModal }: WindowFrameProps) {
  const titleId = useId()
  const workspace = useWindowManager((state) => state.workspace)
  const interacting = useWindowManager((state) => state.interaction?.windowId === window.id)
  const pointer = useWindowPointer(window.id)
  const { x, y, width, height } = windowBounds(window, workspace)
  const { id, title, minimized } = window
  const maximized = window.mode === 'maximized'
  const manager = windowManager.getState()

  return (
    <section
      aria-labelledby={titleId}
      className="window material-glass material-window"
      data-window-id={id}
      data-active={active}
      data-appearance={active ? appearance ?? 'active' : 'inactive'}
      data-tint={tint}
      data-mode={window.mode}
      data-minimized={minimized}
      data-interacting={interacting}
      style={{ left: x, top: y, width, height, zIndex: stack }}
      inert={minimized}
      tabIndex={-1}
      onPointerDownCapture={() => manager.focus(id)}
      onFocus={() => manager.focus(id)}
      onKeyDown={onKeyDown}
      onPointerMove={pointer.move}
      onPointerUp={pointer.release}
      onPointerCancel={pointer.cancel}
      onLostPointerCapture={pointer.cancel}
    >
      <header
        className="window__titlebar"
        inert={contentModal}
        onPointerDown={(event) => pointer.start(event)}
        onDoubleClick={pointer.toggleMaximize}
      >
        <Layers2 className="window__icon" size={15} aria-hidden="true" />
        <h1 id={titleId}>{title}</h1>
        <div className="window__controls">
          <button type="button" className="control-frame" aria-label="Minimize" onClick={() => manager.minimize(id)}><Minus aria-hidden="true" /></button>
          <button type="button" className="control-frame" aria-label={maximized ? 'Restore' : 'Maximize'} onClick={() => manager.toggleMaximize(id)}>
            {maximized ? <Copy aria-hidden="true" /> : <Square aria-hidden="true" />}
          </button>
          <button type="button" className="control-frame window__close" aria-label="Close" onClick={() => manager.close(id)}><X aria-hidden="true" /></button>
        </div>
      </header>
      <div className="window__content material-content">{children}</div>
      {!maximized && !contentModal && resizeEdges.map((edge) => (
        <div
          key={edge}
          className="window__resize"
          data-edge={edge}
          aria-hidden="true"
          onPointerDown={(event) => pointer.start(event, edge)}
        />
      ))}
    </section>
  )
}
