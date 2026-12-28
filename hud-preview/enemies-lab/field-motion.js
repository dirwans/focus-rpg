/* The field playback every enemy shares: the clip sampler (engine.js enemyTick), the root pose chain, the sprite
 * art box and the soft spring. Metres per pose pixel, the rig and the local pose names differ per enemy, so each
 * enemy module is built from these makers (puffling-motion.js = Puffling, hopper-motion.js = Moss Hopper).
 *
 * Units: 60 field frames a second. The field rig stands 680 px = hero 2.26 m, so U = metres per field pixel and
 * px2m = size x U = metres per pose pixel. Field 2D: x right, y down, degrees clockwise on screen; here that is
 * -deg about the model's own lateral axis. The 3D model faces +Z, so art +x (screen right) is its back = -Z. */

export const D = Math.PI / 180, S = Math.sin, C = Math.cos
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) } // arcade-rig ease()

export const FPS = 60, HERO_PX = 680, HERO_M = 2.26
export const U = HERO_M / HERO_PX // metres per field pixel: world travel

/** engine.js EASE */
export const EASE = { lin: (t) => t, in: (t) => t * t, in3: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, io: (t) => t * t * (3 - 2 * t) }

export const DEF = (n) => (n === 'al' || n === 'sq' || n === 'sx' ? 1 : 0)

const ROOT_KEYS = ['al', 'sq', 'sx', 'px', 'py', 'drop', 'rot', 'tum', 'fl', 'x']

/** Puffs the pose out with every name this enemy's rig reads, so the procedural layers can add to them. */
export const makeFull = (local) => (p) => {
  for (const n of ROOT_KEYS) p[n] = p[n] ?? DEF(n)
  for (const n of local) p[n] = p[n] ?? 0
  return p
}

/** One clip at field frame `frame` (1..len), the way engine.js enemyTick plays it: every param lerps from the
 *  previous key pose (the clip start = c.from, else the idle pose with al 1) to the next key pose; a param the
 *  target key does not name falls back to its default (0; al, sq, sx to 1); the last key of a clip without end
 *  (isIdle) blends to idle(idleT) with al 1. tum 360 -> 0 is the same angle: held, not spun back. */
export function sampleClip(set, name, frame, idleT = 0) {
  const c = set[name], idle = { ...set.idle(idleT), al: 1 }
  let a = c.from || { ...set.idle(0), al: 1 }, f0 = 0, out = null
  for (const [kf, b, ez] of c.keys) {
    const toIdle = kf === c.len && !c.end, to = toIdle ? idle : b
    if (frame <= kf) {
      const k = EASE[ez](clamp((frame - f0) / (kf - f0 || 1), 0, 1))
      out = {}
      const put = (n, from, target) => {
        const tv = n === 'al' && toIdle ? 1 : (target ?? DEF(n))
        out[n] = n === 'tum' && Math.abs(tv - from) > 300 ? from : lerp(from, tv, k)
      }
      for (const n in a) put(n, a[n] ?? DEF(n), to[n])
      for (const n in to) if (!(n in a)) put(n, DEF(n), to[n])
      if (toIdle && !('al' in a) && !('al' in to)) out.al = 1
      break
    }
    f0 = kf; a = to
  }
  if (!out) { out = {}; for (const n in a) out[n] = a[n] }
  return out
}

/** engine.js enemyTick: while a clip is soft, the names the field's LIMP regex matches chase the key pose with a
 *  spring of their own, so a limp body settles instead of snapping. `names` is the enemy's own LIMP subset. */
export function softSpring(p, c, f, from, sp, names) {
  const w = clamp((c.soft + 14 - f) / 14, 0, 1)
  for (const n of names) {
    if (!(n in p)) continue
    const s = sp[n] ||= { x: from[n] || 0, v: 0 }
    s.v = (s.v + (p[n] - s.x) * 0.16) * 0.74; s.x += s.v
    p[n] = lerp(p[n], s.x, w)
  }
}

/** The end of act() for every enemy: the loose parts lag the body with a spring of their own.
 *  vy = how fast the body goes up (pose px a frame), vx = how fast it goes forward. */
export function jigStep(p, jig, table, y0, x0) {
  const vy = y0 == null ? 0 : (p.py || 0) + (p.drop || 0) - y0
  const vx = x0 == null ? 0 : (p.x || 0) - (p.px || 0) - x0
  for (const n in table) {
    const [a, b, cap] = table[n], s = jig[n]
    s[1] = (s[1] + (clamp(vy * a + vx * b, -0.7 * cap, cap) - s[0]) * 0.17) * 0.74
    s[0] += s[1]; p[n] = (p[n] || 0) + s[0]
  }
}

