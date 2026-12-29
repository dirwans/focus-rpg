/* Turning, walking and transitions of the three 3D heroes in Stage 1.
 * The fight itself (moves, hits, timing, place on the ground) stays with src/arcade-rig/stage.js; this file only decides how the body gets from one pose to the next:
 *   - walking uses the Walking and Running clips, blended by speed, and the body faces where it goes (8 directions, right and left keep a diagonal front view);
 *   - every turn runs through real angles: head first, then chest, then hips, then the feet step over one by one;
 *   - left and right attacks are mirror images, so the weapon has to change hands: that happens in one frame, while both hands hold it exactly in the middle of the chest;
 *   - a foot on the ground stays where it is until it is lifted.
 * Use:  const turn = heroTurn(M, P)            once per hero, after combatPose(M)
 *       const mirror = turn.step(stage, tilt)  once per drawn frame instead of P.apply(); true = draw the picture mirrored (use it in place of stage.dir < 0)
 * Angles on screen, in degrees: 0 = toward the camera, 90 = right, -90 = left, 180 = away. */
import * as THREE from 'three'
import { WEAPONS } from '../../src/chars/mecha/weapons/library.js'

const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), turnY = (a) => Q().setFromAxisAngle(UP, a * D)
const { clamp, lerp } = THREE.MathUtils, soft = (t) => t * t * (3 - 2 * t), wrap = (a) => ((a % 360) + 540) % 360 - 180
const UNIT = 680 / 1.93, ASP = 16 / 9 // stage units per metre; shape of the stage picture (stage.js)
/** How far one unit of lane depth moves a hero up the picture, in units of the hero's own size there. Asked from the stage itself, so any camera height, camera depth and lane depth is right. */
const deep = (st) => { const v = (st.ground(st.wx, st.z + 1)[1] - st.ground(st.wx, st.z)[1]) / (st.proj(st.z) * st.K * ASP); return v > 0 && v < 5 ? v : 0.45 }
const N = 40, SIDES = ['Right', 'Left'], other = { Right: 'Left', Left: 'Right' }, TRUNK = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Head']
const ANGLES = new Set(['nu', 'nf', 'w', 'fu', 'ff'])

/** What can be tuned by eye. Frames are 60 per second. */
export const FEEL = {
  head: 30, chest: 22, hips: 17, // speed of the turn per part, higher = faster
  swap: 6, back: 9, // frames until the weapon is in the middle, and until it is back at the side
  snap: [],
  sure: 3, // frames a new direction has to last before the body turns
  start: 8, stop: 10, rest: 14, hit: [4, 8], // frames from standing to walking, from walking to standing, and into an attack (always done before its first hit)
  face: [[0, 6], [45, 34], [90, 58], [135, 122], [180, 170]], // direction of travel -> direction of the chest
  hipFace: [[0, 2], [45, 40], [90, 74], [135, 130], [180, 176]],
  look: [[0, 4], [45, 34], [90, 62], [135, 112], [180, 150]],
}
const curve = (list, a) => { for (let i = 1; i < list.length; i++) if (a <= list[i][0]) { const [x0, y0] = list[i - 1], [x1, y1] = list[i]; return lerp(y0, y1, (a - x0) / (x1 - x0)) } return list[list.length - 1][1] }

