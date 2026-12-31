import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { JSDOM } from 'jsdom'

import { ShijiEngine, ShijiError, buildSnapshot, freshState } from '../engine.js'
import { createHostSurface } from '../index.js'

const require = createRequire(import.meta.url)
const here = path.dirname(fileURLToPath(import.meta.url))
const clientSource = fs.readFileSync(path.join(here, '..', 'client.js'), 'utf8')
const React = require('react')

// One DOM realm for this test file. Node's test runner isolates files in
// separate child processes, so replacing browser globals here is contained.
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
})
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Node',
  'Event',
  'KeyboardEvent',
  'MouseEvent',
  'MutationObserver',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
]) {
  Object.defineProperty(globalThis, key, {
    value: dom.window[key],
    configurable: true,
    writable: true,
  })
}
Object.defineProperty(globalThis, 'navigator', {
  value: dom.window.navigator,
  configurable: true,
})
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { act, render, screen, fireEvent, waitFor, within, cleanup } = await import(
  '@testing-library/react'
)

const APP_DEFS = {
  zed: {
    key: 'win:c:/apps/zed/zed.exe',
    name: 'Zed',
    detail: 'Zed.exe',
    platform: 'win32',
    idleMs: 0,
  },
  wechat: {
    key: 'win:c:/apps/wechat/wechat.exe',
    name: '微信',
    detail: 'WeChat.exe',
    platform: 'win32',
    idleMs: 0,
  },
  edge: {
    key: 'win:c:/apps/edge/msedge.exe',
    name: 'Microsoft Edge',
    detail: 'msedge.exe',
    platform: 'win32',
    idleMs: 0,
  },
  hbuilder: {
    key: 'win:c:/apps/hbuilder/hbuilderx.exe',
    name: 'HBuilderX',
    detail: 'HBuilderX.exe',
    platform: 'win32',
    idleMs: 0,
  },
  ding: {
    key: 'win:c:/apps/dingding/dingtalk.exe',
    name: '钉钉',
    detail: 'DingTalk.exe',
    platform: 'win32',
    idleMs: 0,
  },
  devtools: {
    key: 'win:c:/apps/devtools/wechat-devtools.exe',
    name: '微信开发者工具',
    detail: '微信开发者工具.exe',
    platform: 'win32',
    idleMs: 0,
  },
  terminal: {
    key: 'win:c:/apps/terminal/windowsterminal.exe',
    name: 'Windows Terminal',
    detail: 'WindowsTerminal.exe',
    platform: 'win32',
    idleMs: 0,
  },
  notion: {
    key: 'win:c:/apps/notion/notion.exe',
    name: 'Notion',
    detail: 'Notion.exe',
    platform: 'win32',
    idleMs: 0,
  },
  figma: {
    key: 'win:c:/apps/figma/figma.exe',
    name: 'Figma',
    detail: 'Figma.exe',
    platform: 'win32',
    idleMs: 0,
  },
}

const DAY_PLANS = {
  '2026-12-24': [
    ['zed', 9, 10, 40],
    ['edge', 14, 0, 50],
    ['ding', 10, 0, 40],
  ],
  '2026-12-25': [
    ['zed', 9, 30, 70],
    ['wechat', 11, 0, 50],
    ['edge', 15, 0, 60],
    ['ding', 14, 0, 30],
  ],
  '2026-12-26': [
    ['zed', 10, 0, 30],
    ['edge', 11, 0, 35],
    ['wechat', 16, 0, 25],
  ],
  '2026-12-27': [
    ['zed', 9, 0, 80],
    ['wechat', 10, 40, 55],
    ['edge', 13, 0, 70],
    ['hbuilder', 15, 0, 45],
  ],
  '2026-12-28': [
    ['zed', 9, 0, 55],
    ['wechat', 11, 0, 40],
    ['edge', 14, 0, 55],
    ['hbuilder', 10, 0, 30],
  ],
  '2026-12-29': [
    ['zed', 9, 0, 65],
    ['notion', 10, 30, 45],
    ['wechat', 13, 30, 40],
    ['edge', 14, 30, 50],
    ['ding', 16, 0, 30],
    ['figma', 17, 0, 20],
  ],
  '2026-12-30': [
    ['zed', 9, 15, 75],
    ['wechat', 10, 35, 48],
    ['edge', 11, 30, 42],
    ['hbuilder', 13, 20, 35],
    ['zed', 14, 5, 37],
    ['ding', 15, 5, 22],
    ['devtools', 15, 35, 15],
    ['terminal', 15, 55, 12],
    ['notion', 16, 5, 6],
  ],
}

