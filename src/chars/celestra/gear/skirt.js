/* Oracle skirt: a fan of ribs that hang from the belt, one panel a side. No cloth net: every rib is straight, goes along with a leg that swings towards it,
 * hangs when the leg swings away, is pushed out by thigh and shin as a whole and lies down on the floor. Neighbours stay close to each other, so the
 * sheet between them never crumples, and on the floor it comes to rest. Same interface as cloth.js: panels[i].skeleton, update(dt, air), reset(). */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { lerp, clamp, smoothstep: ss } = THREE.MathUtils
const BEND = 0.09, RISE = 0.1, ONE = Q(), AXIS = 0.03 // BEND: soft bend under the belt; RISE: how far up the belt gives way when a leg lifts the root of a rib

/** list: [{ geo, side, cols, top: height where the skirt leaves the belt, gap: clear of the skin (m) }] */
export function fan(M, list) {
  const { hero, bones, rest } = M, S = ['Left', 'Right'].flatMap((s) => { const up = rest[s + 'UpLeg'], knee = rest[s + 'Leg'], foot = rest[s + 'Foot']; return [
    { bone: s + 'UpLeg', a: up.clone().add(V(0, 0, 0.005)), b: knee.clone().add(V(0, 0, 0.005)), ra: 0.1, rb: 0.072 }, { bone: s + 'Leg', a: knee.clone().add(V(0, 0, -0.012)), b: foot.clone(), ra: 0.082, rb: 0.06 }] })
    .map((s) => ({ ...s, la: s.a.clone().sub(rest[s.bone]), lb: s.b.clone().sub(rest[s.bone]), a1: V(), b1: V() }))
  const thigh = { 1: rest.LeftLeg.clone().sub(rest.LeftUpLeg).normalize(), [-1]: rest.RightLeg.clone().sub(rest.RightUpLeg).normalize() }
  const J = { 1: rest.LeftUpLeg.clone(), [-1]: rest.RightUpLeg.clone() }, panels = list.filter((o) => !o.belt && !o.front).map((o) => {
    const at = o.geo.attributes.position, n = at.count, C = o.cols, P = Array.from({ length: n }, (_, i) => V().fromBufferAttribute(at, i)), ang = P.map((p) => Math.atan2(Math.max(0, p.x * o.side), p.z + AXIS)) /* a point a hair over the middle still belongs to this side, not to -180 degrees */
    const sorted = ang.slice().sort((a, b) => a - b), a0 = sorted[Math.floor(n * 0.01)], a1 = sorted[Math.floor(n * 0.99)], ribs = []
    for (let c = 0; c < C; c++) { const a = lerp(a0, a1, c / (C - 1)), near = P.filter((_, i) => Math.abs(ang[i] - a) < 0.16), r = (y0, y1) => { const L = near.filter((p) => p.y >= y0 && p.y <= y1); return L.length ? L.reduce((s, p) => s + Math.hypot(p.x, p.z + AXIS), 0) / L.length : null }
      const low = Math.min(...near.map((p) => p.y)), R0 = r(o.top - 0.03, o.top + 0.02) ?? 0.17, y1 = lerp(o.top, low, 0.8), R1 = r(y1 - 0.05, y1 + 0.05) ?? R0 + 0.08, out = V(Math.sin(a) * o.side, 0, Math.cos(a)), top = out.clone().multiplyScalar(R0).add(V(0, o.top, -AXIS)), far = out.clone().multiplyScalar(R1).add(V(0, y1, -AXIS)), dir = far.clone().sub(top).normalize()
      ribs.push({ a, out, top, dir, L: (o.top - low) / -dir.y, u: V(), v: V(), aim: V(), last: V(), P0: V(), P1: V(), q: Q(), rq: Q() }) }
    // two joints a rib: the root, that a lifted leg takes along round the hip joint, and the blade
    const N = o.soft ?? 0, R = N ? N + 1 : 2, B = ribs.flatMap(() => Array.from({ length: R }, (_, l) => { const b = new THREE.Bone(); b.name = 'rib' + l; hero.add(b); return b })), home = ribs.flatMap((k) => (N ? [k.top, ...Array.from({ length: N }, (_, j) => k.top.clone().addScaledVector(k.dir, k.L * j / N))] : [k.top, k.top.clone().addScaledVector(k.dir, BEND / 2)]))
    if (N) for (const k of ribs) k.seg = Array.from({ length: N }, () => ({ d: V(), v: V(), t: V(), x: V(), q: Q() }))
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); P.forEach((p, i) => { const f = clamp((ang[i] - a0) / (a1 - a0), 0, 1) * (C - 1), c = Math.min(C - 2, Math.floor(f)), g = f - c, h = ss(o.top - p.y, 0, BEND)
      if (!N) { si.set([c * 2, c * 2 + 1, c * 2 + 2, c * 2 + 3], i * 4); sw.set([(1 - g) * (1 - h), (1 - g) * h, g * (1 - h), g * h], i * 4); return }
      // a chain: the point rides on the two links round it, on both ribs beside it
      const along = clamp((o.top - p.y) / -(ribs[c].dir.y * (1 - g) + ribs[c + 1].dir.y * g), 0, 9), u = clamp(along / (ribs[c].L * (1 - g) + ribs[c + 1].L * g) * N - 0.5, 0, N - 1), j = Math.min(N - 2, Math.floor(u)), m = ss(u - j, 0, 1)
      if (h < 1) { si.set([c * R, c * R + 1, (c + 1) * R, (c + 1) * R + 1], i * 4); sw.set([(1 - g) * (1 - h), (1 - g) * h, g * (1 - h), g * h], i * 4) }
      else { si.set([c * R + 1 + j, c * R + 2 + j, (c + 1) * R + 1 + j, (c + 1) * R + 2 + j], i * 4); sw.set([(1 - g) * (1 - m), (1 - g) * m, g * (1 - m), g * m], i * 4) } })
    o.geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); o.geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
    return { ...o, ribs, B, a0, a1, N, R, skeleton: new THREE.Skeleton(B, home.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))) } })
  // the belt gives way at its lower edge, so that it stays joined to the ribs
  const belts = list.filter((o) => o.belt).map((o) => { const at = o.geo.attributes.position, n = at.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), hip = new THREE.Bone(), B = [hip], inv = [new THREE.Matrix4().makeTranslation(-rest.Hips.x, -rest.Hips.y, -rest.Hips.z)], from = {}; hero.add(hip)
    for (const k of panels) { from[k.side] = [B.length, k]; k.ribs.forEach((_, c) => { B.push(k.B[c * k.R]); inv.push(k.skeleton.boneInverses[c * k.R]) }) }
    for (let i = 0; i < n; i++) { const p = V().fromBufferAttribute(at, i), [first, k] = from[p.x >= 0 ? 1 : -1], C = k.ribs.length, a = Math.atan2(p.x * k.side, p.z + AXIS), f = clamp((a - k.a0) / (k.a1 - k.a0), 0, 1) * (C - 1), c = Math.min(C - 2, Math.floor(f)), g = f - c, w = (1 - ss(p.y, k.top, k.top + RISE)) * (k.hold ? ss(a, k.hold, k.hold + 0.12) /* the front plate hangs here: the belt stays still */ : ss(a, k.a0 - 0.35, k.a0))
      si.set([0, first + c, first + c + 1, 0], i * 4); sw.set([1 - w, w * (1 - g), w * g, 0], i * 4) }
    o.geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); o.geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return { ...o, hip, skeleton: new THREE.Skeleton(B, inv) } })
  // the front plate stays one straight board, hinged at the belt; the shorts beside it take its turn over at the joint and fade into their own ribs, so the joint cannot open. What runs through between the legs stays on the hips
  const thick = (d, x) => 0.09 - 0.012 * x + 0.02 * Math.sqrt(Math.max(0, 1 - d.x * d.x / (d.lengthSq() || 1))) // her thigh, measured: fuller in front than at the sides
  const fronts = list.filter((o) => o.front).map((o) => { const at = o.geo.attributes.position, n = at.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), hip = new THREE.Bone(), plate = new THREE.Bone(), hinge = V(0, o.top, o.front), p = V(), g = V()
    const inv = [new THREE.Matrix4().makeTranslation(-rest.Hips.x, -rest.Hips.y, -rest.Hips.z), new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z)], under = (z) => 1 - ss(z, 0.03, 0.07); hero.add(hip, plate)
    for (let i = 0; i < n; i++) { const u = under(at.getZ(i)); si.set([0, 1, 0, 0], i * 4); sw.set([u, 1 - u, 0, 0], i * 4) }
    o.geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); o.geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
    for (const k of panels) { const a = k.geo.attributes.position, I = k.geo.attributes.skinIndex.array, W = k.geo.attributes.skinWeight.array, B0 = k.skeleton.bones, first = B0.length, edge = []
      for (let i = 0; i < n; i++) if (Math.abs(at.getX(i)) > 0.02 || at.getZ(i) < 0.07) edge.push(at.getX(i), at.getY(i), at.getZ(i))
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); if (p.z < -0.06 || Math.abs(p.x) > 0.16) continue; let most = 1, z = 0; for (let e = 0; e < edge.length; e += 3) { const d2 = (p.x - edge[e]) ** 2 + (p.y - edge[e + 1]) ** 2 + (p.z - edge[e + 2]) ** 2; if (d2 < most) { most = d2; z = edge[e + 2] } }
        const t = (1 - ss(Math.sqrt(most), 0.002, 0.055)) * ss(p.z, -0.06, -0.02); if (!t) continue; const u = under(z), all = [[first, t * u], [first + 1, t * (1 - u)]]; for (let q = 0; q < 4; q++) all.push([I[i * 4 + q], W[i * 4 + q] * (1 - t)])
        all.sort((x, y) => y[1] - x[1]).length = 4; const sum = all.reduce((x, y) => x + y[1], 0); all.forEach(([b, w], q) => { I[i * 4 + q] = b; W[i * 4 + q] = w / sum }) }
      k.skeleton = new THREE.Skeleton([...B0, hip, plate], [...k.skeleton.boneInverses, ...inv]) }
    // the points of the board that must stay in front of the thighs, as far as they are at rest
    const watch = []; for (let i = 0; i < n; i += 5) { p.fromBufferAttribute(at, i); if (p.z < 0.07 || p.y > o.top - 0.1) continue; watch.push([p.clone().sub(hinge), [0, 2].map((q) => { const s = S[q]; g.copy(s.b).sub(s.a); const x = clamp(p.clone().sub(s.a).dot(g) / g.lengthSq(), 0, 1); const d = p.clone().sub(s.a).addScaledVector(g, -x); return Math.min(0, d.length() - 0.001 - thick(d, x)) })]) }
    return { ...o, hip, plate, hinge, watch, lift: 0, skeleton: new THREE.Skeleton([hip, plate], inv) } })
  /** the least turn that keeps the board in front of both thighs */
  function board(o, dt) { const A = [0, 2].map((q) => { const s = S[q], a = s.a1.clone().sub(h1).applyQuaternion(hi), b = s.b1.clone().sub(h1).applyQuaternion(hi).sub(a); return [a, b, b.lengthSq()] }), root = o.hinge.clone().sub(rest.Hips), x = V(1, 0, 0), m = V(), c = V()
    const deep = (a) => { let most = -1; half.setFromAxisAngle(x, -a); // positive: that far inside a thigh
      for (const [v, least] of o.watch) { m.copy(v).applyQuaternion(half).add(root); A.forEach(([from, e, l], q) => { c.copy(m).sub(from); const t = clamp(c.dot(e) / l, 0, 1); c.addScaledVector(e, -t); most = Math.max(most, least[q] + thick(c, t) - c.length()) }) } return most }
    const most = clamp(Math.max(...A.map(([, e], q) => Math.atan2(e.z, Math.max(0.05, -e.y)) - Math.atan2(S[q * 2].b.z - S[q * 2].a.z, S[q * 2].a.y - S[q * 2].b.y))), 0, 1.5) // never steeper than the thigh it lies on
    let a = 0, was = deep(0); while (was > 0 && a < most) { const now = deep(a + 0.1); if (now <= 0) { a += 0.1 * was / (was - now); break } a += 0.1; was = now } a = Math.min(a, most)
    o.lift = fresh ? a : o.lift + (a - o.lift) * (1 - Math.exp(-dt * (a > o.lift ? 40 : 12)))
    o.plate.position.copy(root).applyQuaternion(hq).add(h1); hero.worldToLocal(o.plate.position); o.plate.quaternion.setFromAxisAngle(x, -o.lift).premultiply(hq).premultiply(inv) }
  const h1 = V(), hq = Q(), hi = Q(), inv = Q(), tq = Q(), q = Q(), half = Q(), t = V(), d = V(), e = V(), p = V(), out = V(), w = V(), way = V(), old = V(), swing = { 1: { q: Q(), h: V() }, [-1]: { q: Q(), h: V() } }
  let fresh = true, time = 0
  /** pushes the rib from P along u out of the legs, then up from the floor */
  const room = (k, o) => o.gap + (o.near && k.L < 0.42 ? 0.018 : 0) // trousers have folds that lie deeper than the rib
  function clear(k, P, u, o) {
    for (let it = 0; it < 3; it++) { for (const f of [0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) for (const s of S) {
      p.copy(P).addScaledVector(u, f * k.L); e.copy(s.b1).sub(s.a1); const x = clamp(d.copy(p).sub(s.a1).dot(e) / e.lengthSq(), 0, 1); d.addScaledVector(e, -x); const r = lerp(s.ra, s.rb, x) * lerp(o.near && k.L < 0.42 ? o.near : 0.45, 1, clamp((f - 0.15) / 0.3, 0, 1)) /* near: short ribs, trousers rather than skirt, keep clear of the thigh right from the belt */ + room(k, o), l = d.length(); if (l >= r) continue
      const side = d.dot(k.way) / (l || 1); if (side < 0.3) d.addScaledVector(k.way, (0.3 - side) * r); d.setLength(r); p.copy(s.a1).addScaledVector(e, x).add(d); u.copy(p).sub(P).normalize() }
      const off = u.angleTo(k.want); if (off > 0.55) u.lerp(k.want, 1 - 0.55 / off).normalize() // never flung up from where the leg takes it
      floor(k, P, u) } }
  function floor(k, P, u) { const least = (0.018 - P.y) / k.L; if (u.y >= least) return; const y = clamp(least, -1, 0.3), flat = Math.sqrt(1 - y * y); w.set(u.x, 0, u.z).addScaledVector(k.flat, 0.15).normalize(); u.set(w.x * flat, y, w.z * flat) }
  const hang = V(), sag = V()
  /** a point pushed out of thigh and shin, towards the side of the panel */
  function outOf(p, k, gap) { for (const s of S) { e.copy(s.b1).sub(s.a1); const x = clamp(d.copy(p).sub(s.a1).dot(e) / e.lengthSq(), 0, 1); d.addScaledVector(e, -x); const r = lerp(s.ra, s.rb, x) + gap, l = d.length(); if (l >= r) continue
    const side = d.dot(k.way) / (l || 1); if (side < 0.3) d.addScaledVector(k.way, (0.3 - side) * r); d.setLength(r); p.copy(s.a1).addScaledVector(e, x).add(d) } if (p.y < 0.016) p.y = 0.016 }
  /** the soft skirt: each rib is a chain. The first link goes where the rib goes, the lower ones hang back towards the drawn fall, so the cloth bends over a lifted leg and waves behind */
  function chain(o, ki, dt, speed) { const { ribs, N } = o, C = ribs.length, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps
    for (const k of ribs) { let at = k.P0; const run = clamp(speed, 0, 4)
      k.seg.forEach((g, j) => { const f = j / (N - 1); hang.copy(k.dir).applyQuaternion(hq); hang.addScaledVector(way, -run * 0.09 * f); hang.addScaledVector(k.flat, run * 0.07 * f * Math.sin(time * 7.5 - j * 1.5 + k.a * 1.8 + ki * 2)).normalize()
        g.t.copy(k.u).lerp(hang, 0.72 * f).normalize(); if (fresh) { g.d.copy(g.t); g.v.set(0, 0, 0) }
        else if (!j) { g.d.copy(k.u); g.v.set(0, 0, 0) } else for (let i = 0; i < steps; i++) { sag.copy(g.t).sub(g.d).multiplyScalar(230 - 150 * f).addScaledVector(g.v, -(22 - 10 * f)); g.v.addScaledVector(sag, h); g.d.addScaledVector(g.v, h) }
        g.d.normalize(); g.x.copy(at).addScaledVector(g.d, k.L / N); at = g.x }) }
    for (let j = 1; j < N; j++) { for (let c = 0; c < C; c++) { const a = ribs[Math.max(0, c - 1)].seg[j].d, b = ribs[Math.min(C - 1, c + 1)].seg[j].d; ribs[c].seg[j].t.copy(ribs[c].seg[j].d).multiplyScalar(2).add(a).add(b).normalize() } // neighbours stay together
      for (const k of ribs) { const g = k.seg[j], from = k.seg[j - 1].x; g.x.copy(from).addScaledVector(g.t, k.L / N); old.copy(g.x); outOf(g.x, k, room(k, o)); g.d.copy(g.x).sub(from).normalize(); g.x.copy(from).addScaledVector(g.d, k.L / N); if (old.distanceToSquared(g.x) > 1e-6) g.v.multiplyScalar(0.7) } }
  }
  /** supple skirt with a middle panel: left and right half bend alike, link by link, and lean out together until both are clear of the legs */
  function middle() { const T = panels.flatMap((o) => (o.N && o.tail ? o.ribs.filter((k) => k.a > o.tail).map((k) => [k, o]) : [])); if (!T.length) return
    const N = T[0][1].N; axis.set(1, 0, 0).applyQuaternion(hq)
    for (let j = 0; j < N; j++) { S1.set(0, 0, 0, 0); for (const [k] of T) { turnOf(k, k.seg[j].d, q); const m = S1.dot(q) < 0 ? -1 : 1; S1.set(S1.x + q.x * m, S1.y + q.y * m, S1.z + q.z * m, S1.w + q.w * m) } S1.normalize(); let most = 0
      for (const [k, o] of T) { const g = k.seg[j], from = j ? k.seg[j - 1].x : k.P0; g.d.copy(k.dir).applyQuaternion(hq).applyQuaternion(S1); g.x.copy(from).addScaledVector(g.d, k.L / N); if (!j) continue; one.copy(g.d); const to = V().copy(g.x); outOf(to, k, o.gap); to.sub(from).normalize(); half2.setFromUnitVectors(one, to); most = Math.max(most, 2 * (half2.x * axis.x + half2.y * axis.y + half2.z * axis.z)) }
      if (most > 0.002) { half.setFromAxisAngle(axis, most); for (const [k] of T) { const g = k.seg[j]; g.d.applyQuaternion(half); g.x.copy(j ? k.seg[j - 1].x : k.P0).addScaledVector(g.d, k.L / N) } } } }
  function place(o) { const { ribs } = o
    ribs.forEach((k, c) => { const root = o.B[c * o.R]; root.position.copy(k.P0); hero.worldToLocal(root.position); root.quaternion.copy(k.rq).premultiply(inv)
      k.seg.forEach((g, j) => { const b = o.B[c * o.R + 1 + j]; b.position.copy(j ? k.seg[j - 1].x : k.P0); hero.worldToLocal(b.position); d.copy(k.dir).applyQuaternion(hq); b.quaternion.setFromUnitVectors(d, g.d).multiply(hq).premultiply(inv) }) }) }
  const turnOf = (k, u, to) => to.setFromUnitVectors(d.copy(k.dir).applyQuaternion(hq), u), joint = J[1].clone().add(J[-1]).multiplyScalar(0.5), S0 = Q(), S1 = Q(), kept = Q(), half2 = Q(), shown = Q(), axis = V(), one = V(); joint.x = 0
  /** the panel in the middle of the back (ribs beyond the angle `tail` on both sides) is one stiff sheet: it takes the mean of both legs, then leans out as a whole until it is clear of them */
  function sheet(dt, speed, wind) { const T = panels.flatMap((o) => (o.tail ? o.ribs.filter((k) => k.a > o.tail).map((k) => [k, o]) : [])); if (!T.length) return
    const add = (sum, x) => { const s = sum.dot(x) < 0 ? -1 : 1; sum.set(sum.x + x.x * s, sum.y + x.y * s, sum.z + x.z * s, sum.w + x.w * s) }
    S0.set(0, 0, 0, 0); S1.set(0, 0, 0, 0); for (const [k] of T) { add(S0, k.rq); add(S1, turnOf(k, k.u, q)) } S0.normalize(); S1.normalize()
    for (const [k] of T) { k.rq.copy(S0); k.P0.copy(k.top).sub(joint).applyQuaternion(S0).add(t.copy(joint).sub(rest.Hips).applyQuaternion(hq)).add(h1) }
    axis.set(1, 0, 0).applyQuaternion(hq) // it only swings to the back, never to a side
    if (fresh) kept.copy(S1); else kept.slerp(S1, 1 - Math.exp(-dt * 22))
    for (let it = 0; it < 4; it++) { let most = 0.002; half.copy(ONE); for (const [k, o] of T) { one.copy(k.dir).applyQuaternion(hq).applyQuaternion(kept); old.copy(one); const from = V().copy(one); clear(k, k.P0, one, o); half2.setFromUnitVectors(from, one); const by = 2 * (half2.x * axis.x + half2.y * axis.y + half2.z * axis.z); if (by > most) { most = by; half.setFromAxisAngle(axis, by) } } if (most === 0.002) break; kept.premultiply(half) }
    // supple all the same: a soft wave runs across it and it breathes backwards, more with speed and wind, next to nothing at rest and nothing on the floor
    if (fresh) shown.copy(kept); else shown.slerp(kept, 1 - Math.exp(-dt * 20)) // a leg that kicks it does not jolt it
    const run = clamp(speed, 0, 4), far = 0.018 * wind + 0.045 * run
    for (const [k, o] of T) { one.copy(k.dir).applyQuaternion(hq).applyQuaternion(shown); const low = clamp((k.P0.y + one.y * k.L) / 0.15, 0, 1), wave = 0.5 + 0.3 * Math.sin(time * 4.3) + 0.2 * Math.sin(time * 6.7 - k.top.x * 16)
      k.u.copy(one).applyQuaternion(half.setFromAxisAngle(axis, far * wave * low)).normalize() } }
  function update(dt, { speed = 0, wind = 0.6 } = {}) {
    hero.updateMatrixWorld(true); bones.Hips.getWorldPosition(h1); bones.Hips.getWorldQuaternion(hq); hi.copy(hq).invert(); hero.getWorldQuaternion(inv).invert(); time += dt; way.set(0, 0, 1).applyQuaternion(hero.quaternion)
    for (const s of S) { s.a1.copy(s.la).applyMatrix4(bones[s.bone].matrixWorld); s.b1.copy(s.lb).applyMatrix4(bones[s.bone].matrixWorld) }
    for (const m of [1, -1]) { const s = S[m > 0 ? 0 : 2]; t.copy(s.b1).sub(s.a1).normalize().applyQuaternion(hi); swing[m].q.setFromUnitVectors(thigh[m], t); swing[m].h.set(t.x - thigh[m].x, 0, t.z - thigh[m].z) }
    for (const [ki, o] of panels.entries()) { const { ribs } = o, C = ribs.length, sw = swing[o.side]
      for (const k of ribs) { // where the rib wants to be: with the leg that comes towards it, else hanging
        const towards = sw.h.dot(k.out), g = ss(towards, -0.15, 0.75) * 0.95; q.copy(ONE).slerp(sw.q, g); k.aim.copy(k.dir).applyQuaternion(q).applyQuaternion(hq); k.way = (k.way ??= V()).copy(k.out).applyQuaternion(q).applyQuaternion(hq)
        k.want = (k.want ??= V()).copy(k.aim); k.flat = (k.flat ??= V()).copy(k.out).applyQuaternion(hq).setY(0).normalize(); k.rq.copy(ONE).slerp(sw.q, g * 0.85); k.P0.copy(k.top).sub(J[o.side]).applyQuaternion(k.rq).add(J[o.side]).sub(rest.Hips).applyQuaternion(hq).add(h1); k.rq.premultiply(hq)
        d.set(0, -1, 0); k.aim.lerp(d, 0.12 * (1 - g)).normalize()
        const low = clamp((k.P0.y + k.aim.y * k.L) / 0.15, 0, 1), flap = (Math.sin(time * 5.1 + k.a * 1.6 + ki * 1.7) * 0.6 + Math.sin(time * 8.3 - k.a * 2.3) * 0.4) * low // no flapping on the floor
        k.aim.addScaledVector(way, -(speed * 0.055 * (1 + 0.25 * flap) + wind * 0.02 * flap) * low).normalize(); clear(k, k.P0, k.aim, o) }
      for (let it = 0; it < 2; it++) { for (let c = 0; c < C; c++) { const a = ribs[Math.max(0, c - 1)].aim, b = ribs[Math.min(C - 1, c + 1)].aim; ribs[c].next = (ribs[c].next ??= V()).copy(ribs[c].aim).multiplyScalar(2).add(a).add(b).normalize() } for (const k of ribs) { k.aim.copy(k.next); clear(k, k.P0, k.aim, o) } }
      for (const k of ribs) { // it comes after the body a little: a damped spring, still once it is there
        k.last.copy(fresh ? k.aim : k.u); if (fresh || k.u.dot(k.aim) < -0.9) { k.u.copy(k.aim); k.v.set(0, 0, 0) } else for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; i < n; i++) { d.copy(k.aim).sub(k.u).multiplyScalar(260).addScaledVector(k.v, -25); k.v.addScaledVector(d, h); k.u.addScaledVector(k.v, h) }
        k.u.normalize(); old.copy(k.u); clear(k, k.P0, k.u, o); if (old.distanceToSquared(k.u) > 1e-8) k.v.addScaledVector(k.u, -k.v.dot(k.u)).multiplyScalar(0.8)
        const most = 9 * dt, by = k.last.angleTo(k.u); if (!fresh && by > most) { k.u.copy(w.copy(k.last).lerp(k.u, most / by)).normalize(); floor(k, k.P0, k.u); k.v.multiplyScalar(0.7) } } // a leg that whips past takes the rib along in a few frames, never in one
    }
    sheet(dt, speed, wind)
    for (const [ki, o] of panels.entries()) { const { ribs } = o
      if (o.N) chain(o, ki, dt, speed) // placed below, once both halves are known
      else ribs.forEach((k, c) => { d.copy(k.dir).applyQuaternion(hq); k.q.setFromUnitVectors(d, k.u).multiply(hq); half.copy(k.rq).slerp(k.q, 0.5); k.P1.copy(k.dir).applyQuaternion(half).multiplyScalar(BEND / 2).add(k.P0)
        ;[[k.P0, k.rq], [k.P1, k.q]].forEach(([at, turn], l) => { const b = o.B[c * 2 + l]; b.position.copy(at); hero.worldToLocal(b.position); b.quaternion.copy(turn).premultiply(inv) }) }) }
    middle(); for (const o of panels) if (o.N) place(o)
    for (const o of fronts) board(o, dt)
    for (const o of [...belts, ...fronts]) { o.hip.position.copy(h1); hero.worldToLocal(o.hip.position); o.hip.quaternion.copy(hq).premultiply(inv) }
    fresh = false
  }
  return { panels: list.map((o) => (o.belt ? belts : o.front ? fronts : panels).find((k) => k.geo === o.geo)), solids: S, update, reset() { fresh = true } }
}
