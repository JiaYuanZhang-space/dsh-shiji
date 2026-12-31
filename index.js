/**
 * Host half of Shiji (时迹).
 *
 * Registers three authenticated local fetch routes for the Client UI and two
 * small agent tools. Both surfaces call the same ShijiEngine methods, so a
 * watch-list or pause change made in chat and in the panel has one meaning.
 *
 * The fetch routes are registered on ctx.connection.fetch, which is mounted
 * behind DSH's normal authenticated /api admission. This plugin never binds a
 * public port, opens an outbound connection, or uses a native dependency.
 */
import { readFileSync } from 'node:fs'
import {
  DEFAULT_SAMPLE_INTERVAL_MS,
  ROUTE_PREFIX,
  ShijiEngine,
  ShijiError,
  localDateKey,
} from './engine.js'
import { createSystemSampler } from './platform.js'

const manifest = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const MAX_BODY_BYTES = 32 * 1024

export const name = '@jiayuanzhang-space/dsh-shiji'
export const inject = ['connection', 'tools']

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

async function readJson(request) {
  let text
  try {
    text = await request.text()
  } catch {
    throw new ShijiError('invalid_request', 'The request body could not be read.')
  }
  if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
    throw new ShijiError('invalid_request', 'The request body is too large.', 413)
  }
  let body
  try {
    body = JSON.parse(text)
  } catch {
    throw new ShijiError('invalid_request', 'The request body must be valid JSON.')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ShijiError('invalid_request', 'The request body must be a JSON object.')
  }
  return body
}

function snapshotOptions(source) {
  const date =
    typeof source.date === 'string' && source.date !== '' ? source.date : undefined
  const rawRange = source.rangeDays ?? source.range
  const rangeDays = rawRange === undefined || rawRange === null ? undefined : Number(rawRange)
  return { date, rangeDays }
}

function errorResponse(logger, error) {
  if (error instanceof ShijiError) {
    return json({ ok: false, code: error.code, error: error.message }, error.status)
  }
  try {
    logger?.error?.('shiji: unexpected request failure', error)
  } catch {
    // Logging is diagnostics only; never let it swallow the original failure.
  }
  return json(
    {
      ok: false,
      code: 'internal_error',
      error: 'Shiji could not complete that request.',
    },
    500,
  )
}

function toolText(value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
}

function reportValue(snapshot) {
  return {
    ok: true,
    date: snapshot.selectedDate,
    today: snapshot.today,
    totalMs: snapshot.summary.selectedTotalMs,
    totalMinutes: Math.round(snapshot.summary.selectedTotalMs / 600) / 100,
    apps: snapshot.apps.slice(0, 50).map((app) => ({
      key: app.key,
      name: app.name,
      detail: app.detail,
      ms: app.ms,
      minutes: Math.round(app.ms / 600) / 100,
      sharePercent: Math.round(app.share * 1000) / 10,
      watched: app.watched,
    })),
    watchlist: snapshot.watchlist.map((app) => ({
      key: app.key,
      name: app.name,
      ms: app.ms,
      minutes: Math.round(app.ms / 600) / 100,
    })),
    history: snapshot.history,
    status: {
      phase: snapshot.status.phase,
      supported: snapshot.status.supported,
      paused: snapshot.status.paused,
      idle: snapshot.status.idle,
      platform: snapshot.status.platform,
      activeApp: snapshot.status.current ? snapshot.status.current.name : null,
      idleThresholdSeconds: Math.round(snapshot.settings.idleThresholdMs / 1000),
      maxWatched: snapshot.limits.maxWatched,
    },
  }
}

function toolError(error) {
  if (error instanceof ShijiError) return new Error(`${error.code}: ${error.message}`)
  return error
}

/**
 * Build the role-independent Host surface from one engine. Keeping route and
 * tool construction in a pure factory makes them testable without booting a
 * DSH profile, while apply() stays a tiny Cordis adapter.
 */
