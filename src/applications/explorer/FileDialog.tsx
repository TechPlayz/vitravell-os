import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { filesystem, filesystemError } from '../../system/filesystem/filesystem'
import { entryNameKey, rootId, textFilename } from '../../system/filesystem/model'
import type { Entry, FileRevision } from '../../system/filesystem/model'
import { useFilesystemVersion } from '../../system/filesystem/useFilesystemVersion'
import folderIcon from '../../assets/icons/folder.svg'
import textIcon from '../../assets/icons/text-file.svg'
import './explorer.css'

export function AppDialog({ title, onCancel, children }: { title: string; onCancel: () => void; children: ReactNode }) {
  const id = useId()
  const dialog = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = dialog.current
    const frame = element?.closest('.window')
    const previous = document.activeElement
    const target = element?.querySelector<HTMLElement>('[data-dialog-focus]') ?? element
    target?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && frame?.contains(previous)) {
        window.requestAnimationFrame(() => {
          if (previous.isConnected && (document.activeElement === document.body || document.activeElement === null)) {
            previous.focus({ preventScroll: true })
          }
        })
      }
    }
  }, [])
  return (
    <div className="virtual-dialog" onContextMenu={(event) => event.stopPropagation()}>
      <div className="virtual-dialog__panel material-content" ref={dialog} tabIndex={-1} role="dialog" aria-labelledby={id}
        data-window-autofocus="" onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
          }
          if (event.key !== 'Tab') return
          const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')]
          const target = event.shiftKey ? controls.at(-1) : controls[0]
          const edge = event.shiftKey ? controls[0] : controls.at(-1)
          if (!target || event.target === edge || event.target === event.currentTarget) {
            event.preventDefault()
            target?.focus()
          }
        }}>
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </div>
  )
}

interface FileDialogProps {
  mode: 'open' | 'save'
  initialFolder?: string
  suggestedName?: string
  onCancel: () => void
  onOpen: (fileId: string) => Promise<void>
  onSave: (parentId: string, name: string, overwrite?: FileRevision) => Promise<void>
}

export function FileDialog({ mode, initialFolder = 'documents', suggestedName, onCancel, onOpen, onSave }: FileDialogProps) {
  const [folder, setFolder] = useState(initialFolder)
  const [name, setName] = useState(suggestedName ?? 'Untitled.txt')
  const [selected, setSelected] = useState<Entry | null>(null)
  const [data, setData] = useState<{ folder: string; trail: Entry[]; entries: Entry[] } | null>(null)
  const [overwrite, setOverwrite] = useState<Entry | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const version = useFilesystemVersion()
  const ready = data?.folder === folder

  useEffect(() => {
    let stale = false
    filesystem.read((tree) => ({ folder, trail: tree.pathEntries(folder), entries: tree.list(folder) })).then((result) => {
      if (!stale) setData(result)
    }).catch((failure: unknown) => { if (!stale) { setError(filesystemError(failure)); setData(null) } })
    return () => { stale = true }
  }, [folder, version])

  function browse(id: string) {
    setFolder(id)
    setSelected(null)
    setOverwrite(null)
    setError('')
  }

  async function submit(file = selected, confirmed?: Entry) {
    if (!ready || !data || busy) return
    setError('')
    if (!confirmed) setOverwrite(null)
    if (mode === 'open' && !file) return
    setBusy(true)
    try {
      if (mode === 'open') await onOpen(file!.id)
      else {
        const normalized = textFilename(name)
        const target = data.entries.find((entry) => entryNameKey(entry.name) === entryNameKey(normalized))
        if (target?.type === 'directory') throw new Error('A virtual folder already has this name.')
        if (target && !confirmed) setOverwrite(target)
        else await onSave(folder, normalized, confirmed)
      }
    } catch (failure) {
      setOverwrite(null)
      setError(filesystemError(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppDialog title={mode === 'open' ? 'Open virtual text file' : 'Save As — virtual disk'} onCancel={() => {
      if (!busy) { if (overwrite) setOverwrite(null); else onCancel() }
    }}>
      <div className="file-dialog__path">
        <button type="button" className="control-tactile" disabled={busy || folder === rootId} onClick={() => browse(rootId)}>Disk</button>
        <button type="button" className="control-tactile" disabled={busy || !ready || !data?.trail.at(-2)} onClick={() => browse(data!.trail.at(-2)!.id)}>Up</button>
        <span>{ready ? data!.trail.map((entry) => entry.name).join(' / ') : 'Virtual folder'}</span>
      </div>
      <div className="file-dialog__entries" aria-label="Virtual files">
        {!ready && !error && <p role="status">Loading…</p>}
        {ready && data!.entries.filter((entry) => entry.type === 'directory' || entry.mime === 'text/plain').map((entry) => (
          <button type="button" key={entry.id} disabled={busy || !!overwrite} aria-pressed={entry.id === selected?.id}
            onClick={() => { setSelected(entry); if (mode === 'save' && entry.type === 'file') setName(entry.name) }}
            onDoubleClick={() => { if (entry.type === 'directory') browse(entry.id); else if (mode === 'open') void submit(entry) }}>
            <img src={entry.type === 'directory' ? folderIcon : textIcon} alt="" /><span>{entry.name}</span>
          </button>
        ))}
      </div>
      {selected?.type === 'directory' && <button type="button" className="control-tactile" disabled={busy || !!overwrite} onClick={() => browse(selected.id)}>Open folder</button>}
      <label className="file-dialog__name">File name
        <input type="text" data-dialog-focus="" readOnly={mode === 'open'} disabled={busy || !!overwrite} maxLength={120}
          value={mode === 'open' ? selected?.type === 'file' ? selected.name : '' : name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) void submit() }} />
      </label>
      <div className="file-dialog__type">Text documents (*.txt)</div>
      {error && <p role="alert" className="file-error">{error}</p>}
      {overwrite && <p role="alert">Replace “{overwrite.name}” on the virtual disk?</p>}
      <footer className="file-dialog__actions">
        <button type="button" className="control-tactile" disabled={busy} onClick={() => overwrite ? setOverwrite(null) : onCancel()}>Cancel</button>
        {overwrite
          ? <button type="button" className="control-tactile" disabled={busy} onClick={() => void submit(null, overwrite)}>Replace file</button>
          : <button type="button" className="control-tactile" disabled={busy || !ready || (mode === 'open' && selected?.type !== 'file')}
            onClick={() => void submit()}>{mode === 'open' ? 'Open' : 'Save'}</button>}
      </footer>
    </AppDialog>
  )
}
