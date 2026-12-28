/* Puffling field motion on the 3D model: the root pose and the local bones, nothing copied by hand. The lab page
 * loads src/arcade-rig/enemies.js and puffling.js as classic scripts, so window.ArcadeEnemies.CLIPS.puff holds the
 * clips, keys, idles, lengths, hit frame and window.ArcadePuff.rig() the sprite rig (k, origin, mid).
 * Re-stated here, read from the field source: the whole of puffling.js act() and the leap mark timing
 * (stage.js signature / markTick / drive). The shared playback (clip sampler, root chain, art box) is in field-motion.js.
 *
 * Units: field frames, 60 per second. px2m = size x U: field rig 680 px = hero 2.26 m, Puffling size 0.5 (stage.js T.puff).
 * Enemy world travel (e.x) is in field px x U (size not applied).
 * Field 2D: x right, y down; rot and tum in degrees, clockwise on screen. The solver (enemies.js solve) uses
 * origin + MID above it for the tum pivot, scale sx/sq, py/drop negative = up.
 * Here: x = px (pushed back), y = -py (up), drop = -drop (up), rot / tum degrees, sx, sq, al opacity, fl ground flag,
 * plus x = forward travel in field px (the leap rush). The local names (jaw, head, rump, chest, eL, eR, cr, t0, t1,
 * pL, pR, hi in degrees, uL/uR/uH in art pixels of foot lift) go on the bones baked by rig_enemy.py. */

import { D, clamp, lerp, smooth, S, C, FPS, U, makeFull, sampleClip, softSpring, jigStep, makeApplyRoot, makePoseMap, makeRig } from './field-motion.js'
export { FPS, U, D, clamp, lerp, smooth, S, sampleClip } from './field-motion.js'

export const SIZE = 0.5 // stage.js T.puff.size
export const PX2M = SIZE * U // metres per pose pixel: px, py, drop, tum pivot (rig.mid)
export const applyRoot = makeApplyRoot(PX2M)
export const POSE_MAP = makePoseMap(PX2M)

/* stage.js signature(f) for Puffling: mk(X, z, 280, 0, { leap: 1, T: 88, roar: 36, hop: 560 }), reach = gap 250.
 * The rush lasts UP = 30 ticks (window.ArcadePuff.UP): mark ticks 0..57, rush 58..86, impact and landing at 87. */
const LEAP = { T: 88, roar: 36, hop: 560, reach: 250, frames: 124 }

export function clips() {
  const c = window.ArcadeEnemies?.CLIPS?.puff
  if (!c || !window.ArcadePuff?.rig) throw new Error('Puffling field scripts are not loaded: src/arcade-rig/enemies.js and puffling.js')
  return c
}

/** Rig + 2D card size in field metres (metres per art pixel = k * PX2M, origin at the ground line). */
export const rig = makeRig(PX2M, (img) => {
  if (!window.ArcadePuff?.rig) throw new Error('Puffling field scripts are not loaded: src/arcade-rig/enemies.js and puffling.js')
  return window.ArcadePuff.rig(img)
})

/* ---------- the local layers of puffling.js act() (jaw, ears, crest, tail, feet) ---------- */

/** puffling.js JIG: [how much the vertical speed counts, the forward speed, the top of the range]; the bottom is -0.7 of it. */
const JIG = { eL: [-0.85, 0.7, 40], eR: [-0.95, 0.8, 44], cr: [-0.4, 0.35, 20], t0: [-0.3, 0.2, 14], t1: [-0.5, 0.35, 24] }
/* The bones baked in puffling_rig.glb (rig_enemy.py + puffling/rig.json). Degrees about the model's own X axis,
 * clockwise on screen like the field art; "jaw" is the 0..1 open amount and uL/uR/uH lift a foot by that many art pixels. */
