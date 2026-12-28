/* Moss Hopper field motion on the 3D model, read from src/arcade-rig/hopper.js. The lab page loads that file and
 * stage.js's numbers as classic scripts, so window.ArcadeEnemies.CLIPS.hopper holds the clips and their key poses.
 * Re-stated here: the whole of hopper.js act() (the threat stand, the claw combo, the leap, the six leg gait, the
 * idle micro behaviours, the landing spring, the limp flailing, the antenna springs) plus the leg part of solve(),
 * whose two bone IK gives the thigh and shin angles the 20 bones of hopper_rig.glb carry.
 *
 * Units: field frames, 60 a second. px2m = size x U (stage.js T.hopper.size 0.66). Art pixels -> metres needs the
 * sprite scale K too: artM = K * PX2M.
 * Field art plane: x right, y down, the creature faces left. Here the model faces +Z, so art +x is its back (-Z)
 * and art +y is down (-Y); a clockwise turn on screen is -rad about the bone's own X.
 * Pose names: root px, py, drop, rot, tum, sx, sq, al, fl and x (forward travel, field px); body bx, by (pan),
 * rear, ab, head, jw (0..1 mandible), wg/wf (the leaf wings, no bones yet), aN/aF (the feelers, degrees); six legs
 * id = n3 n2 n1 (its left, the field's near side) and f3 f2 f1 (its right): id+x, id+y move the ankle target,
 * id+a twists the tarsus, id+b blends the target from the world back to the body, plus cu (tuck) and loose. */

import { D, clamp, lerp, smooth, S, C, U, wrap, addFoot, jawTurn, makeFull, makeApplyRoot, makeRig, makeActor, driveRush, makeEvaluate, makeMotionList, makePlayAll } from './field-motion.js'
export { FPS, U } from './field-motion.js'

export const SIZE = 0.66 // stage.js T.hopper.size
export const PX2M = SIZE * U // metres per pose pixel
export const applyRoot = makeApplyRoot(PX2M)

/* hopper.js: sprite scale, ground origin, tumble pivot, the hip pivot everything rears about, the rush length. */
const K = 0.64, O = [400, 806], MID = 235, RP = [560, 600], UP = 30, HIT = 24, SP = 6.4

/** The rig the field draws with (hopper.js build def). The 2D card is the assembled rest sprite, trimmed so its
 *  bottom edge is the feet, so the ground line sits at its own bottom instead of at O[1]. */
export const rig = makeRig(PX2M, (img) => ({ k: K, origin: [O[0], img.height], mid: MID, W: img.width, H: img.height }))

export function clips() {
  const c = window.ArcadeEnemies?.CLIPS?.hopper
  if (!c) throw new Error('Hopper field scripts are not loaded: src/arcade-rig/enemies.js and hopper.js')
  return c
}

/* ---------- the six legs: hopper.js ART / LEGS, joint points in source sprite pixels ---------- */

const ART = { 1: { h: [355, 535], k: [280, 463], a: [210, 762] }, 2: { h: [408, 560], k: [491, 466], a: [545, 742] }, 3: { h: [545, 500], k: [752, 172], a: [705, 706] } }
const LEGS = { f3: { n: 3, h: [452, 380], a: [585, 655] }, f2: { n: 2, h: [440, 560], a: [455, 690] }, f1: { n: 1, h: [262, 520], a: [96, 716] }, n3: { n: 3 }, n2: { n: 2 }, n1: { n: 1 } }
const LEG_IDS = Object.keys(LEGS)
for (const l of Object.values(LEGS)) {
  const r = l.art = ART[l.n] // the far legs borrow the near leg's art
  l.h ||= r.h; l.a ||= r.a
  l.l1 = Math.hypot(r.k[0] - r.h[0], r.k[1] - r.h[1])
  l.l2 = Math.hypot(r.a[0] - r.k[0], r.a[1] - r.k[1])
  l.sg = Math.sign((r.a[0] - r.h[0]) * (r.k[1] - r.h[1]) - (r.a[1] - r.h[1]) * (r.k[0] - r.h[0]))
  l.u1 = Math.atan2(r.k[1] - r.h[1], r.k[0] - r.h[0])
  l.u2 = Math.atan2(r.a[1] - r.k[1], r.a[0] - r.k[0])
}

