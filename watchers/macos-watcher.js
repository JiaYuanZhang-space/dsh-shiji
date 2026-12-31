// Shiji foreground sampler for macOS (JXA / osascript).
// Run as: /usr/bin/osascript -l JavaScript macos-watcher.js 5000
// Emits one compact JSON line per sample. It reads only the frontmost
// application's name, bundle id and executable basename plus system idle time.

ObjC.import('AppKit')
ObjC.import('CoreGraphics')
ObjC.import('Foundation')

function stdoutLine(text) {
  var handle = $.NSFileHandle.fileHandleWithStandardOutput
  var data = $(text + '\n').dataUsingEncoding($.NSUTF8StringEncoding)
  handle.writeData(data)
}

function emit(value) {
  try {
    stdoutLine(JSON.stringify(value))
  } catch (_) {
    // The parent closed our pipe (for example, during a DSH reload). Exit
    // quietly; an orphan sampler must not keep polling in the background.
    throw new Error('SHIJI_STDOUT_CLOSED')
  }
}

var cgIdleAvailable = true
var shellBridge = null

function idleThroughShell() {
  try {
    if (!shellBridge) {
      var current = Application.currentApplication()
      current.includeStandardAdditions = true
      shellBridge = current
    }
    var out = shellBridge.doShellScript(
      "/usr/sbin/ioreg -c IOHIDSystem -d 1 -r | /usr/bin/awk '/HIDIdleTime/ {print $NF; exit}'",
    )
    var ns = Number(String(out).trim())
    if (isFinite(ns) && ns >= 0) return Math.round(ns / 1000000)
  } catch (_) {
    // Leave idle unknown; the Host then counts only fresh samples and does
    // not confuse a failed idle query with a huge idle duration.
  }
  return null
}

function idleMilliseconds() {
  if (cgIdleAvailable) {
    try {
      // kCGEventSourceStateCombinedSessionState = 0
      // kCGAnyInputEventType = 0xFFFFFFFF
      var seconds = $.CGEventSourceSecondsSinceLastEventType(0, 4294967295)
      if (seconds !== undefined && seconds !== null) {
        var value = Number(seconds)
        if (isFinite(value) && value >= 0) return Math.round(value * 1000)
      }
    } catch (_) {
      cgIdleAvailable = false
    }
  }
  return idleThroughShell()
}

function unwrapString(value) {
  try {
    if (value === undefined || value === null) return ''
    var text = ObjC.unwrap(value)
    return text === undefined || text === null ? '' : String(text)
  } catch (_) {
    return ''
  }
}

function cleanText(text, limit) {
  return String(text || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit)
}

function run(argv) {
  var intervalMs = Number(argv && argv[0])
  if (!isFinite(intervalMs)) intervalMs = 5000
  intervalMs = Math.max(1000, Math.min(60000, Math.round(intervalMs)))

  while (true) {
    try {
      var front = $.NSWorkspace.sharedWorkspace.frontmostApplication
      var name = ''
      var bundleId = ''
      var detail = ''
      if (front) {
        name = cleanText(unwrapString(front.localizedName), 120)
        bundleId = unwrapString(front.bundleIdentifier)
        detail = cleanText(unwrapString(front.executableURL.lastPathComponent), 200)
      }
      if (!detail) detail = cleanText(bundleId, 200)
      var key = null
      if (name && bundleId) key = 'mac:' + bundleId.toLowerCase()
      else if (name) key = 'mac:name:' + name.toLowerCase()
      emit({
        platform: 'darwin',
        key: name ? key : null,
        name: name || null,
        detail: detail,
        idleMs: idleMilliseconds(),
      })
    } catch (error) {
      if (error && String(error.message).indexOf('SHIJI_STDOUT_CLOSED') >= 0) return
      try {
        emit({ platform: 'darwin', error: cleanText(error && error.message ? error.message : error, 500) })
      } catch (_) {
        return
      }
    }
    delay(intervalMs / 1000)
  }
}

