import { create } from 'zustand'
import { readDesktopTime } from '../system/desktopClock'

interface NotificationInput {
  title: string
  message: string
  source: string
  severity?: 'info' | 'warning' | 'error'
}

interface DesktopNotification extends NotificationInput {
  id: string
  timestamp: number
  read: boolean
}

interface NotificationState {
  notices: DesktopNotification[]
  publish: (notice: NotificationInput) => string
  markRead: (id: string) => void
  dismiss: (id: string) => void
  clear: () => void
  reset: () => void
}

let nextId = 0

function createNotice(input: NotificationInput): DesktopNotification {
  return { ...input, id: `notice-${++nextId}`, timestamp: readDesktopTime().getTime(), read: false }
}

function welcome() {
  return createNotice({ title: 'Desktop ready', message: 'Your virtual desktop is ready to use.', source: 'Vitravell OS', severity: 'info' })
}

export const useNotifications = create<NotificationState>()((set) => ({
  notices: [welcome()],
  publish: (input) => {
    const notice = createNotice(input)
    set(({ notices }) => ({ notices: [notice, ...notices] }))
    return notice.id
  },
  markRead: (id) => set(({ notices }) => ({
    notices: notices.map((notice) => notice.id === id ? { ...notice, read: true } : notice),
  })),
  dismiss: (id) => set(({ notices }) => ({ notices: notices.filter((notice) => notice.id !== id) })),
  clear: () => set({ notices: [] }),
  reset: () => set({ notices: [welcome()] }),
}))
