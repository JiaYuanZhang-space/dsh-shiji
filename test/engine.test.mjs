import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import {
  DATA_VERSION,
  ShijiEngine,
  ShijiError,
  StateStore,
  buildSnapshot,
  freshState,
  normalizeState,
  shiftDateKey,
} from '../engine.js'

const ZED = {
  key: 'win:c:/apps/zed/zed.exe',
  name: 'Zed',
  detail: 'Zed.exe',
  platform: 'win32',
  idleMs: 0,
}
const EDGE = {
  key: 'win:c:/apps/edge/msedge.exe',
  name: 'Microsoft Edge',
  detail: 'msedge.exe',
  platform: 'win32',
  idleMs: 0,
}

function localMs(year, month, day, hour = 0, minute = 0, second = 0) {
  return new Date(year, month - 1, day, hour, minute, second, 0).getTime()
}

function setup(t, { now = localMs(2026, 12, 30, 10, 0, 0), ...options } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiji-engine-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const clock = { t: now }
  const state = {
    hooks: null,
    starts: 0,
    stops: 0,
    factory: null,
  }
  const engine = new ShijiEngine({
    filePath: path.join(dir, 'usage.json'),
    now: () => clock.t,
    platformName: 'win32',
    version: '1.0.0-test',
    persistDelayMs: 60_000,
    samplerFactory(hooks) {
      state.hooks = hooks
      state.starts += 1
      if (state.factory) return state.factory(state.starts, hooks)
      return {
        start() {},
        stop() {
          state.stops += 1
        },
      }
    },
    ...options,
  })
  t.after(async () => {
    await engine.stop()
  })
  return { dir, clock, state, engine }
}

test('counts foreground samples, merges intervals, and honours pause/resume', async (t) => {
  const { engine, clock, state } = setup(t)
  engine.start()
  const sample = (app) => state.hooks.onSample({ ...app, at: clock.t })

  sample(ZED)
  clock.t += 5000
  sample(ZED)
  clock.t += 5000
  sample(ZED)
  clock.t += 5000
  sample(EDGE)

  let snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.selectedDate, '2026-12-30')
  assert.equal(snap.summary.selectedTotalMs, 15000)
  assert.deepEqual(
    snap.apps.map((app) => [app.name, app.ms]),
    [
      ['Zed', 10000],
      ['Microsoft Edge', 5000],
    ],
  )
  assert.equal(snap.timeline.length, 2)
  assert.equal(snap.timeline[0].start, localMs(2026, 12, 30, 10, 0, 0))
  assert.equal(snap.timeline[0].end, localMs(2026, 12, 30, 10, 0, 10))
  assert.equal(snap.timeline[1].start, localMs(2026, 12, 30, 10, 0, 10))
  assert.equal(snap.timeline[1].end, localMs(2026, 12, 30, 10, 0, 15))

  await engine.watchAdd(ZED.key)
  snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.watchlist.length, 1)
  assert.equal(snap.watchlist[0].ms, 10000)
  assert.equal(snap.watchlist[0].sevenDays.length, 7)
  assert.equal(snap.watchlist[0].sevenDays.at(-1).ms, 10000)

  await engine.setPaused(true)
  clock.t += 5000
  sample(EDGE)
  snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 15000)
  assert.equal(snap.status.paused, true)

  await engine.setPaused(false)
  clock.t += 5000
  sample(EDGE) // first fresh sample after resuming: no retroactive coverage
  assert.equal(engine.snapshot({ now: clock.t }).summary.selectedTotalMs, 15000)
  clock.t += 5000
  sample(EDGE)
  snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 20000)
  assert.equal(snap.apps.find((app) => app.key === EDGE.key).ms, 10000)
})

