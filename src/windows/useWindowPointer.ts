import { useLayoutEffect, useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'
import { windowManager } from '../state/useWindowManager'
import type { Point, ResizeEdge } from '../types/window'
import { resolveWindowGesture, startWindowGesture } from './windowGesture'
import type { WindowGesture } from './windowGesture'

interface CapturedGesture {
  pointerId: number
  handle: HTMLElement
  origin: Point
  gesture: WindowGesture
  pointer: Point
  frame: number | null
  started: boolean
}

export function useWindowPointer(id: string) {
  const capture = useRef<CapturedGesture | null>(null)
  const lastDrag = useRef(-Infinity)

  function toWorkspace(event: PointerEvent, origin: Point): Point {
    return { x: event.clientX - origin.x, y: event.clientY - origin.y }
  }

  function writeGesture(current: CapturedGesture) {
    const state = windowManager.getState()
    const { bounds, snap } = resolveWindowGesture(current.gesture, current.pointer, state.workspace)
    state.updateInteraction(id, bounds, snap)
  }

  function finish(applySnap: boolean) {
    const current = capture.current
    if (!current) return

    capture.current = null
    if (current.frame !== null) cancelAnimationFrame(current.frame)
    if (current.started) windowManager.getState().endInteraction(id, applySnap)
    if (current.handle.hasPointerCapture(current.pointerId)) current.handle.releasePointerCapture(current.pointerId)
  }

  useLayoutEffect(() => {
    return () => finish(false)
  }, [id])

  function start(event: PointerEvent<HTMLElement>, edge?: ResizeEdge) {
    if (event.button !== 0 || !event.isPrimary || capture.current) return
    if (!edge && event.target instanceof Element && event.target.closest('button')) return

    const state = windowManager.getState()
    const window = state.windows.find((candidate) => candidate.id === id)
    const layer = event.currentTarget.closest('.window-layer')
    if (state.interaction || !window || window.minimized || !layer || (edge && window.mode === 'maximized')) return

    const layerRect = layer.getBoundingClientRect()
    const origin = { x: layerRect.left, y: layerRect.top }
    const pointer = toWorkspace(event, origin)
    event.currentTarget.setPointerCapture(event.pointerId)
    capture.current = {
      pointerId: event.pointerId,
      handle: event.currentTarget,
      origin,
      gesture: startWindowGesture(window, state.workspace, pointer, edge),
      pointer,
      frame: null,
      started: false,
    }
  }

  function move(event: PointerEvent) {
    const current = capture.current
    if (!current || current.pointerId !== event.pointerId) return

    current.pointer = toWorkspace(event, current.origin)
    if (!current.started) {
      const { startPointer } = current.gesture
      const distance = Math.hypot(current.pointer.x - startPointer.x, current.pointer.y - startPointer.y)
      if (distance < 4) return
      current.started = windowManager.getState().beginInteraction(id)
      if (!current.started) return
    }

    if (current.frame === null) {
      current.frame = requestAnimationFrame(() => {
        current.frame = null
        writeGesture(current)
      })
    }
  }

  function release(event: PointerEvent) {
    const current = capture.current
    if (!current || current.pointerId !== event.pointerId) return
    if (current.started) {
      lastDrag.current = event.timeStamp
      current.pointer = toWorkspace(event, current.origin)
      writeGesture(current)
    }
    finish(true)
  }

  function cancel(event: PointerEvent) {
    if (capture.current?.pointerId === event.pointerId) finish(false)
  }

  function toggleMaximize(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest('button')) return
    if (event.timeStamp - lastDrag.current < 450) return
    windowManager.getState().toggleMaximize(id)
  }

  return { start, move, release, cancel, toggleMaximize }
}