export const JAW_DEG = 34
export const BONE_DEG = ['head', 'rump', 'chest', 'eL', 'eR', 'cr', 't0', 't1', 'pL', 'pR', 'hi']
export const BONE_LIFT = { pL: 'uL', pR: 'uR', hi: 'uH' }
const LOCAL = [...BONE_DEG, 'jaw', ...Object.values(BONE_LIFT)]
const full = makeFull(LOCAL)
/** engine.js LIMP for the names this rig reads: only the head and chest are springy on a Puffling. */
const SOFT = ['chest', 'head']

/** Local field pose -> the bones baked in puffling_rig.glb. Clockwise on screen is -deg about the model's own X,
 *  the jaw opens the other way, and a foot lift moves that bone up by art pixels. */
export function poseBones(m, pose, artM) {
  for (const b of m.bones) {
    const n = b.o.name
    b.o.rotation.x = n === 'jaw' ? Math.min(1.15, Math.max(0, pose.jaw)) * JAW_DEG * D : -D * (pose[n] || 0)
    const lift = BONE_LIFT[n]
    if (lift) b.o.position.y = b.y + (pose[lift] || 0) * artM
  }
}

/** Walk (fur && f.w > 0.02): squash, hop arc, land; f.w ramps 0 -> 1 (lerp 0.2 a frame), one hop per 20 frames. */
function walkLayer(p, f) {
  const w = 1 - 0.8 ** f
  if (w <= 0.02) return p
  const u = (f / 20) % 1, a = clamp((u - 0.2) / 0.52, 0, 1), air = u > 0.2 && u < 0.72
  if (air) {
    const sa = S(Math.PI * a)
    p.py -= sa * 120 * w
    p.rot += lerp(13, -13, a) * w
    p.sq *= lerp(1, 1.09 - 0.05 * a, w); p.sx *= lerp(1, 0.96, w)
    p.pL += lerp(-24, 34, a) * w; p.pR += lerp(-30, 38, a) * w; p.hi += lerp(-34, 22, a) * w
    p.uL += 9 * sa * w; p.uR += 12 * sa * w
  } else {
    const c = (u <= 0.2 ? S(u / 0.2 * Math.PI) * 0.8 : 1 - smooth((u - 0.72) / 0.28)) * w
    p.sq *= lerp(1, 0.83, c); p.sx *= lerp(1, 1.08, c); p.head -= 5 * c
  }
  return p
}

/** Leap slam: mark m.t = f drives roar wind-up (f < 36) and crouch (36..57) from puffling.js act();
 *  drive() gives the rush 58..86 (x along lerp(x0, x1), py = -sin(pi k) * hop, k = q.t / UP); act() then sets
 *  rot, sq, sx in the air; at f = 87 it lands (f.land = 0) and the spring back runs to f = 122. Idle after. */
