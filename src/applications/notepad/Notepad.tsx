import { useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, MouseEvent } from 'react'
import { windowManager } from '../../state/useWindowManager'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import { cursorPosition, documentLimit, editDocument, findNext, newHistory, readDraft, redoDocument, replaceMatches, saveDraft, undoDocument } from './document'

type DiscardAction = 'new' | 'load' | 'close'

export function NotepadWindow(props: ManagedFrameProps) {
  return <WindowFrame {...props}><Notepad windowId={props.window.id} /></WindowFrame>
}

function Notepad({ windowId }: { windowId: string }) {
  const [draft, setDraft] = useState(readDraft)
  const [saved, setSaved] = useState(draft ?? '')
  const [history, setHistory] = useState(() => newHistory(saved))
  const [wrap, setWrap] = useState(true)
  const [offset, setOffset] = useState(0)
  const [finding, setFinding] = useState(false)
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<DiscardAction | null>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const findInput = useRef<HTMLInputElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const selection = useRef<{ start: number; end: number } | null>(null)
  const { text } = history
  const dirty = text !== saved
  const { line, column } = cursorPosition(text, offset)

  useLayoutEffect(() => windowManager.getState().guardClose(windowId, () => {
    if (!dirty) return true
    setPending('close')
    return false
  }), [dirty, windowId])

  useLayoutEffect(() => {
    if (pending) cancelButton.current?.focus({ preventScroll: true })
  }, [pending])

  useLayoutEffect(() => {
    if (finding) findInput.current?.focus()
  }, [finding])

  useLayoutEffect(() => {
    if (!selection.current) return
    const { start, end } = selection.current
    selection.current = null
    selectText(start, end)
  }, [history])

  function selectText(start: number, end: number) {
    editor.current?.focus()
    editor.current?.setSelectionRange(start, end)
    setOffset(start)
  }

  function perform(action: DiscardAction) {
    if (action === 'close') {
      windowManager.getState().close(windowId, true)
      return
    }
    const value = action === 'load' ? draft ?? '' : ''
    setSaved(value)
    setHistory(newHistory(value))
    selection.current = { start: 0, end: 0 }
    setNotice(action === 'load' ? 'Saved draft loaded.' : '')
    setPending(null)
  }

  function request(action: DiscardAction) {
    if (dirty) setPending(action)
    else perform(action)
  }

  function cancelDiscard() {
    setPending(null)
    window.requestAnimationFrame(() => editor.current?.focus({ preventScroll: true }))
  }

  function save() {
    if (!saveDraft(text)) {
      setNotice('Draft could not be saved. Your changes are still open.')
      return
    }
    setSaved(text)
    setDraft(text)
    setNotice('Browser draft saved.')
  }

  function search(replace: boolean) {
    const start = editor.current?.selectionStart ?? 0
    const end = editor.current?.selectionEnd ?? 0
    const match = replace && text.slice(start, end) === query && end > start ? start : findNext(text, query, end)
    if (match < 0) {
      setNotice('Text not found.')
      return
    }
    if (!replace) {
      selectText(match, match + query.length)
      setNotice('')
      return
    }
    const value = text.slice(0, match) + replacement + text.slice(match + query.length)
    if (value.length > documentLimit) {
      setNotice('Replacement exceeds the document limit.')
      return
    }
    if (value !== text) {
      selection.current = { start: match, end: match + replacement.length }
      setHistory((current) => editDocument(current, value))
    } else selectText(match, match + replacement.length)
    setNotice('Match replaced.')
  }

  function replaceAll() {
    const value = replaceMatches(text, query, replacement)
    if (value === null) setNotice('Replacement exceeds the document limit.')
    else if (value === text) setNotice(text.includes(query) ? 'No changes.' : 'Text not found.')
    else {
      setHistory((current) => editDocument(current, value))
      setOffset(0)
      setNotice('All matches replaced.')
    }
  }

  return (
    <div className="native-app notepad">
      <div className="notepad__body" inert={pending !== null}>
        <div className="app-menubar" aria-label="Notepad menus">
          <details onClick={closeMenuOnCommand} onBlur={closeMenuOnBlur} onKeyDown={closeMenuOnEscape}>
            <summary>File</summary>
            <div className="app-menu">
              <button type="button" onClick={() => request('new')}>New document</button>
              <button type="button" onClick={save}>Save browser draft</button>
              <button type="button" disabled={draft === null} onClick={() => request('load')}>Load browser draft</button>
              <button type="button" disabled>Open file</button>
              <button type="button" disabled>Save file</button>
            </div>
          </details>
          <details onClick={closeMenuOnCommand} onBlur={closeMenuOnBlur} onKeyDown={closeMenuOnEscape}>
            <summary>Edit</summary>
            <div className="app-menu">
              <button type="button" disabled={!history.past.length} onClick={() => setHistory(undoDocument)}>Undo</button>
              <button type="button" disabled={!history.future.length} onClick={() => setHistory(redoDocument)}>Redo</button>
              <button type="button" onClick={() => selectText(0, text.length)}>Select all</button>
              <button type="button" onClick={() => setFinding(true)}>Find and replace</button>
            </div>
          </details>
          <label className="notepad__wrap"><input type="checkbox" checked={wrap} onChange={(event) => setWrap(event.target.checked)} /> Word wrap</label>
        </div>
        {finding && (
          <div className="notepad__find">
            <input ref={findInput} type="text" aria-label="Find text" placeholder="Find text" value={query} maxLength={documentLimit}
              onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) search(false) }} />
            <input type="text" aria-label="Replace with" placeholder="Replace with" value={replacement} maxLength={documentLimit}
              onChange={(event) => setReplacement(event.target.value)} />
            <button type="button" className="control-tactile" disabled={!query} onClick={() => search(false)}>Find next</button>
            <button type="button" className="control-tactile" disabled={!query} onClick={() => search(true)}>Replace</button>
            <button type="button" className="control-tactile" disabled={!query} onClick={replaceAll}>Replace all</button>
            <button type="button" className="control-tactile" onClick={() => { setFinding(false); editor.current?.focus() }}>Done</button>
          </div>
        )}
        <textarea ref={editor} aria-label="Document text" data-window-autofocus={pending ? undefined : ''}
          autoComplete="off" spellCheck={false} maxLength={documentLimit} wrap={wrap ? 'soft' : 'off'} value={text}
          onChange={(event) => {
            const value = event.currentTarget.value
            setHistory((current) => editDocument(current, value))
            setOffset(event.currentTarget.selectionStart)
            setNotice('')
          }}
          onSelect={(event) => setOffset(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            if (!(event.ctrlKey || event.metaKey) || event.altKey || event.nativeEvent.isComposing) return
            const key = event.key.toLowerCase()
            if (key === 'z' || key === 'y') {
              event.preventDefault()
              setHistory(key === 'y' || event.shiftKey ? redoDocument : undoDocument)
            }
          }} />
        <footer className="app-status" aria-label="Document status">
          <span>{dirty ? 'Unsaved changes' : 'Browser draft workspace'}</span>
          <span>Ln {line}, Col {column}</span><span>{text.length} chars</span>
        </footer>
        {notice && <div className="notepad__notice" role="status">{notice}</div>}
      </div>
      {pending && (
        <div className="notepad__scrim">
          <div className="notepad__confirm" role="alertdialog" aria-label="Discard unsaved changes?"
            onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); cancelDiscard() } }}>
            <p>Discard unsaved changes?</p>
            <div>
              <button ref={cancelButton} data-window-autofocus="" type="button" className="control-tactile" onClick={cancelDiscard}>Cancel</button>
              <button type="button" className="control-tactile" onClick={() => perform(pending)}>Discard</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function closeMenuOnCommand(event: MouseEvent<HTMLDetailsElement>) {
  if (event.target instanceof Element && event.target.closest('button:enabled')) {
    const menu = event.currentTarget
    menu.open = false
    if (menu.contains(document.activeElement) || document.activeElement === document.body) menu.querySelector('summary')?.focus()
  }
}

function closeMenuOnBlur(event: FocusEvent<HTMLDetailsElement>) {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
}

function closeMenuOnEscape(event: KeyboardEvent<HTMLDetailsElement>) {
  if (event.key !== 'Escape' || !event.currentTarget.open) return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.open = false
  event.currentTarget.querySelector('summary')?.focus()
}
