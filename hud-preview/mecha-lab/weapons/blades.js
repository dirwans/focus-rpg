/* Pedhang lan kapak 3D saka mesh gaweyane make-blade-mesh.py + gambar lurus. Satuan meter: y+ = pucuk, x+ = landhepe, 0 = tengah gegeman (padha karo sword42). */
import * as THREE from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { ART } from '../art.js'
import { optUrl } from '../opt-assets.js'
import { ink } from '../gear3d.js'
import { folder } from './library.js'
import { skin } from './guns.js'

const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)))
const green = (r, g, b, m, s) => g > r * 1.3 && g > b * 1.15 ? ramp(s, 0.3, 0.7) * ramp(m, 80, 190) : 0
const blue = (r, g, b, m, s) => b > r * 1.35 ? ramp(s, 0.3, 0.7) * ramp(m, 90, 190) : 0
const fire = (r, g, b, m, s) => r > b * 2.2 && r > g * 1.18 ? ramp(s, 0.55, 0.85) * ramp(m, 175, 235) : 0
const GLOW = { sword1a: green, axe32: green, axe55: fire }, POWER = { sword1d: 0.6, axe55: 1.9 }
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer

export async function makeBlade(id) {
  const [D, { W, H, mat }] = await Promise.all([fetch(optUrl(`${ART}mecha/weapons/${folder(id)}/${id}.json`)).then((r) => { if (!r.ok) throw new Error('no blade mesh ' + id); return r.json() }), skin(id, false, GLOW[id] || blue)])
  mat.emissiveIntensity = POWER[id] || 1.15; mat.metalness = 0.35; mat.roughness = 0.36; if (/axe/.test(id)) mat.color.setScalar(1.75); mat.side = THREE.DoubleSide
  const v = new Int16Array(bytes(D.v)), idx = new Uint16Array(bytes(D.i)), wall = new Uint16Array(bytes(D.w)), [gx, gy] = D.grip, pos = [], uv = [], n = v.length / 3
  const put = (i, s) => { pos.push(v[i * 3] / 8 - gx, gy - v[i * 3 + 1] / 8, s * v[i * 3 + 2] / 8); uv.push(v[i * 3] / 8 / W, 1 - v[i * 3 + 1] / 8 / H) }
  for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]]; put(a, 1); put(c, 1); put(b, 1); put(a, -1); put(b, -1); put(c, -1) }
  for (let k = 0; k < wall.length; k += 2) { const [a, b] = [wall[k], wall[k + 1]]; if (v[a * 3 + 2] + v[b * 3 + 2] < 8) continue; put(a, 1); put(b, 1); put(b, -1); put(a, 1); put(b, -1); put(a, -1) }
  const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); flat.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  // gagang bunder; fat = bagean gegeman digawe luwih langsing tinimbang gambare
  const [f0, f1, fk] = D.fat || [0, 0, 1], slim = (x) => x > f0 && x < f1 ? fk : 1, ang = -Math.atan(D.tilt), pr = D.shaft.map(([x, r]) => new THREE.Vector2(r * slim(x), x - gx))
  let rod = new THREE.LatheGeometry(pr, 16).rotateZ(-Math.PI / 2).toNonIndexed(); { const P = rod.attributes.position, U = rod.attributes.uv, c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i) / slim(X + gx) * 0.96; U.setXY(i, (X * c - Y * s + gx) / W, 1 - (gy - X * s - Y * c) / H) } rod.rotateZ(ang) }
  const u = D.len / W, solid = mergeGeometries([flat, (rod.deleteAttribute('normal'), rod)]); solid.scale(u, u, u)
  const geo = toCreasedNormals(solid, 0.5), body = new THREE.Mesh(geo, mat); body.castShadow = true
  const o = solid.clone(); o.deleteAttribute('uv'); const w = mergeVertices(o, 1e-5); w.computeVertexNormals()
  const frame = new THREE.Group(); frame.add(body, new THREE.Mesh(w, ink)); frame.rotation.z = -ang
  // gambar nengen dadi ngadeg: x gambar -> pucuk (y+), landhepe -> x+
  const up = new THREE.Group(); up.matrixAutoUpdate = false; const e = D.edge; up.matrix.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-e, 0, 0), new THREE.Vector3(0, 0, e)); up.add(frame)
  const out = new THREE.Group(); out.add(up); out.gun = { id, melee: true, frame, tris: geo.attributes.position.count / 3 }; return out
}
