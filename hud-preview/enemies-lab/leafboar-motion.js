/* Leaf Boar field motion on the 3D model, read from src/arcade-rig/boar.js. The lab page loads the field scripts as
 * classic scripts, so window.ArcadeEnemies.CLIPS.boar holds the clips and their key poses and window.ArcadeStage.T.boar
 * the size and the walk speed. Re-stated here: the whole of boar.js act() (the wind-up, the charge gallop, the stomp,
 * the walk gait, the idle micro behaviours, the landing spring, the limp flailing, the five jig springs), the stage's
 * drive/markTick around it, and the leg part of solve() - whose two-bone IK carries the 20 bones of boar_rig.glb.
 *
 * The IK works on the model's own legs, read from the baked joints, not on the art's: the lengths differ, so the art's
 * angles do not carry over. What carries over is how far the ankle moves from its rest, in metres. The leg then bends as
 * much as that needs (CAP: the knee more than the thigh) and stretches up to 12% like the field's, and the foot has its
 * own turn, so a planted hoof stays flat where the field plants it.
 *
 * Units: field frames, 60 a second. px2m = size x U (stage.js T.boar.size). Art pixels -> metres needs the sprite
 * scale K too: artM = K * PX2M.
 * Field art plane: x right, y down, the boar faces left. Here the model faces +Z, so art +x is its back (-Z) and art
 * +y is down (-Y); a clockwise turn on screen is -rad about the bone's own X.
 * Pose names: root px, py, drop, rot, tum, sx, sq, al, fl and x (forward travel, field px); body bx, by (pan), rear
 * (whole body about HP), ch (the front arch about CH), ru (the rear arch, minus), head (about NK), jw (0..1 jaw),
 * tl (tail), mn/be/ab/up (the soft parts, no bones), cu (tuck) and loose; four legs id = n/f + f/h (its left/right
 * front/hind): id+x, id+y move the hoof target, id+a turns the pastern, id+b blends the target from the world back
 * to the body. */

import { D, clamp, lerp, smooth, S, C, U, wrap, addFoot, jawTurn, makeFull, makeApplyRoot, makeRig, makeActor, driveRush, makeEvaluate, makeMotionList, makePlayAll } from './field-motion.js'
export { FPS, U } from './field-motion.js'

const T = window.ArcadeStage?.T?.boar
if (!T) throw new Error('Leaf Boar field scripts are not loaded: src/arcade-rig/stage.js')
export const SIZE = T.size // stage.js T.boar.size
export const PX2M = SIZE * U // metres per pose pixel
export const applyRoot = makeApplyRoot(PX2M)

/* boar.js: sprite scale, ground origin, tumble pivot, the bend pivot of the two back arches, the hit frame. */
const K = 1.62, O = [200, 337], MID = 262, CH = [236, 190]
const HIT = window.ArcadeEnemies?.HIT, SP = T.sp

/** The four legs of boar.js, in art sprite pixels: hip, knee, ankle. The far legs share the near leg's rest here
 *  (LEGS.ff / LEGS.fh only shift where the 2D draws them, which the 3D model does with its own joints). */
const ART = { f: { h: [232, 206], k: [240, 262], a: [205, 314] }, h: { h: [313, 186], k: [323, 252], a: [320, 303] } }
/** Each foot of the model, [forward, up] from its ankle joint: claw tip and heel. */
const SOLE = { f: [[0.24, -0.1], [-0.1, -0.1]], h: [[0.19, -0.1], [-0.1, -0.1]] }
/** The lowest points under the body, [bone, z, y] in mesh metres: throat, belly, chin and lower jaw. */
const UNDER = [['spine', -0.25, 0.22], ['chest', -0.07, 0.18], ['chest', 0.02, 0.14], ['chest', 0.15, 0.19], ['neck', 0.39, 0.16]]
const CHIN = [['head', 0.6, 0.17], ['head', 0.87, 0.29], ['jaw', 0.63, 0.16], ['jaw', 0.72, 0.17], ['jaw', 0.87, 0.22]]
const HEAD_UP = 0.06 // metres the head may rise off the neck before the whole body rises instead
/** leg id -> [bone prefix in boar_rig.glb, which ART/SOLE entry it is]. +X = the boar's left = the field's near side. */
const SIDES = { nf: ['fl', 'f'], ff: ['fr', 'f'], nh: ['bl', 'h'], fh: ['br', 'h'] }
const LEG_IDS = Object.keys(SIDES)
const CH_DL = Math.hypot(-1, 0.1)
/** Most a bone may turn, in deg. The hips carry the whole body (nothing tears there), so they get the slam's full 41. */
const CAP = { hips: 60, spine: 25, chest: 25, neck: 35, head: 45, jaw: 50, tail: 60, u: 62, l: 115, f: 110 }
const cap = (n, a) => clamp(a, -CAP[n] * D, CAP[n] * D)
const STRETCH = 1.12 // boar.js solve(): how far a leg may reach past its own length

