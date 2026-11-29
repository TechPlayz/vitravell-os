import { Layers2, Minus, Square, X } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode } from 'react'
import type { FrameAppearance, GlassTint } from '../types/material'
import './window.css'

interface WindowFrameProps {
  title: string
  appearance: FrameAppearance
  tint: GlassTint
  children: ReactNode
}

export function WindowFrame({ title, appearance, tint, children }: WindowFrameProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="window material-glass material-window"
      data-appearance={appearance}
      data-tint={tint}
    >
      <header className="window__titlebar">
        <Layers2 className="window__icon" size={15} aria-hidden="true" />
        <h1 id={titleId}>{title}</h1>
        <div className="window__controls">
          <button type="button" className="control-frame" aria-label="Minimize" disabled><Minus aria-hidden="true" /></button>
          <button type="button" className="control-frame" aria-label="Maximize" disabled><Square aria-hidden="true" /></button>
          <button type="button" className="control-frame" aria-label="Close" disabled><X aria-hidden="true" /></button>
        </div>
      </header>
      <div className="window__content material-content">{children}</div>
    </section>
  )
}
