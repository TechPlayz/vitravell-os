import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  cacheDir: 'node_modules/.vite-phase-03-tests',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
})
after(() => vite.close())

const { activeWindow, createWindowManager, taskbarWindow } = await vite.ssrLoadModule('/src/state/useWindowManager.ts')
const { windowBounds, getSnapTarget } = await vite.ssrLoadModule('/src/windows/windowGeometry.ts')
const { resolveWindowGesture, startWindowGesture } = await vite.ssrLoadModule('/src/windows/windowGesture.ts')

const workspace = { width: 1001, height: 700 }
const specification = {
  applicationId: 'test-a',
  title: 'Test Window',
  size: { width: 400, height: 300 },
  minimumSize: { width: 220, height: 180 },
  singleInstance: true,
}

function setup() {
  const store = createWindowManager()
  const state = store.getState
  state().setWorkspace(workspace)
  const windowById = (id) => state().windows.find((window) => window.id === id)
  return { state, windowById }
}

function updateGesture(state, window, start, pointer, edge) {
  const gesture = startWindowGesture(window, state().workspace, start, edge)
  const { bounds, snap } = resolveWindowGesture(gesture, pointer, state().workspace)
  assert.equal(state().beginInteraction(window.id), true)
  state().updateInteraction(window.id, bounds, snap)
  return gesture
}

test('overlapping windows have independent geometry and focus follows stacking', () => {
  const { state, windowById } = setup()
  const a = state().launch(specification)
  const b = state().launch({ ...specification, applicationId: 'test-b' })
  const aBounds = windowById(a).normalBounds
  const bBounds = windowById(b).normalBounds
  assert.notEqual(a, b)
  assert.equal(bBounds.x, aBounds.x + 22)
  assert.equal(activeWindow(state().windows).id, b)
  state().focus(a)
  assert.deepEqual(state().windows.map(({ id }) => id), [b, a])
  const start = { x: aBounds.x + 100, y: aBounds.y + 20 }
  updateGesture(state, windowById(a), start, { x: start.x + 32, y: start.y + 45 })
  state().endInteraction(a, true)
  assert.deepEqual(windowById(a).normalBounds, { ...aBounds, x: aBounds.x + 32, y: aBounds.y + 45 })
  assert.deepEqual(windowById(b).normalBounds, bBounds)
  state().minimize(a)
  state().focus(a)
  assert.equal(activeWindow(state().windows).id, b)
  state().close(b)
  assert.equal(activeWindow(state().windows), undefined)
})

test('taskbar opens, focuses, minimizes, and restores without duplicating a single-instance application', () => {
  const { state, windowById } = setup()
  state().activateTaskbar(specification)
  const a = activeWindow(state().windows).id
  const b = state().launch({ ...specification, applicationId: 'test-b' })
  state().activateTaskbar(specification)
  assert.equal(activeWindow(state().windows).id, a)
  state().activateTaskbar(specification)
  assert.equal(taskbarWindow(state().windows, specification.applicationId).minimized, true)
  assert.equal(activeWindow(state().windows).id, b)
  state().activateTaskbar(specification)
  assert.equal(activeWindow(state().windows).id, a)
  assert.equal(state().launch(specification), a)
  assert.equal(state().windows.length, 2)
  state().close(a)
  assert.equal(windowById(a), undefined)
  assert.equal(taskbarWindow(state().windows, specification.applicationId), undefined)
  assert.notEqual(state().launch(specification), a)
  const multi = { ...specification, singleInstance: false }
  assert.notEqual(state().launch(multi), state().launch(multi))
})

test('maximizing and restoring preserve normal bounds across minimize and workspace resize', () => {
  const { state, windowById } = setup()
  const id = state().launch(specification)
  const original = windowBounds(windowById(id), workspace)
  state().toggleMaximize(id)
  assert.deepEqual(windowBounds(windowById(id), workspace), { x: 0, y: 0, ...workspace })
  state().minimize(id)
  state().toggleMaximize(id)
  assert.equal(windowById(id).mode, 'maximized')
  state().activateTaskbar(specification)
  const small = { width: 210, height: 110 }
  state().setWorkspace(small)
  assert.deepEqual(windowBounds(windowById(id), small), { x: 0, y: 0, ...small })
  state().toggleMaximize(id)
  assert.equal(windowById(id).mode, 'normal')
  assert.deepEqual(windowBounds(windowById(id), small), { x: 0, y: 0, ...small })
  state().setWorkspace(workspace)
  assert.deepEqual(windowBounds(windowById(id), workspace), original)
})

test('all eight resize handles move the expected edges and enforce minimum and workspace bounds', () => {
  const { state, windowById } = setup()
  const id = state().launch(specification)
  const window = windowById(id)
  const base = windowBounds(window, workspace)
  const start = { x: 400, y: 300 }
  const pointer = { x: 425, y: 330 }
  const { x, y, width, height } = base
  const expected = {
    n: { x, y: y + 30, width, height: height - 30 },
    ne: { x, y: y + 30, width: width + 25, height: height - 30 },
    e: { x, y, width: width + 25, height },
    se: { x, y, width: width + 25, height: height + 30 },
    s: { x, y, width, height: height + 30 },
    sw: { x: x + 25, y, width: width - 25, height: height + 30 },
    w: { x: x + 25, y, width: width - 25, height },
    nw: { x: x + 25, y: y + 30, width: width - 25, height: height - 30 },
  }
  for (const [edge, bounds] of Object.entries(expected)) {
    const gesture = startWindowGesture(window, workspace, start, edge)
    assert.deepEqual(resolveWindowGesture(gesture, pointer, workspace), { bounds, snap: null }, edge)
  }
  const northwest = startWindowGesture(window, workspace, start, 'nw')
  const minimum = resolveWindowGesture(northwest, { x: 900, y: 900 }, workspace).bounds
  assert.equal(minimum.width, specification.minimumSize.width)
  assert.equal(minimum.height, specification.minimumSize.height)
  const expanded = resolveWindowGesture(northwest, { x: -900, y: -900 }, workspace).bounds
  assert.deepEqual(expanded, { x: 0, y: 0, width: x + width, height: y + height })
})