function localMs(dateKey, hour = 0, minute = 0) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime()
}

function buildFixtureState(now) {
  const state = freshState()
  state.watchlist = [APP_DEFS.zed.key, APP_DEFS.wechat.key, APP_DEFS.edge.key]
  state.apps = {}
  for (const app of Object.values(APP_DEFS)) {
    state.apps[app.key] = { name: app.name, detail: app.detail, platform: app.platform }
  }
  const recent = {}
  for (const [date, plan] of Object.entries(DAY_PLANS)) {
    const day = { apps: {}, intervals: [] }
    for (const [alias, hour, minute, duration] of plan) {
      const app = APP_DEFS[alias]
      const start = localMs(date, hour, minute)
      const end = start + duration * 60_000
      day.apps[app.key] = (day.apps[app.key] || 0) + end - start
      day.intervals.push([app.key, start, end])
      recent[app.key] = Math.max(recent[app.key] || 0, end)
    }
    state.days[date] = day
  }
  state.recent = recent
  return state
}

async function setupLive(t, language = 'zh', options = {}) {
  cleanup()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiji-client-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const clock = { t: options.now ?? localMs('2026-12-30', 16, 20) }
  const file = path.join(dir, 'usage.json')
  fs.writeFileSync(file, JSON.stringify(buildFixtureState(clock.t)), 'utf8')
  let hooks
  const engine = new ShijiEngine({
    filePath: file,
    now: () => clock.t,
    platformName: 'win32',
    version: '1.0.0',
    persistDelayMs: 60_000,
    samplerFactory: (value) => {
      hooks = value
      return { start() {}, stop() {} }
    },
  })
  t.after(async () => {
    await engine.stop()
    cleanup()
  })
  engine.start()
  hooks.onSample({ ...APP_DEFS.zed, at: clock.t })
  const surface = createHostSurface(engine)
  const fetchImpl = async (input, init) => {
    const raw = typeof input === 'string' ? input : input.url || String(input)
    const url = new URL(raw, 'http://localhost')
    const route = surface.routes.find((item) => item.path === url.pathname)
    if (!route) throw new Error(`No fake route for ${url.pathname}`)
    return route.fetch(
      new Request(url.toString(), {
        method: init?.method || 'GET',
        headers: init?.headers,
        body: init?.body,
      }),
    )
  }
  const previousFetch = globalThis.fetch
  dom.window.fetch = fetchImpl
  globalThis.fetch = fetchImpl
  t.after(() => {
    globalThis.fetch = previousFetch
  })

  const loaded = loadClient(language)
  const main = loaded.registrations.find((item) => item.name === 'main')
  assert.ok(main)
  const props = main.inject()
  const view = render(React.createElement(main.component, props))
  await waitFor(() => screen.getByText(language === 'en' ? 'App time' : '应用时长'))
  return { dir, clock, file, engine, surface, loaded, main, view, props, hooks }
}

function loadClient(language = 'zh') {
  let captured = null
  dom.window.__ModuleLoader__ = {
    load(definition) {
      captured = definition
    },
  }
  dom.window.eval(clientSource)
  assert.ok(captured)
  assert.equal(captured.id, '@jiayuanzhang-space/dsh-shiji')
  const module = captured.factory((name) => {
    if (name === 'react') return React
    throw new Error(`Unexpected client require: ${name}`)
  })
  const registrations = []
  const dictionaries = {}
  const localeService = {
    register(namespace, values) {
      dictionaries[namespace] = values
      return () => {}
    },
    bind(namespace) {
      return (key) => dictionaries[namespace]?.[language]?.[key] ?? key
    },
    subscribe() {
      return () => {}
    },
    getSnapshot() {
      return { active: language }
    },
  }
  const ctx = {
    effect(callback) {
      const result = callback()
      return typeof result === 'function' ? result : () => {}
    },
    locale: localeService,
    slots: {
      inject(name, callback) {
        return callback()
      },
      register(options, component) {
        registrations.push({ ...options, component })
        return () => {}
      },
    },
  }
  const applied = module.apply(ctx)
  assert.equal(applied, undefined)
  return { module, registrations, dictionaries, localeService }
}

