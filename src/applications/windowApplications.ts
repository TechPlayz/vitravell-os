import type { ComponentType } from 'react'
import { materialPreviewShortcut } from '../system/desktopShortcuts'
import type { WindowLaunchOptions } from '../types/window'
import type { ManagedFrameProps } from '../windows/WindowFrame'
import { MaterialPreviewWindow } from './material-preview/MaterialPreview'

export interface WindowApplication {
  options: WindowLaunchOptions
  icon: string
  pinned?: boolean
  Frame: ComponentType<ManagedFrameProps>
}

export const windowApplications: Readonly<Record<string, WindowApplication | undefined>> = {
  [materialPreviewShortcut.id]: {
    options: {
      applicationId: materialPreviewShortcut.id,
      title: materialPreviewShortcut.label,
      size: { width: 512, height: 256 },
      minimumSize: { width: 280, height: 208 },
      singleInstance: true,
    },
    icon: materialPreviewShortcut.icon,
    pinned: true,
    Frame: MaterialPreviewWindow,
  },
}
