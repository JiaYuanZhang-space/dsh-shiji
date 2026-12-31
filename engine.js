/**
 * Shiji's local usage ledger.
 *
 * The engine is deliberately dependency-free and UI-agnostic. A platform
 * sampler feeds it foreground observations; the engine turns those into
 * coalesced intervals, day buckets, watch-list state and a presentation-ready
 * snapshot. Nothing here opens a network connection or records window titles.
 */
import fs from 'node:fs'
import { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const DATA_VERSION = 1
export const ROUTE_PREFIX = '/api/dsh-shiji'
export const DEFAULT_SAMPLE_INTERVAL_MS = 5000
export const DEFAULT_IDLE_THRESHOLD_SECONDS = 120
export const IDLE_THRESHOLD_CHOICES = [60, 120, 300, 600]
export const MAX_WATCHLIST = 12
export const MAX_RECENT_APPS = 40
export const RETENTION_DAYS = 180
export const MAX_APP_NAME_LENGTH = 120
export const MAX_DETAIL_LENGTH = 200
export const MAX_INTERVALS_PER_DAY = 8000

const MAX_COVERAGE_MULTIPLIER = 2.5
const MAX_DAY_MS = 36 * 60 * 60 * 1000
const MIN_IDLE_MS = Math.min(...IDLE_THRESHOLD_CHOICES) * 1000
const MAX_IDLE_MS = Math.max(...IDLE_THRESHOLD_CHOICES) * 1000

export class ShijiError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'ShijiError'
    this.code = code
    this.status = status
  }
}

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function cleanText(value, maxLength) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function isAppKey(value) {
  return (
    typeof value === 'string' &&
    value.length >= 5 &&
    value.length <= 620 &&
    /^(win|mac):/.test(value) &&
    !/[\u0000-\u001f\u007f]/.test(value)
  )
}

export function fallbackAppName(key) {
  if (typeof key !== 'string') return 'Unknown app'
  const raw = key.replace(/^(win|mac):(name:)?/, '')
  const tail = raw.split(/[\\/]/).filter(Boolean).pop() || raw
  return cleanText(tail, MAX_APP_NAME_LENGTH) || 'Unknown app'
}