/** solve(): where the ankle ends up and how much thigh and shin turn to get there, as radians off each leg's own
 *  rest. The thigh loses `rear`, because the hips bone already carries it; the shin is a child of the thigh. */
function legAngles(p) {
  const bx = p.bx || 0, by = p.by || 0, pxK = (p.px || 0) / K
  const rearA = (p.rear || 0) * D, cR = C(rearA), sR = S(rearA)
  const cu = p.cu || 0, loose = p.loose || 0, out = {}
  for (const id of LEG_IDS) {
    const l = LEGS[id], b = clamp((p[id + 'b'] || 0) + loose, 0, 1)
    const hrx = l.h[0] - RP[0], hry = l.h[1] - RP[1]
    const Hx = RP[0] + hrx * cR - hry * sR + bx, Hy = RP[1] + hrx * sR + hry * cR + by
    const restX = lerp(l.a[0], l.h[0] - 40 + (l.n - 1) * 30, cu), restY = lerp(l.a[1], l.h[1] + 170, cu)
    const gx = restX + (p[id + 'x'] || 0) - pxK, gy = restY + (p[id + 'y'] || 0)
    const frx = restX + (p[id + 'x'] || 0) - RP[0], fry = restY + (p[id + 'y'] || 0) - RP[1]
    const Ax = lerp(gx, RP[0] + frx * cR - fry * sR + bx, b), Ay = lerp(gy, RP[1] + frx * sR + fry * cR + by, b)
    const dx = Ax - Hx, dy = Ay - Hy, d0 = Math.hypot(dx, dy), st = clamp(d0 / ((l.l1 + l.l2) * 0.99), 1, 1.13)
    const L1 = l.l1 * st, L2 = l.l2 * st, d = clamp(d0, Math.abs(L1 - L2) + 6, (L1 + L2) * 0.995), base = Math.atan2(dy, dx)
    const ka = base + l.sg * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
    const Nx = Hx + C(ka) * L1, Ny = Hy + S(ka) * L1 // the knee, and from it the shin's turn toward the ankle
    const a2 = Math.atan2(Hy + S(base) * d - Ny, Hx + C(base) * d - Nx) - l.u2
    const fa = -wrap(a2) * (1 - b * 0.75) + (p[id + 'a'] || 0) * D // the tarsus stays flat unless the pose twists it
    out[id] = { u: wrap(ka - l.u1 - rearA), l: wrap(a2 - (ka - l.u1) + fa * FOOT) }
  }
  return out
}
/** The rig has one bone per shin, and the field turns only the part past the ankle by fa: share it out. */
const FOOT = 0.5

/* ---------- pose names this rig reads ---------- */

const BODY = ['bx', 'by', 'rear', 'ab', 'head', 'jw', 'wg', 'wf', 'aN', 'aF', 'cu', 'loose']
const LOCAL = [...BODY, ...LEG_IDS.flatMap((id) => [id + 'x', id + 'y', id + 'a', id + 'b'])]
const full = makeFull(LOCAL)
const SOFT = ['head'] // engine.js LIMP against the hopper pose names: only the head is springy

export const JAW_DEG = 34 // hopper.js: the two mandibles part, each to its own side (the far one 0.8 as far)

