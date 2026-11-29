import { useState } from 'react'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import { calculatorKey, initialCalculator, pressCalculator } from './arithmetic'
import type { CalculatorKey } from './arithmetic'

const buttons: readonly { key: CalculatorKey; text: string; label?: string }[] = [
  { key: 'Backspace', text: '⌫', label: 'Backspace' }, { key: 'CE', text: 'CE', label: 'Clear entry' },
  { key: 'C', text: 'C', label: 'Clear' }, { key: '/', text: '÷', label: 'Divide' },
  { key: '7', text: '7' }, { key: '8', text: '8' }, { key: '9', text: '9' }, { key: '*', text: '×', label: 'Multiply' },
  { key: '4', text: '4' }, { key: '5', text: '5' }, { key: '6', text: '6' }, { key: '-', text: '−', label: 'Subtract' },
  { key: '1', text: '1' }, { key: '2', text: '2' }, { key: '3', text: '3' }, { key: '+', text: '+', label: 'Add' },
  { key: 'Sign', text: '±', label: 'Change sign' }, { key: '0', text: '0' }, { key: '.', text: '.', label: 'Decimal point' },
  { key: '=', text: '=', label: 'Equals' }, { key: '%', text: '%', label: 'Percent' },
]

export function CalculatorWindow(props: ManagedFrameProps) {
  const [state, setState] = useState(initialCalculator)
  const apply = (key: CalculatorKey) => setState((current) => pressCalculator(current, key))

  return (
    <WindowFrame {...props} onKeyDown={(event) => {
      if (!props.active || event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing || event.defaultPrevented) return
      if (event.target instanceof Element && (
        event.target.closest('.window__controls') || (event.key === 'Enter' && event.target.closest('button'))
      )) return
      const key = calculatorKey(event.key)
      if (key) {
        event.preventDefault()
        event.stopPropagation()
        apply(key)
      }
    }}>
      <div className="native-app calculator">
        <div className="calculator__panel">
          <div className="calculator__display">
            <div className="calculator__pending" aria-hidden="true">{state.operator ? `${state.accumulator} ${state.operator}` : '\u00a0'}</div>
            <output aria-label="Calculator display" data-error={!!state.error}>{state.error ?? state.entry}</output>
          </div>
          <div className="calculator__keys">
            {buttons.map(({ key, text, label }) => (
              <button type="button" className="control-tactile" data-equals={key === '='} data-percent={key === '%'}
                key={key} aria-label={label} onClick={() => apply(key)}>{text}</button>
            ))}
          </div>
        </div>
      </div>
    </WindowFrame>
  )
}