/** Where the weapon is carried, seen from the chest (x- = its right side, y+ = up, z+ = forward), in metres. mid = the same with everything on the middle line: there the mirrored picture is identical. */
export const CARRY = {
  axe: { at: [-0.27, -0.34, 0.3], rod: [-0.74, 0.62, 0.3], left: [0.16, -0.42, 0.3], two: 1, gs: 0, tw: -40, guard: 0.92, step: { lift: 0.5, rear: 0.5, half: 0.2, low: 0.15, long: 0.86, out: 0.55, hips: 0.25, turn: 0.5, face: [[0, 6], [45, 28], [90, 40], [150, 48], [180, 170]], hipFace: [[0, 2], [45, 28], [90, 36], [150, 46], [180, 176]], look: [[0, 4], [45, 34], [90, 50], [150, 60], [180, 150]] }, mid: { at: [-0.02, -0.18, 0.37], rod: [0, 0.96, 0.26] } }, // guard = standing AND walking keep the two-handed fight pose, axe at the shoulder, chest open; only the legs walk, with heavy wide steps (half = metres from the middle to each foot, low = hips lower, long = length of a step, out = knees outward, lift / rear = height of the foot in front / behind; face, hipFace, look like FEEL: also walking up and to the side the chest stays open). The user wants exactly this: do not change it again. at/rod/left only while turning round or walking away
  sword: { at: [-0.2, -0.42, 0.3], rod: [-0.5, -0.22, 0.84], left: [0.1, -0.44, 0.34], two: 1, gs: 0, tw: -52, mid: { at: [-0.02, -0.42, 0.32], rod: [0, -0.25, 0.97] } },
  shield: { at: [-0.34, -0.42, 0.28], rod: [-0.3, 0.62, 0.72], left: [0.2, -0.24, 0.34], two: 0, gs: 0, tw: 96, mid: { at: [-0.02, -0.4, 0.4], rod: [0, -0.35, 0.94], left: [-0.05, -0.2, 0.3], plate: [0, -0.1, 0.52], gs: -50 } },
  gun: { at: [-0.2, -0.36, 0.22], rod: [0.5, -0.36, 0.78], up: [0, 0.9, 0.4], left: [0.15, -0.4, 0.4], two: 1, gs: 0, tw: 122, mid: { at: [-0.02, -0.36, 0.2], rod: [0, -0.34, 0.94] } },
}

