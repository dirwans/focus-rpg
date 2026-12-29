/* Gear 3D kanggo mecha Arctron. Saben wesi = barang kaku sing dicanthelake ing SIJI balung, dadi ora ana weight painting.
 * Gambare saka facing/<set>_front|back.webp: sisih ngarep lan mburi dililitake ing wujud 3D (loft) utawa dadi lempengan kandel (plate).
 * Titik poligon = piksel gambar ngarep, SISIH KIWA wae (tangan tengen karakter); sisih liyane dicerminake. */
import { ART } from './art.js'
import { optUrl } from './opt-assets.js'
import * as THREE from 'three'
import { eyeMesh } from './eyes.js'
import { again, seat, solid, wanted } from './solid.js'
import { mergeVertices, mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp
/** Tabel [t, nilai] -> nilai alus. */
const curve = (T) => (t) => { if (typeof T === 'number') return T; let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], k * k * (3 - 2 * k)) }

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Image not found: ' + src)); i.src = optUrl(src) })
const texture = (canvas, srgb = true) => { const t = new THREE.CanvasTexture(canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t }

/** Kutha nyicil gaweyan abot: rest() mbalekake janji yen jatah pigura iki wis entek. Kosong (bengkel, tarung) = digawe langsung kaya biyasane. */
export const pace = { rest: null }
/** Gambar -> { alpha, bahan }. Lampu ungu/oranye/biru sing padhang dadi murub dhewe. */
/** tone = werna dipetengake/diganti nalika dimuat; gambar asline ora diowahi. */
async function sheet(src, glow, tone) {
  let im = await image(src); const W = im.width, H = im.height, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
  const c = mk(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const a = new Uint8Array(W * H), e = mk(), y = e.getContext('2d'), rows = pace.rest ? 160 : H
  for (let top = 0; top < H; top += rows) { const h = Math.min(rows, H - top), d = x.getImageData(0, top, W, h), p = d.data, g = y.createImageData(W, h), q = g.data, o = top * W
  for (let i = 0; i < W * h; i++) { const k = i * 4; a[o + i] = p[k + 3]; const hot = glow(p[k], p[k + 1], p[k + 2]); if (tone && p[k + 3]) { const n = tone(p[k], p[k + 1], p[k + 2], hot); p[k] = n[0]; p[k + 1] = n[1]; p[k + 2] = n[2] } q[k] = p[k] * hot; q[k + 1] = p[k + 1] * hot; q[k + 2] = p[k + 2] * hot; q[k + 3] = 255 }
  y.putImageData(g, 0, top); if (tone) x.putImageData(d, 0, top); const w = pace.rest?.(); if (w) await w }
  if (tone) im = c
  // piksel kosong diisi werna tanggane, ben pinggir wesi ora metu garis putih/ireng
  const s = mk(), z = s.getContext('2d'); for (const r of [12, 6, 3]) for (let i = 0; i < 8; i++) z.drawImage(im, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); z.drawImage(im, 0, 0)
  const map = texture(s), mat = new THREE[tone ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ map, bumpMap: map, bumpScale: 1.1, metalness: 0.3, roughness: 0.52, emissive: 0xffffff, emissiveMap: texture(e), emissiveIntensity: 1.5 })
  return { W, H, a, mat }
}

const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r } return r }

/** Wujud mubeng: saben irisan jembare diwaca saka garis pinggir gambar, kandele saka `deep`.
 *  A->B = sumbu balung ing gambar. Asile ing ruang lokal: x nyamping, y munggah, z ngarep (piksel gambar). */
