import type { GlassTint, MaterialPreviewSettings } from '../types/material'

export const previewDefaults: MaterialPreviewSettings = {
  tint: 'slate',
  appearance: 'active',
}

export const glassTints: ReadonlyArray<{ value: GlassTint; label: string }> = [
  { value: 'slate', label: 'Slate' },
  { value: 'pine', label: 'Pine' },
  { value: 'amber', label: 'Amber' },
]
