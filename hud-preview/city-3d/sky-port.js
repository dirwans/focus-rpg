/* Exact Three.js port of the approved 2.5D Arctron City sky & outer port:
 *   - sky() gradient, procedural clouds, 3 parallax skyline layers (from src/arcade-rig/city.js, read-only)
 *   - carrier(), freighter(), pylon(), GIANTS, away(), flight() dropship (from src/arcade-rig/city-dock.js, read-only)
 * Zero placeholder blocks, zero new assets generated or downloaded. */
import * as THREE from 'three'

const S = Math.sin, C = Math.cos
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const soft = (t) => t * t * (3 - 2 * t)
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const toTex = (canvas, wrapX = false) => {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  if (wrapX) t.wrapS = THREE.RepeatWrapping
  return t
}

/* ---------- Exact sky() port from src/arcade-rig/city.js ---------- */
function buildSkyCanvases() {
  const [a, x] = cv(64, 512)
  const g = x.createLinearGradient(0, 0, 0, 512)
  for (const [t, c] of [[0, '#1d1a38'], [0.28, '#3b2750'], [0.5, '#6e3552'], [0.68, '#a84a40'], [0.84, '#dd7534'], [1, '#f3a052']]) g.addColorStop(t, c)
  x.fillStyle = g
  x.fillRect(0, 0, 64, 512)

  // Procedural clouds lit from underneath by sunset
  const W = 640, H = 256
  const [cl, y] = cv(W, H)
  const im = y.createImageData(W, H)
  const N = seeded(41)
  const grid = Float32Array.from({ length: 4096 }, () => N())
  const v = (X, Y, P = 8) => {
    const i = Math.floor(X), j = Math.floor(Y)
    const f = X - i, h = Y - j
    const u = f * f * (3 - 2 * f), w = h * h * (3 - 2 * h)
    const q = (p, r) => grid[(p % P) + ((r & 63) << 6)]
    return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), w)
  }
  const fb = (X, Y) => v(X, Y) * 0.46 + v(X * 2, Y * 2.1 + 5, 16) * 0.27 + v(X * 4, Y * 4.3 + 9, 32) * 0.17 + v(X * 8, Y * 8.7 + 2, 64) * 0.1
  const F = new Float32Array(W * H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) F[j * W + i] = fb(i / 80, (j + 26 * v(i / 80, j / 60 + 30)) / (22 + 26 * (1 - j / H)))
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const t = j / H, d = F[j * W + i]
      const s = clamp((d - 0.46 - 0.05 * Math.abs(t - 0.5)) * 6.5, 0, 1)
      const e = clamp((d - F[Math.min(H - 1, j + 5) * W + i]) * 9 + 0.35, 0, 1) * (0.35 + 0.65 * t)
      const o = (j * W + i) * 4
      im.data[o] = lerp(44, 255, e)
      im.data[o + 1] = lerp(27, 138, e)
      im.data[o + 2] = lerp(56, 74, e)
      im.data[o + 3] = 255 * s * s * (3 - 2 * s) * 0.8 * Math.min(1, t * 6) * Math.min(1, (1 - t) * 5)
    }
  }
  y.putImageData(im, 0, 0)

  // Three distant skyline silhouette layers
  const layer = (seed, tone, rim, mist, top, n, win, big) => {
    const Q = seeded(seed)
    const [c, ly] = cv(2048, 512)
    const at = []
    for (let i = 0; i < n; i++) at.push(i)
    at.sort(() => Q() - 0.5)
    for (const i of at) {
      const X = ((i + Q() * 0.7) / n) * 2048 - 50
      const m = big.reduce((q, [p, w, u]) => Math.max(q, u * Math.exp(-(((X - p) / w) ** 2))), 0.42)
      const w = 60 + Q() * 95
      const h = top * m * (0.62 + Q() * 0.38)
      let x0 = X, x1 = X + w, y0 = 512
      const T = 2 + ((Q() * 3) | 0)
      for (let t = 0; t < T; t++) {
        const y1 = 512 - h * (0.55 + (0.45 * (t + 1)) / T)
        ly.fillStyle = tone; ly.fillRect(x0, y1, x1 - x0, y0 - y1)
        ly.fillRect(x0 - 3, y1, x1 - x0 + 6, 3)
        ly.fillStyle = rim; ly.fillRect(x0, y1, x1 - x0, 1.2)
        ly.fillRect(x1 - 1.4, y1, 1.4, y0 - y1)
        for (let b = y1 + 9; b < y0 - 4; b += 9) {
          for (let aa = x0 + 5; aa < x1 - 6; aa += 7) {
            if (Q() < win) {
              ly.fillStyle = Q() < 0.9 ? `rgba(255,${(150 + Q() * 70) | 0},${(70 + Q() * 50) | 0},${0.45 + Q() * 0.55})` : 'rgba(120,225,240,.7)'
              ly.fillRect(aa, b, 3.4, 3.6)
            }
          }
        }
        y0 = y1
        const s = (x1 - x0) * (0.08 + Q() * 0.16)
        x0 += s; x1 -= s * (0.4 + Q())
      }
      ly.fillStyle = tone
      if (Q() < 0.6) ly.fillRect(lerp(x0, x1, 0.3), y0 - 12, 14, 12)
      for (let j = 0; j < 2; j++) {
        if (Q() < 0.6) {
          const XX = lerp(x0, x1, 0.2 + Q() * 0.6)
          const l = 18 + Q() * 46
          ly.fillRect(XX, y0 - l, 2.2, l)
          ly.fillStyle = 'rgba(255,70,40,.9)'
          ly.fillRect(XX - 0.6, y0 - l - 2, 3.4, 3.4)
          ly.fillStyle = tone
        }
      }
      if (Q() < 0.16) {
        const l = 50 + Q() * 40
        ly.fillRect(x0 + 6, y0 - 46, 4, 46)
        ly.fillRect(x0 - l * 0.35, y0 - 46, l * 1.5, 3.4)
      }
    }
    const mg = ly.createLinearGradient(0, 512 - top, 0, 512)
    mg.addColorStop(0, mist.replace('A', 0))
    mg.addColorStop(0.45, mist.replace('A', 0.16))
    mg.addColorStop(1, mist.replace('A', 0.92))
    ly.globalCompositeOperation = 'source-atop'
    ly.fillStyle = mg
    ly.fillRect(0, 0, 2048, 512)
    return c
  }

  return {
    grad: a,
    clouds: cl,
    far1: layer(5, '#6b3a4a', 'rgba(255,170,100,.55)', 'rgba(226,122,64,A)', 470, 34, 0.1, [[1000, 260, 1], [300, 130, 0.72], [1700, 170, 0.8]]),
    far2: layer(8, '#3d2332', 'rgba(255,140,70,.5)', 'rgba(150,72,52,A)', 440, 30, 0.2, [[620, 150, 0.95], [1420, 210, 0.9]]),
    far3: layer(12, '#1f141d', 'rgba(240,110,50,.4)', 'rgba(70,34,32,A)', 400, 26, 0.26, [[200, 160, 1], [1150, 120, 0.8], [1850, 200, 1]]),
  }
}

