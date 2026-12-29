/* Bedhil 3D manut gambar defallfactionslv{1,32,42,55}gun, dilurusake dening make-gun-art.py. Titik-titike = piksel gambar lurus kuwi.
 * Wujud: x+ = moncong, y+ = ndhuwur, 0 = tengah gegeman tangan tengen. Satuan meter. */
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { ART } from '../art.js'
import { optUrl } from '../opt-assets.js'
import { ink } from '../gear3d.js'
import { folder } from './library.js'
import { LAUNCHERS } from './launchers.js'

/* pl = lempeng: p titik, t setengah kandel, z = pasangan kiwa-tengen ing jarak iki, holes = bolongan, roll = diputer ngubengi laras.
 * cy = barang bunder ing dawane laras: [x, jari-jari]..., y tengah, z pasangan, k = gambar dijupuk saka tengah wae. di = bunderan sisih. */
const GUNS = {
  1: { len: 1.0, grip: [195, 350], tilt: 28, fore: [[800, 285], [560, 300]], axis: 192, parts: [
    { pl: [[130, 215], [160, 185], [250, 150], [330, 122], [430, 130], [500, 150], [600, 150], [600, 245], [560, 265], [460, 260], [300, 282], [190, 252]], t: 40 },
    { di: [355, 198], r: 68, t: 54 },
    { pl: [[185, 250], [290, 265], [296, 325], [262, 345], [205, 420], [210, 470], [110, 440], [92, 395], [120, 350], [170, 300]], t: 27 },
    { pl: [[45, 414], [90, 400], [130, 425], [200, 470], [260, 490], [250, 500], [180, 493], [110, 470]], t: 34 },
    { pl: [[15, 88], [100, 40], [190, 20], [262, 44], [312, 70], [300, 100], [245, 150], [130, 152], [92, 125], [105, 92]], holes: [[[135, 82], [160, 56], [200, 50], [235, 66], [240, 92], [210, 114], [160, 112]]], t: 15 },
    { pl: [[26, 160], [120, 160], [240, 155], [250, 182], [130, 188], [70, 178]], t: 14 },
    { pl: [[235, 150], [280, 100], [340, 110], [455, 106], [470, 124], [400, 132], [300, 142]], t: 48 },
    { pl: [[330, 14], [400, 40], [480, 68], [560, 62], [650, 52], [710, 53], [600, 105], [520, 136], [440, 105], [395, 70]], t: 26 },
    { pl: [[540, 130], [680, 106], [780, 100], [800, 87], [860, 101], [922, 103], [850, 127], [700, 138]], t: 34 },
    { cy: [[480, 50], [500, 58], [600, 58], [612, 52], [980, 52], [1000, 58], [1030, 50], [1045, 24]], y: 192 },
    { cy: [[612, 20], [635, 34], [960, 34], [980, 20]], y: 192, z: 26, k: 0.9 },
    { cy: [[1030, 24], [1060, 24], [1064, 32], [1090, 32], [1094, 22], [1200, 24]], y: 180 },
    { cy: [[1180, 24], [1240, 42], [1300, 32], [1392, 2]], y: 192, k: 0.55 },
    { pl: [[1040, 53], [1110, 88], [1180, 120], [1245, 147], [1170, 141], [1115, 122]], t: 11 },
    { pl: [[1005, 271], [1100, 207], [1160, 197], [1225, 204], [1130, 237], [1060, 261]], t: 11, roll: 58 },
    { pl: [[1034, 330], [1090, 290], [1100, 264], [1235, 246], [1160, 280], [1100, 311]], t: 11, roll: -20 },
    { pl: [[470, 295], [530, 258], [600, 272], [690, 312], [752, 350], [660, 330], [560, 328], [500, 350], [430, 420], [366, 482], [385, 436], [450, 375], [485, 335]], t: 17 },
    { pl: [[590, 285], [660, 264], [860, 260], [920, 281], [780, 288], [620, 294]], t: 28 },
    { pl: [[335, 278], [372, 278], [365, 308], [376, 336], [350, 325]], t: 8 } ] },
  32: { len: 1.15, grip: [352, 305], tilt: 36, fore: [[1000, 335], [780, 335]], axis: 210, parts: [
    { pl: [[18, 112], [60, 106], [75, 200], [108, 206], [80, 300], [22, 308], [32, 200]], t: 28 },
    { pl: [[72, 148], [130, 107], [190, 90], [308, 96], [290, 150], [185, 157], [150, 196], [112, 196]], t: 32 },
    { pl: [[108, 168], [430, 160], [430, 208], [108, 204]], t: 20 },
    { pl: [[82, 280], [110, 255], [165, 264], [270, 356], [320, 350], [368, 398], [230, 372], [150, 318]], t: 18 },
    { pl: [[330, 318], [392, 235], [425, 285], [385, 330], [350, 388], [300, 360]], t: 26 },
    { pl: [[340, 72], [410, 60], [600, 80], [740, 90], [740, 330], [560, 342], [500, 300], [440, 300], [390, 225], [390, 110]], t: 42 },
    { pl: [[185, 42], [230, 31], [340, 31], [380, 26], [410, 45], [350, 52]], t: 11 }, { pl: [[235, 48], [262, 48], [262, 92], [240, 92]], t: 9 },
    { pl: [[405, 45], [420, 27], [520, 27], [598, 66], [500, 72], [405, 68]], t: 32 }, { pl: [[600, 60], [650, 46], [768, 53], [762, 72], [700, 82], [600, 80]], t: 24 },
    { cy: [[560, 70], [585, 100], [600, 107], [625, 100], [645, 107], [665, 100], [690, 107], [712, 100], [728, 72]], y: 212 },
    { cy: [[492, 6], [510, 24], [575, 28]], y: 210, z: 40, k: 0.7 },
    { pl: [[545, 310], [720, 310], [740, 345], [725, 370], [610, 377], [590, 350], [552, 344]], t: 36 },
    { cy: [[720, 72], [860, 72], [868, 64], [1190, 64], [1200, 72], [1290, 66], [1305, 52]], y: 210 },
    { cy: [[868, 24], [890, 40], [1175, 40], [1192, 24]], y: 210, z: 38, k: 0.9 }, { di: [798, 218], r: 26, t: 80 },
    { cy: [[1285, 44], [1390, 42], [1425, 28], [1442, 3]], y: 202, k: 0.6 },
    { pl: [[812, 68], [900, 64], [1093, 70], [1088, 90], [1000, 112], [890, 124]], t: 46 }, { pl: [[990, 115], [1095, 85], [1240, 90], [1240, 130], [1000, 135]], t: 38 },
    { pl: [[1240, 90], [1310, 97], [1385, 119], [1368, 141], [1230, 158], [1215, 140]], t: 46 }, { pl: [[980, 164], [1060, 146], [1238, 127], [1200, 163], [1040, 167]], t: 12, z: 58 },
    { pl: [[722, 113], [850, 102], [883, 122], [830, 150], [752, 150]], t: 14, z: 56 },
    { pl: [[720, 291], [830, 287], [868, 305], [840, 328], [716, 323]], t: 54 }, { pl: [[802, 348], [880, 307], [1000, 310], [1082, 334], [1000, 343]], t: 46 },
    { pl: [[982, 263], [1180, 259], [1230, 276], [1363, 270], [1366, 293], [1230, 316], [1190, 290], [1090, 285]], t: 48 } ] },
  42: { len: 1.36, grip: [435, 312], tilt: 33, fore: [[960, 245], [700, 285]], axis: 188, parts: [
    { cy: [[1080, 18], [1190, 18], [1196, 30], [1214, 30], [1220, 27], [1440, 30], [1462, 14]], y: 186 },
    { pl: [[440, 182], [530, 126], [920, 132], [1100, 150], [1190, 172], [1190, 212], [900, 232], [700, 252], [560, 266], [490, 236]], t: 27 },
    { pl: [[452, 190], [540, 122], [928, 127], [900, 142], [700, 157], [560, 165], [500, 213]], t: 36 },
    { pl: [[700, 180], [730, 162], [1000, 166], [1103, 147], [1103, 184], [870, 186]], t: 34 },
    { di: [605, 218], r: 42, t: 46 },
    { pl: [[690, 262], [760, 230], [860, 236], [890, 213], [1178, 209], [1180, 239], [910, 244], [850, 283], [832, 275], [845, 250], [740, 262], [640, 344], [560, 360], [537, 348], [620, 322]], t: 24 },
    { pl: [[560, 250], [690, 250], [700, 285], [640, 328], [560, 335]], t: 19 },
    { pl: [[440, 238], [490, 225], [505, 285], [470, 312], [420, 385], [352, 374], [400, 320], [440, 280]], t: 23 },
    { pl: [[158, 275], [182, 267], [250, 267], [290, 345], [380, 383], [408, 387], [426, 411], [400, 413], [340, 389], [280, 350], [220, 300]], t: 13 },
    { pl: [[260, 262], [290, 215], [345, 205], [345, 225], [310, 235], [285, 266]], t: 14 },
    { pl: [[98, 170], [452, 170], [452, 195], [432, 235], [340, 225], [330, 200], [98, 200]], t: 19 },
    { pl: [[112, 143], [200, 149], [290, 140], [348, 140], [350, 165], [320, 194], [250, 198], [220, 168]], t: 26 },
    { pl: [[14, 147], [95, 147], [86, 170], [86, 288], [160, 280], [158, 300], [140, 317], [80, 333], [47, 328], [27, 280], [27, 180]], t: 25 },
    { cy: [[478, 4], [488, 26], [515, 36], [540, 34], [560, 29], [700, 28], [712, 34], [790, 34]], y: 57 },
    { pl: [[700, 31], [862, 39], [820, 90], [782, 90], [768, 60]], t: 32 }, { pl: [[570, 82], [705, 82], [715, 128], [565, 128]], t: 13 } ] },
  55: { len: 1.12, grip: [515, 465], tilt: -6, fore: [[1130, 322], [960, 322]], axis: 200, parts: [
    { pl: [[130, 72], [560, 52], [780, 62], [1200, 77], [1330, 92], [1345, 300], [1000, 308], [600, 300], [400, 330], [130, 320], [120, 200]], t: 44 },
    { pl: [[84, 110], [120, 72], [440, 57], [520, 89], [736, 80], [733, 98], [610, 137], [380, 139], [350, 144], [150, 149], [120, 178], [82, 180]], t: 58 },
    { pl: [[132, 62], [350, 30], [588, 15], [610, 45], [560, 50], [440, 52]], t: 32 }, { pl: [[520, 62], [778, 47], [788, 65], [740, 78], [530, 85]], t: 38 },
    { pl: [[504, 165], [540, 152], [650, 153], [790, 161], [942, 185], [860, 199], [720, 211], [600, 207]], t: 57 },
    { pl: [[822, 95], [970, 87], [1100, 131], [1318, 131], [1313, 213], [1060, 209], [920, 155]], t: 60 },
    { pl: [[870, 76], [920, 66], [1188, 64], [1160, 95], [970, 85]], t: 38 }, { pl: [[1120, 122], [1150, 99], [1190, 74], [1340, 74], [1388, 100], [1330, 125]], t: 42 },
    { pl: [[920, 318], [1060, 263], [1220, 247], [1336, 250], [1338, 309], [1100, 324]], t: 58 },
    { pl: [[1305, 130], [1340, 92], [1388, 92], [1408, 130], [1428, 200], [1423, 288], [1390, 318], [1315, 308]], t: 48 },
    { bore: [1395, 1442], y: 145, r: 29 }, { bore: [1400, 1452], y: 240, r: 33 },
    { cy: [[18, 14], [30, 34], [70, 42], [100, 42]], y: 212, k: 0.8 },
    { pl: [[67, 206], [150, 196], [290, 206], [290, 240], [140, 250], [130, 316], [62, 316]], t: 54 }, { di: [347, 243], r: 80, t: 66 },
    { pl: [[127, 320], [280, 330], [390, 350], [370, 398], [250, 403], [180, 365]], t: 34 },
    { pl: [[442, 390], [470, 340], [560, 330], [578, 420], [582, 480], [608, 560], [480, 598], [455, 560], [444, 480]], t: 31 },
    { pl: [[437, 566], [480, 590], [600, 592], [658, 566], [630, 628], [580, 655], [510, 638]], t: 37 },
    { pl: [[560, 315], [700, 315], [760, 330], [780, 352], [840, 358], [890, 320], [922, 360], [900, 383], [850, 376], [740, 380], [690, 415], [590, 413]], holes: [[[592, 335], [612, 380], [645, 402], [678, 388], [682, 335]]], t: 15 } ] },
}
for (const k of Object.keys(GUNS)) { GUNS['gun' + k] = GUNS[k]; delete GUNS[k] } Object.assign(GUNS, LAUNCHERS)

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no gun art ' + src)); i.src = optUrl(src) })
/** Gambar dadi werna lan cahya: biru utawa kuning sing padhang dadi murub. */
export async function skin(id, warm, pick) {
  const im = await image(`${ART}mecha/weapons/${folder(id)}/${id}.webp`), [W, H] = [im.width, im.height], mk = () => Object.assign(document.createElement('canvas'), { width: W, height: H }), c = mk(), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#17181f'; x.fillRect(0, 0, W, H)
  for (const r of [14, 7, 3]) for (let a = 0; a < 8; a++) x.drawImage(im, Math.cos(a * Math.PI / 4) * r, Math.sin(a * Math.PI / 4) * r); x.drawImage(im, 0, 0)
  const d = x.getImageData(0, 0, W, H), p = d.data, e = mk(), y = e.getContext('2d'), g = y.createImageData(W, H), q = g.data
  for (let k = 0; k < p.length; k += 4) { const m = Math.max(p[k], p[k + 1], p[k + 2]), s = m ? (m - Math.min(p[k], p[k + 1], p[k + 2])) / m : 0, yellow = p[k] > p[k + 2] * 1.6 && p[k + 1] > p[k] * 0.93, h = pick ? pick(p[k], p[k + 1], p[k + 2], m, s) : m > 90 && (p[k + 2] > p[k] * 1.35 || yellow && id === 'gun55') ? Math.min(1, (s - 0.25) * 2.2) * Math.min(1, (m - 90) / 90) : warm && m > 165 && p[k] > p[k + 2] * 1.25 ? Math.min(1, (s - 0.2) * 2.4) * Math.min(1, (m - 165) / 60) : 0; q[k] = p[k] * Math.max(0, h); q[k + 1] = p[k + 1] * Math.max(0, h); q[k + 2] = p[k + 2] * Math.max(0, h); q[k + 3] = 255 }
  y.putImageData(g, 0, 0); const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }, map = tex(c, true)
  return { W, H, mat: new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.5, color: warm ? new THREE.Color(1.3, 1.08, 1.02) : new THREE.Color(1.35, 1.35, 1.35), emissive: 0xffffff, emissiveMap: tex(e, true), emissiveIntensity: warm ? 1.7 : 1.15, metalness: 0.2, roughness: 0.42 }) }
}

