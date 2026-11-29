import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { GlassTint } from '../types/material'

interface AppearancePreferences {
  tint: GlassTint
  transparency: number
  animations: boolean
}

interface AppearanceState extends AppearancePreferences {
  setTint: (tint: GlassTint) => void
  setTransparency: (value: number) => void
  setAnimations: (enabled: boolean) => void
  reset: () => void
}

export const appearanceDefaults: AppearancePreferences = { tint: 'slate', transparency: 50, animations: true }

function normalizedTransparency(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : appearanceDefaults.transparency
}

export const useAppearance = create<AppearanceState>()(persist((set) => ({
  ...appearanceDefaults,
  setTint: (tint) => set({ tint }),
  setTransparency: (value) => set({ transparency: normalizedTransparency(value) }),
  setAnimations: (animations) => set({ animations }),
  reset: () => set(appearanceDefaults),
}), {
  name: 'vitravell-appearance-v1',
  storage: createJSONStorage(() => ({
    getItem: (key) => {
      try { return window.localStorage.getItem(key) } catch { return null }
    },
    setItem: (key, value) => {
      try { window.localStorage.setItem(key, value) } catch { /* Keep the in-memory preference. */ }
    },
    removeItem: (key) => {
      try { window.localStorage.removeItem(key) } catch { /* Storage can be blocked. */ }
    },
  })),
  partialize: ({ tint, transparency, animations }) => ({ tint, transparency, animations }),
  merge: (saved, current) => {
    if (!saved || typeof saved !== 'object') return current
    const { tint, transparency, animations } = saved as Partial<AppearancePreferences>
    return {
      ...current,
      tint: tint === 'slate' || tint === 'pine' || tint === 'amber' ? tint : current.tint,
      transparency: typeof transparency === 'number' ? normalizedTransparency(transparency) : current.transparency,
      animations: typeof animations === 'boolean' ? animations : current.animations,
    }
  },
}))
