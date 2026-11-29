import { useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import type { DesktopOverlay, DesktopOverlays } from './useDesktopOverlays'
import { isModal } from './useDesktopOverlays'
import { contextMenuPosition } from '../utilities/contextMenuPosition'
import './overlays.css'

const focusable = 'button:not(:disabled), input:not(:disabled), [tabindex="0"]'

export function anchoredOverlayPosition(anchor: { left: number; right: number }, panelWidth: number,
  viewportWidth: number, align: 'start' | 'end') {
  const preferred = align === 'start' ? anchor.left : anchor.right - panelWidth
  return Math.max(4, Math.min(preferred, viewportWidth - panelWidth - 4))
}

export function DesktopOverlaySurface({ overlay, coordinator, children, closing }: {
  overlay: DesktopOverlay
  coordinator: DesktopOverlays
  children: ReactNode
  closing: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const modal = isModal(overlay)
  const context = overlay.kind === 'context'
  const { surface, dismiss } = coordinator

  useLayoutEffect(() => {
    const panel = ref.current!

    function position() {
      const viewport = { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }
      const rect = panel.getBoundingClientRect()
      if (overlay.kind === 'context') {
        const point = contextMenuPosition(overlay.point, rect, viewport)
        panel.style.left = `${point.x}px`
        panel.style.top = `${point.y}px`
      } else {
        const anchor = overlay.anchor.getBoundingClientRect()
        const align = overlay.kind === 'start' || overlay.kind === 'preview' ? 'start' : 'end'
        const left = anchoredOverlayPosition(anchor, rect.width, viewport.width, align)
        const taskbarTop = overlay.anchor.closest('.taskbar')?.getBoundingClientRect().top ?? anchor.top
        panel.style.left = `${left}px`
        panel.style.bottom = `${viewport.height - taskbarTop + (overlay.kind === 'start' ? 0 : 4)}px`
      }
    }

    if (!closing) {
      surface.current = panel
      if (overlay.kind !== 'preview' || overlay.keyboard) {
        (panel.querySelector<HTMLElement>('[data-overlay-focus]') ?? panel).focus({ preventScroll: true })
      }
    }
    if (!modal) position()
    if (closing) return
    const observer = modal ? null : new ResizeObserver(position)
    observer?.observe(panel)
    if (!modal) window.addEventListener('resize', position)
    return () => {
      observer?.disconnect()
      if (!modal) window.removeEventListener('resize', position)
      if (surface.current === panel) surface.current = null
    }
  }, [overlay, closing, modal, surface])

  function containModalFocus(event: KeyboardEvent<HTMLElement>) {
    if (!modal || event.key !== 'Tab') return
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusable))
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  const label = {
    start: 'Start menu', 'quick-settings': 'Virtual system controls', calendar: 'UTC calendar',
    notifications: 'Notifications', preview: 'Window previews', context: 'Desktop context menu',
    lock: 'Vitravell locked', restart: 'Restart Vitravell',
  }[overlay.kind]

  return (
    <div className={modal ? 'overlay-modal' : 'overlay-layer'} data-closing={closing} inert={closing}>
      <section
        ref={ref}
        id={`overlay-${overlay.kind}`}
        className={`overlay-panel overlay-panel--${overlay.kind} material-glass material-menu${context ? ' desktop-menu' : ''}`}
        role={context ? 'menu' : 'dialog'}
        aria-label={label}
        aria-modal={modal || undefined}
        tabIndex={-1}
        onKeyDown={containModalFocus}
        onBlur={(event) => {
          if (closing || modal || !event.relatedTarget || event.currentTarget.contains(event.relatedTarget)) return
          if (context || overlay.kind === 'preview') dismiss()
        }}
        onPointerEnter={overlay.kind === 'preview' ? coordinator.keepPreview : undefined}
        onPointerLeave={overlay.kind === 'preview' ? coordinator.leavePreview : undefined}
      >
        {children}
      </section>
    </div>
  )
}
