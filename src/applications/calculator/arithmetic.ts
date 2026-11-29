type Operator = '+' | '-' | '*' | '/'
export type CalculatorKey = Operator | '=' | '.' | 'C' | 'CE' | 'Backspace' | 'Sign' | '%' | `${number}`

interface CalculatorState {
  entry: string
  accumulator: number
  operator: Operator | null
  replaceEntry: boolean
  repeat: { operator: Operator; operand: number } | null
  error: string | null
}

export const initialCalculator: CalculatorState = {
  entry: '0', accumulator: 0, operator: null, replaceEntry: true, repeat: null, error: null,
}

const precision = 12
const operators: readonly Operator[] = ['+', '-', '*', '/']

function isDigit(key: string) {
  return key.length === 1 && key >= '0' && key <= '9'
}

export function calculatorKey(key: string): CalculatorKey | null {
  if (key === 'Enter') return '='
  if (key === 'Escape') return 'C'
  if (key === 'Delete') return 'CE'
  if (isDigit(key) || ['.', '=', '+', '-', '*', '/', '%', 'Backspace'].includes(key)) return key as CalculatorKey
  return null
}

function display(value: number, state: CalculatorState): CalculatorState {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e100) return { ...initialCalculator, error: 'Overflow' }
  return { ...state, entry: Number(value.toPrecision(precision)).toString() }
}

function calculate(left: number, operator: Operator, right: number, state: CalculatorState): CalculatorState {
  switch (operator) {
    case '+': return display(left + right, state)
    case '-': return display(left - right, state)
    case '*': return display(left * right, state)
    case '/': return right === 0 ? { ...initialCalculator, error: 'Cannot divide by zero' } : display(left / right, state)
  }
}

export function pressCalculator(state: CalculatorState, key: CalculatorKey): CalculatorState {
  if (key === 'C') return initialCalculator
  if (key === 'CE') return { ...state, entry: '0', replaceEntry: false, repeat: null, error: null }
  if (isDigit(key) || key === '.') {
    const current = state.error ? initialCalculator : state
    const base = current.replaceEntry ? '0' : current.entry
    if (key === '.') {
      if (base.includes('.') || /e/i.test(base)) return current
      return { ...current, entry: `${base}.`, replaceEntry: false, repeat: null }
    }
    if (base.replace(/\D/g, '').length >= precision || /e/i.test(base)) return current
    const entry = base === '0' ? key : base === '-0' ? `-${key}` : base + key
    return { ...current, entry, replaceEntry: false, repeat: null }
  }
  if (state.error) return state
  if (key === 'Backspace') {
    if (state.replaceEntry || /e/i.test(state.entry)) return state
    const entry = state.entry.slice(0, -1)
    return { ...state, entry: entry === '' || entry === '-' ? '0' : entry }
  }
  if (key === 'Sign') {
    const entry = state.replaceEntry && state.operator ? '0' : state.entry
    return { ...state, entry: entry.startsWith('-') ? entry.slice(1) : `-${entry}`, replaceEntry: false, repeat: null }
  }
  if (key === '%') {
    const basis = state.operator === '+' || state.operator === '-' ? state.accumulator : 1
    return display(Number(state.entry) * (basis / 100), { ...state, replaceEntry: false, repeat: null })
  }
  if (key === '=') {
    const operation = state.operator
      ? { operator: state.operator, operand: state.replaceEntry ? state.accumulator : Number(state.entry) }
      : state.repeat
    if (!operation) return { ...state, replaceEntry: true }
    const left = state.operator ? state.accumulator : Number(state.entry)
    return calculate(left, operation.operator, operation.operand, { ...state, operator: null, replaceEntry: true, repeat: operation })
  }
  if (!operators.includes(key as Operator)) return state
  const operator = key as Operator
  const next = state.operator && !state.replaceEntry
    ? calculate(state.accumulator, state.operator, Number(state.entry), state)
    : state
  return next.error ? next : { ...next, accumulator: Number(next.entry), operator, replaceEntry: true, repeat: null }
}
