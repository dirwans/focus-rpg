/* Simple training weapons, only stand-ins so the hands of a pose have something to hold: a longsword and a bow with a string that follows the hand. */
import * as THREE from 'three'
import { POSE, STRING } from './poses.js'
import { handle } from './fingers.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0)
const steel = new THREE.MeshStandardMaterial({ color: 0xaeb6c4, roughness: 0.38, metalness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x5b6070, roughness: 0.5, metalness: 0.3 }), leather = new THREE.MeshStandardMaterial({ color: 0x4a3328, roughness: 0.85 }), wood = new THREE.MeshStandardMaterial({ color: 0x8a6242, roughness: 0.7 }), thread = new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.8 })
const add = (g, geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o }
function sword() { // blade along +y, middle of the grip at 0
  const g = new THREE.Group(), L = 0.8, w = 0.021, t = 0.0045, y0 = 0.085, p = [], q = [], ring = (y, k) => [[-w * k, y, 0], [0, y, t * k], [w * k, y, 0], [0, y, -t * k]]
  const R = [ring(y0, 1), ring(y0 + L * 0.86, 0.78), ring(y0 + L, 0.02)]; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const a = R[i][j], b = R[i][(j + 1) % 4], c = R[i + 1][j], d = R[i + 1][(j + 1) % 4]; p.push(...a, ...c, ...b, ...b, ...c, ...d) }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.computeVertexNormals(); const m = steel.clone(); m.side = THREE.DoubleSide; add(g, b, m)
  add(g, new THREE.CylinderGeometry(0.0125, 0.014, 0.17, 12), leather, -0.01); const bar = add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.19, 10), dark, 0.08); bar.rotation.z = Math.PI / 2; for (const s of [1, -1]) add(g, new THREE.SphereGeometry(0.0125, 12, 8), dark, 0.08).position.x = s * 0.095; add(g, new THREE.SphereGeometry(0.021, 16, 12), dark, -0.105); return g }
const REACH = 0.6, BACK = 0.17
function bow() { // limbs along y, target along +z, grip at 0
  const g = new THREE.Group(), pts = [[-1, -BACK + 0.035], [-0.93, -BACK - 0.012], [-0.72, -0.1], [-0.4, 0.016], [-0.22, 0.014], [-0.1, 0], [0, 0], [0.1, 0], [0.22, 0.014], [0.4, 0.016], [0.72, -0.1], [0.93, -BACK - 0.012], [1, -BACK + 0.035]].map(([y, z]) => V(0, y * REACH, z)), c = new THREE.CatmullRomCurve3(pts), N = 60, K = 8, tube = new THREE.TubeGeometry(c, N, 1, K), a = tube.attributes.position, o = V()
  for (let i = 0; i <= N; i++) { const m = c.getPointAt(i / N), r = 0.006 + 0.0075 * (1 - Math.abs(i / N * 2 - 1) ** 1.4); for (let j = 0; j <= K; j++) { const k = i * (K + 1) + j; o.fromBufferAttribute(a, k).sub(m).multiplyScalar(r); o.x *= 1 + 0.35 * Math.min(1, Math.abs(m.y) / 0.12); o.add(m); a.setXYZ(k, o.x, o.y, o.z) } } tube.computeVertexNormals(); add(g, tube, wood); add(g, new THREE.CylinderGeometry(0.0165, 0.0165, 0.11, 14), leather); return g }
const rod = (m, r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), m); o.castShadow = true; o.frustumCulled = false; return o }, span = (o, a, b) => { const d = b.clone().sub(a), l = d.length() || 1e-6; o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)) }

/** kind: 'sword' or 'bow'. All bones stand unturned in the rest pose, so places and directions are taken from there. */
export function weapon(kind, body, scene) {
  const { bones, rest } = body, side = kind === 'sword' ? 'Right' : 'Left', m = side === 'Left' ? 1 : -1, palm = (m) => V(-m, 0, 0), knuckle = (s) => rest[s + 'HandIndex1'].clone().sub(rest[s + 'Hand']), f = knuckle(side).normalize(), p = palm(m).addScaledVector(f, -palm(m).dot(f)).normalize(), thumb = m > 0 ? p.clone().cross(f) : f.clone().cross(p)
  const g = kind === 'sword' ? sword() : bow(), hold = handle(rest, side, kind), y = hold.dir.clone(), z0 = kind === 'sword' ? p.clone() : f.clone().addScaledVector(p, -0.28), z = z0.addScaledVector(y, -z0.dot(y)).normalize()
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); g.position.copy(hold.mid); body.hands.grip(side, hold); bones[side + 'Hand'].add(g)
  const extra = new THREE.Group(), s1 = rod(thread, 0.0014), s2 = rod(thread, 0.0014), arrow = new THREE.Group(), tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.035, 8), dark), shaft = rod(wood, 0.0035); if (kind === 'bow') { tip.position.y = 0.72; shaft.scale.y = 0.72; shaft.position.y = 0.36; arrow.add(shaft, tip); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.08), new THREE.MeshStandardMaterial({ color: 0x74bd94, side: THREE.DoubleSide })); q.position.set(Math.cos(i * 2.094) * 0.011, 0.07, Math.sin(i * 2.094) * 0.011); q.rotation.y = -i * 2.094; arrow.add(q) } extra.add(s1, s2, arrow); scene.add(extra) }
  const pair = arrow.clone(); pair.visible = false; extra.add(pair) // the second arrow of a double shot
  const nock = knuckle('Right').multiplyScalar(1.12).add(palm(-1).multiplyScalar(0.022)), way = V(), shot = V(), from = V()
  return { group: g, update(name, t) { if (kind !== 'bow') return; body.hero.updateMatrixWorld(true); const a = g.localToWorld(V(0, REACH, -BACK + 0.035)), b = g.localToWorld(V(0, -REACH, -BACK + 0.035)), state = (POSE[name]?.bow || STRING[name])?.(t) || { hold: false }, n = state.hold ? bones.RightHand.localToWorld(nock.clone()) : a.clone().lerp(b, 0.5); span(s1, a, n); span(s2, b, n)
      arrow.visible = state.hold || state.fly > 0; pair.visible = arrow.visible && !!state.two; arrow.scale.set(state.big ? 2.4 : 1, 1, state.big ? 2.4 : 1); if (!arrow.visible) return; const rest0 = g.localToWorld(V(0.023, 0.06, 0)) /* beside the bow, above the hand */; if (state.hold || !shot.lengthSq()) { shot.copy(way.copy(rest0).sub(n).normalize()); from.copy(n) } arrow.position.copy(from).addScaledVector(shot, (state.fly || 0) * 22); arrow.quaternion.setFromUnitVectors(UP, shot); pair.quaternion.copy(arrow.quaternion); pair.position.copy(arrow.position); pair.position.y += 0.035 },
    drop() { body.hands.grip(side, null); g.removeFromParent(); extra.removeFromParent() } }
}