/** Local field pose -> the bones baked in hopper_rig.glb (rig_enemy.py + hopper/rig.json). */
export function poseBones(m, pose, artM) {
  const legs = legAngles(pose)
  for (const b of m.bones) {
    const n = b.o.name, leg = n.length === 3 ? legs[n.slice(0, 2)] : null
    let ang = 0
    if (n === 'jawL' || n === 'jawR') { // part sideways, and swing forward so it reads from the side too
      const turn = jawTurn(pose.jw, n === 'jawL' ? JAW_DEG : JAW_DEG * 0.8)
      b.o.rotation.set(-turn, 0, n === 'jawL' ? turn : -turn)
      continue
    }
    if (n === 'wN' || n === 'wF') { // hopper.js: angle 24 -> -52 and size with wg, flutter wf; hidden when shut
      const near = n === 'wN', side = near ? 1 : -1, wg = pose.wg || 0, on = wg > 0.03
      const lift = -(24 - 76 * wg + (near ? 6 : -13) * wg + (pose.wf || 0) * side) * D
      b.o.rotation.order = 'YXZ'
      b.o.rotation.set(lift, -side * (14 + 30 * wg) * D, -side * 25 * wg * D)
      b.o.scale.set(on ? 1 : 0, on ? (0.2 + 0.95 * wg) / 1.15 : 0, on ? (0.75 + 0.37 * wg) / 1.12 : 0)
      continue
    }
    if (n === 'hips') ang = (pose.rear || 0) * D
    else if (n === 'abdomen') ang = (pose.ab || 0) * D
    else if (n === 'head') ang = (pose.head || 0) * D
    else if (n === 'aN' || n === 'aF') ang = (pose[n] || 0) * D
    else if (leg) ang = n[2] === 'u' ? leg.u : leg.l
    b.o.rotation.x = -ang
    if (n === 'hips') { // the body pan: art +x is its back, art +y is down
      b.o.position.set(b.b0[0], b.b0[1] - (pose.by || 0) * artM, b.b0[2] - (pose.bx || 0) * artM)
    }
  }
}

/* ---------- the field scenario around act(): marks, the rush, the trot toward the hero ---------- */

/* stage.js signature(f) for the hopper, both halves of f.alt. Claws: n = 3 (5 enraged) marks at T = 66 + i*13,
 * +7 on the last one which is also "both", plus f.rush {t: -55, T: 11, claw: 1} over the last 440 px of the gap.
 * Leaps: 3 marks at T = 62 + i*42, hop 560 + i*50, spaced st = clamp(|X - fx| / 2, 500, 760); markTick turns each
 * into f.rush {t: 0, T: 30, hop, x1: m.x + 150}, so the creature lands 150 px short of the mark and drives itself
 * with drive() (py = -sin(pi k) * hop, rot 14 -> -14) while act() runs its q.hop branch. */
const CLAW = { n: 3, T: (i, n) => 66 + i * 13 + (i === n - 1 ? 7 : 0), frames: 118 }
const LEAP = { n: 3, T: (i) => 62 + i * 42, hop: (i) => 560 + i * 50, st: 500, short: 150, frames: 100 }

function world(name, set) {
  const { e, st, f, clipPose } = makeActor(name, set, { size: SIZE, full, soft: SOFT, foe: { culprit: false, after: 0, done: [] } })
  if (name === 'claw') {
    for (let i = 0; i < CLAW.n; i++) st.marks.push({ x: -900, z: 0, r: 250, t: 0, T: CLAW.T(i, CLAW.n), f, claw: 1, i, hide: i > 0, both: i === CLAW.n - 1, dmg: i === CLAW.n - 1 ? 0.8 : 0.4 })
    f.rush = { x0: 0, x1: -460, z0: 0, z1: -40, t: -56, T: 11, claw: 1 } // sd = -1: x1 = X - sd * 440. One below the field's -55: foeMind drives the rush at the start of the next tick.
  }
  if (name === 'leap') for (let i = 0; i < LEAP.n; i++) st.marks.push({ x: -LEAP.st * (i + 1), z: 0, r: 240, t: 0, T: LEAP.T(i), hop: LEAP.hop(i), way: -1, f, leap: 1 })
  /** stage.js markTick: the countdown, and the rush it hands to drive(). */
  function markTick() {
    for (const m of st.marks) {
      m.t++
      if (m.leap && m.t === m.T - UP && !f.rush) f.rush = { x0: e.x, x1: m.x - m.way * LEAP.short, z0: 0, z1: 0, t: 0, T: 30, hop: m.hop, way: m.way }
    }
    st.marks = st.marks.filter((m) => m.t < m.T + 1)
  }
  /** stage.js drive(f) for the rush, then foeMind(f) for the trot. act() reads f.vx back out of e.x. */
  function mind() {
    if (f.rush) return driveRush(f)
    if (name === 'walk') { // foeMind: v = sp * step, and act() sets f.step to 1.32 while stepping, 0.05 while pausing
      e.x -= SP * (f.step ?? 1)
      f.w = lerp(f.w, 1, 0.2)
    }
  }
  return {
    tick(t, layers) { // stage.js tick(): foeBody (enemyTick: clip pose + soft spring) -> foeMind (drive, the trot) -> act -> markTick
      st.T = t; st.idle = t
      const p = (e.pose = clipPose(t))
      if (layers) { mind(); act(st, f); markTick() }
      p.x = name === 'walk' ? 0 : -e.x // the workshop shows the leap and the claw dash, the trot stays framed
      return p
    },
  }
}