test('idle time above the chosen threshold stops the clock without losing later samples', async (t) => {
  const { engine, clock, state } = setup(t)
  await engine.setIdleThreshold(60)
  engine.start()
  const sample = (app, idleMs = 0) => state.hooks.onSample({ ...app, idleMs, at: clock.t })

  sample(ZED)
  clock.t += 5000
  sample(ZED)
  clock.t += 5000
  sample(ZED, 61_000)
  let snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 5000)
  assert.equal(snap.status.idle, true)

  clock.t += 5000
  sample(ZED, 0)
  snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 5000)
  assert.equal(snap.status.idle, false)

  clock.t += 5000
  sample(ZED, 0)
  assert.equal(engine.snapshot({ now: clock.t }).summary.selectedTotalMs, 10000)
})

test('a long suspend/stall gap is not billed as usage and does not join the timeline', async (t) => {
  const { engine, clock, state } = setup(t)
  engine.start()
  const sample = () => state.hooks.onSample({ ...ZED, at: clock.t })

  sample()
  clock.t += 5000
  sample()
  clock.t += 60 * 60 * 1000
  sample()
  let snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 5000)
  assert.equal(snap.timeline.length, 1)
  assert.equal(snap.status.activeSince, clock.t)

  clock.t += 5000
  sample()
  snap = engine.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 10000)
  assert.equal(snap.timeline.length, 2)
})

test('coverage that crosses local midnight is split between the two days', async (t) => {
  const start = localMs(2026, 12, 30, 23, 59, 58)
  const { engine, clock, state } = setup(t, { now: start })
  engine.start()
  state.hooks.onSample({ ...ZED, at: clock.t })
  clock.t += 5000
  state.hooks.onSample({ ...ZED, at: clock.t })

  const oldDay = engine.snapshot({ now: clock.t, date: '2026-12-30' })
  const newDay = engine.snapshot({ now: clock.t, date: '2026-12-31' })
  assert.equal(oldDay.selectedDate, '2026-12-30')
  assert.equal(oldDay.summary.selectedTotalMs, 2000)
  assert.equal(newDay.selectedDate, '2026-12-31')
  assert.equal(newDay.summary.selectedTotalMs, 3000)
  assert.equal(oldDay.timeline.length, 1)
  assert.equal(newDay.timeline.length, 1)
  assert.equal(newDay.today, '2026-12-31')
})

test('state persists atomically and reloads watchlist, settings and ledger', async (t) => {
  const start = localMs(2026, 12, 30, 10, 0, 0)
  const { dir, engine, clock, state } = setup(t, { now: start })
  engine.start()
  state.hooks.onSample({ ...ZED, at: clock.t })
  clock.t += 5000
  state.hooks.onSample({ ...ZED, at: clock.t })
  clock.t += 5000
  state.hooks.onSample({ ...ZED, at: clock.t })
  await engine.watchAdd(ZED.key)
  await engine.setIdleThreshold(300)
  await engine.flushNow()
  await engine.stop()

  const file = path.join(dir, 'usage.json')
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.equal(raw.version, DATA_VERSION)
  assert.equal(raw.watchlist[0], ZED.key)
  assert.equal(raw.settings.idleThresholdMs, 300_000)

  const revived = new ShijiEngine({
    filePath: file,
    now: () => clock.t,
    platformName: 'win32',
    samplerFactory: () => ({ start() {}, stop() {} }),
  })
  t.after(async () => revived.stop())
  let snap = revived.snapshot({ now: clock.t })
  assert.equal(snap.summary.selectedTotalMs, 10000)
  assert.equal(snap.settings.idleThresholdMs, 300_000)
  assert.equal(snap.watchlist.length, 1)
  assert.equal(snap.status.warning, null)
})

test('corrupt and unsupported-version files are preserved, then recording starts cleanly', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiji-store-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const file = path.join(dir, 'usage.json')
  fs.writeFileSync(file, '{not-json', 'utf8')
  const store = new StateStore(file)
  const state = store.loadSync()
  assert.equal(store.warning, 'data_reset')
  assert.equal(state.version, DATA_VERSION)
  assert.equal(state.days && Object.keys(state.days).length, 0)
  const backups = fs.readdirSync(dir).filter((name) => name.includes('.corrupt-'))
  assert.equal(backups.length, 1)

  const normalized = normalizeState({ version: 999, settings: { paused: true } })
  assert.equal(normalized.reset, true)
  assert.equal(normalized.state.settings.paused, false)
})

