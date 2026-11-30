import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'vite'

test('production serves only local assets and excludes browser profiling from the bundle', async () => {
  const bundle = await build({ build: { write: false }, logLevel: 'silent' })
  const outputs = Array.isArray(bundle) ? bundle.flatMap((entry) => entry.output) : bundle.output
  const html = String(outputs.find((file) => file.fileName === 'index.html').source)
  const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1]?.replaceAll('&#39;', "'")
  assert(csp)
  for (const directive of ["script-src 'self'", "style-src 'self'", "img-src 'self'", "connect-src 'none'", "frame-src 'none'"]) {
    assert(csp.includes(directive), directive)
  }
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/)
  assert(html.indexOf('Content-Security-Policy') < html.indexOf('<script'))
  for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert(path.startsWith('./assets/'), path)
  const script = outputs.filter((file) => file.type === 'chunk').map((file) => file.code).join('\n')
  assert.doesNotMatch(script, /navigator\.(?:connection|userAgent|clipboard)|getEntriesByType\(|getDisplayMedia|showOpenFilePicker|showSaveFilePicker|sendBeacon|new WebSocket|localStorage\.clear/)
  assert.match(script, /vitravell-appearance-v1/)
  assert.match(script, /vitravell-notepad-draft-v1/)
  assert.match(script, /vitravell-filesystem-v1/)
  assert.doesNotMatch(script, /showDirectoryPicker|requestPermission|navigator\.storage|deleteDatabase\(/)
})
