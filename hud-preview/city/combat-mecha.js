/* COMBAT 3D (Lumora Fields → Lumora Behemoth) — niru pola city-mecha.js.
 * Override Stage.prototype.drawHero supaya KABEH 3 hero regu 3D
 * (Warrior, Ranger, Technician — apa anane saka bengkel-3d / mecha-lab + combat-pose + combat-fx)
 * digambar ing 1 WebGL renderer Three.js transparan offscreen, banjur ditempel ing Z-sort stage.js.
 * Ora ngganggu City (city-mecha.js), lan file bengkel-3d / motion-lab tetep utuh. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, SETS, WORN } from '../../src/chars/mecha/mecha.js'
import { WEAPONS } from '../../src/chars/mecha/weapons/library.js'
import { labHold } from '../mecha-lab/lab-hold.js'
import { combatPose } from '../motion-lab/combat-pose.js'
import { combatFx, tint } from '../motion-lab/combat-fx.js'
import { inkWidth } from '../../src/chars/mecha/gear3d.js'

const { Stage } = window.ArcadeStage
const ASP = window.ArcadeCity?.ASP || 16 / 9
const Stage0 = { drawHero: Stage.prototype.drawHero }
const { clamp } = THREE.MathUtils

const BOX = { w: 4.8, up: 3.1, dn: 0.7 }
const H = BOX.up + BOX.dn
const UNIT = 680 / 1.93
const SWORD1 = { sword1: 'sword1a', sword2: 'sword1b', sword3: 'sword1c', sword4: 'sword1d' }
const SHIELD = { s1: 'shield1', s2: 'shield32', s3: 'shield55' }
const DEFAULT_SET = { warrior: '42', ranger: '32', technician: '32' }
const DEFAULT_WEAPON = { warrior: 'axe42', ranger: 'gun42', technician: 'gun32' }
const SUPPORTED_CLS = new Set(['warrior', 'ranger', 'technician'])

const tierOf = (id) => (/^(lv|tc|rg)(\d+)$/.exec(id || '') || [])[2] || false
const validSet = (cls, id) => (id && SETS[cls]?.[id] ? id : false)
const weapon3d = (cls, id) => {
  if (!id || id === 'none') return DEFAULT_WEAPON[cls] || false
  const mapped = SWORD1[id] || id
  if (WEAPONS[mapped]?.classes?.includes(cls)) return mapped
  return DEFAULT_WEAPON[cls] || false
}
const shield3d = (cls, id) => {
  if (cls !== 'warrior' || !id || id === 'none') return false
  const mapped = SHIELD[id] || id
  return WEAPONS[mapped]?.kind === 'shield' ? mapped : false
}

let studio = null
const actors = new Map() // key -> hero actor state { st, S, M, P, FX, ... }
const booting = new Map() // key -> Promise

const QP = new URLSearchParams(location.search)
/* ?v2=1: merged hero meshes, turning in 3D, ink lines, canvas sized to what the screen shows. Without it nothing below marked V2 runs, and its files are not even loaded (the city imports this file too). */
const V2 = QP.get('v2') === '1'
const V2_OFF = new Set((QP.get('v2off') || '').split(',')) // for tests: v2off=lines,merge,turn,fit
if (QP.get('lines') === '0') V2_OFF.add('lines') // &lines=0 / 1: ink lines off / on (on by default with v2)
const v2Parts = V2 ? Promise.all([import('../mecha-lab/merge.js'), import('../mecha-lab/seams.js'), import('../motion-lab/hero-turn.js')])
  .then(async ([m, s, t]) => { await m.ready; return { ...m, ...s, ...t } }) : null
/* ?look=depth: same sets and colours, with calmer textures, more metal, a lit and a shaded side, soft shadow between the plates and thin lines. Needs v2; Low keeps the normal look. Without it the file is not loaded. */
const lookPart = V2 && QP.get('look') === 'depth' ? import('../mecha-lab/depth-look.js') : null
/* The heroes of the field (with v2) are drawn exactly like in mecha-lab/lab.js: the same lights, surroundings, exposure and ink outline, nothing added, at exactly the pixels they cover on the stage. Change a number there = change it here. ?herolight=old = the look before.
 * key / rim / cool = [colour, strength, x, y, z]; hull = outline in metres; shadowSize = as fine as in the lab for this larger area; size = largest hero picture (px high); guard = smaller pictures for a while when the machine is too slow. */
const LAB = V2 && QP.get('herolight') !== 'old' ? {
  key: [0xfff1e0, 1.7, 2.2, 4.5, 3.5], rim: [0xb8a2ff, 1.6, -3, 2, -3], cool: [0x9ab4ff, 0.8, -3, 2.5, 2.5], env: 0.55, exposure: 1.05, shadow: 1, hull: 0.0055, shadowSize: 1664,
  size: { high: { k: 1, min: 512, max: 1280 }, medium: { k: 1, min: 448, max: 1280 }, low: { k: 1, min: 384, max: 1280 } }, guard: true, slow: 0, wait: 0, rest: 600, gap: 16, at: 0,
} : null
const GFX_KEY = 'focus-rpg-gfx'
const GFX_PRESETS = {
  high:   { bufH: 832, shadows: true,  shadowSize: 1024, shaderFx: true,  lowVfx: false, fpsCap: 60 },
  medium: { bufH: 608, shadows: true,  shadowSize: 512,  shaderFx: true,  lowVfx: false, fpsCap: 60 },
  low:    { bufH: 448, shadows: false, shadowSize: 0,    shaderFx: false, lowVfx: true,  fpsCap: 30 },
}
const readInitGfx = () => {
  const q = (QP.get('gfx') || '').toLowerCase()
  if (GFX_PRESETS[q]) return q
  try {
    const saved = (localStorage.getItem(GFX_KEY) || '').toLowerCase()
    if (GFX_PRESETS[saved]) return saved
  } catch {}
  return 'high' // first open starts high; stage-ui auto-selects once from real combat speed
}
let gfxMode = readInitGfx()
const urlBuf = Number(QP.get('buf'))
const getPresetBufH = (m) => (urlBuf === 448 || urlBuf === 608 || urlBuf === 832) ? urlBuf : GFX_PRESETS[m].bufH

