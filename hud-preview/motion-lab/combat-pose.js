/* Combat pose for the 3D mecha: reads one pose of the 2D fight rig (src/arcade-rig/moves.js) and puts the 3D bones in the same position.
 * Same angles, same frames, so hits, sounds and hitstop of the fight stay valid. The 3D workshop files are only used, never changed.
 * World here: x+ = toward the enemy, y+ = up, z+ = toward the camera. The near arm of the 2D rig is the right arm. */
import * as THREE from 'three'
import { HOLD } from '../../src/chars/mecha/hand3d.js'
import { WEAPONS } from '../../src/chars/mecha/weapons/library.js'

const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = new THREE.Matrix4()
const S = (a) => Math.sin(a * D), C = (a) => Math.cos(a * D), { clamp, lerp } = THREE.MathUtils
const UP = V(0, 1, 0), CAM = V(0, 0, 1), turnY = (a) => Q().setFromAxisAngle(UP, a * D), tip = (a) => Q().setFromAxisAngle(CAM, -a * D)
const perp = (v, n) => v.clone().addScaledVector(n, -v.dot(n))
/** Rotation whose first axis is a and whose second axis lies nearest to b. */
const frame = (a, b) => { const x = a.clone().normalize(), y = perp(b, x).normalize(); return Q().setFromRotationMatrix(M4.makeBasis(x, y, V().crossVectors(x, y))) }
const LEG = Math.hypot(19, 152) + Math.hypot(15, 182) // thigh + shin of the 2D rig (REST in engine.js)
const CLIP = 'Attack' // a clip mecha.pose() leaves alone; it is never played, only named

/** Limits and habits that belong to 3D only. Angles in degrees. */
export const TUNE = { wrist: 72, splay: 0.14, toeFront: 72, toeBack: 38, look: 66, neck: 62, twist: 40, floor: 0.1, follow: 45, choke: 112, slide: 45, shoulder: 10 }

/** The armoured body as egg shapes the weapon may not enter: bone, centre above it, half sizes (metres, shaft thickness included). */
const BODY = [['Spine2', [0, -0.01, 0.015], [0.33, 0.29, 0.25]], ['Spine', [0, 0.02, 0.01], [0.21, 0.2, 0.19]], ['Hips', [0, -0.08, 0], [0.27, 0.28, 0.28]], ['Hips', [0, -0.2, 0.2], [0.12, 0.22, 0.17]], ['Head', [0, 0.17, 0], [0.2, 0.27, 0.22]], ['RightArm', [-0.02, 0.12, 0], [0.18, 0.25, 0.18]], ['LeftArm', [0.02, 0.12, 0], [0.18, 0.25, 0.18]], ['RightArm', [-0.09, 0.15, 0.14], [0.09, 0.15, 0.11]], ['LeftArm', [0.09, 0.15, 0.14], [0.09, 0.15, 0.11]]], PADS = /Arm$/, FLESH = 0.04 // shoulder plates stop the weapon only, not the arm that wears them; FLESH = extra room for an arm
const THIGH = 0.175, KIND = (id) => WEAPONS[id]?.kind
/** Points spread over the surface of o, one per cube of size d, in the space of frame. */
const spread = (o, frame, d) => { o.updateWorldMatrix(true, true); const inv = frame.matrixWorld.clone().invert(), v = V(), box = new Map(); o.traverse((m) => { const P = m.isMesh && m.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); const k = [v.x, v.y, v.z].map((a) => Math.round(a / d)).join(); if (!box.has(k)) box.set(k, v.clone()) } }); return [...box.values()] }

