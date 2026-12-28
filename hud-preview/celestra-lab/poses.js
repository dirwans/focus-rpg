/* Own motions of the Celestra classes, written as places and directions in the world (metres, degrees; the figure looks along +z, its left is +x).
 * One pose: hips/chest/head = turn, at = shift of the hips; L and R: ball of the foot, heel (degrees up, below 0 = toes up), yaw,
 * arm, fore, hand = directions, palm = where the palm looks, curl of the fingers, lift of the shoulder. */
import * as THREE from 'three'
import { HOLD } from './fingers.js'

const V = (a) => new THREE.Vector3(...a), RAD = Math.PI / 180, ss = THREE.MathUtils.smoothstep, sin = (u) => Math.sin(u * Math.PI * 2), cos = (u) => Math.cos(u * Math.PI * 2)
const turn = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, 'YXZ'))
const mix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], k)]))
/** The enemy of the combat motions, in the world. */
export const LOOK_AT = [0, 1.1, 3.2]
/** Turn that brings the pair (main, side) of the rest pose onto the wanted pair. */
const frame = (m, s) => { const x = m.clone().normalize(), y = s.clone().addScaledVector(x, -s.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))) }
const onto = (m0, s0, m, s) => frame(m, s).multiply(frame(m0, s0).invert())

