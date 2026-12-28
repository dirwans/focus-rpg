/* Twig Imp field motion on the 3D model (the user's rigged Treant, 24 bones, no clips of its own). The clips and their
 * key poses come from window.ArcadeEnemies.CLIPS.imp, size and walk numbers from window.ArcadeStage.T.imp. Re-stated
 * here: the walk of stage.js (hop with legs) and the leg part of enemies.js solve() (feet planted while the body moves).
 *
 * The art is a three quarter view from the front, so the workshop turns the model the same way and the art's plane is
 * the screen's: every art angle turns its bone about the view axis, art right = SCREEN, art down = down. The art's
 * screen-left arm and leg (l*, fL) are the model's Right ones. The model stands in the art's own pose, so the
 * clip's angles turn each bone straight from there. */

import * as THREE from 'three'
import { D, clamp, lerp, smooth, S, C, U, makeFull, makeApplyRoot, makeRig, makeActor, makeEvaluate, makeMotionList, makePlayAll } from './field-motion.js'
import { makeFx, ROOT, burst } from './twigimp-fx.js'
export { FPS, U } from './field-motion.js'

const T = window.ArcadeStage?.T?.imp
if (!T) throw new Error('Twig Imp field scripts are not loaded: src/arcade-rig/stage.js')
export const SIZE = T.size
export const PX2M = SIZE * U
export const VIEW = Math.PI / 5 // how far the workshop turns the model (enemies-lab.js, `front`)
const SCREEN = new THREE.Vector3(Math.cos(VIEW), 0, -Math.sin(VIEW)), TOWARDS = new THREE.Vector3(Math.sin(VIEW), 0, Math.cos(VIEW))
/** clockwise on screen */
const turn = (deg) => new THREE.Quaternion().setFromAxisAngle(TOWARDS, -deg * D)

/* ---------- the pounce: only the 3D model gets it, the 2D card keeps the plain field pose ----------
 * The clip's own beats stay (wind up to 18, hit on 24). In between the imp crouches (c3, 0..1), leaps (h3, metres) at
 * the hero (x3, metres) and lands on the hit; it hops back while the clip returns to idle. */
const CROUCH = 0.15
export const POUNCE = { x: 0.62, h: 0.42 }, SLAM = { x: 0.12, h: 0.3 }
export function pounce(p, f, { x, h }) {
  const HIT = window.ArcadeEnemies.HIT, k = clamp((f - 17) / (HIT - 17), 0, 1), back = clamp((f - 38) / 14, 0, 1)
  p.c3 = smooth(f / 13) * (1 - smooth((f - 16) / 4)) + 0.7 * smooth((f - HIT + 1) / 2) * (1 - smooth((f - 30) / 10))
  p.h3 = S(Math.PI * k) * h + S(Math.PI * back) * 0.12
  p.x3 = x * (k * (2 - k)) * (1 - smooth(back)); p.pw = smooth(f / 10) * (1 - smooth((f - 40) / 12))
  return p
}

const rootPose = makeApplyRoot(PX2M)
/** The model tumbles and travels in the screen's plane like the art, not about its own side axis. */
export function applyRoot(a, p, opts) {
  rootPose(a, p, opts)
  if (opts.axis !== 'x') return
  a.piv.quaternion.copy(turn(p.tum || 0)); a.inner.quaternion.copy(turn(p.rot || 0))
  a.off.position.set(0, a.off.position.y, 0).addScaledVector(SCREEN, (p.px || 0) * PX2M - (p.x3 || 0))
  a.off.position.y += (p.h3 || 0) - (p.c3 || 0) * CROUCH
}

/* enemies.js IMP: sprite scale and ground origin; TALL = the tumble pivot */
const K = 1.02, O = [345, 572], MID = 235
export const rig = makeRig(PX2M, (img) => ({ k: K, origin: O, mid: MID, W: img.width, H: img.height }))

export function clips() {
  const c = window.ArcadeEnemies?.CLIPS?.imp
  if (!c) throw new Error('Twig Imp field scripts are not loaded: src/arcade-rig/enemies.js')
  return c
}

const FEET = ['fL', 'fR']
const LOCAL = ['hip', 'chest', 'head', 'l0', 'l1', 'l2', 'l3', 'r0', 'r1', 'r2', 'r3', 'loose', ...FEET.flatMap((n) => [n, n + 'x', n + 'y'])]
const full = makeFull(LOCAL)
/** engine.js LIMP: the parts that settle on a spring of their own while a body is flung */
const SOFT = ['chest', 'head', 'l0', 'l1', 'l2', 'l3', 'r0', 'r1', 'r2', 'r3', ...FEET.flatMap((n) => [n, n + 'x', n + 'y'])]

