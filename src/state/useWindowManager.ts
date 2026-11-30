import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { ManagedWindow, Size, SnapMode, WindowBounds, WindowLaunchOptions } from '../types/window'
import { fitWindow } from '../windows/windowGeometry'

interface PointerInteraction {
  windowId: string
  snap: SnapMode | null
  previousNormalBounds: WindowBounds
}

interface WindowManagerState {
  workspace: Size
  windows: ManagedWindow[]
  interaction: PointerInteraction | null
  showDesktopIds: string[] | null
  setWorkspace: (workspace: Size) => void
  launch: (options: WindowLaunchOptions) => string
  activateTaskbar: (options: WindowLaunchOptions) => void
  focus: (id: string) => void
  setTitle: (id: string, title: string) => void
  restoreAndFocus: (id: string) => void
  minimize: (id: string) => void
  toggleMaximize: (id: string) => void
  close: (id: string, discardConfirmed?: boolean) => boolean
  guardClose: (id: string, guard: () => boolean) => () => void
  toggleShowDesktop: () => void
  resetSession: () => void
  beginInteraction: (id: string) => boolean
  updateInteraction: (id: string, bounds: WindowBounds, snap: SnapMode | null) => void
  endInteraction: (id: string, applySnap: boolean) => void
}

export function activeWindow(windows: ManagedWindow[]) {
  for (let index = windows.length - 1; index >= 0; index -= 1) {
    if (!windows[index].minimized) return windows[index]
  }
}

function applicationWindow(windows: ManagedWindow[], applicationId: string) {
  for (let index = windows.length - 1; index >= 0; index -= 1) {
    if (windows[index].applicationId === applicationId) return windows[index]
  }
}

export function taskbarWindow(windows: ManagedWindow[], applicationId: string) {
  const active = activeWindow(windows)
  return active?.applicationId === applicationId ? active : applicationWindow(windows, applicationId)
}

function raise(windows: ManagedWindow[], window: ManagedWindow) {
  return [...windows.filter(({ id }) => id !== window.id), window]
}