/** The rig the field draws with (boar.js build def). The 2D card is assembled at 2x sprite pixels (enemies.js), so
 *  its own box is halved back to art pixels; it is trimmed to the feet, so the ground line is its bottom edge. */
export const rig = makeRig(PX2M, (img) => ({ k: K, origin: [O[0], img.height / 2], mid: MID, W: img.width / 2, H: img.height / 2 }))

export function clips() {
  const c = window.ArcadeEnemies?.CLIPS?.boar
  if (!c) throw new Error('Leaf Boar field scripts are not loaded: src/arcade-rig/enemies.js and boar.js')
  return c
}

/** Root-space rest place of every joint: rig_enemy.py writes each node's translation against its parent, so the
 *  pivot in the mesh's own frame is the sum up the chain. */
function globals(m) {
  if (m.__boarGlob) return m.__boarGlob
  const by = Object.fromEntries(m.bones.map((b) => [b.o.name, b])), memo = {}
  const at = (n) => {
    if (memo[n]) return memo[n]
    const p = by[n].o.parent, up = p && by[p.name] ? at(p.name) : [0, 0, 0]
    const b = by[n].b0
    return (memo[n] = [b[0] + up[0], b[1] + up[1], b[2] + up[2]])
  }
  const out = {}
  for (const n in by) out[n] = at(n)
  return (m.__boarGlob = out)
}

/** Root-space metres -> the plane the 2D landmarks live in (x towards the back, y down). A turn of `a` here is
 *  rotation.x = -a on the bone, so the art's angles and the model's bones read the same way. */
const A2 = (q) => [-q[2], -q[1]]
const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' }
/** The spine bones a point of the body hangs under, root first. */
const CHAIN = { spine: ['hips', 'spine'], chest: ['hips', 'spine', 'chest'], neck: ['hips', 'spine', 'chest', 'neck'], head: ['hips', 'spine', 'chest', 'neck', 'head'], jaw: ['hips', 'spine', 'chest', 'neck', 'head', 'jaw'] }
/** ... and each pair of legs. */
const SPINE = { f: CHAIN.chest, h: ['hips'] }

/** The chain of each leg as the bake left it: the joints in the art plane, their lengths, their rest directions and
 *  which way the knee bends. Read off the joints, so a re-bake of the mesh follows without touching this file. */
function legChains(m) {
  if (m.__boarChains) return m.__boarChains
  const g = globals(m), out = {}
  for (const id of LEG_IDS) {
    const [pre, kind] = SIDES[id], hip = g[pre + 'u'], knee = g[pre + 'l'], ank = g[pre + 'f']
    if (!hip || !knee || !ank) continue
    const v1 = [-(knee[2] - hip[2]), -(knee[1] - hip[1])] // hip -> knee
    const v2 = [-(ank[2] - knee[2]), -(ank[1] - knee[1])] // knee -> ankle
    out[id] = {
      L1: Math.hypot(v1[0], v1[1]), L2: Math.hypot(v2[0], v2[1]),
      m1: Math.atan2(v1[1], v1[0]), m2: Math.atan2(v2[1], v2[0]),
      sg: Math.sign(v2[0] * v1[1] - v2[1] * v1[0]), kind, hip: A2(hip), ank: A2(ank), spine: SPINE[kind],
    }
  }
  return (m.__boarChains = out)
}

