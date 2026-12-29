/* Arctron City 3D — Sanctuary-matched camera + clean round plaza layout.
 * Camera constants copied directly from hud-preview/sanctuary/sanctuary.js (read-only):
 *   - FOV: 30°                        (sanctuary.js:23)
 *   - pitch: 43°                      (sanctuary.js:197)
 *   - yaw: 0° (+Z eye offset)         (sanctuary.js:198)
 *   - far: 13.6 * shown * max(1, 0.95 / cam.aspect)  (sanctuary.js:197)
 *   - initial look: (0, 0.9, 1)       (sanctuary.js:158)
 *   - follow target: (pos.x, 0.9, pos.z - 0.6)       (sanctuary.js:195)
 *   - overview target: (0, 0.5, -3), shown: 6.6      (sanctuary.js:194-195)
 *   - look damping: min(1, dt * 5)    (sanctuary.js:196)
 *   - zoom damping: min(1, dt * 4)    (sanctuary.js:194)
 *   - zoom limits: [0.55, 1.8]        (sanctuary.js:125, 129)
 *
 * Layout:
 *   - Clear round plaza centered at (0, 0, 0), radius 8 m (only floor decal inside).
 *   - 4 interactables on a 12 m ring, 90° apart, facing plaza center:
 *       North (0, 0, -12): Skydock + FLIGHTS billboard
 *       West  (-12, 0, 0): MAILBOX
 *       East  (+12, 0, 0): RANKS
 *       South (0, 0, +12): Exit Gate
 *   - Symmetric lamp post pairs outside the 8 m ring along the 4 paths.
 *   - Background buildings/stalls/stacks strictly outside the 12 m ring, min 1.5 m Box3 gap.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, WORN } from '../../src/chars/mecha/mecha.js'
import { armFor } from '../../src/chars/loadout.js'
import { loadCityKit, UNIT } from './kit-loader.js'
import { createSkyAndPort, flightAt } from './sky-port.js'
import { createSkyIsle, solidArmour, EDGE, WALK, STALLS } from './sky-isle.js'

const $ = (id) => document.getElementById(id)
const { clamp, smoothstep } = THREE.MathUtils
const D2R = Math.PI / 180

// ---- Exact Sanctuary camera constants (hud-preview/sanctuary/sanctuary.js)
const SANC = {
  fov: 30,                   // sanctuary.js:23
  pitchDeg: 43,              // sanctuary.js:197
  yawDeg: 0,                 // sanctuary.js:198 (eye.x = look.x, eye.z = look.z + cos(pitch)*far)
  farBase: 13.6,             // sanctuary.js:197
  aspectRef: 0.95,           // sanctuary.js:197
  lookInit: [0, 0.9, 1],     // sanctuary.js:158
  followOff: [0, 0.9, -0.6], // sanctuary.js:195
  overviewLook: [0, 0.5, -3],// sanctuary.js:195
  overviewShown: 6.6,        // sanctuary.js:194
  lookDamp: 5,               // sanctuary.js:196
  zoomDamp: 4,               // sanctuary.js:194
  zoomMin: 0.55,             // sanctuary.js:125, 129
  zoomMax: 2.6,              // further than Sanctuary (1.8), so more sky shows round the dock
}

const PLAZA_R = 8
let deployed = false
const RING_R = 12
const INTERACTABLES = [
  { id: 'skydock', name: 'Skydock',  x: 0,   z: -RING_R, yaw: 0,            color: '#ff8a3d', hex: 0xff8a3d, kind: 'tower' },
  { id: 'mailbox', name: 'MAILBOX',  x: -RING_R, z: 0,   yaw: Math.PI / 2,  color: '#4de1ff', hex: 0x1acbf2, kind: 'term' },
  { id: 'ranks',   name: 'RANKS',    x: RING_R,  z: 0,   yaw: -Math.PI / 2, color: '#ffd36a', hex: 0xffc780, kind: 'term' },
  { id: 'gate',    name: 'War Gate',x: 0,   z: RING_R,  yaw: Math.PI,      color: '#c978ff', hex: 0xc978ff, kind: 'gate' },
]

// Background ring — strictly outside the 12 m ring, symmetric & spaced with >= 1.5 m Box3 gap
const BG_LAYOUT = [
  // North-West & North-East halls flanking Skydock
  { set: 'hq',     x: -17.5, z: -17.0, yaw: 0.35,  tint: [0.95, 0.90, 0.88], hue: 0, cast: true },
  { set: 'hq',     x:  17.5, z: -17.0, yaw: -0.35, tint: [0.90, 0.94, 1.00], hue: 1, cast: true },
  // Stairs framing the north avenues (outside the ring)
  { set: 'stair',  x: -9.5,  z: -16.5, yaw: 0, cast: false },
  { set: 'stair',  x:  9.5,  z: -16.5, yaw: 0, cast: false },
  // Container stacks in the far corners, the rest of the border open to the sky
  { set: 'stackS', x: -34.0, z: -27.0, yaw: Math.PI / 2,  cast: false },
  { set: 'stackS', x:  34.0, z: -27.0, yaw: -Math.PI / 2, cast: false },
  // Far north landing pad + parked ship for overview / sky view
  { set: 'pad',    x: -16.0, z: -28.0, yaw: 0, cast: false },
  { set: 'ship',   x: -16.0, z: -28.0, yaw: 0.15, y: 0.6, tint: [1.35, 1.28, 1.26], cast: false },
]

// Symmetric lamp pairs along all 4 paths, strictly outside the 8 m plaza ring
const LAMP_POS = [
  [-2.6, -9.2], [ 2.6, -9.2], // North path
  [-2.6,  9.2], [ 2.6,  9.2], // South path
  [-9.2, -2.6], [-9.2,  2.6], // West path
  [ 9.2, -2.6], [ 9.2,  2.6], // East path
]

const canvas = $('c')
const R = new THREE.WebGLRenderer({ canvas, antialias: true })
R.setPixelRatio(Math.min(1.25, devicePixelRatio))
R.outputColorSpace = THREE.SRGBColorSpace
R.toneMapping = THREE.ACESFilmicToneMapping
R.toneMappingExposure = 0.98
R.shadowMap.enabled = true
R.shadowMap.type = THREE.PCFShadowMap

const S = new THREE.Scene()
S.background = new THREE.Color(0x1a1220)
S.fog = new THREE.Fog(0x221520, 32, 92)
S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
S.environmentIntensity = 0.45

// Exact Sanctuary lens
const cam = new THREE.PerspectiveCamera(SANC.fov, 1, 0.5, 300)

// Lighting: warm sunset key + cool sky fill + subtle rim
const sun = new THREE.DirectionalLight(0xffe2c6, 2.0)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 })
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.03
const rim = new THREE.DirectionalLight(0x7acbff, 1.05)
rim.position.set(-8, 7, -12)
const hemi = new THREE.HemisphereLight(0xffb48c, 0x26293d, 0.58)
S.add(sun, sun.target, rim, hemi)

// ---------------- Round Plaza & Calm Floor
function makePlazaFloor() {
  const loader = new THREE.TextureLoader()
  const panelTex = loader.load('/assets/arctron/arctron_panel_bg.webp')
  panelTex.colorSpace = THREE.SRGBColorSpace
  panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping
  // Larger tiles (fewer repeats) so repetition grid is calm & less visible
  panelTex.repeat.set(8, 6)
  panelTex.anisotropy = 8

  // Contrast/emissive reduced ~40% vs previous (0x626675 -> 0x3a3d46, roughness 0.92, metalness 0.12)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(EDGE.x1 - EDGE.x0, EDGE.z1 - EDGE.z0),
    new THREE.MeshStandardMaterial({
      map: panelTex,
      color: 0x555a68,
      roughness: 0.92,
      metalness: 0.12,
    })
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  floor.position.z = (EDGE.z0 + EDGE.z1) / 2
  S.add(floor)

  // Clean dark inner plaza pad with subtle calm metallic grain (no flat grey void)
  const innerTex = panelTex.clone()
  innerTex.needsUpdate = true
  innerTex.repeat.set(3, 3)
  const plazaDisc = new THREE.Mesh(
    new THREE.CircleGeometry(PLAZA_R, 64),
    new THREE.MeshStandardMaterial({
      map: innerTex,
      color: 0x454b5c,
      roughness: 0.90,
      metalness: 0.16,
    })
  )
  plazaDisc.rotation.x = -Math.PI / 2
  plazaDisc.position.y = 0.008
  plazaDisc.receiveShadow = true
  S.add(plazaDisc)

  // Round plaza decal (radius 8 m) + orange ring guide + subtle inner compass lines
  const rCv = document.createElement('canvas')
  rCv.width = rCv.height = 1024
  const rx = rCv.getContext('2d')
  // Subtle geometric panel ticks
  rx.strokeStyle = 'rgba(255, 138, 61, 0.22)'
  rx.lineWidth = 4
  rx.beginPath(); rx.arc(512, 512, 310, 0, Math.PI * 2); rx.stroke()
  rx.beginPath(); rx.arc(512, 512, 165, 0, Math.PI * 2); rx.stroke()
  // Crisp outer 8 m ring
  rx.strokeStyle = 'rgba(255, 122, 40, 0.88)'
  rx.lineWidth = 10
  rx.beginPath(); rx.arc(512, 512, 496, 0, Math.PI * 2); rx.stroke()
  // Dashed inner guide ring
  rx.strokeStyle = 'rgba(255, 182, 108, 0.50)'
  rx.lineWidth = 4
  rx.setLineDash([38, 24])
  rx.beginPath(); rx.arc(512, 512, 466, 0, Math.PI * 2); rx.stroke()
  rx.setLineDash([])
  // Four cardinal ticks at the ring
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    rx.strokeStyle = 'rgba(255, 164, 92, 0.72)'
    rx.lineWidth = 6
    rx.beginPath()
    rx.moveTo(512 + Math.cos(a) * 432, 512 + Math.sin(a) * 432)
    rx.lineTo(512 + Math.cos(a) * 498, 512 + Math.sin(a) * 498)
    rx.stroke()
  }
  const ringTex = new THREE.CanvasTexture(rCv)
  ringTex.colorSpace = THREE.SRGBColorSpace
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(PLAZA_R * 2, PLAZA_R * 2),
    new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.015
  S.add(ring)

  // Subtle spawn emblem at plaza center (0, 0, 0)
  const logoTex = loader.load('/assets/arctron/arctron_logo_512.webp')
  logoTex.colorSpace = THREE.SRGBColorSpace
  const emblem = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 2.2),
    new THREE.MeshBasicMaterial({ map: logoTex, color: 0xff7b34, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  emblem.rotation.x = -Math.PI / 2
  emblem.position.y = 0.018
  S.add(emblem)

  // Orange guide lines ONLY on the 4 cardinal paths (from plaza ring 8 m out to interactable 12 m + margin)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xff7a28, transparent: true, opacity: 0.62, depthWrite: false })
  const pathStart = PLAZA_R
  const pathLen = 5.4
  const pathMid = pathStart + pathLen / 2
  const laneHalf = 1.45
  for (const s of [-1, 1]) {
    // North & South vertical lines
    const nsGeo = new THREE.PlaneGeometry(0.055, pathLen)
    for (const dx of [-laneHalf, laneHalf]) {
      const m = new THREE.Mesh(nsGeo, lineMat)
      m.rotation.x = -Math.PI / 2
      m.position.set(dx, 0.014, s * pathMid)
      S.add(m)
    }
    // West & East horizontal lines
    const ewGeo = new THREE.PlaneGeometry(pathLen, 0.055)
    for (const dz of [-laneHalf, laneHalf]) {
      const m = new THREE.Mesh(ewGeo, lineMat)
      m.rotation.x = -Math.PI / 2
      m.position.set(s * pathMid, 0.014, dz)
      S.add(m)
    }
  }
}
makePlazaFloor()

// ---------------- Helpers: Flight board billboard, Terminal screen, Stall & Hall glow
function makeFlightBoard() {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 300
  const x = c.getContext('2d')
  x.fillStyle = '#0a0a0e'; x.fillRect(0, 0, 512, 300)
  x.fillStyle = '#c4531c'; x.fillRect(0, 0, 512, 56)
  x.fillStyle = '#fff3e6'; x.font = '800 32px system-ui,sans-serif'; x.fillText('FLIGHTS', 20, 39)
  x.textAlign = 'right'; x.font = '700 22px system-ui,sans-serif'; x.fillText('SKYDOCK', 492, 37); x.textAlign = 'left'
  const rows = [['SD-07', 'CARGO', '#7dff9a', 'DOCKED'], ['RX-21', 'ORE', '#9aa0b0', 'ON HOLD'], ['HQ-02', 'CREW', '#7dff9a', 'ON TIME']]
  rows.forEach(([a, b, col, st], i) => {
    const y = 104 + i * 74
    if (i & 1) { x.fillStyle = '#15151d'; x.fillRect(0, y - 34, 512, 68) }
    x.fillStyle = '#ffd9a8'; x.font = '700 28px system-ui,sans-serif'; x.fillText(a, 20, y)
    x.fillStyle = '#b9bac2'; x.font = '600 22px system-ui,sans-serif'; x.fillText(b, 145, y)
    x.fillStyle = col; x.textAlign = 'right'; x.fillText(st, 492, y); x.textAlign = 'left'
  })
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const frame = new THREE.Group()
  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(2.14, 1.30),
    new THREE.MeshBasicMaterial({ color: 0xff7a28 })
  )
  border.position.z = -0.01
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 1.20),
    new THREE.MeshBasicMaterial({ map: tex })
  )
  frame.add(border, face)
  return frame
}

function makeTerminalGlowTex(colorHex) {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 384
  const x = c.getContext('2d')
  const col = '#' + colorHex.toString(16).padStart(6, '0')
  x.fillStyle = '#070a0f'; x.fillRect(0, 0, 256, 384)
  x.strokeStyle = col; x.lineWidth = 10; x.strokeRect(12, 12, 232, 360)
  x.fillStyle = col
  for (let i = 0; i < 8; i++) x.fillRect(36, 46 + i * 38, 70 + ((i * 53) % 120), 16)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const stallBackGeo = new THREE.BoxGeometry(600 / UNIT, 660 / UNIT, 30 / UNIT)
const stallBackMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.85, metalness: 0.25 })
const stallShelfGeo = new THREE.BoxGeometry(580 / UNIT, 16 / UNIT, 95 / UNIT)
const stallShelfMat = new THREE.MeshStandardMaterial({ color: 0x242834, roughness: 0.72 })
const stallTrimGeo = new THREE.BoxGeometry(600 / UNIT, 16 / UNIT, 16 / UNIT)
const hallDoorGeo = new THREE.BoxGeometry(590 / UNIT, 590 / UNIT, 30 / UNIT)
const hallRimGeo = new THREE.BoxGeometry(606 / UNIT, 18 / UNIT, 38 / UNIT)

function addStallGlow(parent, hueIdx) {
  const col = [0xff6d1f, 0x1acbf2, 0xff291a, 0xffc780, 0xd959ff, 0x40ff80][hueIdx] ?? 0x22d0ec
  const back = new THREE.Mesh(stallBackGeo, stallBackMat)
  back.position.set(0, 390 / UNIT, -240 / UNIT)
  const trim = new THREE.Mesh(stallTrimGeo, new THREE.MeshBasicMaterial({ color: col }))
  trim.position.set(0, 740 / UNIT, 160 / UNIT)
  parent.add(back, trim)
  for (const sy of [230, 400, 570]) {
    const sh = new THREE.Mesh(stallShelfGeo, stallShelfMat)
    sh.position.set(0, sy / UNIT, -160 / UNIT)
    parent.add(sh)
  }
}

function addHallDoorGlow(parent, hueIdx) {
  const col = [0xff6d1f, 0x1acbf2, 0xff291a, 0xffc780, 0xd959ff, 0x40ff80][hueIdx] ?? 0xff6d1f
  const door = new THREE.Mesh(hallDoorGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24 }))
  door.position.set(0, 295 / UNIT, -210 / UNIT)
  const rim = new THREE.Mesh(hallRimGeo, new THREE.MeshBasicMaterial({ color: col }))
  rim.position.set(0, 600 / UNIT, -25 / UNIT)
  parent.add(door, rim)
}

// ---------------- Sanctuary-style waypoint signs (name + distance, hidden until loaded)
const signsEl = $('signs')
const signItems = INTERACTABLES.map((it) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'sign'
  b.style.setProperty('--c', it.color)
  b.innerHTML = `<i>▲</i><b>${it.name}</b><small></small>`
  b.onclick = () => { goal = new THREE.Vector3(it.x * 0.72, 0, it.z * 0.72) }
  signsEl.append(b)
  return { it, b, arrow: b.firstChild, distEl: b.lastChild }
})

// ---------------- Build scene
let M3 = null
let skyPort = null
let flightBoard = null
let flyingShip = null
let flyingJets = []
let shipTick = 900
let ready = false
let isle = null
let heroPos = new THREE.Vector3(0, 0, 0)
let heroYaw = 0 // faces +Z (toward camera)
let moving = 'Stand'
const colliders = []
const placedBoxes = [] // { id, box }

function registerBox(id, obj, collide = false) {
  obj.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(obj)
  placedBoxes.push({ id, box })
  if (collide) {
    const cx = (box.min.x + box.max.x) / 2
    const cz = (box.min.z + box.max.z) / 2
    const rx = (box.max.x - box.min.x) / 2
    const rz = (box.max.z - box.min.z) / 2
    colliders.push({ x: cx, z: cz, r: Math.hypot(rx, rz) * 0.78 + 0.35 })
  }
}

function checkOverlaps() {
  const overlaps = []
  let minGap = Infinity
  for (let i = 0; i < placedBoxes.length; i++) {
    for (let j = i + 1; j < placedBoxes.length; j++) {
      const a = placedBoxes[i], b = placedBoxes[j]
      if ((a.id.startsWith('pad') && b.id.startsWith('ship')) || (b.id.startsWith('pad') && a.id.startsWith('ship'))) continue
      const dx = Math.max(0, a.box.min.x - b.box.max.x, b.box.min.x - a.box.max.x)
      const dz = Math.max(0, a.box.min.z - b.box.max.z, b.box.min.z - a.box.max.z)
      const gap = Math.hypot(dx, dz)
      if (gap < minGap) minGap = gap
      if (gap < 1.5) overlaps.push({ a: a.id, b: b.id, gap: +gap.toFixed(2) })
    }
  }
  return { minGap: minGap === Infinity ? null : +minGap.toFixed(2), overlaps }
}

async function build() {
  const kit = await loadCityKit()
  skyPort = createSkyAndPort(S, kit)

  const protoCache = new Map()
  const getProto = (name, tint, castShadow) => {
    const key = `${name}|${tint ? tint.map((v) => v.toFixed(2)).join(',') : ''}|${castShadow ? 1 : 0}`
    let p = protoCache.get(key)
    if (!p) {
      p = kit.build(name, { tint, castShadow, receiveShadow: true })
      protoCache.set(key, p)
    }
    return p.clone()
  }

  // 1) Four interactables on the 12 m ring, facing plaza center
  for (const it of INTERACTABLES) {
    if (it.kind === 'tower') {
      const obj = getProto('tower', null, true)
      obj.position.set(it.x, 0, it.z)
      obj.rotation.y = it.yaw
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2b14 }))
      beacon.position.set(-46 / UNIT, 1935 / UNIT, 0)
      obj.add(beacon)
      S.add(obj)
      registerBox(it.id, obj, true)

      // FLIGHTS billboard mounted at the north plaza rim (r = 8.05 m, outside clear plaza),
      // fully inside the screen at default Sanctuary zoom (top ray at z=-8.05 is y≈0.92 m)
      flightBoard = makeFlightBoard()
      flightBoard.scale.setScalar(0.56)
      flightBoard.position.set(0, 0.46, -8.05)
      S.add(flightBoard)
    } else if (it.kind === 'term') {
      const group = new THREE.Group()
      group.position.set(it.x, 0, it.z)
      group.rotation.y = it.yaw

      // Kit term has an internal yaw of -0.42 before Z mirror (+0.42 in Three.js);
      // wrap it so the kiosk front + glowing screen face dead straight toward the plaza center.
      const termMesh = getProto('term', null, true)
      termMesh.rotation.y = -0.42
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.80),
        new THREE.MeshBasicMaterial({ map: makeTerminalGlowTex(it.hex), side: THREE.DoubleSide })
      )
      scr.position.set(0, 1.98, 0.50)
      scr.rotation.x = -0.14
      group.add(termMesh, scr)
      S.add(group)
      registerBox(it.id, group, true)
    } else if (it.kind === 'gate') {
      const obj = getProto('bay', [0.95, 0.90, 1.04], true)
      obj.position.set(it.x, 0, it.z)
      obj.rotation.y = it.yaw
      addHallDoorGlow(obj, 4)
      S.add(obj)
      registerBox(it.id, obj, true)
    }
  }

  // 2) Background ring strictly outside the 12 m interactable ring
  ;[...BG_LAYOUT, ...STALLS].forEach((b, idx) => {
    const obj = getProto(b.set, b.tint || null, !!b.cast)
    obj.position.set(b.x, b.y || 0, b.z)
    obj.rotation.y = b.yaw || 0
    if (b.set === 'stall') addStallGlow(obj, b.hue ?? 0)
    else if (b.set === 'hq' || b.set === 'bay') addHallDoorGlow(obj, b.hue ?? 0)
    S.add(obj)
    registerBox(`${b.set}_${idx}`, obj, true)
  })

  // 3) Symmetric lamp post pairs along the 4 paths (outside the 8 m plaza ring)
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.06, 2.35, 6)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262934, roughness: 0.7, metalness: 0.6 })
  const bulbGeo = new THREE.BoxGeometry(0.28, 0.08, 0.16)
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd296 })
  const poolGeo = new THREE.PlaneGeometry(3.8, 3.8).rotateX(-Math.PI / 2)
  const poolMat = new THREE.MeshBasicMaterial({ map: skyPort.glowTex, color: 0xffb36b, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })

  LAMP_POS.forEach(([lx, lz], idx) => {
    const g = new THREE.Group()
    g.position.set(lx, 0, lz)
    const pole = new THREE.Mesh(poleGeo, poleMat)
    pole.position.y = 1.18
    const bulb = new THREE.Mesh(bulbGeo, bulbMat)
    bulb.position.y = 2.36
    const pool = new THREE.Mesh(poolGeo, poolMat)
    pool.position.y = 0.02
    g.add(pole, bulb, pool)
    S.add(g)
    // Register pole footprint only (not light pool)
    const b = new THREE.Box3(new THREE.Vector3(lx - 0.16, 0, lz - 0.16), new THREE.Vector3(lx + 0.16, 2.4, lz + 0.16))
    placedBoxes.push({ id: `lamp_${idx}`, box: b })
  })

  isle = createSkyIsle({ scene: S, kit, camera: cam, signsEl, hero: () => heroPos, glowTex: skyPort.glowTex, walkTo: (x, z) => { goal = new THREE.Vector3(x, 0, z) } })

  // 4) Distant flying dropship for Sky / Overview vista
  flyingShip = getProto('ship', [1.45, 1.38, 1.34], false)
  S.add(flyingShip)
  const JET_OFF = [[-355, 48, 40], [355, 48, 40], [-355, 42, 478], [355, 42, 478]]
  flyingJets = JET_OFF.map(([jx, jy, jz]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: skyPort.glowTex, color: 0xff9a44, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
    sp.position.set(jx / UNIT, jy / UNIT, -jz / UNIT)
    sp.scale.set(1.8, 1.8, 1)
    flyingShip.add(sp)
    return sp
  })

  // 5) The player's Arctron class (?class=) from the Mecha Lab, Set 1 with its weapon, at plaza center (0, 0, 0) facing camera (+Z)
  const asked = new URLSearchParams(location.search).get('class'), cls = ['ranger', 'technician'].includes(asked) ? asked : 'warrior', arm = armFor(cls, '1')
  M3 = await mecha({ only: ['Stand', 'Walking', 'Running'], bodies: [cls], first: false })
  await M3.need('1', cls)
  if (M3.cls !== cls) M3.setBody(cls)
  for (const w of WORN) M3.on[w] = '1'
  M3.on.weapon = false
  for (const id of [arm.weapon, arm.shield]) if (id) await M3.wield(id)
  M3.dress()
  M3.hero.traverse((o) => {
    if (o.isMesh && o.material?.side !== THREE.BackSide) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  M3.hero.position.copy(heroPos)
  M3.hero.rotation.y = heroYaw
  M3.play('Stand')
  S.add(M3.hero)
  solidArmour(M3.hero)

  const layoutCheck = checkOverlaps()
  ready = true
  signsEl.hidden = false
  $('load').hidden = true

  window.__city3d = {
    R, S, cam, M: M3, heroPos,
    cameraConstants: SANC,
    interactables: INTERACTABLES,
    lamps: LAMP_POS,
    bg: BG_LAYOUT.map(({ set, x, z, yaw }) => ({ set, x, z, yaw: +(yaw || 0).toFixed(2) })),
    layoutCheck,
    get isle() { return isle },
    setZoom: (z) => { zoom = clamp(z, SANC.zoomMin, SANC.zoomMax); overview = false; shown = zoom; $('view').textContent = 'Overview'; $('view').classList.remove('on') },
    setOverview: (v) => { overview = !!v; shown = overview ? SANC.overviewShown : zoom; $('view').textContent = overview ? 'Back to hero' : 'Overview'; $('view').classList.toggle('on', overview) },
    get zoom() { return zoom },
    get shown() { return shown },
    get ready() { return ready },
    get pitchDeg() { return SANC.pitchDeg },
    get boardScreenRect() {
      if (!flightBoard) return null
      const b = new THREE.Box3().setFromObject(flightBoard)
      const pts = [
        new THREE.Vector3(b.min.x, b.min.y, b.min.z),
        new THREE.Vector3(b.max.x, b.max.y, b.max.z),
        new THREE.Vector3(b.min.x, b.max.y, b.min.z),
        new THREE.Vector3(b.max.x, b.min.y, b.max.z),
      ].map((p) => p.project(cam))
      return {
        minX: +Math.min(...pts.map((p) => p.x)).toFixed(3),
        maxX: +Math.max(...pts.map((p) => p.x)).toFixed(3),
        minY: +Math.min(...pts.map((p) => p.y)).toFixed(3),
        maxY: +Math.max(...pts.map((p) => p.y)).toFixed(3),
      }
    },
    get heroScreenHeightPct() {
      if (!M3?.hero) return null
      const b = new THREE.Box3().setFromObject(M3.hero)
      const top = new THREE.Vector3(heroPos.x, b.max.y, heroPos.z).project(cam)
      const bot = new THREE.Vector3(heroPos.x, b.min.y, heroPos.z).project(cam)
      return +((top.y - bot.y) * 50).toFixed(1)
    },
  }
  window.READY = true
}

// ---------------- Controls: WASD / Arrows / Tap ground / Joystick / Wheel / Overview toggle
const keys = new Set()
const stick = { x: 0, z: 0, id: null }
let goal = null
let zoom = 1.0
let shown = 1.0
let overview = false

addEventListener('keydown', (e) => keys.add(e.code))
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())

canvas.addEventListener('wheel', (e) => {
  e.preventDefault()
  overview = false
  zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * 0.08), SANC.zoomMin, SANC.zoomMax)
  $('view').textContent = 'Overview'
  $('view').classList.remove('on')
}, { passive: false })

$('view').onclick = () => {
  overview = !overview
  $('view').textContent = overview ? 'Back to hero' : 'Overview'
  $('view').classList.toggle('on', overview)
}

const ray = new THREE.Raycaster()
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
let pointerDownAt = null
canvas.addEventListener('pointerdown', (e) => { pointerDownAt = [e.clientX, e.clientY] })
canvas.addEventListener('pointerup', (e) => {
  if (!pointerDownAt || Math.hypot(e.clientX - pointerDownAt[0], e.clientY - pointerDownAt[1]) > 10) return
  const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, cam)
  const hit = new THREE.Vector3()
  if (ray.ray.intersectPlane(groundPlane, hit)) {
    goal = new THREE.Vector3(clamp(hit.x, WALK.x0, WALK.x1), 0, clamp(hit.z, WALK.z0, WALK.z1))
  }
})

const pad = $('stick'), knob = $('knob')
const dragStick = (e) => {
  const r = pad.getBoundingClientRect()
  const x = (e.clientX - r.left - r.width / 2) / (r.width / 2)
  const y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
  const d = Math.max(1, Math.hypot(x, y))
  stick.x = x / d; stick.z = y / d
  knob.style.transform = `translate(${stick.x * 34}px,${stick.z * 34}px)`
}
pad.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); goal = null; dragStick(e) })
pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) dragStick(e) })
for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, () => { stick.id = null; stick.x = stick.z = 0; knob.style.transform = '' })

function stepMove(dt) {
  let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x
  let z = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.z
  let push = Math.min(1, Math.hypot(x, z))
  if (push > 0.12) goal = null
  else if (goal) {
    const dx = goal.x - heroPos.x, dz = goal.z - heroPos.z, d = Math.hypot(dx, dz)
    if (d < 0.2) { goal = null; push = 0 }
    else { x = dx / d; z = dz / d; push = d < 1.2 ? 0.45 : 1 }
  }
  const gait = push === 0 ? 'Stand' : push < 0.6 || keys.has('ShiftLeft') ? 'Walking' : 'Running'
  const speed = gait === 'Stand' ? 0 : gait === 'Walking' ? 1.8 : 4.4
  if (speed > 0) {
    const d = Math.hypot(x, z) || 1
    let nx = clamp(heroPos.x + (x / d) * speed * dt, WALK.x0, WALK.x1)
    let nz = clamp(heroPos.z + (z / d) * speed * dt, WALK.z0, WALK.z1)
    for (const c of colliders) {
      const dx = nx - c.x, dz = nz - c.z, dist = Math.hypot(dx, dz)
      if (dist < c.r) {
        const s = (c.r + 0.01) / (dist || 0.01)
        nx = c.x + dx * s
        nz = c.z + dz * s
      }
    }
    heroPos.set(nx, 0, nz)
    const want = Math.atan2(x, z)
    heroYaw += Math.atan2(Math.sin(want - heroYaw), Math.cos(want - heroYaw)) * Math.min(1, dt * 12)
  }
  if (gait !== moving) {
    moving = gait
    M3.play(gait)
  }
  M3.hero.position.copy(heroPos)
  M3.hero.rotation.y = heroYaw
  M3.mix.update(dt)
  M3.pose()
}

// ---------------- Loop: EXACT Sanctuary camera formula
const look = new THREE.Vector3(...SANC.lookInit)
const wantLook = new THREE.Vector3()
const eye = new THREE.Vector3()
const tmpV = new THREE.Vector3()

function size() {
  const w = innerWidth, h = innerHeight
  R.setSize(w, h, false)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
addEventListener('resize', size)
size()

let last = performance.now()
let fpsAcc = 0, fpsN = 0

function updateSigns() {
  if (!ready) return
  const w = innerWidth, h = innerHeight
  const low = h < 500
  const mx = low ? 58 : 75
  const top = low ? 74 : 96
  const under = low ? 36 : 96
  for (const { it, b, arrow, distEl } of signItems) {
    tmpV.set(it.x, it.kind === 'tower' ? 4.4 : 2.9, it.z).project(cam)
    const behind = tmpV.z > 1
    let x = (tmpV.x * (behind ? -1 : 1) + 1) * 0.5 * w
    let y = (1 - tmpV.y * (behind ? -1 : 1)) * 0.5 * h
    const d = Math.hypot(it.x - heroPos.x, it.z - heroPos.z)
    const off = behind || x < mx || x > w - mx || y < top || y > h - under
    if (off) {
      const cx = w / 2, cy = (top + h - under) / 2
      const dx = x - cx, dy = y - cy
      const k = Math.min((cx - mx) / Math.abs(dx || 1), (h - under - top) / 2 / Math.abs(dy || 1), 1)
      x = cx + dx * k
      y = cy + dy * k
      arrow.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`
    }
    b.classList.toggle('off', off)
    b.hidden = d < 1.6
    // walking into the gate deploys to the field (once; back from the field the hero starts at the plaza again)
    if (it.kind === 'gate' && d < 4.5 && !deployed) { deployed = true; location.assign('/field-game.html?class=' + (new URLSearchParams(location.search).get('class') || 'warrior')) }
    distEl.textContent = `${Math.round(d)} m`
    b.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`
  }
}

function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
  last = now

  if (ready) stepMove(dt)

  // Exact Sanctuary camera follow + zoom damping (sanctuary.js:194-198)
  shown += ((overview ? SANC.overviewShown : zoom) - shown) * Math.min(1, dt * SANC.zoomDamp)
  if (overview) wantLook.set(...SANC.overviewLook)
  else wantLook.set(heroPos.x + SANC.followOff[0], SANC.followOff[1], heroPos.z + SANC.followOff[2])
  look.lerp(wantLook, Math.min(1, dt * SANC.lookDamp))
  const far = SANC.farBase * shown * Math.max(1, SANC.aspectRef / cam.aspect)
  const pitch = SANC.pitchDeg * D2R
  eye.set(look.x, look.y + Math.sin(pitch) * far, look.z + Math.cos(pitch) * far)
  cam.position.copy(eye)
  cam.lookAt(look)

  // Billboard FLIGHTS board toward camera
  if (flightBoard) flightBoard.lookAt(cam.position)

  // Show sky & distant dropship when zoomed out / overview
  skyPort?.update(dt, false, eye.x) // the old flat backdrop stays off: sky-isle draws the sky all round
  if (flyingShip) {
    shipTick += dt * 60
    const fl = flightAt(shipTick, -16 * UNIT, 28 * UNIT, 188)
    flyingShip.visible = !fl.gone
    if (flyingShip.visible) {
      flyingShip.position.set(fl.x / UNIT, fl.y / UNIT, -fl.z / UNIT)
      flyingShip.rotation.set(fl.nose, 0, fl.bank)
      for (const sp of flyingJets) sp.material.opacity = fl.power * (0.75 + 0.25 * Math.sin(shipTick * 1.4))
    }
  }

  sun.position.set(look.x + 9, 18, look.z + 8)
  sun.target.position.set(look.x, 0, look.z)

  cam.updateMatrixWorld()
  isle?.update(dt)
  R.render(S, cam)
  updateSigns()

  fpsAcc += dt; fpsN++
  if (fpsAcc >= 0.45) {
    $('fps').textContent = `${Math.round(fpsN / fpsAcc)} fps`
    fpsAcc = fpsN = 0
  }
}

R.setAnimationLoop(frame)
build().catch((e) => {
  console.error(e)
  $('load').textContent = 'Failed: ' + e.message
})
