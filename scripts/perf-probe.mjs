/* Mobile cold-start probe (Chrome DevTools Protocol, no extra deps).
 * Usage: node scripts/perf-probe.mjs --url <url> --mode city|combat [--label name] [--out file] [--fast] [--full]
 * Throttle default = Lighthouse mobile: 1.6 Mbps down / 750 kbps up / 150 ms RTT, CPU x4, cache off, 915x412 @2.5.
 * Headless browser runs muted and its profile lives in %TEMP%/qoder-perf-* and is removed at the end. */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import WebSocket from 'ws'

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => { if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return a }, []))
const URL_ = args.url, MODE = args.mode || 'city', LABEL = args.label || MODE, OUT = args.out || null
const FAST = !!args.fast, NO_THROTTLE = !!args['no-throttle'], CPU = Number(args.cpu || 4), SHOT = args.shot || null

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const dir = mkdtempSync(join(tmpdir(), 'qoder-perf-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = spawn(CHROME, [
  '--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-sync', '--disable-translate', '--hide-scrollbars',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  `--user-data-dir=${dir}`, '--remote-debugging-port=0', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })

let port = 0
const gotPort = new Promise((resolve, reject) => {
  let buf = ''
  const t = setTimeout(() => reject(new Error('Chrome did not report DevTools port')), 20000)
  chrome.stderr.on('data', (d) => {
    buf += d.toString()
    const m = buf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//)
    if (m) { clearTimeout(t); port = +m[1]; resolve() }
  })
})

let ws, id = 0
const pending = new Map()
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id
  pending.set(mid, { resolve, reject, method })
  ws.send(JSON.stringify({ id: mid, method, params }))
})
const on = new Map()
const events = []
const listen = (method, fn) => { if (!on.has(method)) on.set(method, []); on.get(method).push(fn) }

