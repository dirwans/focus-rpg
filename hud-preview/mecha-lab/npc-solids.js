/* Wujud NPC sing ora bisa digawe saka siluet gambar: kaca, banyu, lempeng pundhak tekuk, tameng mlengkung, pigura bak, watu.
 * Kabeh angka = piksel gambar; x, y = titik gambar ngarep, z saka sumbu awak (+ = ngarep). Dipasang dening finish() ing npcs.js lewat `solids`. */
import * as THREE from 'three'
const V = (...a) => new THREE.Vector3(...a), lerp = THREE.MathUtils.lerp
/** Segi loro sisih saka papat titik. */
const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d)
const geo = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g }
/** Balok saka wolung titik: a[0..3] mubeng, b[0..3] mubeng ing sisih liyane. */
const box8 = (out, a, b) => { quad(out, a[0], a[1], a[2], a[3]); quad(out, b[3], b[2], b[1], b[0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(out, a[j], a[i], b[i], b[j]) } }
export const SHAPES = {
  /** Barang bubut: p = [[y gambar, jari-jari]...] saka ndhuwur; axis 'x' = [x, r], 'z' = [z, r]. */
  lathe({ p, c = [540, 0], axis = 'y', n = 40, sq = 1 }) { const pts = p.map(([y, r]) => new THREE.Vector2(Math.max(r, 0.01), axis === 'y' ? -y : y)); if (pts[0].y > pts[pts.length - 1].y) pts.reverse(); const g = new THREE.LatheGeometry(pts, n); if (axis === 'y') return g.scale(1, 1, sq).translate(c[0], 0, c[1]); if (axis === 'x') return g.rotateZ(-Math.PI / 2).translate(0, -c[0], c[1]); return g.rotateX(Math.PI / 2).translate(c[0], -c[1], 0) },
  /** Rusuk wesi gepeng nututi awak bubut. az = derajat saka ngarep menyang njaba. */
  rib({ p, c, az, w = 13, t = 12 }) { const a = az * Math.PI / 180, o = V(-Math.sin(a), 0, Math.cos(a)), s = V(Math.cos(a), 0, Math.sin(a)), out = [], ring = p.map(([y, r]) => [[r, -w], [r + t, -w * 0.8], [r + t, w * 0.8], [r, w]].map(([q, k]) => [c[0] + o.x * q + s.x * k, -y, c[1] + o.z * q + s.z * k]))
    for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; quad(out, ring[i][k], ring[i + 1][k], ring[i + 1][j], ring[i][j]) } return geo(out) },
  /** Lempeng pundhak tekuk kaya payon: ti/to = pucuk jero/njaba, li/lo = pinggir ngisor jero/njaba, ridge = setengah payon, flap = z pinggir ngisor. */
  roof({ ti, to, li, lo, ridge, flap, t = 16, z = 0 }) { const S = [[-flap, 1], [-ridge, 0], [ridge, 0], [flap, 1]], out = [], N = Math.hypot(ti[0] - to[0], ti[1] - to[1]), nx = (ti[1] - to[1]) / N, ny = (to[0] - ti[0]) / N * -1
    const at = (u, [q, s], k) => { const A = u ? to : ti, B = u ? lo : li, e = Math.abs(s) > 0.2 ? 1 : 0.0; return [lerp(A[0], B[0], s) + nx * -k * t * (1 - e * 0.6), -(lerp(A[1], B[1], s) + ny * k * t * (1 - e * 0.6)), z + q - Math.sign(q) * k * t * (e ? 0.9 : 0.35)] }
    for (let i = 0; i < S.length - 1; i++) { const c = (k) => [at(0, S[i], k), at(0, S[i + 1], k), at(1, S[i + 1], k), at(1, S[i], k)], up = c(0), dn = c(1); box8(out, [up[1], up[0], up[3], up[2]].reverse(), [dn[1], dn[0], dn[3], dn[2]].reverse()) } return geo(out) },
  /** Tameng geger: bunder lonjong mlengkung, ngadhep mburi. */
  dome({ c, r: [rx, ry], e = 2.5, z, bow, t = 16 }) { const out = [], R = 9, N = 44, at = (k, i, d) => { const a = i / N * Math.PI * 2, S = (s) => Math.sign(s) * Math.abs(s) ** (2 / e), x = S(Math.sin(a)) * k, y = S(Math.cos(a)) * k; return [c[0] + x * rx * (d ? 0.96 : 1), -(c[1] + y * ry * (d ? 0.97 : 1)), z + bow * k ** 2.2 + d * t] }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j / R, b = (j + 1) / R; quad(out, at(a, i, 0), at(b, i, 0), at(b, i + 1, 0), at(a, i + 1, 0)); quad(out, at(a, i + 1, 1), at(b, i + 1, 1), at(b, i, 1), at(a, i, 1)) } for (let i = 0; i < N; i++) quad(out, at(1, i, 0), at(1, i, 1), at(1, i + 1, 1), at(1, i + 1, 0)); return geo(out) },
  /** Pigura kothak: x/z = setengah ukuran njaba, w = kandele. */
  frame({ c = [540, 0], x, z, w, y: [y0, y1] }) { const s = new THREE.Shape([[-x, -z], [x, -z], [x, z], [-x, z]].map((p) => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[-x + w, -z + w], [-x + w, z - w], [x - w, z - w], [x - w, -z + w]].map((p) => new THREE.Vector2(...p)))); return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(c[0], -y0, c[1]) },
  box({ c: [x, y, z], s }) { return new THREE.BoxGeometry(...s).translate(x, -y, z) },
  /** Tumpukan watu landhep: list = [[x, y, z, r]...]. */
  rocks({ list }) { const out = []; list.forEach(([x, y, z, r], n) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, h = (a, b, c) => { const q = Math.sin(a * 91.7 + b * 47.3 + c * 133.1 + n * 17.9) * 43758.5; return q - Math.floor(q) }; for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i), k = r * (0.72 + 0.45 * h(...v.toArray().map((q) => Math.round(q * 50)))); out.push(x + v.x * k * 1.15, -y + v.y * k * 0.85, z + v.z * k) } }); return geo(out) },
  balls({ list }) { const out = []; for (const [x, y, z, r] of list) { const g = new THREE.IcosahedronGeometry(r, 2).translate(x, -y, z); out.push(...g.attributes.position.array) } return geo(out) },
}
const M = {
  glass: () => new THREE.MeshPhysicalMaterial({ color: 0xbfe0d6, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0, clearcoat: 1, depthWrite: false }),
  lip: () => new THREE.MeshPhysicalMaterial({ color: 0xb4cfc8, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0, clearcoat: 1 }),
  liquid: () => new THREE.MeshStandardMaterial({ color: 0x1f7a30, emissive: 0x2fb83a, emissiveIntensity: 0.38, roughness: 0.25 }),
  surface: () => new THREE.MeshStandardMaterial({ color: 0x4fa83e, emissive: 0x7be04f, emissiveIntensity: 0.38, roughness: 0.6 }),
  lamp: () => new THREE.MeshStandardMaterial({ color: 0xf2c886, emissive: 0xffb050, emissiveIntensity: 0.55, roughness: 0.3 }),
  rock: () => new THREE.MeshStandardMaterial({ color: 0x34343a, roughness: 0.85, metalness: 0.1, flatShading: true }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.85 }),
}
/** Lumah madhep njaba kabeh: yen isine (volume) negatif, segi telune diwalik. */
export function outward(g) { g = g.index ? g.toNonIndexed() : g; const A = g.attributes.position.array, m = [0, 0, 0]; for (let i = 0; i < A.length; i++) m[i % 3] += A[i] * 3 / A.length; let v = 0; for (let i = 0; i < A.length; i += 9) { const [a, b, c, d, e, f, x, y, z] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => A[i + k] - m[k % 3]); v += a * (e * z - f * y) - b * (d * z - f * x) + c * (d * y - e * x) }
  if (v < 0) for (let i = 0; i < A.length; i += 9) for (let k = 0; k < 3; k++) { const t = A[i + 3 + k]; A[i + 3 + k] = A[i + 6 + k]; A[i + 6 + k] = t } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(A, 3)); return o }
