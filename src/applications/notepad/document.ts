export const documentLimit = 100_000
export const draftKey = 'vitravell-notepad-draft-v1'
const historyLimit = 40

export interface DocumentHistory {
  text: string
  past: string[]
  future: string[]
}

export function newHistory(text = ''): DocumentHistory {
  return { text, past: [], future: [] }
}

export function editDocument(history: DocumentHistory, input: string): DocumentHistory {
  const text = input.slice(0, documentLimit)
  if (history.text === text) return history
  return { text, past: [...history.past, history.text].slice(-historyLimit), future: [] }
}

export function undoDocument(history: DocumentHistory): DocumentHistory {
  const text = history.past.at(-1)
  if (text === undefined) return history
  return { text, past: history.past.slice(0, -1), future: [history.text, ...history.future] }
}

export function redoDocument(history: DocumentHistory): DocumentHistory {
  const [text, ...future] = history.future
  if (text === undefined) return history
  return { text, past: [...history.past, history.text], future }
}

export function findNext(text: string, query: string, from: number) {
  if (!query) return -1
  const next = text.indexOf(query, from)
  return next === -1 ? text.indexOf(query) : next
}

export function replaceMatches(text: string, query: string, replacement: string) {
  if (!query) return text
  const parts = text.split(query)
  const size = text.length + (parts.length - 1) * (replacement.length - query.length)
  return size > documentLimit ? null : parts.join(replacement)
}

export function cursorPosition(text: string, offset: number) {
  const lines = text.slice(0, offset).split('\n')
  return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 }
}

export function readDraft() {
  try { return window.localStorage.getItem(draftKey)?.slice(0, documentLimit) ?? null } catch { return null }
}

export function saveDraft(text: string) {
  try {
    window.localStorage.setItem(draftKey, text.slice(0, documentLimit))
    return true
  } catch { return false }
}
