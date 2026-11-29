import type { ManagedWindow, Point, ResizeEdge, Size, SnapMode, WindowBounds } from '../types/window'

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

export function fitWindow(bounds: WindowBounds, minimum: Size, workspace: Size): WindowBounds {
  const width = clamp(bounds.width, Math.min(minimum.width, workspace.width), workspace.width)
  const height = clamp(bounds.height, Math.min(minimum.height, workspace.height), workspace.height)
  return {
    x: clamp(bounds.x, 0, workspace.width - width),
    y: clamp(bounds.y, 0, workspace.height - height),
    width,
    height,
  }
}

export function snapBounds(mode: SnapMode, workspace: Size): WindowBounds {
  const midpoint = Math.floor(workspace.width / 2)
  switch (mode) {
    case 'left':
      return { x: 0, y: 0, width: midpoint, height: workspace.height }
    case 'right':
      return { x: midpoint, y: 0, width: workspace.width - midpoint, height: workspace.height }
    case 'maximized':
      return { x: 0, y: 0, ...workspace }
  }
}

export function windowBounds(window: ManagedWindow, workspace: Size): WindowBounds {
  return window.mode === 'normal'
    ? fitWindow(window.normalBounds, window.minimumSize, workspace)
    : snapBounds(window.mode, workspace)
}

export function resizeBounds(
  start: WindowBounds,
  edge: ResizeEdge,
  delta: Point,
  minimum: Size,
  workspace: Size,
): WindowBounds {
  const base = fitWindow(start, minimum, workspace)
  const minWidth = Math.min(minimum.width, workspace.width)
  const minHeight = Math.min(minimum.height, workspace.height)
  let left = base.x
  let top = base.y
  let right = base.x + base.width
  let bottom = base.y + base.height

  if (edge.includes('w')) left = clamp(left + delta.x, 0, right - minWidth)
  if (edge.includes('n')) top = clamp(top + delta.y, 0, bottom - minHeight)
  if (edge.includes('e')) right = clamp(right + delta.x, left + minWidth, workspace.width)
  if (edge.includes('s')) bottom = clamp(bottom + delta.y, top + minHeight, workspace.height)
  return { x: left, y: top, width: right - left, height: bottom - top }
}

export function getSnapTarget(pointer: Point, workspace: Size): SnapMode | null {
  const edge = 14
  if (pointer.y < -edge || pointer.y > workspace.height || pointer.x < -edge || pointer.x > workspace.width + edge) {
    return null
  }
  if (pointer.y <= edge) return 'maximized'
  const side = Math.min(edge, workspace.width / 4)
  if (pointer.x <= side) return 'left'
  if (pointer.x >= workspace.width - side) return 'right'
  return null
}
