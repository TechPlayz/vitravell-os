import { ChevronRight, RotateCw } from 'lucide-react'
import { useRef } from 'react'

export function DesktopContextMenu({ onRefresh }: { onRefresh: () => void }) {
  const refresh = useRef<HTMLButtonElement>(null)

  return (
    <div role="presentation" onKeyDown={(event) => {
      if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        refresh.current?.focus()
      }
    }}>
      <button type="button" role="menuitem" disabled><span>View</span><ChevronRight aria-hidden="true" /></button>
      <button type="button" role="menuitem" disabled><span>Sort by</span><ChevronRight aria-hidden="true" /></button>
      <button type="button" role="menuitem" ref={refresh} data-overlay-focus="" onClick={onRefresh}><RotateCw aria-hidden="true" /><span>Refresh</span></button>
      <div className="desktop-menu__separator" role="separator" />
      <button type="button" role="menuitem" disabled><span>Personalize</span></button>
    </div>
  )
}