/* ---------- Exact ship silhouette painters from src/arcade-rig/city-dock.js ---------- */
function hull(P, L, G, seed, deep) {
  const [c, x] = cv(1024, 400)
  const R = seeded(seed)
  const path = (p) => { x.beginPath(); p.forEach(([aa, b], i) => (i ? x.lineTo(aa, b) : x.moveTo(aa, b))); x.closePath() }
  const g = x.createLinearGradient(0, 40, 0, 380)
  g.addColorStop(0, deep[0]); g.addColorStop(1, deep[1])
  for (const p of P) { path(p); x.fillStyle = g; x.fill() }
  x.globalCompositeOperation = 'source-atop'
  x.lineJoin = 'round'
  for (const p of P) { path(p); x.strokeStyle = 'rgba(28,12,30,.30)'; x.lineWidth = 3; x.stroke() }
  x.strokeStyle = 'rgba(28,12,30,.22)'; x.lineWidth = 1.6
  for (const [aa, b, d, e] of G) { x.beginPath(); x.moveTo(aa, b); x.lineTo(d, e); x.stroke() }
  for (let i = 0; i < 70; i++) {
    x.fillStyle = R() < 0.5 ? 'rgba(255,170,120,.05)' : 'rgba(20,8,26,.10)'
    x.fillRect(R() * 1024, 60 + R() * 280, 14 + R() * 70, 5 + R() * 18)
  }
  for (const p of P) {
    x.save(); path(p); x.clip(); x.translate(0, 3); path(p)
    x.strokeStyle = 'rgba(255,176,112,.55)'; x.lineWidth = 2.6
    x.globalCompositeOperation = 'source-atop'
    x.beginPath()
    p.forEach(([aa, b], i) => {
      const [d, e] = p[(i + 1) % p.length]
      if (d > aa && Math.abs(e - b) < (d - aa) * 1.2) { x.moveTo(aa, b); x.lineTo(d, e) }
    })
    x.stroke(); x.restore()
  }
  for (const [aa, b, y] of L) {
    for (let i = aa; i < b; i += 7) {
      if (R() < 0.62) {
        x.fillStyle = `rgba(255,${(190 + R() * 45) | 0},${(120 + R() * 60) | 0},${0.35 + R() * 0.5})`
        x.fillRect(i, y, 3, 2.4)
      }
    }
  }
  return c
}
const box = (a, b, c, d, k = 0) => [[a + k, b], [c - k, b], [c, b + k], [c, d], [a, d], [a, b + k]]
export const carrier = () => hull([
  box(640, 96, 652, 170), box(690, 60, 698, 150), box(720, 84, 726, 150),
  [[600, 176], [622, 132], [742, 126], [770, 150], [786, 178]],
  [[560, 206], [590, 168], [800, 168], [842, 206]],
  box(420, 182, 520, 210, 10), box(300, 196, 372, 214, 6),
  [[14, 244], [120, 216], [330, 204], [880, 198], [952, 218], [964, 262], [930, 296], [700, 312], [430, 306], [210, 282], [60, 262]],
  [[470, 300], [500, 344], [640, 350], [690, 306]],
  [[250, 284], [290, 316], [420, 318], [440, 300]],
  box(906, 186, 1004, 238, 12), box(906, 250, 1010, 304, 12),
  box(1000, 196, 1016, 230), box(1004, 260, 1020, 296),
  box(548, 344, 554, 384), box(596, 346, 600, 372),
], [[620, 760, 146], [604, 780, 184], [130, 860, 232], [220, 880, 250], [300, 640, 268], [510, 640, 328]],
[[210, 210, 190, 278], [380, 204, 372, 304], [540, 202, 540, 306], [700, 200, 706, 310], [840, 198, 850, 300], [60, 240, 940, 226], [100, 262, 930, 276]],
21, ['#2c1b38', '#5a2f45'])