function loft(sh, { A, B, poly, from, to, deep = 0.8, mid = 0, e = 2.5, step = 7, grow = 1, front, rear, sharp = e, wrap = 0.45, side, n: N = 36, slab, sd, half }) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], v = [u[1], -u[0]], pos = [], uv = [], F = [], K = [], rows = []
  const art = (t, w) => [A[0] + u[0] * t + v[0] * w, A[1] + u[1] * t + v[1] * w], D = curve(deep), M = curve(mid), G = curve(grow), Z1 = front && curve(front), Z0 = rear && curve(rear)
  for (let t = from; t <= to + 0.01; t += (to - from) / Math.max(2, Math.round((to - from) / step))) {
    let lo = 1e9, hi = -1e9; for (let w = -260; w <= 260; w += 1) { const [x, y] = art(t, w), X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= sh.W || Y >= sh.H || sh.a[Y * sh.W + X] < 150 || !inside(poly, x, y)) continue; lo = Math.min(lo, w); hi = Math.max(hi, w) }
    if (hi - lo > 6) rows.push([t, lo + 1, hi - 1])
  }
  for (let k = 0; k < 2; k++) for (let i = 1; i < rows.length - 1; i++) for (const c of [1, 2]) rows[i][c] = (rows[i - 1][c] + 2 * rows[i][c] + rows[i + 1][c]) / 4 // garis pinggir dialusi
  // sd = gambar samping: ax = x sumbu ing A lan B, z = kandele diwaca saka garis pinggir samping, clip = wates z, tex = sisih samping nganggo gambar samping
  if (half) { const H = curve(half); for (const q of rows) { q[1] = -H(q[0]); q[2] = H(q[0]) } }
  const sax = sd && ((t) => 200 + lerp(sd.ax[0], sd.ax[1], t / L)), sil = {}
  if (sd?.z) { for (const [t] of rows) { const Y = Math.round(art(t, 0)[1]); let a = 1e9, b = -1e9; for (let x = 200; x < 520; x++) if (sh.side.a[Y * sh.W + x] > 150) { a = Math.min(a, x); b = Math.max(b, x) } sil[t] = b > a ? [Math.max(a - sax(t), sd.clip[0]), Math.min(b - sax(t), sd.clip[1])] : [-20, 20] }
    for (let k = 0; k < 2; k++) for (let i = 1; i < rows.length - 1; i++) for (const c of [0, 1]) sil[rows[i][0]][c] = (sil[rows[i - 1][0]][c] + 2 * sil[rows[i][0]][c] + sil[rows[i + 1][0]][c]) / 4 }
  const S = (s, p) => Math.sign(s) * Math.abs(s) ** p
  for (const [t, lo, hi] of rows) { const c = (lo + hi) / 2, h = (hi - lo) / 2, z1 = sil[t] ? sil[t][1] : Z1 ? Z1(t) : M(t) + h * D(t), z0 = sil[t] ? sil[t][0] : Z0 ? -Z0(t) : M(t) - h * D(t), zc = (z0 + z1) / 2, zh = (z1 - z0) / 2
    for (let i = 0; i <= N; i++) { const q = -Math.PI / 2 + i / N * Math.PI * 2, s = Math.sin(q), k = Math.cos(q), f = i / N * 2, w = c + h * 0.97 * (f <= 1 ? lerp(S(s, 2 / e), f * 2 - 1, wrap) : lerp(S(s, 2 / e), 3 - f * 2, wrap)), [ax, ay] = art(t, w)
      pos.push(c + h * G(t) * S(s, 2 / e), -t, zc + zh * G(t) * S(k, 2 / (k > 0 ? sharp : e))); uv.push(ax / sh.W, ay / sh.H) } }
  const R = N + 1; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * R + i, b = a + 1, c = a + R, d = c + 1; (i < N / 2 ? F : K).push(a, c, b, b, c, d) }
  // pipi: sisih samping njupuk gambar helm sing dideleng saka samping. side = { box: [ngarep, mburi, ndhuwur, ngisor], slant, cut }
  const Q = []
  if (side) { let z0 = 1e9, z1 = -1e9; for (let i = 2; i < pos.length; i += 3) { z0 = Math.min(z0, pos[i]); z1 = Math.max(z1, pos[i]) } const n0 = pos.length / 3, [xf, xb, yt, yb] = side.box
    for (let i = 0; i < n0; i++) { const k = (z1 - pos[i * 3 + 2]) / (z1 - z0), v = (-pos[i * 3 + 1] - from) / (to - from); pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); uv.push(lerp(xf, xb, k), lerp(yt, yb, v) - side.slant * (k - 0.5)) }
    const pick = (A) => { const keep = []; for (let i = 0; i < A.length; i += 6) { const c = A[i] % R + 0.5, s = Math.abs(Math.sin(-Math.PI / 2 + c / N * Math.PI * 2)); s > side.cut ? Q.push(...A.slice(i, i + 6).map((v) => v + n0)) : keep.push(...A.slice(i, i + 6)) } A.length = 0; A.push(...keep) }; pick(F); pick(K) }
  for (const [j, up] of [[0, true], [rows.length - 1, false]]) { const [t, lo, hi] = rows[j], n = pos.length / 3; let z = 0; for (let i = 0; i < N; i++) z += pos[(j * R + i) * 3 + 2] / N; pos.push((lo + hi) / 2, -t, z); const [ax, ay] = art(t, (lo + hi) / 2); uv.push(ax / sh.W, ay / sh.H); for (let i = 0; i < N; i++) { const a = j * R + i; (i < N / 2 ? F : K).push(...(up ? [n, a, a + 1] : [n, a + 1, a])) } }
  if (slab) { // sisih samping njupuk gambar miturut jerone (kaya hull), dadi ora mulur
    const P2 = [], U2 = [], F2 = [], K2 = [], Q2 = [], row = (y) => rows.reduce((m, q) => Math.abs(q[0] + y) < Math.abs(m[0] + y) ? q : m)
    for (const [src, T] of [[F, F2], [K, K2]]) for (let i = 0; i < src.length; i += 3) { const v = [0, 1, 2].map((k) => pos.slice(src[i + k] * 3, src[i + k] * 3 + 3)), a = [0, 1, 2].map((k) => v[1][k] - v[0][k]), b = [0, 1, 2].map((k) => v[2][k] - v[0][k]), nx = Math.abs(a[1] * b[2] - a[2] * b[1]), nz = Math.abs(a[0] * b[1] - a[1] * b[0]), lateral = nx > nz * (sd?.tex ? 0.9 : 1.35), pic = lateral && sd?.tex
      v.forEach((p, k) => { const o = P2.length / 3, [t, lo, hi] = row(p[1]), h = (hi - lo) / 2, q = pic ? [sax(-p[1]) + p[2] * 0.94, art(-p[1], 0)[1]] : lateral ? art(-p[1], (lo + hi) / 2 + clamp(p[2] * slab, -h * 0.8, h * 0.8)) : art(-p[1], clamp(p[0] / (typeof grow === 'number' ? grow : 1), lo + 2, hi - 2)); P2.push(...p); U2.push(q[0] / sh.W, q[1] / sh.H); (pic ? Q2 : T).push(o) }) }
    return build(P2, U2, F2, K2, sh, Q2) }
  return build(pos, uv, F, K, sh, Q)
}
const build = (pos, uv, F, K, sh, Q = []) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const U = [...uv]; g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex([...F, ...K, ...Q]); g.addGroup(0, F.length, 0); g.addGroup(F.length, K.length, 1); if (Q.length) g.addGroup(F.length + K.length, Q.length, 2); g.computeVertexNormals(); return g }

/** Lempengan kandel nganggo pinggir miring. O = titik engsel ing gambar. */
function plate(sh, { p, O, t = 14, bevel = 7, face = 0, hole, edge }) {
  const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x - O[0], O[1] - y))); if (hole) s.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x - O[0], O[1] - y)))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t * 0.45, bevelSize: 0.5, bevelOffset: -bevel, bevelSegments: 1, steps: 1, curveSegments: 1 })
  g.translate(0, 0, -t / 2); const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + O[0]) / sh.W, (O[1] - P.getY(i)) / sh.H)
  if (edge) { const N = g.attributes.normal; for (let i = 0; i < P.count; i++) if (Math.abs(N.getZ(i)) < 0.3) U.setXY(i, (edge[0] + P.getZ(i) * 0.3) / sh.W, (edge[1] + (P.getX(i) + P.getY(i)) * 0.05) / sh.H) } // sisih kandele: wesi wutuh, ora garis-garis
  const idx = [...Array(P.count).keys()]; g.setIndex(idx); g.clearGroups(); g.addGroup(0, idx.length, face); g.computeVertexNormals(); return g
}

