/* Soft arms: the turn of a limb around its own length is spread from joint to joint, as real muscles do, so shoulder, elbow and wrist never wring.
 * Every upper arm and forearm gets three helper bones (start, middle, end) that carry the skin; the real bones and all motions stay as they are.
 * Elbow and knee get a joint that bends only half way and grows a little across the limb, so the flesh keeps its thickness in the bend. */
import * as THREE from 'three'

const V = () => new THREE.Vector3()
/** list = rest bones of the body. Changes the skin weights of geo; returns the helper bones and a function that turns them, to call before the matrices are made. */
export function softArms(geo, list, bones, rest) {
  const id = (n) => list.findIndex((b) => b.name === n), extra = [], limbs = []
  for (const s of ['Left', 'Right']) for (const [a, b] of [['Arm', 'ForeArm'], ['ForeArm', 'Hand']]) {
    const axis = rest[s + b].clone().sub(rest[s + a]), L = axis.length(); axis.divideScalar(L)
    const first = list.length + extra.length, trio = [0, 1, 2].map((i) => { const o = Object.assign(new THREE.Bone(), { name: `${s}${a}Soft${i}` }); bones[s + a].add(o); extra.push(o); return o })
    limbs.push({ bone: bones[s + a], next: a === 'ForeArm' ? bones[s + b] : null, axis, L, trio, first, from: id(s + a), top: rest[s + a] }) }
  const joints = ['Left', 'Right'].flatMap((s) => [['Arm', 'ForeArm', 'Hand', 0.45], ['UpLeg', 'Leg', 'Foot', 0.08]].map(([a, b, c, grow]) => { const o = Object.assign(new THREE.Bone(), { name: `${s}${b}Half`, matrixAutoUpdate: false }); bones[s + a].add(o); extra.push(o)
    return { a: id(s + a), b: id(s + b), i: list.length + extra.length - 1, o, bone: bones[s + b], axis: rest[s + c].clone().sub(rest[s + b]).normalize(), at: rest[s + b].clone().sub(rest[s + a]), grow } }))
  const p = geo.attributes.position, si = geo.attributes.skinIndex, old = geo.attributes.skinWeight, sw = new THREE.BufferAttribute(new Float32Array(p.count * 4), 4), v = V()
  for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) sw.setComponent(i, j, old.getComponent(i, j)); geo.setAttribute('skinWeight', sw) // whole numbers would round the sum and make bumps
  for (let i = 0; i < p.count; i++) { const w = new Map(), in0 = new Map(); let hit = false; for (let j = 0; j < 4; j++) { const x = sw.getComponent(i, j); if (x) in0.set(si.getComponent(i, j), (in0.get(si.getComponent(i, j)) || 0) + x) }
    for (const j of joints) { const x = in0.get(j.a), y = in0.get(j.b); if (!x || !y) continue; const m = Math.min(x, y); hit = true; in0.set(j.i, 2 * m); in0.set(j.a, x - m); in0.set(j.b, y - m) }
    for (const [k, x] of in0) { if (!x) continue; const l = limbs.find((m) => m.from === k); if (!l) { w.set(k, (w.get(k) || 0) + x); continue }
      hit = true; const t = THREE.MathUtils.clamp((v.fromBufferAttribute(p, i).sub(l.top).dot(l.axis) / l.L - 0.06) / 0.84, 0, 1) * 2, n = Math.min(1, Math.floor(t)), f = t - n
      if (f < 1) w.set(l.first + n, x * (1 - f)); if (f > 0) w.set(l.first + n + 1, x * f) }
    if (!hit) continue; const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0); for (let j = 0; j < 4; j++) { si.setComponent(i, j, top[j]?.[0] ?? 0); sw.setComponent(i, j, (top[j]?.[1] ?? 0) / sum) } }
  const roll = (q, n) => { let a = 2 * Math.atan2(q.x * n.x + q.y * n.y + q.z * n.z, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a }
  const q = new THREE.Quaternion(), t = new THREE.Quaternion(), none = new THREE.Quaternion(), S = new THREE.Matrix4(), d = V()
  return { extra, update() { for (const l of limbs) { const a = -roll(l.bone.quaternion, l.axis), b = l.next ? roll(l.next.quaternion, l.axis) : 0; l.trio.forEach((o, i) => o.quaternion.setFromAxisAngle(l.axis, a + (b - a) * i / 2)) } 
    for (const j of joints) { q.copy(j.bone.quaternion).multiply(t.setFromAxisAngle(j.axis, -roll(j.bone.quaternion, j.axis))); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const half = Math.acos(Math.min(1, q.w)), k = j.grow * (1 / Math.cos(Math.min(half, 1.2)) - 1); d.set(q.x, q.y, q.z)
      j.o.matrix.makeRotationFromQuaternion(t.copy(none).slerp(q, 0.5)); if (d.length() > 1e-4) { d.normalize().cross(j.axis).normalize(); const { x, y, z } = d; j.o.matrix.multiply(S.set(1 + k * x * x, k * x * y, k * x * z, 0, k * x * y, 1 + k * y * y, k * y * z, 0, k * x * z, k * y * z, 1 + k * z * z, 0, 0, 0, 0, 1)) } j.o.matrix.setPosition(j.at); j.o.matrixWorldNeedsUpdate = true } } }
}
