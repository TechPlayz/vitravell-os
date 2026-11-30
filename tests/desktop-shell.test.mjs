import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  cacheDir: 'node_modules/.vite-desktop-shell-tests',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
})
after(() => vite.close())

const load = (path) => vite.ssrLoadModule(`/src/${path}`)
const { applications, findApplications, launchApplication } = await load('applications/applicationRegistry.ts')
const { useDesktopShell } = await load('state/useDesktopShell.ts')
const { useAppearance, appearanceDefaults } = await load('state/useAppearance.ts')
const { useMaterialPreview } = await load('state/useMaterialPreview.ts')
const { useNotifications } = await load('state/useNotifications.ts')
const { createWindowManager, windowManager } = await load('state/useWindowManager.ts')
const { calendarGrid, calendarMonthLabel, monthOf, moveMonth } = await load('system/desktopCalendar.ts')
const { restartVirtualSession } = await load('system/virtualSession.ts')

test('the registry supplies all shortcuts and search excludes unavailable apps from launch', () => {
  assert.equal(new Set(applications.map(({ id }) => id)).size, applications.length)
  assert.deepEqual(applications.filter((app) => app.desktop).map(({ id }) => id), ['computer', 'documents', 'recycle-bin', 'material-preview'])
  assert.deepEqual(findApplications('').map(({ name }) => name), [
    'About Vitravell', 'Calculator', 'Computer', 'Documents', 'File Explorer', 'Material Preview', 'Notepad', 'Pictures', 'Recycle Bin', 'Vitravell Terminal',
  ])
  assert.equal(findApplications('GLASS utilities')[0].id, 'material-preview')
  assert.deepEqual(findApplications('external search'), [])
  restartVirtualSession()
  assert.equal(launchApplication('unavailable-test-app'), undefined)
  assert.deepEqual(useDesktopShell.getState().recentApps, [])
  const id = launchApplication('material-preview')
  assert.equal(launchApplication('material-preview'), id)
  assert.equal(windowManager.getState().windows.length, 1)
  assert.deepEqual(useDesktopShell.getState().recentApps, ['material-preview'])
})

test('UTC calendar uses Monday-first weeks, leap day, and year rollover', () => {
  const february = { year: 2024, month: 1 }
  const grid = calendarGrid(february)
  assert(grid.every((week) => week.length === 7))
  assert.deepEqual(grid[0], [null, null, null, 1, 2, 3, 4])
  assert.equal(grid.flat().filter(Boolean).at(-1), 29)
  assert.equal(calendarGrid({ year: 2100, month: 1 }).flat().filter(Boolean).at(-1), 28)
  assert.deepEqual(moveMonth({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 })
  assert.deepEqual(moveMonth({ year: 2026, month: 0 }, -1), { year: 2025, month: 11 })
  assert.deepEqual(monthOf(new Date('2026-12-01T00:00:00Z')), { year: 2026, month: 11 })
  assert.equal(calendarMonthLabel(february), 'February 2024')
})

test('Show Desktop restores just its snapshot and discards closed windows', () => {
  const state = createWindowManager().getState
  state().setWorkspace({ width: 900, height: 600 })
  const spec = { applicationId: 'test', title: 'Test', size: { width: 300, height: 230 }, minimumSize: { width: 200, height: 150 } }
  const before = state().launch(spec)
  const previouslyMinimized = state().launch(spec)
  const closed = state().launch(spec)
  state().minimize(previouslyMinimized)
  state().toggleMaximize(before)
  state().toggleShowDesktop()
  assert.deepEqual(state().showDesktopIds, [before, closed])
  assert(state().windows.every((window) => window.minimized))
  state().close(closed)
  const during = state().launch(spec)
  state().toggleShowDesktop()
  const windows = Object.fromEntries(state().windows.map((window) => [window.id, window]))
  assert.equal(windows[before].minimized, false)
  assert.equal(windows[before].mode, 'maximized')
  assert.equal(windows[previouslyMinimized].minimized, true)
  assert.equal(windows[during].minimized, false)
  assert.equal(windows[closed], undefined)
  assert.equal(state().showDesktopIds, null)
})

test('virtual restart closes overlapping, maximized and minimized windows and can launch again', () => {
  const manager = windowManager.getState
  restartVirtualSession()
  manager().setWorkspace({ width: 900, height: 600 })
  const spec = { applicationId: 'restart-test', title: 'Restart test', size: { width: 300, height: 230 }, minimumSize: { width: 200, height: 150 } }
  const a = manager().launch(spec)
  const b = manager().launch(spec)
  const c = manager().launch(spec)
  assert(manager().windows[1].normalBounds.x < manager().windows[0].normalBounds.x + 300)
  manager().toggleMaximize(b)
  manager().minimize(c)
  assert.equal(manager().windows.find(({ id }) => id === b).mode, 'maximized')
  assert.equal(manager().windows.find(({ id }) => id === c).minimized, true)
  restartVirtualSession()
  assert.deepEqual(manager().windows, [])
  assert.equal(manager().interaction, null)
  assert.equal(manager().showDesktopIds, null)
  assert.deepEqual(manager().workspace, { width: 900, height: 600 })
  const reopened = manager().launch(spec)
  assert.notEqual(reopened, a)
  assert.equal(manager().windows[0].minimized, false)
  restartVirtualSession()
})

test('notification rules support unread, read, dismiss, and clear', () => {
  const state = useNotifications.getState
  state().reset()
  const first = state().notices[0]
  const second = state().publish({ title: 'Test notice', message: 'Internal test', source: 'Test app', severity: 'warning' })
  assert.notEqual(first.id, second)
  assert(Number.isFinite(state().notices[0].timestamp))
  assert.equal(state().notices[0].read, false)
  state().markRead(second)
  assert.equal(state().notices[0].read, true)
  state().dismiss(first.id)
  assert.deepEqual(state().notices.map(({ id }) => id), [second])
  state().clear()
  assert.deepEqual(state().notices, [])
})

test('appearance preferences persist independently of preview mode and virtual restart', async () => {
  const storage = new Map()
  globalThis.window = { localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  } }
  try {
    const appearance = useAppearance.getState
    appearance().setTransparency(81)
    appearance().setTint('pine')
    appearance().setAnimations(false)
    const key = 'vitravell-appearance-v1'
    assert.deepEqual(JSON.parse(storage.get(key)).state, { tint: 'pine', transparency: 81, animations: false })
    useMaterialPreview.getState().setAppearance('inactive')
    useDesktopShell.getState().selectShortcut('material-preview')
    launchApplication('material-preview')
    windowManager.getState().toggleShowDesktop()
    useNotifications.getState().publish({ title: 'Transient notice', message: 'Test reset', source: 'Vitravell OS' })
    restartVirtualSession()
    assert.deepEqual(windowManager.getState().windows, [])
    assert.equal(windowManager.getState().showDesktopIds, null)
    assert.deepEqual(useDesktopShell.getState().recentApps, [])
    assert.equal(useDesktopShell.getState().selectedShortcut, null)
    assert.equal(useMaterialPreview.getState().appearance, 'active')
    assert.deepEqual(useNotifications.getState().notices, [])
    assert.equal(appearance().tint, 'pine')
    assert.equal(appearance().transparency, 81)
    assert.equal(appearance().animations, false)
    storage.set(key, JSON.stringify({ state: { tint: 'invalid', transparency: 200, animations: true }, version: 0 }))
    await useAppearance.persist.rehydrate()
    assert.equal(appearance().tint, 'pine')
    assert.equal(appearance().transparency, 100)
    assert.equal(appearance().animations, true)
    appearance().reset()
    assert.deepEqual(JSON.parse(storage.get(key)).state, appearanceDefaults)
  } finally {
    delete globalThis.window
  }
})