const DEPTH_RAW = (QP.get('depth') ?? 'abcd2').toLowerCase() // abcd2 is now the default
const USE_2 = DEPTH_RAW === 'abcd2'
const USE_A = DEPTH_RAW !== '0' && DEPTH_RAW.includes('a') // tilted long-lens perspective camera (feet pinned to ground)
const USE_B = DEPTH_RAW !== '0' && DEPTH_RAW.includes('b') // body turn toward camera (-22 idle/walk, 0 or -12 attack)
const USE_C = DEPTH_RAW !== '0' && DEPTH_RAW.includes('c') // single forest-aligned sunlight key + cool fill + green rim
const USE_D = DEPTH_RAW !== '0' && DEPTH_RAW.includes('d') // slanted body silhouette shadow (+ per-foot contact in abcd2)

// Locked studio buffer matching BOX ratio (4.8 / 3.8 = 1.2632) — single R.setSize() per preset!
let STUDIO_H = getPresetBufH(gfxMode)
let STUDIO_W = Math.round(STUDIO_H * BOX.w / H) // 1051 (832), 768 (608), or 566 (448)

// V2: hero canvas follows the height the hero picture really has on the stage canvas. Steps of 64 px; grows at once, shrinks only after a second, never more than once in 45 ticks.
const FIT = { high: { k: 1.15, min: 512, max: 832 }, medium: { k: 1, min: 448, max: 704 }, low: { k: 0.9, min: 384, max: 512 } }
const FIT_SMALL = 832
if (LAB) Object.assign(FIT, LAB.size)
const FIT_ON = V2 && !V2_OFF.has('fit') && !(urlBuf === 448 || urlBuf === 608 || urlBuf === 832)
const LINE_REF = 540 // hero picture height (px) at which the ink lines have their full width; a smaller hero gets thinner lines
const fit = { T: -1, need: 0, last: 0, small: 0, wait: 0, changes: 0 }
const fitGoal = (need) => { const q = FIT[gfxMode]; if (LAB) return Math.min(q.max, LAB.wait > 0 ? FIT_SMALL : 1e4, Math.max(q.min, Math.ceil(need / 96) * 96)); return Math.min(q.max, Math.max(q.min, Math.ceil(need * q.k / 64) * 64)) }
function resizeStudio(h) {
  STUDIO_H = h
  STUDIO_W = Math.round(h * BOX.w / H)
  if (!studio || (studio.w === STUDIO_W && studio.h === STUDIO_H)) return
  studio.w = STUDIO_W
  studio.h = STUDIO_H
  studio.R.setSize(STUDIO_W, STUDIO_H, false)
  updateCamProjection(studio.cam, STUDIO_W, STUDIO_H)
}
function fitStudio(shown, T) {
  if (T !== fit.T) { // first hero of this tick: decide with the largest hero of the tick before
    fit.T = T
    if (fit.wait > 0) fit.wait--
    if (LAB?.guard) { // three seconds of slow drawing in a visible tab: smaller pictures for a while, then it tries again
      const now = performance.now(), gap = now - LAB.at
      LAB.at = now
      if (document.hidden || gap > 200) { LAB.slow = 0; LAB.gap = 16 } else { LAB.gap += (gap - LAB.gap) * 0.05; LAB.slow = LAB.gap > (gfxMode === 'low' ? 42 : 26) ? LAB.slow + 1 : 0 }
      if (LAB.wait > 0) LAB.wait--
      else if (LAB.slow > 180) { LAB.wait = LAB.rest; LAB.rest = Math.min(7200, LAB.rest * 2); LAB.slow = 0; fit.small = 61; fit.wait = 0 }
    }
    if (fit.need) {
      const goal = fitGoal(fit.need)
      fit.small = goal < STUDIO_H && fit.need * FIT[gfxMode].k < STUDIO_H * 0.85 ? fit.small + 1 : 0
      if (LAB && goal > STUDIO_H) { resizeStudio(goal); fit.small = 0; fit.changes++ }
      else if (!fit.wait && ((goal > STUDIO_H && fit.need * FIT[gfxMode].k > STUDIO_H * 1.03) || fit.small > 60)) { resizeStudio(goal); fit.wait = 45; fit.small = 0; fit.changes++ }
      fit.last = fit.need
    }
    fit.need = 0
  }
  fit.need = Math.max(fit.need, shown)
}

// Kenney CC0 additive atlas UVs for Low mode (REPLACES 3D combat-fx shaders, NOT stacked!)
const KENNEY_UV = {
  spark:  [0.00, 0.00, 0.25, 0.50],
  flare:  [0.25, 0.00, 0.50, 0.50],
  muzzle: [0.50, 0.00, 0.75, 0.50],
  slash1: [0.75, 0.00, 1.00, 0.50],
  slash2: [0.00, 0.50, 0.25, 1.00],
  smoke:  [0.25, 0.50, 0.50, 1.00],
  ring:   [0.50, 0.50, 0.75, 1.00],
  flame:  [0.75, 0.50, 1.00, 1.00],
}
const VFX_ATLAS_URL = (window.ARCADE_BASE || '') + '/assets/vfx/kenney_low_atlas.webp'
let vfxImg = null
let vfxLoading = false
const vfxTexMap = new WeakMap()
function ensureVfxImg() {
  if (vfxImg || vfxLoading) return
  vfxLoading = true
  const im = new Image()
  im.crossOrigin = 'anonymous'
  im.onload = () => { vfxImg = im; vfxLoading = false }
  im.onerror = () => { vfxLoading = false }
  im.src = VFX_ATLAS_URL
}
if (GFX_PRESETS[gfxMode].lowVfx) ensureVfxImg()