test('client module registers the sidebar entry and main panel without forbidden imports', () => {
  const loaded = loadClient('zh')
  assert.equal(JSON.stringify(loaded.module.inject), JSON.stringify(['slots', 'locale']))
  const sidebar = loaded.registrations.find((item) => item.name === 'sidebar.panellist')
  const main = loaded.registrations.find((item) => item.name === 'main')
  assert.equal(sidebar.id, 'shiji')
  assert.equal(sidebar.label(), '时迹')
  assert.equal(main.key, 'shiji')
  assert.equal(main.locale, 'shiji')
  assert.equal(typeof sidebar.component, 'function')
  assert.equal(typeof main.component, 'function')
  assert.equal(clientSource.includes('@deepseek-ai/dsh-client-ui-primitives'), false)
  assert.equal(clientSource.includes('document.body.appendChild('), true) // download anchor only
  const zh = loaded.dictionaries.shiji.zh
  const en = loaded.dictionaries.shiji.en
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.ok(Object.keys(zh).length > 100)
  // Every literal t('key') call in the client must exist in both dictionaries.
  const called = new Set()
  for (const match of clientSource.matchAll(/\bt\('([^']+)'/g)) called.add(match[1])
  for (const match of clientSource.matchAll(/\bt\([^)]*\?\s*'([^']+)'\s*:\s*'([^']+)'/g)) {
    called.add(match[1])
    called.add(match[2])
  }
  for (const key of called) {
    assert.ok(key in zh, `missing zh copy for ${key}`)
    assert.ok(key in en, `missing en copy for ${key}`)
  }
})

test('overview renders the live snapshot, timeline, watched cards and app rhythm chart', async (t) => {
  const { engine, loaded } = await setupLive(t)
  const snapshot = engine.snapshot()
  assert.equal(snapshot.summary.selectedTotalMs, 292 * 60_000)
  screen.getByRole('heading', { level: 1, name: '时迹' })
  screen.getByText('把注意力，放回时间里。')
  assert.ok(screen.getAllByText('正在记录').length >= 1)
  screen.getByText('今天')
  screen.getByText('今日使用')
  screen.getByText('4', { selector: '.sj-total-num' })
  screen.getByText('52', { selector: '.sj-total-num' })
  screen.getByText('最长')
  screen.getAllByText('Zed').length // appears in hero meta, timeline legends, rows, now card
  screen.getByText('关注的应用')
  screen.getByText('微信开发者工具')
  screen.getByText('应用时长')
  screen.getByText('使用节奏')
  screen.getByText('刚刚开始记录')
  assert.equal(document.querySelectorAll('.sj-ribbon-block').length, 9)
  assert.equal(document.querySelector('.sj-ribbon-block').tagName, 'SPAN')
  assert.equal(document.querySelector('.sj-ribbon-block').getAttribute('role'), 'img')
  assert.equal(screen.getByRole('group', { name: '今日使用' }).querySelectorAll('.sj-ribbon-block').length, 9)
  const minibars = screen.getAllByRole('img', { name: /^近 7 天：/ })
  assert.equal(minibars.length, 3)
  assert.match(minibars[0].getAttribute('aria-label'), /分钟|小时/)
  assert.equal(document.querySelectorAll('.sj-watch-card').length, 3)
  assert.equal(document.querySelectorAll('.sj-bar-col').length, 7)
  assert.equal(document.querySelectorAll('.sj-app-row').length, 7)
  screen.getByRole('button', { name: '显示全部 8 个应用' })
  assert.equal(screen.queryByRole('dialog'), null)
})

test('follow toggle updates the engine through the real host surface, and manager dialog supports Escape', async (t) => {
  const { engine } = await setupLive(t)
  const managerButton = screen.getByRole('button', { name: /管理应用/ })
  managerButton.focus()
  fireEvent.click(managerButton)
  const dialog = await screen.findByRole('dialog', { name: '选择要关注的应用' })
  within(dialog).getByText('已关注 3/12')
  const followHbuilder = within(dialog).getByRole('button', { name: '关注 HBuilderX' })
  fireEvent.click(followHbuilder)
  await waitFor(() => assert.equal(engine.state.watchlist.includes(APP_DEFS.hbuilder.key), true))
  await waitFor(() => within(dialog).getByText('已关注 4/12'))
  within(dialog).getByRole('button', { name: '取消关注 HBuilderX' })

  // Unfollow from the watch card, outside the dialog.
  const hbuilderCard = Array.from(document.querySelectorAll('.sj-watch-card')).find((node) =>
    node.textContent.includes('HBuilderX'),
  )
  assert.ok(hbuilderCard)
  fireEvent.click(within(hbuilderCard).getByRole('button', { name: '取消关注 HBuilderX' }))
  await waitFor(() => assert.equal(engine.state.watchlist.includes(APP_DEFS.hbuilder.key), false))
  await waitFor(() => within(dialog).getByText('已关注 3/12'))

  fireEvent.keyDown(document, { key: 'Escape' })
  await waitFor(() => assert.equal(screen.queryByRole('dialog'), null))
  // Focus returns to the trigger when it still exists.
  assert.equal(document.activeElement, managerButton)
})

test('settings dialog controls pause, idle threshold and confirmed clear through shared operations', async (t) => {
  const { engine } = await setupLive(t)
  fireEvent.click(screen.getByRole('button', { name: '打开时迹设置' }))
  const dialog = await screen.findByRole('dialog', { name: '时迹设置' })
  const switchButton = within(dialog).getByRole('switch', { name: '自动记录' })
  assert.equal(switchButton.getAttribute('aria-checked'), 'true')
  fireEvent.click(switchButton)
  await waitFor(() => assert.equal(engine.state.settings.paused, true))
  await waitFor(() =>
    assert.equal(within(dialog).getByRole('switch', { name: '自动记录' }).getAttribute('aria-checked'), 'false'),
  )
  fireEvent.click(within(dialog).getByRole('switch', { name: '自动记录' }))
  await waitFor(() => assert.equal(engine.state.settings.paused, false))

  fireEvent.click(within(dialog).getByRole('button', { name: '5 分钟' }))
  await waitFor(() => assert.equal(engine.state.settings.idleThresholdMs, 300_000))
  assert.equal(within(dialog).getByRole('button', { name: '5 分钟' }).getAttribute('aria-pressed'), 'true')

  // Clearing requires a second, explicit action.
  fireEvent.click(within(dialog).getByRole('button', { name: '清空全部记录' }))
  within(dialog).getByText('清空全部时长记录？')
  assert.equal(Object.keys(engine.state.days).length, 7)
  fireEvent.click(within(dialog).getByRole('button', { name: '确认清空' }))
  await waitFor(() => assert.equal(Object.keys(engine.state.days).length, 0))
  assert.equal(engine.state.watchlist.length, 3)
  assert.equal(engine.state.settings.idleThresholdMs, 300_000)
  await waitFor(() => screen.getByText('这一天还没有记录'))
  await waitFor(() =>
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '清空全部记录' })),
  )
  const closeButtons = within(dialog).getAllByRole('button', { name: '关闭' })
  fireEvent.click(closeButtons[closeButtons.length - 1])
  await waitFor(() => assert.equal(screen.queryByRole('dialog'), null))
})

