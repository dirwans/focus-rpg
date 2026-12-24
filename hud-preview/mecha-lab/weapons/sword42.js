/* Pedhang Lv.42: wujud padhet manut gambar defallfactionslv42sword (bilah biru murub, geger waja, bunderan murub).
 * Satuan meter. y+ = pucuk, x+ = landhepe, 0 = tengah gegeman. */
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { ink } from '../gear3d.js'

// gambar permukaan digawe ing kene: garis panel, goresan, aliran energi. Peta = sisih rata pedhang, 0.34 x 1.72 meter
const X0 = -0.17, Y0 = -0.28, SX = 0.34, SY = 1.72, W = 512, H = 2590, px = (x) => (x - X0) / SX * W, py = (y) => (1 - (y - Y0) / SY) * H
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const paint = (f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const metal = paint((k) => { k.fillStyle = '#e6e6ee'; k.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) { const y = rnd() * H, h = 30 + rnd() * 150, x = rnd() * W, w = 20 + rnd() * 70; k.fillStyle = rnd() < 0.6 ? 'rgba(70,72,110,.3)' : 'rgba(255,255,255,.75)'; k.beginPath(); k.moveTo(x, y); k.lineTo(x + w, y - w * 0.6); k.lineTo(x + w, y - w * 0.6 + h); k.lineTo(x, y + h); k.fill() }
  k.strokeStyle = 'rgba(18,16,34,.85)'; k.lineWidth = 4; for (let y = 60; y < H; y += 118 + rnd() * 60) { k.beginPath(); k.moveTo(0, y); k.lineTo(W * 0.27, y - 50); k.lineTo(W * 0.32, y + 10); k.lineTo(W * 0.62, y + 10); k.lineTo(W, y - 70); k.stroke() }
  k.lineWidth = 1.5; for (let i = 0; i < 130; i++) { const x = rnd() * W, y = rnd() * H; k.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.9)' : 'rgba(40,38,66,.6)'; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 8 + rnd() * 26, y - 20 - rnd() * 50); k.stroke() } })
const power = paint((k) => { const a = px(0.004), b = px(0.092), G = k.createLinearGradient(a, 0, b, 0); G.addColorStop(0, '#5fd0ff'); G.addColorStop(0.35, '#2477ff'); G.addColorStop(0.72, '#1233b4'); G.addColorStop(0.86, '#3f9bff'); G.addColorStop(1, '#d8f6ff'); k.fillStyle = G; k.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) { const y = rnd() * H, h = 60 + rnd() * 220, x = a + rnd() * (b - a) * 0.8; k.fillStyle = rnd() < 0.55 ? 'rgba(8,16,90,.42)' : 'rgba(130,225,255,.4)'; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 9, y - h * 0.4); k.lineTo(x + 3, y - h); k.lineTo(x - 5, y - h * 0.5); k.fill() }
  k.strokeStyle = 'rgba(205,244,255,.95)'; k.lineWidth = 5; for (let y = py(1.05); y < py(0.38); y += 150) { const x = px(0.052); k.beginPath(); k.moveTo(x - 14, y - 26); k.lineTo(x + 10, y); k.lineTo(x - 14, y + 26); k.moveTo(x - 14, y + 44); k.lineTo(x + 6, y + 58); k.stroke() } })
const steel = (color, rough = 0.32) => new THREE.MeshStandardMaterial({ color, map: metal, bumpMap: metal, bumpScale: 1, metalness: 0.6, roughness: rough, flatShading: true })
const M = { silver: steel(0xc9cde0), grey: steel(0x777ba0, 0.4), dark: steel(0x2b2c46, 0.5), blue: new THREE.MeshStandardMaterial({ map: power, emissive: 0xffffff, emissiveMap: power, emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.3, flatShading: true }), glow: new THREE.MeshStandardMaterial({ color: 0x9fe4ff, emissive: 0x4fc4ff, emissiveIntensity: 1.7, roughness: 0.3, flatShading: true }) }

