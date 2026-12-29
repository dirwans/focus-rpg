/* Hip accessories made in code (no model): Oracle Set 1 gets a crystal buckle and a short front tab with a spirit drop.
 * Each hangs on one joint under the hips: it hangs down, goes along with a thigh that lifts it and settles with a short swing. */
import * as THREE from 'three'
import { outline } from '../celestra.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { clamp } = THREE.MathUtils
const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); m.userData.metalwork = true; return m }
const plate = (pts, deep) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.0022, bevelThickness: 0.0022, bevelSegments: 2 }); return g.translate(0, 0, -deep / 2) }
const gem = (w, h, d) => new THREE.OctahedronGeometry(1, 0).scale(w, h, d)
const ring = (r, t) => new THREE.TorusGeometry(r, t, 8, 20)

export function charms(set, M, put) {
  if (set !== 'oracle1') return null
  const { bones, rest, hero, skin } = M
  const ivory = mat({ color: 0xcfc5ae, roughness: 0.42, metalness: 0.35 }), gold = mat({ color: 0x9c845a, roughness: 0.32, metalness: 0.75 })
  const light = mat({ color: 0x46b6c8, emissive: new THREE.Color(0.02, 0.36, 0.46), emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.2, flatShading: true })
  /** bits: [geometry, material, [x, y, z] from the pivot, turn about z] */
  const hang = (at, side, len, bits) => {
    const bone = new THREE.Bone(); bone.name = 'charm'; bone.position.copy(at).sub(rest.Hips); bones.Hips.add(bone)
    const skeleton = new THREE.Skeleton([bone], [new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z)])
    for (const [g0, m, [x, y, z], turn = 0] of bits) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.rotateZ(turn).translate(at.x + x, at.y + y, at.z + z); const n = g.attributes.position.count, w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4))
      const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, skin.bindMatrix); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; put('pants', o); if (m !== light) put('pants', outline(o, 0.001)) }
    return { bone, at, side, len, a: 0, b: 0, va: 0, vb: 0 }
  }
  // buckle: fixed on the belt
  const buckle = V(0, 1.112, 0.118)
  hang(buckle, null, 0, [[plate([[0, 0.034], [0.043, 0.006], [0.026, -0.026], [0, -0.034], [-0.026, -0.026], [-0.043, 0.006]], 0.006), gold, [0, 0, -0.003]],
    [plate([[0, 0.025], [0.031, 0.004], [0.019, -0.019], [0, -0.025], [-0.019, -0.019], [-0.031, 0.004]], 0.008), ivory, [0, 0, 0]], [gem(0.013, 0.019, 0.009), light, [0, 0, 0.007]]])
  const list = [
    // front tab: two layers, a line of light, the drop at its tip
    hang(V(0, 1.082, 0.12), 0, 0.22, [[plate([[-0.036, 0], [0.036, 0], [0.028, -0.1], [0, -0.152], [-0.028, -0.1]], 0.005), gold, [0, 0, -0.002]],
      [plate([[-0.029, -0.004], [0.029, -0.004], [0.022, -0.096], [0, -0.138], [-0.022, -0.096]], 0.007), ivory, [0, 0, 0]],
      [plate([[-0.014, -0.014], [-0.008, -0.014], [0, -0.108], [0.008, -0.014], [0.014, -0.014], [0, -0.128]], 0.002), light, [0, 0, 0.0065]],
      [ring(0.007, 0.0018), gold, [0, -0.158, 0]], [gem(0.012, 0.027, 0.012), light, [0, -0.19, 0]]]),
  ]
  const hq = Q(), inv = Q(), g = V(), k = V(), h = V(), qa = Q(), qb = Q(), X = V(1), Z = V(0, 0, 1), P = V(), d = V()
  function update(dt, { speed = 0 } = {}) {
    hero.updateMatrixWorld(true); bones.Hips.getWorldQuaternion(hq); inv.copy(hq).invert(); g.set(0, -1, 0).applyQuaternion(inv)
    const legs = ['Left', 'Right'].map((s) => { bones[s + 'Leg'].getWorldPosition(k); bones[s + 'UpLeg'].getWorldPosition(h); k.sub(h).applyQuaternion(inv).normalize(); return { fore: Math.atan2(k.z, -k.y), out: Math.atan2(k.x * (s === 'Left' ? 1 : -1), -k.y) } })
    for (const c of list) {
      const own = c.side ? legs[c.side > 0 ? 0 : 1] : null
      // forward: hang, or lie on the thigh that comes up; sideways: hang, or go out with the leg
      const fore = Math.max(Math.atan2(g.z, -g.y) - speed * 0.035, own ? own.fore : Math.max(legs[0].fore, legs[1].fore)), side = Math.atan2(g.x, -g.y)
      const out = own ? c.side * Math.max(side * c.side, own.out - 0.06) : side, A = clamp(fore, -0.6, 1.55), B = clamp(out, -1.4, 1.4)
      for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), s = dt / n; i < n; i++) { c.va += ((A - c.a) * 140 - c.va * 13) * s; c.vb += ((B - c.b) * 140 - c.vb * 13) * s; c.a += c.va * s; c.b += c.vb * s }
      if (A > c.a + 0.25) c.a = A - 0.25; if (own && c.side * (B - c.b) > 0.25) c.b = B - c.side * 0.25 // a leg is solid: never far behind it
      const turn = (a) => c.bone.quaternion.copy(qb.setFromAxisAngle(Z, c.b)).multiply(qa.setFromAxisAngle(X, -a))
      let a = c.a; turn(a); for (let i = 0; i < 12; i++) { bones.Hips.localToWorld(P.copy(c.bone.position)); d.set(0, -c.len, 0).applyQuaternion(c.bone.quaternion).applyQuaternion(hq).add(P); if (d.y > 0.015) break; turn(a += 0.12) } // not through the floor
    }
  }
  return { update, reset() { for (const c of list) c.a = c.b = c.va = c.vb = 0 } }
}
