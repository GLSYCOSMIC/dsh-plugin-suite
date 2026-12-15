/**
 * Host half of the Sidebar toolkit plugin.
 *
 * Owns the owner-only RPC channel for native multi-monitor screenshots
 * (capture-start/capture-status plus the virtual-desktop preview fallback and
 * clipboard crop) and one-click restart. The restart helper and marker stay in
 * `$DSH_HOME/plugin-data/balance-usage/` so an upgrade from the combined plugin
 * inherits the existing marker path.
 * @module dsh-plugin-sidebar-toolkit
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const name = 'sidebar-toolkit'

/** Owner-only logical RPC channel of this plugin. */
export const CHANNEL = '/dsh-plugin-sidebar-toolkit'

/** Refuse oversized screenshot RPC payloads (decoded PNG bytes). */
const SCREENSHOT_MAX_BYTES = 25 * 1024 * 1024
/** Longest edge of the JPEG preview returned to the renderer. */
const SCREENSHOT_PREVIEW_MAX_EDGE = 1280
/** Unclaimed capture and upload state is dropped after this long. */
const SCREENSHOT_STATE_TTL_MS = 60_000
/** Native overlay processes are killed after this long. */
const NATIVE_CAPTURE_TIMEOUT_MS = 5 * 60 * 1000

/** `$DSH_HOME`, falling back to `~/.dsh`. */
function dshHomeDirectory() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return path.resolve(configured)
  return path.join(os.homedir(), '.dsh')
}

/** Marker written right before a restart so the next process can confirm it. */
export function restartMarkerFilePath() {
  return path.join(dshHomeDirectory(), 'plugin-data', 'balance-usage', 'restart-marker.json')
}

/** A failure result carrying one stable machine code. */
function failure(code, message) {
  return { ok: false, error: { code: `sidebar-toolkit/${code}`, message, details: {} } }
}

