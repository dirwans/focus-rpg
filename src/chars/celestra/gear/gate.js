/* Oracle Set 42: the summoning gate behind her back, made in code (no model). Broken ring segments with lights, crystal blades round them.
 * It floats after the chest, stays mostly upright, turns and breathes by itself and never goes into the floor. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion()
const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); m.userData.metalwork = true; return m }
/** a flat piece of ring between two angles (0 = right, anticlockwise) */
function arc(r0, r1, a0, a1, deep) {
  const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 12 }).translate(0, 0, -deep / 2)
}

export function gate(set, M, put) {
  if (set !== 'oracle42') return null
  const { bones, hero } = M, D = Math.PI / 180
  const silver = mat({ color: 0xaeb4c2, roughness: 0.3, metalness: 0.8 }), blue = mat({ color: 0x14296b, roughness: 0.32, metalness: 0.55 })
  const light = mat({ color: 0x59c4d8, emissive: new THREE.Color(0.03, 0.45, 0.6), emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.2, flatShading: true })
  const violet = mat({ color: 0x9a8ae0, emissive: new THREE.Color(0.2, 0.12, 0.6), emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.2, flatShading: true })
  const root = new THREE.Group(), ring = new THREE.Group(), inner = new THREE.Group(); root.add(ring, inner)
  const add = (to, g, m, x = 0, y = 0, z = 0, turn = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = turn; o.castShadow = true; to.add(o); return o }
  // six broken segments, open at the bottom so that the hair and the coat show
  for (const mid of [90, 30, -28, 150, 208]) { const a0 = (mid - 22) * D, a1 = (mid + 22) * D
    add(ring, arc(0.335, 0.385, a0, a1, 0.018), blue); add(ring, arc(0.385, 0.4, a0, a1, 0.026), silver); add(ring, arc(0.32, 0.335, a0, a1, 0.026), silver)
    for (let i = -2; i <= 2; i++) { const a = (mid + i * 7.5) * D, h = i % 2 ? 0.02 : 0.03; add(ring, new THREE.BoxGeometry(0.007, h, 0.034), light, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0, a - Math.PI / 2 + (i % 2) * 0.5) } }
  // a thin inner ring of small stones that turns the other way
  for (let i = 0; i < 12; i++) { const a = i * 30 * D; add(inner, new THREE.OctahedronGeometry(1, 0).scale(0.009, 0.022, 0.009), i % 2 ? violet : light, Math.cos(a) * 0.275, Math.sin(a) * 0.275, 0, a - Math.PI / 2) }
  // crystal blades pointing outwards: [angle, length]
  const blades = [[90, 0.11], [60, 0.14], [0, 0.24], [-55, 0.12], [120, 0.14], [180, 0.24], [235, 0.12]].map(([deg, len], i) => {
    const b = new THREE.Group(), a = deg * D; ring.add(b); b.rotation.z = a - Math.PI / 2
    add(b, new THREE.OctahedronGeometry(1, 0).scale(0.026, len / 2, 0.014), i % 3 === 0 ? violet : light, 0, len * 0.2, 0)
    add(b, new THREE.OctahedronGeometry(1, 0).scale(0.04, 0.022, 0.022), silver, 0, -len * 0.3, 0)
    return { b, a, r: 0.45 + len * 0.3, seed: i * 1.7 } })
  // long slabs of runes that hang in the air outside the ring, two a side: [side, out, height, length]
  const slabs = [[1, 0.5, -0.12, 0.4], [1, 0.4, -0.36, 0.3], [-1, 0.5, -0.12, 0.4], [-1, 0.4, -0.36, 0.3]].map(([side, x, y, len], i) => {
    const g = new THREE.Group(); root.add(g)
    const s = new THREE.Shape(); s.moveTo(0, len / 2); s.lineTo(0.026, len / 2 - 0.04); s.lineTo(0.026, -len / 2 + 0.05); s.lineTo(0, -len / 2); s.lineTo(-0.026, -len / 2 + 0.05); s.lineTo(-0.026, len / 2 - 0.04); s.closePath()
    add(g, new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.003, bevelSegments: 1 }).translate(0, 0, -0.004), silver)
    const inlay = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false }).translate(0, 0, -0.008).scale(0.66, 0.9, 1); add(g, inlay, blue)
    for (let n = 0, m = Math.round(len / 0.055); n < m; n++) { const h = (n - (m - 1) / 2) * 0.047, t = (i * 7 + n * 5) % 4
      add(g, new THREE.BoxGeometry(0.02, 0.005, 0.022), light, 0, h, 0, t * 0.5 - 0.7); add(g, new THREE.BoxGeometry(0.005, 0.024, 0.022), light, t < 2 ? -0.006 : 0.006, h, 0) }
    return { g, side, x, y, seed: i * 2.3 } })
  put('armor', root)
  const at = V(), want = V(), q = Q(), up = Q(), inv = Q(), f = V()
  let time = 0, fresh = true
  function update(dt) {
    time += dt; hero.updateMatrixWorld(true); bones.Spine2.getWorldPosition(want); hero.worldToLocal(want)
    bones.Spine2.getWorldQuaternion(q); q.premultiply(hero.getWorldQuaternion(inv).invert())
    f.set(0, 0, 1).applyQuaternion(q); up.setFromAxisAngle(V(0, 1, 0), Math.atan2(f.x, f.z)); up.slerp(q, 0.55) // turns with her, leans only half as much
    want.add(f.set(0, 0.06, -0.24).applyQuaternion(up)); want.y = Math.max(want.y, 0.8) // the lowest blade stays above the floor
    if (fresh || at.distanceToSquared(want) > 1) { at.copy(want); root.quaternion.copy(up); fresh = false }
    else { const k = 1 - Math.exp(-dt * 9); at.lerp(want, k); root.quaternion.slerp(up, k) }
    root.position.copy(at); root.position.y += Math.sin(time * 1.6) * 0.012
    ring.rotation.z = Math.sin(time * 0.7) * 0.06; inner.rotation.z = -time * 0.5
    for (const k of blades) { const r = k.r + Math.sin(time * 2.1 + k.seed) * 0.014; k.b.position.set(Math.cos(k.a) * r, Math.sin(k.a) * r, Math.sin(time * 1.4 + k.seed) * 0.012) }
    for (const k of slabs) { k.g.position.set(k.side * (k.x + Math.sin(time * 1.3 + k.seed) * 0.012), k.y + Math.sin(time * 1.7 + k.seed) * 0.02, 0.02); k.g.rotation.z = k.side * (0.13 + Math.sin(time * 0.9 + k.seed) * 0.03) }
    light.emissiveIntensity = 0.65 + 0.3 * Math.sin(time * 3); violet.emissiveIntensity = 0.55 + 0.3 * Math.sin(time * 3 + 2)
  }
  update(0); fresh = true
  return { update, reset() { fresh = true } }
}