test('date navigation and chart range changes reload from the Host', async (t) => {
  const { loaded } = await setupLive(t)
  fireEvent.click(screen.getByRole('button', { name: '前一天' }))
  await waitFor(() => screen.getByText('12月29日 · 周二'))
  await waitFor(() => assert.ok(screen.getAllByText('Figma').length >= 1))
  screen.getByRole('button', { name: '回到今天' })
  fireEvent.click(screen.getByRole('button', { name: '回到今天' }))
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
  })
  assert.equal(screen.queryByText('Figma'), null)
  await waitFor(() => screen.getByText('今天 · 按使用时长排序'))

  fireEvent.click(screen.getByRole('button', { name: '14 天' }))
  await waitFor(() => assert.equal(document.querySelectorAll('.sj-bar-col').length, 14))
  fireEvent.click(document.querySelectorAll('.sj-bar-col')[0])
  await waitFor(() => screen.getByText('12月17日 · 周四'))
  await waitFor(() => screen.getByText('这一天还没有记录'))
  screen.getAllByRole('button', { name: '回到今天' })[0]
})

test('a disconnected first load shows a retry state and recovers when the Host returns', async (t) => {
  cleanup()
  const loaded = loadClient('zh')
  const main = loaded.registrations.find((item) => item.name === 'main')
  const previous = globalThis.fetch
  let fail = true
  const recovered = buildSnapshot({
    state: freshState(),
    status: { phase: 'starting', supported: true, platform: 'win32', sampleIntervalMs: 5000 },
    now: Date.now(),
    version: '1.0.0',
  })
  const fetchSmoke = async () => {
    if (fail) throw new Error('offline')
    return new Response(JSON.stringify({ ok: true, snapshot: recovered }), { status: 200 })
  }
  dom.window.fetch = fetchSmoke
  globalThis.fetch = fetchSmoke
  t.after(() => {
    globalThis.fetch = previous
    cleanup()
  })
  render(React.createElement(main.component, main.inject()))
  await waitFor(() => screen.getByText('暂时读不到时迹的数据'))
  screen.getByText('请确认 DSH 仍在运行，然后重试。')
  fail = false
  fireEvent.click(screen.getByRole('button', { name: '重试' }))
  await waitFor(() => screen.getByText('应用时长'))
  screen.getByText('这一天还没有记录')
})