export function apply(ctx) {
  const screenPowerShellPath = () => path.join(
    process.env.SystemRoot ?? 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  )

  const nativeCaptureScriptPath = () => fileURLToPath(new URL('./native-capture.ps1', import.meta.url))
  const nativeCaptures = new Map()

  const cleanupNativeCapture = (captureId, kill = false) => {
    const entry = nativeCaptures.get(captureId)
    if (entry === undefined) return
    if (entry.timer !== null) {
      clearTimeout(entry.timer)
      entry.timer = null
    }
    if (kill && entry.child !== null) {
      try {
        entry.child.kill()
      } catch {
        // The process may already have exited.
      }
    }
    nativeCaptures.delete(captureId)
    try {
      fs.rmSync(entry.resultPath, { force: true })
    } catch {
      // Best-effort cleanup of the tiny result JSON.
    }
  }

  const readNativeResult = (entry) => {
    try {
      let text = fs.readFileSync(entry.resultPath, 'utf8')
      if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
      const value = JSON.parse(text)
      return value !== null && typeof value === 'object' ? value : null
    } catch {
      return null
    }
  }

  const mapNativeResult = (value) => {
    if (value.action === 'error') {
      return {
        status: 'error',
        code: typeof value.code === 'string' && value.code !== '' ? value.code : 'native-failed',
        detail: typeof value.detail === 'string' ? value.detail.slice(0, 2000) : '',
      }
    }
    if (value.action === 'save') {
      return {
        status: 'done',
        action: 'save',
        path: typeof value.path === 'string' ? value.path : '',
      }
    }
    if (value.action === 'copy' || value.action === 'cancel') {
      return { status: 'done', action: value.action }
    }
    return { status: 'error', code: 'native-failed', detail: 'invalid native capture result' }
  }

  const captureStart = async () => {
    const captureId = randomUUID()
    const resultPath = path.join(os.tmpdir(), `dsh-native-result-${process.pid}-${captureId}.json`)
    const scriptPath = nativeCaptureScriptPath()
    if (!fs.existsSync(scriptPath)) {
      return { status: 'error', code: 'native-unavailable', detail: 'native-capture.ps1 is missing' }
    }
    const entry = {
      captureId,
      resultPath,
      startedAt: Date.now(),
      child: null,
      exitCode: null,
      exited: false,
      timedOut: false,
      error: null,
      timer: null,
    }
    nativeCaptures.set(captureId, entry)
    let child
    try {
      child = spawn(
        screenPowerShellPath(),
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', scriptPath, '-ResultPath', resultPath],
        { windowsHide: true, stdio: 'ignore' },
      )
    } catch (error) {
      cleanupNativeCapture(captureId)
      return {
        status: 'error',
        code: 'native-unavailable',
        detail: error instanceof Error ? error.message : String(error),
      }
    }
    entry.child = child
    child.once('exit', (code, signal) => {
      entry.exitCode = code
      entry.exited = true
      if (signal !== null) entry.exitCode = entry.exitCode === 0 ? 1 : (entry.exitCode ?? 1)
    })
    child.once('error', (error) => {
      entry.error = error
      entry.exited = true
      entry.exitCode = 1
    })
    const started = await new Promise(resolve => {
      let settled = false
      child.once('spawn', () => {
        if (settled) return
        settled = true
        resolve(true)
      })
      child.once('error', () => {
        if (settled) return
        settled = true
        resolve(false)
      })
    })
    if (!started) {
      const detail = entry.error instanceof Error ? entry.error.message : 'native capture failed to start'
      cleanupNativeCapture(captureId)
      return { status: 'error', code: 'native-unavailable', detail }
    }
    const timer = setTimeout(() => {
      entry.timedOut = true
      try {
        child.kill()
      } catch {
        // The process may already have exited.
      }
    }, NATIVE_CAPTURE_TIMEOUT_MS)
    timer.unref?.()
    entry.timer = timer
    return { status: 'ok', captureId }
  }

  const captureStatus = (payload) => {
    const captureId = typeof payload?.captureId === 'string' ? payload.captureId : ''
    const entry = nativeCaptures.get(captureId)
    if (entry === undefined) {
      return { status: 'error', code: 'capture-not-found', detail: 'native capture session not found' }
    }
    if (entry.timedOut || Date.now() - entry.startedAt > NATIVE_CAPTURE_TIMEOUT_MS) {
      cleanupNativeCapture(captureId, true)
      return { status: 'error', code: 'timeout', detail: 'native capture exceeded 5 minutes' }
    }
    const result = readNativeResult(entry)
    if (result !== null) {
      const mapped = mapNativeResult(result)
      cleanupNativeCapture(captureId)
      return mapped
    }
    if (entry.exited) {
      const late = readNativeResult(entry)
      if (late !== null) {
        const mapped = mapNativeResult(late)
        cleanupNativeCapture(captureId)
        return mapped
      }
      const cleanExit = entry.exitCode === 0 && entry.error === null
      const detail = entry.error instanceof Error
        ? entry.error.message
        : `native capture exited with code ${entry.exitCode ?? 'unknown'}`
      cleanupNativeCapture(captureId)
      return cleanExit
        ? { status: 'done', action: 'cancel' }
        : { status: 'error', code: 'native-unavailable', detail }
    }
    return { status: 'running' }
  }

  const shots = new Map()

  const keepShot = (shotId, entry) => {
    const timer = setTimeout(() => {
      shots.delete(shotId)
    }, SCREENSHOT_STATE_TTL_MS)
    timer.unref?.()
    entry.timer = timer
    shots.set(shotId, entry)
  }

  const dropShot = (shotId) => {
    const shot = shots.get(shotId)
    if (shot === undefined) return
    if (shot.timer !== undefined) clearTimeout(shot.timer)
    shots.delete(shotId)
  }

  const captureScreen = async () => {
    const shotId = randomUUID()
    const pngPath = path.join(os.tmpdir(), `dsh-shot-${process.pid}-${shotId}.png`)
    const previewPath = path.join(os.tmpdir(), `dsh-shot-${process.pid}-${shotId}.jpg`)
    const scriptPath = path.join(os.tmpdir(), `dsh-capture-${process.pid}-${Date.now()}.ps1`)
    const pngEscaped = pngPath.replace(/'/g, "''")
    const previewEscaped = previewPath.replace(/'/g, "''")
    const script = `$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class DshDpi { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); }
"@
[DshDpi]::SetProcessDPIAware() | Out-Null
$vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
$bmp = New-Object System.Drawing.Bitmap $vs.Width, $vs.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($vs.Left, $vs.Top, 0, 0, $vs.Size)
$g.Dispose()
$bmp.Save('${pngEscaped}', [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$img = [System.Drawing.Image]::FromFile('${pngEscaped}')
$scale = [Math]::Min(1.0, ${SCREENSHOT_PREVIEW_MAX_EDGE}.0 / [Math]::Max($img.Width, $img.Height))
$pw = [Math]::Max(1, [int][Math]::Round($img.Width * $scale))
$ph = [Math]::Max(1, [int][Math]::Round($img.Height * $scale))
$small = New-Object System.Drawing.Bitmap $pw, $ph
$sg = [System.Drawing.Graphics]::FromImage($small)
$sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$sg.DrawImage($img, 0, 0, $pw, $ph)
$small.Save('${previewEscaped}', [System.Drawing.Imaging.ImageFormat]::Jpeg)
$sg.Dispose()
$small.Dispose()
$img.Dispose()
[Console]::Out.WriteLine(("{0}x{1}" -f $vs.Width, $vs.Height))
[Console]::Out.WriteLine(("{0}x{1}" -f $pw, $ph))
`
    try {
      fs.writeFileSync(scriptPath, `\uFEFF${script}`, { encoding: 'utf8' })
    } catch {
      return { status: 'error', code: 'capture-failed', detail: 'cannot write capture script' }
    }
    let execution
    try {
      execution = await new Promise(resolve => {
        try {
          execFile(
            screenPowerShellPath(),
            ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
            { timeout: 15_000, windowsHide: true, maxBuffer: 1024 * 1024 },
            (error, stdout, stderr) => resolve({ error, stdout, stderr }),
          )
        } catch (error) {
          // A confined host can refuse process creation before the callback;
          // report it as an unavailable PowerShell instead of throwing.
          resolve({ error, stdout: '', stderr: '' })
        }
      })
    } finally {
      try {
        fs.rmSync(scriptPath, { force: true })
      } catch {
        // Best-effort temp cleanup.
      }
    }
    try {
      if (execution.error !== null && execution.error !== undefined) {
        const code = execution.error.code
        if (code === 'ENOENT' || code === 'EPERM') return { status: 'error', code: 'powershell-unavailable' }
        if (execution.error.killed === true || code === 'ETIMEDOUT') return { status: 'error', code: 'timeout' }
        return {
          status: 'error',
          code: 'capture-failed',
          detail: String(execution.stderr || execution.stdout || execution.error.message || '').trim().slice(0, 2000),
        }
      }
      const lines = String(execution.stdout ?? '').trim().split(/\r?\n/).map(line => line.trim()).filter(line => line !== '')
      const sizes = lines.filter(line => /^\d{1,5}x\d{1,5}$/.test(line))
      if (sizes.length < 2) {
        return { status: 'error', code: 'capture-failed', detail: 'missing capture dimensions' }
      }
      const [width, height] = sizes[0].split('x').map(value => Number(value))
      const [previewWidth, previewHeight] = sizes[1].split('x').map(value => Number(value))
      if (!(width > 0 && height > 0 && previewWidth > 0 && previewHeight > 0)) {
        return { status: 'error', code: 'capture-failed', detail: 'invalid capture dimensions' }
      }
      let bytes
      try {
        bytes = fs.readFileSync(pngPath)
      } catch (error) {
        return {
          status: 'error',
          code: 'capture-failed',
          detail: `capture file missing: ${error instanceof Error ? error.message : String(error)}`,
        }
      }
      if (bytes.length === 0 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
        return { status: 'error', code: 'capture-failed', detail: 'capture file is not PNG' }
      }
      if (bytes.length > SCREENSHOT_MAX_BYTES) return { status: 'error', code: 'too-large' }
      let preview
      try {
        preview = fs.readFileSync(previewPath)
      } catch (error) {
        return {
          status: 'error',
          code: 'preview-failed',
          detail: error instanceof Error ? error.message : String(error),
        }
      }
      if (preview.length === 0 || preview[0] !== 0xff || preview[1] !== 0xd8) {
        return { status: 'error', code: 'preview-failed', detail: 'preview is not JPEG' }
      }
      const previewDataUrl = `data:image/jpeg;base64,${preview.toString('base64')}`
      const source = 'virtual-screen'
      keepShot(shotId, {
        bytes,
        previewDataUrl,
        width,
        height,
        previewWidth,
        previewHeight,
        source,
        at: Date.now(),
      })
      return { status: 'ok', shotId, width, height, previewWidth, previewHeight, previewDataUrl, source }
    } finally {
      for (const file of [pngPath, previewPath]) {
        try {
          fs.rmSync(file, { force: true })
        } catch {
          // Best-effort cleanup so full-screen content is not left on disk.
        }
      }
    }
  }

  const cropToClipboard = async (payload) => {
    const shotId = typeof payload?.shotId === 'string' ? payload.shotId : ''
    const shot = shots.get(shotId)
    if (shot === undefined) return { status: 'error', code: 'shot-not-found' }
    const values = ['x', 'y', 'w', 'h'].map(key => Number(payload?.[key]))
    if (!values.every(Number.isFinite)) return { status: 'error', code: 'invalid-rect' }
    let [x, y, w, h] = values.map(value => Math.round(value))
    x = Math.max(0, Math.min(shot.width, x))
    y = Math.max(0, Math.min(shot.height, y))
    w = Math.min(w, shot.width - x)
    h = Math.min(h, shot.height - y)
    if (!(w > 0 && h > 0)) return { status: 'error', code: 'invalid-rect' }
    const pngPath = path.join(os.tmpdir(), `dsh-shot-${process.pid}-${shotId}.png`)
    const scriptPath = path.join(os.tmpdir(), `dsh-shot-crop-${process.pid}-${Date.now()}.ps1`)
    const script = [
      "$ErrorActionPreference = 'Stop'",
      'Add-Type -AssemblyName System.Drawing',
      'Add-Type -AssemblyName System.Windows.Forms',
      `$src = [System.Drawing.Image]::FromFile('${pngPath.replace(/'/g, "''")}')`,
      `$bmp = New-Object System.Drawing.Bitmap ${w}, ${h}`,
      '$g = [System.Drawing.Graphics]::FromImage($bmp)',
      `$g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, ${w}, ${h}), (New-Object System.Drawing.Rectangle ${x}, ${y}, ${w}, ${h}), [System.Drawing.GraphicsUnit]::Pixel)`,
      '$g.Dispose()',
      '$src.Dispose()',
      '[System.Windows.Forms.Clipboard]::SetImage($bmp)',
      '$bmp.Dispose()',
    ].join('\r\n')
    try {
      fs.writeFileSync(pngPath, shot.bytes, { mode: 0o600 })
      fs.writeFileSync(scriptPath, `\uFEFF${script}`, { encoding: 'utf8' })
    } catch (error) {
      for (const file of [pngPath, scriptPath]) {
        try { fs.rmSync(file, { force: true }) } catch { /* best effort */ }
      }
      return {
        status: 'error',
        code: 'crop-failed',
        detail: error instanceof Error ? error.message : String(error),
      }
    }
    let lastDetail = ''
    try {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (attempt > 0) await new Promise(resolve => setTimeout(resolve, 150))
        const execution = await new Promise(resolve => {
          try {
            execFile(
              screenPowerShellPath(),
              ['-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
              { timeout: 15_000, windowsHide: true, maxBuffer: 1024 * 1024 },
              (error, stdout, stderr) => resolve({ error, stdout, stderr }),
            )
          } catch (error) {
            resolve({ error, stdout: '', stderr: '' })
          }
        })
        if (execution.error === null || execution.error === undefined) return { status: 'ok' }
        const code = execution.error.code
        if (code === 'ENOENT' || code === 'EPERM') return { status: 'error', code: 'powershell-unavailable' }
        if (execution.error.killed === true || code === 'ETIMEDOUT') return { status: 'error', code: 'timeout' }
        lastDetail = String(execution.stderr || execution.stdout || execution.error.message || '').trim().slice(0, 2000)
      }
      return { status: 'error', code: 'clipboard-failed', detail: lastDetail }
    } finally {
      for (const file of [pngPath, scriptPath]) {
        try {
          fs.rmSync(file, { force: true })
        } catch {
          // Best-effort cleanup.
        }
      }
    }
  }

  const screenshotDispose = (payload) => {
    const shotId = typeof payload?.shotId === 'string' ? payload.shotId : ''
    dropShot(shotId)
    return { status: 'ok' }
  }

  const restartApp = async () => {
    const exePath = typeof process.env.DSH_NODE_EXECUTABLE === 'string' && process.env.DSH_NODE_EXECUTABLE !== ''
      ? process.env.DSH_NODE_EXECUTABLE
      : process.execPath
    const markerPath = restartMarkerFilePath()
    const helperPath = path.join(path.dirname(markerPath), 'restart-helper.ps1')
    const logPath = path.join(path.dirname(markerPath), 'restart-helper.log')
    const helperScript = [
      "param([string]$ExePath = '', [string]$LogPath = '')",
      'Start-Sleep -Milliseconds 1200',
      '$exe = $ExePath',
      "if (-not $exe -or -not (Test-Path -LiteralPath $exe)) { $exe = (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Path) }",
      "if ($LogPath) { Add-Content -LiteralPath $LogPath -Value ('start exe=' + $exe) -ErrorAction SilentlyContinue }",
      'if (-not $exe) { exit 3 }',
      "Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | ForEach-Object { try { Stop-Process -Id $_.Id -Force -ErrorAction Stop } catch { if ($LogPath) { Add-Content -LiteralPath $LogPath -Value ('stop failed: ' + $_.Exception.Message) -ErrorAction SilentlyContinue } } }",
      "if ($LogPath) { Add-Content -LiteralPath $LogPath -Value ('killed remaining=' + (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | Measure-Object).Count) -ErrorAction SilentlyContinue }",
      "for ($i = 0; $i -lt 30; $i++) { if (-not (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue)) { break }; Start-Sleep -Milliseconds 200 }",
      'Start-Sleep -Milliseconds 300',
      'Start-Process -FilePath $exe -WorkingDirectory (Split-Path -Parent $exe)',
      "if ($LogPath) { Add-Content -LiteralPath $LogPath -Value 'restarted' -ErrorAction SilentlyContinue }",
    ].join('\r\n')
    const quoted = (value) => "'" + String(value).replace(/'/g, "''") + "'"
    const launcherScript = [
      `$cmd = 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${helperPath}" -ExePath "${exePath}" -LogPath "${logPath}"'`,
      "try { $null = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd }; exit 0 } catch { exit 1 }",
    ].join('; ')
    try {
      fs.mkdirSync(path.dirname(markerPath), { recursive: true })
      fs.writeFileSync(helperPath, '\uFEFF' + helperScript, 'utf8')
      fs.writeFileSync(markerPath, JSON.stringify({ at: Date.now(), pid: process.pid }), 'utf8')
    } catch {
      return { status: 'error', code: 'restart-failed' }
    }
    try {
      const child = spawn(
        screenPowerShellPath(),
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(launcherScript, 'utf16le').toString('base64')],
        { stdio: 'ignore', windowsHide: true },
      )
      child.on('error', () => {})
      child.unref()
      return { status: 'ok' }
    } catch {
      try {
        fs.rmSync(markerPath, { force: true })
      } catch {
        // Best-effort cleanup.
      }
      return { status: 'error', code: 'restart-failed' }
    }
  }

  const restartStatus = () => {
    const markerPath = restartMarkerFilePath()
    try {
      if (!fs.existsSync(markerPath)) return { restarted: false }
      const raw = fs.readFileSync(markerPath, 'utf8')
      fs.rmSync(markerPath, { force: true })
      let marker = null
      try {
        marker = JSON.parse(raw)
      } catch {
        marker = null
      }
      const at = marker !== null && typeof marker.at === 'number' ? marker.at : 0
      const now = Date.now()
      const processStartedAt = now - Math.round(process.uptime() * 1000)
      const fresh = at > 0 && now - at < 3 * 60 * 1000
      const previousProcess = marker !== null && typeof marker.pid === 'number' ? marker.pid !== process.pid : true
      return { restarted: Boolean(fresh && at < processStartedAt && previousProcess) }
    } catch {
      return { restarted: false }
    }
  }

  const handler = async (endpoint, payload, signal, peer) => {
    if (peer?.principal?.kind !== 'owner') return failure('forbidden', 'Owner access is required.')
    try {
      if (endpoint === 'capture-screen') {
        return { ok: true, value: await captureScreen(payload, signal) }
      }
      if (endpoint === 'capture-start') {
        return { ok: true, value: await captureStart() }
      }
      if (endpoint === 'capture-status') {
        return { ok: true, value: captureStatus(payload) }
      }
      if (endpoint === 'restart-app') {
        return { ok: true, value: await restartApp() }
      }
      if (endpoint === 'restart-status') {
        return { ok: true, value: restartStatus() }
      }
      if (endpoint === 'screenshot-dispose') {
        return { ok: true, value: screenshotDispose(payload) }
      }
      if (endpoint === 'crop-to-clipboard') {
        return { ok: true, value: await cropToClipboard(payload) }
      }
      return failure('unknown-method', `Unknown method ${String(endpoint)}`)
    } catch (error) {
      if (signal.aborted) throw error
      return failure('failed', error instanceof Error ? error.message : String(error))
    }
  }

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, handler)
  })

  ctx.effect(() => () => {
    for (const captureId of [...nativeCaptures.keys()]) cleanupNativeCapture(captureId, true)
    for (const shotId of [...shots.keys()]) dropShot(shotId)
  }, 'sidebar-toolkit: capture cleanup')
}