/** stage.js: a walking monster with legs hops from foot to foot */
function walk(p, f) {
  const w = 1 - 0.8 ** f, a = f * T.w * w, q = a
  p.py = (p.py || 0) - Math.abs(S(q)) * T.hop * w; p.rot = (p.rot || 0) + S(q) * 3.2 * w
  Object.assign(p, { fLx: C(q) * 52 * w, fLy: -Math.max(0, S(q)) * 34 * w, fRx: -C(q) * 52 * w, fRy: -Math.max(0, -S(q)) * 34 * w })
  p.l0 += S(q) * 16 * w; p.r0 -= S(q) * 16 * w; p.chest -= 7 * w
  return p
}

/** stage.js signature(imp): stand while the first mark fills, then the swipe whose hit calls the first root. */
function rootsWorld(set) {
  const stand = makeActor('idle', set, { size: SIZE, full, soft: SOFT, foe: { ph: 0 } }), hit = makeActor('atk', set, { size: SIZE, full, soft: SOFT, foe: { ph: 0 } }), t0 = burst(0) - window.ArcadeEnemies.HIT
  return { tick(t) {
    const idle = { ...stand.clipPose(t) }, w = t - t0, on = w >= 0 && w < set.atk.len, p = on ? { ...hit.clipPose(w) } : idle
    if (on) { const k = Math.min(1, smooth(w / 5), smooth((set.atk.len - w) / 5)); for (const n in p) p[n] = lerp(idle[n] ?? p[n], p[n], k) }
    p.x = 0
    return pounce(p, on ? w + 1 : 0, SLAM)
  } }
}

function world(name, set) {
  if (name === 'roots') return rootsWorld(set)
  const { e, clipPose } = makeActor(name, set, { size: SIZE, full, soft: SOFT, foe: { ph: 0 } })
  return {
    tick(t) {
      const p = { ...clipPose(t) }
      p.x = 0
      if (name === 'atk') pounce(p, Math.min(t + 1, set.atk.len), POUNCE)
      return name === 'walk' ? walk(p, t) : p
    },
  }
}
export const evaluate = makeEvaluate(world, clips)

/* ---------- bones ---------- */
const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const ARM = { Left: 'r', Right: 'l' }
const UP = V(0, 1, 0)
/** degrees at a full swing */
const TWIST = { hip: 16, chest: 42, head: 10, fold: 16, low: -12, claw: 40 }
const LEGS = { Right: 'fL', Left: 'fR' }

function setup(m) {
  const b = Object.fromEntries(m.bones.map((x) => [x.o.name, x.o])), rest = {}, order = []
  m.root.updateWorldMatrix(true, false); m.root.updateMatrixWorld(true) // parents first: a stale yaw turns every rest place
  const inv = m.root.matrixWorld.clone().invert()
  const visit = (o) => {
    if (o.isBone && !rest[o.name]) {
      const q = o.quaternion.clone()
      for (let u = o.parent; u && u !== m.root; u = u.parent) q.premultiply(u.quaternion)
      rest[o.name] = { q, local: o.quaternion.clone(), pos: o.getWorldPosition(V()).applyMatrix4(inv), up: o.parent.isBone ? o.parent.name : null }
      order.push(o.name)
    }
    o.children.forEach(visit)
  }
  visit(m.root)
  return { b, rest, order }
}

