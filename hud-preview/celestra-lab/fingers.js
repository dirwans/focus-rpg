/* Every finger gets its own three joints (the body itself has one shared row for all four), and a hand can close around a handle.
 * Without a handle the fingers follow the shared joints of the motion, as before. All places are measured from the wrist in the rest pose, in metres:
 * f along the fingers, p out of the palm, t towards the thumb. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ss = THREE.MathUtils.smoothstep
/** Directions of a hand in the rest pose. m: 1 left, -1 right. */
export function handFrame(rest, side) {
  const m = side === 'Left' ? 1 : -1, f = rest[side + 'HandIndex1'].clone().sub(rest[side + 'Hand']).normalize(), p = V(-m), flat = p.dot(f); p.addScaledVector(f, -flat).normalize()
  return { m, f, p, t: m > 0 ? p.clone().cross(f) : f.clone().cross(p), at(a, b, c) { return this.f.clone().multiplyScalar(a).addScaledVector(this.p, b).addScaledVector(this.t, c) } }
}
/** Where a handle lies in the hand: its middle, its direction (slant = degrees towards the finger tips on the thumb side) and thickness. */
export const HOLD = { sword: { f: 0.08, r: 0.0135, slant: 20 }, bow: { f: 0.08, r: 0.0165, slant: 0 } }
const PALM = 0.0145, FINGERS = [[0.0285, 0.167], [0.01, 0.175], [-0.0105, 0.164], [-0.0295, 0.139]], EDGE = [0.019, 0, -0.0205] // middle of each finger (t) and its tip (f); borders between them
/** kind = a name of HOLD, or a hold of one's own */
export function handle(rest, side, kind) { const h = HOLD[kind] || kind, F = handFrame(rest, side), a = h.slant * Math.PI / 180; return { ...h, F, tan: Math.tan(a), mid: F.at(h.f, PALM + h.r, 0), dir: F.t.clone().multiplyScalar(Math.cos(a)).addScaledVector(F.f, Math.sin(a)) } }

