/* Set 42 Warrior: bercak ireng-putih ing rok lan sikil dialusi, padhange tetep. Helm, dhadha, pundhak lan lengen nganggo gambar asline, ora didemek.
 * Gambar asline ora diowahi. Ndeleng rupa lawas: tambahi ?old42 ing alamat. */
import * as THREE from 'three'

const clamp = THREE.MathUtils.clamp
const CALM = 0.62, LINE = 0.6, HUE = 0.6, BRIGHT = 1.45, RICH = 1.75 // bercak dirata, garis rincian sing dijaga, werna dirata, padhang, ungu dikandelake
/** Rata-rata kothak, rong arah, kaping pindho: misahake bercak gedhe saka garis rincian. */
function blur(src, W, H, r) {
  let a = src, b = new Float32Array(src.length); const n = 2 * r + 1
  for (let k = 0; k < 2; k++) for (const [L, M, s, t] of [[W, H, 1, W], [H, W, W, 1]]) { for (let j = 0; j < M; j++) { const o = j * t; let q = 0; for (let i = -r; i <= r; i++) q += a[o + clamp(i, 0, L - 1) * s]; for (let i = 0; i < L; i++) { b[o + i * s] = q / n; q += a[o + Math.min(L - 1, i + r + 1) * s] - a[o + Math.max(0, i - r) * s] } } const c = a === src ? new Float32Array(src.length) : a; a = b; b = c }
  return a
}
function soften({ W, H, a, mat }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H), q = d.data, p = mat.map.image.getContext('2d').getImageData(0, 0, W, H).data, n = W * H, L = new Float32Array(n), ch = [0, 1, 2].map(() => new Float32Array(n))
  let sum = 0, cnt = 0; for (let i = 0; i < n; i++) { const k = i * 4; L[i] = (p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11) / 255; for (let j = 0; j < 3; j++) ch[j][i] = p[k + j] / 255; if (a[i] > 200 && i > n * 0.4) { sum += L[i]; cnt++ } }
  const mean = Math.log(sum / cnt * BRIGHT + 0.03), wide = blur(L, W, H, 14), soft = ch.map((v) => blur(v, W, H, 12))
  for (let i = 0; i < n; i++) { const k = i * 4, w = Math.log(wide[i] + 0.03), v = Math.exp(w + (mean - w) * CALM + clamp(Math.log(L[i] + 0.03) - w, -1.6, 0.9) * LINE), s = v / (wide[i] + 0.02), o = v / (L[i] + 0.02); for (let j = 0; j < 3; j++) q[k + j] = 255 * (v + ((soft[j][i] * s * HUE + ch[j][i] * o * (1 - HUE)) - v) * RICH); if (q[k + 2] < v * 255 * 1.1) { q[k] = v * 253; q[k + 1] = v * 243; q[k + 2] = v * 280 } q[k + 3] = 255 }
  x.putImageData(d, 0, 0); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.1, metalness: 0.3, roughness: 0.4 })
}
/** mats = bahan asline [ngarep, mburi, helm]. Sing diganti mung lempeng rok, pupu lan sikil; rangka peteng lan sendhi tetep. */
export function look42(sheets, mats) {
  const calm = sheets.slice(0, 2).map(soften); calm.push(calm[0])
  return { mats: [...mats, calm[0], calm[1]], pick: (q) => (q.slot === 'pants' || q.slot === 'boots') && (!q.back || q.swing) ? calm : mats }
}