function leapLayer(p, f) {
  const T = LEAP.T, UP = window.ArcadePuff.UP, L = T - UP, r = LEAP.roar
  if (f < L) {
    if (f < r) { // roar wind-up: puff up, then pull back and shake
      const a = smooth(f / 9), b = smooth((f - 9) / 5) * (1 - smooth((f - r + 7) / 7)), sh = S(f * 2.4)
      p.sq *= 1 + 0.1 * a * (1 - b); p.sx *= 1 - 0.03 * a
      p.rot += 9 * a - 14 * b + sh * 1.5 * b
      p.px += 30 * a - 58 * b + sh * 5 * b
      p.head += 10 * a - 8 * b; p.jaw += Math.max(b, 0.12 * a) * (0.93 + 0.07 * sh)
      p.eL += 28 * b + sh * 3; p.eR += 36 * b - sh * 3; p.cr += 14 * b; p.t1 += sh * 12 * b
    } else { // crouch
      const c = smooth((f - r) / Math.max(6, (L - r) * 0.7)), w = S(f * 0.85) * c
      p.sq *= lerp(1, 0.7, c); p.sx *= lerp(1, 1.16, c)
      p.px += 34 * c; p.rot += w * 2.2
      p.eL += 30 * c; p.eR += 38 * c; p.cr += 12 * c; p.head += 9 * c; p.jaw += 0.22 * c
      p.rump += w * 7; p.hi += w * 8; p.t0 += w * 7; p.t1 += w * 12
      p.uL += Math.max(0, S(f * 0.42)) * 13 * c; p.uR += Math.max(0, -S(f * 0.42)) * 13 * c
    }
    return p
  }
  if (f < T - 1) { // in the air
    const k = (f - (L - 1)) / UP
    p.py -= S(Math.PI * k) * LEAP.hop
    p.rot += lerp(26, -26, smooth(k))
    p.sq *= 1 + 0.2 * (1 - smooth(k * 3)) + 0.1 * smooth(k * 4 - 3)
    p.sx *= 1 - 0.08 * (1 - smooth(k * 3))
    p.x = LEAP.reach * k
    p.jaw += smooth((k - 0.25) * 4)
    p.pL += lerp(-34, 48, smooth(k * 1.6)); p.pR += lerp(-38, 52, smooth(k * 1.6))
    p.hi += lerp(-46, 26, smooth(k * 1.4 - 0.3)); p.uL -= 10 * (1 - k); p.uR -= 10 * (1 - k); p.head += 8
    p.hiArt = p.hi // the jump tuck is the art's own bend, the crouch shake is not
    return p
  }
  const t = f - (T - 1); p.x = LEAP.reach // landed: squash spring, 36 frames
  if (t < 36) {
    const d = Math.exp(-t / 6) * C(t * 0.42)
    p.sq *= 1 - 0.42 * d; p.sx *= 1 + 0.24 * d
    p.head -= 10 * d; p.rump -= 6 * d; if (t < 3) p.jaw += 0.5
  }
  return p
}

/** puffling.js act(): hi = the hip of the hind leg (rig bone at art [214, 200], d [0, 1]). The 3D bone carries the
 *  whole lower back, so a spring that swings it past the art's own bend hyperextends the leg. The art value
 *  (clip key pose / the air tuck) always passes; the procedural layers may add at most HI_CAP degrees of it. */
const HI_CAP = 25
const capHi = (p) => { const art = p.hiArt || 0, lim = Math.max(HI_CAP, Math.abs(art)); p.hi = clamp(p.hi, art - lim, art + lim); return p }

/** Everything one tick of the field does before the springs that need the frame before it. */
function baseAt(name, t, set, layers, sp) {
  if (name === 'idle') return full({ ...set.idle(t), x: 0 })
  if (name === 'walk' || name === 'leap') {
    const p = full({ ...set.idle(t), al: 1, x: 0 })
    if (!layers) return p
    if (name === 'walk') return walkLayer(p, t)
    return capHi(leapLayer(p, t))
  }
  const c = set[name]
  if (!c?.keys) throw new Error(`no Puffling motion "${name}"`)
  const frame = Math.min(t + 1, c.len) // dead: stays on its last frame (108)
  const p = full({ ...sampleClip(set, name, frame, t), x: 0 })
  p.hiArt = p.hi
  if (c.soft) softSpring(p, c, t + 1, c.from || { ...set.idle(0), al: 1 }, sp, SOFT)
  clipLocal(p, name, t + 1)
  return capHi(p)
}

/** The rest of puffling.js act() for a clip: the mouth stays open while it flies, the limp swing of a body
 *  that has no bones left, and the last twitch before getting up. */