export const freighter = () => {
  const P = [box(60, 214, 860, 238), box(20, 168, 150, 296, 22), box(0, 184, 24, 222), box(0, 244, 24, 282),
    [[830, 176], [900, 150], [968, 172], [1006, 220], [990, 262], [900, 292], [830, 276]],
    [[866, 156], [884, 116], [940, 116], [958, 170]],
    box(904, 70, 910, 120), box(930, 88, 935, 120), box(80, 130, 88, 172), box(110, 112, 116, 172)]
  for (let i = 0; i < 8; i++) {
    const aa = 172 + i * 82
    P.push(box(aa, 166 - (i % 3 === 1 ? 22 : 0), aa + 72, 212, 4), box(aa, 240, aa + 72, 288 + (i % 4 === 2 ? 26 : 0), 4))
  }
  return hull(P, [[872, 950, 136], [850, 990, 206], [846, 985, 226], [40, 140, 200], [40, 140, 260], [180, 820, 225]],
    Array.from({ length: 24 }, (_, i) => { const aa = 184 + ((i / 3) | 0) * 82 + (i % 3) * 22; return [aa, 150, aa, 316] }),
    33, ['#33203e', '#653547'])
}

const pylon = () => {
  const [c, x] = cv(256, 512)
  const g = x.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#3a2340'); g.addColorStop(1, '#8a4848')
  x.fillStyle = x.strokeStyle = g; x.lineWidth = 5
  for (const aa of [104, 152]) { x.beginPath(); x.moveTo(aa, 40); x.lineTo(aa + (aa - 128) * 0.7, 512); x.stroke() }
  x.lineWidth = 2.5
  for (let y = 50; y < 500; y += 30) { x.beginPath(); x.moveTo(103, y); x.lineTo(154, y + 30); x.moveTo(153, y); x.lineTo(102, y + 30); x.stroke() }
  x.fillRect(124, 0, 5, 46); x.fillRect(84, 34, 88, 26); x.fillRect(16, 92, 224, 14)
  x.fillRect(30, 106, 44, 20); x.fillRect(182, 106, 44, 20); x.fillRect(60, 190, 136, 10)
  x.fillStyle = 'rgba(255,205,140,.8)'
  for (let i = 0; i < 26; i++) x.fillRect(22 + i * 8.4, 98, 3, 2.4)
  for (let i = 0; i < 8; i++) x.fillRect(90 + i * 10, 45, 4, 4)
  return c
}