export function fingers(geo, list, extraCount, bones, rest) {
  const extra = [], hands = {}, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, id = (n) => list.findIndex((b) => b.name === n), v = V()
  const chain = (hand, name, joints) => { let up = hand, last = V(); return joints.map((j, i) => { const o = Object.assign(new THREE.Bone(), { name: name + (i + 1) }); o.position.copy(j).sub(last); last = j; up.add(o); up = o; extra.push(o); return { o, i: list.length + extraCount + extra.length - 1 } }) }
  for (const side of ['Left', 'Right']) {
    const F = handFrame(rest, side), wrist = rest[side + 'Hand'], index = [1, 2, 3].map((k) => id(side + 'HandIndex' + k)), thumb = [1, 2, 3].map((k) => id(side + 'HandThumb' + k)), pts = []
    for (let i = 0; i < pos.count; i++) { let w = 0, tw = 0; for (let j = 0; j < 4; j++) { const k = si.getComponent(i, j), x = sw.getComponent(i, j); if (index.includes(k)) w += x; if (thumb.includes(k)) tw += x } if (w || tw) { v.fromBufferAttribute(pos, i).sub(wrist); pts.push({ i, w, f: v.dot(F.f), p: v.dot(F.p), t: v.dot(F.t) }) } }
    const rows = FINGERS.map(([t, tip], n) => { // joints in the middle of the flesh
      const mine = pts.filter((q) => q.w > 0.4 && q.t < (EDGE[n - 1] ?? 1) && q.t > (EDGE[n] ?? -1)), mid = (f) => { const c = mine.filter((q) => Math.abs(q.f - f) < 0.007); return (Math.min(...c.map((q) => q.p)) + Math.max(...c.map((q) => q.p))) / 2 }, L = tip - 0.09, fs = [0.09, 0.09 + L * 0.43, 0.09 + L * 0.71, tip - 0.006], ps = fs.map(mid)
      return { t, fs, J: fs.map((f, k) => [f, ps[k]]), b: chain(bones[side + 'Hand'], `${side}Finger${n}_`, [0, 1, 2].map((k) => F.at(fs[k], ps[k], t))) } })
    const T = [1, 2, 3].map((k) => rest[side + 'HandThumb' + k].clone().sub(wrist)), th = chain(bones[side + 'Hand'], side + 'ThumbSoft', T)
    for (const q of pts) { const w = new Map(), add = (k, x) => { if (x > 1e-4) w.set(k, (w.get(k) || 0) + x) }
      for (let j = 0; j < 4; j++) { const k = si.getComponent(q.i, j), x = sw.getComponent(q.i, j); if (!x || index.includes(k)) continue; add(thumb.includes(k) ? th[thumb.indexOf(k)].i : k, x) }
      if (q.w) { const h = 0.008 * (1 - ss(q.f, 0.09, 0.109)), side4 = [0, 1, 2, 3].map((n) => { const hi = EDGE[n - 1], lo = EDGE[n], step = (x) => h > 1e-4 ? ss(x, -h, h) : x >= 0 ? 1 : 0; return (hi === undefined ? 1 : 1 - step(q.t - hi)) * (lo === undefined ? 1 : step(q.t - lo)) }), sum = side4.reduce((a, b) => a + b)
        rows.forEach((r, n) => { const x = q.w * side4[n] / sum; if (!x) return; const a = ss(q.f, r.fs[1] - 0.005, r.fs[1] + 0.005), b = ss(q.f, r.fs[2] - 0.004, r.fs[2] + 0.004); add(r.b[0].i, x * (1 - a)); add(r.b[1].i, x * a * (1 - b)); add(r.b[2].i, x * a * b) }) }
      const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, b) => a + b[1], 0); for (let j = 0; j < 4; j++) { si.setComponent(q.i, j, top[j]?.[0] ?? 0); sw.setComponent(q.i, j, (top[j]?.[1] ?? 0) / all) } }
    hands[side] = { F, rows, T, th, grip: null, shared: [1, 2, 3].map((k) => bones[side + 'HandIndex' + k]), thumb: [1, 2, 3].map((k) => bones[side + 'HandThumb' + k]) }
  }
  /** Close each finger around the handle. */
  function close(h, g) {
    const flex = h.F.f.clone().cross(h.F.p).normalize(), turn = (a) => Q().setFromAxisAngle(flex, a), C = PALM + g.r, out = []
    for (const r of h.rows) { const c = [g.f + g.tan * r.t, C], R = [0.0088, 0.0088, 0.0102].map((x) => x * (r.t < -0.02 ? 0.95 : 1) + g.r - 0.0005), rest2 = [0, 1, 2].map((k) => [r.J[k + 1][0] - r.J[k][0], r.J[k + 1][1] - r.J[k][1]]), far = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], u = Math.min(1, Math.max(0, ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a[0] + d[0] * u - c[0], a[1] + d[1] * u - c[1]) }
      // the best mix of touching the handle, never entering it, and a natural fist (degrees of each joint from a straight finger)
      const len = rest2.map((d) => Math.hypot(...d)), was = rest2.map((d) => Math.atan2(d[1], d[0])), want = [58, 78, 42].map((x) => x * Math.PI / 180); let best = 1e9, A
      const tryAll = (mid, span, step) => { for (let x = mid[0] - span; x <= mid[0] + span; x += step) for (let y = mid[1] - span; y <= mid[1] + span; y += step) for (let z = mid[2] - span; z <= mid[2] + span; z += step) {
        if (x < 0 || y < 0.1 || z < 0.05 || x > 1.6 || y > 1.9 || z > 1.3) continue
        let at = r.J[0], sum = 0, cost = 0; [x, y, z].forEach((q, k) => { sum += q; const end = [at[0] + Math.cos(sum) * len[k], at[1] + Math.sin(sum) * len[k]], gap = (far(at, end) - R[k]) * 1000; cost += gap < 0 ? 40 * gap * gap : gap * gap; cost += 3 * (q - want[k]) ** 2; at = end })
        const low = (PALM + 0.005 - at[1]) * 1000; if (low > 0) cost += 20 * low * low // the tip stays out of the palm
        if (cost < best) { best = cost; A = [x, y, z] } } }
      tryAll([0.8, 1, 0.68], 0.9, 0.1); tryAll(A, 0.1, 0.02)
      const pose = A; A = [pose[0] - was[0], pose[1] - (was[1] - was[0]), pose[2] - (was[2] - was[1])]; r.cost = best
      out.push(A.map(turn)) ; r.angles = pose.map((a) => Math.round(a * 57.3)) }
    // the thumb comes round the other side and lies next to the first finger
    const d = g.r + 0.0095, ctr = (t) => [g.f + g.tan * t, C], [x3, y3] = ctr(0.047), [x4, y4] = ctr(0.05), T = h.T, p2 = h.F.at(0.054, 0.024, 0.043), p3 = h.F.at(x3 - d * 0.86, y3 + d * 0.62, 0.047), p4 = h.F.at(x4 - d * 0.05, y4 + d, 0.049), tip0 = h.F.at(0.105, 0.025, 0.05), goal = [p2, p3, p4], from = [T[1].clone().sub(T[0]), T[2].clone().sub(T[1]), tip0.sub(T[2])]
    let at = T[0].clone(), world = Q(); const th = from.map((v0, k) => { const now = v0.clone().applyQuaternion(world), want = goal[k].clone().sub(at).normalize(), s = Q().setFromUnitVectors(now.clone().normalize(), want), local = world.clone().invert().multiply(s).multiply(world); world = s.multiply(world); at.add(v0.clone().applyQuaternion(world)); return local })
    return { out, th }
  }
  return { extra, hands, grip(side, g) { hands[side].grip = g ? close(hands[side], g) : null },
    update() { for (const s in hands) { const h = hands[s]; h.rows.forEach((r, n) => r.b.forEach(({ o }, k) => o.quaternion.copy(h.grip ? h.grip.out[n][k] : h.shared[k].quaternion))); h.th.forEach(({ o }, k) => o.quaternion.copy(h.grip ? h.grip.th[k] : h.thumb[k].quaternion)) } } }
}
