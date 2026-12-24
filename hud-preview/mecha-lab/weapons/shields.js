/* Tameng 3D saka make-shield-mesh.py. Dicekel tangan kiwa: gagang tetep ing gegeman, plate muter ngubengi gegeman ben pucuke tansah ngisor. */
import * as THREE from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { ART } from '../art.js'
import { ink } from '../gear3d.js'
import { HOLD } from '../hand3d.js'
import { folder } from './library.js'
import { skin } from './guns.js'

const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))), bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer
const glow = (r, g, b, m, s) => ramp(s, 0.5, 0.8) * ramp(m, 110, 210)
const back = new THREE.MeshStandardMaterial({ color: 0x24262f, metalness: 0.55, roughness: 0.45 }), GAP = 0.125 // adohe plat saka tengah gegeman
export async function makeShield(id) {
  const url = `${ART}mecha/weapons/${folder(id)}/${id}.json`, [D, { W, H, mat }] = await Promise.all([fetch(url).then((r) => { if (!r.ok) throw new Error('no shield mesh ' + id); return r.json() }), skin(id, false, glow)])
  Object.assign(mat, { emissiveIntensity: 1.1, metalness: 0.1, roughness: 0.42 }); mat.color.setScalar(id === 'shield1' ? 1.6 : 1.15)
  const v = new Int16Array(bytes(D.v)), idx = new Uint16Array(bytes(D.i)), wall = new Uint16Array(bytes(D.w)), [ax, ay] = D.at, F = { p: [], t: [] }, K = { p: [], t: [] }
  const at = (o, i, z) => { o.p.push((v[i * 4] / 8 - ax) * D.u, (ay - v[i * 4 + 1] / 8) * D.u, v[i * 4 + z] / 8 * D.u); o.t.push(v[i * 4] / 8 / W, 1 - v[i * 4 + 1] / 8 / H) }
  for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]]; for (const i of [a, c, b]) at(F, i, 2); for (const i of [a, b, c]) at(K, i, 3) }
  for (let k = 0; k < wall.length; k += 2) { const [a, b] = [wall[k], wall[k + 1]]; for (const [i, z] of [[a, 2], [b, 2], [b, 3], [a, 2], [b, 3], [a, 3]]) at(F, i, z) }
  const geo = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.t, 2)); return g }, front = geo(F), rear = geo(K)
  mat.side = back.side = THREE.DoubleSide; const plate = new THREE.Group(), add = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = true; to.add(o); return o }
  add(toCreasedNormals(front, 0.45), mat, plate); const inner = new THREE.MeshStandardMaterial({ map: mat.map, bumpMap: mat.map, bumpScale: 1, color: 0x55586a, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide }); add(toCreasedNormals(rear, 0.6), inner, plate) // mburi: tilas gambar ngarep, peteng
  const o = front.clone(); o.deleteAttribute('uv'); const w = mergeVertices(mergeGeometries([o, (() => { const r = rear.clone(); r.deleteAttribute('uv'); return r })()]), 1e-5); w.computeVertexNormals(); add(w, ink, plate).castShadow = false
  // gagang: malang ing gegeman (sumbu x), loro sikil tekan plat, plus bantalan
  const grip = new THREE.Group(), rod = new THREE.CylinderGeometry(HOLD.r * 0.9, HOLD.r * 0.9, 0.17, 10).rotateZ(Math.PI / 2), legs = [-1, 1].map((s) => new THREE.BoxGeometry(0.022, 0.036, GAP).translate(s * 0.082, 0, GAP / 2 - 0.004)), pad = new THREE.CylinderGeometry(0.115, 0.13, 0.02, 12).rotateX(Math.PI / 2).translate(0, 0, GAP - 0.012)
  add(mergeGeometries([rod, ...legs, pad].map((g) => g.toNonIndexed())), back, grip)
  // ing tangan: z+ tangan = telapak, dadi tameng madhep z-
  plate.position.z = GAP; const out = new THREE.Group(); out.add(plate, grip); out.position.set(0, HOLD.y, HOLD.z); out.rotation.y = Math.PI
  const N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4()
  /** Plat sejajar lengen ngisor (dadi ora ngethok lengen pas bugel nekuk). Pucuk tameng ngisor: ndhuwure donya diproyeksi ing plat, dicampur arah jempol ben ora mencolot pas platé meh turu. */
  out.gun = { id, shield: true, plate, frame: plate, tris: (F.p.length + K.p.length) / 9, shift: 0.16, aim(hand, elbow) { out.parent.updateWorldMatrix(true, false); out.parent.worldToLocal(hand.getWorldPosition(A)).sub(out.parent.worldToLocal(elbow.getWorldPosition(B))).normalize(); N.set(0, 0, -1).addScaledVector(A, A.z).normalize(); X.set(-1, 0, 0).addScaledVector(N, N.x).normalize(); out.quaternion.setFromRotationMatrix(M.makeBasis(X, Y.crossVectors(N, X), N)); B.copy(A).addScaledVector(N, -A.dot(N)).applyQuaternion(q.copy(out.quaternion).invert()).normalize(); plate.position.set(-B.x * this.shift, -B.y * this.shift, GAP); out.updateWorldMatrix(false, false); out.getWorldQuaternion(q).invert(); N.set(0, 1, 0).applyQuaternion(q); X.set(0.85, 0, 0); Y.set(N.x + X.x, N.y, 0); plate.rotation.z = Math.atan2(-Y.x, Y.y) } }; return out
}
