/* Two-handed axe motions for the 3D mecha: plays clips/axe-*.json through the fight solver (motion-lab/combat-pose.js, used as it is).
 * The solver locks both hands to the shaft and keeps weapon and arms out of the armour; this file gives it trunk, feet, right hand and shaft from the clip.
 * Every motion begins and ends in the approved axe stance (the guard of the fight rig), which is not changed here.
 *   const A = axeMotion(M, P)          M = mecha(), P = combatPose(M)
 *   A.add(json)                        once per clip
 *   A.pose(name, t)                    t in seconds, any order; name null = stance. The first call per armour and axe records the motion (about half a second)
 * World: x+ = toward the enemy, y+ = up, z+ = toward the camera. */
import * as THREE from 'three'
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { clamp, lerp } = THREE.MathUtils, UP = V(0, 1, 0)
const soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }, SIDES = ['Right', 'Left'], TRUNK = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Head']

/** Per motion, by eye: rate = speed, into / out = seconds from and to the stance, hits = moments of impact (seconds in the clip), from / to = part of the clip, slide = how far the right hand comes down the shaft (0 = at the axe head as in the stance, 1 = near the middle), crisp = how many frames the arms are smoothed to each side (4 when left out), carry = the axe stays at the shoulder and only the body moves, drop = seconds in which the left hand lets go, and takes the shaft again, lie = metres by which the armoured back is thicker than the body of the clip and the seconds in which it lies, limp = per leg the seconds in which it stops standing and simply follows the clip, and stands again, end 'stay' = no way back to the stance. */
export const MOVES = {
  chop: { label: 'Chop', rate: 1, into: 0.36, out: 0.42, hits: [0.68], slide: 1 },
  side: { label: 'Side cut', rate: 1, into: 0.34, out: 0.45, hits: [0.6], slide: 1 },
  spin: { label: 'Spin cut', rate: 1, into: 0.4, out: 0.5, hits: [0.85], slide: 1 },
  leap: { label: 'Leap slam', rate: 1, into: 0.42, out: 0.5, hits: [1.17], slide: 1 },
  combo: { label: 'Three-cut combo', rate: 1, into: 0.34, out: 0.45, hits: [0.9, 1.6, 2.4], slide: 1 },
  sweep: { label: 'Low sweep', rate: 1, into: 0.12, out: 0.24, hits: [0.47], slide: 1, crisp: 2 },
  rise: { label: 'Rising backhand', rate: 1, into: 0.2, out: 0.24, hits: [0.635], slide: 1, crisp: 2 },
  cross: { label: 'Cross cut', rate: 1, into: 0.2, out: 0.24, hits: [0.62, 0.955], slide: 1, crisp: 2 },
  slam: { label: 'Overhead slam', rate: 1, into: 0.2, out: 0.24, hits: [0.8], slide: 1, crisp: 2 },
  whirl: { label: 'Whirlwind smash', rate: 1, into: 0.2, out: 0.24, hits: [0.635, 1.19], slide: 1, crisp: 2 },
  hit: { label: 'Hit', rate: 1, into: 0.14, out: 0.4, hits: [], slide: 0, carry: true },
  fall: { label: 'Knockdown', rate: 1, into: 0.1, out: 0.5, hits: [], slide: 0, carry: true, lie: [0.12, 0.2, 0.34, 1.25, 1.6], drop: [0.08, 0.36, 1.4, 1.95], limp: { Left: [0, 0.08, 1.35, 1.6], Right: [0, 0.08, 1.1, 1.35] } },
}
/** On the back: the left hand lets go and the axe lies on the ground beside the body (seen from the chest, metres). */
const LAID = { at: [-0.52, -0.3, 0.05], rod: [-0.62, 0.78, 0], left: [0.5, -0.36, 0.05] }

/** 0 -> 1 between a and b, back to 0 between c and d. */
const during = (t, [a, b, c = Infinity, d = Infinity]) => soft((t - a) / (b - a)) * (c < Infinity ? 1 - soft((t - c) / (d - c)) : 1)