/** Lampu: kristal timbul, saben facet beda padhange. p = garis pinggir, h = dhuwur, tint = [pinggir, tengah]. */
function gem({ p, O, h = 14, tint: [c0, c1] }) {
  const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), ring = (k, z) => p.map(([x, y]) => [m[0] + (x - m[0]) * k - O[0], O[1] - m[1] - (y - m[1]) * k, z]), R = [ring(1, -4), ring(0.94, h * 0.45), ring(0.5, h)], tip = [m[0] - O[0], O[1] - m[1], h * 1.15], pos = [], col = [], a = new THREE.Color(c0), b = new THREE.Color(c1), n = p.length, V = (q) => new THREE.Vector3(...q), light = new THREE.Vector3(-0.45, 0.7, 0.55).normalize()
  const flip = p.reduce((s, q, i) => { const r = p[(i + 1) % n]; return s + q[0] * r[1] - r[0] * q[1] }, 0) < 0, tri = (k, ...v) => { if (flip) v.reverse(); const f = V(v[1]).sub(V(v[0])).cross(V(v[2]).sub(V(v[0]))).normalize(), c = a.clone().lerp(b, clamp(k + f.dot(light) * 0.35, 0, 1)); for (const q of v) { pos.push(...q); col.push(c.r, c.g, c.b) } }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const [l, k] of [[0, 0], [1, 0.3]]) { tri(k, R[l][i], R[l + 1][i], R[l][j]); tri(k, R[l][j], R[l + 1][i], R[l + 1][j]) } tri(0.8, R[2][i], tip, R[2][j]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex([...Array(pos.length / 3).keys()]); g.computeVertexNormals(); return g
}
/** Pauldron: lempeng kandel mlengkung saka ndhuwur pundhak metu njaba (x-), pinggire bingkai timbul, pucuke lancip.
 *  r = [x, y] jari-jari, a = [sudut wiwit, pungkasan] saka ndhuwur, w = setengah amba ngarep-mburi, tip = dawa pucuk, flare = pucuk munggah, art = [x, y, amba, dhuwur] gambar lempeng, trim = titik werna bingkai. */
function guard(sh, { r: [rx, ry], a: [a0, a1], w, tip, flare = 0, droop = 26, t = 9, art: [ax, ay, aw, ah], trim }) {
  const U = [-1, -0.86, -0.45, 0, 0.45, 0.86, 1], S = [0, 0.3, 0.6, 0.85, 1], nu = U.length, pos = [], uv = [], F = [], rad = Math.PI / 180
  const at = (u, v, lift) => { const q = lerp(a0, a1, v) * rad, k = tip * (1 - Math.abs(u)) * v * v, ed = lift + (Math.abs(u) > 0.8 || v > 0.8 ? 4 : 0) * (lift > 0 ? 1 : 0), R = 1 + ed / rx; return [-(rx * R * Math.sin(q) + k), ry * R * Math.cos(q) + flare * v ** 3 * (1 - Math.abs(u) * 0.6) - droop * Math.abs(u) ** 1.7, u * w * (1 - 0.18 * v)] }
  const quad = (p, red, m) => { for (const i of [0, 1, 2, 2, 1, 3]) { F.push(pos.length / 3); pos.push(...p[i]); const [u, v] = m[i]; uv.push(...(red ? [(trim[0] + u * 14) / sh.W, (trim[1] + v * 18) / sh.H] : [(ax + (u + 1) / 2 * aw) / sh.W, (ay + v * ah) / sh.H])) } }
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const m = [[U[i], S[j]], [U[i], S[j + 1]], [U[i + 1], S[j]], [U[i + 1], S[j + 1]]], red = i === 0 || i === nu - 2 || j === S.length - 2; quad(m.map(([u, v]) => at(u, v, t)), red, m); const n = [m[0], m[2], m[1], m[3]]; quad(n.map(([u, v]) => at(u, v, 0)), red, n) }
  const wall = (m, n) => quad([at(...m, t), at(...m, 0), at(...n, t), at(...n, 0)], true, [m, m, n, n])
  for (let i = 0; i < nu - 1; i++) { wall([U[i], 1], [U[i + 1], 1]); wall([U[i + 1], 0], [U[i], 0]) } for (let j = 0; j < S.length - 1; j++) { wall([1, S[j + 1]], [1, S[j]]); wall([-1, S[j]], [-1, S[j + 1]]) }
  return build(pos, uv, F, [], sh)
}
/** Krah ngadeg, separo sisih (sisih liyane cermin), mbukak ing ngarep. tops = [[derajat saka ngarep, dhuwur]...]: pucuk lan lekukane. */
function gorget(sh, { r: [rx, zf, zb], low, flare, t = 11, tops, art: [ax, ay, aw, ah], trim }) {
  const V = [0, 0.4, 0.82, 1], pos = [], uv = [], F = [], n = tops.length
  const at = (i, v, out) => { const [d, h] = tops[i], q = d * Math.PI / 180, c = Math.cos(q), o = flare * v ** 1.6 + (out ? t * (v > 0.8 ? 1.35 : 1) : 0); return [-Math.sin(q) * (rx + o), lerp(low, h, v), c * ((c > 0 ? zf : zb) + o)] }
  const quad = (p, red, m) => { for (const i of [0, 1, 2, 2, 1, 3]) { F.push(pos.length / 3); pos.push(...p[i]); const [u, v] = m[i]; uv.push(...(red ? [(trim[0] + u * 14) / sh.W, (trim[1] + v * 18) / sh.H] : [(ax + u / (n - 1) * aw) / sh.W, (ay + (1 - v) * ah) / sh.H])) } }
  for (let i = 0; i < n - 1; i++) { for (let j = 0; j < V.length - 1; j++) { const m = [[i, V[j + 1]], [i + 1, V[j + 1]], [i, V[j]], [i + 1, V[j]]], red = j === V.length - 2 || i === 0; quad([m[0], m[1], m[2], m[3]].map(([a, v]) => at(a, v, true)), red, m); const k = [m[0], m[2], m[1], m[3]]; quad(k.map(([a, v]) => at(a, v, false)), red, k) }
    quad([at(i, 1, false), at(i + 1, 1, false), at(i, 1, true), at(i + 1, 1, true)], true, [[i, 1], [i + 1, 1], [i, 1], [i + 1, 1]]) }
  for (let j = 0; j < V.length - 1; j++) quad([at(0, V[j + 1], false), at(0, V[j + 1], true), at(0, V[j], false), at(0, V[j], true)], true, [[0, V[j + 1]], [0, V[j + 1]], [0, V[j]], [0, V[j]]])
  return build(pos, uv, F, [], sh)
}
const LIT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

