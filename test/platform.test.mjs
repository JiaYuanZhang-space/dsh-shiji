import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import { parseObservationLine, watcherCommand } from '../platform.js'

test('parses both platform observation shapes and strips control characters', () => {
  const win = parseObservationLine(
    JSON.stringify({
      platform: 'win32',
      key: 'win:c:/apps/zed/zed.exe',
      name: '  Zed\u0007  ',
      detail: 'Zed.exe',
      idleMs: 1234.4,
    }),
    'win32',
  )
  assert.deepEqual(win, {
    key: 'win:c:/apps/zed/zed.exe',
    name: 'Zed',
    detail: 'Zed.exe',
    platform: 'win32',
    idleMs: 1234,
  })

  const mac = parseObservationLine(
    JSON.stringify({
      platform: 'darwin',
      key: 'mac:com.microsoft.vscode',
      name: 'Code',
      detail: 'Electron',
      idleMs: 0,
    }),
    'darwin',
  )
  assert.equal(mac.platform, 'darwin')
  assert.equal(mac.key, 'mac:com.microsoft.vscode')
  assert.equal(mac.name, 'Code')
})

test('no foreground app yields a null-key observation; invalid names clear the key', () => {
  const none = parseObservationLine(
    JSON.stringify({ platform: 'win32', key: null, name: null, detail: '', idleMs: 100 }),
    'win32',
  )
  assert.equal(none.key, null)
  assert.equal(none.name, null)
  assert.equal(none.idleMs, 100)

  const missingName = parseObservationLine(
    JSON.stringify({ platform: 'win32', key: 'win:c:/x.exe', name: '   ', idleMs: -3 }),
    'win32',
  )
  assert.equal(missingName.key, null)
  assert.equal(missingName.idleMs, 0)
})

test('malformed lines are ignored and watcher error objects are surfaced', () => {
  assert.equal(parseObservationLine('powershell warning', 'win32'), null)
  assert.equal(parseObservationLine('[]', 'win32'), null)
  assert.throws(
    () => parseObservationLine(JSON.stringify({ error: 'boom' }), 'win32'),
    /boom/,
  )
})

test('watcher commands use fixed local executables and scripts for both systems', () => {
  const win = watcherCommand('win32', 5000, 'C:\\shiji\\watchers', { SystemRoot: 'D:\\Windows' })
  assert.equal(win.command, path.join('D:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'))
  assert.ok(win.args.includes(path.join('C:\\shiji\\watchers', 'windows-watcher.ps1')))
  assert.ok(win.args.includes('5000'))
  assert.ok(win.args.includes('Hidden'))

  const mac = watcherCommand('darwin', 6000, '/plugin/watchers')
  assert.equal(mac.command, '/usr/bin/osascript')
  assert.deepEqual(mac.args.slice(0, 3), [
    '-l',
    'JavaScript',
    path.join('/plugin/watchers', 'macos-watcher.js'),
  ])
  assert.equal(mac.args[3], '6000')
  assert.equal(watcherCommand('linux', 5000), null)
})

test('watcher command clamps the interval to a safe range', () => {
  const small = watcherCommand('darwin', 1, '/x')
  assert.equal(small.args.at(-1), '1000')
  const large = watcherCommand('darwin', 999999, '/x')
  assert.equal(large.args.at(-1), '60000')
})
