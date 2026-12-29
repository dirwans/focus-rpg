// A big soft collar next to shoulder caps: when a raised shoulder brings a cap up into it, the collar gives way like cloth and rests on the cap instead of being cut by it. Made for the Arcanist (gen3d-test/celestra-arcanist-1/art/blast-front-flow-ref.png).
import * as THREE from 'three'
const D = 180 / Math.PI, ss = THREE.MathUtils.smoothstep, NECK = new THREE.Vector3(0, 1.52, -0.02), V = () => new THREE.Vector3()
const RIM = [[0, 13.5], [20, 17.5], [40, 23.5], [56, 28], [85, 32.5], [117, 24.5], [130, 17], [150, 6], [180, -8.5]] // lower rim of the collar seen from inside the neck: degrees round it (0 in front), degrees up; same on both sides
const rimAt = (a) => { a = Math.abs(a); for (let i = 1; i < RIM.length; i++) if (a <= RIM[i][0]) { const [x, y] = RIM[i - 1], [X, Y] = RIM[i]; return y + (Y - y) * (a - x) / (X - x) } return RIM.at(-1)[1] }

/** chest, caps: geometries in the rest pose; caps = { Left, Right }, turning round joints[side]. */
export function collar(chest, caps, joints) {
  const at = chest.attributes.position, from = at.array.slice(), list = [], v = V(), u = V(), o = V(), back = new THREE.Matrix4(), box = {}
  for (let i = 0; i < at.count; i++) { const x = from[i * 3], y = from[i * 3 + 1] - 1.47, z = from[i * 3 + 2] + 0.02, a = Math.atan2(x, z) * D, w = ss(Math.asin(y / Math.hypot(x, y, z)) * D, rimAt(a) - 14, rimAt(a) + 2); if (w > 0) list.push([i * 3, w]) }
  for (const s in caps) { const b = new THREE.Box3().setFromBufferAttribute(caps[s].attributes.position), c = b.getCenter(V()).sub(joints[s]), h = b.getSize(V()).multiplyScalar(0.5); box[s] = { c, h: h.multiplyScalar(0.62) } }
  let bent = false
  /** poses: { Left, Right } = matrix of each cap, from its joint's rest frame to the rest pose of the chest. */
  return function (poses) { let any = false; for (const [i] of list) for (let j = 0; j < 3; j++) at.array[i + j] = from[i + j]
    for (const s in poses) { const { c, h } = box[s]; back.copy(poses[s]).invert(); o.copy(NECK).applyMatrix4(back).sub(c).divide(h).normalize().multiplyScalar(-0.8) // everything is pushed towards the neck, away from the far side of the cap
      for (const [i, w] of list) { v.set(at.array[i], at.array[i + 1], at.array[i + 2]); u.copy(v).applyMatrix4(back).sub(c).divide(h).sub(o); const l = u.length(); if (l > 4 || l < 1e-4) continue; u.divideScalar(l)
        const b = o.dot(u), edge = -b + Math.sqrt(b * b + 1 - o.lengthSq()), far = edge * 1.6; if (l >= far) continue // the ray leaves the cap at edge; the cloth between there and far makes room
        u.multiplyScalar(edge + l * (far - edge) / far).add(o).multiply(h).add(c).applyMatrix4(poses[s]); v.lerp(u, w); at.array[i] = v.x; at.array[i + 1] = v.y; at.array[i + 2] = v.z; any = true } }
    if (any || bent) at.needsUpdate = true; bent = any }
}
