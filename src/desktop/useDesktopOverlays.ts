import { useCallback, useEffect, useRef, useState } from 'react'
import type { Point } from '../types/window'

type PrimaryFlyout = 'start' | 'quick-settings' | 'calendar' | 'notifications'
type ModalKind = 'lock' | 'restart'

export type DesktopOverlay =
  | { kind: PrimaryFlyout | ModalKind; anchor: HTMLElement }
  | { kind: 'context'; anchor: HTMLElement; point: Point }
  | { kind: 'preview'; anchor: HTMLElement; applicationId: string; keyboard: boolean }

export function isModal(overlay: DesktopOverlay | null) {
  return overlay?.kind === 'lock' || overlay?.kind === 'restart'
}

export function useDesktopOverlays() {
  const [active, setActive] = useState<DesktopOverlay | null>(null)
  const [departing, setDeparting] = useState<DesktopOverlay | null>(null)
  const current = useRef<DesktopOverlay | null>(null)
  const surface = useRef<HTMLElement>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const exitTimer = useRef<number | undefined>(undefined)
  const focusFrame = useRef<number | null>(null)

  const dismiss = useCallback((restoreFocus = false) => {
    const overlay = current.current
    window.clearTimeout(hoverTimer.current)
    if (!overlay) return
    window.clearTimeout(exitTimer.current)
    current.current = null
    setActive(null)
    setDeparting(overlay)
    exitTimer.current = window.setTimeout(() => setDeparting(null), 150)
    if (restoreFocus) {
      const focusAnchor = () => {
        if (overlay.anchor.isConnected) overlay.anchor.focus({ preventScroll: true })
      }
      if (isModal(overlay)) {
        focusFrame.current = window.requestAnimationFrame(() => {
          focusFrame.current = null
          focusAnchor()
        })
      }
      else focusAnchor()
    }
  }, [])

  const open = useCallback((overlay: DesktopOverlay) => {
    window.clearTimeout(hoverTimer.current)
    window.clearTimeout(exitTimer.current)
    if (focusFrame.current !== null) {
      window.cancelAnimationFrame(focusFrame.current)
      focusFrame.current = null
    }
    setDeparting(null)
    current.current = overlay
    setActive(overlay)
  }, [])

  function resetSession() {
    const anchor = current.current?.anchor
    window.clearTimeout(hoverTimer.current)
    window.clearTimeout(exitTimer.current)
    if (focusFrame.current !== null) window.cancelAnimationFrame(focusFrame.current)
    current.current = null
    surface.current = null
    setActive(null)
    setDeparting(null)
    focusFrame.current = window.requestAnimationFrame(() => {
      focusFrame.current = null
      if (anchor?.isConnected) anchor.focus({ preventScroll: true })
    })
  }

  function toggle(kind: PrimaryFlyout, anchor: HTMLElement) {
    if (current.current?.kind === kind) dismiss(true)
    else open({ kind, anchor })
  }

  function showModal(kind: ModalKind) {
    const anchor = current.current?.anchor
    if (anchor) open({ kind, anchor })
  }

  function keepPreview() {
    window.clearTimeout(hoverTimer.current)
  }

  function showPreview(anchor: HTMLElement, applicationId: string, keyboard = false) {
    keepPreview()
    const overlay = current.current
    if (overlay && overlay.kind !== 'preview') return
    if (overlay?.kind === 'preview' && overlay.applicationId === applicationId && !keyboard) return
    const next: DesktopOverlay = { kind: 'preview', anchor, applicationId, keyboard }
    if (keyboard) open(next)
    else hoverTimer.current = window.setTimeout(() => open(next), 325)
  }

  function leavePreview() {
    keepPreview()
    if (current.current?.kind !== 'preview') return
    hoverTimer.current = window.setTimeout(() => {
      if (!surface.current?.contains(document.activeElement)) dismiss()
    }, 175)
  }

  useEffect(() => {
    if (!active) return

    function outsidePointer(event: PointerEvent) {
      const overlay = current.current
      if (!overlay || isModal(overlay) || !(event.target instanceof Node)) return
      if (surface.current?.contains(event.target)) return
      if (overlay.kind !== 'context' && overlay.anchor.contains(event.target)) return
      dismiss()
    }

    function escape(event: KeyboardEvent) {
      const overlay = current.current
      if (event.key !== 'Escape' || !overlay || overlay.kind === 'lock') return
      event.preventDefault()
      dismiss(overlay.kind !== 'preview' || !!surface.current?.contains(document.activeElement))
    }

    document.addEventListener('pointerdown', outsidePointer)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outsidePointer)
      document.removeEventListener('keydown', escape)
    }
  }, [active, dismiss])

  useEffect(() => () => {
    window.clearTimeout(hoverTimer.current)
    window.clearTimeout(exitTimer.current)
    if (focusFrame.current !== null) window.cancelAnimationFrame(focusFrame.current)
  }, [])

  return { active, departing, surface, open, toggle, dismiss, resetSession, showModal, showPreview, keepPreview, leavePreview }
}

export type DesktopOverlays = ReturnType<typeof useDesktopOverlays>