export function axeMotion(M, P) {
  const clips = {}, m4 = new THREE.Matrix4(), info = { w: 0, root: V() }
  /** Feet that stand on the ground get one fixed place per stand, so they cannot slide. */
  function plant(c) {
    const n = c.n, out = {}; for (const d of SIDES) {
      const b = Array.from({ length: n }, (_, i) => V(...c.ball[d].slice(i * 3, i * 3 + 3))), low = Math.min(...b.map((v) => v.y)), speed = (i) => { const a = b[Math.max(0, i - 1)], e = b[Math.min(n - 1, i + 1)]; return Math.hypot(e.x - a.x, e.z - a.z) / 2 * c.fps }
      const down = b.map((v, i) => v.y < low + 0.045 && speed(i) < 0.45), fix = b.map(() => null), list = []
      for (let i = 0; i < n; i++) if (down[i]) { let e = i; while (e + 1 < n && down[e + 1]) e++; if (e - i >= 2 || i === 0 || e === n - 1) { const m = V(); for (let k = i; k <= e; k++) m.add(b[k]); m.multiplyScalar(1 / (e - i + 1)); m.y = low; for (let k = i; k <= e; k++) fix[k] = m.clone().sub(b[k]); list.push([i, e]) } i = e }
      let last = -1; for (let i = 0; i < n; i++) if (fix[i]) last = i; else { let e = i; while (e < n && !fix[e]) e++; const a = last >= 0 ? fix[last] : V(), z = e < n ? fix[e] : V(), l = last < 0 ? i - 1 : last; for (let k = i; k < e; k++) fix[k] = a.clone().lerp(z, soft((k - l) / (e - l))); i = e - 1 }
      out[d] = { at: b.map((v, i) => v.clone().add(fix[i]).setY(Math.max(0, v.y + fix[i].y - low))), stands: list, own: own(list, n) } }
    return out
  }
  /** 1 = the foot stands where the stance wants it, 0 = where the clip puts it, seen from the body. It changes only while the foot is in the air. */
  function own(list, n) { const a = Array(n).fill(1); if (list.length < 3) return a; const [, e0] = list[0], [s1] = list[1], [, e1] = list.at(-2), [s2] = list.at(-1); for (let i = 0; i < n; i++) a[i] = i <= s1 ? 1 - soft((i - e0) / (s1 - e0)) : i >= e1 ? soft((i - e1) / (s2 - e1)) : 0; return a }
  function add(c) {
    const v = (a, i) => V(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), q = (a, i) => new THREE.Quaternion(...a.slice(i * 4, i * 4 + 4)), F = plant(c), mid = Array.from({ length: c.n }, (_, i) => v(c.mid, i))
    // path of the whole body over the ground, smoothed; it starts at 0 and ends at the full distance
    const g = mid.map((_, i) => { const s = V(); let W = 0; for (let k = -9; k <= 9; k++) { const w = Math.exp(-k * k / 30), j = clamp(i + k, 0, c.n - 1); s.addScaledVector(mid[j], w); W += w } return s.multiplyScalar(1 / W).setY(0) }), g0 = g[0].clone(), a = mid[0].clone().setY(0), z = mid[c.n - 1].clone().setY(0)
    const way = g.map((p, i) => p.clone().sub(g0).lerp(z.clone().sub(a), soft((i - c.n + 10) / 9)).multiplyScalar(soft(i / 6)))
    clips[c.name] = { c, F, mid, way, q: Object.fromEntries(Object.keys(c.q).map((n) => [n, Array.from({ length: c.n }, (_, i) => q(c.q[n], i))])), knee: Object.fromEntries(SIDES.map((d) => [d, Array.from({ length: c.n }, (_, i) => { const s = V(); for (let j = -4; j <= 4; j++) s.addScaledVector(v(c.knee[d], clamp(i + j, 0, c.n - 1)), Math.exp(-j * j / 6)); return s.normalize() })])), hand: Array.from({ length: c.n }, (_, i) => v(c.hand, i)), rod: Array.from({ length: c.n }, (_, i) => v(c.rod, i)), length: (c.n - 1) / c.fps }; const k = clips[c.name]
    // which way the axe head travels, seen in the world, times how much it is swinging (0-1): the edge leads the cut
    const dir = k.rod.map((v, i) => v.clone().normalize().applyQuaternion(k.q.Spine2[i])), raw = dir.map((v, i) => { const d = dir[Math.min(i + 1, c.n - 1)].clone().sub(dir[Math.max(0, i - 1)]).multiplyScalar(c.fps / 2), z = d.length(); return d.setLength(soft((z - 2.5) / 4) + 1e-6) })
    k.cut = raw.map((_, i) => { const s = V(); let W = 0; for (let j = -3; j <= 3; j++) { const w = Math.exp(-j * j / 4); s.addScaledVector(raw[clamp(i + j, 0, c.n - 1)], w); W += w } return s.multiplyScalar(1 / W) })
  }
  const skel = () => M.sk[M.cls + (M.cls === 'warrior' && M.on.armor || 0)], joint = (n) => V().setFromMatrixPosition(skel().bind[n]), rest = (n) => Q().setFromRotationMatrix(m4.extractRotation(skel().bind[n]))
  /** Where the approved stance puts the balls of the feet. */
  let home = null, made = ''; function stance(G) {
    const id = M.cls + M.on.armor + M.on.weapon; if (made === id) return home; made = id; home = {}; const s = M.hero.scale.x
    P.apply(G, 0, 0, { k: 0, top: 0, q: Object.fromEntries(TRUNK.map((n) => [n, Q()])), mid: V(), toe: null, foot: (d, at, knee, turn) => { home[d] = joint(d + 'ToeBase').sub(joint(d + 'Foot')).multiplyScalar(s).applyQuaternion(turn).add(at) } })
    const chest = M.bones.Spine2.getWorldQuaternion(Q()).multiply(rest('Spine2').invert()).invert(), pos = (n) => M.bones[n].getWorldPosition(V()); home.hand = pos('RightHand').sub(pos('Spine2')).applyQuaternion(chest).divideScalar(s); home.rod = V(0, 1, 0).applyQuaternion(M.grip.getWorldQuaternion(Q())).applyQuaternion(chest); return home }
  /** The shaft turns inside the fists so that the edge leads the swing. Both sides of the axe cut, so it takes the shorter way. */
  let roll = 0; function edge(cut, frames) {
    const item = M.guns[M.on.weapon]?.gun && M.guns[M.on.weapon]; if (!item) return; const g = M.grip.getWorldQuaternion(Q()), y = V(0, 1, 0).applyQuaternion(g), was = V(1, 0, 0).applyQuaternion(item.getWorldQuaternion(Q())), e = cut.clone().addScaledVector(y, -cut.dot(y)), k = Math.min(1, e.length()); let to = 0
    if (k > 0.02) { e.normalize(); to = Math.atan2(V().crossVectors(was, e).dot(y), was.dot(e)); if (to > Math.PI / 2) to -= Math.PI; if (to < -Math.PI / 2) to += Math.PI; to *= k }
    roll = frames ? roll + clamp(to - roll, -0.16 * frames, 0.16 * frames) : to; item.quaternion.premultiply(Q().setFromAxisAngle(UP, roll)); item.updateMatrixWorld(true) }
  const nudge = V() // hips toward a foot that the leg cannot reach
  function solve(name, t = 0, frames = 0) {
    const G = window.ArcadeMoves.SETS.axe.guard, C = clips[name], o = MOVES[name]; info.root.set(0, 0, 0); info.w = 0
    if (!C) { P.apply(G, 0, frames); edge(V(), frames); return }
    if (made !== M.cls + M.on.armor + M.on.weapon) frames = 0; const H = stance(G), n = C.c.n - 1
    const s = M.hero.scale.x, S = skel(), f = clamp(t * C.c.fps, 0, C.c.n - 1), i = Math.min(Math.floor(f), C.c.n - 2), u = f - i, mixV = (a) => a[i].clone().lerp(a[i + 1], u), mixQ = (a) => a[i].clone().slerp(a[i + 1], u)
    const w = soft(t / o.into) * (o.end === 'stay' ? 1 : soft((C.length - t) / o.out)), L = (...n) => n.slice(1).reduce((z, m, k) => z + joint(n[k]).distanceTo(joint(m)), 0) * s, leg = L('RightUpLeg', 'RightLeg', 'RightFoot'), arm = L('RightArm', 'RightForeArm', 'RightHand')
    const way = mixV(C.way).multiplyScalar(leg), rel = (v) => v.multiplyScalar(leg).sub(way), toeY = joint('RightToeBase').y * s - (joint('RightFoot').y - S.foot) * s // ball of the foot above the ground
    const mid = mixV(C.mid); mid.x -= C.mid[0].x; mid.z -= C.mid[0].z; rel(mid); mid.add(nudge); if (o.lie) mid.y += o.lie[0] * during(t, o.lie.slice(1))
    const q = Object.fromEntries(TRUNK.map((n) => [n, mixQ(C.q[n])])), toe = {}, legs = info.legs = {}
    const foot = (d, at, knee, turn) => {
      const arch = joint(d + 'ToeBase').sub(joint(d + 'Foot')).multiplyScalar(s), A = C.F[d].at, B = C.F[d === 'Left' ? 'Right' : 'Left'].at, h = H[d], hB = H[d === 'Left' ? 'Right' : 'Left'], keep = lerp(C.F[d].own[i], C.F[d].own[i + 1], u)
      // first and last stand: where the stance puts the foot; steps in between: where the clip has it, seen from the middle between the feet
      const from = h.clone().sub(A[0].clone().multiplyScalar(leg)), to = h.clone().add(C.way[n].clone().multiplyScalar(leg)).sub(A[n].clone().multiplyScalar(leg)), free = h.clone().add(hB).sub(A[0].clone().add(B[0]).multiplyScalar(leg)).multiplyScalar(0.5), stay = o.end === 'stay', last = C.F[d].stands.at(-1)?.[0] ?? n, prev = C.F[d].stands.at(-2)?.[1] ?? 0
      const shift = from.lerp(to, stay ? 0 : soft((f - prev) / Math.max(1, last - prev))).lerp(free, 1 - keep), q0 = C.q[d + 'Foot'][0].clone().slerp(C.q[d + 'Foot'][n], stay ? 0 : soft((f - prev) / Math.max(1, last - prev))), own = Q().slerp(turn.clone().multiply(q0.clone().invert()), keep)
      const ball = mixV(A).multiplyScalar(leg).add(shift).sub(way); ball.y = toeY + mixV(A).y * leg
      const qf = own.multiply(mixQ(C.q[d + 'Foot'])); at.copy(ball).sub(arch.applyQuaternion(qf)); knee.normalize(); { const line = (a, b) => a.clone().sub(b).normalize(), hinge = V().crossVectors(line(mixV(A), mixV(C.mid)), mixV(C.knee[d])).normalize(), to = V().crossVectors(hinge, line(ball, M.bones[d + 'UpLeg'].getWorldPosition(V()))).normalize(); knee.applyQuaternion(Q().slerp(Q().setFromUnitVectors(knee, to), w)) } /* the knee bends around the same axis as in the clip */ turn.copy(qf); legs[d] = ball.clone().add(way)
      const qt = qf.clone().multiply(mixQ(C.q[d + 'Foot']).invert()).multiply(mixQ(C.q[d + 'ToeBase'])); toe[d] = qf.clone().multiply(rest(d + 'Foot')).invert().multiply(qt.multiply(rest(d + 'ToeBase')))
    }
    const sh = joint('RightArm').add(joint('LeftArm')).multiplyScalar(0.5).sub(joint('Spine2')), at = mixV(C.hand).multiplyScalar(arm / s).add(sh), rod = mixV(C.rod).normalize(), laid = o.drop ? during(t, o.drop) : 0
    if (o.carry) { at.copy(H.hand); rod.copy(H.rod) } else { const b = joint('LeftArm').sub(joint('Spine2')), l = at.clone().addScaledVector(rod, -0.2).sub(b), far = l.length() - arm / s * 0.9; if (far > 0) at.addScaledVector(l.normalize(), -far) } // the left hand must reach the shaft too
    const left = V(0.16, -0.42, 0.3); if (laid) { at.lerp(V(...LAID.at), laid); rod.lerp(V(...LAID.rod), laid).normalize(); left.lerp(V(...LAID.left), laid) }
    const hold = { k: w, at: at.toArray(), rod: rod.toArray(), up: [0, 0, 1], left: left.toArray() }
    const k = w * o.slide, p = { ...G, li: laid > 0.6 ? laid : 0, two: 1 - laid, gs: lerp(Math.min(G.gs, 112), 10, k), tw: lerp(G.tw, -72, k), ne: lerp(G.ne, 1, w), pl: 0, rl: 0 }
    P.apply(p, way.x, frames, { k: w, top: w, dip: 0.5, q, mid, foot, toe, hold }); P.outer.position.z += way.z; P.outer.updateMatrixWorld(true); if (o.limp) for (const d of SIDES) { const k = during(t, o.limp[d]); if (k) for (const n of ['UpLeg', 'Leg', 'Foot', 'ToeBase']) { const b = M.bones[d + n], own = b.parent.getWorldQuaternion(Q()).invert().multiply(mixQ(C.q[d + n])).multiply(rest(d + n)); b.quaternion.slerp(own, k); b.updateMatrixWorld(true) } } { const flat = V().crossVectors(V(0, 1, 0).applyQuaternion(M.grip.getWorldQuaternion(Q())), UP); edge(laid ? flat.setLength(laid) : mixV(C.cut).multiplyScalar(w), frames) } /* on the ground the blade lies flat */ info.root.copy(way); info.w = w; info.leg = leg
  }

  // ---- recording: every motion is solved once per armour and axe, smoothed, and then only played back
  const ARMS = ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand'], axe = () => M.guns[M.on.weapon], turn = (b, q) => { const w = b.parent.getWorldQuaternion(Q()); b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); b.updateMatrixWorld(true) }, spot = (n) => M.bones[n].getWorldPosition(V())
  /** Left fist exactly onto the shaft: the hand keeps its rotation, upper arm and forearm follow. Returns what is left of the error in metres. */
  function lock(k, c = null) {
    const root = M.hands.Left.root, inFist = M.grip.position, palm = () => root.localToWorld(inFist.clone().setX(0)), y = V(0, 1, 0).applyQuaternion(M.grip.getWorldQuaternion(Q())), g = M.grip.getWorldPosition(V()); let left = 0
    for (let round = 0; round < 3; round++) {
      const p = palm(), along = c ?? p.clone().sub(g).dot(y), miss = g.clone().addScaledVector(y, along).sub(p); left = miss.length(); if (left < 0.001) break
      const S = spot('LeftArm'), E = spot('LeftForeArm'), W = spot('LeftHand'), hand = M.bones.LeftHand.getWorldQuaternion(Q()), a = S.distanceTo(E), b = E.distanceTo(W), T = W.clone().addScaledVector(miss, k), n = T.clone().sub(S)
      if (n.length() > a + b - 0.003) { // too far: the fist slides along the shaft toward the right hand
        const away = Math.sign(along) || -1; for (let i = 0; i < 12 && T.distanceTo(S) > a + b - 0.003 && Math.abs(along) - i * 0.015 > 0.13; i++) T.addScaledVector(y, -away * 0.015); n.copy(T).sub(S) }
      const l = clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.003); n.normalize(); const f = (a * a + l * l - b * b) / 2 / l, h = Math.sqrt(Math.max(0, a * a - f * f)), o = E.clone().sub(S); o.addScaledVector(n, -o.dot(n)).normalize(); const E2 = S.clone().addScaledVector(n, f).addScaledVector(o, h)
      turn(M.bones.LeftArm, Q().setFromUnitVectors(E.sub(S).normalize(), E2.sub(S).normalize())); const e = spot('LeftForeArm'); turn(M.bones.LeftForeArm, Q().setFromUnitVectors(spot('LeftHand').sub(e).normalize(), S.addScaledVector(n, l).sub(e).normalize()))
      const H = M.bones.LeftHand; H.quaternion.copy(H.parent.getWorldQuaternion(Q()).invert().multiply(hand)); H.updateMatrixWorld(true)
    } return left }
  /** When the left arm is too short, the right arm brings the axe nearer. */
  function meet(k, c) {
    let left = lock(k, c); for (let i = 0; i < 6 && left > 0.004 && k > 0.99; i++) { const L = M.hands.Left.root.localToWorld(M.grip.position.clone().setX(0)), y = V(0, 1, 0).applyQuaternion(M.grip.getWorldQuaternion(Q())), d = L.sub(M.grip.getWorldPosition(V())), S = spot('RightArm'), E = spot('RightForeArm'), W = spot('RightHand'), hand = M.bones.RightHand.getWorldQuaternion(Q()), a = S.distanceTo(E), b = E.distanceTo(W); d.addScaledVector(y, -d.dot(y)).multiplyScalar(1.1)
      const n = W.clone().add(d).sub(S), l = clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.003); n.normalize(); const f = (a * a + l * l - b * b) / 2 / l, h = Math.sqrt(Math.max(0, a * a - f * f)), o = E.clone().sub(S); o.addScaledVector(n, -o.dot(n)).normalize(); const E2 = S.clone().addScaledVector(n, f).addScaledVector(o, h)
      turn(M.bones.RightArm, Q().setFromUnitVectors(E.sub(S).normalize(), E2.sub(S).normalize())); const e = spot('RightForeArm'); turn(M.bones.RightForeArm, Q().setFromUnitVectors(spot('RightHand').sub(e).normalize(), S.addScaledVector(n, l).sub(e).normalize())); const H = M.bones.RightHand; H.quaternion.copy(H.parent.getWorldQuaternion(Q()).invert().multiply(hand)); H.updateMatrixWorld(true); left = lock(k, c) }
    return left }
  /** Moves one hand (or foot) to a place in the world; it keeps its rotation, elbow and knee their side. */
  function reach(d, T, [A, B, C] = ['Arm', 'ForeArm', 'Hand']) {
    const S = spot(d + A), E = spot(d + B), W = spot(d + C), H = M.bones[d + C], hand = H.getWorldQuaternion(Q()), a = S.distanceTo(E), b = E.distanceTo(W), n = T.clone().sub(S), l = clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.003); n.normalize()
    const f = (a * a + l * l - b * b) / 2 / l, h = Math.sqrt(Math.max(0, a * a - f * f)), o = E.clone().sub(S); o.y = Math.max(o.y, 0); o.addScaledVector(n, -o.dot(n)).normalize(); const E2 = S.clone().addScaledVector(n, f).addScaledVector(o, h)
    turn(M.bones[d + A], Q().setFromUnitVectors(E.sub(S).normalize(), E2.sub(S).normalize())); const e = spot(d + B); turn(M.bones[d + B], Q().setFromUnitVectors(spot(d + C).sub(e).normalize(), S.addScaledVector(n, l).sub(e).normalize())); H.quaternion.copy(H.parent.getWorldQuaternion(Q()).invert().multiply(hand)); H.updateMatrixWorld(true) }
  /** Lowest point of the axe above the ground. */
  function under() { let y = 9; const v = V(); axe()?.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0, s = Math.max(1, Math.floor(p.count / 300)); i < p.count; i += s) y = Math.min(y, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y) }); return y }
  /** Lowest point of a sole above the ground: heel and tip of the boot. */
  function sole(d) { const s = M.hero.scale.x, F = joint(d + 'Foot'), B = joint(d + 'ToeBase'), at = spot(d + 'Foot'), q = M.bones[d + 'Foot'].getWorldQuaternion(Q()).multiply(rest(d + 'Foot').invert()); return Math.min(...[[F.x, F.z - 0.07], [B.x, B.z + 0.09]].map(([x, z]) => V(x, 0, z).sub(F).multiplyScalar(s).applyQuaternion(q).add(at).y)) }
  /** On the ground: feet, hands and axe stay above it. How much each has to rise is measured per frame and then calmed, so nothing jerks. */
  function rise(tape) {
    const N = tape.length - 1, calm = (a) => { const top = a.map((_, i) => Math.max(...a.slice(Math.max(0, i - 6), i + 7))); return top.map((_, i) => { let z = 0, W = 0; for (let j = -6; j <= 6; j++) { const w = Math.exp(-j * j / 14); z += top[clamp(i + j, 0, N)] * w; W += w } return z / W }) }
    const need = tape.map((f) => { put(f); return [Math.max(0, 0.03 - under()), Math.max(0, 0.13 - Math.min(spot('LeftHand').y, spot('LeftHandMiddle2').y)), ...SIDES.map((d) => Math.max(0, -0.01 - sole(d)))] }), up = { Right: calm(need.map((n) => n[0])), Left: calm(need.map((n) => n[1])) }, step = { Right: calm(need.map((n) => n[2])), Left: calm(need.map((n) => n[3])) }, LEG = ['UpLeg', 'Leg', 'Foot']
    tape.forEach((f, i) => { put(f); for (const d of SIDES) if (step[d][i] > 0.002) { reach(d, spot(d + 'Foot').add(V(0, step[d][i], 0)), LEG); for (const n of LEG) f.q[d + n] = M.bones[d + n].quaternion.clone() }
      for (const d of SIDES) if (up[d][i] > 0.002) { reach(d, spot(d + 'Hand').add(V(0, up[d][i], 0))); for (const n of ARMS) f.q[n] = M.bones[n].quaternion.clone() } }) }
  const tapes = {}, key = () => [M.cls, M.on.armor, M.on.gloves, M.on.pants, M.on.weapon].join()
  const take = () => { const it = axe(); return { q: Object.fromEntries(Object.entries(M.bones).map(([n, b]) => [n, b.quaternion.clone()])), hips: M.bones.Hips.position.clone(), at: P.outer.position.clone(), axe: it && [it.position.clone(), it.quaternion.clone()] } }
  const put = (a, b = a, u = 0) => { for (const n in a.q) M.bones[n].quaternion.copy(a.q[n]).slerp(b.q[n], u); M.bones.Hips.position.lerpVectors(a.hips, b.hips, u); P.outer.position.lerpVectors(a.at, b.at, u); P.outer.quaternion.identity(); const it = axe(); if (it && a.axe) { it.position.lerpVectors(a.axe[0], b.axe[0], u); it.quaternion.slerpQuaternions(a.axe[1], b.axe[1], u) } P.outer.updateMatrixWorld(true) }
  function record(name) {
    const box = tapes[key()] ||= {}; if (box[name]) return box[name]; const o = MOVES[name], L = clips[name].length, N = Math.ceil(L * 60), raw = []; for (let i = 0; i <= N; i++) { const t = Math.min(L, i / 60); if (i) nudge.multiplyScalar(0.9); else nudge.set(0, 0, 0); solve(name, t, i ? 1 : 0)
      for (let k = 0; k < 4 && info.w; k++) { const e = V(); for (const d of SIDES) { if (o.limp && during(t, o.limp[d]) > 0) continue; const m = info.legs[d].clone().sub(spot(d + 'ToeBase')).setY(0); if (m.length() > e.length()) e.copy(m) } if (e.length() < 0.002) break; nudge.addScaledVector(e, 1.2).clampLength(0, 0.3); solve(name, t, 1) } raw.push(take()) }
    nudge.set(0, 0, 0)
    const R = o.crisp ?? 4, mean = (get, i) => { const c = get(raw[i]), z = [0, 0, 0, 0]; const r = Math.min(R, i, N - i); for (let j = -r; j <= r; j++) { const q = get(raw[i + j]), w = Math.exp(-j * j / (R * 1.5)) * Math.sign(q.dot(c) || 1); z[0] += q.x * w; z[1] += q.y * w; z[2] += q.z * w; z[3] += q.w * w } return new THREE.Quaternion(...z).normalize() }
    const tape = raw.map((f, i) => ({ ...f, q: { ...f.q, ...Object.fromEntries(ARMS.map((n) => [n, mean((g) => g.q[n], i)])) }, axe: f.axe && [f.axe[0], mean((g) => g.axe[1], i)] })); tape.miss = []; if (o.lie) rise(tape)
    // where on the shaft the left fist sits: first what the arm can reach, then the same as one calm slide
    const free = (i) => o.drop ? during(i / 60, [o.drop[0] - 0.08, o.drop[0] + 0.1, o.drop[3] - 0.15, o.drop[3] + 0.15]) : 0, along = () => M.hands.Left.root.localToWorld(M.grip.position.clone().setX(0)).sub(M.grip.getWorldPosition(V())).dot(V(0, 1, 0).applyQuaternion(M.grip.getWorldQuaternion(Q())))
    const c = tape.map((f, i) => { put(f); if (free(i) < 1) lock(1 - free(i)); return along() }), calm = c.map((_, i) => { let z = 0, W = 0; const r = Math.min(9, i, N - i); for (let j = -r; j <= r; j++) { const w = Math.exp(-j * j / 24); z += c[i + j] * w; W += w } return z / W })
    tape.forEach((f, i) => { const k = 1 - free(i); if (k <= 0) return; put(f); const m = meet(k, calm[i]); tape.miss.push(k < 1 ? 0 : m); for (const n of ARMS) f.q[n] = M.bones[n].quaternion.clone() })
    return box[name] = tape }
  /** Show a motion at t seconds, or the stance (name null). */
  function pose(name, t = 0) {
    if (!clips[name]) { solve(null); return } const T = record(name), f = clamp(t * 60, 0, T.length - 1), i = Math.min(Math.floor(f), T.length - 2)
    put(T[i], T[i + 1], f - i); info.root.copy(P.outer.position); for (const id of new Set(Object.values(M.on))) M.gears[M.cls + id]?.update?.(); M.bare[M.cls]?.update?.(); P.outer.updateMatrixWorld(true) }
  return { add, pose, solve, record, clips, info, /** Length of the way over the ground in metres. */ travel: (n) => record(n).at(-1).at.x }
}
