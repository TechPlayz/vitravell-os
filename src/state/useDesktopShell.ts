import { create } from 'zustand'
import type { DesktopShortcutId } from '../system/desktopShortcuts'

interface DesktopShellState {
  selectedShortcut: DesktopShortcutId | null
  selectShortcut: (id: DesktopShortcutId | null) => void
  refreshDesktop: () => void
}

export const useDesktopShell = create<DesktopShellState>()((set) => ({
  selectedShortcut: null,
  selectShortcut: (id) => set({ selectedShortcut: id }),
  refreshDesktop: () => set({ selectedShortcut: null }),
}))