/** Walking and Running of this body as rotations from the rest pose, made exactly symmetric: half a cycle later is the mirror image. */
function cycle(M) {
  const { bones, hero, mix, clips, sk } = M, S = sk[M.cls + (M.cls === 'warrior' && M.on.armor || 0)], m4 = new THREE.Matrix4(), rest = (n) => Q().setFromRotationMatrix(m4.extractRotation(S.bind[n])), back = {}, out = {}
  for (const n in bones) back[n] = [bones[n].quaternion.clone(), bones[n].position.clone()]; const was = [hero.position.clone(), hero.quaternion.clone()], up = hero.parent?.quaternion.clone(); hero.quaternion.identity(); hero.parent?.quaternion.identity(); hero.parent?.position.set(0, 0, 0)
  const restToe = Object.fromEntries(SIDES.map((d) => [d, bones[d + 'ToeBase'].quaternion.clone()])), at = (n) => V().setFromMatrixPosition(bones[n].matrixWorld), face = (n) => Q().setFromRotationMatrix(m4.extractRotation(bones[n].matrixWorld)).multiply(rest(n).invert()), mirV = (v) => V(-v.x, v.y, v.z), mirQ = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w)
  const sole = (n) => V().setFromMatrixPosition(S.bind[n]).y, toeUp = (sole('RightFoot') - sole('RightToeBase')) * hero.scale.x // the ankle stands this much higher than the toes
  for (const name of ['Walking', 'Running']) {
    mix.stopAllAction(); const a = mix.clipAction(clips[name]); a.reset().play(); a.setEffectiveWeight(1); const T = clips[name].duration, raw = []
    for (let i = 0; i <= N; i++) {
      a.time = Math.min(T * i / N, T - 1e-4); mix.update(0); for (const n in bones) if (n !== 'Hips') bones[n].position.copy(S.home[n]); hero.updateMatrixWorld(true)
      const o = { q: Object.fromEntries(TRUNK.map((n) => [n, face(n)])), mid: at('RightUpLeg').add(at('LeftUpLeg')).multiplyScalar(0.5), low: Math.min(at('RightFoot').y, at('LeftFoot').y, at('RightToeBase').y + toeUp, at('LeftToeBase').y + toeUp) }
      for (const d of SIDES) { const h = at(d + 'UpLeg'), k = at(d + 'Leg'), f = at(d + 'Foot'), line = f.clone().sub(h).normalize(); o[d] = { at: f, knee: k.sub(h).addScaledVector(line, -k.dot(line)).normalize(), q: face(d + 'Foot'), toe: bones[d + 'ToeBase'].quaternion.clone() } } raw.push(o)
    }
    const run = raw[N].mid.clone().sub(raw[0].mid).setY(0), mean = V(); for (let i = 0; i < N; i++) mean.add(raw[i].mid.clone().addScaledVector(run, -i / N)); mean.multiplyScalar(1 / N); const floor = Math.min(...raw.map((o) => o.low)), foot = S.foot * hero.scale.x, fix = foot - floor
    for (let i = 0; i < N; i++) { const o = raw[i], c = mean.clone().addScaledVector(run, i / N).setY(0); o.mid.sub(c).y += fix; for (const d of SIDES) { o[d].at.sub(c).y += fix } }
    let first = 0; for (let i = 0; i < N; i++) if (raw[i].Right.at.z > raw[first].Right.at.z) first = i // phase 0 = right foot farthest in front
    out[name] = Array.from({ length: N }, (_, i) => { const p = raw[(i + first) % N], m = raw[(i + first + N / 2) % N], o = { q: {}, mid: p.mid.clone().add(mirV(m.mid)).multiplyScalar(0.5) }; for (const n of TRUNK) o.q[n] = p.q[n].clone().slerp(mirQ(m.q[n]), 0.5)
      for (const d of SIDES) { const x = p[d], y = m[other[d]]; o[d] = { at: x.at.clone().add(mirV(y.at)).multiplyScalar(0.5), knee: x.knee.clone().add(mirV(y.knee)).normalize(), q: x.q.clone().slerp(mirQ(y.q), 0.5), toe: x.toe.clone() } } return o })
    // metres per cycle: how fast the foot on the ground goes backward
    const L = out[name], v = []; for (let i = 0; i < N; i++) { const z0 = L[i].Right, z1 = L[(i + 1) % N].Right; if (z0.at.y < foot + 0.05 && z1.at.y < foot + 0.05 && z1.at.z < z0.at.z) v.push((z0.at.z - z1.at.z) * N) } v.sort((a, b) => a - b); L.stride = v[v.length >> 1] || 1.6
    for (const o of L) for (const d of SIDES) o[d].down = 0; for (let i = 0; i < N; i++) for (const d of SIDES) { const z = L[i][d].at.z - L[(i + 1) % N][d].at.z; L[i][d].down = L[i][d].at.y < foot + 0.075 && z > L.stride / N * 0.55 ? 1 : 0 }
    for (const d of SIDES) for (let i = 0; i < N; i++) if (!L[i][d].down && L[(i + N - 1) % N][d].down && L[(i + 1) % N][d].down) L[i][d].down = 1
  }
  mix.stopAllAction(); for (const n in bones) { bones[n].quaternion.copy(back[n][0]); bones[n].position.copy(back[n][1]) } hero.position.copy(was[0]); hero.quaternion.copy(was[1]); if (up) hero.parent.quaternion.copy(up); hero.updateMatrixWorld(true)
  return { ...out, restToe, toeUp, foot: S.foot * hero.scale.x }
}