/** Field root pose (pose px, degrees) -> metres, degrees. */
export const makePoseMap = (px2m) => (p) => ({ x: (p.px ?? 0) * px2m, y: -(p.py ?? 0) * px2m, drop: -(p.drop ?? 0) * px2m, rot: p.rot ?? 0, tum: p.tum ?? 0, sx: p.sx ?? 1, sy: p.sq ?? 1, al: p.al ?? 1, fl: p.fl ?? 0 })

/** Puts the pose on an actor chain mover > facing > body > piv > inner > off > sq > mesh (enemies-lab.js actor()).
 *  axis 'x': 3D model, its facing group holds the yaw and the model looks along +Z (tum/rot about local X).
 *  axis 'z': 2D card facing the camera (tum/rot about local Z, like the field canvas).
 *  mir +1 = faces like the field sprite (left), -1 = mirrored. forward = world direction the enemy faces,
 *  travel = metres along it (field e.x). Degrees clockwise on screen -> -deg about the lateral axis (-deg * mir).
 *  tum turns about (0, mid, 0), rot about the origin (the chain inner brings it back from mid).
 *  The fl ground clamp and opacity are applied by the lab after this call. */
export const makeApplyRoot = (px2m) => {
  const POSE_MAP = makePoseMap(px2m)
  return (a, p, { axis = 'x', mir = 1, home = [0, 0, 0], forward = [-1, 0, 0], travel = 0, mid = 0 } = {}) => {
    const o = POSE_MAP(p), deg = -mir * D
    a.mover.position.set(home[0] + forward[0] * travel, home[1], home[2] + forward[2] * travel)
    a.body.position.y = o.drop; a.body.rotation.set(0, 0, 0); a.body.scale.set(1, 1, 1)
    a.piv.position.set(0, mid, 0); a.inner.position.set(0, -mid, 0)
    a.piv.rotation.set(0, 0, 0); a.inner.rotation.set(0, 0, 0)
    if (axis === 'x') {
      a.piv.rotation.x = deg * o.tum; a.inner.rotation.x = deg * o.rot
      a.off.position.set(0, o.y, -o.x); a.sq.scale.set(o.sx, o.sy, o.sx) // px: back along the body = local -Z
    } else {
      a.piv.rotation.z = deg * o.tum; a.inner.rotation.z = deg * o.rot
      a.off.position.set(mir * o.x, o.y, 0); a.sq.scale.set(o.sx * mir, o.sy, 1)
    }
  }
}

/** The sprite rig in field metres: metres per art pixel = k * px2m, the ground line under origin[1]. */
export const makeRig = (px2m, read) => (img) => {
  const r = read(img), m = r.k * px2m
  return { ...r, midM: r.mid * px2m, art: { width: r.W * m, height: r.H * m, bottom: (r.origin[1] - r.H) * m } }
}

/* ---------- shared by the enemies whose act() is replayed tick by tick (hopper-motion.js, leafboar-motion.js) ---------- */

/** atan2 and acos give absolute directions, so a leg that folds past its own rest reads a deviation over 180 deg.
 *  A bone turn of 380 deg is the same pose as 20 deg; wrapping keeps the frames between two ticks on the short way. */
export const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))

export const addFoot = (p, n, x, y, a = 0) => { p[n + 'x'] = (p[n + 'x'] || 0) + x; p[n + 'y'] = (p[n + 'y'] || 0) + y; p[n + 'a'] = (p[n + 'a'] || 0) + a }

/** The clips every enemy has in CLIPS, played once; every other motion runs from act(). */
export const CLIPPED = ['spawn', 'atk', 'hit', 'launch', 'air', 'air2', 'crash', 'down', 'dead']

/** The field's jaw: jw 0..1 opens it by `deg`. */
export const jawTurn = (jw, deg) => -Math.min(1.15, Math.max(0, jw || 0)) * deg * D

/** The stage and the enemy the way engine.js holds them, with only what act() reads. clipPose(t) is enemyTick: the
 *  clip key pose, then the soft spring for the limp parts (`soft` = the enemy's own LIMP names). */
