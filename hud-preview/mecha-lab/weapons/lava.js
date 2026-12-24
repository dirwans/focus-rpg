/* Lava Blade entheng saka tools/make-lava-blade.py: siji jaring, rong werna (lava55 oranye, blood55 abang getih). y+ = pucuk, x+ = landhepe, 0 = tengah gegeman, meter. */
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { ART } from '../art.js'
import { ink } from '../gear3d.js'

const DIR = `${ART}mecha/weapons/sword/`, bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, load = new THREE.TextureLoader()
const tex = async (f, srgb) => { const t = await load.loadAsync(DIR + f); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
let shared; const base = () => shared ||= (async () => { const [D, normal] = await Promise.all([fetch(DIR + 'lava55.json').then((r) => { if (!r.ok) throw new Error('no lava blade mesh'); return r.json() }), tex('lava55-normal.webp')])
  const v = new Int16Array(bytes(D.v)), n = v.length / 8, pick = (o, c, k) => { const a = new Float32Array(n * c); for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) a[i * c + j] = v[i * 8 + o + j] / k; return new THREE.BufferAttribute(a, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', pick(0, 3, 16000)); g.setAttribute('normal', pick(3, 3, 32000)); g.setAttribute('uv', pick(6, 2, 32000)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(D.i)), 1))
  const o = g.clone(); o.deleteAttribute('uv'); o.deleteAttribute('normal'); const line = mergeVertices(o, 1e-5); line.computeVertexNormals(); return { g, line, normal, tris: D.tris } })()
/** Mung sing panas sing murub: beda abang karo biru gedhe lan padhang. */
function hot(map, blood) { const im = map.image, c = Object.assign(document.createElement('canvas'), { width: im.width / 2, height: im.height / 2 }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), p = d.data
  for (let k = 0; k < p.length; k += 4) { const h = blood ? THREE.MathUtils.smoothstep(p[k], 70, 170) : THREE.MathUtils.smoothstep(p[k] - p[k + 2], 110, 210); for (let j = 0; j < 3; j++) p[k + j] *= h } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return t }

export async function makeLava(id) {
  const blood = id === 'blood55', [B, map] = await Promise.all([base(), tex(id + '.webp', true)]), emissiveMap = hot(map, blood)
  const body = new THREE.Mesh(B.g, new THREE.MeshStandardMaterial({ map, normalMap: B.normal, emissive: 0xffffff, emissiveMap, emissiveIntensity: blood ? 0.55 : 1, metalness: 0.25, roughness: 0.42 })); body.castShadow = true
  const frame = new THREE.Group(); frame.add(body, new THREE.Mesh(B.line, ink)); const out = new THREE.Group(); out.add(frame); out.gun = { id, melee: true, frame, tris: B.tris }; return out
}