/** Lempeng nganggo pinggir miring: t = setengah kandel, b = ambane miringan. */
const slab = (p, t, b) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: t * 0.5, bevelEnabled: true, bevelThickness: t * 0.75, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1, curveSegments: 1 }); return g.translate(0, 0, -t * 0.25) }
const rod = (y0, y1, r0, r1, n = 8) => new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(0, (y0 + y1) / 2, 0)
const disc = (y, r, t, n = 20) => new THREE.CylinderGeometry(r, r, t, n).rotateX(Math.PI / 2).translate(0, y, 0)

export function sword42() {
  const out = new THREE.Group(), haft = new THREE.Group(), add = (g, m, to = out) => { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + P.getZ(i) * 0.5 - X0) / SX, (P.getY(i) - Y0) / SY); const o = new THREE.Mesh(g, m); o.castShadow = true; const q = g.clone(); q.deleteAttribute('uv'); q.deleteAttribute('normal'); q.clearGroups(); const w = mergeVertices(q, 1e-4); w.computeVertexNormals(); o.add(new THREE.Mesh(w, ink)); to.add(o) }
  // bilah
  add(slab([[-0.045, 0.27], [0.03, 0.27], [0.03, 1.17], [-0.045, 1.14]], 0.011, 0.004), M.dark)
  add(slab([[0.004, 0.25], [0.066, 0.29], [0.092, 0.36], [0.084, 1.1], [0.05, 1.2], [0.004, 1.2]], 0.017, 0.026), M.blue)
  add(slab([[0.012, 0.3], [0.03, 0.33], [0.026, 1.12], [0.014, 1.17]], 0.021, 0.004), M.glow)
  // geger waja telung ruas
  add(slab([[-0.03, 0.25], [-0.03, 0.62], [-0.078, 0.66], [-0.092, 0.34], [-0.07, 0.27]], 0.021, 0.013), M.silver)
  add(slab([[-0.034, 0.63], [-0.034, 0.9], [-0.07, 0.93], [-0.077, 0.67]], 0.018, 0.011), M.grey)
  add(slab([[-0.03, 0.91], [-0.024, 1.17], [-0.066, 1.2], [-0.069, 0.94]], 0.018, 0.011), M.silver)
  // pucuk lan canthelan mburi
  add(slab([[-0.03, 1.15], [0.05, 1.16], [0.088, 1.09], [0.074, 1.24], [0.02, 1.42], [-0.03, 1.27], [-0.108, 1.12], [-0.066, 1.18]], 0.019, 0.014), M.silver)
  // sayap pelindung
  add(slab([[-0.03, 0.17], [-0.05, 0.27], [-0.1, 0.36], [-0.165, 0.5], [-0.15, 0.33], [-0.105, 0.2]], 0.024, 0.014), M.silver)
  add(slab([[0.03, 0.17], [0.045, 0.27], [0.085, 0.31], [0.14, 0.4], [0.13, 0.28], [0.095, 0.19]], 0.024, 0.013), M.grey)
  add(slab([[-0.09, 0.12], [0.09, 0.12], [0.115, 0.17], [0.06, 0.2], [-0.06, 0.2], [-0.115, 0.17]], 0.034, 0.012), M.silver)
  // bunderan murub
  add(disc(0.225, 0.062, 0.062), M.dark); add(disc(0.225, 0.05, 0.074), M.silver); add(disc(0.225, 0.034, 0.084), M.glow)
  // gagang
  add(rod(-0.15, 0.13, 0.021, 0.021), M.dark, haft); for (const y of [-0.13, 0.112]) add(rod(y - 0.011, y + 0.011, 0.029, 0.029), M.silver, haft)
  add(rod(-0.2, -0.14, 0.03, 0.034, 6), M.silver, haft); add(rod(-0.27, -0.2, 0.002, 0.03, 6), M.blue, haft)
  out.add(haft); out.haft = haft; return out // haft = gagang: kandele melu ukuran tangan
}