/** How much of the body's turn each spine bone carries. A point of the 2D frame is turned by `rear`, plus the two
 *  arches weighted by how far the point sits on either side of CH, plus the head's own turn; read at each bone's own
 *  joint. The model is longer through the back than the sprite, so both arch ramps are spent before the hips and
 *  again before the neck: hips carry ru, the chest half of each arch, the neck the rest of ch, the head only `head`.
 *  Also returns each joint's place and the turn as the bone gets it (off its parent), in the model's own frame. */
function bodyTurns(p, artM, m) {
  const g = globals(m)
  const rear = (p.rear || 0) * D, chA = (p.ch || 0) * D, ruA = -(p.ru || 0) * D, headA = (p.head || 0) * D
  const acc = {}, place = {}, loc = {}
  for (const n in PARENT) {
    place[n] = A2(g[n])
    const qx = CH[0] - (g[n][2] - g.chest[2]) / artM, qy = CH[1] - (g[n][1] - g.chest[1]) / artM
    const w = smooth(((-(qx - CH[0]) + (qy - CH[1]) * 0.1) / CH_DL + 70) / 140)
    const u = smooth((qx - CH[0] + 70) / 140)
    acc[n] = rear - ruA * u + chA * w + (n === 'head' ? headA : 0)
  }
  for (const n in PARENT) { const up = acc[PARENT[n]] || 0; loc[n] = cap(n, acc[n] - up); acc[n] = up + loc[n] } // the legs hang from the turns the bones really make
  place.jaw = A2(g.jaw); loc.jaw = cap('jaw', jawTurn(p.jaw ?? p.jw, JAW_DEG))
  return { acc, loc, place }
}

/** A rest point of the model carried along by the spine bones above it and the body pan. */
function carried(q, spine, body, panX, panY) {
  let [x, y] = q
  for (const n of [...spine].reverse()) { // the deepest bone first, about its own rest joint: parents carry the result
    const [cx, cy] = body.place[n], dx = x - cx, dy = y - cy, ca = C(body.loc[n]), sa = S(body.loc[n])
    x = cx + dx * ca - dy * sa; y = cy + dx * sa + dy * ca
  }
  return [x + panX, y + panY]
}

/** 1 = on its feet, 0 = tumbling, eased over the last 40 deg of getting up. While it tumbles nothing is held off the
 *  floor here: enemies-lab.js toGround() lifts the whole actor (pose.fl). */
const upright = (p) => { const t = Math.abs(p.tum || 0) % 360; return 1 - smooth(Math.min(t, 360 - t) / 40) }

/** How far the body has to rise so nothing under it goes through the floor (solve() lifts only the head; the model's
 *  throat and belly hang lower than the sprite's), split between the head alone and the whole body. */
function floorLift(p, body, panX, panY) {
  const on = upright(p)
  const deep = (list) => Math.max(0, ...list.map(([n, z, y]) => carried([-z, -y], CHAIN[n], body, panX, panY)[1])) // art y runs down, the floor is 0
  const under = deep(UNDER), chin = deep(CHIN) - under, head = clamp(chin, 0, HEAD_UP)
  return { head: head * on, all: (under + Math.max(0, chin - head)) * on }
}

/** solve(), the legs: two-bone IK per leg from the joint the bones really left to the spot the field puts the ankle.
 *  A planted foot is fixed to the world (minus the body's own px); a loose one (b = 1) rides along with the body. */