export function localDateKey(timestamp) {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function parseDateKey(value) {
  if (!isDateKey(value)) throw new ShijiError('invalid_date', 'The date must use YYYY-MM-DD.')
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function shiftDateKey(value, deltaDays) {
  const date = parseDateKey(value)
  date.setDate(date.getDate() + Number(deltaDays))
  return localDateKey(date.getTime())
}

export function startOfNextLocalDay(timestamp) {
  const date = new Date(timestamp)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime()
}

function normalizeMeta(value, key) {
  const source = isPlainObject(value) ? value : {}
  const name = cleanText(source.name, MAX_APP_NAME_LENGTH) || fallbackAppName(key)
  const detail = cleanText(source.detail, MAX_DETAIL_LENGTH)
  const platform =
    source.platform === 'darwin' || source.platform === 'win32'
      ? source.platform
      : key.startsWith('mac:')
        ? 'darwin'
        : 'win32'
  return { name, detail, platform }
}

export function freshState() {
  return {
    version: DATA_VERSION,
    settings: {
      paused: false,
      idleThresholdMs: DEFAULT_IDLE_THRESHOLD_SECONDS * 1000,
    },
    watchlist: [],
    apps: {},
    recent: {},
    days: {},
  }
}

/**
 * Coerce any on-disk or imported object into the current schema. Malformed
 * entries are dropped instead of being allowed to poison the live engine.
 */
export function normalizeState(raw, now = Date.now()) {
  if (!isPlainObject(raw) || raw.version !== DATA_VERSION) {
    return { state: freshState(), reset: isPlainObject(raw) }
  }
  const base = freshState()
  const settings = isPlainObject(raw.settings) ? raw.settings : {}
  base.settings.paused = settings.paused === true
  const idleMs = Number(settings.idleThresholdMs)
  base.settings.idleThresholdMs = Number.isFinite(idleMs)
    ? Math.min(MAX_IDLE_MS, Math.max(MIN_IDLE_MS, Math.round(idleMs)))
    : base.settings.idleThresholdMs

  const apps = {}
  if (isPlainObject(raw.apps)) {
    for (const [key, value] of Object.entries(raw.apps)) {
      if (!isAppKey(key)) continue
      apps[key] = normalizeMeta(value, key)
    }
  }

  const today = localDateKey(now)
  const cutoff = shiftDateKey(today, -(RETENTION_DAYS - 1))
  const days = {}
  if (isPlainObject(raw.days)) {
    for (const [dateKey, dayValue] of Object.entries(raw.days)) {
      if (!isDateKey(dateKey) || dateKey < cutoff || !isPlainObject(dayValue)) continue
      const dayApps = {}
      let hadUsage = false
      if (isPlainObject(dayValue.apps)) {
        for (const [key, value] of Object.entries(dayValue.apps)) {
          if (!isAppKey(key)) continue
          const ms = Number(value)
          if (!Number.isFinite(ms) || ms <= 0) continue
          const rounded = Math.min(MAX_DAY_MS, Math.round(ms))
          if (rounded <= 0) continue
          dayApps[key] = rounded
          hadUsage = true
          if (!hasOwn(apps, key)) apps[key] = normalizeMeta(undefined, key)
        }
      }
      const intervals = []
      if (Array.isArray(dayValue.intervals) && hadUsage) {
        for (const item of dayValue.intervals) {
          if (!Array.isArray(item) || item.length < 3) continue
          const [key, start, end] = item
          if (!isAppKey(key) || !hasOwn(dayApps, key)) continue
          const s = Number(start)
          const e = Number(end)
          if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue
          if (localDateKey(s) !== dateKey || localDateKey(e - 1) !== dateKey) continue
          intervals.push([key, Math.round(s), Math.round(e)])
          if (intervals.length >= MAX_INTERVALS_PER_DAY) break
        }
      }
      if (hadUsage) days[dateKey] = { apps: dayApps, intervals }
    }
  }

  const recent = {}
  if (isPlainObject(raw.recent)) {
    const entries = Object.entries(raw.recent)
      .filter(([key, value]) => isAppKey(key) && Number.isFinite(Number(value)))
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, MAX_RECENT_APPS)
    for (const [key, value] of entries) {
      if (!hasOwn(apps, key)) {
        if (!isPlainObject(raw.apps) || !isPlainObject(raw.apps[key])) continue
        apps[key] = normalizeMeta(raw.apps[key], key)
      }
      recent[key] = Math.round(Number(value))
    }
  }

  const watchlist = []
  if (Array.isArray(raw.watchlist)) {
    for (const value of raw.watchlist) {
      if (!isAppKey(value) || watchlist.includes(value)) continue
      if (!hasOwn(apps, value)) {
        if (!isPlainObject(raw.apps) || !isPlainObject(raw.apps[value])) continue
        apps[value] = normalizeMeta(raw.apps[value], value)
      }
      watchlist.push(value)
      if (watchlist.length >= MAX_WATCHLIST) break
    }
  }

  const state = { ...base, watchlist, apps, recent, days }
  const used = new Set([...watchlist, ...Object.keys(recent)])
  for (const day of Object.values(days)) {
    for (const key of Object.keys(day.apps)) used.add(key)
  }
  for (const key of Object.keys(apps)) {
    if (!used.has(key)) delete apps[key]
  }
  return { state, reset: false }
}

export function defaultStorageDir(env = process.env) {
  const home =
    typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim()
      ? env.DSH_HOME
      : path.join(os.homedir(), '.arcuchi')
  return path.join(home, 'shiji')
}

export function defaultStateFile(env = process.env) {
  return path.join(defaultStorageDir(env), 'usage.json')
}

/**
 * The on-disk store is the only durable state. Reads are synchronous because
 * it is tiny and the Host needs a ready ledger before its first HTTP request.
 * Writes are serialized, atomic and coalesced by the engine.
 */
export class StateStore {
  constructor(filePath) {
    this.filePath = filePath
    this.warning = null
    this._writeChain = Promise.resolve()
  }

  loadSync() {
    this.warning = null
    try {
      const text = fs.readFileSync(this.filePath, 'utf8')
      const parsed = JSON.parse(text)
      const result = normalizeState(parsed)
      if (result.reset) {
        this._preserveCorruptFile()
        this.warning = 'data_reset'
      }
      return result.state
    } catch (error) {
      if (error && error.code === 'ENOENT') return freshState()
      this._preserveCorruptFile()
      this.warning = 'data_reset'
      return freshState()
    }
  }

  _preserveCorruptFile() {
    try {
      if (fs.existsSync(this.filePath)) {
        fs.renameSync(this.filePath, `${this.filePath}.corrupt-${Date.now()}.bak`)
      }
    } catch {
      // Best-effort preservation only. Recording must never be blocked by a
      // failed backup of a file that is already unreadable.
    }
  }

  writeRaw(raw) {
    this._writeChain = this._writeChain
      .catch(() => {})
      .then(async () => {
        await fsp.mkdir(path.dirname(this.filePath), { recursive: true })
        const temp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`
        try {
          await fsp.writeFile(temp, raw, 'utf8')
          await fsp.rename(temp, this.filePath)
        } catch (error) {
          try {
            await fsp.unlink(temp)
          } catch {
            // Ignore cleanup failure; surface the original write failure.
          }
          throw error
        }
      })
    return this._writeChain
  }
}

function resetCoverageState(engine) {
  engine._previousTickAt = null
  engine._coverageKey = null
  engine.activeSince = null
}

function appSort(left, right) {
  return right.ms - left.ms || String(left.name).localeCompare(String(right.name), 'en')
}

/**
 * Build the small, presentation-ready object sent to the Client. All dates
 * and timestamps are local wall-clock values on the Host machine.
 */
export function buildSnapshot({ state, status, now, date, rangeDays, version }) {
  const today = localDateKey(now)
  let selectedDate = today
  if (date !== undefined && date !== null && date !== '') {
    if (!isDateKey(date)) throw new ShijiError('invalid_date', 'The date must use YYYY-MM-DD.')
    selectedDate = date
  }
  let range = Number(rangeDays)
  if (![7, 14, 30].includes(range)) range = 7

  const watchedSet = new Set(state.watchlist)
  const dayStart = parseDateKey(selectedDate).getTime()
  const dayEnd = startOfNextLocalDay(dayStart)
  const dayTotal = (day) => {
    const apps = state.days[day]?.apps
    if (!apps) return 0
    let total = 0
    for (const value of Object.values(apps)) total += value
    return total
  }
  const todayTotalMs = dayTotal(today)
  const selectedTotalMs = dayTotal(selectedDate)

  const metaOf = (key) => {
    if (hasOwn(state.apps, key)) return state.apps[key]
    return normalizeMeta(undefined, key)
  }
  const sortedApps = (day) => {
    const apps = state.days[day]?.apps
    if (!apps) return []
    return Object.entries(apps)
      .filter(([, ms]) => ms > 0)
      .map(([key, ms]) => ({ key, ms, name: metaOf(key).name }))
      .sort(appSort)
  }
  const todaySorted = sortedApps(today)
  const selectedSorted = sortedApps(selectedDate)

  const toneByKey = new Map()
  let nextTone = 0
  for (const item of todaySorted) {
    if (!toneByKey.has(item.key)) {
      toneByKey.set(item.key, nextTone)
      nextTone = (nextTone + 1) % 6
    }
  }
  for (const item of selectedSorted) {
    if (!toneByKey.has(item.key)) {
      toneByKey.set(item.key, nextTone)
      nextTone = (nextTone + 1) % 6
    }
  }
  const ensureTone = (key) => {
    if (!key) return 0
    if (!toneByKey.has(key)) {
      toneByKey.set(key, nextTone)
      nextTone = (nextTone + 1) % 6
    }
    return toneByKey.get(key)
  }
  for (const key of state.watchlist) ensureTone(key)
  if (status?.current?.key) ensureTone(status.current.key)

  const decorate = (item, total) => {
    const meta = metaOf(item.key)
    return {
      key: item.key,
      name: meta.name,
      detail: meta.detail,
      platform: meta.platform,
      ms: Math.round(item.ms),
      share: total > 0 ? item.ms / total : 0,
      watched: watchedSet.has(item.key),
      tone: toneByKey.get(item.key) ?? 0,
    }
  }

  const todayApps = todaySorted.map((item) => decorate(item, todayTotalMs))
  const selectedApps = selectedSorted.map((item) => decorate(item, selectedTotalMs))

  const lastSevenDates = []
  for (let index = 6; index >= 0; index -= 1) {
    lastSevenDates.push(shiftDateKey(selectedDate, -index))
  }
  const dayAppMs = (day, key) =>
    Math.round(state.days[day]?.apps && hasOwn(state.days[day].apps, key) ? state.days[day].apps[key] : 0)
  const watchlist = state.watchlist.map((key) => {
    const meta = metaOf(key)
    const ms = dayAppMs(selectedDate, key)
    return {
      key,
      name: meta.name,
      detail: meta.detail,
      platform: meta.platform,
      ms,
      todayMs: dayAppMs(today, key),
      share: selectedTotalMs > 0 ? ms / selectedTotalMs : 0,
      tone: toneByKey.get(key) ?? 0,
      sevenDays: lastSevenDates.map((day) => ({ date: day, ms: dayAppMs(day, key) })),
    }
  })

  const timeline = []
  const intervals = state.days[selectedDate]?.intervals || []
  for (const [key, start, end] of intervals) {
    if (end <= start) continue
    const meta = metaOf(key)
    timeline.push({
      key,
      name: meta.name,
      detail: meta.detail,
      platform: meta.platform,
      start,
      end,
      durationMs: end - start,
      tone: toneByKey.get(key) ?? 0,
      watched: watchedSet.has(key),
    })
  }
  timeline.sort((left, right) => left.start - right.start)

  const history = []
  for (let index = range - 1; index >= 0; index -= 1) {
    const day = shiftDateKey(selectedDate, -index)
    history.push({ date: day, totalMs: Math.round(dayTotal(day)) })
  }

  const catalogKeys = new Set([
    ...Object.keys(state.recent),
    ...state.watchlist,
    ...Object.keys(state.apps),
  ])
  const catalog = [...catalogKeys].map((key) => {
    const meta = metaOf(key)
    return {
      key,
      name: meta.name,
      detail: meta.detail,
      platform: meta.platform,
      watched: watchedSet.has(key),
      lastSeenAt: hasOwn(state.recent, key) ? state.recent[key] : null,
      todayMs: dayAppMs(today, key),
      tone: toneByKey.get(key) ?? 0,
    }
  })
  catalog.sort((left, right) => {
    if (left.watched !== right.watched) return left.watched ? -1 : 1
    return (right.lastSeenAt || 0) - (left.lastSeenAt || 0) || left.name.localeCompare(right.name, 'en')
  })

  const normalizedStatus = {
    ...(status || {}),
    current: status?.current
      ? {
          ...status.current,
          watched: watchedSet.has(status.current.key),
          tone: toneByKey.get(status.current.key) ?? 0,
        }
      : null,
  }

  return {
    ok: true,
    version,
    generatedAt: now,
    today,
    selectedDate,
    dayStart,
    dayEnd,
    rangeDays: range,
    status: normalizedStatus,
    settings: {
      paused: state.settings.paused === true,
      idleThresholdMs: state.settings.idleThresholdMs,
    },
    limits: {
      maxWatched: MAX_WATCHLIST,
      retentionDays: RETENTION_DAYS,
      idleChoices: IDLE_THRESHOLD_CHOICES,
    },
    summary: {
      todayTotalMs: Math.round(todayTotalMs),
      todayAppCount: todayApps.length,
      selectedTotalMs: Math.round(selectedTotalMs),
      selectedAppCount: selectedApps.length,
    },
    todayApps,
    apps: selectedApps,
    watchlist,
    timeline,
    history,
    catalog,
  }
}

function csvCell(value) {
  let text = String(value ?? '')
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function hhmmss(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  return [hours, minutes, secs].map((part) => String(part).padStart(2, '0')).join(':')
}

export class ShijiEngine {
  constructor(options = {}) {
    this.version = options.version || '1.0.0'
    this.platformName = options.platformName || process.platform
    this.now = typeof options.now === 'function' ? options.now : Date.now
    const interval = Number(options.sampleIntervalMs)
    this.sampleIntervalMs =
      Number.isFinite(interval) && interval >= 1000 && interval <= 60000
        ? Math.round(interval)
        : DEFAULT_SAMPLE_INTERVAL_MS
    this.samplerFactory = options.samplerFactory || null
    this.logger = options.logger || console
    this.persistDelayMs = Number.isFinite(options.persistDelayMs)
      ? Math.max(0, options.persistDelayMs)
      : 8000
    this.restartBaseDelayMs = Number.isFinite(options.restartBaseDelayMs)
      ? Math.max(0, options.restartBaseDelayMs)
      : 2000
    this.restartMaxDelayMs = Number.isFinite(options.restartMaxDelayMs)
      ? Math.max(this.restartBaseDelayMs, options.restartMaxDelayMs)
      : 30000
    this.store =
      options.store ||
      new StateStore(options.filePath || defaultStateFile(options.env || process.env))
    this.state = this.store.loadSync()
    this.loadWarning = this.store.warning || null

    this._started = false
    this._sampler = null
    this._phase = 'starting'
    this._watcherError = null
    this._lastObservation = null
    this.lastSampleAt = null
    this.activeSince = null
    this._previousTickAt = null
    this._coverageKey = null
    this._persistTimer = null
    this._restartTimer = null
    this._restartAttempts = 0
    this._dirty = false
    this._flushTail = Promise.resolve()
  }

  start() {
    if (this._started) return
    this._started = true
    if (!this.samplerFactory) {
      this._phase = 'unsupported'
      return
    }
    this._startSampler()
  }

  _startSampler() {
    if (!this._started) return
    this._phase = 'starting'
    this._watcherError = null
    // A new child has not observed anything yet. Dropping the previous
    // observation prevents a restart from presenting stale foreground data
    // (or an ever-growing streak) as if sampling were still live.
    this._lastObservation = null
    this.lastSampleAt = null
    resetCoverageState(this)
    let sampler
    try {
      sampler = this.samplerFactory({
        intervalMs: this.sampleIntervalMs,
        onSample: (sample) => this.ingest(sample),
        onError: (error) => this._onSamplerError(error),
      })
    } catch (error) {
      this._onSamplerError(error)
      return
    }
    if (!sampler) {
      this._phase = 'unsupported'
      return
    }
    this._sampler = sampler
    try {
      sampler.start()
    } catch (error) {
      this._onSamplerError(error)
    }
  }

  _onSamplerError(error) {
    if (!this._started) return
    const message =
      cleanText(error && error.message ? error.message : String(error), 500) ||
      'The foreground sampler stopped unexpectedly.'
    this._phase = 'error'
    this._watcherError = message
    this._scheduleRestart()
  }

  _scheduleRestart() {
    if (this._restartTimer) return
    const exponent = Math.min(this._restartAttempts, 4)
    this._restartAttempts += 1
    const delay = Math.min(this.restartMaxDelayMs, this.restartBaseDelayMs * 2 ** exponent)
    this._restartTimer = setTimeout(() => {
      this._restartTimer = null
      if (!this._started) return
      const previous = this._sampler
      this._sampler = null
      try {
        previous?.stop?.()
      } catch {
        // A failed sampler may also fail to stop; starting a fresh one is the
        // recovery path that matters.
      }
      this._startSampler()
    }, delay)
    this._restartTimer.unref?.()
  }

  restartWatcher() {
    if (!this._started) this._started = true
    if (this._restartTimer) {
      clearTimeout(this._restartTimer)
      this._restartTimer = null
    }
    this._restartAttempts = 0
    const previous = this._sampler
    this._sampler = null
    try {
      previous?.stop?.()
    } catch {
      // See _scheduleRestart: stopping the old child is best effort.
    }
    if (!this.samplerFactory) {
      this._phase = 'unsupported'
      return this.snapshot()
    }
    this._startSampler()
    return this.snapshot()
  }

  async stop() {
    this._started = false
    if (this._restartTimer) {
      clearTimeout(this._restartTimer)
      this._restartTimer = null
    }
    const sampler = this._sampler
    this._sampler = null
    try {
      sampler?.stop?.()
    } catch {
      // Best-effort process cleanup.
    }
    if (this._persistTimer) {
      clearTimeout(this._persistTimer)
      this._persistTimer = null
    }
    try {
      await this.flushNow()
    } catch (error) {
      this.logger?.error?.('[shiji] final save failed', error)
    }
  }

  status() {
    const current = this._lastObservation
    return {
      phase: this._phase,
      supported: this._phase !== 'unsupported',
      platform: this.platformName,
      error: this._watcherError,
      paused: this.state.settings.paused === true,
      idle: current ? current.idle === true : false,
      current:
        current && current.key
          ? {
              key: current.key,
              name: current.name,
              detail: current.detail,
              platform: current.platform,
              observedAt: current.observedAt,
            }
          : null,
      idleMs: current ? current.idleMs : null,
      activeSince: this.state.settings.paused ? null : this.activeSince,
      sampleIntervalMs: this.sampleIntervalMs,
      lastSampleAt: this.lastSampleAt,
      warning: this.loadWarning,
    }
  }

  snapshot(options = {}) {
    return buildSnapshot({
      state: this.state,
      status: this.status(),
      now: options.now ?? this.now(),
      date: options.date,
      rangeDays: options.rangeDays,
      version: this.version,
    })
  }

  _rememberApp(key, name, detail, platform, timestamp) {
    let changed = false
    const existing = this.state.apps[key]
    if (
      !existing ||
      existing.name !== name ||
      existing.detail !== detail ||
      existing.platform !== platform
    ) {
      this.state.apps[key] = { name, detail, platform }
      changed = true
    }
    const previousSeen = this.state.recent[key]
    if (!Number.isFinite(previousSeen) || Math.abs(timestamp - previousSeen) >= 1000) {
      this.state.recent[key] = Math.round(timestamp)
      changed = true
    }
    const entries = Object.entries(this.state.recent)
    if (entries.length > MAX_RECENT_APPS) {
      entries.sort((left, right) => right[1] - left[1])
      for (const [oldKey] of entries.slice(MAX_RECENT_APPS)) {
        if (!this.state.watchlist.includes(oldKey) && oldKey !== key) {
          delete this.state.recent[oldKey]
          changed = true
        }
      }
    }
    return changed
  }

  ingest(sample) {
    if (!this._started || !sample || typeof sample !== 'object') return false
    const timestamp = Number.isFinite(sample.at) ? Number(sample.at) : this.now()
    const key = isAppKey(sample.key) ? sample.key : null
    const providedName = cleanText(sample.name, MAX_APP_NAME_LENGTH)
    const name = key ? providedName || fallbackAppName(key) : null
    const detail = cleanText(sample.detail, MAX_DETAIL_LENGTH)
    const platform =
      sample.platform === 'darwin' || sample.platform === 'win32'
        ? sample.platform
        : key && key.startsWith('mac:')
          ? 'darwin'
          : this.platformName === 'darwin'
            ? 'darwin'
            : 'win32'
    const rawIdle = Number(sample.idleMs)
    const idleMs = Number.isFinite(rawIdle) && rawIdle >= 0 ? Math.round(rawIdle) : 0
    const idle = key !== null && idleMs >= this.state.settings.idleThresholdMs

    this._phase = 'running'
    this._watcherError = null
    this._restartAttempts = 0
    if (this._restartTimer) {
      clearTimeout(this._restartTimer)
      this._restartTimer = null
    }
    this.lastSampleAt = this.now()

    let changed = false
    if (key && name) {
      changed = this._rememberApp(key, name, detail, platform, timestamp) || changed
    }
    this._lastObservation = {
      key,
      name,
      detail,
      platform,
      idleMs,
      idle,
      observedAt: timestamp,
    }

    if (this.state.settings.paused || idle || !key || !name) {
      resetCoverageState(this)
      if (changed) this._schedulePersist()
      return changed
    }

    const previousTick = this._previousTickAt
    this._previousTickAt = timestamp
    let coverage = 0
    let fresh = false
    if (previousTick !== null && timestamp > previousTick) {
      const gap = timestamp - previousTick
      const maxGap = Math.max(
        this.sampleIntervalMs * MAX_COVERAGE_MULTIPLIER,
        this.sampleIntervalMs + 2000,
      )
      if (gap <= maxGap) {
        coverage = gap
        fresh = true
      }
    }
    if (!fresh || this._coverageKey !== key) {
      this.activeSince = fresh ? timestamp - coverage : timestamp
    }
    this._coverageKey = key
    if (coverage > 0) {
      this._addCoverage(timestamp - coverage, timestamp, key, name, detail, platform)
      changed = true
    }
    if (changed) this._schedulePersist()
    return changed
  }

  _addCoverage(start, end, key, name, detail, platform) {
    let cursor = start
    let safety = 0
    while (cursor < end - 0.5 && safety < 4) {
      safety += 1
      const day = localDateKey(cursor)
      const nextDay = startOfNextLocalDay(cursor)
      const segmentEnd = Math.min(end, nextDay)
      const segmentMs = Math.max(0, Math.round(segmentEnd - cursor))
      if (segmentMs <= 0) break
      if (!hasOwn(this.state.apps, key)) {
        this.state.apps[key] = { name, detail, platform }
      }
      let dayRecord = this.state.days[day]
      if (!dayRecord) dayRecord = this.state.days[day] = { apps: {}, intervals: [] }
      dayRecord.apps[key] = (dayRecord.apps[key] || 0) + segmentMs
      dayRecord.apps[key] = Math.min(MAX_DAY_MS, Math.round(dayRecord.apps[key]))
      this._appendInterval(dayRecord, key, Math.round(cursor), Math.round(segmentEnd))
      cursor = segmentEnd
    }
  }

  _appendInterval(dayRecord, key, start, end) {
    if (!Array.isArray(dayRecord.intervals)) dayRecord.intervals = []
    const last = dayRecord.intervals[dayRecord.intervals.length - 1]
    const mergeGap = Math.max(this.sampleIntervalMs * 2, 3000)
    if (last && last[0] === key && start >= last[2] && start - last[2] <= mergeGap) {
      last[2] = Math.max(last[2], end)
      return
    }
    if (dayRecord.intervals.length < MAX_INTERVALS_PER_DAY) {
      dayRecord.intervals.push([key, start, end])
    }
  }

  _schedulePersist() {
    this._dirty = true
    if (this.persistDelayMs === 0) {
      void this.flushNow().catch((error) => this.logger?.error?.('[shiji] persist failed', error))
      return
    }
    if (this._persistTimer) return
    this._persistTimer = setTimeout(() => {
      this._persistTimer = null
      void this.flushNow().catch((error) => this.logger?.error?.('[shiji] persist failed', error))
    }, this.persistDelayMs)
    this._persistTimer.unref?.()
  }

  async flushNow() {
    if (!this._dirty) {
      await this._flushTail.catch(() => {})
      return
    }
    if (this._persistTimer) {
      clearTimeout(this._persistTimer)
      this._persistTimer = null
    }
    this._dirty = false
    const raw = JSON.stringify(this.state)
    const write = this._flushTail
      .catch(() => {})
      .then(() => this.store.writeRaw(raw))
    this._flushTail = write
    try {
      await write
    } catch (error) {
      this._dirty = true
      throw error
    }
  }

  async _commit() {
    this._dirty = true
    try {
      await this.flushNow()
    } catch (error) {
      throw new ShijiError(
        'storage_failed',
        `Could not save Shiji data: ${error instanceof Error ? error.message : String(error)}`,
        500,
      )
    }
  }

  async watchAdd(key) {
    if (!isAppKey(key)) throw new ShijiError('invalid_app', 'Choose an app from the list.')
    if (!hasOwn(this.state.apps, key)) {
      throw new ShijiError('unknown_app', 'Shiji has not seen that app yet.')
    }
    if (this.state.watchlist.includes(key)) return
    if (this.state.watchlist.length >= MAX_WATCHLIST) {
      throw new ShijiError('watchlist_full', `You can follow up to ${MAX_WATCHLIST} apps.`)
    }
    this.state.watchlist.push(key)
    await this._commit()
  }

  async watchRemove(key) {
    if (!isAppKey(key)) throw new ShijiError('invalid_app', 'Choose an app from the list.')
    if (!this.state.watchlist.includes(key)) return
    this.state.watchlist = this.state.watchlist.filter((item) => item !== key)
    await this._commit()
  }

  async setPaused(paused) {
    if (typeof paused !== 'boolean') throw new ShijiError('invalid_payload', 'paused must be true or false.')
    if (this.state.settings.paused === paused) return
    this.state.settings.paused = paused
    resetCoverageState(this)
    await this._commit()
  }

  async setIdleThreshold(seconds) {
    const value = Number(seconds)
    if (!IDLE_THRESHOLD_CHOICES.includes(value)) {
      throw new ShijiError('invalid_idle', 'Choose 1, 2, 5 or 10 minutes.')
    }
    const ms = value * 1000
    if (this.state.settings.idleThresholdMs === ms) return
    this.state.settings.idleThresholdMs = ms
    resetCoverageState(this)
    await this._commit()
  }

  async clearDay(date) {
    if (!isDateKey(date)) throw new ShijiError('invalid_date', 'The date must use YYYY-MM-DD.')
    if (hasOwn(this.state.days, date)) delete this.state.days[date]
    if (date === localDateKey(this.now())) resetCoverageState(this)
    await this._commit()
  }

  async clearAll() {
    this.state.days = {}
    resetCoverageState(this)
    await this._commit()
  }

  exportCsv() {
    const lines = ['date,app,detail,platform,seconds,duration']
    const dates = Object.keys(this.state.days).sort()
    for (const date of dates) {
      const day = this.state.days[date]
      for (const [key, ms] of Object.entries(day.apps)) {
        const meta = this.state.apps[key] || normalizeMeta(undefined, key)
        const seconds = ms / 1000
        lines.push(
          [
            csvCell(date),
            csvCell(meta.name),
            csvCell(meta.detail),
            csvCell(meta.platform),
            csvCell(seconds.toFixed(1)),
            csvCell(hhmmss(seconds)),
          ].join(','),
        )
      }
    }
    return `${lines.join('\r\n')}\r\n`
  }
}
