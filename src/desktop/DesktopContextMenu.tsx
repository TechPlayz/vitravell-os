import { useLayoutEffect, useRef } from 'react'
import { ChevronRight, RotateCw } from 'lucide-react'
import { contextMenuPosition } from '../utilities/contextMenuPosition'

interface DesktopContextMenuProps {
  anchor: { x: number; y: number }
  onDismiss: (restoreFocus?: boolean) => void
  onRefresh: () => void
}

export function DesktopContextMenu({ anchor, onDismiss, onRefresh }: DesktopContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const refreshRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const menu = ref.current!

    function positionMenu() {
      const position = contextMenuPosition(anchor, menu.getBoundingClientRect(), {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      })
      menu.style.left = `${position.x}px`
      menu.style.top = `${position.y}px`
    }

    function dismissOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !menu.contains(event.target)) onDismiss()
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onDismiss(true)
      }
    }

    positionMenu()
    refreshRef.current?.focus({ preventScroll: true })
    window.addEventListener('resize', positionMenu)
    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      window.removeEventListener('resize', positionMenu)
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [anchor, onDismiss])

  return (
    <div
      ref={ref}
      className="desktop-menu material-glass material-menu"
      role="menu"
      aria-label="Desktop context menu"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onDismiss()
      }}
      onKeyDown={(event) => {
        switch (event.key) {
          case 'ArrowUp':
          case 'ArrowDown':
          case 'Home':
          case 'End':
            event.preventDefault()
            refreshRef.current?.focus()
            break
        }
      }}
    >
      <button type="button" role="menuitem" disabled><span>View</span><ChevronRight aria-hidden="true" /></button>
      <button type="button" role="menuitem" disabled><span>Sort by</span><ChevronRight aria-hidden="true" /></button>
      <button type="button" role="menuitem" ref={refreshRef} onClick={onRefresh}><RotateCw aria-hidden="true" /><span>Refresh</span></button>
      <div className="desktop-menu__separator" role="separator" />
      <button type="button" role="menuitem" disabled><span>Personalize</span></button>
    </div>
  )
}