function legAngles(p, artM, chains, body, panX, panY) {
  const pxK = (p.px || 0) / K, cu = p.cu || 0, loose = p.loose || 0, on = upright(p), out = {}
  for (const id of LEG_IDS) {
    const c = chains[id], l = ART[c.kind], b = clamp((p[id + 'b'] || 0) + loose, 0, 1), turn = (p[id + 'a'] || 0) * D
    const ox = lerp(0, l.h[0] - 22 - l.a[0], cu) + (p[id + 'x'] || 0), oy = lerp(0, l.h[1] + 62 - l.a[1], cu) + (p[id + 'y'] || 0)
    const [Bx, By] = carried([c.ank[0] + ox * artM, c.ank[1] + oy * artM], c.spine, body, panX, panY)
    const Qx = lerp(c.ank[0] + (ox - pxK) * artM, Bx, b)
    const sole = Math.max(...SOLE[c.kind].map(([z, y]) => -z * S(turn) - y * C(turn))) // how low the turned foot reaches under its ankle
    const Qy = lerp(Math.min(c.ank[1] + oy * artM, -sole), lerp(By, Math.min(By, -sole), on), b) // a foot stands on the floor, not in it
    const [Px, Py] = carried(c.hip, c.spine, body, panX, panY), up = body.acc[c.spine[c.spine.length - 1]]
    const dx = Qx - Px, dy = Qy - Py, d0 = Math.hypot(dx, dy), sum = c.L1 + c.L2
    const L1 = c.L1 + sum * (clamp(d0 / (sum * 0.998), 1, STRETCH) - 1) // the thigh takes the whole stretch
    const d = clamp(d0, Math.abs(L1 - c.L2) + 26 * artM, (L1 + c.L2) * 0.9995)
    const ka = Math.atan2(dy, dx) + c.sg * Math.acos(clamp((L1 * L1 + d * d - c.L2 * c.L2) / (2 * L1 * d), -1, 1))
    const u = cap('u', wrap(ka - c.m1 - up)), a1 = c.m1 + up + u
    const Nx = Px + C(a1) * L1, Ny = Py + S(a1) * L1 // the knee, then the shin aims at the spot from there
    const low = cap('l', wrap(Math.atan2(Qy - Ny, Qx - Nx) - c.m2 - up - u)), shin = up + u + low
    out[id] = { u, l: low, f: cap('f', wrap(shin * b * 0.7 + turn - shin)), st: L1 / c.L1 } // solve(): the foot's own turn
  }
  return out
}

/* ---------- pose names this rig reads ---------- */

const BODY = ['bx', 'by', 'rear', 'ch', 'ru', 'head', 'jw', 'tl', 'mn', 'be', 'ab', 'up', 'cu', 'loose']
const LOCAL = [...BODY, ...LEG_IDS.flatMap((id) => [id + 'x', id + 'y', id + 'a', id + 'b'])]
const full = makeFull(LOCAL)
const SOFT = ['head'] // engine.js LIMP against the boar pose names: only the head is springy

export const JAW_DEG = 42 // solve() turns 30; the 3D snout and tusks hide more of the mouth, so it opens wider

/** Local field pose -> the bones baked in boar_rig.glb (rig_enemy.py + boar/rig.json). */
export function poseBones(m, pose, artM) {
  const body = bodyTurns(pose, artM, m)
  const panX = (pose.bx || 0) * artM, lift = floorLift(pose, body, panX, (pose.by || 0) * artM), panY = (pose.by || 0) * artM - lift.all
  const legs = legAngles(pose, artM, legChains(m), body, panX, panY)
  for (const b of m.bones) {
    const n = b.o.name, leg = n.length === 3 ? legs[(n[1] === 'l' ? 'n' : 'f') + (n[0] === 'f' ? 'f' : 'h')] : null
    let ang = 0
    if (n === 'tail') ang = cap(n, (pose.tl || 0) * D)
    else if (body.loc[n] != null) ang = body.loc[n]
    else if (leg) {
      ang = leg[n[2]]
      if (n[2] === 'l') b.o.position.set(b.b0[0] * leg.st, b.b0[1] * leg.st, b.b0[2] * leg.st)
    }
    b.o.rotation.x = -ang
    if (n === 'hips') { // the body pan: art +x is its back, art +y is down
      b.o.position.set(b.b0[0], b.b0[1] - panY, b.b0[2] - panX)
    } else if (n === 'head') {
      b.o.position.set(b.b0[0], b.b0[1] + lift.head, b.b0[2])
    }
  }
}

/* ---------- the field scenario around act(): the charge, the stomp mark, the walk toward the hero ---------- */

