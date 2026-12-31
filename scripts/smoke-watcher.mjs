#!/usr/bin/env node
/**
 * Real sampler smoke check for Windows and macOS CI or local development.
 * It starts the same child process used by the plugin, prints two valid JSON
 * observations, and exits non-zero on a sampler error or a 15 second timeout.
 * A null-key observation is valid: CI runners may have no foreground window.
 */
import { createSystemSampler } from '../platform.js'

const platform = process.platform
if (platform !== 'win32' && platform !== 'darwin') {
  console.log(`Watcher smoke skipped: ${platform} is not a supported sampling platform.`)
  process.exit(0)
}

let count = 0
let finished = false
const sampler = createSystemSampler({
  platform,
  intervalMs: 1000,
  onSample(sample) {
    if (finished) return
    console.log(JSON.stringify(sample))
    count += 1
    if (count >= 2) finish(0)
  },
  onError(error) {
    if (finished) return
    console.error(`Watcher smoke failed: ${error.message}`)
    finish(1)
  },
})

if (!sampler) {
  console.error(`Watcher smoke failed: no sampler for ${platform}.`)
  process.exit(1)
}

function finish(code) {
  finished = true
  clearTimeout(timer)
  try {
    sampler.stop()
  } catch {
    // ignore
  }
  // Give the child a short moment to close; its pipe is already detached.
  setTimeout(() => process.exit(code), 50)
}

const timer = setTimeout(() => {
  if (finished) return
  console.error('Watcher smoke failed: no observation within 15 seconds.')
  finish(1)
}, 15000)

sampler.start()