function clipLocal(p, name, T) {
  const flung = name === 'air' || name === 'air2' || name === 'crash'
  if (flung || name === 'launch') p.jaw = Math.max(p.jaw || 0, 0.6)
  const limp = flung ? 1 : name === 'down' ? (T < 66 ? Math.exp(-T / 16) + 0.06 : 0) : name === 'dead' ? Math.exp(-T / 16) : 0
  if (limp > 0.03) {
    const w = T * 0.36
    p.pL += S(w) * 40 * limp; p.pR += S(w + 2) * 44 * limp; p.hi += S(w + 4) * 34 * limp
    p.uL += S(w + 1) * 8 * limp; p.uR += S(w + 3) * 8 * limp; p.uH += S(w + 5) * 8 * limp
    p.head += S(w * 0.7) * 7 * limp; p.eL += S(w * 0.8) * 16 * limp; p.eR += S(w * 0.8 + 1) * 16 * limp
    p.t1 += S(w * 0.6) * 24 * limp
  }
  if (name === 'down' && T > 94 && T < 120) {
    const a = S((T - 94) / 26 * Math.PI), w = S(T * 1.5) * a
    p.head += w * 13; p.chest -= w * 4; p.rot += w * 2
    p.eL += w * 22; p.eR += w * 22; p.cr += w * 14; p.t1 -= w * 30
  }
}

/** The pose at tick F the way the field runs it: every tick from the start, because the springs keep state.
 *  Idle and walk loop, so only the last two seconds are replayed. */
function simulate(name, F, { layers = true, set = clips() } = {}) {
  const c = set[name], timed = !!c?.keys
  const jig = { eL: [0, 0], eR: [0, 0], cr: [0, 0], t0: [0, 0], t1: [0, 0] }, sp = {}
  let y0 = null, x0 = null, p = null
  for (let t = (timed || name === 'leap') ? 0 : Math.max(0, F - 120); t <= F; t++) {
    p = baseAt(name, t, set, layers, sp)
    if (layers) jigStep(p, jig, JIG, y0, x0)
    y0 = (p.py || 0) + (p.drop || 0); x0 = (p.x || 0) - (p.px || 0)
  }
  return p
}

/** Root pose + travel + local bones for a motion at field frame `f` (float; tick 0 = the frame it starts,
 *  clip frame = f + 1). Between two ticks the field pose is lerped, so the springs stay smooth. */
export function evaluate(name, f, opts = {}) {
  f = Math.max(0, f)
  const i = Math.floor(f), k = f - i
  const a = simulate(name, i, opts)
  if (k < 1e-6) return a
  const b = simulate(name, i + 1, opts), out = {}
  for (const n in a) out[n] = lerp(a[n], n in b ? b[n] : a[n], k)
  return out
}

/** Motion buttons, in field life order. Lengths come from the field clips. */
export function motionList(set = clips()) {
  const hit = window.ArcadeEnemies.HIT
  return [
    { key: 'idle', label: 'Idle', loop: true },
    { key: 'spawn', label: 'Spawn', len: set.spawn.len },
    { key: 'walk', label: 'Walk hop', loop: true },
    { key: 'atk', label: 'Attack', len: set.atk.len, hit },
    { key: 'leap', label: 'Leap slam', len: LEAP.frames, hit: LEAP.T - 1 },
    { key: 'hit', label: 'Hit', len: set.hit.len },
    { key: 'launch', label: 'Launch', len: set.launch.len },
    { key: 'air', label: 'Air', len: set.air.len },
    { key: 'air2', label: 'Air 2', len: set.air2.len },
    { key: 'crash', label: 'Crash', len: set.crash.len },
    { key: 'down', label: 'Down + get up', len: set.down.len },
    { key: 'dead', label: 'Dead', len: set.dead.len, hold: true },
  ]
}
/* Play all: field life order, holding dead at its last frame. air / air2 / crash stop after 96 frames: their real
 * length (401 / 401 / 300) is mostly the slow drift back to idle. [name, frames to show] */
export const PLAY_ALL = [['spawn'], ['idle', 90], ['walk', 60], ['atk'], ['leap'], ['hit'], ['launch'], ['air', 96], ['air2', 96], ['crash', 96], ['down'], ['dead']]