export function createHostSurface(engine) {
  const logger = engine.logger
  const routes = [
    {
      path: `${ROUTE_PREFIX}/state`,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const url = new URL(request.url, 'http://localhost')
          const options = snapshotOptions({
            date: url.searchParams.get('date') || undefined,
            rangeDays: url.searchParams.get('rangeDays') || undefined,
          })
          return json({ ok: true, snapshot: engine.snapshot(options) })
        } catch (error) {
          return errorResponse(logger, error)
        }
      },
    },
    {
      path: `${ROUTE_PREFIX}/action`,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = await readJson(request)
          const action = typeof body.action === 'string' ? body.action : ''
          if (action === 'watch.add') {
            await engine.watchAdd(body.key)
          } else if (action === 'watch.remove') {
            await engine.watchRemove(body.key)
          } else if (action === 'paused.set') {
            await engine.setPaused(body.paused)
          } else if (action === 'idle.set') {
            await engine.setIdleThreshold(body.seconds)
          } else if (action === 'data.clearDay') {
            await engine.clearDay(body.date)
          } else if (action === 'data.clearAll') {
            await engine.clearAll()
          } else if (action === 'watcher.restart') {
            engine.restartWatcher()
          } else {
            throw new ShijiError('invalid_action', 'That Shiji action is not supported.')
          }
          return json({
            ok: true,
            snapshot: engine.snapshot(snapshotOptions(body)),
          })
        } catch (error) {
          return errorResponse(logger, error)
        }
      },
    },
    {
      path: `${ROUTE_PREFIX}/export.csv`,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          const filename = `shiji-usage-${localDateKey(Date.now())}.csv`
          return new Response(`\uFEFF${engine.exportCsv()}`, {
            status: 200,
            headers: {
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': `attachment; filename="${filename}"`,
              'cache-control': 'no-store',
              'x-content-type-options': 'nosniff',
            },
          })
        } catch (error) {
          return errorResponse(logger, error)
        }
      },
    },
  ]

  const tools = [
    {
      name: 'shiji_report',
      description:
        'Read the local Shiji app-usage report for a date (default today): total foreground time, per-app durations, followed apps, and recent daily totals. Data is local to this computer and never includes window titles or URLs.',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
            description: 'Local calendar day to report, in YYYY-MM-DD format. Defaults to today.',
          },
          rangeDays: {
            type: 'integer',
            enum: [7, 14, 30],
            description:
              'How many days of daily totals to include, ending on the selected date. Defaults to 7.',
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => toolText(value),
      },
      async execute(args) {
        try {
          return reportValue(
            engine.snapshot({
              date: args?.date,
              rangeDays: args?.rangeDays,
            }),
          )
        } catch (error) {
          throw toolError(error)
        }
      },
    },
    {
      name: 'shiji_manage',
      description:
        "Manage Shiji with the same operations as its panel: follow or unfollow an app, pause or resume recording, or change the idle-stop threshold. Use only on the user's behalf; clearing data and exporting remain panel actions.",
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['watch_add', 'watch_remove', 'pause', 'resume', 'set_idle'],
            description: 'The operation to perform.',
          },
          key: {
            type: 'string',
            description: 'App key from shiji_report, required for watch_add and watch_remove.',
          },
          seconds: {
            type: 'integer',
            enum: [60, 120, 300, 600],
            description: 'Idle-stop threshold in seconds, required for set_idle.',
          },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => toolText(value),
      },
      async execute(args) {
        try {
          const action = args?.action
          if (action === 'watch_add') await engine.watchAdd(args?.key)
          else if (action === 'watch_remove') await engine.watchRemove(args?.key)
          else if (action === 'pause') await engine.setPaused(true)
          else if (action === 'resume') await engine.setPaused(false)
          else if (action === 'set_idle') await engine.setIdleThreshold(args?.seconds)
          else throw new ShijiError('invalid_action', 'That Shiji action is not supported.')
          const snapshot = engine.snapshot()
          return {
            ok: true,
            action,
            paused: snapshot.settings.paused,
            idleThresholdSeconds: Math.round(snapshot.settings.idleThresholdMs / 1000),
            watchlist: snapshot.watchlist.map((app) => ({
              key: app.key,
              name: app.name,
              ms: app.ms,
            })),
          }
        } catch (error) {
          throw toolError(error)
        }
      },
    },
  ]

  return { routes, tools }
}

export function apply(ctx) {
  const engine = new ShijiEngine({
    version: manifest.version,
    sampleIntervalMs: DEFAULT_SAMPLE_INTERVAL_MS,
    env: process.env,
    samplerFactory: (hooks) =>
      createSystemSampler({
        platform: process.platform,
        intervalMs: hooks.intervalMs,
        onSample: hooks.onSample,
        onError: hooks.onError,
      }),
  })

  ctx.effect(() => {
    engine.start()
    return () => engine.stop()
  }, 'shiji: foreground sampler and local ledger')

  const surface = createHostSurface(engine)
  for (const route of surface.routes) {
    ctx.effect(
      () => ctx.connection.fetch.register(route),
      `shiji: ${route.path}`,
    )
  }
  for (const tool of surface.tools) {
    ctx.effect(
      () => ctx.tools.register(tool),
      `shiji: ${tool.name}`,
    )
  }
}

export { ShijiError } from './engine.js'