/* stage.js signature(f) for the boar, the half that charges down the lane and then slams:
 * f.rush = {x0: fx, x1: X - sd * 330, z0, z1, t: -34, t0: 34, T: clamp(|X - fx| / 28, 14, 34)}, plus the mark
 * {T: 34 + T + 40, slam: 1} it stomps on. X is the hero's place: the workshop stands him HERO px up the lane, so
 * the boar winds up, runs at him and lands the stomp 330 px short of where he is. */
const HERO = -700, SD = HERO < 0 ? -1 : 1, RUSH = { x0: 0, x1: HERO - SD * 330, t: -34, t0: 34, T: clamp(Math.abs(HERO) / 28, 14, 34) | 0, way: SD }
const SLAM = { x: HERO, T: RUSH.t0 + RUSH.T + 40, frames: RUSH.t0 + RUSH.T + 40 + 46 }

function world(name, set, { move = false } = {}) {
  const { e, st, f, clipPose } = makeActor(name, set, { size: SIZE, full, soft: SOFT, foe: { z: 0, hp: 1, max: 1, culprit: true, mad: false } })
  if (name === 'charge') {
    f.rush = { ...RUSH, z0: 0, z1: -40 }
    st.marks.push({ x: SLAM.x, z: 0, r: 330, t: 0, T: SLAM.T, f, slam: 1 })
  }
  /** stage.js markTick: the countdown to the stomp. */
  function markTick() {
    for (const m of st.marks) m.t++
    st.marks = st.marks.filter((m) => m.t < m.T + 1)
  }
  /** stage.js drive(f) for the rush, then foeMind(f) for the walk. act() reads f.vx back out of e.x. */
  function mind() {
    if (f.rush) return driveRush(f) // no hop: a low hurry forward
    if (name === 'walk') { // foeMind: v = sp, and act() keeps f.step at 1 while stepping
      e.x -= SP * (f.step ?? 1)
      f.w = lerp(f.w, 1, 0.2)
    }
  }
  return {
    tick(t, layers) { // stage.js tick(): foeBody (enemyTick) -> foeMind (drive, the walk) -> act -> markTick
      st.T = t; st.idle = t
      const p = (e.pose = clipPose(t))
      if (layers) { mind(); act(st, f); markTick() }
      p.x = name === 'walk' && !move ? 0 : -e.x // the workshop keeps the walk framed; `move` lets the plant be measured
      return p
    },
  }
}

export const evaluate = makeEvaluate(world, clips)

/** `charge` is the signature: wind-up, the run down the lane, the stomp. */
export const motionList = (set = clips()) => makeMotionList(set, { walk: 'Heavy walk', atk: 'Gore swipe', hit: HIT, own: [
  { key: 'charge', label: 'Charge + slam', len: SLAM.frames, hit: SLAM.T },
] })
export const PLAY_ALL = makePlayAll(['charge'])

/* ---------- boar.js act(), the layers that add to the clip key pose ---------- */

