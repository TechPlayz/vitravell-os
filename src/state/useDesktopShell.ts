import { create } from 'zustand'
interface DesktopShellState {
  selectedShortcut: string | null
  recentApps: string[]
  selectShortcut: (id: string | null) => void
  recordLaunch: (id: string) => void
  refreshDesktop: () => void
  resetSession: () => void
}

export const useDesktopShell = create<DesktopShellState>()((set) => ({
  selectedShortcut: null,
  recentApps: [],
  selectShortcut: (id) => set({ selectedShortcut: id }),
  recordLaunch: (id) => set(({ recentApps }) => ({
    recentApps: [id, ...recentApps.filter((app) => app !== id)].slice(0, 8),
  })),
  refreshDesktop: () => set({ selectedShortcut: null }),
  resetSession: () => set({ selectedShortcut: null, recentApps: [] }),
}))