export function createWindowManager() {
  let nextId = 0
  let nextRequest = 0
  const closeGuards = new Map<string, () => boolean>()
  return createStore<WindowManagerState>()((set, get) => ({
    workspace: { width: 0, height: 0 },
    windows: [],
    interaction: null,
    showDesktopIds: null,

    setWorkspace: (workspace) => set((state) => (
      state.workspace.width === workspace.width && state.workspace.height === workspace.height
        ? state
        : { workspace }
    )),

    launch: (options) => {
      const { windows, workspace } = get()
      const existing = options.singleInstance && taskbarWindow(windows, options.applicationId)
      const launchRequest = options.data ? { sequence: ++nextRequest, data: options.data } : undefined
      if (existing) {
        if (launchRequest) {
          set({ windows: raise(windows, { ...existing, minimized: false, launchRequest }) })
          return existing.id
        }
        get().restoreAndFocus(existing.id)
        return existing.id
      }

      const offset = (windows.length % 5) * 22
      const width = Math.max(options.size.width, options.minimumSize.width)
      const height = Math.max(options.size.height, options.minimumSize.height)
      const window: ManagedWindow = {
        id: `window-${++nextId}`,
        applicationId: options.applicationId,
        title: options.title,
        minimumSize: options.minimumSize,
        normalBounds: {
          x: Math.max(0, Math.round((workspace.width - width) / 2) + offset),
          y: Math.max(0, Math.round((workspace.height - height) / 2) + offset),
          width,
          height,
        },
        mode: 'normal',
        minimized: false,
        launchRequest,
      }
      set({ windows: [...windows, window] })
      return window.id
    },

    activateTaskbar: (options) => {
      const { windows, launch, restoreAndFocus, minimize } = get()
      const window = taskbarWindow(windows, options.applicationId)
      if (!window) launch(options)
      else if (activeWindow(windows)?.id === window.id) minimize(window.id)
      else restoreAndFocus(window.id)
    },

    focus: (id) => set((state) => {
      const window = state.windows.find((candidate) => candidate.id === id)
      if (!window || window.minimized || activeWindow(state.windows)?.id === id) return state
      return { windows: raise(state.windows, window) }
    }),

    setTitle: (id, title) => set((state) => {
      const entry = state.windows.find((window) => window.id === id)
      if (!entry || entry.title === title) return state
      return { windows: state.windows.map((window) => window === entry ? { ...window, title } : window) }
    }),

    restoreAndFocus: (id) => set((state) => {
      const window = state.windows.find((candidate) => candidate.id === id)
      if (!window || activeWindow(state.windows)?.id === id) return state
      return { windows: raise(state.windows, { ...window, minimized: false }) }
    }),

    minimize: (id) => set((state) => ({
      windows: state.windows.map((window) => window.id === id ? { ...window, minimized: true } : window),
      interaction: state.interaction?.windowId === id ? null : state.interaction,
    })),

    toggleMaximize: (id) => set((state) => ({
      windows: state.windows.map((window) => window.id === id && !window.minimized
        ? { ...window, mode: window.mode === 'maximized' ? 'normal' : 'maximized' }
        : window),
      interaction: state.interaction?.windowId === id ? null : state.interaction,
    })),

    close: (id, discardConfirmed = false) => {
      if (!get().windows.some((window) => window.id === id)) return false
      if (!discardConfirmed && closeGuards.get(id)?.() === false) {
        get().restoreAndFocus(id)
        return false
      }
      closeGuards.delete(id)
      set((state) => {
        const snapshot = state.showDesktopIds?.filter((windowId) => windowId !== id)
        return {
          windows: state.windows.filter((window) => window.id !== id),
          interaction: state.interaction?.windowId === id ? null : state.interaction,
          showDesktopIds: snapshot?.length ? snapshot : null,
        }
      })
      return true
    },

    guardClose: (id, guard) => {
      closeGuards.set(id, guard)
      return () => {
        if (closeGuards.get(id) === guard) closeGuards.delete(id)
      }
    },

    toggleShowDesktop: () => set((state) => {
      if (state.showDesktopIds) {
        const restore = new Set(state.showDesktopIds)
        return {
          windows: state.windows.map((window) => restore.has(window.id) ? { ...window, minimized: false } : window),
          showDesktopIds: null,
        }
      }
      const visible = state.windows.filter((window) => !window.minimized)
      if (!visible.length) return state
      return {
        windows: state.windows.map((window) => window.minimized ? window : { ...window, minimized: true }),
        showDesktopIds: visible.map(({ id }) => id),
        interaction: null,
      }
    }),

    resetSession: () => {
      closeGuards.clear()
      set({ windows: [], interaction: null, showDesktopIds: null })
    },

    beginInteraction: (id) => {
      const { windows, interaction } = get()
      const window = windows.find((candidate) => candidate.id === id)
      if (interaction || !window || window.minimized) return false
      set({ interaction: { windowId: id, snap: null, previousNormalBounds: window.normalBounds } })
      return true
    },

    updateInteraction: (id, bounds, snap) => set((state) => {
      if (state.interaction?.windowId !== id) return state
      return {
        interaction: { ...state.interaction, snap },
        windows: state.windows.map((window) => window.id === id
          ? { ...window, mode: 'normal', normalBounds: fitWindow(bounds, window.minimumSize, state.workspace) }
          : window),
      }
    }),

    endInteraction: (id, applySnap) => set((state) => {
      if (state.interaction?.windowId !== id) return state
      const { previousNormalBounds, snap } = state.interaction
      return {
        interaction: null,
        windows: applySnap && snap
          ? state.windows.map((window) => window.id === id
            ? { ...window, mode: snap, normalBounds: previousNormalBounds }
            : window)
          : state.windows,
      }
    }),
  }))
}

export const windowManager = createWindowManager()

export function useWindowManager<T>(select: (state: WindowManagerState) => T) {
  return useStore(windowManager, select)
}