// Fixed pre-allocated sprite pool for Low mode (zero GC churn!)
const LOW_POOL_MAX = 24
const lowFxPool = Array.from({ length: LOW_POOL_MAX }, () => ({ active: false, k: 'spark', x: 0, z: 0, y: 0, size: 1, age: 0, life: 1, r: 1, g: 1, b: 1, flip: false }))
let lowPoolCursor = 0
function spawnLowFx(k, x, z, y, size, life, r, g, b, flip = false) {
  const s = lowFxPool[lowPoolCursor]
  lowPoolCursor = (lowPoolCursor + 1) % LOW_POOL_MAX
  s.active = true; s.k = k; s.x = x; s.z = z; s.y = y; s.size = size; s.age = 0; s.life = life
  s.r = r; s.g = g; s.b = b; s.flip = flip
}

function updateCamProjection(cam, w, h) {
  if (!USE_A) return
  const offY = -(BOX.up / H - 0.5) * h
  cam.setViewOffset(w, h, 0, offY, w, h)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}

const TILT = (USE_2 ? 17 : 12) * Math.PI / 180
const CAM_DIST = V2 && !V2_OFF.has('turn') ? 7 : 14 // metres; closer for V2, so a turning hero gets real depth

// V2: the line pass reads 20 to 30 points for every pixel, so it only gets the part of the canvas around this hero and the weapon.
const _sv = new THREE.Vector3()
function scissorHero(ctx) {
  const { R, cam, w, h } = ctx.st, box = [1, 1, -1, -1]
  const put = (v) => { v.project(cam); box[0] = Math.min(box[0], v.x); box[1] = Math.min(box[1], v.y); box[2] = Math.max(box[2], v.x); box[3] = Math.max(box[3], v.y) }
  for (const k in ctx.M.bones) put(_sv.setFromMatrixPosition(ctx.M.bones[k].matrixWorld))
  const g = ctx.P.weapon()
  for (const k of ['a', 'b', 'muzzle', 'guard']) if (g[k]?.isVector3) put(_sv.copy(g[k]))
  const mx = 0.45 / (BOX.w / 2), my = 0.45 / (H / 2) // 45 cm around the joints: armour, spikes, axe blade, shield
  const x0 = Math.max(0, Math.floor((box[0] - mx + 1) / 2 * w)), x1 = Math.min(w, Math.ceil((box[2] + mx + 1) / 2 * w))
  const y0 = Math.max(0, Math.floor((box[1] - my + 1) / 2 * h)), y1 = Math.min(h, Math.ceil((box[3] + my + 1) / 2 * h))
  R.setScissor(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0))
  R.setScissorTest(true)
  ctx.cut = (x1 - x0) * (y1 - y0) / (w * h)
}

/** Places this hero so that one pixel of the hero canvas is one pixel of the stage canvas, feet at the exact spot. Only a hero taller than the largest canvas is drawn smaller. */
function aimHero(st, ctx, win, k) {
  const W = st.W, Hh = st.H, s = k * W / 2, r = Math.min(1, STUDIO_H / (H * s)), S = s * r, w = STUDIO_W / r, h = STUDIO_H / r // S = canvas pixels per metre
  const [gx, gy] = st.ground(st.wx, st.z), X = (gx + 1) / 2 * W, Y = (1 - gy) / 2 * Hh
  const L = Math.round(X - w / 2), T = Math.round(Y - h * BOX.up / H), ox = (ctx.mirror ? L + w - X : X - L) * r, oy = (Y - T) * r
  win.x = L / W * 2 - 1; win.w = w / W * 2; win.y = 1 - T / Hh * 2; win.h = h / Hh * 2; win.foot = oy / STUDIO_H; win.ox = ox; win.oy = oy; win.s = S; win.r = r
  ctx.st.cam.setViewOffset(BOX.w * S, H * S, BOX.w * S / 2 - ox, H * S / 2 - oy, STUDIO_W, STUDIO_H)
  ctx.st.cam.updateMatrixWorld()
}
/** combat-vol.js expects a picture of exactly the BOX around the hero. A small copy is enough for its mask, made only when it asks for one (it reads the width first). */
function maskHero(ctx, canvas, win) {
  const give = window.COMBAT3D.onHero
  if (!win) return give(ctx, canvas)
  const m = ctx.maskCv ||= Object.assign(document.createElement('canvas'), { width: Math.round(480 * BOX.w / H), height: 480 })
  let asked = false
  give(ctx, { get width() { asked = true; return m.width }, height: m.height })
  if (!asked) return
  const x = ctx.maskPen ||= m.getContext('2d')
  x.clearRect(0, 0, m.width, m.height)
  x.drawImage(canvas, win.ox - BOX.w / 2 * win.s, win.oy - BOX.up * win.s, BOX.w * win.s, H * win.s, 0, 0, m.width, m.height)
  give(ctx, m)
}