export function poseBones(m, p, artM) {
  const r = m.rig3 ||= setup(m), { b, rest, order } = r
  const body = (p.hip || 0) + (p.chest || 0)
  const tum = Math.abs(p.tum || 0) % 360, up01 = 1 - smooth(Math.min(tum, 360 - tum) / 40)
  /* what a flat drawing cannot show: the big claw's swing (r0) comes out of the whole body. The shoulder winds back,
   * then whips forward past the chest while the back folds over it; the claw rakes past under the chin. */
  const pw = p.pw || 0, r0 = p.r0 || 0, tw = clamp(r0 / 90, -1, 1.1) * up01 * (1 + (r0 < 0 ? 0.5 : 0.15) * pw), stride = ((p.fLx || 0) - (p.fRx || 0)) / 104 * up01 * (1 - pw), rake = smooth(clamp((r0 - 15) / 60, 0, 1)) * up01
  const yaw = (deg) => new THREE.Quaternion().setFromAxisAngle(UP, deg * D), fold = new THREE.Quaternion().setFromAxisAngle(SCREEN, TWIST.fold * rake * (1 + 0.4 * pw) * D)
  const hip = turn(p.hip || 0).multiply(yaw(-TWIST.hip * tw - 7 * stride))
  const want = {
    Hips: hip.clone().multiply(rest.Hips.q),
    Spine02: turn(body).multiply(fold).multiply(yaw(-TWIST.chest * tw + 13 * stride)).multiply(rest.Spine02.q),
    Head: turn(body + (p.head || 0)).multiply(yaw(-TWIST.head * tw)).multiply(rest.Head.q),
  }
  for (const s of ['Left', 'Right']) {
    const k = ARM[s]
    let deg = body
    for (const [name, add] of [['Arm', p[k + '0'] || 0], ['ForeArm', p[k + '1'] || 0], ['Hand', (p[k + '2'] || 0) + (p[k + '3'] || 0)]]) {
      deg += add - (s === 'Left' && name === 'Arm' ? TWIST.low * rake + 24 * pw * smooth(-r0 / 50) : 0) // the 2D arm goes flat back; here the claw is raised behind the head
      const roll = s === 'Left' && name !== 'Arm' ? TWIST.claw * Math.abs(tw) : 0 // the claws turn into the swing
      want[s + name] = turn(deg).multiply(yaw(roll)).multiply(rest[s + name].q)
    }
  }
  /* legs: the hip turns with the body, the feet stay where the art puts them on the ground */
  const plant = 1 - (1 - up01) * (p.loose ?? 1)
  const pelvis = rest.Hips.pos
  for (const s of ['Left', 'Right']) {
    const n = LEGS[s], up = s + 'UpLeg', low = s + 'Leg', foot = s + 'Foot'
    const P = rest[up].pos.clone().sub(pelvis).applyQuaternion(hip).add(pelvis)
    const goal = rest[foot].pos.clone().addScaledVector(SCREEN, (p[n + 'x'] || 0) * artM - (p.px || 0) * PX2M * plant)
    goal.y += -(p[n + 'y'] || 0) * artM + (p.py || 0) * PX2M * plant // the root went down by py: lift the foot back to the floor
    goal.y += (p.c3 || 0) * CROUCH + (p.h3 || 0) * (s === 'Left' ? 0.55 : 0.2) // crouch: feet stay; leap: the legs tuck
    const a = rest[low].pos.clone().sub(rest[up].pos), c = rest[foot].pos.clone().sub(rest[low].pos)
    const l1 = a.length(), l2 = c.length(), dir = goal.clone().sub(P), d = clamp(dir.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.999)
    dir.normalize()
    const pole = a.clone().addScaledVector(c, -1).normalize(), side = pole.addScaledVector(dir, -pole.dot(dir)).normalize() // the knee bends the way it rests
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    const knee = P.clone().addScaledVector(dir, along).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - along * along)))
    const end = P.clone().addScaledVector(dir, d)
    want[up] = Q().setFromUnitVectors(a.normalize(), knee.clone().sub(P).normalize()).multiply(rest[up].q)
    want[low] = Q().setFromUnitVectors(c.normalize(), end.sub(knee).normalize()).multiply(rest[low].q)
    want[foot] = turn(p[n] || 0).multiply(rest[foot].q)
  }
  /* parents first: each bone's own turn is what is left after its parent's */
  const now = {}
  for (const n of order) {
    const { up, local, q } = rest[n]
    const above = up ? now[up] : q.clone().multiply(local.clone().invert()) // the armature the root bone hangs in
    now[n] = want[n] || above.clone().multiply(local)
    b[n].quaternion.copy(above.clone().invert().multiply(now[n]))
  }
}

/* ---------- the workshop's list ---------- */
export const motionList = (set = clips()) => makeMotionList(set, { walk: 'Walk hop', atk: 'Claw swipe', hit: window.ArcadeEnemies.HIT, own: [{ key: 'roots', label: 'Root burst', len: burst(ROOT.n - 1) + ROOT.life, hit: burst(0), wide: ROOT.first + (ROOT.n - 1) * ROOT.gap + 0.9 }] })
export const PLAY_ALL = makePlayAll(['roots'])

/** Dust, leaves and roots, in metres from where the imp stands, towards -x. */
export function effects() {
  const fx = makeFx(), HIT = window.ArcadeEnemies.HIT
  return { group: fx.group, show: (name, f) => fx.show(name, f, name === 'atk' ? { f: HIT - 1, x: -POUNCE.x - 0.35 } : null) }
}
