// This fixture supplies the request events used by the adapter, with staged
// writes and serial commits. It is used only by the Node test suite.
export function indexedDatabaseDouble() {
  const databases = new Map()
  let failCommit = false
  let queue = Promise.resolve()

  function database(record) {
    return {
      createObjectStore(name, options) {
        const store = { keyPath: options?.keyPath, values: new Map() }
        record.stores.set(name, store)
        return { add: (value, key) => store.values.set(key ?? value[store.keyPath], structuredClone(value)) }
      },
      close() {},
      transaction(names, mode) {
        const jobs = []
        let staged
        let aborted = false
        const transaction = {
          abort() { aborted = true },
          objectStore(name) {
            const request = (apply) => {
              const result = {}
              jobs.push(() => {
                const store = staged.get(name)
                result.result = apply(store)
                result.onsuccess?.()
              })
              return result
            }
            return {
              getAll: () => request(({ values }) => [...values.values()]),
              get: (key) => request(({ values }) => values.get(key)),
              put: (value, key) => request((store) => store.values.set(key ?? value[store.keyPath], structuredClone(value))),
              delete: (key) => request(({ values }) => values.delete(key)),
            }
          },
        }
        queue = queue.then(() => {
          staged = structuredClone(record.stores)
          for (let index = 0; index < jobs.length && !aborted; index++) jobs[index]()
          if (mode === 'readwrite' && failCommit) { failCommit = false; aborted = true }
          if (aborted) transaction.onabort?.()
          else {
            if (mode === 'readwrite') record.stores = staged
            transaction.oncomplete?.()
          }
        })
        return transaction
      },
    }
  }

  return {
    failNextCommit() { failCommit = true },
    open(name, version) {
      const request = {}
      queueMicrotask(() => {
        let record = databases.get(name)
        if (!record) {
          record = { version: 0, stores: new Map() }
          databases.set(name, record)
        }
        request.result = database(record)
        if (record.version < version) {
          request.onupgradeneeded?.({ oldVersion: record.version })
          record.version = version
        }
        request.onsuccess?.()
      })
      return request
    },
  }
}
