import { create } from 'zustand'
import type { DesktopShortcutId } from '../system/desktopShortcuts'

interface DesktopShellState {
  selectedShortcut: DesktopShortcutId | null
  preview: 'closed' | 'visible' | 'hidden'
  selectShortcut: (id: DesktopShortcutId | null) => void
  openPreview: () => void
  togglePreview: () => void
  refreshDesktop: () => void
}

export const useDesktopShell = create<DesktopShellState>()((set) => ({
  selectedShortcut: null,
  preview: 'closed',
  selectShortcut: (id) => set({ selectedShortcut: id }),
  openPreview: () => set({ selectedShortcut: 'material-preview', preview: 'visible' }),
  togglePreview: () => set(({ preview }) => ({
    preview: preview === 'visible' ? 'hidden' : 'visible',
  })),
  refreshDesktop: () => set({ selectedShortcut: null }),
}))
