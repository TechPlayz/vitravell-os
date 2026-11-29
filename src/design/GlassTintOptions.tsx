import { useId } from 'react'
import { glassTints } from '../system/materialPreview'
import { useAppearance } from '../state/useAppearance'
import { optionId } from '../utilities/id'

export function GlassTintOptions({ initialFocus = false }: { initialFocus?: boolean }) {
  const group = useId()
  const tint = useAppearance((state) => state.tint)
  const setTint = useAppearance((state) => state.setTint)

  return (
    <div className="material-options">
      {glassTints.map(({ value, label }) => {
        const id = optionId(group, value)
        return (
          <div className="material-option" key={value}>
            <input id={id} name={group} type="radio" checked={tint === value}
              data-overlay-focus={initialFocus && tint === value ? '' : undefined} onChange={() => setTint(value)} />
            <label className="control-tactile" htmlFor={id}>
              <span className="material-swatch" data-tint={value} aria-hidden="true" />
              {label}
            </label>
          </div>
        )
      })}
    </div>
  )
}
