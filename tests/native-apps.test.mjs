import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  cacheDir: 'node_modules/.vite-native-apps-tests',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
})
after(() => vite.close())
const load = (path) => vite.ssrLoadModule(`/src/${path}`)
const { applications, findApplications, getApplication, launchApplication, launchOptions } = await load('applications/applicationRegistry.ts')
const { windowManager, activeWindow, taskbarWindow } = await load('state/useWindowManager.ts')
const { restartVirtualSession } = await load('system/virtualSession.ts')
const notepad = await load('applications/notepad/document.ts')
const calculator = await load('applications/calculator/arithmetic.ts')
const { runVirtualCommand } = await load('applications/terminal/commands.ts')

test('Notepad undoes and redoes edits, tracks cursor position, finds and replaces literal text', () => {
  const { newHistory, editDocument, undoDocument, redoDocument, cursorPosition, findNext, replaceMatches, documentLimit } = notepad
  const original = newHistory('First\nSecond')
  const changed = editDocument(original, 'First\nSecond draft')
  assert.equal(undoDocument(changed).text, original.text)
  assert.equal(redoDocument(undoDocument(changed)).text, changed.text)
  assert.equal(editDocument(undoDocument(changed), 'Different').future.length, 0)
  assert.deepEqual(cursorPosition(changed.text, 8), { line: 2, column: 3 })
  assert.equal(findNext('a dog and a cat', 'dog', 6), 2)
  assert.equal(findNext('a dog', 'missing', 0), -1)
  assert.equal(replaceMatches('a.* a.*', '.*', '$&'), 'a$& a$&')
  assert.equal(replaceMatches('aa', 'a', 'b'.repeat(documentLimit)), null)
  assert.equal(editDocument(original, 'x'.repeat(documentLimit + 1)).text.length, documentLimit)
})

test('only the explicit Notepad draft key is touched and restart preserves draft text', () => {
  const storage = new Map([['unrelated-test-key', 'keep this']])
  globalThis.window = { localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  } }
  try {
    assert.equal(notepad.readDraft(), null)
    assert.equal(notepad.saveDraft('Fictional draft'), true)
    restartVirtualSession()
    assert.equal(notepad.readDraft(), 'Fictional draft')
    assert.deepEqual([...storage], [['unrelated-test-key', 'keep this'], ['vitravell-notepad-draft-v1', 'Fictional draft']])
    globalThis.window = { get localStorage() { throw new Error('blocked') } }
    assert.equal(notepad.readDraft(), null)
    assert.equal(notepad.saveDraft('In memory'), false)
  } finally {
    delete globalThis.window
  }
})

test('Calculator handles arithmetic, decimals, repeated equals and entry controls', () => {
  const { initialCalculator, pressCalculator, calculatorKey } = calculator
  const run = (...keys) => keys.reduce(pressCalculator, initialCalculator)
  assert.equal(run('0', '.', '1', '+', '0', '.', '2', '=').entry, '0.3')
  assert.equal(run('2', '+', '3', '=', '=', '=').entry, '11')
  assert.equal(run('4', '+', '*', '2', '=').entry, '8')
  assert.equal(run('4', '+', '9', 'CE', '2', '=').entry, '6')
  assert.equal(run('9', '2', 'Backspace', 'Sign').entry, '-9')
  assert.equal(run('2', '0', '0', '+', '1', '0', '%', '=').entry, '220')
  assert.equal(run('5', '0', '*', '5', '%', '=').entry, '2.5')
  assert.equal(run('8', '-', '2', '*', '3', '=').entry, '18')
  assert.equal(run('9', '/', '0', '=').error, 'Cannot divide by zero')
  assert.equal(run('9', '/', '0', '=', '7').entry, '7')
  assert.equal(run(...'123456789012345').entry, '123456789012')
  assert.equal(run('1', '0', '*', '1', '0', '=', ...Array(100).fill('=')).error, 'Overflow')
  assert.equal(calculatorKey('Enter'), '=')
  assert.equal(calculatorKey('Delete'), 'CE')
  assert.equal(calculatorKey('x'), null)
})