test('normalization drops unsafe keys, clamps values and expires old days', (t) => {
  const now = localMs(2026, 12, 30, 12, 0, 0)
  const raw = freshState()
  raw.settings.paused = 'yes'
  raw.settings.idleThresholdMs = 1
  raw.apps['__proto__'] = { name: 'bad' }
  raw.apps[ZED.key] = { name: '<b>Zed</b>', detail: 'Zed.exe', platform: 'win32' }
  raw.recent[ZED.key] = now
  raw.days['2026-12-30'] = {
    apps: { [ZED.key]: 5000, 'bad:key': 99999, [EDGE.key]: -1 },
    intervals: [
      [ZED.key, now - 5000, now],
      ['bad:key', now - 5000, now],
    ],
  }
  raw.days['2020-01-01'] = {
    apps: { [ZED.key]: 5000 },
    intervals: [[ZED.key, localMs(2020, 1, 1, 9), localMs(2020, 1, 1, 9, 0, 5)]],
  }
  raw.days['not-a-date'] = { apps: { [ZED.key]: 10 }, intervals: [] }
  const { state } = normalizeState(raw, now)
  assert.equal(state.settings.paused, false)
  assert.equal(state.settings.idleThresholdMs, 60_000)
  assert.equal(Object.hasOwn(state.apps, '__proto__'), false)
  assert.equal(Object.hasOwn(state.days, '2020-01-01'), false)
  assert.equal(Object.hasOwn(state.days, 'not-a-date'), false)
  assert.equal(state.days['2026-12-30'].apps[ZED.key], 5000)
  assert.equal(state.days['2026-12-30'].apps[EDGE.key], undefined)
  assert.equal(state.days['2026-12-30'].intervals.length, 1)
})

test('watchlist accepts known apps, enforces its limit and keeps history on clear', async (t) => {
  const { engine, clock, state } = setup(t)
  engine.start()
  const apps = Array.from({ length: 13 }, (_, index) => ({
    key: `win:c:/apps/app-${index}.exe`,
    name: `App ${index}`,
    detail: `app-${index}.exe`,
    platform: 'win32',
    idleMs: 0,
    at: clock.t,
  }))
  for (const app of apps) state.hooks.onSample(app)

  await assert.rejects(
    engine.watchAdd('win:c:/apps/missing.exe'),
    (error) => error instanceof ShijiError && error.code === 'unknown_app',
  )
  for (let index = 0; index < 12; index += 1) await engine.watchAdd(apps[index].key)
  await assert.rejects(
    engine.watchAdd(apps[12].key),
    (error) => error instanceof ShijiError && error.code === 'watchlist_full',
  )
  await engine.watchRemove(apps[0].key)
  assert.equal(engine.state.watchlist.length, 11)
  await engine.clearAll()
  assert.equal(Object.keys(engine.state.days).length, 0)
  assert.equal(engine.state.watchlist.length, 11)
})

