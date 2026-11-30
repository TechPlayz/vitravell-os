import { X } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { getApplication, isWindowApplication } from '../applications/applicationRegistry'
import { useWindowManager, windowManager } from '../state/useWindowManager'

export function TaskbarPreviews({ applicationId, onFocus, onEmpty }: {
  applicationId: string
  onFocus: (windowId: string) => void
  onEmpty: (restoreFocus: boolean) => void
}) {
  const windows = useWindowManager(useShallow((state) => state.windows.filter((window) => window.applicationId === applicationId)))
  const app = getApplication(applicationId)
  if (!app || !isWindowApplication(app)) return null
  const { Preview } = app

  return (
    <div className="window-previews">
      {windows.map((window, index) => (
        <article className="window-preview" key={window.id}>
          <div className="window-preview__heading">
            <img src={app.icon} alt="" />
            <span>{window.title}</span>
            <button type="button" className="overlay-tool" aria-label={`Close ${window.title}`} onClick={() => {
              const closed = windowManager.getState().close(window.id)
              if (!closed || windows.length === 1) onEmpty(closed)
            }}><X size={13} aria-hidden="true" /></button>
          </div>
          <button type="button" className="window-preview__body" aria-label={`Focus ${window.title}`}
            data-overlay-focus={index === 0 ? '' : undefined} onClick={() => onFocus(window.id)}>
            {Preview ? <Preview /> : <span>{app.description}</span>}
          </button>
        </article>
      ))}
    </div>
  )
}