function getStudio() {
  if (studio) return studio
  const pr = GFX_PRESETS[gfxMode]
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true })
  R.outputColorSpace = THREE.SRGBColorSpace
  R.toneMapping = THREE.ACESFilmicToneMapping
  R.toneMappingExposure = LAB ? LAB.exposure : USE_2 ? 1.08 : USE_C ? 1.02 : 1.04
  R.setClearColor(0, 0)
  R.shadowMap.enabled = pr.shadows
  R.setPixelRatio(1)
  R.setSize(STUDIO_W, STUDIO_H, false)

  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
  let cam
  if (USE_A) {
    // Tilted telephoto perspective (dist 14 m, V2 7 m). 12 deg (abcd) or 17 deg (abcd2). Feet (0,0,0) pinned to BOX.dn/H via viewOffset.
    const dist = CAM_DIST
    const tilt = TILT
    const fov = 2 * Math.atan((H / 2) / dist) * 180 / Math.PI
    cam = new THREE.PerspectiveCamera(fov, BOX.w / H, 0.5, 40)
    cam.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist)
    cam.lookAt(0, 0, 0)
    updateCamProjection(cam, STUDIO_W, STUDIO_H)
  } else {
    cam = new THREE.OrthographicCamera(-BOX.w / 2, BOX.w / 2, BOX.up, -BOX.dn, 0.1, 20)
    cam.position.set(0, 0.75, 8)
    cam.lookAt(0, 0.45, 0)
    cam.updateMatrixWorld()
  }

  if (V2) R.info.autoReset = false // several passes per hero are counted together
  studio = { R, env, cam, w: STUDIO_W, h: STUDIO_H, depth: DEPTH_RAW, calls: 0 }
  return studio
}

function applyShadowPreset(key, pr) {
  key.castShadow = pr.shadows
  if (pr.shadows && pr.shadowSize > 0) {
    const px = LAB && pr.shadowSize >= 1024 ? LAB.shadowSize : pr.shadowSize
    if (key.shadow.mapSize.x !== px) {
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null }
      key.shadow.mapSize.set(px, px)
    }
  } else if (key.shadow.map) {
    key.shadow.map.dispose()
    key.shadow.map = null
  }
}

function setGfx(mode, save = true) {
  if (!GFX_PRESETS[mode]) return gfxMode
  gfxMode = mode
  const pr = GFX_PRESETS[mode]
  if (pr.lowVfx) ensureVfxImg()
  if (save) {
    try { localStorage.setItem(GFX_KEY, mode) } catch {}
  }
  const nextH = FIT_ON && fit.last ? fitGoal(fit.last) : getPresetBufH(mode)
  const nextW = Math.round(nextH * BOX.w / H)
  STUDIO_H = nextH
  STUDIO_W = nextW
  if (studio) {
    studio.R.shadowMap.enabled = pr.shadows
    if (studio.w !== nextW || studio.h !== nextH) {
      studio.w = nextW
      studio.h = nextH
      studio.R.setSize(nextW, nextH, false)
      updateCamProjection(studio.cam, nextW, nextH)
    }
    for (const ctx of actors.values()) {
      applyShadowPreset(ctx.lights.key, pr)
      if (pr.lowVfx) ctx.FX.stopCut()
      ctx.lastFrame = -1
    }
  }
  return gfxMode
}

function makeScene(env) {
  const pr = GFX_PRESETS[gfxMode]
  const S = new THREE.Scene()
  S.environment = env
  S.environmentIntensity = LAB ? LAB.env : USE_2 ? 0.34 : USE_C ? 0.26 : 0.58

  let key, rim, cool
  if (LAB) {
    ;[key, rim, cool] = [LAB.key, LAB.rim, LAB.cool].map(([c, n, x, y, z]) => { const l = new THREE.DirectionalLight(c, n); l.position.set(x, y, z); return l })
  } else if (USE_2) {
    // Punchy warm sun from upper-left-front (keeps Warrior chest readable when axe is raised) + cool slate fill + forest emerald rim.
    key = new THREE.DirectionalLight(0xfff0d4, 3.65)
    key.position.set(-2.6, 4.1, 3.3)
    rim = new THREE.DirectionalLight(0x9ff2b8, 1.35)
    rim.position.set(2.4, 2.9, -3.4)
    cool = new THREE.DirectionalLight(0x5d82a8, 0.42)
    cool.position.set(3.6, 1.8, 2.2)
  } else if (USE_C) {
    // Sun rays in Lumora slant upper-left -> lower-right. X flips with hero dir before UV mirror.
    key = new THREE.DirectionalLight(0xffe8c4, 2.85)
    key.position.set(-2.9, 5.0, 2.6)
    rim = new THREE.DirectionalLight(0x88e6a6, 0.95)
    rim.position.set(2.6, 2.8, -3.4)
    cool = new THREE.DirectionalLight(0x6e9088, 0.28)
    cool.position.set(3.2, 1.4, 1.9)
  } else {
    key = new THREE.DirectionalLight(0xfff1e0, 1.7)
    key.position.set(2.4, 4.8, 3.8)
    rim = new THREE.DirectionalLight(0xb8a2ff, 1.55)
    rim.position.set(-3, 2, -3)
    cool = new THREE.DirectionalLight(0x9ab4ff, 0.85)
    cool.position.set(-3, 2.5, 2.5)
  }
  applyShadowPreset(key, pr)
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -1 })
  key.shadow.bias = -0.0005
  key.shadow.normalBias = USE_2 && !LAB ? 0.025 : 0.02
  if (LAB) key.shadow.intensity = LAB.shadow
  else if (USE_2) key.shadow.intensity = 0.58 // keep self-shadows sculpted without crushing purple chest black under raised axe
  S.add(key, rim, cool)
  return { S, key, rim, cool }
}