test('English locale renders from its own dictionary and the panel still works', async (t) => {
  await setupLive(t, 'en')
  screen.getByRole('heading', { level: 1, name: 'Shiji' })
  screen.getByText('Know where your attention goes.')
  screen.getByText('Today’s use')
  screen.getByText('Followed apps')
  screen.getByText('App time')
  screen.getByText('Daily rhythm')
  screen.getByRole('button', { name: /Manage apps/ })
  screen.getByText('No window titles · No network')
})

test('a stalled sampler stops the recording claim and the streak until a fresh sample arrives', async (t) => {
  const { clock, hooks } = await setupLive(t)
  clock.t += 300_000
  fireEvent.click(screen.getByRole('button', { name: '14 天' }))
  await waitFor(() => {
    assert.equal(document.querySelector('.sj-status').textContent.trim(), '等待新样本')
  })
  assert.ok(screen.getAllByText('等待新样本').length >= 2)
  const nowCard = document.querySelector('.sj-now-card')
  assert.match(nowCard.textContent, /采样暂时没有新数据/)
  assert.doesNotMatch(nowCard.textContent, /正在记录/)
  assert.equal(nowCard.querySelector('.sj-now-streak'), null)

  hooks.onSample({ ...APP_DEFS.wechat, at: clock.t })
  fireEvent.click(screen.getByRole('button', { name: '7 天' }))
  await waitFor(() => screen.getByText('微信', { selector: '.sj-now-title' }))
  await waitFor(() => {
    assert.equal(document.querySelector('.sj-status').textContent.trim(), '正在记录')
  })
  screen.getByText('刚刚开始记录')
  for (let i = 0; i < 6; i += 1) {
    clock.t += 5000
    hooks.onSample({ ...APP_DEFS.wechat, at: clock.t })
  }
  fireEvent.click(screen.getByRole('button', { name: '14 天' }))
  await waitFor(() => screen.getByText('已连续 30 秒'))
})

test('a failed refresh degrades the whole status to offline and reconnecting restores it', async (t) => {
  const { engine } = await setupLive(t)
  const workingFetch = globalThis.fetch
  t.after(() => {
    globalThis.fetch = workingFetch
    dom.window.fetch = workingFetch
  })
  const fail = async () => {
    throw new TypeError('network down')
  }
  globalThis.fetch = fail
  dom.window.fetch = fail
  fireEvent.click(screen.getByRole('button', { name: '14 天' }))
  await waitFor(() => {
    assert.equal(document.querySelector('.sj-status').textContent.trim(), '连接中断')
  })
  screen.getByText('连接中断，显示的是上一次数据。')
  const nowCard = document.querySelector('.sj-now-card')
  assert.match(nowCard.textContent, /当前显示的是上一次数据/)
  assert.doesNotMatch(nowCard.textContent, /正在记录/)
  assert.equal(nowCard.querySelector('.sj-now-streak'), null)
  assert.ok(engine)

  globalThis.fetch = workingFetch
  dom.window.fetch = workingFetch
  fireEvent.click(screen.getAllByRole('button', { name: '重新连接' })[0])
  await waitFor(() => {
    assert.equal(document.querySelector('.sj-status').textContent.trim(), '正在记录')
  })
  await waitFor(() => assert.equal(screen.queryByText('连接中断，显示的是上一次数据。'), null))
})

