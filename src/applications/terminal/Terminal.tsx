import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { applications } from '../applicationRegistry'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import { windowManager } from '../../state/useWindowManager'
import { runVirtualCommand } from './commands'

const prompt = 'guest> '

export function TerminalWindow(props: ManagedFrameProps) {
  return <WindowFrame {...props}><Terminal windowId={props.window.id} /></WindowFrame>
}

function Terminal({ windowId }: { windowId: string }) {
  const [lines, setLines] = useState(['Vitravell virtual terminal', 'Type help for available commands.'])
  const [history, setHistory] = useState<string[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const [input, setInput] = useState('')
  const pending = useRef('')
  const output = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [lines])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!input.trim()) return
    const commands = [...history, input].slice(-100)
    const result = runVirtualCommand(input, commands, () =>
      applications.map(({ name, available }) => available ? name : `${name} (unavailable)`))
    if (result.kind === 'exit') {
      windowManager.getState().close(windowId)
      return
    }
    setHistory(commands)
    setInput('')
    setIndex(null)
    pending.current = ''
    if (result.kind === 'clear') setLines([])
    else if (result.kind === 'output') setLines((current) => [...current, prompt + input, ...result.lines].slice(-400))
  }

  function navigate(up: boolean) {
    if (!history.length || (!up && index === null)) return
    if (index === null) pending.current = input
    const next = Math.max(0, (index ?? history.length) + (up ? -1 : 1))
    if (next >= history.length) {
      setIndex(null)
      setInput(pending.current)
    } else {
      setIndex(next)
      setInput(history[next])
    }
  }

  return (
    <div className="native-app terminal">
      <div className="terminal__output" role="log" aria-label="Virtual terminal output" ref={output} tabIndex={0}>
        {lines.map((line, i) => <div key={i}>{line || '\u00a0'}</div>)}
      </div>
      <form className="terminal__prompt" onSubmit={submit}>
        <span aria-hidden="true">{prompt}</span>
        <input type="text" aria-label="Virtual terminal command" data-window-autofocus="" value={input}
          autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={2048}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (!event.nativeEvent.isComposing && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
              event.preventDefault()
              navigate(event.key === 'ArrowUp')
            }
          }} />
      </form>
    </div>
  )
}