/** Wesi lancip (sungu, eri, godhong): kandel ing tengah, lancip ing pinggir lan pucuk. A->B = saka bongkot menyang pucuk. */
function blade(sh, { p, O, A, B, deep = 0.42, e = 1.35, long = 1, curve: cv = 0, taper }) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], g = loft(sh, { A, B, poly: p, from: -40, to: L + 40, step: 5, e, deep }); if (cv || taper) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { if (taper) { const k = lerp(taper[0], taper[1], clamp(-P.getY(i) / L, 0, 1)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k) } P.setX(i, P.getX(i) + cv * Math.max(0, -P.getY(i) / L) ** 2) } g.computeVertexNormals() }
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(u[1], u[0], 0), new THREE.Vector3(-u[0] * long, u[1] * long, 0), new THREE.Vector3(0, 0, 1)).setPosition(A[0] - O[0], O[1] - A[1], 0))
}

/** Cangkang saka siluet apa wae (sungu, bolongan): kotak-kotak cilik, kandel ing tengah lan lancip ing pinggir. thick = setengah kandel. */
function shell(sh, { p, O, thick = 24, step = 5, rise = 0.9 }) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - x0) / step) + 1, ny = Math.ceil((Math.max(...ys) - y0) / step) + 1, id = (i, j) => j * nx + i, V = [], D = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, y = y0 + j * step; V.push([x, y]); D[id(i, j)] = inside(p, x + 0.01, y + 0.01) && sh.a[Math.round(y) * sh.W + Math.round(x)] > 150 ? 99 : 0 }
  for (let k = 0; k < 14; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = id(i, j); if (!D[n]) continue; for (const [a, b, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4], [-1, 1, 1.4], [1, -1, 1.4], [-1, -1, 1.4]]) { const I = i + a, J = j + b; D[n] = Math.min(D[n], (I < 0 || J < 0 || I >= nx || J >= ny ? 0 : D[id(I, J)]) + d) } }
  const cells = [], deg = {}; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]; if (q.every((n) => D[n])) { cells.push(q); q.forEach((n, k) => { const e = n + '_' + q[(k + 1) % 4], r = q[(k + 1) % 4] + '_' + n; deg[r] ? delete deg[r] : deg[e] = [n, q[(k + 1) % 4]] }) } }
  const edge = Object.values(deg), nb = {}; for (const [a, b] of edge) { (nb[a] ||= []).push(b); (nb[b] ||= []).push(a) }
  for (let k = 0; k < 3; k++) { const mv = Object.entries(nb).map(([n, m]) => [n, [0, 1].map((c) => V[n][c] * 0.5 + m.reduce((s, q) => s + V[q][c], 0) / m.length * 0.5)]); for (const [n, v] of mv) V[n] = v }
  const pos = [], uv = [], F = [], K = [], put = (n, s) => { const [x, y] = V[n], z = nb[n] ? 1.5 : Math.min(thick, 3 + thick * rise * Math.sqrt(Math.min(1, (D[n] - 1) * step / (thick * 1.6)))); pos.push(x - O[0], O[1] - y, z * s); uv.push(x / sh.W, y / sh.H); return pos.length / 3 - 1 }
  const f = {}, b = {}, A = (n) => f[n] ??= put(n, 1), B = (n) => b[n] ??= put(n, -1); for (const [p0, p1, p2, p3] of cells) { F.push(A(p0), A(p3), A(p1), A(p1), A(p3), A(p2)); K.push(B(p0), B(p1), B(p3), B(p1), B(p2), B(p3)) }
  for (const [m, n] of edge) K.push(A(m), A(n), B(m), A(n), B(n), B(m))
  return build(pos, uv, F, K, sh)
}

/** Collar melingkar: pager wesi kandel ngubengi gulu, endhek ing ngarep, dhuwur ing mburi. top = [ngarep, samping, mburi]. */
function ring(sh, { rx, zf, zb, top, low, flare = 10, t = 14, art, rim }) {
  const N = 56, pos = [], uv = [], K = [], [ax, half, y0, y1] = art, prof = (h) => [[0, low], [flare, h - 7], [flare - 4, h], [flare - t + 3, h], [flare - t, h - 6], [-t, low]]
  const at = (i, k) => { const q = i / N * Math.PI * 2, c = Math.cos(q), b = (1 - c) / 2, h = b < 0.5 ? lerp(top[0], top[1], b * 2) : lerp(top[1], top[2], b * 2 - 1), [o, y] = prof(h)[k]; return [Math.sin(q) * (rx + o), y, c * ((c > 0 ? zf : zb) + o)] }
  const v = [0.98, 0.16, 0.03, 0.03, 0.2, 0.9] // baris gambar: awak wesi, banjur pinggir padhang ing pucuk
  for (let k = 0; k < 5; k++) { const n = pos.length / 3; for (let i = 0; i <= N; i++) for (const d of [k, k + 1]) { pos.push(...at(i, d)); const f = Math.abs(((i / N * 4 + 0.5) % 1) * 2 - 1); uv.push((ax + (f * 2 - 1) * half) / sh.W, (k > 0 && k < 4 ? rim : lerp(y0, y1, v[d])) / sh.H) }
    for (let i = 0; i < N; i++) { const a = n + i * 2; K.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } }
  return build(pos, uv, [], K, sh)
}