function bootActor(keyName, cls, equip) {
  if (booting.has(keyName)) return booting.get(keyName)
  const p = (async () => {
    const st = getStudio()
    const { S, key, rim, cool } = makeScene(st.env)
    const X2 = v2Parts && await v2Parts.catch((err) => { console.error('[combat-mecha] v2 parts not loaded, using the current look:', err); return null })
    const X3 = X2 && lookPart && await lookPart.catch((err) => { console.error('[combat-mecha] depth look not loaded, using the current look:', err); return null })
    const M = await mecha({ bodies: [cls], first: false, use: ['Attack', 'Walking', 'Running', 'Firing Rifle'] })
    M.setBody(cls)
    const P = combatPose(M)
    S.add(P.outer)
    const before = new Set(S.children)
    const FX = combatFx(S)
    const fxRoots = S.children.filter((o) => !before.has(o)) // V2: no ink lines around effects
    const ctx = {
      key: keyName, cls, st, S, M, P, FX,
      lights: { key, rim, cool },
      weaponId: '',
      gearSig: '',
      syncing: false,
      lastFrame: -1,
      bodyYaw: USE_B ? -22 * Math.PI / 180 : 0,
      oldW: null,
      seen: null,
      texMap: new WeakMap(),
      // Pre-allocated scratch objects to eliminate per-frame GC allocations inside drawHero
      _moveVec: new THREE.Vector3(1, 0, 0),
      _foeVec: new THREE.Vector3(2, 0.9, 0),
      _fvA: new THREE.Vector3(),
      _fvB: new THREE.Vector3(),
      _feet: [[0, 0, 0], [0, 0, 0]],
      _feetLen: 0,
      _uv: [0, 0, 1, 1],
      _colWhite: [1, 1, 1, 1],
      _shTris: new Array(32),
      _lowTris: new Array(32),
      _lastFxTick: -1,
      fxRoots, merged: null, lines: null, look: null, turn: null, mirror: false,
    }
    if (cls === 'ranger') ctx.hold = labHold(M, P.outer) // the Ranger holds the rifle as in the Mecha Lab
    await syncGear(ctx, equip)
    if (X2) {
      if (!V2_OFF.has('turn')) ctx.turn = X2.heroTurn(M, P)
      if (!V2_OFF.has('merge')) { ctx.merged = X2.merge(M); ctx.merged.flush() }
      if (!V2_OFF.has('lines')) { ctx.lines = X2.seams(M, st.R, ctx.merged || undefined); ctx.lines.on = true; ctx.inks = X2.SEAMS }
    }
    if (X3) { ctx.look = X3.depthLook(M, ctx.lights); ctx.look.on = gfxMode !== 'low' }
    FX.warm(st.R, S, st.cam)
    actors.set(keyName, ctx)
    return ctx
  })().catch((err) => {
    console.error(`[combat-mecha] init failed for ${keyName} (${cls}):`, err)
    return null
  }).finally(() => {
    booting.delete(keyName)
  })
  booting.set(keyName, p)
  return p
}

function upload(gl, tex, cv) {
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
}

async function syncGear(ctx, equip = {}) {
  if (ctx.syncing) return
  const cls = ctx.cls
  const sig = JSON.stringify({
    c: cls,
    h: equip.helmet, a: equip.armor, p: equip.pants,
    g: equip.gloves, b: equip.boots, w: equip.weapon, s: equip.shield,
  })
  if (sig === ctx.gearSig) return
  ctx.syncing = true
  try {
    const { M } = ctx
    if (M.cls !== cls) M.setBody(cls)

    const on = {}
    for (const s of WORN) {
      const v = equip[s]
      if (v === 'none' || v === false) on[s] = false
      else if (v) on[s] = validSet(cls, tierOf(v)) || DEFAULT_SET[cls] || false
      else on[s] = DEFAULT_SET[cls] || false
    }
    const sets = [...new Set(Object.values(on).filter(Boolean))]
    await Promise.all(sets.map((id) => M.need(id, cls)))
    for (const s of WORN) M.on[s] = on[s]

    const wid = weapon3d(cls, equip.weapon)
    const sid = shield3d(cls, equip.shield)
    if (wid) await M.wield(wid)
    else M.on.weapon = false
    if (sid) await M.wield(sid)
    else M.on.shield = false
    M.dress()
    ctx.hold?.grab()

    ctx.weaponId = wid || ''
    ctx.gearSig = sig
  } catch (err) {
    console.warn(`[combat-mecha] gear sync skip (${ctx.key}):`, err)
  } finally {
    ctx.syncing = false
  }
}

// Debug handle & graphics control API
window.COMBAT3D = {
  get studio() { return studio },
  heroLight: LAB,
  get actors() { return actors },
  get ready() { return actors.size > 0 },
  get buf() { return [STUDIO_W, STUDIO_H] },
  get depth() { return { raw: DEPTH_RAW, a: USE_A, b: USE_B, c: USE_C, d: USE_D, d2: USE_2 } },
  get gfx() { return gfxMode },
  get preset() { return GFX_PRESETS[gfxMode] },
  v2: V2, fit,
  setGfx,
  list() { return [...actors.values()].map((a) => ({ key: a.key, cls: a.cls, weapon: a.weaponId, sets: WORN.map((s) => a.M.on[s]) })) },
}

let frameCallsAcc = 0
let frameCallsT = -1
window.COMBAT3D.getLastDrawCalls = () => studio?.calls || 0

// ?cam=far = the wide camera from before. The camera itself is in stage.js.
if (LAB && QP.get('cam') !== 'far') Stage.prototype.camNear = 1.6

