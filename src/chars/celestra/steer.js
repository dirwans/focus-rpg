/* Keeps a weapon out of her own legs, trunk and head. The weapon is known by its real outline (slices every 4 cm), the body by points on skin and armor that move with the bones.
 * When they would meet, the wrist turns the blade past; what the wrist cannot give comes from the shoulder. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), WRIST = 0.8, SHOULDER = 0.45, ROOM = 0.008, SLICE = 0.04, CELL = 0.016, GRIP = 0.055, TRY = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4]
/** Parts of the body: [from bone, to bone]. */
const PART = [['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot'], ['Hips', 'Neck'], ['Neck', 'Head']]
export function steer(bones, rest) {
  let blade = null, parts = [], live = null
  const part = (p) => { const s = p.x > 0 ? 0 : 1; return p.y > rest.Neck.y ? 5 : p.y > rest.LeftUpLeg.y + 0.03 ? 4 : p.y > rest.LeftLeg.y ? s : 2 + s }
  const local = (o) => { const p = o.parent.getWorldQuaternion(Q()).invert(); return (w) => { o.quaternion.copy(p.multiply(w)); o.updateMatrixWorld(true) } }
  const turn = (o, axis, a) => local(o)(o.getWorldQuaternion(Q()).premultiply(Q().setFromAxisAngle(axis, a)))
  const place = () => { for (const g of parts) for (let i = 0; i < g.n; i++) { let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = g.w[i * 4 + j]; if (!w) continue; const e = g.m[g.b[i * 4 + j]].elements, a = g.p[i * 3], b = g.p[i * 3 + 1], c = g.p[i * 3 + 2]; x += w * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += w * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += w * (e[2] * a + e[6] * b + e[10] * c + e[14]) } g.at[i * 3] = x; g.at[i * 3 + 1] = y; g.at[i * 3 + 2] = z } }
  const near = (a, b, c, d) => { const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), den = A * C - B * B, k = (x) => Math.min(1, Math.max(0, x)); let s = den > 1e-9 ? k((B * E - C * D) / den) : 0; const t = k((B * s + E) / C); s = k((B * t - D) / A); return [a.clone().addScaledVector(u, s), c.clone().addScaledVector(v, t)] }
  /** How far the weapon must go along n to be free of these points; null if it does not touch them at all. */
  function out(points, n, U, X, Z) { const w = U.clone().cross(n), xn = X.dot(n), zn = Z.dot(n), xw = X.dot(w), zw = Z.dot(w); let worst = null
    for (const [x, y, z, s, r] of points) { const side = x * w.x + y * w.y + z * w.z, lo = Math.min(r[0] * xw, r[1] * xw) + Math.min(r[2] * zw, r[3] * zw), hi = Math.max(r[0] * xw, r[1] * xw) + Math.max(r[2] * zw, r[3] * zw); if (side < lo - 0.008 || side > hi + 0.008) continue
      const deep = x * n.x + y * n.y + z * n.z - Math.min(r[0] * xn, r[1] * xn) - Math.min(r[2] * zn, r[3] * zn) + ROOM; if (deep <= 0) continue; const turn = Math.atan(deep / Math.max(0.1, Math.abs(s))); if (!worst || turn > worst.turn) worst = { deep, turn, n, U: U.clone().multiplyScalar(Math.sign(s)) } } return worst }
  /** The worst meeting of weapon and body: { deep, turn (rad for the wrist), n (way out) } or null. */
  function meet(first) { const H = bones[blade.side + 'Hand'], q = H.getWorldQuaternion(Q()), o = H.localToWorld(blade.at.clone()), X = blade.x.clone().applyQuaternion(q), U = blade.y.clone().applyQuaternion(q), Z = blade.z.clone().applyQuaternion(q), S = blade.slices, tip = o.clone().addScaledVector(U, blade.end), low = o.clone().addScaledVector(U, blade.start), front = V(0, 0, 1).applyQuaternion(bones.Hips.getWorldQuaternion(Q())); let worst = null
    for (const g of parts) { const [p, c] = near(low, tip, bones[g.from].getWorldPosition(V()), bones[g.to].getWorldPosition(V())), n = p.sub(c); if (n.length() > 0.45) continue; n.addScaledVector(front, 0.07); n.addScaledVector(U, -n.dot(U)); if (n.lengthSq() < 1e-6) continue; n.normalize(); const pts = []
      for (let i = 0; i < g.n; i++) { const x = g.at[i * 3] - o.x, y = g.at[i * 3 + 1] - o.y, z = g.at[i * 3 + 2] - o.z, s = x * U.x + y * U.y + z * U.z; if (s < blade.start || s > blade.end || Math.abs(s) < GRIP) continue; const r = S[Math.min(S.length - 1, Math.floor((s - blade.start) / SLICE))]; if (r) pts.push([x, y, z, s, r]) }
      let way = null; for (const t of TRY) { const m = n.clone().applyAxisAngle(U, t), hit = out(pts, m, U, X, Z); if (!hit) { way = null; break } hit.cost = hit.turn * (1 + Math.abs(t) * 0.3) * (g.side === t ? 0.4 : 1); hit.t = t; hit.part = g.from; if (!way || hit.cost < way.cost) way = hit } if (first) g.side = way ? way.t : null; if (way && (!worst || way.turn > worst.turn)) worst = way } return worst }
  return {
    /** b: { side, at, x, y, z (frame of the weapon in the hand), slices, start, end } */
    set(b) { this.undo(); blade = b },
    /** Meshes to stay out of; called again when armor is put on or taken off. */
    body(meshes) { const all = PART.map(([from, to]) => ({ from, to, p: [], b: [], w: [], m: [], had: new Map() })), v = V(), M4 = new Map()
      for (const o of meshes) { const g = o.geometry.attributes, at = o.skeleton.bones; for (const i of new Set(o.geometry.index.array)) { v.fromBufferAttribute(g.position, i); if (v.y > rest.LeftUpLeg.y + 0.03 && v.y < rest.Neck.y && Math.abs(v.x) > 0.19) continue; const k = all[part(v)], key = Math.round(v.x / CELL) + ',' + Math.round(v.y / CELL) + ',' + Math.round(v.z / CELL); if (k.had.has(key)) continue; k.had.set(key, 1); k.p.push(v.x, v.y, v.z)
        for (let j = 0; j < 4; j++) { const b = g.skinIndex.getComponent(i, j), id = o.skeleton.uuid + b; let m = k.had.get(id); if (m === undefined) { m = k.m.length; k.had.set(id, m); k.m.push({ bone: at[b], inv: o.skeleton.boneInverses[b], elements: null, mat: new THREE.Matrix4() }) } k.b.push(m); k.w.push(g.skinWeight.getComponent(i, j)) } } }
      parts = all.map((k) => ({ ...k, had: null, n: k.p.length / 3, at: new Float32Array(k.p.length) })).filter((k) => k.n) },
    undo() { if (live) for (const [o, was, put] of live) if (o.quaternion.equals(put)) o.quaternion.copy(was); live = null },
    ready() { for (const g of parts) for (const m of g.m) m.elements = m.mat.multiplyMatrices(m.bone.matrixWorld, m.inv).elements; place() },
    depth() { if (!blade) return 0; this.ready(); const m = meet(); return m ? m.deep - ROOM : 0 }, meet,
    update() { if (!blade || !parts.length) return; this.ready(); let m = meet(true); if (!m) return
      const H = bones[blade.side + 'Hand'], A = bones[blade.side + 'Arm'], wasH = H.quaternion.clone(), wasA = A.quaternion.clone(); let wrist = 0, arm = 0
      for (let n = 0; n < 10 && m; n++) { const a = Math.min(m.turn, 0.25)
        if (wrist < WRIST && m.turn < 0.7) { turn(H, m.U.clone().cross(m.n).normalize(), Math.min(a, WRIST - wrist)); wrist += a }
        else if (arm < SHOULDER) { const l = H.getWorldPosition(V()).sub(A.getWorldPosition(V())), k = Math.min(m.deep / l.length(), 0.15, SHOULDER - arm); turn(A, l.cross(m.n).normalize(), k); arm += k } else break
        m = meet() }
      live = [[H, wasH, H.quaternion.clone()], [A, wasA, A.quaternion.clone()]] } }
}
const EFFECT = /^(lightning|fire)$/ // glow, not steel
/** Outline of a weapon: its extent across, in slices along y (all in the frame of `frame`, scaled). */
export function outlineOf(object, frame) {
  frame.updateWorldMatrix(true, true); const inv = frame.matrixWorld.clone().invert(), k = frame.getWorldScale(V()).x, m = new THREE.Matrix4(), slices = []; let end = 0, start = 0
  object.traverse((o) => { if (!o.isMesh || EFFECT.test(o.name)) return; const P = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) start = Math.min(start, V().fromBufferAttribute(P, i).applyMatrix4(m).y * k) })
  object.traverse((o) => { if (!o.isMesh || EFFECT.test(o.name)) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count; m.multiplyMatrices(inv, o.matrixWorld)
    for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((j) => V().fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(m).multiplyScalar(k)), y0 = Math.min(t[0].y, t[1].y, t[2].y), y1 = Math.max(t[0].y, t[1].y, t[2].y); end = Math.max(end, y1)
      for (let s = Math.max(0, Math.floor((y0 - start) / SLICE)); s <= Math.floor((y1 - start) / SLICE); s++) { const r = slices[s] ||= [9, -9, 9, -9]; for (const p of t) { r[0] = Math.min(r[0], p.x); r[1] = Math.max(r[1], p.x); r[2] = Math.min(r[2], p.z); r[3] = Math.max(r[3], p.z) } } } })
  return { slices, start, end }
}