test('Terminal handles the allowlist and returns markup and shell-like text as plain output', () => {
  const list = () => applications.filter((app) => app.available).map(({ name }) => name)
  const command = (input, history = []) => runVirtualCommand(input, history, list)
  assert.deepEqual(command('whoami'), { kind: 'output', lines: ['Guest'] })
  assert.deepEqual(command('echo <b>Fictional</b> | echo test'), { kind: 'output', lines: ['<b>Fictional</b> | echo test'] })
  assert.match(command('unknown').lines[0], /Unknown virtual command/)
  assert.deepEqual(command('clear'), { kind: 'clear' })
  assert.deepEqual(command('exit'), { kind: 'exit' })
  assert(command('apps').lines.includes('Notepad'))
  assert.equal(command('history', ['help', 'history']).lines[1], '2  history')
  assert.match(command('date').lines[0], /\d{2}:\d{2} UTC$/)
  assert.match(command('version').lines[0], /^Vitravell OS \d+\.\d+\.\d+$/)
  assert.match(command('about').lines[1], /virtual desktop/)
  assert.equal(command('help').lines.length, 10)
})

test('native windows share stacking, close guards, focus, minimization and session restart', () => {
  restartVirtualSession()
  const state = windowManager.getState
  state().setWorkspace({ width: 1100, height: 720 })
  const entries = ['notepad', 'calculator', 'terminal', 'about'].map((app) => [app, launchApplication(app)])
  const ids = Object.fromEntries(entries)
  assert.equal(new Set(Object.values(ids)).size, 4)
  assert.equal(activeWindow(state().windows).id, ids.about)
  assert(state().windows.every((window) => !window.minimized))
  assert.equal(launchApplication('notepad'), ids.notepad)
  assert.equal(activeWindow(state().windows).id, ids.notepad)
  state().minimize(ids.notepad)
  let prompted = 0
  const unguard = state().guardClose(ids.notepad, () => { prompted += 1; return false })
  assert.equal(state().close(ids.notepad), false)
  assert.equal(prompted, 1)
  assert.equal(activeWindow(state().windows).id, ids.notepad)
  assert.equal(state().close(ids.notepad, true), true)
  unguard()
  assert.equal(taskbarWindow(state().windows, 'notepad'), undefined)
  const reopened = launchApplication('notepad')
  assert.notEqual(reopened, ids.notepad)
  state().toggleMaximize(ids.calculator)
  state().minimize(ids.terminal)
  state().toggleShowDesktop()
  state().toggleShowDesktop()
  assert.equal(taskbarWindow(state().windows, 'terminal').minimized, true)
  assert.equal(taskbarWindow(state().windows, 'calculator').mode, 'maximized')
  state().activateTaskbar(launchOptions(getApplication('terminal')))
  assert.equal(activeWindow(state().windows).id, ids.terminal)
  restartVirtualSession()
  assert.deepEqual(state().windows, [])
})

test('new applications render with shared chrome and are searchable without new desktop pins', async () => {
  const { StartMenu } = await load('desktop/StartMenu.tsx')
  const { projectInfo } = await load('system/projectInfo.ts')
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(projectInfo.version, manifest.version)
  const start = renderToStaticMarkup(createElement(StartMenu))
  assert.match(start, /title="About Vitravell"/)
  const descriptors = [
    ['notepad', 'Notepad', /Document text/, /Save browser draft/],
    ['calculator', 'Calculator', /Calculator display/, /Clear entry/],
    ['terminal', 'Vitravell Terminal', /Virtual terminal command/, /Type help for available commands/],
    ['about', 'About Vitravell', /Virtual session: Guest/, />OK<\/button>/],
  ]
  for (const [id, title, content, action] of descriptors) {
    const app = getApplication(id)
    assert(app.available && !app.desktop && !app.taskbarPin)
    assert(findApplications(title).includes(app))
    const windowId = launchApplication(id)
    const window = windowManager.getState().windows.find((entry) => entry.id === windowId)
    const html = renderToStaticMarkup(createElement(app.Frame, { window, active: true, stack: 0 }))
    assert.match(html, /aria-label="Minimize"/)
    assert.match(html, /aria-label="Maximize"/)
    assert.match(html, content)
    assert.match(html, action)
  }
  restartVirtualSession()
})
