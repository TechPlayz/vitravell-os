import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Grid2X2, List, RotateCw, Search } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import computerIcon from '../../assets/icons/computer.svg'
import binIcon from '../../assets/icons/recycle-bin.svg'
import fullBinIcon from '../../assets/icons/recycle-bin-full.svg'
import folderIcon from '../../assets/icons/folder.svg'
import textIcon from '../../assets/icons/text-file.svg'
import { pasteVirtualEntries, useVirtualClipboard } from '../../state/useVirtualClipboard'
import { windowManager } from '../../state/useWindowManager'
import { formatDesktopClock } from '../../system/desktopClock'
import { filesystem, filesystemError } from '../../system/filesystem/filesystem'
import { diskName, entryNameKey, rootId, textFilename } from '../../system/filesystem/model'
import type { Entry } from '../../system/filesystem/model'
import { useFilesystemVersion } from '../../system/filesystem/useFilesystemVersion'
import { contextMenuPosition } from '../../utilities/contextMenuPosition'
import { WindowFrame } from '../../windows/WindowFrame'
import type { ManagedFrameProps } from '../../windows/WindowFrame'
import { launchApplication } from '../applicationRegistry'
import { AppDialog } from './FileDialog'

const bin = 'recycle-bin'
const places = [
  [rootId, 'Computer'], ['desktop', 'Desktop'], ['documents', 'Documents'], ['pictures', 'Pictures'],
  ['downloads', 'Downloads'], ['music', 'Music'], ['videos', 'Videos'], [bin, 'Recycle Bin'],
]
type SortKey = 'name' | 'type' | 'size' | 'date'
type Action = 'new-folder' | 'new-file' | 'open' | 'rename' | 'copy' | 'cut' | 'paste' | 'delete' | 'properties' |
  'refresh' | 'select-all' | 'restore' | 'restore-all' | 'restore-root' | 'purge' | 'empty'
type Dialog =
  | { type: 'name'; title: string; action: 'new-folder' | 'new-file' | 'rename'; entry?: Entry }
  | { type: 'confirm'; title: string; action: 'purge' | 'empty'; ids: string[] }
  | { type: 'properties'; entry: Entry; path: string; bytes: number }

const labels: Record<Action, string> = {
  'new-folder': 'New folder', 'new-file': 'New text document', open: 'Open', rename: 'Rename',
  copy: 'Copy', cut: 'Cut', paste: 'Paste', delete: 'Delete', properties: 'Properties',
  refresh: 'Refresh', 'select-all': 'Select all', restore: 'Restore', 'restore-all': 'Restore all',
  'restore-root': 'Restore to V:/', purge: 'Permanently delete', empty: 'Empty Recycle Bin',
}

const typeLabel = (entry: Entry) => entry.type === 'directory' ? 'Folder' : 'Text document'
const byteLabel = (size: number) => size < 1024 ? `${size} B` : `${(size / 1024).toFixed(1)} KB`

function dateLabel(timestamp: number) {
  const { date, time } = formatDesktopClock(new Date(timestamp))
  return `${date}, ${time} UTC`
}

export function sortEntries(entries: Entry[], key: SortKey, descending: boolean, sizes?: Record<string, number>) {
  const compare = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0
  return [...entries].sort((a, b) => {
    const names = compare(entryNameKey(a.name), entryNameKey(b.name))
    const result = key === 'name' ? names : key === 'type' ? compare(typeLabel(a), typeLabel(b))
      : key === 'size' ? (sizes?.[a.id] ?? a.size) - (sizes?.[b.id] ?? b.size)
      : (a.recycled?.deletedAt ?? a.modifiedAt) - (b.recycled?.deletedAt ?? b.modifiedAt)
    return (result || names) * (descending ? -1 : 1)
  })
}

export function explorerDestination(history: { items: string[]; index: number }, location: string) {
  if (history.items[history.index] === location) return history
  const items = [...history.items.slice(0, history.index + 1), location].slice(-100)
  return { items, index: items.length - 1 }
}