export function makeActor(name, set, { size, full, soft, foe }) {
  const e = { pose: {}, clip: CLIPPED.includes(name) ? name : null, t: 0, x: 0, y: 0, air: 0, down: 0, vx: 0, vy: 0 }
  const st = { T: 0, idle: 0, dir: 1, marks: [], slashes: [], gusts: [], shake: 0, leaf() {}, dust() {}, say() {}, fx2w: (x) => x }
  const f = { e, ph: 0, size, face: 1, w: 0, vx: 0, dead: name === 'dead', asleep: false, rush: null, land: null, ...foe }
  const c = e.clip ? set[e.clip] : null, sp = {}, from = c?.from || { ...set.idle(0), al: 1 }
  const clipPose = (t) => {
    if (!c) return full({ ...set.idle(t + f.ph) })
    const frame = Math.min(t + 1, c.len) // dead: holds its last frame
    e.t = frame
    const p = full({ ...sampleClip(set, e.clip, frame, t + f.ph) })
    if (c.soft) softSpring(p, c, frame, from, sp, soft)
    return p
  }
  return { e, st, f, clipPose }
}

/** stage.js drive(f): the wind-up shiver, then the run (or the hop) from x0 to x1. */
export function driveRush(f) {
  const q = f.rush, e = f.e
  q.t++; f.w = 0
  if (q.t <= 0) { e.pose.sq = 0.92; e.pose.rot = S(q.t * 0.9) * 1.6; f.w = 0.5; return }
  const k = clamp(q.t / q.T, 0, 1), s = q.hop ? k : k * k * (3 - 2 * k)
  e.x = lerp(q.x0, q.x1, s)
  e.pose.py = q.hop ? -S(Math.PI * k) * q.hop : -Math.abs(S(q.t * 0.5)) * 30
  e.pose.rot = q.hop ? lerp(14, -14, k) : -7
  if (k >= 1) { f.rush = null; e.y = 0 }
}

/** The pose at field frame `f` (float) the way the field runs it: tick by tick from the start, because the springs, the
 *  gait phase, the mark countdown and the rush keep state. The run is kept between calls, so playing on costs one tick
 *  a frame however long a loop lasts; asking for an earlier frame starts over. Between two ticks the pose is lerped, so
 *  the springs stay smooth. world(name, set, opts) -> { tick(t, layers) }, clips() = the enemy's CLIPS. */
export const makeEvaluate = (world, clips) => {
  let run = null
  const at = (name, F, { layers = true, set = clips(), ...opts }) => {
    const key = JSON.stringify([name, !!layers, opts])
    if (!run || run.key !== key || run.set !== set || F < run.t - 1) run = { key, set, w: world(name, set, opts), t: -1, cur: null, prev: null }
    while (run.t < F) { run.prev = run.cur; run.cur = run.w.tick(++run.t, layers) }
    return F === run.t ? run.cur : run.prev
  }
  return (name, f, opts = {}) => {
    f = Math.max(0, f)
    const i = Math.floor(f), k = f - i, a = at(name, i, opts)
    if (k < 1e-6) return { ...a }
    const b = at(name, i + 1, opts), out = {}
    for (const n in a) out[n] = lerp(a[n], n in b ? b[n] : a[n], k)
    return out
  }
}

/** Motion buttons in field life order; `own` = the enemy's signature motions, after the basic attack. */
export const makeMotionList = (set, { walk, atk, hit, own }) => [
  { key: 'idle', label: 'Idle', loop: true },
  { key: 'spawn', label: 'Spawn', len: set.spawn.len },
  { key: 'walk', label: walk, loop: true },
  { key: 'atk', label: atk, len: set.atk.len, hit },
  ...own,
  { key: 'hit', label: 'Hit', len: set.hit.len },
  { key: 'launch', label: 'Launch', len: set.launch.len },
  { key: 'air', label: 'Air', len: set.air.len },
  { key: 'air2', label: 'Air 2', len: set.air2.len },
  { key: 'crash', label: 'Crash', len: set.crash.len },
  { key: 'down', label: 'Down + get up', len: set.down.len },
  { key: 'dead', label: 'Dead', len: set.dead.len, hold: true },
]
/** Play all: [name, frames to show]. air / air2 / crash / down stop early: their real length is mostly the slow
 *  drift back to idle. */
export const makePlayAll = (own) => [['spawn'], ['idle', 90], ['walk', 90], ['atk'], ...own.map((n) => [n]), ['hit'], ['launch'], ['air', 96], ['air2', 96], ['crash', 96], ['down', 126], ['dead']]