export function combatPose(M) {
  const { bones, hero, sk, hands, grip } = M, outer = new THREE.Group(); outer.add(hero)
  M.hold = true; M.play(CLIP); M.mix.stopAllAction(); M.hand = 'Fist'
  /* World matrices on demand. A pose moves single bones hundreds of times; a node is calculated again only when it, or something above it, really changed and somebody asks.
   * The arithmetic is the same as in three.js, so the poses are too. Whoever changes a node in here calls moved(node); apply() starts with everything moved. */
  const nodes = new Map(); let stamp = 0
  const node = (o) => { let r = nodes.get(o); if (!r) nodes.set(o, r = { o, up: o === outer ? null : node(o.parent), moved: true, made: 0, upMade: -1, seen: -1, q: new THREE.Quaternion(), qMade: -1 }); return r }
  const fresh = (r) => {
    if (r.seen === stamp) return r; const { o, up } = r; if (up) fresh(up)
    if (r.moved || up && r.upMade !== up.made) { if (!up) o.updateWorldMatrix(true, false); else { if (r.moved) o.updateMatrix(); o.matrixWorld.multiplyMatrices(up.o.matrixWorld, o.matrix); r.upMade = up.made } r.moved = false; r.made++ }
    r.seen = stamp; return r
  }
  const moved = (o) => { const r = nodes.get(o); if (r) r.moved = true; stamp++ }, allMoved = () => { for (const r of nodes.values()) r.moved = true; stamp++ }
  const world = (o) => fresh(node(o)).o.matrixWorld, posOf = (o) => V().setFromMatrixPosition(world(o)), wp = V(), ws = V(), wq = Q()
  const facing = (o) => { const r = fresh(node(o)); if (r.qMade !== r.made) { r.o.matrixWorld.decompose(wp, r.q, ws); r.qMade = r.made } return r.q.clone() }, sizeOf = (o) => { const v = V(); world(o).decompose(wp, wq, v); return v }
  const inward = (o, v) => v.applyMatrix4(M4.copy(world(o)).invert()), outward = (o, v) => v.applyMatrix4(world(o))
  const at = (n) => posOf(bones[n]), info = {}
  const skel = () => sk[M.cls + (M.cls === 'warrior' && M.on.armor || 0)]
  const rest = (n) => Q().setFromRotationMatrix(M4.extractRotation(skel().bind[n])), dirRest = (a, b) => V().setFromMatrixPosition(skel().bind[b]).sub(V().setFromMatrixPosition(skel().bind[a])).normalize()
  /** Turn bone n so that, seen from its rest pose, it is rotated by q in the world. */
  const put = (n, q) => { const b = bones[n]; b.quaternion.copy(facing(b.parent).invert().multiply(q).multiply(rest(n))); moved(b) }
  /* A joint may roll around its own bone only so fast. The roll of a straight arm is undefined, so without this it could jump half a turn between two frames. */
  let step = 0; const past = {}, now = {}
  /** Side vector of limb n around dir, at most max degrees per frame away from the last one. */
  const calm = (n, dir, side, max) => {
    let s = perp(side, dir).normalize(); const o = past[n]
    if (step && o) { const b = perp(o.s.clone().applyQuaternion(Q().setFromUnitVectors(o.d, dir)), dir).normalize(), a = Math.atan2(V().crossVectors(b, s).dot(dir), b.dot(s)), m = max * step * D; if (Math.abs(a) > m) s = b.applyAxisAngle(dir, Math.sign(a) * m) }
    now[n] = { d: dir.clone(), s: s.clone() }; return s
  }
  /** While a hand opens or closes on the shaft it turns at most 40 degrees per frame. */
  const ease = (n, q, two) => { const o = past[n + 'Q']; if (step && o && two < 0.99) { const a = o.angleTo(q), m = 40 * step * D; if (a > m) q = o.clone().slerp(q, m / a) } now[n + 'Q'] = q.clone(); return q }
  /** Point a limb bone along dir; side = where its front (rest z+) should face. */
  const aim = (n, next, dir, side) => { const d = dir.clone().normalize(); put(n, frame(d, side).multiply(frame(dirRest(n, next), CAM).invert())) }
  /** A 2D angle (0 down, 90 enemy, 180 up) in the swing plane: pl tilts the plane toward the camera, rl rolls it. */
  const ray = (a, pl = 0, rl = 0, out = 0) => V(S(a), -C(a) * C(pl), C(a) * S(pl) + out).applyQuaternion(tip(rl)).normalize()

  /** Two-bone reach. Returns the directions of both bones; bend = where the joint points. */
  function reach(from, to, l1, l2, bend) {
    const n = to.clone().sub(from), d = clamp(n.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002); n.normalize()
    const f = (l1 * l1 + d * d - l2 * l2) / 2 / d, h = Math.sqrt(Math.max(0, l1 * l1 - f * f)), p = perp(bend, n).normalize(), joint = from.clone().addScaledVector(n, f).addScaledVector(p, h)
    return [joint.clone().sub(from).normalize(), from.clone().addScaledVector(n, d).sub(joint).normalize(), p]
  }
  /** Hand closed around a rod that points along rod. The wrist bends at most TUNE.wrist; returns the hand rotation and the rod direction really reached. */
  function fist(d, fore, rod, spare, free) {
    const th = Math.acos(clamp(fore.dot(rod), -1, 1)) / D, near = clamp((Math.min(th, 180 - th) - 25) / 45, 0, 1), want = perp(rod, fore).addScaledVector(perp(spare, fore), 0.12), side = free ? want.normalize() : calm(d + 'Grip', fore, want, lerp(TUNE.twist, 180, near)), t = clamp(th, 90 - TUNE.wrist, 90 + TUNE.wrist)
    const real = fore.clone().multiplyScalar(C(t)).addScaledVector(side, S(t)), finger = perp(fore, real).normalize(), thumb = V(0, 1, 0).applyQuaternion(grip.quaternion) // thumb side of the right hand; the left one is its mirror
    const x = real.clone().multiplyScalar(d === 'Right' ? Math.sign(thumb.x) : -Math.sign(thumb.x)), q = Q().setFromRotationMatrix(M4.makeBasis(x, finger, V().crossVectors(x, finger)))
    return { q, real, miss: Math.abs(th - t) }
  }
  /** Bone n straight on its parent, as in the rest pose. */
  const loose = (n) => { const b = bones[n]; b.quaternion.copy(rest({ RightHand: 'RightForeArm', LeftHand: 'LeftForeArm' }[n]).invert().multiply(rest(n))); moved(b) }
  const setHand = (d, q) => { const b = bones[d + 'Hand']; b.quaternion.copy(facing(b.parent).invert().multiply(q).multiply(hands[d].root.quaternion.clone().invert())); moved(b) }

  let shapes = new Float64Array(512)
  /** Rotation rows of an egg shape [centre, turned back, half sizes], divided by its half sizes made wider by fat. Kept with the shape: it is asked for many times per pose. */
  const rows = (egg, fat) => { const kept = egg[3] ||= []; let r = kept.find((k) => k.fat === fat); if (!r) { const m = M4.makeRotationFromQuaternion(egg[1]).elements, z = egg[2]; r = [m[0] / (z[0] + fat), m[4] / (z[0] + fat), m[8] / (z[0] + fat), m[1] / (z[1] + fat), m[5] / (z[1] + fat), m[9] / (z[1] + fat), m[2] / (z[2] + fat), m[6] / (z[2] + fat), m[10] / (z[2] + fat)]; r.fat = fat; kept.push(r) } return r }
  const seen = new Map(), dots = (o, frame) => { if (!seen.has(o)) seen.set(o, spread(o, frame, 0.11)); return seen.get(o) }
  const tips = new Map(), ends = (o) => { if (!tips.has(o)) { o.updateWorldMatrix(true, true); const inv = grip.matrixWorld.clone().invert(), v = V(); let y = 0, b = 0, l = 0, e = 0; o.traverse((m) => { const P = m.isMesh && m.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); y = Math.max(y, v.y); b = Math.min(b, v.y); l = Math.min(l, v.x); e = Math.max(e, v.x) } }); tips.set(o, [b - o.position.y, y - o.position.y, l, e]) } return tips.get(o) }
  /** M.pose() refreshes the whole tree several times, but everything it reads asks for its own matrix; only the search for a free place for the shield needs them all. `shield` = one that apply() places itself afterwards: no search, no refresh. */
  const quietPose = (shield) => { const other = M.guns[M.on.shield]?.gun, need = other && !shield && M.guns[M.on.shield].parent === hands.Left.root; if (need) return M.pose(); const dodge = shield && shield.gun.dodge; hero.updateMatrixWorld = () => {}; if (dodge) shield.gun.dodge = (hand, elbow) => shield.gun.aim(hand, elbow)
    try { M.pose() } finally { delete hero.updateMatrixWorld; if (dodge) shield.gun.dodge = dodge } }
  /** p = pose of the 2D rig, x = place on the ground in metres, frames = fight frames since the last call (0 = jump straight to this pose).
   * B (optional, from hero-turn.js) = a body that walks or turns: k = its weight over the fight pose, q = bone rotations, mid = place between the hip joints, foot(side, ankle, knee, turn) changes one foot, toe = toe rotations, hold = where the weapon is carried, seen from the chest. */
  function apply(p, x = 0, frames = 0, B = null) {
    const thing = M.guns[M.on.weapon]?.gun && M.guns[M.on.weapon], gun = M.on.weapon && thing && !thing.gun.melee && thing.gun.fore ? thing : null, shield = M.guns[M.on.shield]?.gun && M.guns[M.on.shield], slung = shield && KIND(M.on.weapon) === 'axe' // two hands on the weapon: the shield hangs on the back
    const sight = gun ? THREE.MathUtils.smoothstep(p.nu, -35, 5) * (1 - THREE.MathUtils.smoothstep(Math.abs(p.nf - p.w), 35, 70)) * p.two : 0 // 1 = stock against the right shoulder, 0 = held low
    if (gun) p = { ...p, gs: 0, yaw: p.yaw + TUNE.shoulder * sight }; const flat = p.li && !gun; // lying down only a gun is still kept out of the body
    if (p.two > 0 && !p.li && !gun) { // both hands on a shaft that points back: the chest turns along, otherwise the left arm is too short; and the rear hand stays clear of the blade
      const back = THREE.MathUtils.smoothstep(-S(p.w) * C(p.rl), 0, 0.7) * THREE.MathUtils.smoothstep(p.yaw, 30, 70) * p.two; 
      const ahead = THREE.MathUtils.smoothstep(ray(p.w, p.pl, p.rl).dot(V(S(p.yaw), 0, C(p.yaw))), 0.3, 0.9) * p.two; p = { ...p, yaw: p.yaw - TUNE.follow * back, gs: Math.min(p.gs, TUNE.choke) - TUNE.slide * ahead } // pointing forward: hands at the end of the shaft, so it does not poke the belly
    }
    step = frames; Object.assign(past, now)
    outer.position.set(0, 0, 0); outer.quaternion.identity(); hero.rotation.set(0, 0, 0); if (shield && (shield.parent === outer) !== !!slung) { (slung ? outer : hands.Left.root).add(shield); nodes.delete(shield); nodes.delete(shield.gun.plate); if (!slung) { shield.position.set(0, HOLD.y, HOLD.z); shield.quaternion.identity() } } quietPose(shield && !slung && !(M.on.weapon && p.two > 0.01) && shield); if (gun) hands.Left.set(0.8, false); const home = skel().home; for (const n in bones) if (n !== 'Hips') bones[n].position.copy(home[n]); allMoved()
    const J = window.ArcadeRig.solve({ ...p, sp: 0 }).J, scale = hero.scale.x, L = (a, b) => at(a).distanceTo(at(b)), thigh = L('RightUpLeg', 'RightLeg'), shin = L('RightLeg', 'RightFoot')
    const k = info.k = (thigh + shin) / (LEG), ankle = skel().foot * scale, H = (y) => ankle + (-78 - y) * k
    const li = p.li || 0, hip = tip(p.lean * lerp(0.35, 1, li)).multiply(turnY(p.hyaw)), chest = tip(p.lean).multiply(turnY(p.yaw)), bk = B ? B.k : 0, C0 = B?.hold, hk = C0 ? C0.k : 0, spine = hip.clone().slerp(chest, 0.3), spine1 = hip.clone().slerp(chest, 0.68)
    const upper = B ? B.top ?? bk : 0; if (bk) { hip.slerp(B.q.Hips, bk); spine.slerp(B.q.Spine, (bk + upper) / 2); spine1.slerp(B.q.Spine1, upper); chest.slerp(B.q.Spine2, upper) } // upper = the same weight for the upper body: less = it keeps the fight pose while the legs walk

    // trunk
    put('Hips', hip); const mid = at('RightUpLeg').add(at('LeftUpLeg')).multiplyScalar(0.5).sub(at('Hips')), goal = V((J.nH[0] + J.fH[0]) / 2 * k, H((J.nH[1] + J.fH[1]) / 2), 0); if (bk) goal.lerp(B.mid, bk); goal.sub(mid)
    bones.Hips.position.copy(inward(bones.Hips.parent, goal.clone())); moved(bones.Hips)
    put('Spine', spine); put('Spine1', spine1); put('Spine2', chest)
    const face = clamp(TUNE.look, p.yaw - TUNE.neck, p.yaw + TUNE.neck), head = tip(p.lean * lerp(0.55, 1, li) + p.head).multiply(turnY(lerp(face, p.yaw, li))); if (bk) head.slerp(B.q.Head, upper); put('Neck', chest.clone().slerp(head, 0.45)); put('Head', head)

    if (li) { const low = Math.min(...['RightArm', 'LeftArm', 'Head'].map((n) => at(n).y)) - 0.15; if (low < 0) { goal.y -= low; bones.Hips.position.copy(inward(bones.Hips.parent, goal.clone())); moved(bones.Hips) } }

    // legs: ankles stand where the 2D ankles stand, each under its own hip in depth
    const legs2 = B && {}; for (const [d, A, a, toe] of [['Right', J.nA, p.na, TUNE.toeBack], ['Left', J.fA, p.fa, TUNE.toeFront]]) {
      const h = at(d + 'UpLeg'), yaw = clamp(toe, p.hyaw - 40, p.hyaw + 48), low = H(A[1]) - ankle < 0.3 && !li ? ankle * C(a) + Math.abs(S(a)) * (a > 0 ? 0.17 : 0.07) * scale : 0.05, foot = V(A[0] * k, Math.max(H(A[1]), low), h.z + (d === 'Right' ? 0.05 : -0.05))
      if (B) { const knee = V(S(yaw), 0.25, C(yaw)).applyQuaternion(tip(li * p.lean)), q = turnY(yaw).multiply(Q().setFromAxisAngle(V(1, 0, 0), a * D)); B.foot(d, foot, knee, q); legs2[d] = { foot, knee, q }; continue }
      const [u, s, front] = reach(h, foot, thigh, shin, V(S(yaw), 0.25, C(yaw)).applyQuaternion(tip(li * p.lean))), line = foot.clone().sub(h).normalize(), hinge = V().crossVectors(line, front) // the knee is a hinge: both bones turn around the same axis
      aim(d + 'UpLeg', d + 'Leg', u, V().crossVectors(hinge, u)); aim(d + 'Leg', d + 'Foot', s, V().crossVectors(hinge, s))
      put(d + 'Foot', turnY(yaw).multiply(Q().setFromAxisAngle(V(1, 0, 0), a * D)))
    }
    if (B) { // the hips come down until both feet reach the ground (at most B.dip metres, then the rear foot comes up instead), then the legs follow
      const far = (thigh + shin) * 0.992; let low = 0; for (const d in legs2) { const h = at(d + 'UpLeg'), f = legs2[d].foot, flat = (h.x - f.x) ** 2 + (h.z - f.z) ** 2; low = Math.max(low, h.y - f.y - Math.sqrt(Math.max(0.04, far * far - flat))) }
      if (low > 0 && !li) { goal.y -= Math.min(low, B.dip ?? 0.5); bones.Hips.position.copy(inward(bones.Hips.parent, goal.clone())); moved(bones.Hips) }
      for (const d in legs2) { const h = at(d + 'UpLeg'), { foot, knee, q } = legs2[d], [u, s, front] = reach(h, foot, thigh, shin, knee), hinge = V().crossVectors(foot.clone().sub(h).normalize(), front); aim(d + 'UpLeg', d + 'Leg', u, V().crossVectors(hinge, u)); aim(d + 'Leg', d + 'Foot', s, V().crossVectors(hinge, s)); put(d + 'Foot', q); const t = bones[d + 'ToeBase']; if (t && B.toe) { t.quaternion.copy(B.toe[d]); moved(t) } }
    }

    // right arm: straight from the 2D angles; ne < 1 = forearm pointing toward the camera
    const pl = p.pl, rl = p.rl, out = TUNE.splay, arm = (d, u, f) => { const front = CAM.clone().applyQuaternion(chest), b = calm(d + 'Arm', u, perp(f, u).addScaledVector(perp(front, u), 0.3), TUNE.twist); aim(d + 'Arm', d + 'ForeArm', u, b); aim(d + 'ForeArm', d + 'Hand', f, V().crossVectors(V().crossVectors(u, b), f)) }
    // collisions: nothing held and no arm may enter the body; what would enter is moved out along `way` (forward)
    const way = V(0, 0, 1).applyQuaternion(chest).setY(0).normalize().addScaledVector(CAM, 0.25).normalize(), eggs = BODY.map(([n, c, size]) => { const q = n === 'Hips' ? hip : n === 'Head' ? head : chest; return [at(n).add(V(...c).applyQuaternion(q)), q.clone().invert(), size] })
    for (const d of ['Right', 'Left']) { const a = at(d + 'UpLeg'), b = at(d + 'Leg'); for (const t of [0.3, 0.65, 1]) eggs.push([a.clone().lerp(b, t), Q(), [THIGH, THIGH, THIGH]]) }
    const shell = sight > 0.3 ? eggs.filter((_, i) => BODY[i]?.[0] !== 'RightArm') : eggs // the stock may rest on its own shoulder
    /** Shift along way that frees all points from the shapes, each made wider by fat. */
    const free = (points, list, fat = 0, dir = way) => {
      const n = list.length, many = points.length; if (shapes.length < n * 16) shapes = new Float64Array(n * 32); const E = shapes // per shape: centre, 3 rows of its rotation divided by its half sizes, those rows times dir, their length squared
      for (let i = 0, o = 0; i < n; i++, o += 16) { const c = list[i][0], r = rows(list[i], fat), a = r[0] * dir.x + r[1] * dir.y + r[2] * dir.z, b = r[3] * dir.x + r[4] * dir.y + r[5] * dir.z, g = r[6] * dir.x + r[7] * dir.y + r[8] * dir.z; E[o] = c.x; E[o + 1] = c.y; E[o + 2] = c.z; for (let k = 0; k < 9; k++) E[o + 3 + k] = r[k]; E[o + 12] = a; E[o + 13] = b; E[o + 14] = g; E[o + 15] = a * a + b * b + g * g }
      let s = 0; for (let round = 0; round < 3; round++) {
        const s0 = s; for (let o = 0; o < n * 16; o += 16) { const cx = E[o], cy = E[o + 1], cz = E[o + 2], W0 = E[o + 12], W1 = E[o + 13], W2 = E[o + 14], A = E[o + 15]
          for (let i = 0; i < many; i++) { const P = points[i], x = P.x - cx, y = P.y - cy, z = P.z - cz, a = E[o + 3] * x + E[o + 4] * y + E[o + 5] * z, b = E[o + 6] * x + E[o + 7] * y + E[o + 8] * z, g = E[o + 9] * x + E[o + 10] * y + E[o + 11] * z, B = a * W0 + b * W1 + g * W2, K = B * B - A * (a * a + b * b + g * g - 1); if (K <= 0) continue; const h = Math.sqrt(K), far = (h - B) / A; if ((-h - B) / A < s && far > s) s = far } }
        if (s === s0) break
      } return s }
    const trunk = eggs.filter((_, i) => !PADS.test(BODY[i]?.[0])), thick = new Float64Array(trunk.length * 12); trunk.forEach((egg, i) => { const c = egg[0]; thick.set([c.x, c.y, c.z], i * 12); thick.set(rows(egg, FLESH), i * 12 + 3) })
    const depth = (x, y, z) => { let m = 1; for (let i = 0; i < thick.length; i += 12) { const a = x - thick[i], b = y - thick[i + 1], c = z - thick[i + 2], u = thick[i + 3] * a + thick[i + 4] * b + thick[i + 5] * c, v = thick[i + 6] * a + thick[i + 7] * b + thick[i + 8] * c, w = thick[i + 9] * a + thick[i + 10] * b + thick[i + 11] * c, d = u * u + v * v + w * w; if (d < m) m = d } return 1 - Math.sqrt(m) }, between = (a, b, t) => depth(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t)
    /** Same wrist, but the elbow swings around until upper arm and forearm are out of the body. */
    const elbow = (d, u, f) => {
      const s = at(d + 'Arm'), l1 = L(d + 'Arm', d + 'ForeArm'), l2 = L(d + 'ForeArm', d + 'Hand'), W = s.clone().addScaledVector(u, l1).addScaledVector(f, l2), ax = W.clone().sub(s).normalize(), was = step ? past[d + 'E'] || 0 : 0; let best = 1e9, turn = 0
      const bad = (g) => { const e = s.clone().add(u.clone().applyAxisAngle(ax, g).multiplyScalar(l1)); return depth(e.x, e.y, e.z) * 2 + between(s, e, 0.7) + between(e, W, 0.35) + between(e, W, 0.7) }
      for (let i = -14; i <= 14; i++) { const g = i * 10 * D, c = bad(g) * 12 + Math.abs(g) * 0.25 + Math.abs(g - was) * 0.12; if (c < best) { best = c; turn = g } }
      if (step) { const slow = clamp(turn, was - 45 * D * step, was + 45 * D * step); if (bad(slow) <= bad(turn) + 0.02) turn = slow } now[d + 'E'] = turn; const e = s.clone().add(u.clone().applyAxisAngle(ax, turn).multiplyScalar(l1)); return [e.clone().sub(s).normalize(), W.sub(e).normalize()]
    }
    /** An arm that moves freely: hand out of the body first, then the elbow. */
    const outside = (d, u, f) => { const s = at(d + 'Arm'), l1 = L(d + 'Arm', d + 'ForeArm'), l2 = L(d + 'ForeArm', d + 'Hand'), e = s.clone().addScaledVector(u, l1), W = e.clone().addScaledVector(f, l2), m = flat ? 0 : free([W, W.clone().addScaledVector(f, 0.09)], trunk, FLESH); return elbow(d, ...(m > 0.002 ? reach(s, W.addScaledVector(way, m), l1, l2, e.sub(s)) : [u, f])) }
    /** Weapon tip above the floor: a rod that would dig in is laid flatter. */
    const lift = (rod, G, len) => { const y = (0.03 - G.y) / len; if (rod.y >= y || y >= 0.9 || p.sp) return rod; const h = V(rod.x, 0, rod.z + 0.25); // sweeps round on the camera side instead of jumping from front to back
      return h.setLength(Math.sqrt(1 - y * y)).setY(y) }
    /** Lying down: no hand below the floor. */
    const above = (d, u, f) => { const s = at(d + 'Arm'), l1 = L(d + 'Arm', d + 'ForeArm'), l2 = L(d + 'ForeArm', d + 'Hand'), T = s.clone().addScaledVector(u, l1), e = T.clone(); T.addScaledVector(f, l2); if (Math.min(T.y, e.y) >= TUNE.floor) return [u, f]; T.y = Math.max(T.y, TUNE.floor); return reach(s, T, l1, l2, e.sub(s).add(V(0, 0.6, 0))).slice(0, 2) }
    const ne = clamp(p.ne ?? 1, 0.2, 1), f0 = ray(p.nf, pl, rl).multiplyScalar(ne).addScaledVector(CAM, Math.sqrt(1 - ne * ne)).normalize(), rod = ray(p.w, pl, rl); put('RightShoulder', chest); put('LeftShoulder', chest)
    /** Arm d bent so that the hand comes to the carried place; t = weight, spot seen from the chest in metres. */
    const bring = (d, u, f, spot, t) => { const s = at(d + 'Arm'), l1 = L(d + 'Arm', d + 'ForeArm'), l2 = L(d + 'ForeArm', d + 'Hand'), W = s.clone().addScaledVector(u, l1).addScaledVector(f, l2).lerp(V(...spot).multiplyScalar(scale).applyQuaternion(chest).add(at('Spine2')), t); return reach(s, W, l1, l2, u.clone().lerp(V(d === 'Right' ? -0.55 : 0.55, -0.85, -0.25).applyQuaternion(chest), t)).slice(0, 2) }
    if (hk) { const to = V(...C0.rod).applyQuaternion(chest).normalize(), a = rod.angleTo(to); if (a > 3) to.addScaledVector(CAM, 0.2).normalize(); rod.applyQuaternion(Q().slerp(Q().setFromUnitVectors(rod, to), hk)) }
    let raw0 = above('Right', ray(p.nu, pl, rl, out), f0); if (hk) raw0 = bring('Right', ...raw0, C0.at, hk); const [u, f] = outside('Right', ...raw0); arm('Right', u, f)
    const held = !!M.on.weapon; let R = null; const item = M.guns[M.on.weapon]?.gun ? M.guns[M.on.weapon] : M.sword; const [low, top, wide0, wide1] = (gun ? [0, 0, 0, 0] : ends(item)).map((e) => e * scale), butt = low - p.gs * k, len = top - p.gs * k, aimGun = () => { // the barrel, not the fist, decides how the right hand turns
      const X = lift(rod, posOf(grip), gun.gun.muzzle.x * scale), Y = perp(hk ? ray(p.w + 90, pl, rl).lerp(V(...C0.up).applyQuaternion(chest), hk) : ray(p.w + 90, pl, rl), X).normalize(), F = gun.gun.frame, h = bones.RightHand, q = frame(X, Y).multiply(facing(F).invert()).multiply(facing(h))
      h.quaternion.copy(facing(h.parent).invert().multiply(q)); moved(h); R = { real: X, up: Y, miss: Math.max(0, V(0, 1, 0).applyQuaternion(facing(hands.Right.root)).angleTo(at('RightHand').sub(at('RightForeArm'))) / D - TUNE.wrist) } }, swing = (f, free) => { if (gun) return aimGun(); for (let i = 0; i < 3; i++) { R = fist('Right', f, i ? lift(rod, posOf(grip), len) : rod, UP, free); setHand('Right', R.q) } if (hk) turnShaft() }, base = held && !gun && (item.userData.asMade ||= item.quaternion.clone())
    /** The shaft turns inside the fist until the blade lies in the middle plane of the body. */
    let roll = 0; const turnShaft = () => { const g = facing(grip), y = V(0, 1, 0).applyQuaternion(g), x = V(1, 0, 0).applyQuaternion(g), e = perp(V(0, 0, 1).applyQuaternion(chest), y).normalize(); roll = Math.atan2(V().crossVectors(x, e).dot(y), x.dot(e)) * hk; item.quaternion.setFromAxisAngle(UP, roll).multiply(base); moved(item) }; if (base) { item.quaternion.copy(base); moved(item) } if (held) { swing(f, p.two > 0.01); if (!gun) item.position.y = -p.gs * k / scale } else loose('RightHand')
    /** How far the weapon must move along `way` until no part of it is inside the body. */
    const inside = (G, rod) => { if (gun) { const m = world(gun.gun.frame); return free(dots(gun, gun.gun.frame).map((v) => v.clone().applyMatrix4(m)), shell) } const P = [], X = V(C(roll / D), 0, -S(roll / D)).applyQuaternion(facing(grip)); for (let i = 0; i <= 20; i++) P.push(G.clone().addScaledVector(rod, lerp(butt, len, i / 20))); if (wide1 - wide0 > 0.45) for (const t of [0.62, 0.78, 0.94]) for (const w of [wide0 * 0.9, wide0 * 0.5, wide1 * 0.5, wide1 * 0.9]) P.push(G.clone().addScaledVector(rod, len * t).addScaledVector(X, w)); return free(P, eggs) }
    const rs = at('RightArm'), r1 = L('RightArm', 'RightForeArm'), r2 = L('RightForeArm', 'RightHand'); let hold = f
    const carry = (move, free) => { const [a, b] = elbow('Right', ...reach(rs, at('RightHand').add(move), r1, r2, u)); arm('Right', a, b); swing(hold = b, free) }
    /** Bring the weapon out in front of the body. */
    const touch = (d, u, f) => { const e = at(d + 'Arm').addScaledVector(u, L(d + 'Arm', d + 'ForeArm')), l = L(d + 'ForeArm', d + 'Hand'); return free([e, e.clone().addScaledVector(f, l * 0.5), e.clone().addScaledVector(f, l)], trunk, FLESH) }, along = (d, n) => at(n).sub(at(d)).normalize()
    const clear = (loose) => { for (let i = 0; i < (loose || !hk ? 5 : 9); i++) { const s = Math.max(inside(posOf(grip), R.real), touch('Right', along('RightArm', 'RightForeArm'), hold)); info.in = s; if (s < (i < 5 ? 0.004 : 0.012)) break; if (i > 4 && !gun) rod.addScaledVector(way, 0.15).normalize(); carry(way.clone().multiplyScalar(s + 0.004), loose) } }
    if (gun?.gun.hip) carry(at('Spine2').add(V(-0.24, -0.42, 0.18).multiplyScalar(scale).applyQuaternion(chest)).sub(at('RightHand')).multiplyScalar(p.two * (1 - (p.li || 0)) * (1 - hk)), true) // a big launcher is fired from the hip, so it does not hide the face
    else if (sight > 0) { const F = gun.gun.frame, d = dots(gun, F), b = Math.max(Math.min(...d.map((v) => v.x)), -0.4), end = outward(F, V(b, 0.02, 0)), spot = at('RightArm').add(V(0.05, -0.03, 0.2).multiplyScalar(scale).applyQuaternion(chest)); carry(spot.sub(end).multiplyScalar(sight), true) }
    if (held && !flat && !(p.two > 0.01)) clear(false)

    // left arm: its own angles, or on the shaft
    const pace = step; if (shield && !slung) step = 0 // the shield arm is solved fresh for every pose and smoothed afterwards
    let raw1 = above('Left', ray(p.fu, 0, 0, -out), ray(p.ff, 0, 0, -out * 0.5)); if (hk) raw1 = bring('Left', ...raw1, C0.left, hk); const [lu, lf] = outside('Left', ...raw1), two = held ? p.two : 0; arm('Left', lu, lf); info.gap = 0
    if (two > 0.01) {
      const most = gun ? 0.75 : 0.55; let sh = at('LeftArm'), reachOut = 0; const root = at('LeftShoulder'), l1 = L('LeftArm', 'LeftForeArm'), l2 = L('LeftForeArm', 'LeftHand'), size = sizeOf(hands.Left.root).x, off = V(0, HOLD.y, HOLD.z).multiplyScalar(size), bend = V(0.15, -1, -0.35)
      let G = posOf(grip), fore, q, T; const near1 = gun ? clamp((gun.gun.fore[0].x - 0.27) / (gun.gun.fore[0].x - gun.gun.fore[1].x), 1, 2.4) : 0, under = (i) => { // palm up below the barrel; i = 0 far, 1 and more = close to the grip
        const g = gun.gun, X = R.real, Y = R.up, Z = V().crossVectors(X, Y), fy = X.clone().multiplyScalar(0.62).addScaledVector(Z, 0.78).normalize(); q = Q().setFromRotationMatrix(M4.makeBasis(V().crossVectors(fy, Y), fy, Y)); T = outward(g.frame, g.fore[0].clone().lerp(g.fore[1], i)).sub(off.clone().applyQuaternion(q)); const r = reach(sh, T, l1, l2, V(0.5, -0.9, 0.1).applyQuaternion(tip(p.lean))); fore = r[1]; return r }
      const place = (c) => { if (gun) return under(c); const P = G.clone().addScaledVector(R.real, c * k); fore = P.clone().sub(sh).normalize(); let r; for (let i = 0; i < 4; i++) { q = fist('Left', fore, R.real, UP, true).q; T = P.clone().sub(off.clone().applyQuaternion(q)); r = reach(sh, T, l1, l2, bend); fore = r[1] } return r }
      // a real arm cannot stretch like the drawing: when the shaft is out of reach, the right arm brings the weapon closer
      for (let i = 0; i < 8; i++) { G = posOf(grip); const near0 = elbow('Left', ...place(gun ? near1 : Math.sign(p.tw - p.gs) * 52)), rub = flat ? 0 : touch('Left', ...near0); const lack = T.distanceTo(sh) - l1 - l2 + 0.012; if (lack > 0 && reachOut < most) { const a = sh.clone().sub(root), g = Math.min(most - reachOut, lack / a.length() * 1.2), ax = V().crossVectors(a, T.clone().sub(sh)).normalize(); reachOut += g; bones.LeftShoulder.quaternion.premultiply(Q().setFromAxisAngle(ax.applyQuaternion(facing(bones.LeftShoulder.parent).invert()), g * two)); moved(bones.LeftShoulder); sh = at('LeftArm') } else if (lack > 0) carry(sh.clone().sub(T).setLength(lack * 1.15 * two), true); else if (rub > 0.004) carry(way.clone().multiplyScalar(rub * two), true); else if (i) break; if (!flat) clear(true) }
      swing(hold); for (let i = 0; i < 6 && !flat && !gun; i++) { const s = inside(posOf(grip), R.real); if (s < 0.008) break; if (i > 1) rod.addScaledVector(way, 0.2).normalize(); carry(way.clone().multiplyScalar(s + 0.004), true) } // the left arm may have pulled the weapon back into the body; it slides along the shaft instead, and a weapon that still cuts in is turned forward
      G = posOf(grip)
      // slide along the shaft toward the right hand until the arm reaches
      const far = gun ? 0 : Math.sign(p.tw - p.gs) * Math.max(52, Math.abs(p.tw - p.gs)), near = gun ? near1 : Math.sign(far) * Math.min(Math.abs(far), 52), ok = (c) => { place(c); return T.distanceTo(sh) < l1 + l2 - 0.004 }; let c = far; if (!ok(far)) { let a = 0, b = 1; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (ok(lerp(far, near, m))) b = m; else a = m } c = lerp(far, near, b) }
      const r = elbow('Left', ...place(c)); if (!gun) q = fist('Left', r[1], R.real, UP).q; info.gap = Math.max(0, T.distanceTo(sh) - l1 - l2); lu.lerp(r[0], two).normalize(); lf.lerp(r[1], two).normalize(); arm('Left', lu, lf)
      loose('LeftHand'); const plain = facing(hands.Left.root); setHand('Left', ease('LeftHand', plain.slerp(q, two), two))
    } else if (shield && !slung) {
      // the plate lies along the forearm and faces the enemy; it is pushed out of the body like a weapon
      const s = at('LeftArm'), l1 = L('LeftArm', 'LeftForeArm'), l2 = L('LeftForeArm', 'LeftHand'); let a = lu, b = lf; const raw = ray(p.fu, 0, 0, -out)
      const ahead = THREE.MathUtils.smoothstep(s.clone().addScaledVector(a, l1).addScaledVector(b, l2).x - at('Spine2').x, 0.25, 0.5), face = V(0.8, 0.08, 0.5).applyQuaternion(chest).lerp(V(0.85, 0.1, 0.5), ahead).normalize(), push = face.clone().add(way).normalize()
      let N; const show = (n) => { arm('Left', a, b); N = perp(n || face.clone().addScaledVector(raw, 0.25), b).normalize(); const z = N.clone().negate(); setHand('Left', Q().setFromRotationMatrix(M4.makeBasis(V().crossVectors(b, z), b, z))); shield.gun.aim(bones.LeftHand, bones.LeftForeArm); moved(shield); moved(shield.gun.plate) }
      const pts = () => { const m = world(shield.gun.plate); return dots(shield, shield.gun.plate).map((v) => v.clone().applyMatrix4(m)) }, legs = eggs.slice(BODY.length), rest = eggs.slice(0, BODY.length), blade = held ? Array.from({ length: 13 }, (_, i) => posOf(grip).addScaledVector(R.real, lerp(butt, len, i / 12))) : [], anti = push.clone().negate(); shield.gun.shift = 0.05; show()
      for (let i = 0; i < 6 && !li; i++) {
        const P = pts(), up = free(P, legs, 0, UP), m = Math.max(free(P, rest, 0, push), Math.min(0.2, free(blade, [[posOf(shield.gun.plate), facing(shield.gun.plate).invert(), [0.3, 0.38, 0.07]]], 0, anti))); info.shield = m + up; if (m + up < 0.004) break
        ;[a, b] = elbow('Left', ...reach(s, at('LeftHand').addScaledVector(push, m + 0.002).addScaledVector(UP, up), l1, l2, raw)); show()
      }
      step = pace; const hand = at('LeftHand').sub(s), bend = perp(a, hand.clone().normalize()).normalize(), o = past.plate, toward = (v, w, m) => { const t = v.angleTo(w); return t <= m ? w : v.clone().applyQuaternion(Q().slerp(Q().setFromUnitVectors(v, w), m / t)) }
      now.plate = { hand, bend, N }; if (pace && o) { const d = hand.clone().sub(o.hand), m = 0.13 * pace; if (d.length() > m) hand.copy(o.hand).add(d.setLength(m)); now.plate.bend = toward(o.bend, bend, 28 * D * pace) }
      [a, b] = reach(s, s.clone().add(hand), l1, l2, now.plate.bend); if (pace && o) now.plate.N = toward(perp(o.N.clone().applyQuaternion(Q().setFromUnitVectors(o.b, b)), b).normalize(), perp(N, b).normalize(), 28 * D * pace); now.plate.b = b.clone(); show(now.plate.N)
      for (let i = 0; i < 3 && !li; i++) { const P = pts(), up = Math.min(0.12, free(P, legs, 0, UP)), m = Math.min(0.12, free(P, rest, 0, push)); if (m + up < 0.004) break; [a, b] = reach(s, at('LeftHand').addScaledVector(push, m + 0.002).addScaledVector(UP, up), l1, l2, now.plate.bend); show(now.plate.N) } // what the smoothing put back into the body
    } else loose('LeftHand')
    if (slung) { const q = chest.clone().multiply(turnY(180)); shield.quaternion.copy(q); shield.scale.setScalar(scale); shield.position.copy(at('Spine2')).add(V(0, -0.06, -0.2 * scale).applyQuaternion(chest)); shield.gun.plate.rotation.z = 0; shield.gun.plate.position.x = shield.gun.plate.position.y = 0 }

    info.wrist = R?.miss || 0
    if (held) info.in = inside(posOf(grip), R.real) // what is still inside the body, in metres
    // gear follows the bones, then the whole body moves or spins
    for (const id of new Set(Object.values(M.on))) M.gears[M.cls + id]?.update?.(); M.bare[M.cls]?.update?.()
    const c = V((J.pel[0] + J.neck[0]) / 2 * k, H((J.pel[1] + J.neck[1]) / 2), 0); outer.quaternion.copy(tip(p.sp || 0)); outer.position.copy(c).sub(c.clone().applyQuaternion(outer.quaternion)); outer.position.x += x; outer.updateMatrixWorld(true)
  }
  /** Where the weapon is now in the world: blade from a to b, or muzzle and firing direction; plus body points for effects. */
  function weapon() {
    const spot = (n) => bones[n].getWorldPosition(V()), thing = M.guns[M.on.weapon]?.gun && M.guns[M.on.weapon], gun = thing && !thing.gun.melee && thing.gun.fore, w = { chest: spot('Spine2'), foot: spot('RightFoot'), x: spot('Hips').x }; w.guard = M.on.shield && KIND(M.on.weapon) !== 'axe' ? spot('LeftHand') : spot('RightHand').lerp(spot('LeftHand'), 0.5)
    if (gun) { const F = thing.gun.frame; w.muzzle = F.localToWorld(thing.gun.muzzle.clone()); w.port = F.localToWorld(V(0.06, 0.06, 0)); w.dir = V(1, 0, 0).applyQuaternion(F.getWorldQuaternion(Q())) } else if (M.on.weapon) { const item = thing || M.sword, [, top] = ends(item); w.a = grip.localToWorld(V(0, item.position.y + top * 0.32, 0)); w.b = grip.localToWorld(V(0, item.position.y + top * 0.99, 0)) }
    return w
  }
  return { outer, apply, weapon, info }
}
