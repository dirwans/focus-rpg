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
const back = new THREE.MeshStandardMaterial({ color: 0x24262f, metalness: 0.55, roughness: 0.45 }), GAP = 0.125, SINK = 0.06 // adohe plat saka tengah gegeman (bracer kandel nambahi, deleng ROOM_SHIELD ing mecha.js); jarak bantalan saka plat
const CELL = 0.02, WIDE = 100
/** Kandele plat ing saben kothak 2 cm: [ngarep, mburi] ing kerangka plat. */
function slab(geos) {
  const f = new Float32Array(WIDE * WIDE).fill(-9), b = new Float32Array(WIDE * WIDE).fill(9)
  for (const g of geos) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) { const n = Math.max(1, Math.ceil(Math.max(Math.hypot(P[i] - P[i + 3], P[i + 1] - P[i + 4]), Math.hypot(P[i] - P[i + 6], P[i + 1] - P[i + 7]), Math.hypot(P[i + 3] - P[i + 6], P[i + 4] - P[i + 7])) / CELL * 1.5)); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, r = 1 - s - t, k = Math.round((P[i] * r + P[i + 3] * s + P[i + 6] * t) / CELL + WIDE / 2) + WIDE * Math.round((P[i + 1] * r + P[i + 4] * s + P[i + 7] * t) / CELL + WIDE / 2), z = P[i + 2] * r + P[i + 5] * s + P[i + 8] * t; if (z > f[k]) f[k] = z; if (z < b[k]) b[k] = z } } }
  return [f, b]
}
/** Titik-titik ing lumahing barang, saben kira-kira 2 cm, ing kerangka mesh. */
export function dust(mesh, step = 0.022) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, at = (i) => new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(i) : i), k = mesh.getWorldScale(new THREE.Vector3()).x, out = [], had = new Set(), put = (x, y, z) => { const w = Math.round(x * k / step) + ',' + Math.round(y * k / step) + ',' + Math.round(z * k / step); if (!had.has(w)) { had.add(w); out.push(x, y, z) } } // siji titik saben kothak
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], m = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) * k / step)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) put(a.x + (b.x - a.x) * u / m + (c.x - a.x) * v / m, a.y + (b.y - a.y) * u / m + (c.y - a.y) * v / m, a.z + (b.z - a.z) * u / m + (c.z - a.z) * v / m) }
  return new Float32Array(out)
}
// geseran sing dicoba nalika pundhak nyenggol: [menyang gegeman, metu saka lengen], sing paling cilik dhisik
const TRY = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32].flatMap((s) => [0, 0.05, 0.1, 0.15].map((o) => [s, o])).sort((a, b) => a[0] + a[1] * 1.6 - b[0] - b[1] * 1.6)
/** Old plate: drawn picture with thickness. */
async function drawn(id, plate) {
  const url = `${ART}mecha/weapons/${folder(id)}/${id}.json`, [D, { W, H, mat }] = await Promise.all([fetch(url).then((r) => { if (!r.ok) throw new Error('no shield mesh ' + id); return r.json() }), skin(id, false, glow)])
  Object.assign(mat, { emissiveIntensity: 1.1, metalness: 0.1, roughness: 0.42 }); mat.color.setScalar(id === 'shield1' ? 1.6 : 1.15)
  const v = new Int16Array(bytes(D.v)), idx = new Uint16Array(bytes(D.i)), wall = new Uint16Array(bytes(D.w)), [ax, ay] = D.at, F = { p: [], t: [] }, K = { p: [], t: [] }
  const at = (o, i, z) => { o.p.push((v[i * 4] / 8 - ax) * D.u, (ay - v[i * 4 + 1] / 8) * D.u, v[i * 4 + z] / 8 * D.u); o.t.push(v[i * 4] / 8 / W, 1 - v[i * 4 + 1] / 8 / H) }
  for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]]; for (const i of [a, c, b]) at(F, i, 2); for (const i of [a, b, c]) at(K, i, 3) }
  for (let k = 0; k < wall.length; k += 2) { const [a, b] = [wall[k], wall[k + 1]]; for (const [i, z] of [[a, 2], [b, 2], [b, 3], [a, 2], [b, 3], [a, 3]]) at(F, i, z) }
  const geo = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.t, 2)); return g }, front = geo(F), rear = geo(K)
  mat.side = back.side = THREE.DoubleSide; const add = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = true; to.add(o); return o }
  add(toCreasedNormals(front, 0.45), mat, plate); const inner = new THREE.MeshStandardMaterial({ map: mat.map, bumpMap: mat.map, bumpScale: 1, color: 0x55586a, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide }); add(toCreasedNormals(rear, 0.6), inner, plate) // mburi: tilas gambar ngarep, peteng
  const o = front.clone(); o.deleteAttribute('uv'); const w = mergeVertices(mergeGeometries([o, (() => { const r = rear.clone(); r.deleteAttribute('uv'); return r })()]), 1e-5); w.computeVertexNormals(); add(w, ink, plate).castShadow = false
  return [front, rear]
}
/** Sculpted plate (sculpted.js); its back is put where the back of the old plates is, so that the handle and the arm still fit. */
async function sculptedPlate(id, plate) {
  const m = await (await import('./sculpted.js')).sculpt(id), P = m.geometry.attributes.position; let back = 1; for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i), P.getY(i)) < 0.12) back = Math.min(back, P.getZ(i))
  m.geometry.scale(0.9, 0.9, 0.9).translate(0, 0, -0.055 - back * 0.9); plate.add(m); return [m.geometry.toNonIndexed()]
}
export async function makeShield(id, real) {
  const plate = new THREE.Group(), faces = await (real ? sculptedPlate : drawn)(id, plate), add = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = true; to.add(o); return o }
  // gagang: malang ing gegeman (sumbu x), loro sikil lan bantalan sing mandheg sadurunge plat (SINK) ben ora nembus ngarep; dawane melu adohe plat
  const grip = new THREE.Group(), rod = new THREE.CylinderGeometry(HOLD.r * 0.9, HOLD.r * 0.9, 0.17, 10).rotateZ(Math.PI / 2), legs = [-1, 1].map((s) => new THREE.BoxGeometry(0.022, 0.036, 1).translate(s * 0.082, 0, 0.5)), pad = new THREE.CylinderGeometry(0.115, 0.13, 0.02, 12).rotateX(Math.PI / 2).translate(0, 0, -0.01)
  add(rod, back, grip); const arms = add(mergeGeometries(legs), back, grip), rest = add(pad, back, grip); if (real) rest.scale.set(0.45, 0.45, 1) // narrow plates: the pad must not look out behind them
  // ing tangan: z+ tangan = telapak, dadi tameng madhep z-
  plate.position.z = GAP; const out = new THREE.Group(); out.add(plate, grip); out.position.set(0, HOLD.y, HOLD.z); out.rotation.y = Math.PI
  const N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4()
  /** Plat sejajar lengen ngisor (dadi ora ngethok lengen pas bugel nekuk). Pucuk tameng ngisor: ndhuwure donya diproyeksi ing plat, dicampur arah jempol ben ora mencolot pas platé meh turu. */
  out.gun = { id, shield: true, plate, frame: plate, tris: faces.reduce((n, g) => n + g.attributes.position.count / 3, 0), shift: 0.16, gap: GAP, slide: 0, out: 0, aim(hand, elbow, slide = 0, more = 0) { arms.scale.z = rest.position.z = this.gap + more - SINK; out.parent.updateWorldMatrix(true, false); out.parent.worldToLocal(hand.getWorldPosition(A)).sub(out.parent.worldToLocal(elbow.getWorldPosition(B))).normalize(); N.set(0, 0, -1).addScaledVector(A, A.z).normalize(); X.set(-1, 0, 0).addScaledVector(N, N.x).normalize(); out.quaternion.setFromRotationMatrix(M.makeBasis(X, Y.crossVectors(N, X), N)); B.copy(A).addScaledVector(N, -A.dot(N)).applyQuaternion(q.copy(out.quaternion).invert()).normalize(); plate.position.set(-B.x * (this.shift - slide), -B.y * (this.shift - slide), this.gap + more); out.updateWorldMatrix(false, false); out.getWorldQuaternion(q).invert(); N.set(0, 1, 0).applyQuaternion(q); X.set(0.85, 0, 0); Y.set(N.x + X.x, N.y, 0); plate.rotation.z = Math.atan2(-Y.x, Y.y) },
    /** Pira titik (kerangka donya) sing ana ing njero plat. */
    inside(pts) { solid ||= slab(faces); plate.updateWorldMatrix(true, false); const e = M.copy(plate.matrixWorld).invert().elements, [f, b] = solid; let n = 0; for (let i = 0; i < pts.length; i += 3) { const x = pts[i], y = pts[i + 1], z = pts[i + 2], X = Math.round((e[0] * x + e[4] * y + e[8] * z + e[12]) / CELL + WIDE / 2), Y = Math.round((e[1] * x + e[5] * y + e[9] * z + e[13]) / CELL + WIDE / 2); if (X < 0 || Y < 0 || X >= WIDE || Y >= WIDE) continue; const k = X + Y * WIDE, Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if (Z < f[k] + 0.004 && Z > b[k] - 0.004) n++ } return n },
    /** Kaya aim, nanging tameng minggir saka pundhak lan bracer. now = langsung pas (gambar mandheg); yen mlaku, papane ditahan nganti 90 frame resik ben ora kedher. */
    dodge(hand, elbow, pts, now) {
      const hits = (t) => { this.aim(hand, elbow, ...t); return this.inside(pts) }, pick = (near) => { let best = goal, least = 1e9; for (const t of near ? [...TRY].sort((a, b) => Math.hypot(a[0] - near[0], a[1] - near[1]) - Math.hypot(b[0] - near[0], b[1] - near[1])) : TRY) { const n = hits(t); if (n < least) { least = n; best = t } if (!n) break } return best }
      if (now) goal = pick(); else { calm = hits(TRY[0]) ? 0 : calm + 1; if (calm > 90) goal = TRY[0]; else if (hits(goal) > 2) goal = pick(goal) }
      const k = now ? 1 : 0.12; this.slide += (goal[0] - this.slide) * k; this.out += (goal[1] - this.out) * k; this.aim(hand, elbow, this.slide, this.out)
    } }; let solid, goal = TRY[0], calm = 0; return out
}