test('left, right, and top snap previews apply after release and keep previous normal bounds', () => {
  const { state, windowById } = setup()
  const start = { x: 450, y: 210 }
  const targets = [
    [{ x: 1, y: 200 }, 'left', { x: 0, y: 0, width: 500, height: 700 }],
    [{ x: 1000, y: 200 }, 'right', { x: 500, y: 0, width: 501, height: 700 }],
    [{ x: 450, y: 1 }, 'maximized', { x: 0, y: 0, ...workspace }],
  ]
  for (const [point, mode, bounds] of targets) {
    const id = state().launch(specification)
    const original = windowById(id).normalBounds
    updateGesture(state, windowById(id), start, point)
    assert.equal(state().interaction.snap, mode)
    assert.equal(windowById(id).mode, 'normal')
    state().endInteraction(id, true)
    assert.equal(state().interaction, null)
    assert.equal(windowById(id).mode, mode)
    assert.deepEqual(windowBounds(windowById(id), workspace), bounds)
    assert.deepEqual(windowById(id).normalBounds, original)
    updateGesture(state, windowById(id), { x: bounds.x + 125, y: 20 }, { x: 550, y: 250 })
    state().endInteraction(id, true)
    assert.equal(windowById(id).mode, 'normal')
    assert.equal(windowById(id).normalBounds.width, original.width)
    assert.equal(windowById(id).normalBounds.height, original.height)
    state().close(id)
  }
})

test('leaving an edge clears the snap preview, cancellation skips the snap, and the taskbar area is excluded', () => {
  const { state, windowById } = setup()
  const id = state().launch(specification)
  const start = { x: 450, y: 210 }
  const gesture = updateGesture(state, windowById(id), start, { x: 2, y: 200 })
  assert.equal(state().interaction.snap, 'left')
  const moved = resolveWindowGesture(gesture, { x: 300, y: 350 }, workspace)
  state().updateInteraction(id, moved.bounds, moved.snap)
  assert.equal(state().interaction.snap, null)
  const left = resolveWindowGesture(gesture, { x: 2, y: 200 }, workspace)
  state().updateInteraction(id, left.bounds, left.snap)
  state().endInteraction(id, false)
  assert.equal(state().interaction, null)
  assert.equal(windowById(id).mode, 'normal')
  assert.equal(getSnapTarget({ x: 2, y: workspace.height + 1 }, workspace), null)
})

test('shell renders the original shortcuts, pin and UTC clock', async () => {
  const { Desktop } = await vite.ssrLoadModule('/src/desktop/Desktop.tsx')
  const { formatDesktopClock } = await vite.ssrLoadModule('/src/system/desktopClock.ts')
  const html = renderToStaticMarkup(createElement(Desktop))
  for (const label of ['Computer (unavailable)', 'Documents (unavailable)', 'Recycle Bin (unavailable)', 'Material Preview', 'System tray', 'UTC']) {
    assert(html.includes(label), label)
  }
  assert.match(html, /data-running="false"/)
  assert.deepEqual(formatDesktopClock(new Date('2026-12-01T00:03:00Z')), { time: '00:03', date: '01 Dec 2026' })
})

test('shared chrome exposes controls and isolates focus from the material demonstration', async () => {
  const { WindowFrame } = await vite.ssrLoadModule('/src/windows/WindowFrame.tsx')
  const { MaterialPreviewWindow } = await vite.ssrLoadModule('/src/applications/material-preview/MaterialPreview.tsx')
  const { state, windowById } = setup()
  const id = state().launch(specification)
  const normal = renderToStaticMarkup(createElement(MaterialPreviewWindow, { window: windowById(id), active: true, stack: 0 }))
  assert.match(normal, /aria-label="Minimize"/)
  assert.match(normal, /aria-label="Maximize"/)
  assert.match(normal, /aria-label="Close"/)
  assert.match(normal, />Window frame</)
  assert.match(normal, />Glass tint</)
  assert.equal([...normal.matchAll(/class="window__resize"/g)].length, 8)
  const inactive = renderToStaticMarkup(createElement(WindowFrame, { window: windowById(id), active: false, stack: 0, appearance: 'active' }))
  assert.match(inactive, /data-active="false" data-appearance="inactive"/)
  const demonstration = renderToStaticMarkup(createElement(WindowFrame, { window: windowById(id), active: true, stack: 0, appearance: 'inactive' }))
  assert.match(demonstration, /data-active="true" data-appearance="inactive"/)
  state().toggleMaximize(id)
  const maximized = renderToStaticMarkup(createElement(WindowFrame, { window: windowById(id), active: true, stack: 0 }))
  assert.match(maximized, /aria-label="Restore"/)
  assert.doesNotMatch(maximized, /class="window__resize"/)
  state().minimize(id)
  const minimized = renderToStaticMarkup(createElement(WindowFrame, { window: windowById(id), active: false, stack: 0 }))
  assert.match(minimized, /inert=""/)
})