test('the modal focus trap survives disabled and removed controls and keeps Tab inside', async (t) => {
  await setupLive(t)
  const original = HTMLElement.prototype.getClientRects
  HTMLElement.prototype.getClientRects = function getClientRects() {
    return this.isConnected ? [{}] : []
  }
  t.after(() => {
    HTMLElement.prototype.getClientRects = original
  })
  const trigger = screen.getByRole('button', { name: /管理应用/ })
  trigger.focus()
  fireEvent.click(trigger)
  const dialog = await screen.findByRole('dialog', { name: '选择要关注的应用' })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
  assert.equal(dialog.contains(document.activeElement), true)
  const selector =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  const focusable = Array.from(dialog.querySelectorAll(selector)).filter(
    (node) => node.getClientRects().length > 0 && !node.hasAttribute('inert'),
  )
  assert.ok(focusable.length >= 3)
  const first = focusable[0]
  const last = focusable[focusable.length - 1]

  last.focus()
  fireEvent.keyDown(document, { key: 'Tab' })
  assert.equal(document.activeElement, first)

  first.focus()
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
  assert.equal(document.activeElement, last)

  // A programmatic or host-shell focus attempt is pulled back into the dialog.
  const outside = screen.getByRole('button', { name: '打开时迹设置' })
  outside.focus()
  assert.equal(document.activeElement, first)

  // If a disabled/removed control dropped focus to <body>, the next Tab is caught.
  document.activeElement.blur()
  assert.equal(document.activeElement, document.body)
  fireEvent.keyDown(document, { key: 'Tab' })
  assert.equal(document.activeElement, first)
})

test('a failed action is shown as a persistent in-dialog alert, not only a toast', async (t) => {
  const { engine } = await setupLive(t)
  const original = engine.watchAdd.bind(engine)
  engine.watchAdd = async () => {
    throw new ShijiError('storage_failed', 'disk full', 500)
  }
  t.after(() => {
    engine.watchAdd = original
  })
  fireEvent.click(screen.getByRole('button', { name: /管理应用/ }))
  const dialog = await screen.findByRole('dialog', { name: '选择要关注的应用' })
  fireEvent.click(within(dialog).getByRole('button', { name: '关注 HBuilderX' }))
  const alert = await within(dialog).findByRole('alert')
  assert.match(alert.textContent, /无法保存记录/)
  within(dialog).getByRole('button', { name: '知道了' })
  fireEvent.click(within(dialog).getByRole('button', { name: '知道了' }))
  await waitFor(() => assert.equal(within(dialog).queryByRole('alert'), null))
  assert.ok(screen.getByRole('dialog', { name: '选择要关注的应用' }))
})

test('CSS uses only live DSH theme tokens for every colour (no literal palette)', () => {
  const match = clientSource.match(/const CSS = String\.raw`([\s\S]*?)`\n\n/)
  assert.ok(match, 'style block not found')
  const css = match[1]
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/)
  assert.doesNotMatch(css, /\brgba?\(/)
  assert.doesNotMatch(css, /\bhsla?\(/)
  assert.doesNotMatch(css, /(^|[\s;])color:\s*(white|black|red|blue|green|orange|gray|grey)\b/)
  for (const token of [
    '--dsw-alias-bg-base',
    '--dsw-alias-bg-layer-1',
    '--dsw-alias-bg-layer-2',
    '--dsw-alias-bg-overlay',
    '--dsw-alias-border-l1',
    '--dsw-alias-border-l2',
    '--dsw-alias-brand-primary',
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-state-success-primary',
    '--dsw-alias-state-warn-primary',
    '--dsw-alias-state-error-primary',
    '--dsw-alias-state-idle-primary',
    '--dsw-font-family',
  ]) {
    assert.ok(css.includes(token), `CSS should use ${token}`)
  }
  assert.match(css, /\.sj-page \.sj-modal:focus, \.sj-page \.sj-modal:focus-visible \{ outline: none; \}/)
  assert.match(css, /\.sj-history-chart--14, \.sj-history-chart--30 \{[^}]*padding: 0 8px 4px;/)
  assert.doesNotMatch(clientSource, /@deepseek-ai\/dsh-/)
})
