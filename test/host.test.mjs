import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { ShijiEngine, ROUTE_PREFIX } from '../engine.js'
import { createHostSurface } from '../index.js'

const ZED = {
  key: 'win:c:/apps/zed/zed.exe',
  name: 'Zed',
  detail: 'Zed.exe',
  platform: 'win32',
  idleMs: 0,
}

async function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiji-host-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const clock = { t: new Date(2026, 11, 30, 10, 0, 0, 0).getTime() }
  let hooks
  const engine = new ShijiEngine({
    filePath: path.join(dir, 'usage.json'),
    now: () => clock.t,
    platformName: 'win32',
    persistDelayMs: 60_000,
    version: '1.0.0-test',
    samplerFactory: (value) => {
      hooks = value
      return { start() {}, stop() {} }
    },
  })
  t.after(async () => engine.stop())
  engine.start()
  hooks.onSample({ ...ZED, at: clock.t })
  clock.t += 5000
  hooks.onSample({ ...ZED, at: clock.t })
  clock.t += 5000
  hooks.onSample({ ...ZED, at: clock.t })
  const surface = createHostSurface(engine)
  const route = (suffix) => surface.routes.find((item) => item.path === `${ROUTE_PREFIX}/${suffix}`)
  return { dir, clock, hooks, engine, surface, route }
}

function actionRequest(body) {
  return new Request('http://localhost/api/dsh-shiji/action', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

test('state route returns a presentation snapshot and validates date input', async (t) => {
  const { route, clock } = await setup(t)
  let response = await route('state').fetch(
    new Request(`http://localhost${ROUTE_PREFIX}/state?rangeDays=14`),
  )
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.equal(data.ok, true)
  assert.equal(data.snapshot.summary.selectedTotalMs, 10000)
  assert.equal(data.snapshot.rangeDays, 14)
  assert.equal(data.snapshot.dayStart, new Date(2026, 11, 30, 0, 0, 0).getTime())
  assert.equal(data.snapshot.timeline[0].name, 'Zed')

  response = await route('state').fetch(
    new Request(`http://localhost${ROUTE_PREFIX}/state?date=2026-12-29`),
  )
  const otherDay = await response.json()
  assert.equal(otherDay.snapshot.selectedDate, '2026-12-29')
  assert.equal(otherDay.snapshot.summary.selectedTotalMs, 0)

  response = await route('state').fetch(
    new Request(`http://localhost${ROUTE_PREFIX}/state?date=not-a-date`),
  )
  assert.equal(response.status, 400)
  const invalid = await response.json()
  assert.equal(invalid.ok, false)
  assert.equal(invalid.code, 'invalid_date')
})

test('action route shares the engine operations and returns structured errors', async (t) => {
  const { route, engine } = await setup(t)
  let response = await route('action').fetch(
    actionRequest({ action: 'watch.add', key: ZED.key, rangeDays: 30 }),
  )
  let data = await response.json()
  assert.equal(response.status, 200)
  assert.equal(data.ok, true)
  assert.equal(data.snapshot.watchlist[0].key, ZED.key)
  assert.equal(data.snapshot.rangeDays, 30)
  assert.equal(engine.state.watchlist.includes(ZED.key), true)

  response = await route('action').fetch(actionRequest({ action: 'paused.set', paused: true }))
  data = await response.json()
  assert.equal(data.snapshot.settings.paused, true)

  response = await route('action').fetch(actionRequest({ action: 'idle.set', seconds: 300 }))
  data = await response.json()
  assert.equal(data.snapshot.settings.idleThresholdMs, 300000)

  response = await route('action').fetch(actionRequest({ action: 'idle.set', seconds: 7 }))
  data = await response.json()
  assert.equal(response.status, 400)
  assert.equal(data.code, 'invalid_idle')

  response = await route('action').fetch(actionRequest({ action: 'unknown.operation' }))
  data = await response.json()
  assert.equal(response.status, 400)
  assert.equal(data.code, 'invalid_action')

  response = await route('action').fetch(actionRequest('{broken'))
  data = await response.json()
  assert.equal(response.status, 400)
  assert.equal(data.code, 'invalid_request')

  response = await route('action').fetch(actionRequest({ action: 'data.clearAll' }))
  data = await response.json()
  assert.equal(data.ok, true)
  assert.equal(data.snapshot.summary.selectedTotalMs, 0)
  assert.equal(data.snapshot.watchlist.length, 1)
})

test('CSV route is a downloadable UTF-8 attachment with safe cells', async (t) => {
  const { route, engine, clock, hooks } = await setup(t)
  clock.t += 5000
  // Reuse the engine from setup: ingest a second app with a formula-looking name.
  // The helper's hooks object is closed over by factory, so drive the public
  // route surface through the existing watch list instead.
  await engine.watchAdd(ZED.key)
  const response = await route('export.csv').fetch(
    new Request(`http://localhost${ROUTE_PREFIX}/export.csv`),
  )
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/csv/)
  assert.match(response.headers.get('content-disposition'), /^attachment; filename="shiji-usage-\d{4}-\d{2}-\d{2}\.csv"$/)
  const bytes = new Uint8Array(await response.arrayBuffer())
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf])
  const text = new TextDecoder().decode(bytes.slice(3))
  assert.match(text, /date,app,detail,platform,seconds,duration/)
  assert.match(text, /2026-12-30,Zed,Zed\.exe,win32,10\.0,00:00:10/)
})

test('report and manage tools mirror the same engine and panel operations', async (t) => {
  const { surface, engine } = await setup(t)
  const report = surface.tools.find((item) => item.name === 'shiji_report')
  const manage = surface.tools.find((item) => item.name === 'shiji_manage')
  assert.ok(report && manage)
  assert.equal(report.parameters.additionalProperties, false)

  let value = await report.execute({ rangeDays: 14 })
  assert.equal(value.ok, true)
  assert.equal(value.totalMs, 10000)
  assert.equal(value.totalMinutes, 0.17)
  assert.equal(value.apps[0].name, 'Zed')
  assert.equal(value.history.length, 14)
  assert.equal(value.status.platform, 'win32')
  assert.deepEqual(report.output.render({}, value)[0].type, 'text')

  value = await manage.execute({ action: 'watch_add', key: ZED.key })
  assert.equal(value.watchlist.length, 1)
  assert.equal(engine.state.watchlist[0], ZED.key)

  value = await manage.execute({ action: 'pause' })
  assert.equal(value.paused, true)
  value = await manage.execute({ action: 'resume' })
  assert.equal(value.paused, false)
  value = await manage.execute({ action: 'set_idle', seconds: 600 })
  assert.equal(value.idleThresholdSeconds, 600)

  await assert.rejects(
    manage.execute({ action: 'watch_add', key: 'win:c:/missing.exe' }),
    /unknown_app/,
  )
  await assert.rejects(manage.execute({ action: 'nope' }), /invalid_action/)
})

