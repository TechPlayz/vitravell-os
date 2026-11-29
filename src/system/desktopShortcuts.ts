import computerIcon from '../assets/icons/computer.svg'
import documentsIcon from '../assets/icons/documents.svg'
import previewIcon from '../assets/icons/material-preview.svg'
import recycleIcon from '../assets/icons/recycle-bin.svg'

export const materialPreviewShortcut = {
  id: 'material-preview',
  label: 'Material Preview',
  icon: previewIcon,
  available: true,
} as const

export const desktopShortcuts = [
  { id: 'computer', label: 'Computer', icon: computerIcon, available: false },
  { id: 'documents', label: 'Documents', icon: documentsIcon, available: false },
  { id: 'recycle-bin', label: 'Recycle Bin', icon: recycleIcon, available: false },
  materialPreviewShortcut,
] as const

export type DesktopShortcutId = (typeof desktopShortcuts)[number]['id']