function makeGlowSpriteTex() {
  const [c, x] = cv(128, 128)
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.65)')
  g.addColorStop(0.6, 'rgba(255,255,255,0.18)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  return toTex(c)
}

/* ---------- Exact flight() schedule from city-dock.js ---------- */
const PLAN = [['ARRIVING', 540], ['LANDING', 480], ['DOCKED', 1560], ['TAKE-OFF', 420], ['DEPARTED', 360], ['AWAY', 1080]]
const LOOP = PLAN.reduce((a, p) => a + p[1], 0)
const TRIP = [3300, 1500, 1500, 2100]
const away = (t) => {
  t %= TRIP[0] + TRIP[1] + TRIP[2] + TRIP[3]
  if (t < TRIP[0]) return [0, 0]
  t -= TRIP[0]
  if (t < TRIP[1]) { const u = t / TRIP[1]; return [u ** 2.2, Math.min(1, u * 6)] }
  t -= TRIP[1]
  if (t < TRIP[2]) return [1, 0]
  const u = (t - TRIP[2]) / TRIP[3]
  return [(1 - u) ** 2.4, 0.55 * Math.min(1, (1 - u) * 5)]
}

export function flightAt(t, padX, padZ, padY) {
  t = ((t % LOOP) + LOOP) % LOOP
  let i = 0
  while (t >= PLAN[i][1]) t -= PLAN[i++][1]
  const [state, n] = PLAN[i], u = t / n
  const o = { x: padX, y: padY, z: padZ, power: 0, nose: 0, bank: 0, state, left: Math.ceil((n - t) / 60), i, gone: 0 }
  if (i === 0) {
    const e = 1 - (1 - u) ** 2.4, a = (1 - e) ** 2, b = 2 * e * (1 - e), c = e * e
    o.x = a * 3300 + b * padX + c * padX
    o.y = a * 3000 + b * 1900 + c * 1250
    o.z = a * 12600 + b * 8200 + c * padZ
    o.power = 0.75
    o.nose = -0.16 * S(Math.min(1, u * 1.25) * Math.PI) * u
    o.bank = 0.16 * (1 - e)
  } else if (i === 1) {
    const e = 1 - (1 - u) ** 1.7
    o.y = lerp(1250, padY, e) + S(u * 19) * 7 * (1 - u)
    o.power = u > 0.96 ? (1 - u) / 0.04 : 0.95
    o.bank = S(u * 11) * 0.014 * (1 - u)
  } else if (i === 3) {
    const e = Math.max(0, (u - 0.13) / 0.87)
    o.y = lerp(padY, 3300, e ** 2.3)
    o.power = Math.min(1, u / 0.13)
    o.bank = S(u * 13) * 0.012
  } else if (i === 4) {
    const e = u ** 1.8
    o.y = 3300 + 500 * e
    o.z = lerp(padZ, -3200, e)
    o.power = 1
    o.nose = 0.12 * soft(Math.min(1, u * 3))
  } else if (i === 5) o.gone = 1
  return o
}

