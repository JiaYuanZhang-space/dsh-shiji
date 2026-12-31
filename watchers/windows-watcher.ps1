param(
  [int]$IntervalMs = 5000
)

# Shiji foreground sampler for Windows 10/11.
# Emits one compact JSON line per sample: app identity, display name, executable
# basename and system idle time. Window titles and document names are never read.

$ErrorActionPreference = 'Stop'
try {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
} catch {
  # Keep running even if a redirected console rejects an encoding assignment.
}

$nativeSource = @'
using System;
using System.Runtime.InteropServices;

public static class ShijiForeground
{
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [StructLayout(LayoutKind.Sequential)]
    private struct LASTINPUTINFO
    {
        public uint cbSize;
        public uint dwTime;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    public static long IdleMilliseconds()
    {
        LASTINPUTINFO info = new LASTINPUTINFO();
        info.cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO));
        if (!GetLastInputInfo(ref info)) return 0;
        uint elapsed = unchecked((uint)Environment.TickCount - info.dwTime);
        return (long)elapsed;
    }
}
'@

function Write-Observation {
  param($Value)
  try {
    [Console]::Out.WriteLine(($Value | ConvertTo-Json -Compress -Depth 4))
    [Console]::Out.Flush()
  } catch {
    exit 0
  }
}

function Limit-Text {
  param([string]$Text, [int]$Limit)
  if ([string]::IsNullOrEmpty($Text)) { return '' }
  $clean = (($Text -replace '[\x00-\x1F\x7F]', ' ') -replace '\s+', ' ').Trim()
  if ($clean.Length -gt $Limit) { return $clean.Substring(0, $Limit) }
  return $clean
}

try {
  Add-Type -TypeDefinition $nativeSource -Language CSharp -ErrorAction Stop
} catch {
  Write-Observation ([ordered]@{
    platform = 'win32'
    error = ('无法启动 Windows 前台采样器：' + (Limit-Text $_.Exception.Message 500))
  })
  exit 1
}

function Get-Observation {
  $idle = 0L
  try { $idle = [long][ShijiForeground]::IdleMilliseconds() } catch { $idle = 0L }

  $handle = [ShijiForeground]::GetForegroundWindow()
  if ($handle -eq [IntPtr]::Zero) {
    return [ordered]@{
      platform = 'win32'
      key = $null
      name = $null
      detail = ''
      idleMs = $idle
    }
  }

  [uint32]$processIdValue = 0
  [void][ShijiForeground]::GetWindowThreadProcessId($handle, [ref]$processIdValue)
  if ($processIdValue -eq 0) {
    return [ordered]@{
      platform = 'win32'
      key = $null
      name = $null
      detail = ''
      idleMs = $idle
    }
  }

  $processInfo = $null
  try {
    $processInfo = Get-Process -Id $processIdValue -ErrorAction Stop
  } catch {
    # A just-closed elevated or protected process can still own the foreground
    # window for a fraction of a second. Report no app for this sample.
    return [ordered]@{
      platform = 'win32'
      key = $null
      name = $null
      detail = ''
      idleMs = $idle
    }
  }

  # Windows' own lock/logon surfaces are not applications the user is using.
  if ($processInfo.ProcessName -eq 'LockApp' -or $processInfo.ProcessName -eq 'LogonUI') {
    return [ordered]@{
      platform = 'win32'
      key = $null
      name = $null
      detail = ''
      idleMs = $idle
    }
  }

  $exePath = $null
  try { $exePath = $processInfo.MainModule.FileName } catch { $exePath = $null }
  $displayName = ''
  if ($exePath) {
    try {
      $versionInfo = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($exePath)
      $displayName = Limit-Text ([string]$versionInfo.FileDescription) 120
    } catch {
      $displayName = ''
    }
  }
  if ([string]::IsNullOrWhiteSpace($displayName)) {
    $displayName = Limit-Text ([string]$processInfo.ProcessName) 120
  }
  $detail = ''
  if ($exePath) {
    $detail = Limit-Text ([System.IO.Path]::GetFileName($exePath)) 200
  } else {
    $detail = Limit-Text (([string]$processInfo.ProcessName) + '.exe') 200
  }
  $identity = if ($exePath) { $exePath } else { [string]$processInfo.ProcessName }
  $key = 'win:' + (($identity -replace '\\', '/').ToLowerInvariant())

  return [ordered]@{
    platform = 'win32'
    key = $key
    name = $displayName
    detail = $detail
    idleMs = $idle
  }
}

$sleepInterval = [Math]::Max(1000, [Math]::Min(60000, $IntervalMs))
while ($true) {
  $tick = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  try {
    $observation = Get-Observation
    Write-Observation $observation
  } catch {
    Write-Observation ([ordered]@{
      platform = 'win32'
      error = (Limit-Text $_.Exception.Message 500)
    })
  }
  $elapsed = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() - $tick
  $wait = [Math]::Max(1, $sleepInterval - $elapsed)
  Start-Sleep -Milliseconds ([int]$wait)
}