/** Wesi atos: irisan segi akeh, sudute landhep (ora mlembung). rows = [y mudhun, setengah amba, ngarep, mburi, geser z]. Kabeh piksel.
 *  Gambar ditempel saka ngarep/mburi; sisih samping njupuk gambar sing padha miturut jerone, dadi ora ana tarikan. */
const SECT = {
  keel: [[0, 1], [0.5, 0.72], [0.94, 0.2], [1, -0.25], [0.7, -0.85], [0.28, -1]],
  plate: [[0, 1], [0.62, 0.7], [1, 0.1], [0.92, -0.6], [0.4, -1]],
  foot: [[0, 1], [0.42, 0.96], [0.86, 0.62], [1, 0.1], [0.92, -0.7], [0.5, -1]],
}
export function hull(sh, { rows, sect = 'keel', art }) {
  const half = SECT[sect], ring = [...half, ...half.slice().reverse().filter(([x]) => x > 0).map(([x, z]) => [-x, z])], n = ring.length, pos = [], uv = [], F = [], K = [], Y0 = rows[0][0], Y1 = rows[rows.length - 1][0], [ax, ay, by, kx = 1, kz = 0.8] = art
  // b < 0 = lempeng sing mung ana ing ngarep, f < 0 = mung ana ing mburi
  const P = rows.map(([y, w, f, b, dz = 0]) => b < 0 ? [y, w, f + b, 6, dz - b] : f < 0 ? [y, w, 6, b + f, dz + f] : [y, w, f, b, dz]).map(([y, w, f, b, dz]) => ring.map(([x, z]) => [x * w, -y, (z > 0 ? z * f : z * b) + dz]))
  const face = (v) => { const [a, b, c] = v, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], nx = Math.abs(uy * wz - uz * wy), nz = ux * wy - uy * wx, side = nx > Math.abs(nz) * 1.6, o = pos.length / 3
    for (const p of v) { pos.push(...p); uv.push((ax + (side ? p[2] * kz : p[0] * kx)) / sh.W, lerp(ay, by, (-p[1] - Y0) / (Y1 - Y0)) / sh.H) }
    const T = nz >= 0 ? F : K; for (let i = 1; i < v.length - 1; i++) T.push(o, o + i, o + i + 1) }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, q = [P[j][i], P[j + 1][i], P[j + 1][k], P[j][k]]; face([q[0], q[1], q[3]]); face([q[3], q[1], q[2]]) }
  const mid = (R) => R.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]), a = mid(P[0]), b = mid(P[rows.length - 1])
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; face([a, P[0][i], P[0][k]]); face([b, P[rows.length - 1][k], P[rows.length - 1][i]]) }
  return build(pos, uv, F, K, sh)
}

/** Ros mburi dhengkul: potongan cangkang mlengkung ing sumbu engsel. w = setengah amba, r = [jero, njaba], a = [sudut ngisor, ndhuwur] saka mburi (derajat), boss = dhuwure geger tengah. */
function link(sh, { w, r: [r0, r1], a: [a0, a1], boss = 7, art: [ax, ay, by, kx = 1] }) {
  const loop = [[-w, r1 - 4], [-w + 4, r1], [-w * 0.52, r1], [-w * 0.4, r1 + boss], [w * 0.4, r1 + boss], [w * 0.52, r1], [w - 4, r1], [w, r1 - 4], [w, r0], [-w, r0]], n = loop.length, M = 5, pos = [], uv = [], K = [], rad = Math.PI / 180
  const P = [0, 0.14, 0.38, 0.62, 0.86, 1].map((k) => { const t = lerp(a0, a1, k) * rad, cut = k === 0 || k === 1 ? 3.5 : 0; return loop.map(([x, r]) => { const q = Math.max(r0, r - cut); return [x, q * Math.sin(t), -q * Math.cos(t), k] }) })
  const tri = (...v) => { for (const [x, y, z, k] of v) { K.push(pos.length / 3); pos.push(x, y, z); uv.push((ax + x * kx) / sh.W, lerp(by, ay, k) / sh.H) } }
  for (let j = 0; j < M; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; tri(P[j][i], P[j + 1][i], P[j][k]); tri(P[j][k], P[j + 1][i], P[j + 1][k]) }
  for (const [R, up] of [[P[0], false], [P[M], true]]) for (let i = 1; i < n - 1; i++) up ? tri(R[0], R[i + 1], R[i]) : tri(R[0], R[i], R[i + 1])
  return build(pos, uv, [], K, sh)
}
/** Pitung ros numpuk kaya buntut udang: ros ngisor melu kempol, ros ndhuwur melu pupu, tengahe mbagi tekukan. Ora ana sing mulur. */
export const kneeLinks = ({ span, w, r, art, n = 7, from = -78, to = 84, ...x }) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), c = lerp(from, to, k), h = (to - from) / (n - 1) * 0.4; return { slot: 'boots', back: true, bone: '*Leg', b: '*Foot', span, bend: k, link: { w: w - (i % 2) * 3, r: [r - 9 + i, r + i], a: [c - h, c + h], art }, ...x } })

/** Balik dadi sisih kiwa karakter. UV tetep, gambare simetris. */
const mirror = (g) => { const m = g.clone(); m.scale(-1, 1, 1); const i = m.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } m.computeVertexNormals(); return m }