const _GAIT = [['nf', 0], ['fh', 0.06], ['ff', 0.5], ['nh', 0.56]]
const _LEG_ORDER = ['fh', 'ff', 'nh', 'nf']
/** The gallop the charge runs on: front pair together, hind pair following, back arched and hollowed. g = phase. */
function addGallop(p, g, k) {
  const a = g * 6.2832
  p.by = (p.by || 0) + (-12 * k * Math.max(0, S(a + 0.6)) + 6) * k
  p.rear = (p.rear || 0) + S(a) * 6.5 * k * k
  p.ch = (p.ch || 0) + S(a + 1.1) * 8 * k * k
  p.ru = (p.ru || 0) + S(a + 0.4) * 9 * k * k
  p.head = (p.head || 0) + (-17 * k - S(a + 0.5) * 7 * k) * k
  p.jw = (p.jw || 0) + 0.45 * k * k
  p.up = (p.up || 0) + 6 * k * k
  p.tl = (p.tl || 0) + S(a * 2) * 22 * k
  for (let i = 0; i < 4; i++) {
    const id = i === 0 ? 'nf' : i === 1 ? 'ff' : i === 2 ? 'nh' : 'fh'
    const off = i === 0 ? 0 : i === 1 ? 0.1 : i === 2 ? 0.48 : 0.58
    const u = (((g + off) % 1) + 1) % 1
    let lx, ly, lr
    if (u < 0.4) { lx = lerp(-46, 44, u / 0.4); ly = 0; lr = u > 0.26 ? (u - 0.26) * 220 : 0 }
    else { const e = (u - 0.4) / 0.6; lx = lerp(44, -46, smooth(e)); ly = -S(e * Math.PI) * 40; lr = lerp(34, -20, e) }
    addFoot(p, id, lx * k * k, ly * k * k, lr * k * k)
  }
}
function act(st, f) {
  const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), T = e.t, z = f.size
  const stand = !e.clip && !e.air && !e.down && !f.dead
  let lid = 'open'
  if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; f.alt = false; st.say('BOAR ENRAGED!', 'Charges back and forth') }
  if (f.again && st.T >= f.again.at) { if (!f.dead && !f.rush) f.rush = f.again; f.again = null }
  let hasM = false, slam = null
  if (!f.dead) {
    for (const m of st.marks) { if (m.f !== f) continue; hasM = true; if (!slam && m.slam) slam = m }
  }
  const q = f.rush
  if (!f.dead && stand) { p.rot = 0; p.py = 0; p.sq = 1; p.sx = 1 }
  if (f.asleep) {
    lid = 'shut'
    p.by = (p.by || 0) + 36 + S(st.idle * 0.05) * 1.6
    p.head = (p.head || 0) - 13; p.ch = (p.ch || 0) - 3; p.sq = 0; p.ab = (p.ab || 0) + S(st.idle * 0.05) * 4
    addFoot(p, 'nf', -40, 4, 12); addFoot(p, 'ff', -38, 10, 12); addFoot(p, 'nh', 16, 14); addFoot(p, 'fh', 14, 12)
  } else if (q) {
    if (q.t <= 0) { // paws the ground, head low, weighing itself back
      const L = q.t0 || 64, c = smooth((q.t + L) / 14), w = q.t * 0.3, s = S(w)
      p.by = (p.by || 0) + 13 * c; p.bx = (p.bx || 0) + 9 * c; p.rear = (p.rear || 0) - 5 * c; p.ch = (p.ch || 0) - 6 * c; p.ru = (p.ru || 0) - 4 * c
      p.head = (p.head || 0) + (-24 + S(q.t * 1.7) * 1.6) * c; p.jw = (p.jw || 0) + (0.35 + 0.15 * S(q.t * 0.5)) * c
      p.up = (p.up || 0) + 7 * c; p.tl = (p.tl || 0) + S(q.t * 0.8) * 24 * c
      addFoot(p, 'nf', (C(w) * 30 - 6) * c, -Math.max(0, s) * 26 * c, Math.max(0, s) * 30 * c)
    } else { // the run; at the end the head comes up under the hero
      const k = clamp(q.t / q.T, 0, 1), n = smooth((k - 0.78) / 0.22), g1 = 1 - n * 0.6
      f.gp = (f.gp || 0) + 0.074
      addGallop(p, f.gp, g1)
      p.head = (p.head || 0) + 44 * n; p.ch = (p.ch || 0) + 9 * n; p.rear = (p.rear || 0) + 9 * n; p.jw = (p.jw || 0) + 0.5 * n
      f.land = -1; f.hot = to
    }
  } else if (slam) { // up on the hind legs, then both front hooves brought down hard
    const u = slam.t - slam.T, a = smooth((u + 34) / 20), b = smooth((u + 7) / 7), sh = S(u * 1.4) * a * (1 - b), k = a * (1 - b)
    f.land = -3
    p.rear = (p.rear || 0) + 41 * k - 7 * b; p.bx = (p.bx || 0) + 10 * k - 10 * b; p.by = (p.by || 0) - 4 * k + 12 * b
    p.ch = (p.ch || 0) + 9 * k - 8 * b; p.ru = (p.ru || 0) + 5 * k; p.head = (p.head || 0) + 16 * k - 22 * b + sh * 3
    p.jw = (p.jw || 0) + Math.max(k, 0.4 * b); p.up = (p.up || 0) + 8 * k; p.tl = (p.tl || 0) + sh * 30
    const w = S(u * 0.32)
    p.nfb = (p.nfb || 0) + k; p.ffb = (p.ffb || 0) + k
    addFoot(p, 'nf', (-22 - w * 20) * k, (-26 - w * 22) * k, 34 * k)
    addFoot(p, 'ff', (-34 + w * 20) * k, (-30 + w * 22) * k, 34 * k)
  } else if (stand && f.w > 0.02) { // walking across: legs crossing over, heavy, head nodding
    const R = 27, w = f.w
    f.gp = (f.gp || 0) + (f.vx || 0) / (K * z) / (4 * R) // one stride per four legs of travel: the stance keeps its grip
    f.step = 1
    for (const [id, off] of _GAIT) {
      const u = (((f.gp + off) % 1) + 1) % 1
      let sx, sy, sa
      if (u < 0.5) { sx = lerp(-1, 1, u * 2); sy = 0; sa = 0 }
      else { sx = lerp(1, -1, smooth(u * 2 - 1)); sy = -S((u - 0.5) * 6.2832); sa = S((u - 0.5) * 12.566) * -26 }
      addFoot(p, id, sx * R * w, sy * 20 * w, sa * w)
    }
    const g = f.gp * 12.566
    p.by = (p.by || 0) + (3 + S(g) * 3.4) * w; p.rear = (p.rear || 0) + S(g * 0.5) * 2.2 * w; p.ch = (p.ch || 0) + S(g * 0.5 + 1) * 3 * w
    p.ru = (p.ru || 0) + S(g * 0.5 + 2.2) * 3 * w; p.head = (p.head || 0) + (-5 - S(g + 0.8) * 4.5) * w
    p.tl = (p.tl || 0) + S(g * 0.5) * 16 * w; p.mn = (p.mn || 0) + S(g) * 2.5 * w
  } else if (stand && f.land == null && !hasM) { // stopped: sniffs the ground, paws, swings the head
    const n = 110, v = st.idle + f.ph * 4, k = (v % n) / n, b = S(Math.PI * k) ** 0.6 * (1 - smooth(f.w * 1.6))
    const a = k * 6.2832, j = Math.floor(v / n) % 3
    if (j === 0) {
      p.by = (p.by || 0) + 13 * b; p.bx = (p.bx || 0) - 7 * b; p.rear = (p.rear || 0) - 6 * b; p.ch = (p.ch || 0) - 6 * b
      p.head = (p.head || 0) + (-14 + S(a * 6) * 4) * b; p.jw = (p.jw || 0) + Math.max(0, S(a * 6)) * 0.3 * b
    } else if (j === 1) {
      const s = S(a * 4)
      p.by = (p.by || 0) + 5 * b; p.bx = (p.bx || 0) + 5 * b; p.head = (p.head || 0) - 13 * b; p.ch = (p.ch || 0) - 3 * b
      addFoot(p, 'nf', C(a * 4) * 22 * b, -Math.max(0, s) * 20 * b, Math.max(0, s) * 28 * b)
    } else {
      const s = S(a * 3) * b
      p.head = (p.head || 0) + s * 16; p.ch = (p.ch || 0) + s * 5; p.ru = (p.ru || 0) - s * 3
      p.bx = (p.bx || 0) + s * 4; p.by = (p.by || 0) + Math.abs(s) * 4; p.jw = (p.jw || 0) + 0.35 * b; p.tl = (p.tl || 0) + s * 30
    }
  }
  if (e.clip === 'atk' && !f.dead) { // the clip's own swing: the foreleg lifts as the head comes across
    const c = smooth(T / 10) * (1 - smooth((T - 19) / 5)), s = S(T * 0.7)
    addFoot(p, 'nf', C(T * 0.7) * 20 * c, -Math.max(0, s) * 18 * c)
    const n = smooth((T - 22) / 5) * (1 - smooth((T - 32) / 8))
    p.nfb = (p.nfb || 0) + 0.5 * n; p.ffb = (p.ffb || 0) + 0.5 * n
  }
  if (!q && !slam && f.land < 0) {
    f.heavy = f.land === -3; f.land = 0
  }
  if (f.land != null && f.land >= 0 && !q && !slam && !f.dead) { // the spring back after landing
    const t = f.land++, d = Math.exp(-t / 9) * C(t * 0.3)
    if (stand && f.heavy) {
      p.by = (p.by || 0) + 24 * d; p.rear = (p.rear || 0) - 8 * d; p.ch = (p.ch || 0) - 8 * d
      p.head = (p.head || 0) - 20 * d; p.ab = (p.ab || 0) + 16 * d; p.jw = (p.jw || 0) + 0.5 * Math.max(0, d)
    } else if (stand) {
      const b = 1 - smooth((t - 10) / 18)
      p.rear = (p.rear || 0) + 13 * d; p.ch = (p.ch || 0) + 7 * d; p.head = (p.head || 0) + 40 * d
      p.bx = (p.bx || 0) + 16 * b; p.by = (p.by || 0) + 12 * b; p.jw = (p.jw || 0) + 0.8 * b
      addFoot(p, 'nf', -32 * b, 0, -14 * b); addFoot(p, 'ff', -26 * b, 0, -14 * b); addFoot(p, 'nh', -22 * b, 0); addFoot(p, 'fh', -18 * b, 0)
    }
    if (t > 38) f.land = null
  }
  const cl = e.clip, flung = cl === 'air' || cl === 'air2' || cl === 'crash'
  const limp = flung ? 1 : cl === 'down' ? (T < 66 ? 0.8 : T < 78 ? 0.35 : 0) : 0 // legs raking the air
  if (limp) {
    for (let i = 0; i < 4; i++) { const w = T * 0.34 + f.ph + i * 1.9; addFoot(p, _LEG_ORDER[i], S(w) * 34 * limp, C(w * 1.1) * 22 * limp, S(w * 0.9) * 34 * limp) }
    p.head = (p.head || 0) + S(T * 0.24) * 7 * limp; p.tl = (p.tl || 0) + S(T * 0.4) * 30 * limp
    p.jw = (p.jw || 0) + 0.2 * limp * Math.max(0, S(T * 0.3))
  }
  if (cl === 'down' && T > 106 && T < 134) { // the last wriggle before getting up
    const a = S((T - 106) / 28 * Math.PI), w = S(T * 1.25) * a
    p.head = (p.head || 0) + w * 12; p.ch = (p.ch || 0) - w * 5; p.ru = (p.ru || 0) + w * 5
    p.mn = (p.mn || 0) + w * 9; p.be = (p.be || 0) - w * 9; p.tl = (p.tl || 0) - w * 34
  }
  if (f.dead || cl === 'hit' || cl === 'air' || cl === 'air2' || cl === 'launch' || cl === 'crash' || (cl === 'down' && T < 90)) lid = 'shut'
  else if (f.mad) lid = 'rage'
  else if (lid === 'open' && (st.idle + f.ph) % 190 < 6) lid = 'shut'
  f.lid = lid
  /* The mane, beard, belly, tail and horn lag the body with springs of their own (boar.js, last lines of act()). */
  const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - ((p.px || 0) + (p.bx || 0) * K) * to
  const vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to
  f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35)
  const jig = (f.jig ||= { mn: [0, 0], be: [0, 0], ab: [0, 0], tl: [0, 0], up: [0, 0] })
  for (const [n, [a, b, cap]] of [['mn', [-0.42, 0.5, 15]], ['be', [-0.3, 0.6, 14]], ['ab', [0.55, 0, 12]], ['tl', [-1.1, 0.9, 40]], ['up', [0.5, 0, 10]]]) {
    const s = jig[n]
    s[1] = (s[1] + (clamp(vy * a + vx * b, -cap, cap) - s[0]) * 0.16) * 0.76
    s[0] += s[1]; p[n] = (p[n] || 0) + s[0]
  }
}
