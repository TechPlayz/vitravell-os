import { memo, useId } from 'react'
import { GlassTintOptions } from '../../design/GlassTintOptions'
import { appearanceDefaults, useAppearance } from '../../state/useAppearance'
import { useMaterialPreview } from '../../state/useMaterialPreview'
import { previewDefaults } from '../../system/materialPreview'
import type { FrameAppearance } from '../../types/material'
import { optionId } from '../../utilities/id'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import './material-preview.css'

const appearances: ReadonlyArray<{ value: FrameAppearance; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export const MaterialPreviewWindow = memo(function MaterialPreviewWindow(props: ManagedFrameProps) {
  const appearance = useMaterialPreview((state) => state.appearance)
  return (
    <WindowFrame {...props} appearance={appearance}>
      <MaterialPreview />
    </WindowFrame>
  )
})

export function MaterialPreviewThumbnail() {
  return (
    <div className="preview-thumbnail__window" aria-hidden="true">
      <div className="preview-thumbnail__title" />
      <div className="preview-thumbnail__surface">
        <span>Window frame</span>
        <span className="preview-thumbnail__samples"><i /><i /></span>
        <span>Glass tint</span>
        <span className="preview-thumbnail__samples"><i /><i /><i /></span>
      </div>
    </div>
  )
}

const MaterialPreview = memo(function MaterialPreview() {
  const { appearance, setAppearance, reset } = useMaterialPreview()
  const tint = useAppearance((state) => state.tint)
  const appearanceGroup = useId()
  const atDefaults = appearance === previewDefaults.appearance && tint === appearanceDefaults.tint

  return (
    <>
      <div className="material-preview">
        <fieldset className="material-preview__row">
          <legend>Window frame</legend>
          <div className="material-options">
            {appearances.map(({ value, label }) => {
              const id = optionId(appearanceGroup, value)
              return (
                <div className="material-option" key={value}>
                  <input id={id} name={appearanceGroup} type="radio" checked={appearance === value} onChange={() => setAppearance(value)} />
                  <label className="control-tactile" htmlFor={id}>{label}</label>
                </div>
              )
            })}
          </div>
        </fieldset>
        <fieldset className="material-preview__row">
          <legend>Glass tint</legend>
          <GlassTintOptions />
        </fieldset>
      </div>
      <footer className="material-preview__footer">
        <button className="control-tactile" type="button" disabled={atDefaults} onClick={() => {
          reset()
          useAppearance.getState().setTint(appearanceDefaults.tint)
        }}>Reset</button>
      </footer>
    </>
  )
})
