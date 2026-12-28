/* Loose panels of the gear (coat tails, front flaps) as real cloth: a small net of points per panel, fixed under the belt, with weight, drag from the air,
 * a little stiffness, and the thighs, shins and hips as solid parts. The points carry bones, the bones carry the mesh, so the drawn shape stays the same at rest. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, H = 1 / 120
/** Solid parts: [bone, from, to, radius there, radius here] in rest-pose metres. */
const solids = (rest) => ['Left', 'Right'].flatMap((s, i) => { const m = i ? -1 : 1, up = rest[s + 'UpLeg'], knee = rest[s + 'Leg'], foot = rest[s + 'Foot']; return [
  { bone: s + 'UpLeg', a: up.clone().add(V(0, 0, 0.012)), b: knee.clone().add(V(0, 0, 0.01)), ra: 0.1, rb: 0.074, fold: true }, { bone: s + 'Leg', a: knee.clone().add(V(0, 0, -0.012)), b: foot.clone(), ra: 0.084, rb: 0.062 }, { bone: 'Hips', a: V(m * 0.06, 1.1, -0.015), b: V(m * 0.07, 0.97, -0.02), ra: 0.09, rb: 0.105 }] })

/** Radius at t. The thigh is thin at the hip joint: there the flesh folds away when the leg comes up, and the root of a panel stays free. */
const wide = (s, t) => lerp(s.ra, s.rb, t) * (s.fold ? lerp(0.5, 1, clamp(t / 0.3, 0, 1)) : 1)

/** The net of one panel, from its own geometry. o: { rows, cols, top: height of the fixed row, back: true for a panel behind the body, stiff, leg: share of the thigh's swing that the drawn shape follows, hang: a joint of the gear that carries the fixed row instead of the hips, drag: share of the air it meets, push: how far a leg may move it in one round (m), flutter: light cloth that billows (0 none): gusts that swing round and a ripple that runs down to the hem } */
/** The net of a panel that goes round the hip (wrap: true): its columns follow the angle round the body, not x, so front and back edge stay apart. */
function round(geo, o) {
  const at = geo.attributes.position, n = at.count, ang = (p) => Math.atan2(p.x * o.side, p.z + 0.03), P = Array.from({ length: n }, (_, i) => V().fromBufferAttribute(at, i)), W = P.map(ang), low = Math.min(...P.map((p) => p.y)), { rows: R, cols: C } = o, y = (r) => lerp(o.top, low + 0.004, r / (R - 1)), edge = []
  for (let r = 0; r < R; r++) { let band = 0.012, L; do { band *= 1.4; L = W.filter((_, i) => Math.abs(P[i].y - y(r)) < band) } while (L.length < 8); let a = Math.min(...L), b = Math.max(...L); const up = edge[r - 1], least = up ? (up[1] - up[0]) * 0.92 : 0.2; if (b - a < least) { const c = (a + b) / 2; a = c - least / 2; b = c + least / 2 } edge.push([a, b]) }
  const node = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = lerp(...edge[r], c / (C - 1)), near = P.map((p, i) => [((W[i] - a) * 0.2) ** 2 + (p.y - y(r)) ** 2, Math.hypot(p.x, p.z + 0.03)]).sort((u, v) => u[0] - v[0]).slice(0, 8), l = near.reduce((s, q) => s + q[1], 0) / near.length; node.push(V(Math.sin(a) * l * o.side, y(r), Math.cos(a) * l - 0.03)) }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); P.forEach((p, i) => { const v = clamp((o.top - p.y) / (o.top - y(R - 1)) * (R - 1), 0, R - 1), r = Math.min(R - 2, Math.floor(v)), f = v - r, a = lerp(edge[r][0], edge[r + 1][0], f), b = lerp(edge[r][1], edge[r + 1][1], f), u = clamp((W[i] - a) / (b - a), 0, 1) * (C - 1), c = Math.min(C - 2, Math.floor(u)), g = u - c
    si.set([r * C + c, r * C + c + 1, (r + 1) * C + c, (r + 1) * C + c + 1], i * 4); sw.set([(1 - f) * (1 - g), (1 - f) * g, f * (1 - g), f * g], i * 4) })
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); o.out = node.map((p) => V(p.x, 0, p.z + 0.03).normalize()); return node
}
function net(geo, o) {
  const at = geo.attributes.position, n = at.count, P = Array.from({ length: n }, (_, i) => V().fromBufferAttribute(at, i)), low = Math.min(...P.map((p) => p.y)), { rows: R, cols: C } = o, y = (r) => lerp(o.top, low + 0.004, r / (R - 1))
  const edge = Array.from({ length: R }, (_, r) => { let band = 0.012, L; do { band *= 1.4; L = P.filter((p) => Math.abs(p.y - y(r)) < band) } while (L.length < 8); let a = Math.min(...L.map((p) => p.x)), b = Math.max(...L.map((p) => p.x)); if (b - a < 0.036) { const c = (a + b) / 2; a = c - 0.018; b = c + 0.018 } return [a, b] })
  const node = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const x = lerp(...edge[r], c / (C - 1)), near = P.map((p) => [(p.x - x) ** 2 + (p.y - y(r)) ** 2, p.z]).sort((a, b) => a[0] - b[0]).slice(0, 8); node.push(V(x, y(r), near.reduce((s, q) => s + q[1], 0) / near.length)) }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); P.forEach((p, i) => { const v = clamp((o.top - p.y) / (o.top - y(R - 1)) * (R - 1), 0, R - 1), r = Math.min(R - 2, Math.floor(v)), f = v - r, a = lerp(edge[r][0], edge[r + 1][0], f), b = lerp(edge[r][1], edge[r + 1][1], f), u = clamp((p.x - a) / (b - a), 0, 1) * (C - 1), c = Math.min(C - 2, Math.floor(u)), g = u - c
    si.set([r * C + c, r * C + c + 1, (r + 1) * C + c, (r + 1) * C + c + 1], i * 4); sw.set([(1 - f) * (1 - g), (1 - f) * g, f * (1 - g), f * g], i * 4) })
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return node
}

