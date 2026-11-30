import { create } from 'zustand'
import { filesystem } from '../system/filesystem/filesystem'

export const useVirtualClipboard = create<{
  contents: { mode: 'copy' | 'cut'; ids: string[] } | null
  put: (mode: 'copy' | 'cut', ids: string[]) => void
  clear: () => void
}>((set) => ({
  contents: null,
  put: (mode, ids) => set({ contents: { mode, ids: [...new Set(ids)] } }),
  clear: () => set({ contents: null }),
}))

export async function pasteVirtualEntries(destination: string, store = filesystem) {
  const selection = useVirtualClipboard.getState().contents
  if (!selection?.ids.length) throw new Error('The virtual clipboard is empty.')
  const entries = await (selection.mode === 'cut' ? store.move(selection.ids, destination) : store.copy(selection.ids, destination))
  if (selection.mode === 'cut' && useVirtualClipboard.getState().contents === selection) useVirtualClipboard.getState().clear()
  return entries
}
