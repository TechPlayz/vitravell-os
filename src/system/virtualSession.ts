import { useDesktopShell } from '../state/useDesktopShell'
import { useMaterialPreview } from '../state/useMaterialPreview'
import { useNotifications } from '../state/useNotifications'
import { windowManager } from '../state/useWindowManager'

export function restartVirtualSession() {
  windowManager.getState().resetSession()
  useDesktopShell.getState().resetSession()
  useMaterialPreview.getState().reset()
  useNotifications.getState().reset()
}