export const ink = new THREE.MeshBasicMaterial({ color: 0x07060b, side: THREE.BackSide })
export const inkWidth = { value: 0.0055 }
ink.onBeforeCompile = (s) => { s.uniforms.uInk = inkWidth; s.vertexShader = 'uniform float uInk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uInk;') }
/** Outline only: this skin lies 25 mm further from the camera, so it never pokes through a plate. For sets whose seams between plates are in the picture (def.solid[slot].fine). */
export const inkFine = ink.clone(); inkFine.onBeforeCompile = (s) => { ink.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 deeper = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 + 0.025 / length( mvPosition.xyz ) ), 1.0 ); gl_Position.z = deeper.z / deeper.w * gl_Position.w;') }; inkFine.customProgramCacheKey = () => 'inkFine'

/** Lampu biru ing gambar gear 3D wutuh: mung cyan sing padhang, wesi biru ora melu murub. */
/** Light of a sculpted set whose lamps are not all cyan: the picture itself, where the red channel of the shine map is bright, plus the cyan spots. */
function lampMap(im, orm) {
  const W = orm.width, H = orm.height, read = (i) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, W, H); return [c, x, x.getImageData(0, 0, W, H)] }, [c, x, d] = read(im), p = d.data, o = read(orm)[2].data
  for (let k = 0; k < p.length; k += 4) { const hot = Math.max(SPARK(p[k], p[k + 1], p[k + 2]), Math.min(1, Math.max(0, o[k] - 110) / 90)); p[k] *= hot; p[k + 1] *= hot; p[k + 2] *= hot; p[k + 3] = 255 } x.putImageData(d, 0, 0); return texture(c)
}
const SPARK = (r, g, b) => Math.min(1, Math.max(0, Math.min(g, b) - r - 70) / 60) * Math.min(1, Math.max(0, g - 120) / 50)
/** Hip blades that swing outward just as far as needed to let the shin of the same leg pass. clear = radius of the shin at the knee and at the ankle, metres. */
const SA = new THREE.Vector3(), SB = new THREE.Vector3(), SP = new THREE.Vector3(), SD = new THREE.Vector3(), SQ = new THREE.Quaternion(), SW = new THREE.Quaternion(), SI = new THREE.Matrix4(), OUT = new THREE.Vector3(0, 0, 1)
function dodge(h, rig) {
  const m = h.mesh, body = m.parent; if (!h.dots) { const P = m.geometry.attributes.position, n = Math.max(1, Math.floor(P.count / 260)); h.dots = []; for (let i = 0; i < P.count; i += n) if (P.getY(i) < -0.08) h.dots.push(new THREE.Vector3().fromBufferAttribute(P, i)) }
  body.updateWorldMatrix(true, false); SI.copy(body.matrixWorld).invert(); rig.bones[h.side + 'Leg'].getWorldPosition(SA).applyMatrix4(SI).sub(m.position); rig.bones[h.side + 'Foot'].getWorldPosition(SB).applyMatrix4(SI).sub(m.position); SB.sub(SA)
  const len = SB.lengthSq(), [r0, r1] = h.clear, sign = h.side === 'Left' ? 1 : -1, base = SW.copy(m.quaternion)
  const hits = (a) => { SQ.setFromAxisAngle(OUT, a * sign).multiply(base); for (const p of h.dots) { SP.copy(p).applyQuaternion(SQ).sub(SA); const t = Math.min(1, Math.max(0, SP.dot(SB) / len)), r = r0 + (r1 - r0) * t; if (SD.copy(SP).addScaledVector(SB, -t).lengthSq() < r * r) return true } return false }
  if (!hits(0)) return; let a = 0, b = 1.1; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (hits(c)) a = c; else b = c } m.quaternion.setFromAxisAngle(OUT, b * sign).multiply(SQ.copy(base))
}
export const SLOTS = ['helmet', 'armor', 'pants', 'gloves', 'boots']

/** Pasang siji set ing mecha. rig = { bones, joint(name) -> Vector3 pose baku, root }. Asile { slot: [Object3D], update(rig) }. */
/** Engsel: silinder malang (sumbu x). w = setengah dawa. */
const pin = (sh, { r, w, art: [x, y], cap }) => { const g = new THREE.CylinderGeometry(r, r, w * 2, 20).toNonIndexed().rotateZ(Math.PI / 2), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (x + P.getX(i) / w * 9) / sh.W, (y - P.getY(i) / r * 14) / sh.H); g.clearGroups(); g.setIndex([...Array(P.count).keys()]); g.addGroup(0, P.count, 0)
  if (cap) { g.clearGroups(); const I = [], C = []; for (let i = 0; i < P.count; i += 3) { const flat = Math.abs(P.getX(i) - P.getX(i + 1)) + Math.abs(P.getX(i) - P.getX(i + 2)) < 0.01; for (let k = i; k < i + 3; k++) { (flat ? C : I).push(k); if (flat) U.setXY(k, (200 + cap[0] + P.getZ(k)) / sh.W, (cap[1] - P.getY(k)) / sh.H) } } g.setIndex([...I, ...C]); g.addGroup(0, I.length, 0); g.addGroup(I.length, C.length, 2) }
  return g }