export function heroTurn(M, P) {
  let table = null, made = '', T0 = -1, m = 0, k = 0, centre = 0, wait = 0, ph = 0, pace = 0, amp = 0, going = false, src = null, off = null, offT = 0, offN = 1, last = null, lastX = 0, lastZ = 0, wasMv = null, flipIn = null, lean = 0, moved = null, asked = 0, seen = 0, same = 0, rest = 0
  const ang = { head: 0, chest: 0, hips: 0 }, vel = { head: 0, chest: 0, hips: 0 }, move = { x: 0, z: 0, v: 0, now: 0 }, goal = { a: 90 }, root = V()
  const feet = Object.fromEntries(SIDES.map((d) => [d, { P: V(), from: V(), t: 1, n: 1, wait: 0, h: 0, walk: false, w: 0, ready: false, down: true, gap: V(), at: V(), high: 0, tuck: 0, y: 0 }])) // one per leg as seen on screen, so they survive the mirroring
  const info = { get k() { return k }, get centre() { return centre }, get mirror() { return !!m }, ang, feet, move, get phase() { return ph }, get foot() { return table?.foot }, get table() { return table } }
  /** Frames a move has before its first hit or shot. */
  const early = (mv) => Math.min(...(mv.hit?.length ? mv.hit : [9]), ...(mv.fire?.length ? mv.fire : [99])) - 2
  const kind = () => { const w = WEAPONS[M.on.weapon]?.kind; return w === 'axe' ? 'axe' : M.guns[M.on.weapon]?.gun?.fore ? 'gun' : M.on.shield ? 'shield' : 'sword' }
  /** One moment of the walk: both clips at the same phase, mixed by speed. */
  const sample = (u, r) => { u = (((u % 1) + 1) % 1) * N; const i = Math.floor(u) % N, j = (i + 1) % N, t = u - Math.floor(u), A = table.Walking, B = table.Running, v = (f) => f(A[i]).clone().lerp(f(A[j]), t).lerp(f(B[i]).clone().lerp(f(B[j]), t), r), q = (f) => f(A[i]).clone().slerp(f(A[j]), t).slerp(f(B[i]).clone().slerp(f(B[j]), t), r)
    const o = { q: {}, mid: v((s) => s.mid) }; for (const n of TRUNK) o.q[n] = q((s) => s.q[n]); for (const d of SIDES) o[d] = { at: v((s) => s[d].at), knee: v((s) => s[d].knee).normalize(), q: q((s) => s[d].q), toe: q((s) => s[d].toe), down: lerp(lerp(A[i][d].down, A[j][d].down, t), lerp(B[i][d].down, B[j][d].down, t), r) > 0.5 }; return o }
  /** The fight pose of this very frame: the stage holds every pose for three frames, in 3D it runs smoothly. */
  const fight = (st) => { if (st.mv) return st.poseAt(Math.max(0, st.f)); const w = st.walk, s = st.opt.step; st.walk = 0; st.opt.step = false; try { return st.idlePose() } finally { st.walk = w; st.opt.step = s } }
  const spring = (n, to, w) => { const dt = 1 / 60, e = ang[n] - to, a = Math.exp(-w * dt), b = (vel[n] + w * e) * dt; ang[n] = to + (e + b) * a; vel[n] = (vel[n] - w * b) * a }
  const toScreen = (v) => { if (m) v.x = -v.x; return v }

  function reset(st) { m = asked = seen = st.dir < 0 ? 1 : 0; k = centre = pace = amp = lean = rest = 0; going = false; off = null; last = null; wasMv = null; const s = m ? -1 : 1; ang.head = 45 * s; ang.chest = 28 * s; ang.hips = 30 * s; for (const n in vel) vel[n] = 0; for (const d of SIDES) feet[d].ready = false; lastX = st.wx; lastZ = st.z }
  /** Send a foot to its new place with a step of n frames, after `later` frames on the ground. */
  const stepOver = (f, n, later = 0, high = 0) => { f.from.copy(f.P); f.t = 0; f.n = n; f.wait = later; f.high = high; f.tuck = 0 }

  function tick(st, tilt, live) {
    const hs = st.hs || 1, mv = st.mv, side = st.dir < 0 ? 1 : 0; same = side === asked ? same + 1 : 1; asked = side; if (mv || same >= FEEL.sure) seen = side // AUTO may change its mind every frame: only a direction that lasts starts a turn, an attack turns at once
    const want = seen, sgn = want ? -1 : 1, depth = deep(st) / Math.sin(tilt)
    let dx = (st.wx - lastX) / (UNIT * hs), dz = -(st.z - lastZ) * depth / (UNIT * hs); lastX = st.wx; lastZ = st.z; if (Math.hypot(dx, dz) > 0.6) { dx = dz = 0; for (const d of SIDES) feet[d].ready = false }
    root.x += dx; root.z += dz; if (!live) return
    // how fast and where to
    move.x = lerp(move.x, mv ? 0 : dx * 60, 0.32); move.z = lerp(move.z, mv ? 0 : dz * 60, 0.32); move.v = Math.hypot(move.x, move.z); const now = !mv && Math.hypot(dx, dz) * 60 > 0.5
    const go = !mv && !st.dead && (st.walk > 0.12) && (now || move.v > 0.5), turning = m !== want, hurry = !!mv, into = hurry ? clamp(early(mv) - (mv === flipIn ? 3 : 0), FEEL.hit[0], FEEL.hit[1]) : 0
    if (turning && hurry) flipIn = mv; else if (!hurry) flipIn = null
    if (now) goal.a = Math.abs(Math.atan2(dx * sgn, dz) / D)
    // body weight: 0 = the fight pose, 1 = the walking or turning body
    const up = go ? 1 / FEEL.start : turning ? (hurry ? 0.5 : 1 / FEEL.swap) : 0; k = clamp(up ? k + up : k - 1 / (into || FEEL.stop), 0, 1)
    rest = clamp(!hurry && !st.dead && CARRY[kind()].rest ? rest + 1 / FEEL.rest : rest - 1 / (into || FEEL.stop), 0, 1)
    centre = clamp(turning ? centre + (hurry ? 0.5 : 1 / FEEL.swap) : centre - 1 / (into || FEEL.back), 0, 1)
    // angles, on screen; right <-> left goes through the front, away on both sides through the back
    const F = CARRY[kind()].step || FEEL, want3 = go ? { chest: curve(F.face, goal.a), hips: curve(F.hipFace, goal.a), head: curve(F.look, goal.a) } : { chest: 28, hips: 30, head: 44 }
    for (const n in ang) { let to = want3[n] * sgn; if (Math.abs(to - ang[n]) > 200) to += 360 * Math.sign(ang[n] - to); spring(n, to, FEEL[n] * (hurry ? 1.8 : 1)) }
    if (ang.chest > 200 || ang.chest < -200) { const s = 360 * Math.sign(ang.chest); for (const n in ang) ang[n] -= s }
    // gait: the cycle advances with the ground covered, so the feet do not slide
    const speed = move.now = Math.hypot(dx, dz) * 60; if (go) { pace = lerp(pace, clamp((speed - 1.5) / 3.1, 0, 1), 0.15); amp = lerp(amp, clamp(speed / 1.3, 0.45, 1), 0.3) }
    if (go && !going) { ph = feet.Right.P.x * Math.sin(ang.hips * D) + feet.Right.P.z * Math.cos(ang.hips * D) < feet.Left.P.x * Math.sin(ang.hips * D) + feet.Left.P.z * Math.cos(ang.hips * D) ? 0.42 : 0.92 }
    if (go) ph += Math.hypot(dx, dz) / (lerp(table.Walking.stride, table.Running.stride, pace) * Math.max(amp, 0.45) * (CARRY[kind()].step?.long || 1))
    lean = lerp(lean, go ? clamp((dx * 60 - move.x) * 5, -7, 7) : 0, 0.25)
    // feet leave the walk (or the other side) with steps, one after the other
    if (going && !go) { const f = feet.Right, g = feet.Left, first = f.down && !g.down ? g : f, second = first === f ? g : f; stepOver(first, mv ? 5 : 8); stepOver(second, mv ? 5 : 8, mv ? 1 : 6) }
    going = go
    // the weapon is in the middle: from now on the mirrored picture, nobody sees the difference
    let flipped = false; wait = turning ? wait + 1 : 0; const rear = feet[m ? 'Left' : 'Right'], front = feet[m ? 'Right' : 'Left']
    if (wait === 1 && !go && !hurry) { stepOver(rear, 6, 0, 0.09); rear.tuck = 0.5 } // standing: the rear foot comes in, then steps out as the new front foot
    if (turning && centre > 0.999 && k > 0.999) { m = want; flipped = true; off = null; last = null; if (!go) { stepOver(rear, hurry ? 5 : 8, 0, hurry ? 0.06 : 0.1); stepOver(front, hurry ? 5 : 7, hurry ? 1 : 6, 0.06) } }
    return flipped
  }

  /** Smooth over any jump of the fight pose when a move starts, ends or is cut off. */
  function blend(st, fresh) {
    src = fight(st); if (st.mv !== wasMv) { if (last && fresh) { off = {}; for (const n in src) if (typeof src[n] === 'number') { const d = (last[n] ?? src[n]) - src[n]; off[n] = ANGLES.has(n) ? wrap(d) : d } off.sp = wrap((last.sp || 0) - (src.sp || 0)); offT = 0; offN = st.mv ? clamp(early(st.mv), 2, 8) : 8 } wasMv = st.mv }
    if (!off) return (last = src); if (!(st.stop > 0)) offT++; if (offT >= offN) { off = null; return (last = src) } const w = 1 - soft(offT / offN), p = { ...src }; for (const n in off) if (off[n] && !FEEL.snap.includes(n)) p[n] = src[n] + off[n] * w; return (last = p)
  }

  /** The shield passes in front of the chest: exactly in the middle, facing forward, at the moment of the mirroring. The arm stays behind the plate. */
  function plateAcross(spot, w, yaw) {
    const it = M.guns[M.on.shield], plate = it?.gun?.plate; if (!plate || w < 0.001) return; moved = [it, it.position.clone(), it.quaternion.clone(), it.scale.clone()]; const size = M.hero.scale.x, was = plate.matrixWorld.clone(), p0 = V(), q0 = Q(), s0 = V(); was.decompose(p0, q0, s0)
    const turn = turnY(yaw), to = V(...spot).multiplyScalar(size).applyQuaternion(turn).add(V().setFromMatrixPosition(M.bones.Spine2.matrixWorld)), next = new THREE.Matrix4().compose(p0.lerp(to, w), q0.slerp(turn, w), s0)
    const local = it.parent.matrixWorld.clone().invert().multiply(next.multiply(was.invert())).multiply(it.matrixWorld); local.decompose(it.position, it.quaternion, it.scale); it.updateMatrixWorld(true)
  }

  function step(st, tilt = 17 * D) {
    const id = M.cls + (M.on.armor || ''); if (made !== id) { table = cycle(M); made = id; reset(st) }
    const n = T0 < 0 || st.T < T0 || st.T - T0 > 12 ? 0 : st.T - T0; T0 = st.T; if (!n) reset(st)
    let flipped = false; const frozen = st.stop > 0; for (let i = 0; i < n; i++) { if (i) { lastX = st.wx; lastZ = st.z } if (tick(st, tilt, !frozen)) flipped = true }
    let p = blend(st, n > 0); const w = soft(k), c = soft(centre), kd = kind(), C = CARRY[kd], far = clamp((Math.abs(ang.chest) - 75) / 35, 0, 1), grd = (C.guard || 0) * (1 - soft(far)) * (1 - c), hk = C.guard ? Math.max(w * soft(far), c) : Math.max(w, soft(rest)), s = m ? -1 : 1, W = sample(ph + (m ? 0.5 : 0), pace)
    if (hk) p = { ...p, two: lerp(p.two, C.two, hk), gs: lerp(p.gs, lerp(C.gs, C.mid.gs ?? C.gs, c), hk), tw: lerp(p.tw, C.tw, hk), ne: lerp(p.ne ?? 1, 1, hk), pl: lerp(p.pl, 0, hk), rl: lerp(p.rl, 0, hk) }
    // body in the space of the fight rig (x+ = enemy): the angles change sign when mirrored
    const hips = ang.hips * s, chest = ang.chest * s, head = ang.head * s, steady = going ? 1 : 0.15, twist = (n, a, t) => turnY(a).multiply(Q().slerp(W.q[n], t)), tilt2 = Q().setFromAxisAngle(V(0, 0, 1), -lean * s * D), carry = kd === 'shield' ? 0.8 : 0.55
    const q = { Hips: twist('Hips', hips, steady * (C.step?.hips ?? 1)), Spine: twist('Spine', lerp(hips, chest, 0.3), steady), Spine1: twist('Spine1', lerp(hips, chest, 0.7), steady * 0.8), Spine2: tilt2.clone().multiply(twist('Spine2', chest, steady * carry)), Head: twist('Head', head, steady * 0.35) }
    const mid = W.mid.clone(); mid.x *= amp * (C.step?.hips ?? 1); mid.z *= amp; mid.applyQuaternion(turnY(hips)); if (!going) { mid.x = mid.z = 0 } mid.y -= going ? 0.02 + (C.step?.low || 0) : 0.07
    const mix3 = (a, b) => a.map((x, i) => lerp(x, b[i], c)), hold = hk ? { k: hk, at: mix3(C.at, C.mid.at).map((x, i) => i === 2 ? x + 0.4 * c * (1 - c) : x), rod: mix3(C.rod, C.mid.rod), up: C.up || [0, 0, 1], left: mix3(C.left, C.mid.left || C.left) } : null
    const way = V(move.x * s, 0, move.z).divideScalar(Math.max(move.now, move.v, 0.5)), side = V(1, 0, 0).applyQuaternion(turnY(hips))
    const sideOf = (d) => Math.sign(table.Walking.reduce((a, o) => a + o[d].at.x, 0)) // which side of the body this leg is on
    const foot = (d, at, knee, turn) => {
      const f = feet[m ? other[d] : d], g = W[d], walking = going, spot = at.clone(); let down = true, high = at.y
      if (walking) { spot.copy(way).multiplyScalar(g.at.z * amp * (C.step?.long || 1)).addScaledVector(side, C.step ? sideOf(d) * Math.max(C.step.half, Math.abs(g.at.x)) : g.at.x); high = table.foot + (g.at.y - table.foot) * lerp(0.6, 1, amp) * (C.step ? lerp(C.step.lift, C.step.rear, clamp(-g.at.z / 0.5, 0, 1)) : 1); down = g.down && high < table.foot + 0.14 } // a heel this high: the foot has left the ground
      if (!walking && f.tuck) { spot.x *= 1 - f.tuck; spot.z *= 1 - f.tuck }
      const target = toScreen(spot.clone()).setY(0).add(root) // on the ground of the stage
      if (!f.ready) { f.P.copy(target); f.ready = true; f.t = f.n; f.w = walking ? 1 : 0; f.gap.set(0, 0, 0); f.y = high }
      if (n && !frozen && !walking) f.walk = false
      if (n && !frozen) for (let i = 0; i < n; i++) {
        if (walking) { f.t = f.n; f.tuck = 0; if (!f.walk) { f.walk = true; f.gap.copy(f.P).sub(target); f.at.copy(target).sub(root); f.down = false } const gap = f.P.distanceTo(target); if (down && gap < 0.42) { if (!f.down) f.gap.copy(f.P).sub(target); } else { const was = f.at.add(root); if (f.down || down) f.gap.copy(f.P).sub(target); else if (was.distanceTo(target) > 0.24) f.gap.add(was).sub(target); const far = f.gap.length(); f.gap.multiplyScalar(far > 0.001 ? 1 - Math.min(0.2, 0.13 / far) : 0); f.P.copy(target).add(f.gap) } f.down = down }
        else if (f.t < f.n) { if (f.wait > 0) f.wait--; else { f.t++; const u = soft(f.t / f.n); f.P.lerpVectors(f.from, target, u); f.h = Math.sin(Math.PI * f.t / f.n) * clamp(f.from.distanceTo(target) * 0.3, f.high, 0.17) } }
        else { f.P.copy(target); f.h = 0; f.down = true }
        f.y += clamp(high + (walking ? 0 : f.h) - f.y, -0.09, 0.09); f.at.copy(target).sub(root); f.w = clamp(f.w + (walking ? 0.2 : -0.16), 0, 1)
      }
      const loose = walking && !down ? Math.min(0.06, f.gap.length() * 0.12) : 0, put = f.P.clone().sub(root); if (m) put.x = -put.x; at.set(put.x, f.y + loose, put.z)
      const u = soft(f.w), kneeW = (C.step ? g.knee.clone().add(V(sideOf(d) * C.step.out, 0, 0)).normalize() : g.knee.clone()).applyQuaternion(turnY(hips)), turnW = turnY(hips).multiply(C.step ? Q().slerp(g.q, C.step.turn) : g.q); if (u) { knee.normalize().lerp(kneeW, u); turn.slerp(turnW, u) } toe[d] = table.restToe[d].clone().slerp(g.toe, u)
    }, toe = {}
    if (moved) { const [it, a, b, z] = moved; it.position.copy(a); it.quaternion.copy(b); it.scale.copy(z); it.updateMatrixWorld(true); moved = null }
    P.apply(p, 0, flipped || !n ? 0 : n, { k: w, top: w * (1 - grd), dip: C.step ? lerp(0.5, 0.04, w) : 0.5, q, mid, foot, toe, hold }); if (kd === 'shield') plateAcross(C.mid.plate, c * hk, chest); return !!m
  }
  return { step, reset, info }
}