test('day clearing, future-aware history and CSV export are well formed', async (t) => {
  const { engine, clock, state } = setup(t)
  engine.start()
  const option = { ...ZED, key: 'win:c:/apps/evil.exe', name: '=SUM(A1)', detail: 'a,"b".exe', at: clock.t }
  state.hooks.onSample(option)
  clock.t += 5000
  state.hooks.onSample({ ...option, at: clock.t })

  const snap = engine.snapshot({ now: clock.t, date: '2026-12-30', rangeDays: 14 })
  assert.equal(snap.history.length, 14)
  assert.equal(snap.history.at(-1).totalMs, 5000)
  assert.equal(snap.history[0].date, shiftDateKey('2026-12-30', -13))
  assert.equal(snap.rangeDays, 14)

  const csv = engine.exportCsv()
  assert.match(csv, /'=SUM\(A1\)/)
  assert.match(csv, /"a,""b""\.exe"/)
  assert.match(csv, /2026-12-30,/)
  assert.match(csv, /0:00:05/)

  await engine.clearDay('2026-12-30')
  assert.equal(engine.snapshot({ now: clock.t, date: '2026-12-30' }).summary.selectedTotalMs, 0)
})

test('sampler faults enter an error state, retry with backoff, and recover on a sample', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiji-restart-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const clock = { t: localMs(2026, 12, 30, 10, 0, 0) }
  const built = []
  let starts = 0
  const engine = new ShijiEngine({
    filePath: path.join(dir, 'usage.json'),
    now: () => clock.t,
    platformName: 'win32',
    persistDelayMs: 60_000,
    restartBaseDelayMs: 2,
    restartMaxDelayMs: 4,
    samplerFactory(hooks) {
      starts += 1
      const sampler = {
        hooks,
        started: false,
        start() {
          this.started = true
        },
        stop() {
          this.started = false
        },
      }
      built.push(sampler)
      return sampler
    },
  })
  t.after(async () => engine.stop())
  engine.start()
  assert.equal(built.length, 1)
  built[0].hooks.onError(new Error('simulated sampler fault'))
  assert.equal(engine.status().phase, 'error')
  assert.match(engine.status().error, /simulated/)

  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(built.length, 2)
  assert.equal(built[1].started, true)
  built[1].hooks.onSample({ ...ZED, at: clock.t })
  assert.equal(engine.status().phase, 'running')
  assert.equal(engine.status().error, null)

  clock.t += 5000
  built[1].hooks.onSample({ ...ZED, at: clock.t })
  const totalBeforeRestart = engine.snapshot({ now: clock.t }).summary.selectedTotalMs
  assert.equal(totalBeforeRestart, 5000)
  assert.equal(engine.status().current.key, ZED.key)

  // A manual restart must drop the previous worker's "current app" and streak.
  const afterRestart = engine.restartWatcher()
  assert.equal(built.length, 3)
  assert.equal(afterRestart.status.phase, 'starting')
  assert.equal(afterRestart.status.current, null)
  assert.equal(afterRestart.status.activeSince, null)
  assert.equal(engine.status().phase, 'starting')
  assert.equal(engine.status().current, null)

  clock.t += 5000
  built[2].hooks.onSample({ ...ZED, at: clock.t })
  assert.equal(engine.status().phase, 'running')
  assert.equal(engine.status().current.key, ZED.key)
  // The first sample of a new sampler is a baseline, never back-filled time.
  assert.equal(engine.snapshot({ now: clock.t }).summary.selectedTotalMs, totalBeforeRestart)
  clock.t += 5000
  built[2].hooks.onSample({ ...ZED, at: clock.t })
  assert.equal(engine.snapshot({ now: clock.t }).summary.selectedTotalMs, totalBeforeRestart + 5000)
})

test('buildSnapshot validates dates and supports days without records', () => {
  const state = freshState()
  assert.throws(
    () => buildSnapshot({ state, status: {}, now: Date.now(), date: '2026-02-30', rangeDays: 7, version: '1' }),
    (error) => error instanceof ShijiError && error.code === 'invalid_date',
  )
  const day = localMs(2026, 12, 30, 12)
  const snap = buildSnapshot({ state, status: {}, now: day, date: '2026-12-01', rangeDays: 30, version: '1' })
  assert.equal(snap.today, '2026-12-30')
  assert.equal(snap.selectedDate, '2026-12-01')
  assert.equal(snap.rangeDays, 30)
  assert.equal(snap.history.length, 30)
  assert.equal(snap.apps.length, 0)
  assert.equal(snap.timeline.length, 0)
})