/** list: [{ geo, rows, cols, top, back, stiff, side }]; gives every panel its skeleton, and one update for all. */
export function cloth(M, list) {
  const { hero, bones, rest } = M, S = solids(rest).map((s) => ({ ...s, la: s.a.clone().sub(rest[s.bone]), lb: s.b.clone().sub(rest[s.bone]), a0: V(), b0: V(), a1: V(), b1: V(), q: Q() }))
  const d = V(), e = V(), f = V(), out = V(), air = V(), A = V(), D = V(), N = V(), m4 = new THREE.Matrix4(), inv = Q(), q = Q(), hq0 = Q(), hq1 = Q(), HQ = Q(), h0 = V(), h1 = V(), HP = V()
  const frame = (o, get, r, c, to) => { const { rows: R, cols: C } = o; D.copy(get(Math.max(0, r - 1), c)).sub(get(Math.min(R - 1, r + 1), c)).normalize(); A.copy(get(r, Math.min(C - 1, c + 1))).sub(get(r, Math.max(0, c - 1))); A.addScaledVector(D, -A.dot(D)).normalize(); N.crossVectors(A, D); return to.setFromRotationMatrix(m4.makeBasis(A, D, N)) }
  /** distance and way from the axis of a solid part; t: place along it */
  const from = (p, a, b, o) => { e.copy(b).sub(a); const t = clamp(o.copy(p).sub(a).dot(e) / e.lengthSq(), 0, 1); o.addScaledVector(e, -t); return t }
  const panels = list.map((o) => { const node = (o.wrap ? round : net)(o.geo, o), { rows: R, cols: C } = o, links = []; const link = (i, j, k) => links.push([i, j, node[i].distanceTo(node[j]), k])
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; if (c < C - 1) link(i, i + 1, 1); if (r < R - 1) link(i, i + C, 1); if (r < R - 1 && c < C - 1) { link(i, i + C + 1, 0.6); link(i + 1, i + C, 0.6) } if (c < C - 2) link(i, i + 2, 0.5) }
    const B = node.map((p, i) => { const b = new THREE.Bone(); b.name = `cloth${i}`; b.position.copy(p); hero.add(b); return b }), first = (r, c) => node[r * C + c], turn = node.map((_, i) => frame(o, first, Math.floor(i / C), i % C, Q()).invert())
    // a point that lies close to the body in the drawn shape may stay that close
    const room = node.map((p) => S.map((s) => { const t = from(p, s.a, s.b, d); return Math.min(0, d.length() - wide(s, t) - 0.012) }))
    return { ...o, node, links, B, turn, room, local: node.map((p) => p.clone().sub(rest.Hips)), g0: node.slice(0, C).map(() => V()), g1: node.slice(0, C).map(() => V()), p: node.map((p) => p.clone()), was: node.map((p) => p.clone()), old: node.map((p) => p.clone()), skeleton: new THREE.Skeleton(B, node.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))) } })
  const LQ = []; let fresh = true, left = 0, time = 0
  function update(dt, { speed = 0, wind = 0.6 } = {}) {
    hero.updateMatrixWorld(true); bones.Hips.getWorldPosition(h1); bones.Hips.getWorldQuaternion(hq1)
    for (const s of S) { s.a1.copy(s.la).applyMatrix4(bones[s.bone].matrixWorld); s.b1.copy(s.lb).applyMatrix4(bones[s.bone].matrixWorld); bones[s.bone].getWorldQuaternion(s.q) }
    for (const k of panels) if (k.hang) k.g1.forEach((g, i) => g.copy(k.node[i]).applyMatrix4(k.hang.userData.inverse).applyMatrix4(k.hang.matrixWorld))
    let cut = 0; if (!fresh) for (const s of S) cut = Math.max(cut, s.b1.distanceTo(s.b0)); if (fresh || h1.distanceTo(h0) > 0.6 || cut > 16 * Math.max(dt, 1 / 60)) { // also when a motion starts over from another pose
      h0.copy(h1); hq0.copy(hq1); for (const s of S) { s.a0.copy(s.a1); s.b0.copy(s.b1) } for (const k of panels) k.p.forEach((p, i) => { p.copy(k.local[i]).applyQuaternion(hq1).add(h1); k.was[i].copy(p); k.old[i].copy(p) }); for (const k of panels) k.g1.forEach((g, i) => k.g0[i].copy(g)); fresh = false }
    left = Math.min(left + dt, 0.1); const n = Math.floor(left / H + 1e-6); left -= n * H; const way = f.set(0, 0, 1).applyQuaternion(hero.quaternion).clone()
    for (let step = 1; step <= n; step++) { const u = step / n; time += H; HP.lerpVectors(h0, h1, u); HQ.slerpQuaternions(hq0, hq1, u); for (const s of S) { s.a.lerpVectors(s.a0, s.a1, u); s.b.lerpVectors(s.b0, s.b1, u) }
      panels.forEach((k, ki) => { if (k.leg) (LQ[ki] ??= Q()).copy(HQ).slerp(S[k.side > 0 ? 0 : 3].q, k.leg) }) // panels that go with the thigh
      panels.forEach((k, ki) => { const { rows: R, cols: C, p: P, was } = k
        for (let i = 0; i < P.length; i++) { const p = P[i], r = Math.floor(i / C); if (!r) { if (k.hang) p.lerpVectors(k.g0[i], k.g1[i], u); else p.copy(k.local[i]).applyQuaternion(HQ).add(HP); was[i].copy(p); continue }
          const t = r / (R - 1), wave = Math.sin(time * 7.3 - r * 0.9 + ki * 1.7) * 0.5 + Math.sin(time * 11.9 - r * 1.4 + (i % C) * 0.6 + ki) * 0.3
          air.copy(way).multiplyScalar(-speed * (k.drag ?? 1) * (0.85 + 0.35 * wave)).add(d.set(wind * 0.5 * (0.6 + wave), 0, -wind * 0.6 * (0.6 + wave))) // the air moves past a hero who runs on the spot
          if (k.flutter) { const turn = 0.9 * Math.sin(time * 0.53) + 0.5 * Math.sin(time * 1.37 + 2), gust = 0.75 + 0.45 * Math.sin(time * 1.9 + ki) * Math.sin(time * 0.71), W = wind * k.flutter * gust; air.x += W * 1.5 * Math.sin(turn); air.z -= W * 1.1 * Math.cos(turn)
            air.addScaledVector(e.set(0, 0, k.back ? -1 : 1).applyQuaternion(HQ), k.flutter * t * (0.35 * wind + 0.12 * Math.min(speed, 4)) * (2.2 * Math.sin(time * 6.1 - r * 0.75 + (i % C) * 0.8 + ki * 2) + 1.1 * Math.sin(time * 9.7 - r * 1.2 - (i % C) * 0.5))) }
          d.copy(p).sub(was[i]).divideScalar(H).multiplyScalar(1 - (k.flutter ? 2.4 : 4) * H).clampLength(0, 3.5); was[i].copy(p); d.addScaledVector(e.copy(air).sub(d), 1.5 * H * (0.5 + 0.5 * t)); d.y -= 13 * H; p.addScaledVector(d, H)
          p.lerp(d.copy(k.local[i]).sub(k.local[i - C]).applyQuaternion(k.leg ? LQ[ki] : HQ).add(P[i - C]), lerp(0.05, 0.006, Math.sqrt(t)) * k.stiff) }
        for (let it = 0; it < 5; it++) {
          for (const [i, j, L, w] of k.links) { d.copy(P[j]).sub(P[i]); const l = d.length() || 1e-6, a = i < C ? 0 : 1, b = j < C ? 0 : 1; if (a + b) { d.multiplyScalar((l - L) / l * w / (a + b)); if (a) P[i].add(d); if (b) P[j].sub(d) } }
          for (let i = C; i < P.length; i++) { const p = P[i]
            const up = d.copy(p).sub(P[i - C]).applyQuaternion(inv.copy(HQ).invert()).y - 0.7 * k.node[i].distanceTo(k.node[i - C]); if (up > 0) p.addScaledVector(d.set(0, -1, 0).applyQuaternion(HQ), up * 0.6) // never folds upwards
            S.forEach((s, si) => { const t = from(p, s.a, s.b, d), r = wide(s, t) + (k.gap ?? 0.012) + k.room[i][si], l = d.length(); if (l >= r) return
              if (k.wrap) out.copy(k.out[i]); else out.set(0, 0, k.back ? -1 : 1); out.applyQuaternion(s.q); const side = d.dot(out) / (l || 1); if (side < 0.25) d.addScaledVector(out, (0.25 - side) * r).normalize(); else d.divideScalar(l) // always out on the side where the panel belongs
              out.copy(s.a).addScaledVector(e, t).addScaledVector(d, r).sub(p).clampLength(0, k.push ?? 0.009); p.add(out); was[i].add(out) }) // a little at a time, and a push gives no speed: a leg lifts the cloth but never throws it
            d.copy(p).sub(HP).applyQuaternion(inv.copy(HQ).invert()); const over = 0.003 - d.x * k.side; if (over > 0) p.addScaledVector(d.set(k.side, 0, 0).applyQuaternion(HQ), over * 0.4) // left and right panel do not cross
            if (p.y < 0.012) { p.y = 0.012; was[i].lerp(p, 0.3) } } }
        for (let i = C; i < P.length; i++) { const p = P[i], b = was[i]; d.copy(p).sub(k.old[i]); const l = d.length(); if (l > 0.04) { d.multiplyScalar(0.04 / l); p.copy(k.old[i]).add(d); b.copy(k.old[i]) } k.old[i].copy(p) } }) }
    h0.copy(h1); hq0.copy(hq1); for (const s of S) { s.a0.copy(s.a1); s.b0.copy(s.b1) }
    hero.getWorldQuaternion(inv).invert(); for (const k of panels) { const get = (r, c) => k.p[r * k.cols + c]; k.B.forEach((b, i) => { const r = Math.floor(i / k.cols); if (!r) { if (k.hang) { b.position.copy(k.g1[i]); k.g0[i].copy(k.g1[i]); k.hang.getWorldQuaternion(b.quaternion) } else { b.position.copy(k.local[i]).applyQuaternion(hq1).add(h1); b.quaternion.copy(hq1) } } else { b.position.copy(k.p[i]); b.quaternion.copy(frame(k, get, r, i % k.cols, q).multiply(k.turn[i])) } hero.worldToLocal(b.position); b.quaternion.premultiply(inv) }) }
  }
  return { panels, solids: S, update, reset() { fresh = true; left = 0 } }
}