async function main() {
  await gotPort
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const target = targets.find((t) => t.type === 'page')
  ws = new WebSocket(target.webSocketDebuggerUrl, { perMessageDeflate: false })
  await new Promise((r, j) => { ws.once('open', r); ws.once('error', j) })
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString())
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id)
      if (msg.error) p.reject(new Error(p.method + ': ' + msg.error.message)); else p.resolve(msg.result)
      return
    }
    events.push(msg)
    for (const fn of on.get(msg.method) || []) fn(msg.params)
  })

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Network.setCacheDisabled', { cacheDisabled: true })
  await send('Log.enable')
  await send('Performance.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 2.5, mobile: true })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' })
  const throttled = !NO_THROTTLE && !FAST
  if (throttled) {
    await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8, connectionType: 'cellular4g' })
    await send('Emulation.setCPUThrottlingRate', { rate: CPU })
  } else if (!NO_THROTTLE && FAST) {
    await send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: -1, uploadThroughput: -1 })
  }

  const consoleMsgs = [], errors = [], failed = []
  listen('Runtime.consoleAPICalled', (p) => {
    const text = p.args.map((a) => a.value ?? a.description ?? '').join(' ')
    consoleMsgs.push({ type: p.type, text })
  })
  listen('Runtime.exceptionThrown', (p) => errors.push({ kind: 'exception', text: p.exceptionDetails?.exception?.description || p.exceptionDetails?.text }))
  listen('Log.entryAdded', (p) => { if (p.entry.level === 'error') errors.push({ kind: 'log', text: p.entry.text, url: p.entry.url }) })
  listen('Network.responseReceived', (p) => { if (p.response.status >= 400) failed.push({ url: p.response.url, status: p.response.status }) })
  listen('Network.loadingFailed', (p) => { if (!p.canceled) failed.push({ url: p.requestId, error: p.errorText }) })

  const t0 = Date.now()
  await send('Page.navigate', { url: URL_ })
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: false })
    if (r.exceptionDetails) return null
    return r.result?.value
  }

  // Wait for DOM + readiness
  let ready = false, readyAt = null, detail = null
  const readyExpr = MODE === 'city'
    ? `(() => { const c = document.querySelector('canvas'); const l = document.querySelector('.ct-load'); if (c && !l && c.width > 10) return { t: performance.now(), canvas: [c.width, c.height], load: !!l }; return null })()`
    : `(() => { const b = document.getElementById('play'); if (b && !b.disabled) return { t: performance.now(), label: b.textContent }; return null })()`
  const deadline = Date.now() + (throttled ? 180000 : 60000)
  while (Date.now() < deadline) {
    const v = await evalJs(readyExpr)
    if (v) { ready = true; readyAt = Date.now() - t0; detail = v; break }
    await sleep(100)
  }

  // let fonts/paint settle a moment then collect paint timing & resources
  await sleep(300)
  if (SHOT) { const shot = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(SHOT, Buffer.from(shot.data, 'base64')) }
  const info = await evalJs(`(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const paint = Object.fromEntries(performance.getEntriesByType('paint').map((e) => [e.name, e.startTime]));
    const res = performance.getEntriesByType('resource').map((e) => ({ name: e.name.replace(location.origin, ''), type: e.initiatorType, start: Math.round(e.startTime), dur: Math.round(e.duration), transfer: e.transferSize || 0, encoded: e.encodedBodySize || 0, decoded: e.decodedBodySize || 0 }));
    return { nav: { ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd, transfer: nav.transferSize }, paint, res };
  })()`)
  const perf = await send('Performance.getMetrics')
  const metrics = Object.fromEntries(perf.metrics.map((m) => [m.name, m.value]))

  const resources = info.res || []
  const totalEncoded = resources.reduce((s, r) => s + r.encoded, 0) + (info.nav?.transfer || 0)
  const totalDecoded = resources.reduce((s, r) => s + r.decoded, 0)
  const js = resources.filter((r) => /\.js(\?|$)/.test(r.name))
  const img = resources.filter((r) => /\.(webp|png|jpe?g)(\?|$)/i.test(r.name))
  const glb = resources.filter((r) => /\.(glb|gltf)(\?|$)/i.test(r.name))
  const audio = resources.filter((r) => /\.(mp3|wav|ogg)(\?|$)/i.test(r.name))
  const sum = (arr) => arr.reduce((s, r) => s + r.encoded, 0)
  const largest = [...resources].sort((a, b) => b.encoded - a.encoded).slice(0, 12).map((r) => ({ name: r.name, encodedKB: +(r.encoded / 1024).toFixed(1), dur: r.dur }))

  const result = {
    label: LABEL, url: URL_, mode: MODE, throttled, cpu: throttled ? CPU : 1,
    ready, readyMs: readyAt, readyDetail: detail,
    nav: info.nav, paint: info.paint,
    counts: { total: resources.length + 1, js: js.length, img: img.length, glb: glb.length, audio: audio.length },
    bytes: { totalEncodedKB: +(totalEncoded / 1024).toFixed(1), totalDecodedKB: +(totalDecoded / 1024).toFixed(1), jsKB: +(sum(js) / 1024).toFixed(1), imgKB: +(sum(img) / 1024).toFixed(1), glbKB: +(sum(glb) / 1024).toFixed(1), audioKB: +(sum(audio) / 1024).toFixed(1) },
    largest,
    ...(args.list ? { resources: resources.map((r) => ({ name: r.name, encodedKB: +(r.encoded / 1024).toFixed(1), dur: r.dur })) } : {}),
    consoleErrors: errors,
    failedRequests: failed,
    consoleWarns: consoleMsgs.filter((m) => m.type === 'error' || m.type === 'warning').map((m) => m.text.slice(0, 300)),
    ...(args.log ? { consoleLog: consoleMsgs.map((m) => `${m.type}: ${m.text.slice(0, 300)}`) } : {}),
    heapMB: metrics.JSHeapUsedSize ? +(metrics.JSHeapUsedSize / 1048576).toFixed(1) : null,
    domNodes: metrics.Nodes || null,
  }
  console.log(JSON.stringify(result, null, 2))
  if (OUT) writeFileSync(OUT, JSON.stringify(result, null, 2))
  return result
}

let code = 0
try { await main() } catch (e) { console.error('probe failed:', e); code = 1 } finally {
  try { ws?.close() } catch {}
  try { chrome.kill() } catch {}
  await sleep(400)
  try { rmSync(dir, { recursive: true, force: true }) } catch {}
  process.exit(code)
}
