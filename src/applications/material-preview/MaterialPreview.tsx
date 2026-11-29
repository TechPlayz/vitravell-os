import { memo, useId } from 'react'
import { useMaterialPreview } from '../../state/useMaterialPreview'
import { glassTints, previewDefaults } from '../../system/materialPreview'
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
  const tint = useMaterialPreview((state) => state.tint)
  return (
    <WindowFrame {...props} appearance={appearance} tint={tint}>
      <MaterialPreview />
    </WindowFrame>
  )
})

const MaterialPreview = memo(function MaterialPreview() {
  const { appearance, tint, setAppearance, setTint, reset } = useMaterialPreview()
  const appearanceGroup = useId()
  const tintGroup = useId()
  const atDefaults = appearance === previewDefaults.appearance && tint === previewDefaults.tint

  return (
    <>
      <div className="material-preview">
        <fieldset className="material-preview__row">
          <legend>Window frame</legend>
          <div className="material-preview__options">
            {appearances.map(({ value, label }) => {
              const id = optionId(appearanceGroup, value)
              return (
                <div className="material-preview__option" key={value}>
                  <input id={id} name={appearanceGroup} type="radio" checked={appearance === value} onChange={() => setAppearance(value)} />
                  <label className="control-tactile" htmlFor={id}>{label}</label>
                </div>
              )
            })}
          </div>
        </fieldset>
        <fieldset className="material-preview__row">
          <legend>Glass tint</legend>
          <div className="material-preview__options">
            {glassTints.map(({ value, label }) => {
              const id = optionId(tintGroup, value)
              return (
                <div className="material-preview__option" key={value}>
                  <input id={id} name={tintGroup} type="radio" checked={tint === value} onChange={() => setTint(value)} />
                  <label className="control-tactile" htmlFor={id}>
                    <span className="material-preview__swatch" data-tint={value} aria-hidden="true" />
                    {label}
                  </label>
                </div>
              )
            })}
          </div>
        </fieldset>
      </div>
      <footer className="material-preview__footer">
        <button className="control-tactile" type="button" disabled={atDefaults} onClick={reset}>Reset</button>
      </footer>
    </>
  )
})