export function ExplorerWindow(props: ManagedFrameProps) {
  const [navigation, setNavigation] = useState({ items: [rootId], index: 0 })
  const location = navigation.items[navigation.index]
  const recycled = location === bin
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: 'name', descending: false })
  const [icons, setIcons] = useState(false)
  const [selection, setSelection] = useState<string[]>([])
  const lastSelection = useRef<string | null>(null)
  const [data, setData] = useState<{ location: string; search: string; rows: Entry[]; trail: Entry[]; recycled: boolean; sizes: Record<string, number> } | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [name, setName] = useState('')
  const [context, setContext] = useState<{ x: number; y: number; ids: string[] } | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const handledRequest = useRef<number | null>(null)
  const clipboard = useVirtualClipboard((store) => store.contents)
  const version = useFilesystemVersion()
  const ready = data?.location === location && data.search === search
  const rows = ready && data ? sortEntries(data.rows, sort.key, sort.descending, data.sizes) : []
  const selected = rows.filter((entry) => selection.includes(entry.id))

  function visit(id: string) {
    setNavigation((history) => explorerDestination(history, id))
    setSearch('')
    setSelection([])
    lastSelection.current = null
    setError('')
  }

  useEffect(() => {
    const request = props.window.launchRequest
    if (!request || handledRequest.current === request.sequence) return
    handledRequest.current = request.sequence
    if (request.data.location) visit(request.data.location)
  }, [props.window.launchRequest])

  useEffect(() => {
    let stale = false
    setLoading(true)
    const timer = window.setTimeout(() => void filesystem.read((tree) => {
      const deleted = tree.recycled()
      const rows = recycled ? deleted.filter((entry) => entryNameKey(entry.name).includes(entryNameKey(search.trim())))
        : search.trim() ? tree.search(location, search) : tree.list(location)
      return {
        location, search, rows, trail: recycled ? [] : tree.pathEntries(location), recycled: deleted.length > 0,
        sizes: recycled ? Object.fromEntries(rows.map((entry) => [entry.id, tree.size(entry.id)])) : {},
      }
    }).then((result) => {
      if (stale) return
      setData(result)
      setSelection((ids) => ids.filter((id) => result.rows.some((entry) => entry.id === id)))
    }).catch((failure: unknown) => {
      if (!stale) { setError(filesystemError(failure)); setData(null) }
    }).finally(() => { if (!stale) setLoading(false) }), search.trim() ? 140 : 0)
    return () => { stale = true; window.clearTimeout(timer) }
  }, [location, recycled, search, refresh, version])

  useEffect(() => {
    windowManager.getState().setTitle(props.window.id, recycled ? 'Recycle Bin' : 'File Explorer')
  }, [props.window.id, recycled])

  useLayoutEffect(() => {
    if (!context || !menu.current || !body.current) return
    const element = menu.current
    const container = body.current.getBoundingClientRect()
    const point = contextMenuPosition(context, element.getBoundingClientRect(), container)
    element.style.left = `${point.x}px`
    element.style.top = `${point.y}px`
    element.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !element.contains(event.target)) setContext(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [context])

  function walkHistory(delta: number) {
    setNavigation((history) => ({ ...history, index: history.index + delta }))
    setSearch('')
    setSelection([])
    lastSelection.current = null
    setError('')
  }

  function pick(entry: Entry, event: MouseEvent) {
    const previous = rows.findIndex(({ id }) => id === lastSelection.current)
    if (event.shiftKey && previous >= 0) {
      const index = rows.indexOf(entry)
      setSelection(rows.slice(Math.min(previous, index), Math.max(previous, index) + 1).map(({ id }) => id))
    } else {
      lastSelection.current = entry.id
      setSelection((ids) => event.ctrlKey || event.metaKey ? ids.includes(entry.id)
        ? ids.filter((id) => id !== entry.id) : [...ids, entry.id] : [entry.id])
    }
  }

  function open(entry: Entry) {
    if (recycled || busy) return
    if (entry.type === 'directory') visit(entry.id)
    else if (entry.mime === 'text/plain') launchApplication('notepad', { fileId: entry.id })
  }

  async function change(operation: () => Promise<unknown>, closeDialog = false) {
    setBusy(true)
    setError('')
    try {
      await operation()
      if (closeDialog) setDialog(null)
      setRefresh((value) => value + 1)
    } catch (failure) {
      setError(filesystemError(failure))
    } finally {
      setBusy(false)
    }
  }

  function can(action: Action, entries = selected) {
    if (busy) return false
    if (action === 'refresh') return true
    if (!ready || loading) return false
    switch (action) {
      case 'select-all': return rows.length > 0
      case 'new-folder': case 'new-file': return !recycled
      case 'open': case 'rename': case 'properties': return entries.length === 1 && (action !== 'rename' || !entries[0].protected)
      case 'copy': return entries.length > 0
      case 'cut': case 'delete': return entries.length > 0 && !entries.some((entry) => entry.protected)
      case 'paste': return !!clipboard?.ids.length && !recycled
      case 'restore': case 'purge': case 'restore-root': return entries.length > 0
      case 'restore-all': case 'empty': return !!data?.recycled
    }
  }

  function run(action: Action, entries = selected) {
    if (!can(action, entries)) return
    const ids = entries.map(({ id }) => id)
    setContext(null)
    setError('')
    switch (action) {
      case 'open': open(entries[0]); break
      case 'copy': case 'cut': useVirtualClipboard.getState().put(action, ids); break
      case 'paste': void change(() => pasteVirtualEntries(location)); break
      case 'delete': void change(() => filesystem.trash(ids)); break
      case 'refresh': setRefresh((value) => value + 1); break
      case 'select-all': setSelection(rows.map(({ id }) => id)); break
      case 'restore': void change(() => filesystem.restore(ids)); break
      case 'restore-root': void change(() => filesystem.restore(ids, rootId)); break
      case 'restore-all': void change(() => filesystem.restoreAll()); break
      case 'empty': case 'purge':
        setDialog({ type: 'confirm', title: action === 'empty' ? 'Empty Recycle Bin?' : 'Permanently delete selected items?', action, ids })
        break
      case 'new-folder': case 'new-file': case 'rename':
        setName(action === 'rename' ? entries[0].name : action === 'new-file' ? 'New Text Document.txt' : 'New Folder')
        setDialog({ type: 'name', title: labels[action], action, entry: entries[0] })
        break
      case 'properties': {
        const entry = entries[0]
        void change(async () => {
          const result = await filesystem.read((tree) => ({
            path: entry.recycled?.originalPath ?? tree.path(entry.id), bytes: tree.size(entry.id),
          }))
          setDialog({ type: 'properties', entry, ...result })
        })
      }
    }
  }

  function keys(event: KeyboardEvent<HTMLElement>) {
    if (!props.active || dialog || context || event.altKey || event.nativeEvent.isComposing || (event.target instanceof Element &&
      event.target.closest('input,textarea,select,.window__controls'))) return
    const shortcuts: Record<string, Action> = { a: 'select-all', c: 'copy', x: 'cut', v: 'paste' }
    const action = event.ctrlKey || event.metaKey ? shortcuts[event.key.toLowerCase()]
      : event.key === 'Delete' ? recycled ? 'purge' : 'delete' : event.key === 'F2' && !recycled ? 'rename' : undefined
    if (!action || (recycled && ['copy', 'cut', 'paste'].includes(action))) return
    event.preventDefault()
    run(action)
  }

  function openContext(event: MouseEvent, entry?: Entry) {
    if (dialog || !body.current) return
    event.preventDefault()
    event.stopPropagation()
    const rect = body.current.getBoundingClientRect()
    const ids = entry ? (selection.includes(entry.id) ? selection : [entry.id]) : []
    if (entry) setSelection(ids)
    setContext({ x: event.clientX - rect.left, y: event.clientY - rect.top, ids })
  }

  const toolbar: Action[] = recycled ? ['restore', 'restore-all', 'restore-root', 'purge', 'empty', 'properties']
    : ['new-folder', 'new-file', 'open', 'rename', 'copy', 'cut', 'paste', 'delete', 'properties', 'select-all']
  const contextActions: Action[] = recycled
    ? context?.ids.length ? ['restore', 'restore-root', 'purge', 'properties'] : ['restore-all', 'empty', 'refresh']
    : context?.ids.length ? ['open', 'rename', 'copy', 'cut', 'delete', 'properties'] : ['new-folder', 'new-file', 'paste', 'select-all', 'refresh']
  const parent = recycled ? rootId : data?.trail.at(-2)?.id

  return (
    <WindowFrame {...props} contentModal={!!dialog} onKeyDown={keys}>
      <div className="explorer" ref={body}>
        <div className="explorer__body" inert={!!dialog}>
          <nav className="explorer__navigation" aria-label="Explorer navigation">
            <button className="control-tactile" type="button" aria-label="Back" disabled={navigation.index === 0} onClick={() => walkHistory(-1)}><ArrowLeft size={14} /></button>
            <button className="control-tactile" type="button" aria-label="Forward" disabled={navigation.index === navigation.items.length - 1} onClick={() => walkHistory(1)}><ArrowRight size={14} /></button>
            <button className="control-tactile" type="button" aria-label="Up one directory" disabled={!parent || !ready} onClick={() => parent && visit(parent)}><ArrowUp size={14} /></button>
            <button className="control-tactile" type="button" aria-label="Refresh" onClick={() => run('refresh')}><RotateCw size={13} /></button>
            <div className="explorer__breadcrumbs" aria-label="Virtual path">
              {recycled ? 'Recycle Bin' : ready && data?.trail.map((entry, index) => (
                <button key={entry.id} type="button" aria-current={index === data.trail.length - 1 ? 'location' : undefined}
                  onClick={() => visit(entry.id)}>{entry.name}</button>
              ))}
            </div>
            <label className="explorer__search"><Search aria-hidden="true" size={13} /><input type="search" aria-label="Search virtual files" placeholder="Search files"
              value={search} maxLength={120} onChange={(event) => { setSearch(event.target.value); setSelection([]) }} /></label>
          </nav>
          <div className="explorer__commands" aria-label="File commands">
            {toolbar.map((action) => <button key={action} type="button" disabled={!can(action)} onClick={() => run(action)}>{labels[action]}</button>)}
            <button type="button" aria-label="Icon view" aria-pressed={icons && !recycled} disabled={recycled} onClick={() => setIcons(true)}><Grid2X2 size={14} /></button>
            <button type="button" aria-label="Details view" aria-pressed={!icons || recycled} onClick={() => setIcons(false)}><List size={15} /></button>
          </div>
          <div className="explorer__content">
            <nav className="explorer__places" aria-label="Virtual locations">
              {places.map(([id, title]) => (
                <button key={id} type="button" aria-current={location === id ? 'location' : undefined} onClick={() => visit(id)}>
                  <img src={id === rootId ? computerIcon : id === bin ? data?.recycled ? fullBinIcon : binIcon : folderIcon} alt="" />{title}
                </button>
              ))}
            </nav>
            <div className="explorer__listing" tabIndex={0} data-window-autofocus="" aria-label="Virtual directory contents"
              onContextMenu={(event) => openContext(event)} onClick={(event) => { if (event.target === event.currentTarget) setSelection([]) }}>
              {location === rootId && !search.trim() && <div className="explorer__disk"><img src={computerIcon} alt="" /><span>{diskName}</span></div>}
              {(!icons || recycled) && (
                <div className="explorer__columns" data-bin={recycled}>
                  {([['name', 'Name'], ['date', recycled ? 'Date deleted' : 'Date modified'], ['type', 'Type'], ['size', 'Size']] as const).map(([key, title]) => (
                    <button type="button" key={key} onClick={() => setSort({ key, descending: sort.key === key && !sort.descending })}
                      aria-label={sort.key === key ? `${title} (sorted ${sort.descending ? 'descending' : 'ascending'})` : title}>
                      {title}{sort.key === key && (sort.descending ? <ArrowDown size={11} /> : <ArrowUp size={11} />)}
                    </button>
                  ))}
                  {recycled && <span>Original location</span>}
                </div>
              )}
              {icons && !recycled && <div className="explorer__icon-sort"><label>Sort by <select value={sort.key}
                onChange={(event) => setSort({ key: event.target.value as SortKey, descending: false })}>
                <option value="name">Name</option><option value="date">Date modified</option><option value="type">Type</option><option value="size">Size</option>
              </select></label><button type="button" className="control-tactile" onClick={() => setSort({ ...sort, descending: !sort.descending })}>{sort.descending ? 'Descending' : 'Ascending'}</button></div>}
              {loading && <p role="status">Loading virtual files…</p>}
              {!loading && ready && rows.length === 0 && <p>{search.trim() ? 'No matching files.' : recycled ? 'The Recycle Bin is empty.' : 'This folder is empty.'}</p>}
              <div className={icons && !recycled ? 'explorer__icons' : 'explorer__details'}>
                {rows.map((entry) => (
                  <button type="button" className="explorer__entry" key={entry.id} data-bin={recycled}
                    aria-label={entry.name} aria-pressed={selection.includes(entry.id)}
                    onClick={(event) => pick(entry, event)} onDoubleClick={() => open(entry)}
                    onKeyDown={(event) => { if (event.key === 'Enter' && !recycled) { event.preventDefault(); open(entry) } }}
                    onContextMenu={(event) => openContext(event, entry)}>
                    <span><img src={entry.type === 'directory' ? folderIcon : textIcon} alt="" />{entry.name}</span>
                    {(!icons || recycled) && <>
                      <span>{dateLabel(entry.recycled?.deletedAt ?? entry.modifiedAt)}</span><span>{typeLabel(entry)}</span>
                      <span>{entry.type === 'file' || recycled ? byteLabel(data?.sizes[entry.id] ?? entry.size) : '—'}</span>
                      {entry.recycled && <span>{entry.recycled.originalPath}</span>}
                    </>}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {error && !dialog && <p className="file-error explorer__error" role="alert">{error}</p>}
          <footer className="app-status explorer__status">
            <span>{rows.length} items</span><span>{selected.length} selected</span>
            {selected.length === 1 && <span>{typeLabel(selected[0])}{selected[0].type === 'file' ? ` · ${byteLabel(selected[0].size)}` : ''}</span>}
            {clipboard && <span>{clipboard.ids.length} {clipboard.mode === 'cut' ? 'cut' : 'copied'}</span>}
          </footer>
        </div>
        {context && <div className="desktop-menu material-glass material-menu explorer__context" role="menu" aria-label="Virtual file actions" ref={menu}
          onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setContext(null) }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              setContext(null)
              body.current?.querySelector<HTMLElement>('.explorer__listing')?.focus()
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
              const index = items.findIndex((item) => item === document.activeElement)
              items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
            }
          }}>
          {contextActions.map((action) => {
            const entries = rows.filter((entry) => context.ids.includes(entry.id))
            return <button key={action} role="menuitem" type="button" disabled={!can(action, entries)} onClick={() => run(action, entries)}><span>{labels[action]}</span></button>
          })}
        </div>}
        {dialog && <AppDialog title={dialog.type === 'properties' ? 'Properties' : dialog.title}
          onCancel={() => { if (!busy) { setDialog(null); setError('') } }}>
          {dialog.type === 'properties' && <dl className="explorer__properties">
            <dt>Name</dt><dd>{dialog.entry.name}</dd><dt>Type</dt><dd>{typeLabel(dialog.entry)}</dd>
            <dt>Location</dt><dd>{dialog.path}</dd><dt>Size</dt><dd>{byteLabel(dialog.bytes)}</dd>
            <dt>Created</dt><dd>{dateLabel(dialog.entry.createdAt)}</dd><dt>Modified</dt><dd>{dateLabel(dialog.entry.modifiedAt)}</dd>
          </dl>}
          {dialog.type === 'name' && <label className="file-dialog__name">Name
            <input type="text" maxLength={120} value={name} disabled={busy} data-dialog-focus=""
              onChange={(event) => setName(event.target.value)} />
          </label>}
          {dialog.type === 'confirm' && <p>This cannot be undone. Only items in the virtual Recycle Bin are affected.</p>}
          {error && <p role="alert" className="file-error">{error}</p>}
          <footer className="file-dialog__actions">
            <button className="control-tactile" type="button" data-dialog-focus={dialog.type === 'name' ? undefined : ''} disabled={busy}
              onClick={() => { setDialog(null); setError('') }}>{dialog.type === 'properties' ? 'OK' : 'Cancel'}</button>
            {dialog.type === 'confirm' && <button type="button" className="control-tactile" disabled={busy}
              onClick={() => void change(() => dialog.action === 'empty' ? filesystem.empty() : filesystem.purge(dialog.ids), true)}>Delete permanently</button>}
            {dialog.type === 'name' && <button type="button" className="control-tactile" disabled={busy || !name}
              onClick={() => void change(() => dialog.action === 'rename' ? filesystem.rename(dialog.entry!.id, name)
                : dialog.action === 'new-folder' ? filesystem.createFolder(location, name) : filesystem.createFile(location, textFilename(name)), true)}>OK</button>}
          </footer>
        </AppDialog>}
      </div>
    </WindowFrame>
  )
}