/** Creates the complete Three.js sunset backdrop, clouds, 3 skyline layers, giant ships, docking pylons, and distant flying dropships. */
export function createSkyAndPort(scene, kit) {
  const sky = buildSkyCanvases()
  const glowTex = makeGlowSpriteTex()
  const carrierTex = toTex(carrier())
  const freighterTex = toTex(freighter())
  const pylonTex = toTex(pylon())

  const backdrop = new THREE.Group()
  backdrop.renderOrder = -10
  scene.add(backdrop)

  // Backdrop plane anchored far behind the northern dock wall (z = -68 m)
  const Z_BACK = -68
  const mkPlane = (tex, w, h, x, y, z, o = {}) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false, ...o })
    )
    m.position.set(x, y, z)
    backdrop.add(m)
    return m
  }

  // 1) Sunset gradient sky wall (wide enough for camera yaw/zoom-out)
  mkPlane(toTex(sky.grad), 220, 92, 0, 26, Z_BACK - 10, { transparent: false })
  // Warm sunset sun glow
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9e4d, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
  sunGlow.position.set(18, 12, Z_BACK - 8)
  sunGlow.scale.set(56, 32, 1)
  backdrop.add(sunGlow)

  // 2) Drifting sunset clouds
  const cloudTex = toTex(sky.clouds, true)
  const clouds = mkPlane(cloudTex, 180, 34, 0, 21, Z_BACK - 6, { opacity: 0.92 })

  // 3) Giant outer-port ships (exact GIANTS data from city-dock.js!)
  const COL = { r: 0xff291a, g: 0x66ff8c, w: 0xffebcc }
  const portGroup = new THREE.Group()
  backdrop.add(portGroup)

  const giantDefs = [
    { tex: carrierTex, x: -24, y: 7.4, z: Z_BACK - 3.2, w: 46, h: 46 * (400 / 1024), flip: 1, bob: 0.30, sp: 0.0065, ph: 0, dir: -1, fade: 1, dock: [-10, 6], blink: [[0.676, 0.15, 'r', 0, 1], [0.02, 0.61, 'w', 40, 1], [0.54, 0.95, 'r', 70, 0.8], [0.93, 0.48, 'g', 20, 0.7]], jets: [[0.995, 0.53], [1, 0.69]] },
    { tex: freighterTex, x: 22, y: 6.0, z: Z_BACK - 2.6, w: 40, h: 40 * (400 / 1024), flip: 1, bob: 0.25, sp: 0.0052, ph: 2, dir: 1, trip: 1, fade: 1, dock: [-6, 8], blink: [[0.885, 0.18, 'r', 30, 1], [0.98, 0.55, 'w', 75, 1], [0.08, 0.3, 'g', 10, 0.7]], jets: [[0, 0.5], [0, 0.66]] },
    { tex: carrierTex, x: 2, y: 14.3, z: Z_BACK - 5.2, w: 21, h: 21 * (400 / 1024), flip: -1, bob: 0.20, sp: 0.0044, ph: 4, dir: 1, fade: 0.72, drift: 2.2, blink: [[0.676, 0.15, 'r', 50, 0.6], [0.02, 0.61, 'w', 5, 0.6]], jets: [] },
  ]

  const giants = giantDefs.map((d) => {
    const g = new THREE.Group()
    // Docking pylons anchored to the ground below the carrier/freighter
    if (d.dock) {
      for (const dx of d.dock) {
        const pm = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 14.4),
          new THREE.MeshBasicMaterial({ map: pylonTex, transparent: true, opacity: 0.88, fog: false, depthWrite: false })
        )
        pm.position.set(d.x + dx, d.y - 8.2, d.z + 0.15)
        portGroup.add(pm)
        const pr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: COL.r, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
        pr.position.set(d.x + dx, d.y - 0.9, d.z + 0.25)
        pr.scale.set(1.2, 1.2, 1)
        portGroup.add(pr)
      }
    }

    const shipMat = new THREE.MeshBasicMaterial({ map: d.tex, transparent: true, opacity: d.fade, fog: false, depthWrite: false })
    const geo = new THREE.PlaneGeometry(d.w, d.h)
    if (d.flip < 0) geo.scale(-1, 1, 1)
    const hullMesh = new THREE.Mesh(geo, shipMat)
    g.add(hullMesh)

    const pt = (u, v) => [(d.flip < 0 ? 0.5 - u : u - 0.5) * d.w, (0.5 - v) * d.h]
    const blinks = d.blink.map(([u, v, col, at, s]) => {
      const [px, py] = pt(u, v)
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: COL[col], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
      sp.position.set(px, py, 0.2)
      sp.scale.set(1.6 * s, 1.6 * s, 1)
      g.add(sp)
      return { sp, col, at }
    })
    const jets = d.jets.map(([u, v]) => {
      const [px, py] = pt(u, v)
      const outer = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff994d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
      outer.position.set(px - d.dir * 1.4, py, 0.15)
      outer.scale.set(5.5, 1.9, 1)
      const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe6bf, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
      core.position.set(px, py, 0.18)
      core.scale.set(1.9, 1.3, 1)
      g.add(outer, core)
      return { outer, core }
    })
    g.position.set(d.x, d.y, d.z)
    portGroup.add(g)
    return { d, g, blinks, jets }
  })

  // 4) Three parallax distant skyline bands rising seamlessly behind the 3D city halls
  const skyTex = (c) => toTex(c, true)
  const far1 = mkPlane(skyTex(sky.far1), 160, 22, 0, 1.4, Z_BACK - 1.5)
  const far2 = mkPlane(skyTex(sky.far2), 148, 19, 0, 0.4, Z_BACK - 0.8)
  const far3 = mkPlane(skyTex(sky.far3), 138, 17, 0, -0.4, Z_BACK - 0.1)
  far1.material.map.repeat.set(2, 1)
  far2.material.map.repeat.set(2, 1)
  far3.material.map.repeat.set(2, 1)

  // Warm atmospheric mist along the foot of the skyline
  const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xe66633, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
  mist.position.set(0, -1.0, Z_BACK + 1.0)
  mist.scale.set(140, 12, 1)
  backdrop.add(mist)

  // 5) Distant flying 3D dropships using REAL kit.bin 'ship' mesh (exact far[] list from city-dock.js!)
  const farShips = [
    { p: 0.18, v: 0.00042, y: 15.5, z: -48, s: 0.62, ry: -1.1 },
    { p: 0.62, v: -0.00030, y: 13.0, z: -53, s: 0.52, ry: 1.1 },
    { p: 0.90, v: 0.00023, y: 10.5, z: -58, s: 0.42, ry: -1.1 },
  ].map((fs) => {
    const m = kit.build('ship', { castShadow: false, receiveShadow: false, tint: [1.35, 1.05, 1.12] })
    m.scale.setScalar(fs.s)
    m.rotation.y = fs.ry
    m.rotation.x = 0.03
    const eng = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff8c40, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
    eng.scale.set(1.8, 1.2, 1)
    eng.position.set(0, 0.5, -1.6)
    m.add(eng)
    scene.add(m)
    return { ...fs, m }
  })

  // 6) Two HQ sky-searchlights sweeping softly behind BASE (soft horizontal cone fade!)
  const beamTex = (() => {
    const [c, x] = cv(128, 256)
    const im = x.createImageData(128, 256)
    for (let j = 0; j < 256; j++) {
      const v = 1 - j / 255 // 0 at base, 1 at top
      const halfW = lerp(0.10, 0.48, v)
      const va = (1 - v) ** 1.45 * Math.min(1, v * 12)
      for (let i = 0; i < 128; i++) {
        const u = Math.abs(i / 127 - 0.5)
        const ha = Math.max(0, 1 - u / halfW) ** 1.6
        const a = Math.min(1, ha * va * 1.15)
        const o = (j * 128 + i) * 4
        im.data[o] = 255; im.data[o + 1] = 204; im.data[o + 2] = 132; im.data[o + 3] = Math.round(a * 255)
      }
    }
    x.putImageData(im, 0, 0)
    return toTex(c)
  })()
  const skyBeams = [[-2.0, 0, 0.0043], [2.0, 2.0, 0.0036]].map(([dx, ph, sp]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 32).translate(0, 16, 0),
      new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, side: THREE.DoubleSide })
    )
    m.position.set(dx, 3.6, -15.5)
    scene.add(m)
    return { m, dx, ph, sp }
  })

  let tick = 1500
  function update(dt, visible, camX = 0) {
    tick += dt * 60
    backdrop.visible = visible
    for (const s of farShips) s.m.visible = visible
    for (const b of skyBeams) b.m.visible = visible
    if (!visible) return

    // Soft parallax drift follows camera horizontally
    clouds.material.map.offset.x = (tick * 0.00004 + camX * 0.001) % 1
    far1.position.x = -camX * 0.06
    far2.position.x = -camX * 0.12
    far3.position.x = -camX * 0.20

    // Giant ships bob, blink & cargo freighter cycle
    for (const item of giants) {
      const { d, g, blinks, jets } = item
      const [go, fire] = d.trip ? away(tick) : [0, 0]
      g.position.x = d.x + (d.drift || 0) * S(tick * 0.0011) + d.dir * go * 65 - camX * 0.04
      g.position.y = d.y + d.bob * S(tick * d.sp + d.ph) + go * 6
      for (const b of blinks) {
        const n = (tick + b.at) % 110
        const on = b.col === 'w' ? (n < 6 || (n > 12 && n < 18) ? 1 : 0) : 0.2 + 0.8 * Math.max(0, S((tick + b.at) * 0.045)) ** 3
        b.sp.material.opacity = on
      }
      for (const j of jets) {
        const f = d.trip ? fire : 0.18 + 0.06 * S(tick * 0.09)
        j.outer.material.opacity = 0.85 * f
        j.core.material.opacity = f
      }
    }

    // Distant flying 3D dropships
    for (const s of farShips) {
      s.p = (s.p + s.v * dt * 60 + 1) % 1
      s.m.position.set(s.p * 86 - 43, s.y + Math.sin(tick * 0.012 + s.s * 9) * 0.35, s.z)
    }

    // Sweeping HQ searchlights
    for (const b of skyBeams) {
      b.m.rotation.z = Math.sin(tick * b.sp + b.ph) * 0.42 + (b.dx < 0 ? 0.22 : -0.22)
    }
  }

  return { backdrop, glowTex, farShips, update }
}
