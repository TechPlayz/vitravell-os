import { readDesktopTime } from '../desktopClock'
import { initialSnapshot, VirtualTree } from './model'
import type { Entry, FileRevision } from './model'

export const databaseName = 'vitravell-filesystem-v1'
export const schemaVersion = 1
const changeChannel = 'vitravell-filesystem-changes-v1'
const listeners = new Set<() => void>()
let broadcast: BroadcastChannel | null = null

function makeChannel() {
  try { return new BroadcastChannel(changeChannel) } catch { return null }
}

function notify() {
  for (const listener of listeners) {
    try { listener() } catch { /* Observers do not affect persistence. */ }
  }
}

function publish() {
  notify()
  const channel = broadcast ?? makeChannel()
  try { channel?.postMessage('change') } catch { /* Reads still see committed transactions. */ }
  if (channel !== broadcast) channel?.close()
}

export function subscribeFilesystem(listener: () => void) {
  listeners.add(listener)
  if (!broadcast) {
    broadcast = makeChannel()
    if (broadcast) broadcast.onmessage = (event) => { if (event.data === 'change') notify() }
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      broadcast?.close()
      broadcast = null
    }
  }
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, schemaVersion)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('The virtual disk is waiting for another Vitravell tab to close.'))
    }
    request.onerror = () => reject(new Error('The virtual disk could not be opened.'))
    request.onupgradeneeded = (event) => {
      if (event.oldVersion < 1) {
        const database = request.result
        const entries = database.createObjectStore('entries', { keyPath: 'id' })
        const metadata = database.createObjectStore('metadata')
        const seed = initialSnapshot(readDesktopTime().getTime())
        for (const entry of seed.entries) entries.add(entry)
        metadata.add(seed.nextId, 'nextId')
      }
    }
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
  })
}

export function createFilesystem(factory?: IDBFactory, onChange = () => {}) {
  let opening: Promise<IDBDatabase> | null = null

  function connect() {
    if (!opening) {
      opening = Promise.resolve().then(() => openDatabase(factory ?? globalThis.indexedDB)).then((database) => {
        const invalidate = () => {
          database.close()
          opening = null
        }
        database.onversionchange = invalidate
        database.onclose = invalidate
        return database
      }).catch((failure: unknown) => {
        opening = null
        if (failure instanceof Error && failure.message.startsWith('The virtual disk')) throw failure
        throw new Error('Browser storage is unavailable for the virtual disk.')
      })
    }
    return opening
  }

  async function run<T>(write: boolean, operation: (tree: VirtualTree) => T): Promise<T> {
    const database = await connect()
    const result = await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(['entries', 'metadata'], write ? 'readwrite' : 'readonly')
      const entries = transaction.objectStore('entries')
      const metadata = transaction.objectStore('metadata')
      const files = entries.getAll()
      const sequence = metadata.get('nextId')
      let loaded = 0
      let failure: unknown
      let result: T
      transaction.oncomplete = () => resolve(result)
      transaction.onabort = () => reject(failure ?? new Error('The virtual disk operation failed. No changes were saved.'))
      function apply() {
        if (++loaded !== 2) return
        try {
          if (typeof sequence.result !== 'number') throw new Error('The virtual disk metadata is unavailable.')
          const tree = new VirtualTree({ entries: files.result as Entry[], nextId: sequence.result }, readDesktopTime().getTime())
          result = operation(tree)
          if (write) {
            for (const entry of tree.changed.values()) entries.put(entry)
            for (const id of tree.removed) entries.delete(id)
            metadata.put(tree.sequence, 'nextId')
          }
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      files.onsuccess = apply
      sequence.onsuccess = apply
    })
    if (write) {
      try { onChange() } catch { /* The transaction has already committed. */ }
    }
    return result
  }

  return {
    read: <T>(operation: (tree: VirtualTree) => T) => run(false, operation),
    list: (id: string) => run(false, (tree) => tree.list(id)),
    resolve: (path: string, cwd?: string) => run(false, (tree) => tree.resolve(path, cwd)),
    readFile: (id: string) => run(false, (tree) => tree.read(id)),
    createFile: (parent: string, name: string, text = '') => run(true, (tree) => tree.create(parent, name, 'file', text)),
    createFolder: (parent: string, name: string) => run(true, (tree) => tree.create(parent, name, 'directory')),
    updateFile: (reference: FileRevision, text: string) => run(true, (tree) => tree.update(reference, text)),
    saveAs: (parent: string, name: string, text: string, overwrite?: FileRevision) => run(true, (tree) => tree.saveAs(parent, name, text, overwrite)),
    rename: (id: string, name: string) => run(true, (tree) => tree.rename(id, name)),
    copy: (ids: string[], parent: string) => run(true, (tree) => tree.transfer(ids, parent, 'copy')),
    move: (ids: string[], parent: string) => run(true, (tree) => tree.transfer(ids, parent, 'move')),
    search: (parent: string, query: string) => run(false, (tree) => tree.search(parent, query)),
    trash: (ids: string[]) => run(true, (tree) => tree.trash(ids)),
    restore: (ids: string[], destination?: string) => run(true, (tree) => tree.restore(ids, destination)),
    restoreAll: () => run(true, (tree) => tree.restore(tree.recycled().map(({ id }) => id))),
    purge: (ids: string[]) => run(true, (tree) => tree.purge(ids)),
    empty: () => run(true, (tree) => tree.purge(tree.recycled().map(({ id }) => id))),
    editPaths: <T>(operation: (tree: VirtualTree) => T) => run(true, operation),
    async close() {
      const database = await opening
      database?.close()
      opening = null
    },
  }
}

export const filesystem = createFilesystem(undefined, publish)

export function filesystemError(error: unknown) {
  return error instanceof Error ? error.message : 'The virtual disk operation failed.'
}
