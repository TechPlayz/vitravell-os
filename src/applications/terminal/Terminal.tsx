import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { applications } from '../applicationRegistry'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import { windowManager } from '../../state/useWindowManager'
import { runVirtualCommand } from './commands'
import { runFilesystemCommand } from './filesystemCommands'
import { rootId } from '../../system/filesystem/model'
import { filesystemError } from '../../system/filesystem/filesystem'

export function TerminalWindow(props: ManagedFrameProps) {
  return <WindowFrame {...props}><Terminal windowId={props.window.id} /></WindowFrame>
}

function Terminal({ windowId }: { windowId: string }) {
  const [lines, setLines] = useState(['Vitravell virtual terminal', 'Type help for available commands.'])
  const [history, setHistory] = useState<string[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const [input, setInput] = useState('')
  const [location, setLocation] = useState({ cwd: rootId, path: 'V:/' })
  const [busy, setBusy] = useState(false)
  const prompt = `guest ${location.path}> `
  const pending = useRef('')
  const output = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [lines])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!input.trim() || busy) return
    const commands = [...history, input].slice(-100)
    const command = input
    setHistory(commands)
    setInput('')
    setIndex(null)
    pending.current = ''
    const show = (results: string[]) => setLines((current) => [...current, prompt + command, ...results].slice(-400))
    try {
      const fileOperation = runFilesystemCommand(command, location.cwd)
      if (fileOperation) {
        setBusy(true)
        const result = await fileOperation
        setLocation({ cwd: result.cwd, path: result.path })
        show(result.lines)
      } else {
        const result = runVirtualCommand(command, commands, () =>
          applications.map(({ name, available }) => available ? name : `${name} (unavailable)`))
        if (result.kind === 'exit') windowManager.getState().close(windowId)
        else if (result.kind === 'clear') setLines([])
        else if (result.kind === 'output') show(result.lines)
      }
    } catch (error) {
      show([filesystemError(error)])
    } finally {
      setBusy(false)
    }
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
      <form className="terminal__prompt" onSubmit={(event) => void submit(event)} aria-busy={busy}>
        <span className="terminal__location" title={location.path} aria-hidden="true">{prompt}</span>
        <input type="text" aria-label="Virtual terminal command" data-window-autofocus="" value={input}
          autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={2048} readOnly={busy}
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