/** Siji bedhil: group.gun = { fore: titik tangan kiwa [adoh, cedhak], muzzle }. */
export async function makeGun(id) {
  const G = GUNS[id], { W, H, mat } = await skin(id, G.warm), u = G.len / W, geos = [], V3 = () => new THREE.Vector3(), V = (x, y) => new THREE.Vector2(x - G.grip[0], G.grip[1] - y)
  const put = (g, uv) => { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const [a, b] = uv(P.getX(i) + G.grip[0], G.grip[1] - P.getY(i), P.getZ(i)); U[i * 2] = a / W; U[i * 2 + 1] = 1 - b / H } g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.clearGroups(); return g }
  /** Sisih kandele lempeng: gambare dijupuk mlebu menyang njero lempeng, dadi ora mulur dadi garis-garis. */
  const wall = (g, t) => { const P = g.attributes.position, U = g.attributes.uv, a = V3(), b = V3(), c = V3(), dip = Math.min(2 * t, 42); for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); b.cross(c).normalize(); if (Math.abs(b.z) > 0.3) continue
    for (let k = i; k < i + 3; k++) { const d = (P.getZ(k) + t) / (2 * t) * dip; U.setXY(k, U.getX(k) - b.x * d / W, U.getY(k) - b.y * d / H) } } }
  const both = (z, f) => { for (const s of z ? [1, -1] : [0]) geos.push(f().translate(0, 0, s * (z || 0))) }
  for (const q of G.parts) {
    if (q.pl) for (const roll of q.rolls || [q.roll || 0]) both(q.z, () => { const s = new THREE.Shape(q.pl.map((p) => V(...p))); for (const h of q.holes || []) s.holes.push(new THREE.Path(h.map((p) => V(...p)))); const b = Math.min(7, q.t * 0.4), g = put(new THREE.ExtrudeGeometry(s, { depth: q.t * 2 - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1, curveSegments: 1 }).translate(0, 0, b - q.t), q.box ? (x, y, z) => { const X = q.pl.map((p) => p[0]), Y = q.pl.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y); return [q.box[0] + (x - x0) / (Math.max(...X) - x0) * q.box[2], q.box[1] + (y - y0) / (Math.max(...Y) - y0) * q.box[3]] } : (x, y) => [x, y])
      if (!q.box) wall(g, q.t)
      if (roll) { const y0 = G.grip[1] - G.axis; g.translate(0, -y0, 0).rotateX(roll * Math.PI / 180).translate(0, y0, 0) } g.computeVertexNormals(); return g })
    if (q.cy) both(q.z, () => { const y0 = G.grip[1] - q.y, k = q.k || 1; const g = new THREE.LatheGeometry(q.cy.map(([x, r]) => new THREE.Vector2(r, x - G.grip[0])), 18); g.rotateZ(-Math.PI / 2).translate(0, y0, 0); return put(g, (x, y) => [x, q.y + (y - q.y) * k * 0.96]) })
    if (q.di) { const [cx, cy] = q.di, c = V(cx, cy), pr = [[0, q.t], [q.r * 0.62, q.t], [q.r * 0.7, q.t + 5], [q.r * 0.86, q.t + 5], [q.r, q.t - 6], [q.r, 6 - q.t], [q.r * 0.86, -q.t - 5], [q.r * 0.7, -q.t - 5], [q.r * 0.62, -q.t], [0, -q.t]].reverse(); geos.push(put(new THREE.LatheGeometry(pr.map(([r, z]) => new THREE.Vector2(r, z)), 24).rotateX(Math.PI / 2).translate(c.x, c.y, 0), (x, y) => [x, y])) }
    if (q.bore) { const y0 = G.grip[1] - q.y, [a, b] = q.bore, r = q.r, pr = [[r, a], [r, b - 4], [r - 4, b], [r - 9, b], [r - 11, b - 26], [0, b - 26]]; geos.push(put(new THREE.LatheGeometry(pr.map(([R, x]) => new THREE.Vector2(R, x - G.grip[0])), 20).rotateZ(-Math.PI / 2).translate(0, y0, 0), (x, y, z) => { const R = Math.hypot(y - q.y, z); return R > r - 10 && x > b - 6 ? [1040, 232] : [860, 125] })) }
  }
  const geo = mergeGeometries(geos.map((g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g })); geo.scale(u, u, u)
  const body = new THREE.Mesh(geo, mat); body.castShadow = true; const o = geo.clone(); o.deleteAttribute('uv'); o.deleteAttribute('normal'); const w = mergeVertices(o, 1e-5); w.computeVertexNormals(); const line = new THREE.Mesh(w, ink)
  const out = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.z = G.tilt * Math.PI / 180; tilt.add(body, line); out.add(tilt)
  const at = ([x, y]) => new THREE.Vector3((x - G.grip[0]) * u, (G.grip[1] - y) * u, 0); out.gun = { id, hip: G.hip, frame: tilt, fore: G.fore.map(at), muzzle: at([W - 8, G.axis]), tris: geo.attributes.position.count / 3 }; return out
}