test('panels render their keyboard targets, controls, and static representation', async () => {
  const { StartMenu, nextStartIndex } = await load('desktop/StartMenu.tsx')
  const { QuickSettings, CalendarFlyout, NotificationFlyout } = await load('desktop/TrayFlyouts.tsx')
  const { LockScreen, RestartConfirmation } = await load('desktop/SessionOverlays.tsx')
  const { MaterialPreviewThumbnail } = await load('applications/material-preview/MaterialPreview.tsx')
  const render = (component) => renderToStaticMarkup(createElement(component))
  const start = render(StartMenu)
  for (const text of ['Pinned', 'Recently launched', 'Material Preview', 'All Applications', 'Guest', 'Computer', 'Search applications', 'Lock Vitravell', 'Restart Vitravell']) {
    assert(start.includes(text), text)
  }
  assert.equal(nextStartIndex(-1, 3, 1), 0)
  assert.equal(nextStartIndex(0, 3, -1), 2)
  assert.equal(nextStartIndex(2, 3, 1), 0)
  assert.equal(nextStartIndex(0, 0, 1), -1)
  assert.match(render(QuickSettings), /type="range"/)
  assert.match(render(QuickSettings), /Enable animations/)
  const calendar = render(CalendarFlyout)
  assert.equal([...calendar.matchAll(/scope="col"/g)].length, 7)
  assert.match(calendar, /aria-current="date"/)
  assert.match(calendar, /Previous month/)
  assert.match(calendar, /Next month/)
  assert.match(render(NotificationFlyout), /Desktop ready/)
  assert.match(render(LockScreen), /Unlock/)
  assert.match(render(RestartConfirmation), /Cancel/)
  assert.doesNotMatch(render(MaterialPreviewThumbnail), /<(input|button)\b/)
})

test('overlay geometry clamps both anchor alignments inside the viewport', async () => {
  const { anchoredOverlayPosition } = await load('desktop/DesktopOverlaySurface.tsx')
  const { contextMenuPosition } = await load('utilities/contextMenuPosition.ts')
  assert.equal(anchoredOverlayPosition({ left: 8, right: 50 }, 402, 800, 'start'), 8)
  assert.equal(anchoredOverlayPosition({ left: 744, right: 790 }, 290, 800, 'end'), 500)
  assert.equal(anchoredOverlayPosition({ left: 190, right: 200 }, 310, 318, 'start'), 4)
  assert.deepEqual(contextMenuPosition({ x: 319, y: 239 }, { width: 174, height: 130 }, { width: 320, height: 240 }), { x: 142, y: 106 })
})
