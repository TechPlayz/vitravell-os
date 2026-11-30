import { projectInfo } from '../projectInfo'

export const rootId = 'disk'
export const diskName = 'Vitravell Disk (V:)'
export const maxTextLength = 100_000
const maxEntries = 1000
const maxDepth = 32
const maxBytes = 8 * 1024 * 1024
const encoder = new TextEncoder()

export interface Entry {
  id: string
  parentId: string | null
  name: string
  type: 'file' | 'directory'
  extension?: string
  mime?: 'text/plain'
  content?: string
  createdAt: number
  modifiedAt: number
  size: number
  revision: number
  protected?: boolean
  recycled?: { originalParentId: string; originalPath: string; deletedAt: number }
}

export interface FilesystemSnapshot {
  entries: Entry[]
  nextId: number
}

export interface FileRevision {
  id: string
  revision: number
}

export const entryNameKey = (name: string) => name.normalize('NFC').toLowerCase().normalize('NFC')
const compareNames = (a: Entry, b: Entry) => entryNameKey(a.name) < entryNameKey(b.name) ? -1 : entryNameKey(a.name) > entryNameKey(b.name) ? 1 : 0

export function validName(input: string) {
  const name = input.normalize('NFC')
  if (!name || name !== name.trim() || name.endsWith('.') || name.length > 120 || /[\\/:*?"<>|\x00-\x1f\x7f]/u.test(name)) {
    throw new Error('Enter a valid virtual name (1–120 characters, without path separators or reserved characters).')
  }
  return name
}

export function textFilename(input: string) {
  const name = validName(input)
  if (/\.txt$/i.test(name)) return name
  if (name.includes('.')) throw new Error('Text documents must use the .txt extension.')
  return validName(name + '.txt')
}

export function initialSnapshot(now: number): FilesystemSnapshot {
  const directory = (id: string, parentId: string | null, name: string, protect = false): Entry =>
    ({ id, parentId, name, type: 'directory', size: 0, createdAt: now, modifiedAt: now, revision: 1, protected: protect })
  const entries: Entry[] = [directory(rootId, null, diskName, true)]
  for (const name of ['Desktop', 'Documents', 'Pictures', 'Downloads', 'Music', 'Videos', 'System']) {
    entries.push(directory(name.toLowerCase(), rootId, name, true))
  }
  const files = new VirtualTree({ entries, nextId: 0 }, now)
  files.create('documents', 'Welcome.txt', 'file', 'Welcome, Guest.\n\nThis is your Vitravell virtual disk. You can edit this document in Notepad.')
  files.create('documents', 'Getting Started.txt', 'file', 'Use File Explorer to organize your virtual documents.\nIn Vitravell Terminal, try pwd, ls, or help.')
  files.create('system', 'Version.txt', 'file', `${projectInfo.name} ${projectInfo.version}\nVirtual disk V:`)
  return files.snapshot()
}

export class VirtualTree {
  private entries: Map<string, Entry>
  private nextId: number
  private childrenByParent = new Map<string, Map<string, Entry>>()
  private bytes = 0
  readonly changed = new Map<string, Entry>()
  readonly removed = new Set<string>()

  constructor(snapshot: FilesystemSnapshot, private readonly now: number) {
    this.entries = new Map(snapshot.entries.map((entry) => [entry.id, entry]))
    this.nextId = snapshot.nextId
    for (const entry of snapshot.entries) {
      this.index(entry)
      this.bytes += entry.size
    }
  }

  snapshot(): FilesystemSnapshot {
    return { entries: [...this.entries.values()], nextId: this.nextId }
  }

  get sequence() { return this.nextId }

  private index(entry: Entry) {
    if (!entry.parentId) return
    let siblings = this.childrenByParent.get(entry.parentId)
    if (!siblings) {
      siblings = new Map()
      this.childrenByParent.set(entry.parentId, siblings)
    }
    siblings.set(entryNameKey(entry.name), entry)
  }

  private put(entry: Entry) {
    const previous = this.entries.get(entry.id)
    const size = this.bytes - (previous?.size ?? 0) + entry.size
    if (size > maxBytes || (!previous && this.entries.size >= maxEntries)) throw new Error('The virtual disk limit has been reached.')
    if (previous?.parentId) this.childrenByParent.get(previous.parentId)?.delete(entryNameKey(previous.name))
    this.index(entry)
    this.entries.set(entry.id, entry)
    this.changed.set(entry.id, entry)
    this.bytes = size
  }

  private raw(id: string) {
    const entry = this.entries.get(id)
    if (!entry) throw new Error('The virtual entry no longer exists.')
    return entry
  }

  private lineage(entry: Entry) {
    const trail = [entry]
    while (entry.parentId) {
      if (trail.length > maxDepth) throw new Error('The virtual folder depth limit has been reached.')
      entry = this.raw(entry.parentId)
      trail.push(entry)
    }
    return trail
  }

  private children(id: string) {
    return [...(this.childrenByParent.get(id)?.values() ?? [])].sort(compareNames)
  }

  private subtree(id: string) {
    const result: Entry[] = [this.raw(id)]
    for (let i = 0; i < result.length; i += 1) result.push(...this.children(result[i].id))
    return result
  }

  get(id: string) {
    const entry = this.raw(id)
    if (this.lineage(entry).at(-1)?.id !== rootId) throw new Error('The virtual entry is in the Recycle Bin.')
    return entry
  }

  directory(id: string) {
    const entry = this.get(id)
    if (entry.type !== 'directory') throw new Error('Choose a virtual folder.')
    return entry
  }

  list(id: string) {
    this.directory(id)
    return this.children(id)
  }

  pathEntries(id: string) {
    return this.lineage(this.get(id)).reverse()
  }

  path(id: string) {
    return 'V:/' + this.pathEntries(id).slice(1).map(({ name }) => name).join('/')
  }

  resolve(input: string, cwd = rootId) {
    if (input.length > 4096 || input.includes('\\') || (input.includes(':') && !/^V:\//i.test(input))) {
      throw new Error('Use a virtual path such as V:/Documents.')
    }
    const absolute = /^V:\//i.test(input) || input.startsWith('/')
    const path = input.replace(/^V:\//i, '')
    if (input.includes('//') || path.includes(':')) throw new Error('Invalid virtual path.')
    let entry = this.directory(absolute ? rootId : cwd)
    for (const part of path.split('/').filter(Boolean)) {
      if (entry.type !== 'directory') throw new Error('A virtual folder was expected in the path.')
      if (part === '.') continue
      if (part === '..') {
        if (!entry.parentId) throw new Error('The path cannot go above V:/.')
        entry = this.directory(entry.parentId)
        continue
      }
      const child = this.childrenByParent.get(entry.id)?.get(entryNameKey(validName(part)))
      if (!child) throw new Error('The virtual path does not exist.')
      entry = child
    }
    if (input.endsWith('/') && entry.type !== 'directory') throw new Error('A virtual folder was expected in the path.')
    return entry
  }

  private nameAvailable(parentId: string, name: string, except?: string) {
    const entry = this.childrenByParent.get(parentId)?.get(entryNameKey(name))
    if (entry && entry.id !== except) throw new Error(`“${name}” already exists in this folder.`)
  }

  private textData(name: string, text: string) {
    if (!/\.txt$/i.test(name)) throw new Error('Only .txt files are supported.')
    if (text.length > maxTextLength) throw new Error('The virtual text file is too large.')
    return { content: text, extension: 'txt', mime: 'text/plain' as const, size: encoder.encode(text).byteLength }
  }

  create(parentId: string, input: string, type: Entry['type'], text = '') {
    const parent = this.directory(parentId)
    if (this.lineage(parent).length > maxDepth) throw new Error('The virtual folder depth limit has been reached.')
    const name = validName(input)
    this.nameAvailable(parentId, name)
    const entry: Entry = {
      id: `entry-${++this.nextId}`, parentId, name, type, size: 0,
      createdAt: this.now, modifiedAt: this.now, revision: 1,
      ...(type === 'file' ? this.textData(name, text) : {}),
    }
    this.put(entry)
    return entry
  }

  read(id: string) {
    const file = this.get(id)
    if (file.type !== 'file' || file.mime !== 'text/plain') throw new Error('Choose a supported text file.')
    return file
  }

  update(reference: FileRevision, text: string) {
    const file = this.read(reference.id)
    if (file.revision !== reference.revision) throw new Error('This file changed after you opened it. Reopen it or use Save As.')
    const updated = { ...file, ...this.textData(file.name, text), modifiedAt: this.now, revision: file.revision + 1 }
    this.put(updated)
    return updated
  }

  saveAs(parentId: string, input: string, text: string, overwrite?: FileRevision) {
    const name = textFilename(input)
    if (!overwrite) return this.create(parentId, name, 'file', text)
    const target = this.read(overwrite.id)
    if (target.parentId !== parentId || entryNameKey(target.name) !== entryNameKey(name)) {
      throw new Error('The overwrite target moved or was renamed. Choose the destination again.')
    }
    return this.update(overwrite, text)
  }

  private selected(ids: string[]) {
    const selected = new Set(ids)
    const entries = [...selected].map((id) => this.get(id))
    return entries.filter((entry) => !this.lineage(entry).slice(1).some(({ id }) => selected.has(id)))
  }

  private transferable(entry: Entry, parent: Entry) {
    if (this.lineage(parent).some(({ id }) => id === entry.id)) throw new Error('A folder cannot be moved or copied into itself or its descendants.')
    const depth = this.lineage(parent).length
    if (this.subtree(entry.id).some((child) => depth + this.lineage(child).length - this.lineage(entry).length > maxDepth)) {
      throw new Error('The virtual folder depth limit has been reached.')
    }
  }

  rename(id: string, name: string) {
    const parentId = this.get(id).parentId
    if (!parentId) throw new Error('The virtual disk is protected.')
    return this.transfer([id], parentId, 'move', name)[0]
  }

  transfer(ids: string[], parentId: string, operation: 'copy' | 'move', input?: string) {
    const parent = this.directory(parentId)
    const sources = this.selected(ids)
    return sources.map((entry) => {
      if (entry.protected && operation === 'move') throw new Error('This virtual folder is protected.')
      this.transferable(entry, parent)
      const name = input === undefined ? entry.name : validName(input)
      if (entry.type === 'file') this.textData(name, entry.content ?? '')
      this.nameAvailable(parentId, name, operation === 'move' ? entry.id : undefined)
      if (operation === 'move') {
        const moved = { ...entry, name, parentId, modifiedAt: this.now }
        this.put(moved)
        return moved
      }
      const mapped = new Map<string, string>()
      for (const node of this.subtree(entry.id)) {
        const copy = this.create(
          node.id === entry.id ? parentId : mapped.get(node.parentId!)!,
          node.id === entry.id ? name : node.name, node.type, node.content,
        )
        mapped.set(node.id, copy.id)
      }
      return this.raw(mapped.get(entry.id)!)
    })
  }

  search(parentId: string, query: string) {
    this.directory(parentId)
    const term = entryNameKey(query.trim())
    return this.subtree(parentId).slice(1).filter((entry) => entryNameKey(entry.name).includes(term))
  }

  trash(ids: string[]) {
    const selected = this.selected(ids)
    for (const entry of selected) {
      if (entry.protected || !entry.parentId) throw new Error('This virtual folder is protected.')
      this.put({ ...entry, parentId: null, recycled: {
        originalParentId: entry.parentId, originalPath: this.path(entry.parentId), deletedAt: this.now,
      } })
    }
  }

  recycled() {
    return [...this.entries.values()].filter((entry) => entry.recycled).sort(compareNames)
  }

  private recycledEntry(id: string) {
    const entry = this.raw(id)
    if (!entry.recycled) throw new Error('This entry is not in the Recycle Bin.')
    return entry as Entry & { recycled: NonNullable<Entry['recycled']> }
  }

  restore(ids: string[], destination?: string) {
    let waiting = [...new Set(ids)].map((id) => this.recycledEntry(id))
    if (destination) this.directory(destination)
    while (waiting.length) {
      const next = waiting.filter((entry) => {
        const parentId = destination ?? entry.recycled.originalParentId
        const parent = this.entries.get(parentId)
        if (!parent || this.lineage(parent).at(-1)?.id !== rootId) return true
        this.transferable(entry, parent)
        this.nameAvailable(parentId, entry.name)
        this.put({ ...entry, parentId, recycled: undefined })
        return false
      })
      if (next.length === waiting.length) throw new Error('Restore the original parent folder first, or restore the item to V:/.')
      waiting = next
    }
  }

  purge(ids: string[]) {
    for (const id of new Set(ids)) {
      this.recycledEntry(id)
      for (const entry of this.subtree(id)) {
        if (entry.parentId) this.childrenByParent.get(entry.parentId)?.delete(entryNameKey(entry.name))
        this.childrenByParent.delete(entry.id)
        this.entries.delete(entry.id)
        this.removed.add(entry.id)
        this.bytes -= entry.size
      }
    }
  }

  size(id: string) {
    return this.subtree(id).reduce((total, entry) => total + entry.size, 0)
  }
}