const ball = (sh, { r, art: [x, y] }) => { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (x + P.getX(i) / r * 12) / sh.W, (y - P.getY(i) / r * 12) / sh.H); g.setIndex([...Array(P.count).keys()]); g.addGroup(0, P.count, 0); return g }
export async function wear(rig, id, def) {
  const base = ART + 'facing/', [front, back, side] = await Promise.all((def.src || [base + id + '_front.webp', base + id + '_back.webp']).map((f) => sheet(f, def.glow, def.tone)))
  const mats = [front.mat, back.mat], sheets = [front, back]; if (side) { mats.push(side.mat); front.side = back.side = side } if (def.helmSide) { sheets.push(await sheet(ART + def.helmSide, def.glow)); mats.push(sheets[2].mat) } const look = def.look && def.look(sheets, mats) // look = bahan beda saben bagean (saiki mung Set 42)
  if (def.tone) for (const m of mats) { m.envMapIntensity = 0.9; m.metalness = 0; m.roughness = 0.45; m.specularIntensity = 0.3 } // ireng tetep ireng, ora mantul putih
  if (def.shade) for (const m of mats) m.color.setScalar(def.shade) // peteng-padhange dipadhakake karo gambar asline
  const out = Object.fromEntries(SLOTS.map((s) => [s, []])), faces = [], gems = [], ears = [], hinges = [], bends = [], c = def.axis, s = def.scale
  const flip = ([x, y]) => [2 * c - x, y]
  for (const q of def.solid ? def.parts.flatMap((p) => def.solid[p.slot] ? def.solid[p.slot].keep?.(p) || [] : p) : def.parts) for (const side of q.mid ? [''] : q.only ? [q.only] : ['Right', 'Left']) { const w8 = pace.rest?.(); if (w8) await w8
    const L = side === 'Left', sh = q.back ? back : front, name = q.bone.replace('*', side), bone = rig.bones[name], sg = L ? -1 : 1
    let geo = q.loft ? loft(sh, q.loft) : q.blade ? blade(sh, q.blade) : q.ring ? ring(sh, q.ring) : q.ball ? ball(sh, q.ball) : q.pin ? pin(sh, q.pin) : q.hull ? hull(sh, q.hull) : q.link ? link(sh, q.link) : q.shell ? shell(sh, q.shell) : q.gem ? gem(q.gem) : q.guard ? guard(sh, q.guard) : q.gorget ? gorget(sh, q.gorget) : plate(sh, { ...q.plate, face: q.back ? 1 : 0 })
    if (q.both) for (const v of geo.groups) v.materialIndex = 0 // mburine nganggo gambar ngarep uga
    if (q.flatF) { const [x, y, k] = q.flatF, P = geo.attributes.position, V = geo.attributes.uv, I = geo.index.array, G0 = geo.groups[0]; for (let n = 0; n < G0.count; n++) { const i = I[n]; V.setXY(i, (x + P.getX(i) * k) / sh.W, (y - P.getY(i) * k) / sh.H) } }
    if (q.flat) { const [x, y, k] = q.flat, P = geo.attributes.position, V = geo.attributes.uv; for (let i = 0; i < P.count; i++) V.setXY(i, (x + (P.getX(i) + P.getZ(i) * 0.6) * k) / sh.W, (y - P.getY(i) * k) / sh.H) } // lapisan ngisor: wesi peteng wae, tanpa gambar
    if (q.back) geo.scale(1, 1, 1)
    const tilt = new THREE.Euler(...(q.rot || [0, 0, 0]).map((d) => d * Math.PI / 180), 'YXZ'), m = new THREE.Matrix4().compose(new THREE.Vector3(...(q.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(tilt), new THREE.Vector3(1, 1, 1)); geo.applyMatrix4(m)
    if (L) geo = mirror(geo)
    // kerangka panggonan: Y = kosok balen arah balung, Z = ngarep karakter
    const a = rig.joint(q.a ? q.a.replace('*', side) : name), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1); let ky = q.ky || 1
    if (q.b) { const b = rig.joint(q.b.replace('*', side)), d = b.clone().sub(a); ky *= d.length() / ((q.span || Math.hypot(q.loft.B[0] - q.loft.A[0], q.loft.B[1] - q.loft.A[1])) * s); Y.copy(d).normalize().negate() }
    if (q.toe && q.hull) ky *= rig.footK || 1 // sepatu set melu dhuwure tungkak
    if (q.toe) { Z.copy(rig.joint(q.toe.replace('*', side))).sub(a).setY(0).normalize(); Z.x *= 0.3; Z.normalize() } // balungane mbukak 18 derajat; pucuk sepatu dilurusake dadi 6
    Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z)
    const o = a.clone(); if (q.off) o.add(new THREE.Vector3(q.off[0] * -sg, q.off[1], q.off[2])) // off = meter, x+ = metu saka awak
    const F = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(o).multiply(new THREE.Matrix4().makeScale(s * (q.fat || 1) * (q.wide || 1), s * ky, s * (q.fat || 1)))
    geo.applyMatrix4(F); geo.computeVertexNormals(); const crease = q.hull || q.link || q.guard || q.gorget ? 0.35 : q.pin ? 0.6 : q.loft?.crease; if (crease) geo = toCreasedNormals(geo, crease)
    if (def.eyes && q.slot === 'helmet') q.gem ? gems.push(geo) : q.pin ? ears.push(geo) : !q.back && faces.push({ geo, sheets: q.shell ? [0, 1] : [0] })
    const holder = new THREE.Group(), mesh = new THREE.Mesh(geo, q.gem ? LIT : look ? look.pick(q) : mats); mesh.castShadow = mesh.receiveShadow = true
    const plain = geo.clone(); plain.deleteAttribute('uv'); plain.deleteAttribute('normal'); plain.deleteAttribute('color'); plain.clearGroups(); const line = new THREE.Mesh((() => { const g = mergeVertices(plain, 1e-4); g.computeVertexNormals(); return g })(), ink); mesh.add(line)
    const inv = rig.bind[name].clone().invert(); holder.applyMatrix4(inv); holder.visible = !pace.rest; holder.add(mesh); holder.userData.spike = q.slot === 'gloves' && !!q.blade; bone.add(holder); (out[q.slot] ||= []).push(holder)
    if (q.bend !== undefined) { const v = rig.joint(name); mesh.geometry.translate(-v.x, -v.y, -v.z); line.geometry.translate(-v.x, -v.y, -v.z); mesh.position.copy(v); const rot = (n) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(rig.bind[n])).invert(), up = side + 'UpLeg'; bends.push({ mesh, k: q.bend, leg: bone, up: rig.bones[up], legB: rot(name), upB: rot(up) }) }
    if (q.swing) { const piv = q.swing.follow ? rig.joint(side + 'UpLeg') : q.hinge ? o.clone().add(new THREE.Vector3(...q.hinge)) : o.clone(); mesh.geometry.translate(-piv.x, -piv.y, -piv.z); line.geometry.translate(-piv.x, -piv.y, -piv.z); mesh.position.copy(piv); hinges.push({ mesh, side, ...q.swing }) }
  }
  // wujud 3D tenanan (solid.js) ngganti bagean slot kuwi, kajaba sing ditahan `keep`
  const swaps = [], solids = {}, skin = async (src, normal, orm, lit, tone) => { const { mat } = await (solids[src] ||= sheet(src, normal ? SPARK : def.glow)); mat.bumpScale = 0.8; if (normal && !mat.normalMap) { const [n, o] = await Promise.all([image(normal), image(orm)]); mat.bumpMap = null; mat.normalMap = texture(n, false); mat.normalScale.set(1, -1); mat.metalnessMap = mat.roughnessMap = texture(o, false); mat.metalness = mat.roughness = 1; if (lit) mat.emissiveMap = lampMap(mat.map.image, o); if (tone) mat.color.setRGB(...tone) } return mat }
  const weld = (geo) => { const bare = geo.clone(); bare.deleteAttribute('uv'); bare.deleteAttribute('normal'); if (geo.userData.bare) { const no = new Set(geo.userData.bare), I = geo.index.array; bare.setIndex(Array.from(I).filter((_, i) => !no.has(i / 3 | 0))) } /* no ink line across lamps */ const w = mergeVertices(bare, 1e-4); w.computeVertexNormals(); return w }; let lamps; for (const slot in def.solid || {}) { const q = def.solid[slot], { pieces, front: face, src, normal, orm, lit, lamps: own } = await solid(q, rig.joint, front, def.detail?.() ?? wanted()), mat = await skin(src, normal, orm, lit, q.tone); if (face) faces.push({ geo: face, sheets: [0] }); if (own) lamps = own
    for (const { geo, bone, at, swing, side, name, hand } of pieces) { const holder = new THREE.Group(), mesh = new THREE.Mesh(geo, mat); mesh.name = name || ''; mesh.castShadow = mesh.receiveShadow = true; mesh.add(new THREE.Mesh(weld(geo), q.fine ? inkFine : ink)); if (at) at.decompose(mesh.position, mesh.quaternion, mesh.scale); if (swing) hinges.push({ mesh, side, ...swing }); if (q.parts) swaps.push({ mesh, q })
      if (hand) { holder.visible = !pace.rest; holder.name = side + 'HandSkin'; holder.add(mesh); seat(rig.hands()[side], hand).add(holder); out[slot].push(holder); continue }
      holder.applyMatrix4(rig.bind[bone].clone().invert()); holder.visible = !pace.rest; holder.add(mesh); rig.bones[bone].add(holder); out[slot].push(holder) } }
  // mripat murub: eyes.js
  if (def.eyes) { const eyes = eyeMesh(lamps ? lamps.def : def.solid?.helmet ? { ...def.eyes, ...def.solid.helmet.glow } : def.eyes, faces, gems, lamps ? lamps.ears : ears, lamps ? lamps.sheet : front, rig.joint('Head').add(new THREE.Vector3(0, 0.1, 0))); if (eyes) { const holder = new THREE.Group(); holder.applyMatrix4(rig.bind.Head.clone().invert()); holder.visible = !pace.rest; holder.add(eyes); rig.bones.Head.add(holder); out.helmet.push(holder) } }
  /** Sculpted sets have a light version for the graphics setting Low; def.detail (a function) asks for a fixed one. Changing it while playing loads the other files and then swaps every piece at once. */
  const pick = () => def.detail?.() ?? wanted(); let seen = [globalThis.COMBAT3D?.gfx, def.detail?.()], have = pick(); const refit = async () => {
    const v = pick(); if (v === have) return; have = v; try { const got = new Map(); for (const { q } of swaps) if (!got.has(q)) { const g = await again(q, v); got.set(q, { ...g, mat: await skin(g.src, g.normal, g.orm, g.lit, q.tone) }) } if (have !== v) return
      for (const { mesh, q } of swaps) { const g = got.get(q), geo = g.geo(mesh.name), ink3 = weld(geo); mesh.geometry.dispose(); mesh.geometry = geo; mesh.material = g.mat; mesh.children[0].geometry.dispose(); mesh.children[0].geometry = ink3 } for (const h of hinges) h.dots = null } catch (e) { console.warn('light version not loaded', e) } }
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), I = new THREE.Quaternion(), rest = Object.fromEntries(['Left', 'Right'].map((d) => [d, rig.joint(d + 'Leg').sub(rig.joint(d + 'UpLeg')).normalize()]))
  /** Rok & tameng pupu: engsel ing sabuk, kesurung pupu. */
  const update = () => { if (swaps.length) { const g = globalThis.COMBAT3D?.gfx, d = def.detail?.(); if (g !== seen[0] || d !== seen[1]) { seen = [g, d]; refit() } } const th = (n) => rig.pitch(n), l = th('LeftUpLeg'), r = th('RightUpLeg')
    for (const b of bends) { b.leg.getWorldQuaternion(I).multiply(b.legB).invert(); b.up.getWorldQuaternion(Q).multiply(b.upB).premultiply(I); b.mesh.quaternion.identity().slerp(Q, b.k) } I.identity()
    for (const h of hinges) {
      if (h.follow) { const d = rig.aim(h.side + 'UpLeg'), big = clamp(d.angleTo(rest[h.side]) / 1.1, 0, 1); Q.setFromUnitVectors(rest[h.side], d); h.mesh.quaternion.copy(I).slerp(Q, lerp(h.k, 1, big)); if (h.clear) dodge(h, rig); continue } // melu pupu wutuh, uga nyamping
      const a = h.side === 'Left' ? l : h.side === 'Right' ? r : h.push > 0 ? Math.max(l, r, 0) : Math.min(l, r, 0); const x = clamp(a * Math.abs(h.k), h.min ?? -1.2, h.max ?? 1.4); E.set(-x, 0, 0); Q.setFromEuler(E); h.mesh.quaternion.slerp(Q, h.soft || 1) } }
  return { slots: out, update, mats: look?.mats || mats }
}
export { mergeGeometries }
