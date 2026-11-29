import type { FrameAppearance, GlassTint } from '../types/material'

export const previewDefaults = { appearance: 'active' as FrameAppearance }

export const glassTints: ReadonlyArray<{ value: GlassTint; label: string }> = [
  { value: 'slate', label: 'Slate' },
  { value: 'pine', label: 'Pine' },
  { value: 'amber', label: 'Amber' },
]