export const evaluate = makeEvaluate(world, clips)

/** `claw` and `leap` are the two halves of the signature attack. */
export const motionList = (set = clips()) => makeMotionList(set, { walk: 'Six leg trot', atk: 'Claw swipe', hit: HIT, own: [
  { key: 'claw', label: 'Claw combo', len: CLAW.frames, hit: CLAW.T(0, CLAW.n) },
  { key: 'leap', label: 'Signature leap', len: LEAP.frames, hit: LEAP.T(0) },
] })
export const PLAY_ALL = makePlayAll(['claw', 'leap'])

/* ---------- hopper.js act(), the layers that add to the clip key pose ---------- */

const COCK = [168, 300, 62]
const SWING = [[-16, ...COCK], [-7, 226, 268, 80], [-3, -20, 330, 20], [0, -78, 470, -8], [3, -22, 640, -30], [7, 78, 668, -20], [15, ...COCK]]
const _trk = [0, 0, 0]
const _claws = []
const _LEG_ORDER = ['f3', 'f2', 'f1', 'n3', 'n2', 'n1']
const _GAIT = [['n1', 0, 1, 58], ['f2', 0.06, 1, 40], ['n3', 0.03, 0.8, 40], ['f1', 0.5, 1, 58], ['n2', 0.55, 1, 40], ['f3', 0.53, 0.8, 40]]
const setArm = (p, id, g, w) => { const a = LEGS[id].a; p[id + 'b'] = w; p[id + 'x'] = lerp(p[id + 'x'] || 0, g[0] - a[0] - (id === 'f1' ? 46 : 0), w); p[id + 'y'] = lerp(p[id + 'y'] || 0, g[1] - a[1], w); p[id + 'a'] = lerp(p[id + 'a'] || 0, g[2], w) }
const arm = (p, id, g, w) => setArm(p, id, g, w)
/** The claw path: [u, x, y, angle] key frames, u = frames from the moment it bites. */
function trackInto(u, K0, out) {
  if (u <= K0[0][0]) { out[0] = K0[0][1]; out[1] = K0[0][2]; out[2] = K0[0][3]; return out }
  for (let i = 1; i < K0.length; i++) if (u <= K0[i][0]) {
    const a = K0[i - 1], b = K0[i], t = (u - a[0]) / (b[0] - a[0]), e = i === 3 || i === 2 ? t : smooth(t)
    out[0] = lerp(a[1], b[1], e); out[1] = lerp(a[2], b[2], e); out[2] = lerp(a[3], b[3], e); return out
  }
  const last = K0[K0.length - 1]; out[0] = last[1]; out[1] = last[2]; out[2] = last[3]; return out
}
function act(st, f) {
  const e = f.e, p = e.pose, cul = f.culprit, X0 = st.fx2w(e.x), T = e.t, z = f.size
  const to = -(f.face ?? 1) * st.dir, stand = !e.clip && !e.air && !e.down
  let hasM = false, leap = null; _claws.length = 0
  if (!f.dead) {
    for (const m of st.marks) {
      if (m.f !== f) continue
      hasM = true
      if (m.claw) _claws.push(m)
      if (!leap && m.leap && m.t >= 0 && m.t < m.T - UP) leap = m
    }
  }
  const q = f.rush; p.rot = f.dead ? p.rot : 0
  if (f.asleep) { p.by = (p.by || 0) + 62; p.head = (p.head || 0) - 10; p.ab = (p.ab || 0) - 6; p.aN = (p.aN || 0) - 26; p.aF = (p.aF || 0) - 30 }
  else if (_claws.length || f.after > 0) { // 1. stand tall and shake, 2. claw in turn, body following, 3. pull back
    const n = _claws[0], t = n ? n.t : 99, a = smooth(t / 12), lunge = n && n.i === 0 ? smooth((n.t - n.T + 11) / 11) : 1
    const hold = a * (1 - lunge), sh = S(t * 1.9) * hold, sw = S((t - 10) * 0.2) * hold
    f.after = n ? 12 : f.after - 1
    const out = n ? 1 : f.after / 12
    p.rear = (p.rear || 0) + 27 * hold + sw * 7 + 5 * lunge * out
    p.bx = (p.bx || 0) + 26 * hold + sw * 40
    p.by = (p.by || 0) - 10 * hold + Math.abs(sw) * 26 + 14 * lunge * out
    p.head = (p.head || 0) - 16 * hold + sh * 2 - sw * 11
    p.ab = (p.ab || 0) + 12 * hold + sh * 3 - sw * 7
    p.jw = (p.jw || 0) + hold * (0.75 + 0.25 * S(t * 0.7)) + lunge * out * 0.8
    p.wg = (p.wg || 0) + hold; p.wf = (p.wf || 0) + sh * 9
    p.aN = (p.aN || 0) - 22 * hold; p.aF = (p.aF || 0) - 26 * hold
    p.py = 0; p.sq = 1
    /** how close the next strike of this side is, in frames (negative = already past) */
    const near = (o) => {
      let b = 99
      for (const m of _claws) if ((m.i % 2 === (o ? 1 : 0)) || m.both) { const u = st.T - m.at; if (Math.abs(u) < Math.abs(b)) b = u }
      for (const m of f.done || []) if ((m.i % 2 === (o ? 1 : 0)) || m.both) { const u = st.T - m.at; if (Math.abs(u) < Math.abs(b)) b = u }
      return b
    }
    for (let o = 0; o < 2; o++) {
      const u = near(o), fan = S((t - 10) * 0.2 + (o ? 2.2 : 0.4)) * hold
      const g = Math.abs(u) < 16 ? trackInto(u, SWING, _trk) : COCK
      arm(p, o ? 'f1' : 'n1', [g[0] + hold * (o ? -150 : -60) + sh * 9 - fan * 62, g[1] - hold * (o ? 10 : 130) + fan * 54, g[2] - hold * 30 - fan * 26], n ? a : out)
    }
    let gap = Infinity
    for (const m of _claws) gap = Math.min(gap, Math.abs(m.T - m.t))
    if (hold > 0.3 && _claws.length) {
      for (let o = 0; o < 2; o++) { const v = Math.max(0, S((t - 10) * 0.2 + (o ? 3.14 : 0))) * hold; addFoot(p, o ? 'f2' : 'n2', -34 * v, -46 * v, 14 * v) }
    }
    if (n && lunge >= 1) { const j = Math.exp(-gap * 0.35); p.bx -= 34 * j; p.rear -= 5 * j; p.head -= 7 * j }
    for (const m of _claws) { m.at = st.T + m.T - m.t; if (m.t === m.T - 1) { (f.done ||= []).push(m); if (f.done.length > 6) f.done.shift() } }
  } else if (q && q.hop) { // leaping off the back legs: wings out, body stretched, then the strike down
    const k = clamp(q.t / q.T, 0, 1), push = 1 - smooth((k - 0.3) / 0.4), fold = smooth((k - 0.55) / 0.35), ck = st.T - (f.landAt || 0)
    p.loose = 1; f.landAt = st.T + (q.T - q.t)
    p.rear = (p.rear || 0) + lerp(24, -16, smooth(k)); p.wg = (p.wg || 0) + smooth(k * 5) * (q.soft ? 0.7 : 1)
    p.wf = (p.wf || 0) + S(q.t * 1.7) * 13; p.jw = (p.jw || 0) + 0.8 * fold
    p.ab = (p.ab || 0) + lerp(16, -12, k); p.head = (p.head || 0) + lerp(-8, 6, k)
    const fx3 = lerp(330, 60, fold) * (0.35 + 0.65 * push), fy3 = lerp(250, -40, fold) * (0.35 + 0.65 * push), fa3 = 40 * push
    addFoot(p, 'n3', fx3, fy3, fa3); addFoot(p, 'f3', fx3, fy3, fa3)
    addFoot(p, 'n2', 90 * (1 - fold), -60, 20); addFoot(p, 'f2', 90 * (1 - fold), -60, 20)
    arm(p, 'n1', trackInto(ck - 1, SWING, _trk), 1); arm(p, 'f1', trackInto(ck - 2, SWING, _trk), 1)
    f.land = -1
  } else if (leap && stand) { // crouch before the leap: body down, back knees up, trembling
    const c = smooth(leap.t / (leap.T - UP) * 1.25), sh = S(leap.t * 1.7) * c
    p.by = (p.by || 0) + 108 * c + sh * 3; p.bx = (p.bx || 0) + 46 * c; p.rear = (p.rear || 0) + 6 * c
    p.head = (p.head || 0) - 8 * c; p.ab = (p.ab || 0) + 10 * c + sh * 2; p.jw = (p.jw || 0) + 0.4 * c
    p.wg = (p.wg || 0) + 0.2 * c; p.wf = (p.wf || 0) + sh * 8; p.aN = (p.aN || 0) + 34 * c; p.aF = (p.aF || 0) + 38 * c
  } else if (stand && f.w > 0.02) { // grasshopper gait: three planted, three stepping, walk-stop-walk
    const v = f.vx || 0, R = cul ? 74 : 62, w = f.w
    f.gp = (f.gp || 0) + v / (K * z) / (4 * R)
    f.pz = ((f.pz ?? f.ph) + 1) % 74; f.step = f.pz < 56 ? 1.32 : 0.05
    for (const [id, off, r, lift] of _GAIT) {
      const u = (((f.gp + off) % 1) + 1) % 1
      let sx, sy, sa
      if (u < 0.5) { sx = lerp(-1, 1, u * 2); sy = 0; sa = 0 }
      else { sx = lerp(1, -1, smooth(u * 2 - 1)); sy = -S((u - 0.5) * 2 * Math.PI); sa = S((u - 0.5) * 6.2832) * 24 }
      addFoot(p, id, sx * R * r * w, sy * lift * w, sa * w)
    }
    const g = f.gp * 12.566
    p.by = (p.by || 0) + (16 + S(g) * 7) * w; p.bx = (p.bx || 0) + S(g * 0.5) * 7 * w
    p.rear = (p.rear || 0) + S(g + 1) * 1.7 * w; p.head = (p.head || 0) - S(g + 0.6) * 5 * w
    p.ab = (p.ab || 0) + S(g * 0.5 + 1) * 5 * w
    p.aN = (p.aN || 0) + S(st.idle * 0.21) * 13 * w; p.aF = (p.aF || 0) + S(st.idle * 0.21 + 2) * 13 * w
  }
  if (stand && !f.dead && !f.asleep && !hasM && !q && !(f.after > 0) && f.land == null) { // stopped: gauge the gap, clean the claws, rub the back legs
    const w = 1 - smooth(f.w * 1.6), n = 92, v = st.idle + f.ph * 5, k = (v % n) / n, b = S(Math.PI * k) ** 0.6 * w, j = Math.floor(v / n) % 3, a = k * 6.2832
    if (j === 0) { const y = S(a * 2) * b; p.bx += y * 40; p.by += Math.abs(y) * 14; p.rear += y * 3; p.head -= y * 10; p.ab -= y * 5; p.aN -= y * 20; p.aF -= y * 16 }
    else if (j === 1) {
      const y = S(a * 5) * b
      p.by += 12 * b; p.head -= 13 * b + y * 5; p.rear += 4 * b; p.jw += (0.3 + 0.3 * S(a * 9)) * b; p.aN += 30 * b; p.aF += 16 * b
      arm(p, 'n1', [150 + y * 12, 520 + y * 40, 40 + y * 16], b)
    } else {
      const y = S(a * 6) * b
      p.by += 26 * b; p.rear += 5 * b; p.ab += y * 6; p.wg += 0.16 * b; p.wf += y * 9; p.head += 5 * b
      addFoot(p, 'n3', -46 * b + y * 26, -58 * b - y * 34, y * 14); addFoot(p, 'f3', -20 * b - y * 20, -20 * b + y * 18, -y * 10)
    }
  }
  if (e.clip === 'atk' && !f.dead) { // the clip's own swipe drives the same claw path
    const a = smooth(T / 9) * (1 - smooth((T - 46) / 14))
    arm(p, 'n1', trackInto(T - HIT, SWING, _trk), a); arm(p, 'f1', trackInto(T - HIT - 7, SWING, _trk), a)
  }
  if (!q && f.land < 0) f.land = 0
  if (f.land != null && f.land >= 0 && !q && !f.dead) { // the spring back after a landing
    const t = f.land++, d = Math.exp(-t / 8) * C(t * 0.36)
    if (stand) {
      p.by += 112 * d; p.head -= 12 * d; p.ab -= 12 * d; p.wg += Math.max(0, 1 - t / 14)
      const w = 1 - smooth((t - 8) / 12)
      if (!_claws.length) { arm(p, 'n1', trackInto(t + 1, SWING, _trk), w); arm(p, 'f1', trackInto(t, SWING, _trk), w) }
    }
    if (t > 34) f.land = null
  }
  const cl = e.clip, flung = cl === 'air' || cl === 'air2' || cl === 'crash'
  const limp = flung ? 1 : cl === 'down' ? (T < 60 ? 0.85 : 0) : cl === 'dead' ? (T < 46 ? 1 : Math.exp(-(T - 46) / 16) + ((T % 23) < 4 ? 0.28 : 0)) : 0
  if (limp > 0.03) { // on its back: all six legs rake the air, more and more curled
    for (let i = 0; i < 6; i++) { const w = T * 0.46 + f.ph + i * 1.7; addFoot(p, _LEG_ORDER[i], S(w) * 88 * limp, C(w * 1.13) * 66 * limp, S(w * 0.9) * 40 * limp) }
    p.head += S(T * 0.31) * 8 * limp; p.wf += S(T * 0.9) * 16 * limp; p.aN += S(T * 0.4) * 24 * limp; p.aF += S(T * 0.4 + 2) * 24 * limp
  }
  /* The feelers and the abdomen lag the body with springs of their own (hopper.js, last lines of act()). */
  const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - (p.px || 0) * to
  const vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to
  f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35)
  const jig = (f.jig ||= { aN: [0, 0], aF: [0, 0], ab: [0, 0] })
  for (const [n, [a, b, cap]] of [['aN', [-1.1, 1.5, 60]], ['aF', [-1.2, 1.4, 60]], ['ab', [-0.22, 0.12, 13]]]) {
    const s = jig[n]
    s[1] = (s[1] + (clamp(vy * a + vx * b, -cap, cap) - s[0]) * 0.15) * 0.78
    s[0] += s[1]; p[n] = (p[n] || 0) + s[0]
  }
}
