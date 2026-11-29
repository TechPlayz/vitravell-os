import { create } from 'zustand'
import { previewDefaults } from '../system/materialPreview'
import type { FrameAppearance } from '../types/material'

interface MaterialPreviewState {
  appearance: FrameAppearance
  setAppearance: (appearance: FrameAppearance) => void
  reset: () => void
}

export const useMaterialPreview = create<MaterialPreviewState>()((set) => ({
  appearance: previewDefaults.appearance,
  setAppearance: (appearance) => set({ appearance }),
  reset: () => set({ appearance: previewDefaults.appearance }),
}))