/** With a sword, `hand` is where the blade should point: the hand is bent at the wrist, as far as a wrist goes, so that a blade lying across the palm gets there. */
const SLANT = HOLD.sword.slant * RAD, bladeHand = (q) => { const P = V(q.palm), b = V(q.hand).normalize(), fore = V(q.fore).normalize(); P.addScaledVector(b, -P.dot(b)).normalize(); const f = b.clone().multiplyScalar(Math.sin(SLANT)).addScaledVector(b.clone().cross(P), -Math.cos(SLANT)), a = f.angleTo(fore), most = 0.6; return a > most ? f.lerp(fore, 1 - most / a).normalize() : f }
/** World turns D of all bones, and the place of the hips. */
export function solve(p, rest, D) {
  D.Hips = turn(...p.hips); D.Spine2 = turn(...p.chest); D.Head = turn(...p.head); const hip = rest.Hips.clone().add(V(p.at)), Z = V([0, 0, 1])
  for (const [s, m, q] of [['Left', 1, p.L], ['Right', -1, p.R]]) { const r = (n) => rest[s + n], bone = (a, b) => r(b).clone().sub(r(a))
    // leg: from the ball of the foot up to the ankle, then two bones to the hip
    const foot = turn(q.heel, q.yaw), ball = V(q.ball); ball.y += r('ToeBase').y + (q.heel < 0 ? 0.185 * Math.sin(-q.heel * RAD) : 0); const ankle = ball.sub(bone('Foot', 'ToeBase').applyQuaternion(foot)), top = r('UpLeg').clone().sub(rest.Hips).applyQuaternion(D.Hips).add(hip)
    const a = bone('UpLeg', 'Leg').length(), b = bone('Leg', 'Foot').length(), way = ankle.clone().sub(top), d = Math.min(way.length(), (a + b) * 0.9992), u = way.normalize(), c = (a * a + d * d - b * b) / (2 * a * d), pole = Z.clone().applyQuaternion(turn(0, q.yaw * 0.75 + p.hips[1] * 0.25)); pole.addScaledVector(u, -pole.dot(u)).normalize()
    const knee = u.clone().multiplyScalar(a * c).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - c * c))), shin = u.clone().multiplyScalar(d).sub(knee)
    D[s + 'UpLeg'] = onto(bone('UpLeg', 'Leg'), Z, knee, pole); D[s + 'Leg'] = onto(bone('Leg', 'Foot'), Z, shin, pole); D[s + 'Foot'] = foot; D[s + 'ToeBase'] = turn(Math.min(0, q.heel), q.yaw)
    // arm: the hand decides how much the forearm is twisted, the elbow how much the upper arm is
    const arm = V(q.arm).normalize(), fore = V(q.fore).normalize(), a0 = bone('Arm', 'ForeArm').normalize(), f0 = bone('ForeArm', 'Hand').normalize(), girdle = D[s + 'Shoulder'] = turn(0, 0, m * q.lift).multiply(D.Spine2), swing = new THREE.Quaternion().setFromUnitVectors(a0.clone().applyQuaternion(girdle), arm).multiply(girdle), hinge = arm.clone().cross(fore); D[s + 'Arm'] = swing
    // the arm swings out of the shoulder so that the elbow bends the way a real one does; twist.js spreads the turn
    if (hinge.length() > 0.2) { const to = onto(a0, V([-1, 0, 0]), arm, hinge), far = swing.angleTo(to); swing.slerp(to, Math.min(1, 1.9 / Math.max(far, 0.01)) * ss(hinge.length(), 0.2, 0.5)) }
    const h0 = bone('Hand', 'HandIndex1').normalize(), p0 = V([-m, 0, 0]); p0.addScaledVector(h0, -p0.dot(h0)).normalize(); const hand = onto(h0, p0, q.sword ? bladeHand(q) : V(q.hand), V(q.palm)); D[s + 'Hand'] = hand
    const free = new THREE.Quaternion().setFromUnitVectors(f0.clone().applyQuaternion(D[s + 'Arm']), fore).multiply(D[s + 'Arm']), held = new THREE.Quaternion().setFromUnitVectors(f0.clone().applyQuaternion(hand), fore).multiply(hand); D[s + 'ForeArm'] = free.slerp(held, 0.5)
    const flex = h0.clone().cross(p0).normalize(); for (let i = 1; i <= 3; i++) { D[s + 'HandIndex' + i] = hand.clone().multiply(new THREE.Quaternion().setFromAxisAngle(flex, q.curl * i * 0.7 * RAD)); D[s + 'HandThumb' + i] = hand.clone().multiply(new THREE.Quaternion().setFromAxisAngle(flex, q.curl * i * 0.2 * RAD)) } }
  // whole-body turns, for spins and flips (only poses that carry `root`): root = [x, z, yaw], flip = turn about the hips in the plane of the shot, look = how much the face goes to `LOOK_AT`
  if (p.root) { const [rx, rz, yaw] = p.root, Y = turn(0, yaw, 0), F = turn(p.flip, 0, 0)
    if (p.look > 0) { const t = V(LOOK_AT).sub(V([rx, 0, rz])).applyQuaternion(Y.clone().invert()).sub(hip).sub(V([0, 0.66, 0])), wrap = (a) => ((a % 360) + 540) % 360 - 180, rel = wrap(Math.atan2(t.x, t.z) / RAD - p.chest[1]), far = Math.abs(rel), eff = Math.sign(rel) * Math.min(far, 88) * (1 - ss(far, 115, 180)) // the neck turns so far and no further; behind her back the face comes round again
      D.Head.slerp(turn(Math.max(-35, Math.min(35, Math.atan2(-t.y, Math.hypot(t.x, t.z)) / RAD)), p.chest[1] + eff, 0), p.look) }
    const all = Y.clone().multiply(F); for (const k in D) D[k].premultiply(all); hip.applyQuaternion(Y).add(V([rx, 0, rz])) }
  return hip
}
/** Poses that name the place of a wrist: find the directions of upper arm and forearm that bring it there. */
const done = new Map(), set = (p, rest) => { if (!p.L.reach && !p.R.reach) return p; if (done.has(p)) return done.get(p); const o = structuredClone(p), H = turn(...p.hips), C = turn(...p.chest), at = rest.Hips.clone().add(V(p.at)), part = (a, b, q) => at.add(rest[b].clone().sub(rest[a]).applyQuaternion(q)), sl = (k) => new THREE.Quaternion().slerpQuaternions(H, C, k)
  part('Hips', 'Spine', H); part('Spine', 'Spine1', sl(0.3)); part('Spine1', 'Spine2', sl(0.66))
  for (const [k, s, m] of [['L', 'Left', 1], ['R', 'Right', -1]]) { const q = o[k]; if (!q.reach) continue; const top = at.clone().add(rest[s + 'Shoulder'].clone().sub(rest.Spine2).applyQuaternion(C)).add(rest[s + 'Arm'].clone().sub(rest[s + 'Shoulder']).applyQuaternion(turn(0, 0, m * q.lift).multiply(C))), a = rest[s + 'ForeArm'].distanceTo(rest[s + 'Arm']), b = rest[s + 'Hand'].distanceTo(rest[s + 'ForeArm']), w = V(q.reach).sub(top), d = Math.min(w.length(), (a + b) * 0.995), u = w.normalize(), c = Math.min(1, (a * a + d * d - b * b) / (2 * a * d)), n = V(q.pole); n.addScaledVector(u, -n.dot(u)).normalize()
    const e = u.clone().multiplyScalar(a * c).addScaledVector(n, a * Math.sqrt(1 - c * c)); q.arm = e.toArray().map((v) => v / a); q.fore = u.multiplyScalar(d).sub(e).toArray().map((v) => v / b); delete q.reach; delete q.pole } done.set(p, o); return o }
