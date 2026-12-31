/**
 * Cross-platform foreground sampler adapters.
 *
 * Windows uses a persistent Windows PowerShell process (always present on
 * Windows 10/11) calling two tiny Win32 APIs. macOS uses a persistent JXA
 * process reading NSWorkspace. Both stream one compact JSON line per sample
 * on stdout. No window titles, URLs, documents or input are collected.
 */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import readline from 'node:readline'

const SCRIPT_DIR = fileURLToPath(new URL('./watchers/', import.meta.url))
const MAX_STDERR_SNIPPET = 1200

export function parseObservationLine(line, expectedPlatform) {
  let value
  try {
    value = JSON.parse(String(line))
  } catch {
    return null
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  if (typeof value.error === 'string' && value.error.trim()) {
    throw new Error(value.error.trim())
  }
  const platform =
    value.platform === 'win32' || value.platform === 'darwin'
      ? value.platform
      : expectedPlatform === 'darwin'
        ? 'darwin'
        : 'win32'
  const key =
    typeof value.key === 'string' && /^(win|mac):/.test(value.key) && value.key.length <= 620
      ? value.key
      : null
  const name =
    typeof value.name === 'string' && value.name.trim()
      ? value.name.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)
      : null
  const detail =
    typeof value.detail === 'string'
      ? value.detail.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
      : ''
  const rawIdle = Number(value.idleMs)
  const idleMs = Number.isFinite(rawIdle) && rawIdle >= 0 ? Math.round(rawIdle) : 0
  return { key: name ? key : null, name, detail, platform, idleMs }
}

function normalizeError(error) {
  if (error instanceof Error) return error
  return new Error(String(error ?? 'Unknown sampler error'))
}

export function watcherCommand(platform, intervalMs, scriptDir = SCRIPT_DIR, env = process.env) {
  const interval = String(
    Math.min(60000, Math.max(1000, Math.round(Number(intervalMs) || 5000))),
  )
  if (platform === 'win32') {
    const systemRoot = env.SystemRoot || env.windir || 'C:\\Windows'
    const powershell = path.join(
      systemRoot,
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe',
    )
    return {
      command: powershell,
      args: [
        '-NoLogo',
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-File',
        path.join(scriptDir, 'windows-watcher.ps1'),
        '-IntervalMs',
        interval,
      ],
    }
  }
  if (platform === 'darwin') {
    return {
      command: '/usr/bin/osascript',
      args: ['-l', 'JavaScript', path.join(scriptDir, 'macos-watcher.js'), interval],
    }
  }
  return null
}

/**
 * A persistent child is created lazily by start(). The sampler reports a
 * fatal error once per failed child; the engine owns restart/backoff policy.
 */
export function createSystemSampler({
  platform = process.platform,
  intervalMs = 5000,
  env = process.env,
  scriptDir = SCRIPT_DIR,
  spawnImpl = spawn,
  onSample,
  onError,
} = {}) {
  if (platform !== 'win32' && platform !== 'darwin') return null
  let child = null
  let rl = null
  let stopping = false
  let failedForChild = false
  let stderrTail = ''

  function fail(error) {
    if (stopping || failedForChild) return
    failedForChild = true
    try {
      onError?.(normalizeError(error))
    } catch {
      // A consumer callback must never turn cleanup into a second failure.
    }
  }

  function cleanupChild() {
    try {
      rl?.close()
    } catch {
      // ignore
    }
    rl = null
    child = null
  }

  return {
    platform,
    start() {
      if (child) return
      const command = watcherCommand(platform, intervalMs, scriptDir, env)
      if (!command) {
        fail(new Error(`Unsupported platform: ${platform}`))
        return
      }
      stopping = false
      failedForChild = false
      stderrTail = ''
      const spawned = spawnImpl(command.command, command.args, {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env,
      })
      child = spawned
      spawned.on('error', (error) => {
        if (child !== spawned) return
        cleanupChild()
        fail(error)
      })
      spawned.stderr?.on('data', (chunk) => {
        stderrTail = (stderrTail + String(chunk)).slice(-MAX_STDERR_SNIPPET)
      })
      if (spawned.stdout) {
        rl = readline.createInterface({ input: spawned.stdout, crlfDelay: Infinity })
        rl.on('line', (line) => {
          const trimmed = String(line).trim()
          if (!trimmed.startsWith('{')) return
          try {
            const observation = parseObservationLine(trimmed, platform)
            if (observation) onSample?.(observation)
            stderrTail = ''
          } catch (error) {
            fail(error)
          }
        })
      }
      spawned.on('close', (code, signal) => {
        if (child !== spawned) return
        cleanupChild()
        if (stopping) return
        const detail = stderrTail.replace(/\s+/g, ' ').trim()
        const reason = signal
          ? `Foreground sampler exited (${signal}).`
          : `Foreground sampler exited with code ${code}.`
        fail(new Error(detail ? `${reason} ${detail}` : reason))
      })
    },
    stop() {
      stopping = true
      const current = child
      cleanupChild()
      if (current) {
        try {
          current.kill()
        } catch {
          // ignore a child that already exited
        }
      }
    },
  }
}
