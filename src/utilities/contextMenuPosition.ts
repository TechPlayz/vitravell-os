interface Point {
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

export function contextMenuPosition(anchor: Point, menu: Size, viewport: Size): Point {
  const inset = 4

  function place(origin: number, size: number, limit: number) {
    const end = limit - size - inset
    const preferred = origin <= end ? origin : origin - size
    return Math.max(inset, Math.min(preferred, end))
  }

  return { x: place(anchor.x, menu.width, viewport.width), y: place(anchor.y, menu.height, viewport.height) }
}
