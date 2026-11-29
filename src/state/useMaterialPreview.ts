import { create } from 'zustand'
import { previewDefaults } from '../system/materialPreview'
import type { MaterialPreviewSettings } from '../types/material'

interface MaterialPreviewState extends MaterialPreviewSettings {
  setAppearance: (appearance: MaterialPreviewSettings['appearance']) => void
  setTint: (tint: MaterialPreviewSettings['tint']) => void
  reset: () => void
}

export const useMaterialPreview = create<MaterialPreviewState>()((set) => ({
  ...previewDefaults,
  setAppearance: (appearance) => set({ appearance }),
  setTint: (tint) => set({ tint }),
  reset: () => set(previewDefaults),
}))
