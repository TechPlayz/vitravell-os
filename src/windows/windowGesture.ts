import type { ManagedWindow, Point, ResizeEdge, Size, WindowBounds } from '../types/window'
import { fitWindow, getSnapTarget, resizeBounds, windowBounds } from './windowGeometry'

export interface WindowGesture {
  startPointer: Point
  window: ManagedWindow
  startBounds: WindowBounds
  edge?: ResizeEdge
}

export function startWindowGesture(window: ManagedWindow, workspace: Size, pointer: Point, edge?: ResizeEdge): WindowGesture {
  return { window, startPointer: pointer, startBounds: windowBounds(window, workspace), edge }
}

export function resolveWindowGesture(gesture: WindowGesture, pointer: Point, workspace: Size) {
  const { startPointer, startBounds, window, edge } = gesture
  const delta = { x: pointer.x - startPointer.x, y: pointer.y - startPointer.y }
  if (edge) {
    return { bounds: resizeBounds(startBounds, edge, delta, window.minimumSize, workspace), snap: null }
  }

  const normal = fitWindow(window.normalBounds, window.minimumSize, workspace)
  const grabX = startBounds.width > 0 ? (startPointer.x - startBounds.x) / startBounds.width : 0.5
  const bounds = window.mode === 'normal'
    ? { ...startBounds, x: startBounds.x + delta.x, y: startBounds.y + delta.y }
    : { ...normal, x: pointer.x - normal.width * grabX, y: pointer.y - (startPointer.y - startBounds.y) }
  return { bounds: fitWindow(bounds, window.minimumSize, workspace), snap: getSnapTarget(pointer, workspace) }
}