const made = {}
export const solidMaterial = (n) => made[n] ||= M[n]?.()
/** shift = geseran gambar ngarep/mburi (dienggo lempeng sing nyilih cete lempeng liya). */
/** Tempel gambar miturut arah lumahe: ngarep/mburi = gambar ngarep/mburi, nyamping = gambar samping (ax = x sumbu z 0), ndhuwur/ngisor = cuwilan cet `patch`. g isih ing piksel gambar. */
export function project(g, { W = 1500, ax, patch, shift: [sx, sy] = [0, 0] }) {
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, uv = new Float32Array(P.count * 2), F = [[], [], []], a = V(), b = V(), c = V(); g.computeBoundingBox(); const mid = g.boundingBox.getCenter(V())
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], k = y > 0.8 || y > z * 2.2 && y > x ? 3 : z >= x * 0.8 || !ax ? (n.z > 0 ? 0 : 1) : 2
    F[k % 3].push(i, i + 1, i + 2); [a, b, c].forEach((v, j) => { const q = k === 3 ? [patch[0] + (v.x - mid.x) * 0.3, patch[1] + (v.z - mid.z) * 0.3] : k === 2 ? [ax + v.z * 0.94, -v.y] : [v.x + sx, -v.y + sy]; uv[(i + j) * 2] = q[0] / W; uv[(i + j) * 2 + 1] = q[1] / 1404 }) }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(F.flat()); g.clearGroups(); let s = 0; F.forEach((f, i) => { if (f.length) g.addGroup(s, f.length, i); s += f.length }); return g.toNonIndexed() // tanpa indeks: flip() ing npcs.js mbuwang indeks, urutane kudu wis pas karo grup
}
