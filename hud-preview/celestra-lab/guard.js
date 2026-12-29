/* Keeps hands and forearms out of the trunk, in every motion and also while one motion fades into the next.
 * The trunk is measured from the skin as an oval per 3 cm of height; a hand inside it is led around the side of the body, and shoulder and elbow follow. */
import * as THREE from 'three'

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), ss = THREE.MathUtils.smoothstep, STEP = 0.03
export function trunkGuard(geo, list, bones, rest) {
  const chain = ['Hips', 'Spine', 'Spine1', 'Spine2'], own = new Set(chain.map((n) => list.findIndex((b) => b.name === n))), p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, y0 = 0.88, N = Math.ceil((rest.LeftArm.y - 0.05 - y0) / STEP), box = Array.from({ length: N }, () => [0, 9, -9])
  for (let i = 0; i < p.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (own.has(si.getComponent(i, j))) w += sw.getComponent(i, j); const k = Math.floor((p.getY(i) - y0) / STEP); if (w < 0.7 || k < 0 || k >= N) continue; const b = box[k]; b[0] = Math.max(b[0], Math.abs(p.getX(i))); b[1] = Math.min(b[1], p.getZ(i)); b[2] = Math.max(b[2], p.getZ(i)) }
  const oval = (y) => { const f = THREE.MathUtils.clamp((y - y0) / STEP - 0.5, 0, N - 1.001), i = Math.floor(f), k = f - i, m = (j) => box[i][j] + (box[i + 1][j] - box[i][j]) * k; return [m(0), (m(1) + m(2)) / 2, (m(2) - m(1)) / 2] }
  const inv = new THREE.Matrix4(), a = V(), b = V(), c = V(), h = V(), q = Q(), out = V(), best = V()
  /** Way out for one point (world), or null. m: 1 left arm, -1 right arm. */
  function push(w, r, m) { let bone, l; for (const n of chain) { const x = bones[n].worldToLocal(a.copy(w)).add(rest[n]); if (!bone || x.y > rest[n].y) { bone = n; l = x.clone() } } if (l.y < y0 || l.y > y0 + N * STEP) return null
    const edge = ss(l.y, y0, y0 + 0.05) * (1 - ss(l.y, y0 + N * STEP - 0.05, y0 + N * STEP)), [hx, cz, hz] = oval(l.y), A = hx + r, B = hz + r, z = l.z - cz, e = Math.hypot(l.x / A, z / B); if (e >= 1) return null
    const k = ss(e, 0.6, 0.9), side = m * A * Math.sqrt(Math.max(0, 1 - (z / B) ** 2)), s = 1 / Math.max(e, 0.3); out.set((side + (l.x * s - side) * k - l.x) * edge, 0, z * (s - 1) * k * edge); return out.applyQuaternion(bones[bone].getWorldQuaternion(q)) }
  const points = (s) => { const e = bones[s + 'ForeArm'].getWorldPosition(V()), w = bones[s + 'Hand'].getWorldPosition(V()), f = bones[s + 'HandIndex3'].getWorldPosition(V()), half = (x, y, k) => x.clone().lerp(y, k); return [[half(e, w, 0.45), 0.034], [half(e, w, 0.75), 0.027], [w, 0.022], [half(w, f, 0.5), 0.016], [f, 0.008]] }
  const deep = (s, m) => { best.set(0, 0, 0); for (const [x, r] of points(s)) { const o = push(x, r, m); if (o && o.lengthSq() > best.lengthSq()) best.copy(o) } return best }
  const setWorld = (n, w) => { const o = bones[n]; o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(w)); o.updateMatrixWorld(true) }
  return { on: true, depth: (s) => deep(s, s === 'Left' ? 1 : -1).length(),
    update() { if (!this.on) return; for (const [s, m] of [['Left', 1], ['Right', -1]]) for (let n = 0; n < 4; n++) { const d = deep(s, m); if (d.length() < 0.001) break
      const A = bones[s + 'Arm'], F = bones[s + 'ForeArm'], H = bones[s + 'Hand'], top = A.getWorldPosition(a).clone(), el = F.getWorldPosition(b).clone(), wr = H.getWorldPosition(c).clone(), qa = A.getWorldQuaternion(Q()), qf = F.getWorldQuaternion(Q()), qh = H.getWorldQuaternion(Q()), l1 = el.distanceTo(top), l2 = wr.distanceTo(el)
      const to = h.copy(wr).add(d).sub(top), len = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999), u = to.clone().normalize(), bend = el.clone().sub(top).addScaledVector(d, 0.6); bend.addScaledVector(u, -bend.dot(u)).normalize(); const x = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), e2 = u.clone().multiplyScalar(l1 * x).addScaledVector(bend, l1 * Math.sqrt(Math.max(0, 1 - x * x))), f2 = u.clone().multiplyScalar(len).sub(e2)
      const s1 = Q().setFromUnitVectors(el.clone().sub(top).normalize(), e2.clone().normalize()), s2 = Q().setFromUnitVectors(wr.clone().sub(el).normalize(), f2.normalize()); setWorld(s + 'Arm', s1.multiply(qa)); setWorld(s + 'ForeArm', s2.multiply(qf)); setWorld(s + 'Hand', qh) } } }
}