Object.assign(Stage.prototype, {
  drawHero() {
    // Only override Stage (Lumora Fields), leave City to city-mecha.js
    if (!this.on || this.constructor !== Stage) return Stage0.drawHero.call(this)

    const cls = this.cls || 'warrior'
    if (!SUPPORTED_CLS.has(cls)) return Stage0.drawHero.call(this)

    const idx = this.me?.i ?? 0
    const key = `${idx}:${cls}`
    const ctx = actors.get(key)
    if (!ctx) {
      bootActor(key, cls, this.equip || {})
      return Stage0.drawHero.call(this)
    }

    const { st, S, P, FX } = ctx
    const pr = GFX_PRESETS[gfxMode]
    this.gfx = gfxMode
    syncGear(ctx, this.equip || {})

    const k = this.K * this.proj(this.z) * UNIT * (this.hs || 1)
    const shown = H * k * ASP / 2 * this.gl.drawingBufferHeight // height of the hero picture in pixels of the stage canvas
    if (FIT_ON && ctx.lastFrame !== this.T) fitStudio(shown, this.T)
    const size = STUDIO_H
    const win = LAB && FIT_ON ? ctx.win ||= { x: 0, y: 0, w: 0, h: 0, foot: 0 } : null // this hero's picture on the stage canvas, in whole pixels

    if (ctx.lastFrame !== this.T) {
      const ticks = ctx.lastFrame < 0 ? 9 : Math.max(1, this.T - ctx.lastFrame)
      ctx.lastFrame = this.T
      const pose = this.pose || {}
      const mv = this.mv
      const f = this.f || 0

      // Option B/B2: -22 deg chest turn toward camera (+Z) when idle/walking; eases to 0 (abcd) or -12 deg (abcd2) during attack
      if (USE_B) {
        const atk = mv && mv.gap != null
        const targetYaw = (atk ? (USE_2 ? -12 : 0) : -22) * Math.PI / 180
        ctx.bodyYaw = THREE.MathUtils.lerp(ctx.bodyYaw, targetYaw, atk ? (USE_2 ? 0.22 : 0.35) : 0.14)
        P.outer.rotation.y = ctx.bodyYaw
      } else {
        P.outer.rotation.y = 0
      }

      if (ctx.turn) ctx.mirror = ctx.turn.step(this, TILT)
      else { P.apply(pose, 0, 1); ctx.mirror = this.dir < 0 }
      { const t = ctx.turn?.info; ctx.hold?.put(this.dead ? 0 : 1 - (t ? t.k : 0), ticks, this.dead || !t ? 0 : t.k * (1 - t.centre)) }
      if (win) aimHero(this, ctx, win, k)

      // Option C/C2: flip key/fill/rim X with facing direction so sun stays fixed upper-left after UV mirror
      if (LAB) for (const k of ['key', 'rim', 'cool']) ctx.lights[k].position.x = LAB[k][2] * (ctx.mirror ? -1 : 1)
      else if (USE_C) {
        const s = ctx.mirror ? -1 : 1
        ctx.lights.key.position.x = (USE_2 ? -2.6 : -2.9) * s
        ctx.lights.rim.position.x = (USE_2 ? 2.4 : 2.6) * s
        ctx.lights.cool.position.x = (USE_2 ? 3.6 : 3.2) * s
      }

      // Keep hero centered inside its transparent capture box
      P.outer.position.set(0, P.outer.position.y, 0)
      if (USE_B) P.outer.updateMatrixWorld(true)

      // Record per-foot ground positions & airborne lift from reused scratch vectors (zero GC allocs)
      if (USE_2) {
        const B = ctx.M.bones
        const vA = ctx._fvA, vB = ctx._fvB
        let fi = 0
        for (let si = 0; si < 2; si++) {
          const side = si === 0 ? 'Left' : 'Right'
          const bf = B[side + 'Foot'], bt = B[side + 'ToeBase']
          if (!bf) continue
          vA.setFromMatrixPosition(bf.matrixWorld)
          if (bt) { vB.setFromMatrixPosition(bt.matrixWorld); vA.lerp(vB, 0.35) }
          const slot = ctx._feet[fi++]
          slot[0] = vA.x; slot[1] = vA.y > 0 ? vA.y : 0; slot[2] = vA.z
        }
        ctx._feetLen = fi
        ctx.liftM = Math.max(0, P.outer.position.y || 0, -(this.pose?.ry || 0) / UNIT)
      }

      // Drive EITHER 3D combat-fx shaders (High/Medium) OR Kenney CC0 WebP atlas (Low) — NEVER stacked!
      if (pr.shaderFx) {
        const w = P.weapon()
        w.tint = tint(ctx.weaponId)
        w.vx = ctx.oldW ? w.x - ctx.oldW.x : 0
        const mvVec = ctx._moveVec
        if (w.b && ctx.oldW?.b) mvVec.subVectors(w.b, ctx.oldW.b)
        else mvVec.set(1, 0, 0)
        if (mvVec.lengthSq() < 1e-6) mvVec.set(1, 0, 0)
        w.move = mvVec
        const evId = mv ? mv.name + ':' + f : ''
        if (mv && evId !== ctx.seen) {
          ctx.seen = evId
          if (w.b && mv.trail && f > mv.trail[0] - 1 && f <= mv.trail[1] + 1) FX.cut(w, mv.thrust)
          else FX.stopCut()
          const dist = clamp(((this.e?.x ?? 370) - (this.x ?? -430)) / UNIT * 0.65, 1.0, 5.2)
          ctx._foeVec.set(dist, 0.9, 0)
          FX.events(mv, f, w, ctx._foeVec, ctx.weaponId)
        } else if (!mv) {
          FX.stopCut()
          ctx.seen = null
        }
        FX.tick(this.stop > 0 ? 0.35 : 1, w)
        FX.draw(w.tint, st.cam)
        if (w.b || w.muzzle) ctx.oldW = w
      } else {
        // LOW mode: lightweight Kenney CC0 WebP sprites replacing 3D shaders completely
        const evId = mv ? mv.name + ':' + f : ''
        if (mv && evId !== ctx.seen) {
          ctx.seen = evId
          const isGun = this.kind === 'gun'
          const dSign = this.dir < 0 ? -1 : 1
          // V2: the sprites sit on the real muzzle / blade, also just after a turn
          const w = V2 ? P.weapon() : null
          const at = (v, dx, y) => v ? [this.wx + (ctx.mirror ? -v.x : v.x) * UNIT * (this.hs || 1), (v.y * Math.cos(TILT) - v.z * Math.sin(TILT)) * UNIT * (this.hs || 1)] : [this.wx + dSign * dx, y]
          const mz = at(w?.muzzle, 420, 400)
          const cut = at(w?.a && w?.b ? ctx._foeVec.copy(w.a).lerp(w.b, 0.6) : null, 260, 340)
          const tip = at(w?.b, 380, 340)
          if (isGun && mv.active && f >= mv.active[0] && f <= mv.active[1] && (f === mv.active[0] || f % 4 === 0)) {
            spawnLowFx('muzzle', mz[0], this.z, mz[1], 1.35, 9, 1.0, 0.88, 0.45, this.dir < 0)
            spawnLowFx('flare', mz[0] + dSign * 50, this.z, mz[1], 1.15, 7, 1.0, 0.96, 0.78, false)
          } else if (!isGun && mv.active && f === mv.active[0]) {
            const heavy = mv.name === 'heavy' || mv.impact
            spawnLowFx(heavy ? 'slash2' : 'slash1', cut[0], this.z, cut[1], heavy ? 2.5 : 2.0, 11, heavy ? 1.0 : 0.65, heavy ? 0.58 : 0.90, heavy ? 0.25 : 1.0, this.dir < 0)
            spawnLowFx('spark', tip[0], this.z, tip[1], heavy ? 1.8 : 1.2, 9, 1.0, 0.9, 0.55, false)
            if (heavy) spawnLowFx('ring', this.wx + dSign * 300, this.z, 90, 2.2, 14, 1.0, 0.82, 0.4, false)
          }
        } else if (!mv) {
          ctx.seen = null
        }
      }

      inkWidth.value = LAB ? LAB.hull : clamp(0.8 / (size / H), 0.0035, 0.007)
      if (V2) {
        // The hero is up to date here already (updateMatrixWorld above); three.js would walk all its parts again for every pass.
        st.R.info.reset()
        S.matrixWorldAutoUpdate = !USE_B
        if (USE_B) for (const o of S.children) if (o !== P.outer) o.updateMatrixWorld()
      }
      if (ctx.look) {
        ctx.look.on = gfxMode !== 'low' && window.COMBAT3D.look !== false
        ctx.look.sun(st.cam)
        ctx.look.update(P.outer, ctx.mirror, ctx.gearSig)
        if (ctx.look.on) inkWidth.value *= 0.3
      }
      ctx.merged?.update()
      st.R.render(S, st.cam)
      if (ctx.lines && !LAB) { // the lab has only the outline of the mesh itself
        const thin = clamp(shown / LINE_REF, 0.5, 1.15)
        ctx.inks.shade.value = gfxMode === 'low' ? 0 : 0.2 // Low: the lines only, without the soft shadow beside them
        ctx.inks.least.value = 1.2
        ctx.lines.scale = win ? 1 : size / shown * thin
        ctx.lines.paint = ctx.look?.paint() || null
        if (ctx.lines.paint) ctx.lines.paint.uniforms.perMetre.value = size / H
        for (const o of ctx.fxRoots) { o.userData.was = o.visible; o.visible = false }
        scissorHero(ctx)
        ctx.lines.draw(S, st.cam)
        st.R.setScissorTest(false)
        for (const o of ctx.fxRoots) o.visible = o.userData.was
      }
      if (frameCallsT !== this.T) {
        frameCallsT = this.T
        st.calls = frameCallsAcc
        frameCallsAcc = 0
      }
      frameCallsAcc += st.R.info.render.calls

      let tex = ctx.texMap.get(this.gl)
      if (!tex) {
        tex = this.gl.createTexture()
        this.gl.bindTexture(this.gl.TEXTURE_2D, tex)
        this.params(this.gl.LINEAR)
        ctx.texMap.set(this.gl, tex)
      }
      upload(this.gl, tex, st.R.domElement)
      window.COMBAT3D.onHero && maskHero(ctx, st.R.domElement, win) // combat-vol.js: the hero picture hides the parts of an effect that pass behind the body
    }

    const tex = ctx.texMap.get(this.gl)
    if (!tex) return Stage0.drawHero.call(this)

    // Draw contact shadow + Z-sorted 3D hero quad inside Stage's WebGL2 scene
    const X = this.wx
    const m = ctx.mirror ? 1 : 0
    const hs = this.hs || 1
    const dk = 1 - (this.dark || 0) * 0.7
    if (USE_2 && ctx._feetLen) {
      // Soft ambient ground anchor + two tight dark contact shadows right under each foot
      const liftM = ctx.liftM || 0
      this.blob(X + this.dir * (this.pose?.hx || 0) * 0.5, this.z, 220 * hs, 0.22 * clamp(1 - liftM / 2.2, 0.3, 1))
      for (let i = 0; i < ctx._feetLen; i++) {
        const ft = ctx._feet[i]
        const fx = ft[0], fy = ft[1], fz = ft[2]
        const footWx = X + (m ? -fx : fx) * UNIT * hs
        const footZ = clamp(this.z - fz * 110 * hs, V2 && this.zlim ? this.zlim[0] : 60, V2 && this.zlim ? this.zlim[1] : 860)
        const onGround = clamp(1 - fy / 0.65, 0, 1)
        if (onGround > 0.08) this.blob(footWx, footZ, (64 + fy * 14) * hs * (0.65 + 0.35 * onGround), 0.72 * onGround * dk)
      }
    } else {
      this.blob(X + this.dir * (this.pose?.hx || 0) * 0.5, this.z, 230 * hs, USE_D ? 0.38 : 0.8)
    }
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vb)
    const [gx, gy] = this.ground(X, this.z)
    const hw = (BOX.w / 2) * k
    const xl = win ? win.x : gx - hw, xr = win ? win.x + win.w : gx + hw, yt = win ? win.y : gy + BOX.up * k * ASP, yb = win ? win.y - win.h : gy - BOX.dn * k * ASP
    const uv = ctx._uv
    if (m) { uv[0] = 1; uv[1] = 0; uv[2] = 0; uv[3] = 1 } else { uv[0] = 0; uv[1] = 0; uv[2] = 1; uv[3] = 1 }
    // Mark hero as 3D-drawn this tick so stage.js skips the duplicate 2D slash trail
    if (this.me) this.me.__drawn3d = this.T
    this.bb(0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, tex)

    // Option D / D2: slanted body silhouette shadow matching upper-left forest sun (zero extra 3D render!)
    if (USE_D) {
      const hUp = yt - gy
      const vFoot = win ? win.foot : BOX.up / H
      const u0 = m ? 1 : 0, u1 = m ? 0 : 1
      const tr = ctx._shTris
      if (USE_2) {
        // Follows jump/fall height; darker right at the feet (0.60), smoothly fading out toward head tip (0.06).
        const liftM = ctx.liftM || 0
        const airFade = clamp(1 - liftM / 2.2, 0.28, 1)
        const liftPx = liftM * k * ASP
        const ox = liftPx * 0.48
        const oy = -liftPx * 0.22
        const shH = hUp * 0.32 * (0.85 + 0.15 * airFade)
        const shear = hUp * 0.58
        const aFoot = 0.60 * airFade * dk
        const aTip = 0.06 * airFade * dk
        tr[0] = xl + ox; tr[1] = gy + oy; tr[2] = u0; tr[3] = vFoot; tr[4] = 0; tr[5] = 0; tr[6] = 0; tr[7] = aFoot
        tr[8] = xr + ox; tr[9] = gy + oy; tr[10] = u1; tr[11] = vFoot; tr[12] = 0; tr[13] = 0; tr[14] = 0; tr[15] = aFoot
        tr[16] = xl + ox + shear; tr[17] = gy + oy - shH; tr[18] = u0; tr[19] = 0; tr[20] = 0; tr[21] = 0; tr[22] = 0; tr[23] = aTip
        tr[24] = xr + ox + shear; tr[25] = gy + oy - shH; tr[26] = u1; tr[27] = 0; tr[28] = 0; tr[29] = 0; tr[30] = 0; tr[31] = aTip
      } else {
        const shA = 0.44 * dk
        const shH = hUp * 0.28
        const shear = hUp * 0.52
        tr[0] = gx - hw; tr[1] = gy; tr[2] = u0; tr[3] = vFoot; tr[4] = 0; tr[5] = 0; tr[6] = 0; tr[7] = shA
        tr[8] = gx + hw; tr[9] = gy; tr[10] = u1; tr[11] = vFoot; tr[12] = 0; tr[13] = 0; tr[14] = 0; tr[15] = shA
        tr[16] = gx - hw + shear; tr[17] = gy - shH; tr[18] = u0; tr[19] = 0; tr[20] = 0; tr[21] = 0; tr[22] = 0; tr[23] = shA
        tr[24] = gx + hw + shear; tr[25] = gy - shH; tr[26] = u1; tr[27] = 0; tr[28] = 0; tr[29] = 0; tr[30] = 0; tr[31] = shA
      }
      this.tris(tr, true)
    }

    this.quad(xl, yb, xr, yt, uv, ctx._colWhite)

    // Render Kenney CC0 WebP additive sprites on LOW mode (once per frame, right after last hero)
    if (pr.lowVfx && vfxImg && ctx._lastFxTick !== this.T && this.me?.i === 0) {
      ctx._lastFxTick = this.T
      const gl = this.gl
      let vtex = vfxTexMap.get(gl)
      if (!vtex) {
        vtex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, vtex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vfxImg)
        this.params(gl.LINEAR)
        vfxTexMap.set(gl, vtex)
      }
      this.bb(0)
      gl.bindTexture(gl.TEXTURE_2D, vtex)
      gl.blendFunc(gl.ONE, gl.ONE)
      const qtr = ctx._lowTris
      for (let i = 0; i < LOW_POOL_MAX; i++) {
        const p = lowFxPool[i]
        if (!p.active) continue
        const t = p.age / p.life
        if (t >= 1) { p.active = false; continue }
        const [sx, sy] = this.ground(p.x, p.z)
        const sk = this.K * this.proj(p.z)
        const rad = 180 * p.size * (0.8 + 0.45 * t) * sk
        const a = (1 - t) * (1 - t)
        const cy = sy + p.y * sk * ASP
        const fuv = KENNEY_UV[p.k] || KENNEY_UV.spark
        const u0 = p.flip ? fuv[2] : fuv[0], u1 = p.flip ? fuv[0] : fuv[2]
        const v0 = fuv[1], v1 = fuv[3]
        qtr[0] = sx - rad; qtr[1] = cy - rad * ASP; qtr[2] = u0; qtr[3] = v1; qtr[4] = p.r; qtr[5] = p.g; qtr[6] = p.b; qtr[7] = a
        qtr[8] = sx + rad; qtr[9] = cy - rad * ASP; qtr[10] = u1; qtr[11] = v1; qtr[12] = p.r; qtr[13] = p.g; qtr[14] = p.b; qtr[15] = a
        qtr[16] = sx - rad; qtr[17] = cy + rad * ASP; qtr[18] = u0; qtr[19] = v0; qtr[20] = p.r; qtr[21] = p.g; qtr[22] = p.b; qtr[23] = a
        qtr[24] = sx + rad; qtr[25] = cy + rad * ASP; qtr[26] = u1; qtr[27] = v0; qtr[28] = p.r; qtr[29] = p.g; qtr[30] = p.b; qtr[31] = a
        this.tris(qtr, true)
        p.age += 1
      }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
  },
})