/** Through a list of [second, pose]; a foot that changes place is lifted on the way, one foot after the other. */
const through = (keys) => (t, rest) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const t0 = keys[i][0], t1 = keys[i + 1][0], a = set(keys[i][1], rest), b = set(keys[i + 1][1], rest), u = (t - t0) / (t1 - t0), pass0 = keys[i][2], pass1 = keys[i + 1][2], k = pass0 ? (pass1 ? u : 1 - (1 - u) ** 2) : pass1 ? u * u : ss(t, t0, t1), p = mix(a, b, k), far = (s) => Math.hypot(a[s].ball[0] - b[s].ball[0], a[s].ball[2] - b[s].ball[2]), both = far('L') > 0.03 && far('R') > 0.03
  for (const s of 'LR') if (far(s) > 0.03 && !(a.root && Math.max(a.at[1], b.at[1]) > 0.1)) { /* no stepping in a leap: both feet go with the body */ const f = both ? s === 'L' ? ss(u, 0, 0.5) : ss(u, 0.5, 1) : k; for (const n of ['ball', 'heel', 'yaw']) p[s][n] = mix(a[s][n], b[s][n], f); p[s].ball[1] += Math.min(0.07, far(s) * 0.25) * Math.sin(f * Math.PI) } return p }
const but = (a, b) => { const o = structuredClone(a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? but(o[k], b[k]) : b[k]; return o }

// ---- Arcanist: proud and sure. Tall chest, weight on one leg, one hand carries the spell, the other rests behind the back.
const A = { at: [0.034, -0.012, 0], hips: [0, -4, 5], chest: [-3, 3, -2], head: [-5, -5, 1],
  L: { ball: [0.062, 0, 0.06], heel: 0, yaw: 10, arm: [0.42, -0.84, -0.34], fore: [-0.8, -0.42, -0.36], hand: [-0.98, -0.12, 0.05], palm: [0, 0, -1], curl: 16, lift: 0 },
  R: { ball: [-0.17, 0, 0.1], heel: 0, yaw: -28, arm: [-0.3, -0.94, 0.04], fore: [-0.42, 0.74, 0.52], hand: [-0.62, 0.3, 0.7], palm: [0.1, 1, -0.1], curl: 13, lift: 0 } }
// ---- Oracle: soft and light. Feet close like a dancer, head tilted, both hands hold the spirit in front of the chest.
const O = { at: [-0.012, -0.004, 0.012], hips: [0, 6, -3], chest: [1, -2, 2], head: [1, 3, 8],
  L: { ball: [0.012, 0, 0.15], heel: 0, yaw: 6, arm: [0.32, -0.9, 0.28], fore: [-0.52, 0.12, 0.84], hand: [-0.62, 0.05, 0.75], palm: [-0.2, 1, 0], curl: 14, lift: -2 },
  R: { ball: [-0.03, 0, -0.02], heel: 28, yaw: -12, arm: [-0.32, -0.9, 0.28], fore: [0.52, 0.12, 0.84], hand: [0.62, 0.05, 0.75], palm: [0.2, 1, 0], curl: 14, lift: -2 } }


// ---- Sentinel: a knight. Planted wide, chest proud, sword low at the side, a fist on the hip. reach = place of the wrist, pole = where the elbow goes.
const S = { at: [0, -0.014, 0], hips: [0, 0, 0], chest: [-4, 0, 0], head: [-1, 0, 0],
  L: { ball: [0.15, 0, 0.075], heel: 0, yaw: 18, reach: [0.205, 1.135, 0.0], pole: [1, 0.05, -0.4], hand: [-0.55, -0.5, 0.65], palm: [-1, 0, -0.5], curl: 26, lift: 0 },
  R: { sword: 1, ball: [-0.15, 0, 0.075], heel: 0, yaw: -18, arm: [-0.36, -0.93, -0.02], fore: [-0.2, -0.95, 0.2], hand: [-0.2, -0.95, 0.12], palm: [1, 0, 0.35], curl: 62, lift: 0 } }
const SW = but(S, { at: [-0.02, -0.06, -0.05], hips: [0, -28, 0], chest: [-4, -40, 0], head: [2, -4, 0], L: { ball: [0.1, 0, 0.14], yaw: 6, reach: [0.12, 1.42, 0.36], pole: [0.8, -0.6, 0], hand: [-0.2, 0.35, 0.9], palm: [-0.5, -0.6, 0.4], curl: 12 }, R: { ball: [-0.16, 0, -0.17], yaw: -42, reach: [-0.27, 1.79, -0.16], pole: [-1, 0.2, 0.1], hand: [0.15, 0.75, -0.6], palm: [0.5, 0.45, 0.7], lift: 14 } })
const SU = but(S, { at: [-0.01, -0.03, -0.02], hips: [0, -10, 0], chest: [-4, -14, 0], R: { reach: [-0.36, 1.3, 0.34], pole: [-0.9, -0.5, -0.1], hand: [-0.12, 0.6, 0.8], palm: [0.95, -0.1, 0.2], lift: 5 } }) // on the way up: the blade passes in front, so that the arm does not flip over
const SR = but(S, { at: [0.0, -0.05, 0.02], hips: [2, 8, 0], chest: [2, 8, 0], R: { reach: [-0.26, 1.13, 0.44], pole: [-0.9, -0.4, -0.2], hand: [-0.2, -0.12, 1], palm: [0.95, 0.1, 0.15], lift: 2 } }) // on the way back: the blade passes the legs at arm's length
const SM = but(SW, { at: [-0.01, -0.1, 0.02], hips: [4, 5, 0], chest: [8, 10, 0], head: [4, 0, 0], L: { ball: [0.12, 0, -0.1], yaw: 30, reach: [0.36, 1.36, 0.1], pole: [0.6, -0.6, -0.5], hand: [0.5, 0.0, 0.8] }, R: { ball: [-0.1, 0.05, 0.2], yaw: -10, reach: [-0.16, 1.56, 0.42], pole: [-0.9, -0.5, 0], hand: [-0.05, 0.55, 0.8], palm: [0.9, -0.25, 0.1], lift: 8 } })
const SC = but(SM, { at: [0, -0.25, 0.12], hips: [10, 34, 0], chest: [24, 46, 0], head: [8, 6, 0], L: { ball: [0.15, 0, -0.46], heel: 36, yaw: 40, reach: [0.5, 1.3, -0.26], pole: [0.3, -0.6, -0.6], hand: [0.75, 0.1, -0.6], palm: [0, -1, 0], curl: 6, lift: 4 }, R: { ball: [-0.07, 0, 0.53], yaw: 0, reach: [0.17, 0.98, 0.52], pole: [-0.8, -0.3, 0.2], hand: [0.6, -0.62, 0.45], palm: [0.7, 0.1, -0.7], lift: 2 } })
// ---- Pathfinder: quick and curious. Weight on one leg, a hand on the hip, listening to the side; walks low and shoots side-on.
const P = { at: [-0.03, -0.014, 0], hips: [0, 4, -5], chest: [1, 0, 3], head: [1, 24, -5],
  L: { ball: [0.165, 0, 0.1], heel: 0, yaw: 32, arm: [0.32, -0.93, 0.14], fore: [0.16, -0.8, 0.55], hand: [0.2, -0.72, 0.66], palm: [-1, -0.1, 0.2], curl: 60, lift: 0 },
  R: { ball: [-0.055, 0, 0.05], heel: 0, yaw: -8, reach: [-0.215, 1.15, 0.0], pole: [-1, 0.05, -0.4], hand: [0.55, -0.5, 0.65], palm: [1, 0, -0.5], curl: 22, lift: 0 } }
const PN = but(P, { at: [0, -0.05, 0], hips: [0, -52, 0], chest: [6, -58, 0], head: [6, -6, 0], L: { ball: [0.03, 0, 0.34], yaw: -8, reach: [0.05, 1.42, 0.5], pole: [0.8, -0.6, 0], hand: [-0.05, 0.05, 1], palm: [-1, 0, 0] }, R: { ball: [-0.08, 0, -0.24], yaw: -70, reach: [-0.05, 1.4, 0.25], pole: [-0.9, -0.4, 0], hand: [0.1, 0.02, 1], palm: [1, 0, 0], curl: 48 } })
const PD = but(PN, { at: [0, -0.06, -0.02], hips: [0, -66, 0], chest: [-2, -74, 0], head: [1, -4, 3], L: { reach: [0.0, 1.6, 0.67], pole: [0.6, -0.8, 0], hand: [0, 0.05, 1], lift: 4 }, R: { reach: [-0.055, 1.62, 0.05], pole: [-0.9, 0.06, -0.55], hand: [0.05, 0, 1], lift: 12 } })
const PR = but(PD, { chest: [-3, -78, 0], R: { reach: [-0.13, 1.6, -0.07], hand: [0.1, 0.35, 0.9], curl: 6 } })

/** The Oracle with a staff in her hand: it stands upright at her right side, clear of the body, and the left hand alone holds the spirit. arms.js sets `held`. */
export const STAFF = { held: false }
const rest0 = (base, len, f) => ({ len, at: (t, rest) => { const p = structuredClone(set(base, rest)); f(p, sin(t / len), sin(t / len + 0.2)); return p } })
/** One leg of a walk. u: 0 the foot lands, up to 0.6 it carries, then it swings forward. */
const stride = (u, { reach, wide, land, push, lift, tip = 0 }) => { u = ((u % 1) + 1) % 1; const g = (u - 0.6) / 0.4, z = u < 0.6 ? reach - 2 * reach * u / 0.6 : -reach + 2 * reach * ss(g, 0, 1)
  return { ball: [wide, u < 0.6 ? 0 : lift * Math.sin(Math.min(1, g) * Math.PI), z + 0.12], heel: u < 0.12 ? tip + (land - tip) * (1 - ss(u, 0, 0.12)) : u < 0.6 ? tip + (push - tip) * ss(u, 0.32, 0.6) : push + (land - push) * ss(g, 0.05, 0.85) } }

const AG = but(A, { at: [0.02, -0.07, -0.09], hips: [4, 38, 0], chest: [6, 52, 0], head: [2, 12, 0], L: { ball: [0.17, 0, -0.33], yaw: 62, arm: [0.2, -0.8, 0.5], fore: [-0.6, 0.2, 0.75], hand: [-0.5, 0.5, 0.7], palm: [-0.7, 0.2, -0.6], curl: 22 }, R: { ball: [-0.08, 0, 0.2], heel: 14, yaw: 4, arm: [0.2, -0.75, 0.62], fore: [0.72, 0.15, 0.55], hand: [0.7, 0.35, 0.5], palm: [0.6, 0.1, -0.75], curl: 24 } })
const AT = but(A, { at: [0.0, -0.15, 0.07], hips: [3, 42, 0], chest: [4, 48, 0], head: [2, 6, 0], L: { ball: [0.17, 0, -0.33], yaw: 62, arm: [0.72, 0.38, -0.52], fore: [-0.12, 0.93, 0.32], hand: [0.05, 0.75, 0.65], palm: [-0.1, -0.6, 0.8], curl: 24, lift: 14 }, R: { ball: [-0.07, 0, 0.42], heel: 0, yaw: 2, arm: [-0.16, 0.0, 0.98], fore: [-0.02, 0.08, 1], hand: [0, 0.82, 0.56], palm: [0, -0.5, 0.85], curl: 4, lift: 6 } })
const OD = but(O, { at: [0, -0.075, 0.03], hips: [8, 4, 0], chest: [14, 0, 0], head: [20, 0, 3], L: { heel: 6, arm: [0.24, -0.93, 0.26], fore: [-0.42, -0.45, 0.78], hand: [-0.5, -0.35, 0.78], curl: 18 }, R: { heel: 34, arm: [-0.24, -0.93, 0.26], fore: [0.42, -0.45, 0.78], hand: [0.5, -0.35, 0.78], curl: 18 } })
const OU = but(O, { at: [0, 0.066, 0.055], hips: [-3, 4, 0], chest: [-15, 0, 0], head: [-32, 0, 0], L: { ball: [0.03, 0, 0.13], heel: 46, yaw: 5, arm: [0.88, 0.45, 0.12], fore: [0.78, 0.6, 0.14], hand: [0.9, 0.46, 0.14], palm: [-0.4, 0.9, 0.2], curl: 5, lift: 20 }, R: { ball: [-0.03, 0, 0.04], heel: 48, yaw: -5, arm: [-0.88, 0.45, 0.12], fore: [-0.78, 0.6, 0.14], hand: [-0.9, 0.46, 0.14], palm: [0.4, 0.9, 0.2], curl: 5, lift: 20 } })
const OV = but(OU, { chest: [-18, 0, 0], L: { arm: [0.85, 0.51, 0.08] }, R: { arm: [-0.85, 0.51, 0.08] } })

// ---- Sentinel at rest, for showing her off: weight on the right leg, hip out, sword a little raised, slow breathing.
export const IDLE = { weight: 1.1, hip: 1.35, sword: -0.45, breath: 1, period: 3.6 }
export const IDLE_SLIDERS = [['weight', 0, 1.5, 0.05, 'Weight on one leg'], ['hip', 0, 2, 0.05, 'Hip and shoulder tilt'], ['sword', -1.2, 0.9, 0.02, 'Sword raised'], ['breath', 0, 2.5, 0.05, 'Breathing depth'], ['period', 2.5, 6, 0.1, 'Breath length (s)']]
let idleBase = null
const idleMade = () => { const w = IDLE.weight, h = IDLE.hip; return but(S, { at: [-0.048 * w, -0.014 - 0.016 * w, 0], hips: [0, -7 * w, -6 * h], chest: [-5, 5 * w, 4 * h], head: [-2, 9, -4 * h],
  L: { ball: [0.15, 0, 0.075 + 0.09 * w], yaw: 26, heel: 9 * w, reach: [0.215, 1.12, -0.01] }, R: { ball: [-0.115, 0, 0.01], yaw: -16, arm: undefined, fore: undefined, reach: [-0.31, 1.05, 0.17], pole: [-1, 0.1, -0.7], hand: [-0.5, IDLE.sword, 0.85], palm: [1, 0.05, 0.25] } }) }

const OS = but(O, { R: { sword: 1, arm: [-0.42, -0.9, 0.06], fore: [-0.16, -0.2, 0.96], hand: [-0.1, 0.98, 0.1], palm: [1, 0, 0.1], curl: 62, lift: 0 } }), sway = (p, b, c) => { p.at[1] += c * 0.003; p.at[0] += b * 0.006; p.chest[0] -= c; p.chest[2] += b; p.head[2] += b * 1.6; for (const s of 'LR') { p[s].fore[1] += c * 0.07; p[s].heel += s === 'R' ? c * 2 : 0 } }
const ORACLE_BARE = rest0(O, 5.6, sway), ORACLE_STAFF = rest0(OS, 5.6, sway), CAST_BARE = through([[0, O], [0.7, OD], [0.85, OD], [1.55, OU], [2.45, OV], [3.4, O]]), CAST_STAFF = through([[0, OS], [0.7, OD], [0.85, OD], [1.55, OU], [2.45, OV], [3.4, OS]])
export const POSE = {
  Sentinel_Idle: { get len() { return IDLE.period }, reset() { idleBase = null }, at(t, rest) { idleBase ||= idleMade(); const p = structuredClone(set(idleBase, rest)), c = sin(t / IDLE.period) * IDLE.breath, d = sin(t / IDLE.period - 0.12) * IDLE.breath
    p.chest[0] -= c * 1.8; p.head[0] += d * 0.9; p.at[1] += c * 0.0035; p.L.lift += c * 2; p.R.lift += c * 2; p.L.arm = p.L.arm.map((v, i) => v + (i ? 0 : c * 0.008)); p.R.hand[1] += d * 0.025; return p } },
  Arcanist_Stand: rest0(A, 5, (p, b, c) => { p.at[0] += b * 0.004; p.chest[0] -= c * 1.1; p.head[1] += b * 4; p.L.lift += c * 1.2; p.R.lift += c * 1.2; p.R.fore[1] += c * 0.05; p.R.curl += b * 4 }),
  Arcanist_Walk: { len: 1.24, at: (t) => { const u = t / 1.24, w = { reach: 0.29, land: -17, push: 48, lift: 0.055 }, c = cos(u - 0.04), n = sin(u - 0.05)
    return { at: [0.018 * n, -0.024 - 0.012 * cos(2 * u), 0], hips: [2, -9 * c, 4 * n], chest: [-3, 7 * c, -2 * n], head: [-5 + 1.8 * cos(2 * u - 0.12), 4 * cos(u - 0.12), -2.2 * sin(u - 0.12)],
      L: { ...stride(u, { ...w, wide: 0.032 }), yaw: 7, arm: [0.34, -0.92, -0.1 - 0.3 * c], fore: [0.26, -0.93, 0.16 - 0.32 * c], hand: [0.3, -0.9, 0.18 - 0.2 * c], palm: [-0.7, -0.1, -0.7], curl: 15, lift: 0 },
      R: { ...stride(u + 0.5, { ...w, wide: -0.032 }), yaw: -7, arm: [-0.34, -0.92, 0.02 + 0.26 * c], fore: [-0.34, -0.8, 0.3 + 0.28 * c], hand: [-0.45, -0.55, 0.65], palm: [0.1, -0.9, -0.4], curl: 9, lift: 0 } } } },
  Arcanist_Cast: { len: 2.7, at: through([[0, A], [0.62, AG], [0.86, AG], [1.04, AT], [1.75, but(AT, { at: [0, -0.158, 0.082] })], [2.7, A]]) },
  Oracle_Stand: { len: 5.6, at: (t, rest) => (STAFF.held ? ORACLE_STAFF : ORACLE_BARE).at(t, rest) },
  Oracle_Walk: { len: 1.02, at: (t) => { const u = t / 1.02, w = { reach: 0.165, land: 12, push: 52, lift: 0.04, tip: 17 }, c = cos(u - 0.04), n = sin(u - 0.05), up = cos(2 * u)
    return { at: [0.012 * n, 0.012 - 0.007 * up, 0.01], hips: [1, -7 * c, 3 * n], chest: [-3, 4 * c, -3 * n], head: [2 + 2 * cos(2 * u - 0.12), 3 * cos(u - 0.12), 3.5 * sin(u - 0.12) + 3],
      L: { ...stride(u, { ...w, wide: 0.018 }), yaw: 5, arm: [0.56, -0.82, -0.02 - 0.12 * c], fore: [0.62, -0.68, 0.3 - 0.1 * c], hand: [0.86, 0.02 + 0.1 * up, 0.42], palm: [0.1, -1, 0], curl: 6, lift: 2 },
      R: { ...stride(u + 0.5, { ...w, wide: -0.018 }), yaw: -5, arm: [-0.56, -0.82, -0.02 + 0.12 * c], fore: [-0.62, -0.68, 0.3 + 0.1 * c], hand: [-0.86, 0.02 + 0.1 * up, 0.42], palm: [-0.1, -1, 0], curl: 6, lift: 2 } } } },
  Sentinel_Stand: rest0(S, 4.6, (p, b, c) => { p.chest[0] -= c * 1.4; p.head[1] += b * 5; p.L.lift += c * 1.5; p.R.lift += c * 1.5; p.R.hand[0] += b * 0.03 }),
  Sentinel_Walk: { len: 1.12, at: (t) => { const u = t / 1.12, w = { reach: 0.3, land: -16, push: 44, lift: 0.055 }, c = cos(u - 0.04), n = sin(u - 0.05)
    return { at: [0.012 * n, -0.026 - 0.013 * cos(2 * u), 0], hips: [2, -7 * c, 2 * n], chest: [-3, 7 * c, 0], head: [-1 + 2 * cos(2 * u - 0.12), 4 * cos(u - 0.12), -2 * sin(u - 0.12)],
      L: { ...stride(u, { ...w, wide: 0.06 }), yaw: 8, arm: [0.32, -0.92, -0.05 - 0.42 * c], fore: [0.12, -0.85, 0.36 - 0.4 * c], hand: [0.08, -0.85, 0.4 - 0.4 * c], palm: [-1, 0, 0], curl: 46, lift: 0 },
      R: { ...stride(u + 0.5, { ...w, wide: -0.06 }), sword: 1, yaw: -8, arm: [-0.36, -0.92, -0.04 + 0.2 * c], fore: [-0.18, -0.93, 0.26 + 0.16 * c], hand: [-0.12, -0.9, 0.3 + 0.12 * c], palm: [1, 0, 0.12], curl: 62, lift: 0 } } } },
  Sentinel_Attack: { len: 2.35, at: through([[0, S], [0.24, SU, true], [0.5, SW], [0.6, SW], [0.73, SM], [0.86, SC], [1.35, but(SC, { at: [0, -0.26, 0.128] })], [1.9, SR, true], [2.35, S]]) },
  Pathfinder_Stand: rest0(P, 5.2, (p, b, c) => { p.chest[0] -= c; p.head[1] += b * 9; p.head[2] -= b * 2; p.at[0] += b * 0.005; p.L.lift += c; p.R.lift += c }),
  Pathfinder_Walk: { len: 1.0, at: (t) => { const u = t / 1.0, w = { reach: 0.24, land: 4, push: 50, lift: 0.075, tip: 5 }, c = cos(u - 0.04), n = sin(u - 0.05)
    return { at: [0.012 * n, -0.1 - 0.01 * cos(2 * u), -0.03], hips: [12, -8 * c, 2 * n], chest: [22, 5 * c, 0], head: [4 + 2.2 * cos(2 * u - 0.12), 7 * sin(u), -2 * sin(u - 0.12)],
      L: { ...stride(u, { ...w, wide: 0.05 }), yaw: 8, arm: [0.36, -0.88, 0.2 - 0.12 * c], fore: [0.14, -0.55, 0.8], hand: [0.14, -0.45, 0.88], palm: [-1, -0.15, 0], curl: 60, lift: 0 },
      R: { ...stride(u + 0.5, { ...w, wide: -0.05 }), yaw: -8, arm: [-0.42, -0.85, -0.14 + 0.2 * c], fore: [-0.12, -0.72, 0.66 + 0.1 * c], hand: [-0.05, -0.5, 0.85], palm: [0.8, -0.6, 0], curl: 18, lift: 0 } } } },
  Pathfinder_Shoot: { len: 3, bow: (t) => ({ hold: t > 0.5 && t < 1.78, fly: t >= 1.78 && t < 2.05 ? t - 1.78 : 0 }), at: through([[0, P], [0.5, PN], [1.15, PD], [1.76, PD], [1.84, PR], [2.2, PR], [3, P]]) },
  Oracle_Cast: { len: 3.4, at: (t, rest) => (STAFF.held ? CAST_STAFF : CAST_BARE)(t, rest) },
}
/** When the string is held and the arrow flies in a Mixamo motion. */
// the five taps: [string taken, arrow leaves] in seconds, one row per shot; two = a pair of arrows, big = the charged one
const shots = (rows) => (t) => { for (const [a, b, more] of rows) if (t >= a && t < b + 0.27) return { ...more, hold: t < b, fly: t >= b ? t - b : 0 }; return { hold: false } }
const TAP = [[0.36, 0.72], [0.18, 0.6], [0.2, 0.94, { two: true }], [0.12, 0.74], [0.44, 2.25, { big: true }]], TAP_AT = [0, 1.067, 2, 3.3, 4.867] // TAP_AT: where each tap starts in the combo
export const STRING = { ...Object.fromEntries(TAP.map((r, i) => ['Pathfinder_Mx_Tap' + (i + 1), shots([r])])), Pathfinder_Mx_Combo5: shots(TAP.map(([a, b, more], i) => [a + TAP_AT[i], b + TAP_AT[i], more])), Pathfinder_Mx_Shoot: (t) => ({ hold: t > 0.72 && t < 1.9, fly: t >= 1.9 && t < 2.17 ? t - 1.9 : 0 }) }
/** What makes a class. The body is the same for all; build (0 to 1) only gives the melee class lean muscle (muscle.js), a few millimetres. */
export const CLASSES = [
  { id: 'Sentinel', role: 'Sword', act: 'Attack', face: 'sentinel', hair: 'ponytail', color: '#e0aa4a', speed: 1.35, build: 1, weapon: 'sword' },
  { id: 'Pathfinder', role: 'Bow', act: 'Shoot', face: 'pathfinder', hair: 'windswept', color: '#55a56c', speed: 1.1, weapon: 'bow' },
  { id: 'Arcanist', role: 'Mage', act: 'Cast', face: 'female', hair: 'long', color: '#c6cedf', speed: 1.1 },
  { id: 'Oracle', role: 'Summoner', act: 'Cast', face: 'oracle', hair: 'twin', color: '#eda3bd', speed: 0.7 },
]
export { through, but, P, PN, PD, PR }
