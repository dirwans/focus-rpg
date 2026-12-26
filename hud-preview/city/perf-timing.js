/* Perf-test overlay (mung mlebu build PERF_TEST=1): wektu saka app dibuka nganti first screen lan playable.
 * Nyimpen 3 percobaan cold start pungkasan ing localStorage, ditampilke kabeh ing pojok layar. */
const KEY = 'focus-rpg-perf-v1'
let state = null

const fmt = (ms) => (ms / 1000).toFixed(2) + 's'
const paintMs = () => {
  try {
    const list = performance.getEntriesByType('paint') || []
    const e = list.find((x) => x.name === 'first-contentful-paint') || list.find((x) => x.name === 'first-paint')
    return e ? e.startTime : null
  } catch { return null }
}
const clock = (ts) => {
  try { return new Date(ts).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Jakarta' }) } catch { return new Date(ts).toLocaleTimeString() }
}
const loadAttempts = (mode) => {
  try {
    const raw = window.localStorage.getItem(KEY + ':' + mode)
    const a = raw ? JSON.parse(raw) : []
    return Array.isArray(a) ? a.filter((x) => x && typeof x.first === 'number' && typeof x.playable === 'number').slice(-3) : []
  } catch { return [] }
}

function render() {
  if (!state || typeof document === 'undefined' || !document.body) return
  let el = document.getElementById('perf-test-overlay')
  if (!el) {
    el = document.createElement('div')
    el.id = 'perf-test-overlay'
    el.style.cssText = 'position:fixed;top:max(6px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right));z-index:2147483647;pointer-events:none;font:600 10px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(4,8,12,.78);border:1px solid rgba(255,255,255,.28);border-radius:6px;padding:5px 7px;max-width:250px;white-space:pre;text-align:left;letter-spacing:.01em'
    document.body.appendChild(el)
  }
  const s = state
  const rows = s.attempts.map((r, i) => `#${i + 1} ${fmt(r.first)} / ${fmt(r.playable)}  ${clock(r.at)}`).join('\n')
  el.textContent = `PERF TEST · ${s.mode.toUpperCase()}\nfirst screen ${s.first == null ? '…' : fmt(s.first)}   playable ${s.playable == null ? '…' : fmt(s.playable)}\nlast 3 cold starts (first / playable):\n${rows || '(none yet)'}`
}

function markPlayable() {
  if (!state || state.playable != null) return
  const first = state.first ?? paintMs() ?? performance.now()
  const playable = performance.now()
  state.first = first
  state.playable = playable
  const rec = { at: Date.now(), first: Math.round(first), playable: Math.round(playable) }
  try {
    const list = [...loadAttempts(state.mode), rec].slice(-3)
    window.localStorage.setItem(KEY + ':' + state.mode, JSON.stringify(list))
    state.attempts = list
  } catch {
    state.attempts = [...state.attempts, rec].slice(-3)
  }
  render()
}

export function perfStart(mode) {
  if (state) return
  state = { mode, first: paintMs(), playable: null, attempts: loadAttempts(mode) }
  window.__perfPlayable = markPlayable
  render()
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === 'first-contentful-paint' && state && state.first == null) { state.first = e.startTime; render() }
    }).observe({ type: 'paint', buffered: true })
  } catch { /* paint timing ora ana */ }
  if (state.first == null) requestAnimationFrame((t) => { if (state && state.first == null) { state.first = paintMs() ?? t; render() } })
}
