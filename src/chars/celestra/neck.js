/* A living neck. The eyes stay on the target and the head goes there first, a moment before the chest; it tilts with the shoulders, and in a fast move the neck reaches forward.
 * It also feels steps, jumps and stops.
 * Added on top of any motion, also while two motions fade; half of it goes into the neck, half into the head, so the bend is soft. */
import * as THREE from 'three'

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), CHAIN = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']
const vec = (q, o) => { const s = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z); return n < 1e-6 ? o.set(0, 0, 0) : o.set(q.x, q.y, q.z).multiplyScalar(s * 2 * Math.atan2(n, q.w * s) / n) }
const rot = (v, o) => { const a = v.length(); return a < 1e-6 ? o.identity() : o.setFromAxisAngle(v.clone().divideScalar(a), a) }
/** follow = share of the chest's turn (nod, look aside, tilt); beat = how fast the spring is; soft = damping below 1 swings past; push = how much steps are felt; lead = seconds the head is ahead; reach = how far the neck goes forward in a fast move; stray = how far the chest may pull the eyes off the target; most = limit in radians; turn = from which angle to the chest the neck gets stiff, and the most it can do. */
export const FLOW = { follow: [0.1, 0.1, 0.4], beat: 18, soft: 0.72, lead: 0.08, reach: 0.3, stray: 0.26, push: [0, 4, 3.2], most: 0.3, turn: [0.65, 1.15] }
/** Where a fighter looks: at an enemy straight ahead. hold = how firmly (0 the motion alone, 1 only the enemy); swing = the head leans towards the shoulder that comes forward; chin = it goes down with it (both per radian of the chest's turn); alive = small slow movements of an alert head (nod, turn, tilt). */
export const GAZE = { at: [0, 1.38, 3.2], swing: 0.27, chin: 0.1, strike: 0.04, alive: [0.03, 0.065, 0.04], hold: { Sentinel_Attack: 0.9, Sentinel_Walk: 0.4, Sentinel_Mx_Ready: 0.8, Sentinel_Mx_Walk: 0.7, Sentinel_Mx_Run: 0.7, Sentinel_Mx_Slash: 0.92, Sentinel_Mx_Backhand: 0.92, Pathfinder_Mx_Ready: 0.75, Pathfinder_Mx_Walk: 0.6, Pathfinder_Mx_Run: 0.5, Pathfinder_Mx_Tap1: 0.95, Pathfinder_Mx_Tap2: 0.95, Pathfinder_Mx_Tap3: 0.95, Pathfinder_Mx_Tap4: 0.95, Pathfinder_Mx_Tap5: 0.95, Pathfinder_Mx_Combo5: 0.95 } }
/** Loose shoulders for motions that hold them still: the collar bone goes along with the arm's swing (with), hangs relaxed instead of pulled up (drop: left, right), rises with the breath (breath) and gives way a little to every step (step, radians per m/s2). The arm keeps its own direction. */
export const LOOSE = { is: /^Pathfinder_(Stand|Walk|Mx_(Ready|Walk|Run))$/, with: 0.6, drop: [0.15, 0.11], breath: 0.045, step: 0.006, most: 0.3, head: 2.2 }
// an archer stands side on: the face turns further over the shoulder, stays level and barely tilts (turn = extra radians before the neck gets stiff)
const ARCHER = { is: /^Pathfinder_Mx_(Tap|Combo)/, turn: 0.35, swing: 0.06, chin: 0 }
function shoulders(bones, rest, name) {
  const S = [['Left', 1], ['Right', -1]].map(([s, m]) => ({ m, c: bones[s + 'Shoulder'], a: bones[s + 'Arm'], way: rest[s + 'ForeArm'].clone().sub(rest[s + 'Arm']).normalize(), mean: V(), base: [Q(), Q()], put: [Q(), Q()] })), d = V(), e = V(), t = Q(), old = Q(); let live = false, on = 0, clock = 0, sink = 0, y0 = 0, v0 = 0
  const undo = () => { if (live) for (const s of S) { if (s.c.quaternion.equals(s.put[0])) s.c.quaternion.copy(s.base[0]); if (s.a.quaternion.equals(s.put[1])) s.a.quaternion.copy(s.base[1]) } }
  return { undo, reset() { undo(); live = false }, update(dt) {
    const want = LOOSE.is.test(name()) ? 1 : 0, y = bones.Hips.position.y, fresh = !live; on = fresh ? want : on + (want - on) * (1 - Math.exp(-dt / 0.12)); clock += dt
    if (fresh) { y0 = y; v0 = sink = 0 } else if (dt > 0) { const v = (y - y0) / dt; sink += (Math.max(-12, Math.min(12, (v - v0) / dt)) - sink) * (1 - Math.exp(-dt / 0.06)); y0 = y; v0 = v }
    for (const s of S) { s.base[0].copy(s.c.quaternion); s.base[1].copy(s.a.quaternion); d.copy(s.way).applyQuaternion(s.a.quaternion).applyQuaternion(s.c.quaternion); if (fresh) s.mean.copy(d); else s.mean.lerp(d, 1 - Math.exp(-dt / 1.2)).normalize()
      vec(t.setFromUnitVectors(s.mean, d), e).multiplyScalar(LOOSE.with); e.z += s.m * (LOOSE.breath * Math.sin(clock * 1.9) - LOOSE.drop[s.m > 0 ? 0 : 1] - LOOSE.step * sink); const l = e.length(); if (l > 1e-6) e.multiplyScalar(on * LOOSE.most * Math.tanh(l / LOOSE.most) / l)
      old.copy(s.c.quaternion); s.c.quaternion.premultiply(rot(e, t)); s.a.quaternion.premultiply(old).premultiply(t.copy(s.c.quaternion).invert()); s.put[0].copy(s.c.quaternion); s.put[1].copy(s.a.quaternion) }
    live = true } }
}
export function neckFlow(bones, rest, name = () => '') {
  const loose = shoulders(bones, rest, name)
  const neck = bones.Neck, head = bones.Head, base = [Q(), Q()], put = [Q(), Q()], mean = Q(), now = Q(), speed = V(), old = V(), pace = V(), pull = V(), e = V(), t = Q(), lever = V(), was = Q(), wasH = Q(), spin = V(), spinH = V(); let live = false, drive = 0, hold = 0, clock = 0, on = true
  const pose = () => { const q = Q(), p = V(), out = {}; for (const n of CHAIN) { p.add(bones[n].position.clone().applyQuaternion(q)); q.multiply(bones[n].quaternion); out[n] = { q: q.clone(), p: p.clone() } } return out }
  const undo = () => { loose.undo(); if (live) { if (neck.quaternion.equals(put[0])) neck.quaternion.copy(base[0]); if (head.quaternion.equals(put[1])) head.quaternion.copy(base[1]) } }
  // a neck cannot turn further than this, whatever the motion says
  const tame = (chest, h) => { const r = vec(chest.clone().invert().multiply(h), V()), a = r.length(), more = ARCHER.is.test(name()) ? ARCHER.turn : 0, x = FLOW.turn[0] + 0.25 * hold + more, y = FLOW.turn[1] + 0.2 * hold + more; if (a > x) r.multiplyScalar((x + (y - x) * Math.tanh((a - x) / (y - x))) / a); return chest.clone().multiply(rot(r, Q())) }
  return { get on() { return on }, set on(v) { undo(); live = false; on = v }, reset() { undo(); loose.reset(); live = false }, undo,
    update(dt) { if (!on) return; loose.update(dt); if (/^Pathfinder_(Tap\d|Combo|Finisher)$/.test(name())) { live = false; return } // these carry their own gaze (poses.js, look)
      base[0].copy(neck.quaternion); base[1].copy(head.quaternion); const w = pose(), chest = w.Spine2.q, want = GAZE.hold[name()] || 0; hold = live ? hold + (want - hold) * (1 - Math.exp(-dt / 0.09)) : want
      clock += dt; const [ax, ay, az] = GAZE.alive, calm = (1 - drive) * (LOOSE.is.test(name()) ? LOOSE.head : 1), life = [ax * calm * Math.sin(clock * 1.9 + 1), ay * calm * (0.7 * Math.sin(clock * 1.15) + 0.3 * Math.sin(clock * 2.7 + 2)), az * calm * Math.sin(clock * 0.83 + 0.6)]
      if (hold > 0.001) { const G = ARCHER.is.test(name()) ? { ...GAZE, ...ARCHER } : GAZE,  d = V().fromArray(GAZE.at).sub(w.Head.p), f = V().set(0, 0, 1).applyQuaternion(chest), y = Math.max(-1.2, Math.min(1.2, Math.atan2(f.x, f.z))) // to the enemy, leaning with the swing
        w.Head.q.slerp(Q().setFromEuler(new THREE.Euler(Math.atan2(-d.y, Math.hypot(d.x, d.z)) + G.chin * Math.abs(y) + GAZE.strike * drive + life[0], Math.atan2(d.x, d.z) + life[1], G.swing * y + life[2], 'YXZ')), hold) }
      if (!live) { mean.copy(chest); was.copy(chest); wasH.copy(w.Head.q); spin.set(0, 0, 0); spinH.set(0, 0, 0); drive = 0; now.copy(tame(chest, w.Head.q)); speed.set(0, 0, 0); old.copy(w.Neck.p); pace.set(0, 0, 0); pull.set(0, 0, 0); live = true }
      if (dt > 0) { mean.slerp(chest, 1 - Math.exp(-dt / 0.9)); const v = w.Neck.p.clone().sub(old).divideScalar(dt); old.copy(w.Neck.p); pull.lerp(v.clone().sub(pace).divideScalar(dt).clampLength(0, 16), 1 - Math.exp(-dt / 0.035)); pace.copy(v) }
      // where chest and head will be in a moment: the head moves first
      if (dt > 0) { const k = 1 - Math.exp(-dt / 0.03); spin.lerp(vec(chest.clone().multiply(was.clone().invert()), e).divideScalar(dt).clampLength(0, 14), k); spinH.lerp(vec(w.Head.q.clone().multiply(wasH.clone().invert()), e).divideScalar(dt).clampLength(0, 8), k); was.copy(chest); wasH.copy(w.Head.q); const go = Math.min(1, spin.length() / 7); drive += (go - drive) * (1 - Math.exp(-dt / (go > drive ? 0.05 : 0.22))) }
      const soon = rot(spin.clone().multiplyScalar(FLOW.lead), Q()).multiply(chest), look = rot(spinH.clone().multiplyScalar(FLOW.lead), Q()).multiply(w.Head.q)
      // part of the chest's turn away from its usual place, taken in the directions of the chest itself
      vec(mean.clone().invert().multiply(soon), e); e.set(e.x * FLOW.follow[0], e.y * FLOW.follow[1], e.z * FLOW.follow[2]).multiplyScalar(1 / (1 + e.length() / FLOW.stray)).applyQuaternion(mean); const goal = tame(chest, rot(e, Q()).multiply(look))
      lever.fromArray(FLOW.push).applyQuaternion(chest); const kick = lever.cross(pull).negate(), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n
      for (let i = 0; i < n && h > 0; i++) { vec(t.copy(goal).multiply(now.clone().invert()), e); speed.addScaledVector(e, FLOW.beat ** 2 * h).addScaledVector(kick, h).multiplyScalar(Math.exp(-2 * FLOW.soft * FLOW.beat * h)); now.premultiply(rot(speed.clone().multiplyScalar(h), t)).normalize() }
      const off = vec(now.clone().multiply(goal.clone().invert()), V()), a = off.length(); if (a > 1e-6) off.multiplyScalar(FLOW.most * Math.tanh(a / FLOW.most) / a)
      const hq = rot(off, Q()).multiply(goal), nq = chest.clone().multiply(rot(vec(chest.clone().invert().multiply(hq), e).multiplyScalar(0.48), Q()))
      nq.premultiply(rot(V().set(1, 0, 0).applyQuaternion(hq).multiplyScalar(FLOW.reach * drive), Q())) // only the neck: the face keeps its direction
      neck.quaternion.copy(chest.clone().invert().multiply(nq)); head.quaternion.copy(nq.clone().invert().multiply(hq)); put[0].copy(neck.quaternion); put[1].copy(head.quaternion) } }
}
