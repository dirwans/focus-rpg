/* Gear with a real sculpted shape (made by TRELLIS from the set's own art, lightened by hud-preview/gen3d-test). Every set 1, 32, 42 and 55 (Ranger, Warrior, Technician) wears it on every page (?solid=0 = the built gear from before; the backups folder keeps it too).
 * A solid piece replaces all built parts of that slot, except those that `keep` holds on to. size = metres per unit [x, y, z], top = metres above the neck joint, z = metres in front of it; eye = where the art of the eyes lies on the model: [art x at the middle, art pixels per unit, art y at height 0, art pixels per unit], glow = changes to the entry of eyes.js. */
import { ART } from './art.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const ASK = new URLSearchParams(globalThis.location?.search || '').get('solid'), ON = (cls) => ASK !== '0' && (cls === 'ranger' || ASK !== null)
/** Warrior and Technician Sets 1, 32, 42 and 55 are sculpted bodies too: on every page now, the field, city and live app included. The backups folder and ?solid=0 keep the built sets. Never copy this file: import it, so that every page follows the Mecha Lab. */
const SHOP = !/\/hud-preview\/backups\//.test(globalThis.location?.pathname || ''), HERO1 = (cls, id) => ASK !== '0' && (cls === 'warrior' && ['1', '32', '42', '55', 'tyrant55'] || cls === 'technician' && ['1', '32', '42', '55'] || []).includes(id) && SHOP
/** The armor slot also holds the trunk, the shoulder balls and the upper arms; only the collar, the chest plates, the crossed blades and the spikes of the shoulders are replaced. The trunk is made slimmer, so that it stays inside the new shell. */
const armorKeep = (p) => !p.ring && !p.blade && (p.bone === 'Spine2' ? { ...p, fat: 0.86 } : p)
// lamps of the helmet: outlines in millimetres of the head part seen from the front (tools/cut-eyes.py), ears = [x, y, z, radius] of the round lamps
const RANGER32_EYES = { tint: 0x2fb0ff, eyes: [{ p: [[23, 30], [34, 35], [49, 46], [60, 58], [61, 66], [50, 57], [36, 46], [24, 38]] }, { p: [[-23, 30], [-24, 38], [-36, 46], [-50, 57], [-61, 66], [-60, 58], [-49, 46], [-34, 35]] }, { s: 0.7, p: [[0, 104], [9, 111], [11, 125], [6, 140], [-6, 140], [-11, 125], [-9, 111]] }, { s: 0.7, ear: 1, p: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [Math.cos(i * 0.628), Math.sin(i * 0.628)]) }], ears: [[92, 104, 58, 17], [-92, 104, 58, 17]] }
// Set 1: two white eyes under the brow; z = only the surface in front of this (metres). Its other lamps are marked in the red channel of the shine map (`lit`)
const RANGER1_EYES = { tint: 0xcfe4ff, dim: 0.45, z: 0.095, eyes: [{ p: [[-51, 103], [-48, 96], [-42, 89], [-34, 86.5], [-23, 88.5], [-34, 95]] }, { p: [[34, 95], [23, 88.5], [34, 86.5], [42, 89], [48, 96], [51, 103]] }], ears: [] }
// Set 42: two orange eyes under the brow and the triangle on the forehead; the other lamps are marked in the shine map like those of Set 1
const RANGER42_EYES = { tint: 0xff8418, dim: 0.7, z: 0.17, eyes: [{ p: [[12, 15], [22, 16], [34, 20], [46, 29], [54, 41], [42, 36], [30, 27], [18, 21]] }, { p: [[-12, 15], [-18, 21], [-30, 27], [-42, 36], [-54, 41], [-46, 29], [-34, 20], [-22, 16]] }, { s: 0.5, p: [[0, 34], [13, 66], [-14, 66]] }], ears: [] }
// Set 55: two cyan eye slits under the beak plate and the drop on the forehead; the other lamps are marked in the shine map
const RANGER55_EYES = { tint: 0x2fe6f0, dim: 0.7, z: 0.13, eyes: [{ p: [[28, 15], [35, 17], [41, 20], [45, 23], [53, 32], [55, 36], [57, 42], [52, 41], [44, 31], [36, 23]] }, { p: [[-28, 15], [-36, 23], [-44, 31], [-52, 41], [-57, 42], [-55, 36], [-53, 32], [-45, 23], [-41, 20], [-35, 17]] }, { s: 0.5, p: [[0, 96], [5, 102], [7, 110], [2, 124], [-2, 124], [-7, 110], [-5, 102]] }], ears: [] }
// Warrior Set 1: one amber visor (core = its own colour, so that it does not burn out to white); its other lamps (orange, small cyan ones on the belt) are marked in the shine map
const WARRIOR1_EYES = { tint: 0xff9a2a, core: [200, 80, 6, 255], dim: 0.6, z: 0.12, eyes: [{ s: 0.5, p: [[-56, 119], [-50, 113], [-40, 111], [-30, 106], [-21, 102], [-14, 96], [0, 95], [14, 96], [21, 102], [30, 107], [40, 111], [50, 114], [55, 119], [54, 109], [44, 101], [34, 95], [24, 89], [13, 79], [0, 76.5], [-13, 79], [-24, 89], [-34, 94], [-44, 99], [-54, 108]] }], ears: [] }
// Warrior Set 32: one cyan V visor (tools/cut-eyes.py); its other lamps are marked in the shine map
const WARRIOR32_EYES = { tint: 0x2fd0ff, core: [40, 150, 200, 255], dim: 0.6, z: 0.11, eyes: [{ s: 0.5, p: [[-44, 87], [-32, 78], [-9, 66], [1, 62], [10, 66], [34, 81], [47, 91], [51, 102], [49, 106], [45, 106], [30, 92], [14, 82], [0, 78], [-14, 82], [-30, 92], [-45, 106], [-49, 104]] }], ears: [] }
// Warrior Set 42: two magenta slits along the lower edge of the dragon brow; its other lamps are marked in the shine map
const WARRIOR42_EYES = { tint: 0xff5cf0, core: [225, 70, 235, 255], dim: 0.6, z: 0.14, eyes: [{ s: 0.5, p: [[16, 47], [26, 53], [38, 61.5], [49, 69.5], [45, 71], [36, 69], [25, 61], [17, 52]] }, { s: 0.5, p: [[-16, 47], [-17, 52], [-25, 61], [-36, 69], [-45, 71], [-49, 69.5], [-38, 61.5], [-26, 53]] }], ears: [] }
// Warrior Set 55: two blue eyes under the brow; its other lamps are marked in the shine map
const WARRIOR55_EYES = { tint: 0x4fb4ff, core: [60, 150, 255, 255], dim: 0.6, z: 0.155, eyes: [{ s: 0.5, p: [[21, 71], [29, 75], [40, 79.5], [48, 88], [57, 98], [58, 91], [52, 82], [45, 74], [36, 69.5], [27, 67.5], [22, 68]] }, { s: 0.5, p: [[-22, 68], [-27, 67.5], [-36, 69.5], [-45, 74], [-52, 82], [-58, 91], [-57, 98], [-48, 88], [-40, 79.5], [-29, 75], [-21, 71]] }], ears: [] }
const WARRIOR55M_EYES = { ...WARRIOR55_EYES, z: 0.15, eyes: [{ s: 0.5, p: [[22, 61], [28, 62], [34, 65], [40, 70], [46, 76.5], [52, 87], [50, 90.5], [46, 88.5], [40, 82.5], [34, 77], [28, 72.5], [22, 67]] }, { s: 0.5, p: [[-22, 67], [-28, 72.5], [-34, 77], [-40, 82.5], [-46, 88.5], [-50, 90.5], [-52, 87], [-46, 76.5], [-40, 70], [-34, 65], [-28, 62], [-22, 61]] }] } // eyes of the Meshy version
// Tyrant 55: two orange eyes in the skull mask
const TYRANT55_EYES = { tint: 0xff8a2a, core: [255, 150, 50, 255], dim: 0.6, z: 0.11, eyes: [{ s: 0.5, p: [[24, 110], [31, 107], [40, 107], [46, 109], [51, 115], [50, 122], [48, 126], [42, 123], [33, 118], [26, 115]] }, { s: 0.5, p: [[-24, 110], [-26, 115], [-33, 118], [-42, 123], [-48, 126], [-50, 122], [-51, 115], [-46, 109], [-40, 107], [-31, 107]] }], ears: [] }
// Technician Sets 1, 32, 42 and 55 (Meshy, gen3d-test/technician-*): eyes; the other lamps are marked in the shine map
const TECH_EYES = {
  1: { tint: 0x35e6ee, core: [60, 215, 225, 255], dim: 0.6, z: 0.11, eyes: [{ s: 0.5, p: [[52, 122], [55, 126], [63, 137], [70, 147], [76, 158], [75, 146], [70, 136], [62, 126]] }, { s: 0.5, p: [[-62, 126], [-70, 136], [-75, 146], [-76, 158], [-70, 147], [-63, 137], [-55, 126], [-52, 122]] }], ears: [] },
  32: { tint: 0xffc93a, core: [255, 205, 70, 255], dim: 0.6, z: 0.105, eyes: [{ s: 0.5, p: [[40, 83], [41, 90], [52, 97], [62, 106], [68, 112], [66, 106], [60, 97], [51, 86]] }, { s: 0.5, p: [[-51, 86], [-60, 97], [-66, 106], [-68, 112], [-62, 106], [-52, 97], [-41, 90], [-40, 83]] }], ears: [] },
  42: { tint: 0xff8a22, core: [255, 140, 40, 255], dim: 0.6, z: 0.09, eyes: [{ s: 0.5, p: [[22, 71], [31, 82], [42, 92], [54, 106], [66, 122], [64, 108], [56, 95], [46, 84], [34, 75]] }, { s: 0.5, p: [[-34, 75], [-46, 84], [-56, 95], [-64, 108], [-66, 122], [-54, 106], [-42, 92], [-31, 82], [-22, 71]] }], ears: [] },
  55: { tint: 0xffb030, core: [255, 185, 60, 255], dim: 0.6, z: 0.1, eyes: [{ s: 0.5, p: [[8, 67], [8, 72], [20, 82], [34, 93], [46, 101], [56, 113], [53, 101], [46, 92], [34, 86], [20, 75]] }, { s: 0.5, p: [[-20, 75], [-34, 86], [-46, 92], [-53, 101], [-56, 113], [-46, 101], [-34, 93], [-20, 82], [-8, 72], [-8, 67]] }], ears: [] },
}
const whole = (file, lamps, slots, lit, fine) => Object.fromEntries(Object.entries(slots).map(([slot, list]) => [slot, { file, lit, fine, lamps: slot === 'helmet' && lamps, parts: list.flatMap(([node, bone, from, x]) => (node.endsWith('*') ? ['Right', 'Left'] : ['']).map((side) => ({ node: node.replace('*', side[0] || ''), bone: bone.replace('*', side), from: from.replace('*', side), side, ...x, ...(x?.b && { b: x.b.replace('*', side) }), ...(x?.toe && { toe: x.toe.replace('*', side) }) }))) }]))
/** Parts of a whole body per slot, the same for every set cut that way. */
const BODY_CUT = {
  helmet: [['head', 'Head', 'Head']],
  armor: [['chest', 'Spine2', 'Neck'], ['core', 'Spine', 'Spine'], ['pad*', '*Shoulder', '*Arm'], ['uarm*', '*Arm', '*Arm', { b: '*ForeArm' }]],
  gloves: [['fore*', '*ForeArm', '*ForeArm', { b: '*Hand' }], ['palm*', '*Hand', '*Hand', { hand: [] }], ...[0, 1, 2, 3, 4].flatMap((f) => [0, 1, 2].map((n) => [`digit${f}${n}*`, '*Hand', '*Hand', { hand: [f, n] }]))],
  pants: [['pelvis', 'Hips', 'Hips'], ['skirt*', 'Hips', '*UpLeg', { swing: { k: 0.6, follow: true, clear: [0.14, 0.1] } }], ['thigh*', '*UpLeg', '*UpLeg', { b: '*Leg' }]],
  boots: [['shin*', '*Leg', '*Leg', { b: '*Foot' }], ['foot*', '*Foot', '*Foot', { toe: '*ToeBase' }]],
}
/** The sculpted Set 32; LIST keeps the older helmet and armor that the field shows with ?solid=1. */
const WARRIOR32 = whole('mecha/solid/warrior32', WARRIOR32_EYES, BODY_CUT, true), WARRIOR42 = whole('mecha/solid/warrior42', WARRIOR42_EYES, BODY_CUT, true), MESHY = !/[?&]tripo\b/.test(globalThis.location?.search || ''), WARRIOR55 = whole('mecha/solid/' + (MESHY ? 'warrior55m' : 'warrior55'), MESHY ? WARRIOR55M_EYES : WARRIOR55_EYES, BODY_CUT, true, MESHY) // Set 55 is the Meshy version (gen3d-test/warrior-55m, approved 2026-12-26); ?tripo = the earlier Tripo version
// Tyrant 55: the dark red set of the Warrior (gen3d-test/warrior-tyrant55); its other lamps are marked in the shine map
const TYRANT55 = whole('mecha/solid/warriortyrant55', TYRANT55_EYES, { ...BODY_CUT, pants: BODY_CUT.pants.map((q) => q[0] === 'skirt*' ? [...q.slice(0, 3), { swing: { ...q[3].swing, k: 1 } }] : q) }, true, true) // its broad thighs need more swing of the hip plates
const LIST = { warrior: { 1: whole('mecha/solid/warrior1', WARRIOR1_EYES, BODY_CUT, true), 32: {
  helmet: { file: 'mecha/solid/warrior32-helmet', bone: 'Head', from: 'Neck', size: [0.283, 0.325, 0.29], top: 0.3, z: 0.02, eye: [380, 185, 163, 300], glow: { lift: 0.008 } },
  // pieces = meshes of one file, each on its own bone; at = metres from the joint `from` to the middle of the piece (body: to the zero point of the file); keep = built parts that stay
  armor: { file: 'mecha/solid/warrior32-armor', keep: armorKeep, pieces: [
    { node: 'body', bone: 'Spine2', from: 'Neck', size: [1, 0.68, 0.9], at: [0, -0.135, -0.022], rot: [5, 0, 0] },
    { node: 'right', bone: 'RightShoulder', from: 'RightArm', size: [0.85, 0.85, 0.85], at: [-0.1, -0.03, 0.02] },
    { node: 'left', bone: 'LeftShoulder', from: 'LeftArm', size: [0.85, 0.85, 0.85], at: [0.1, -0.03, 0.02] } ] },
} },
/* Ranger 1, 32, 42 and 55 (and Warrior 1): one full body cut at its creases (hud-preview/gen3d-test/tools/cut-*). Every part of the set is in one file with one picture and one normal map; each slot takes its own meshes.
 * A part lies in its own frame: zero = its joint, y = against the bone, z = front, metres. b = the next joint, toe = a foot, swing = hinge like the old hip plates. */
ranger: { 1: whole('mecha/solid/ranger1', RANGER1_EYES, BODY_CUT, true), 32: whole('mecha/solid/ranger32', RANGER32_EYES, BODY_CUT), 42: whole('mecha/solid/ranger42', RANGER42_EYES, BODY_CUT, true), 55: whole('mecha/solid/ranger55', RANGER55_EYES, BODY_CUT, true) } }
/* Hands cut from the same body: they ride on the hand of hand3d.js (same grip, same curling), with shorter fingers. LEN, THUMB = metres per joint, the same numbers as in tools/cut-fit.py; half = half the thickness of a finger. */
const HOLD = { y: 0.076, z: 0.043, r: 0.021 } // as in hand3d.js, which cannot be imported here (it needs gear3d.js, which needs this file)
const LEN = [0.054, 0.046, 0.04], SC = [0.95, 1, 0.97, 0.84], half = 0.018, P3 = (x, y, z) => new THREE.Vector3(x, y, z)
const T0 = P3(0.05, 0.012, 0.014), OPEN = [T0, P3(0.082, 0.045, 0.034), P3(0.09, 0.075, 0.04), P3(0.092, 0.121, 0.038)], GRIP = [T0, P3(0.068, 0.031, 0.057), P3(0.064, 0.052, 0.081), P3(0.036, 0.085, 0.099)]
const curl = (k, s) => { let y = k, z = 0, last = 0; return LEN.map((L) => { const a = HOLD.y - y, b = HOLD.z - z, d = Math.hypot(a, b); let t = Math.atan2(b, a); if (t < last - 1) t += Math.PI * 2; t = Math.min(last + 1.95, Math.max(last, t - Math.asin(Math.min(1, (HOLD.r + half) / d)))); y += Math.cos(t) * L * s; z += Math.sin(t) * L * s; const turn = t - last; last = t; return turn }) }
/** Where a piece of the hand hangs: [] = palm, [finger, joint], finger 4 = thumb. */
export const seat = (h, [f, n]) => f === undefined ? h.root : f === 4 ? h.thumb[n] : h.fingers[f].J[n]
/** Get a hand of hand3d.js ready for a second set of pieces; h.wear(true) = those are worn, false = the built ones again. */
export function skinnable(h) {
  const kids = h.root.children.filter((o) => o.isGroup), own = []; h.root.traverse((o) => { if (o.isMesh) own.push(o) }); h.thumb = kids.slice(-3); const set0 = h.set, side = Math.sign(h.fingers[0].J[0].position.x), was = h.fingers.map((f) => ({ grip: f.grip, y: f.J.map((j) => j.position.y) })), now = h.fingers.map((f, i) => ({ grip: curl(f.J[0].position.y, SC[i]), y: [f.J[0].position.y, LEN[0] * SC[i], LEN[1] * SC[i]] })), M = new THREE.Matrix4(), S = P3(side, 1, 1); let on = false
  h.wear = (v) => { if (v) for (const m of own) m.visible = false; else for (const m of own) if (!h.plates.includes(m)) m.visible = true; if (v === on) return; on = v; h.fingers.forEach((f, i) => { const q = (v ? now : was)[i]; f.grip = q.grip; f.J.forEach((j, n) => { j.position.y = q.y[n] }) }) }
  h.set = (c, tight, each) => { set0(c, tight, each); if (!on) return
    const t = Math.min(1, c * 0.9 + (c >= 1 ? 0.1 : 0)), Q = OPEN.map((o, i) => o.clone().lerp(GRIP[i], t).multiply(S)); if (tight) for (const i of [2, 3]) Q[i].z -= 0.014 * t
    h.thumb.forEach((g, i) => { const y = Q[i + 1].clone().sub(Q[i]).normalize(), z = P3(0, HOLD.y, HOLD.z).sub(Q[i]).setX(0).lerp(P3(-side, 0, 0.3), 1 - t); z.addScaledVector(y, -z.dot(y)).normalize(); g.position.copy(Q[i]); g.quaternion.setFromRotationMatrix(M.makeBasis(P3(0, 0, 0).crossVectors(y, z), y, z)) }) }
}
/** Where the right hand holds a rifle in the clip 'Firing Rifle' (metres from the chest bone), for armor wider than the soldier the clip was made with: the stock lies on the shoulder and the forearm stays out of the chest. */
const RIFLE = { ranger: { 1: [-0.177, -0.085, 0.245], 32: [-0.177, -0.085, 0.245], 42: [-0.177, -0.085, 0.245], 55: [-0.215, -0.085, 0.245] } }
export const rifleOf = (cls, on) => ON(cls) && RIFLE[cls]?.[on.armor] || null
/** Place of the arm joints: the sculpted Set 42 is as wide as Set 32, not as wide as the built armor of Set 42; Set 55 is broader. */
export const shoulderOf = (cls, id, was) => HERO1(cls, id) && cls === 'warrior' && { 42: 1.38, 55: 1.66, tyrant55: 1.66 }[id] || was
/** Does this set (or, without gloves, the bare body) bring its own hands? */
export const handsOf = (cls, id) => !id ? !!bareSolid(cls)?.gloves : HERO1(cls, id) || ON(cls) && cls === 'ranger' && ['1', '32', '42', '55'].includes(id)
const TECH = Object.fromEntries(Object.entries(TECH_EYES).map(([id, eyes]) => [id, whole('mecha/solid/technician' + id, eyes, BODY_CUT, true, true)]))
export const solidOf = (cls, id) => cls === 'technician' ? (HERO1(cls, id) ? TECH[id] : undefined) : HERO1(cls, id) && id === '32' ? WARRIOR32 : HERO1(cls, id) && id === '42' ? WARRIOR42 : HERO1(cls, id) && id === '55' ? WARRIOR55 : HERO1(cls, id) && id === 'tyrant55' ? TYRANT55 : HERO1(cls, id) || ON(cls) && !(cls === 'warrior' && id === '1') ? LIST[cls]?.[id] : undefined

/** -> { pieces: [{ geo in body space, bone }], src of the picture, front = only for a helmet: the same surface with the UV of the set's front art, for the eyes } */
/** Surface of the helmet with its front view (millimetres + 500) as UV, and small boxes where the round lamps sit; both in body space, for eyes.js. */
function lampsOf(q, g, joint) {
  const p = q.parts[0], M = place(p, joint), front = g[p.node].clone(), P = front.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) + 0.5; uv[i * 2 + 1] = 0.5 - P.getY(i) } front.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const I = front.index.array, N = front.attributes.normal, face = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.every((v) => P.getZ(v) > (q.lamps.z || 0.11) && N.getZ(v) > 0)) face.push(...t) } front.setIndex(face) // only the face, not through the head
  const plain = new THREE.DataTexture(new Uint8Array(q.lamps.core || [90, 190, 235, 255]), 1, 1); plain.needsUpdate = true
  return { front: front.applyMatrix4(M), lamps: { def: { ...q.lamps, eyes: q.lamps.eyes.map((e) => ({ ...e, p: e.ear ? e.p : e.p.map(([x, y]) => [x + 500, 500 - y]) })) }, sheet: { W: 1000, H: 1000, mat: { map: plain } }, ears: q.lamps.ears.map(([x, y, z, r]) => new THREE.BoxGeometry(0.004, r / 500, r / 500).translate(x / 1000, y / 1000, z / 1000).applyMatrix4(M)) } }
}
/* Versions of a whole body: '' = full, '-low' = 12,000 triangles with smaller pictures (graphics Low), '-far' = 8,000 triangles with the pictures of -low (other players far away). */
export const FULL = '', LOW = '-low', FAR = '-far'
/** The version that fits the graphics setting now. */
export const wanted = () => { let g = globalThis.COMBAT3D?.gfx || new URLSearchParams(globalThis.location?.search || '').get('gfx'); if (!g) try { g = localStorage.getItem('focus-rpg-gfx') } catch {} return g === 'low' ? LOW : FULL }
const files = {}, load = (f) => files[f] ||= unpack(f).catch((e) => { delete files[f]; throw e }), pics = (f, v) => { const p = ART + f + (v && LOW); return { src: p + '.webp', normal: p + '-normal.webp', orm: p + '-orm.webp' } }
/** .geo, written by hud-preview/gen3d-test/tools/cut-bake.py: gzip with a list of the pieces, then their numbers as differences, low and high bytes apart. -> { name: geometry } */
async function unpack(f) {
  const r = await fetch(ART + f + '.geo'); if (!r.ok) throw new Error(f + '.geo ' + r.status)
  const D = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n0 = new DataView(D.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + n0))), out = {}; let o = 4 + n0
  const words = (n) => { const a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = D[o + i] | D[o + n + i] << 8; o += n * 2; return a }, sums = (n) => { const a = words(n); let s = 0; for (let i = 0; i < n; i++) a[i] = s += a[i] >> 1 ^ -(a[i] & 1); return a }
  for (const [name, n, m, x, y, z, step, bare] of head) {
    const P = new Float32Array(n * 3), U = new Float32Array(n * 2), N = new Float32Array(n * 3), I = new Uint16Array(m), g = new THREE.BufferGeometry()
    ;[x, y, z].forEach((lo, k) => { const a = sums(n); for (let i = 0; i < n; i++) P[i * 3 + k] = lo + a[i] * step }); for (let k = 0; k < 2; k++) { const a = sums(n); for (let i = 0; i < n; i++) U[i * 2 + k] = a[i] / 65535 }
    for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < n; i++) { s = s + D[o + i] << 24 >> 24; N[i * 3 + k] = s / 127 } o += n }
    const T = words(m); let top = 0; for (let i = 0; i < m; i++) { const v = top - T[i]; I[i] = v; if (v === top) top++ }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.normalizeNormals(); if (bare) g.userData.bare = bare; out[name] = g
  }
  return out
}
/** The same pieces in another version, for changing the graphics setting while playing. */
export const again = async (q, v) => { const g = await load(q.file + v); return { ...pics(q.file, v), lit: q.lit, geo: (name) => g[name].clone() } }
function place(p, joint) { const a = joint(p.from), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1); if (p.b) Y.copy(a).sub(joint(p.b)).normalize(); if (p.toe) { Z.copy(joint(p.toe)).sub(a).setY(0).normalize(); Z.x *= 0.3; Z.normalize() } Z.addScaledVector(Y, -Z.dot(Y)).normalize(); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z).setPosition(a) }
export async function solid(q, joint, art, v = FULL) {
  if (q.parts) { const g = await load(q.file + v); return { ...pics(q.file, v), lit: q.lit, pieces: q.parts.map((p) => ({ geo: g[p.node].clone(), bone: p.bone, at: p.hand ? null : place(p, joint), swing: p.swing, side: p.side, name: p.node, hand: p.hand })), ...(q.lamps && lampsOf(q, g, joint)) } }
  const g = await new GLTFLoader().loadAsync(ART + q.file + '.glb'), src = ART + q.file + '.webp', all = []; g.scene.traverse((o) => { if (o.isMesh) all.push(o) })
  if (q.pieces) return { src, pieces: q.pieces.map((p) => { const geo = all.find((o) => o.name === p.node).geometry, o = joint(p.from), M = new THREE.Matrix4().makeTranslation(o.x + p.at[0], o.y + p.at[1], o.z + p.at[2]); geo.computeBoundingBox()
    if (p.rot) M.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot.map((d) => d * Math.PI / 180)))); M.multiply(new THREE.Matrix4().makeScale(...p.size))
    if (p.node !== 'body') { const c = geo.boundingBox.getCenter(new THREE.Vector3()); M.multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)) } return { geo: geo.applyMatrix4(M), bone: p.bone } }) }
  const src3 = all[0].geometry; src3.computeBoundingBox(); const front = src3.clone(), P = src3.attributes.position, uv = new Float32Array(P.count * 2)
  for (let i = 0; i < P.count; i++) { uv[i * 2] = (q.eye[0] + P.getX(i) * q.eye[1]) / art.W; uv[i * 2 + 1] = (q.eye[2] - P.getY(i) * q.eye[3]) / art.H } front.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const I = src3.index.array, N = src3.attributes.normal, keep = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.every((v) => P.getZ(v) > 0.1 && N.getZ(v) > 0.15)) keep.push(...t) } front.setIndex(keep) // the eyes are only on the face, not through the back of the head
  const o = joint(q.from), M = new THREE.Matrix4().makeTranslation(o.x, o.y + q.top - src3.boundingBox.max.y * q.size[1], o.z + q.z).multiply(new THREE.Matrix4().makeScale(...q.size))
  return { pieces: [{ geo: src3.applyMatrix4(M), bone: q.bone }], front: front.applyMatrix4(M), src }
}

/** Bare Ranger with the narrow waist of the new set 32 (art pixels; the middle of the body is x = 391). Only the trunk between chest and hips changes, every other set keeps its own waist. */
const slim = (y) => { const t = Math.min(1, Math.max(0, (y - 405) / 50)) * Math.min(1, Math.max(0, (612 - y) / 60)); return 1 - 0.24 * t * t * (3 - 2 * t) }
const slimBare = (cls, def) => !ON(cls) || cls !== 'ranger' ? def : { ...def, parts: def.parts.map((q) => {
  if (q.bone !== 'Spine' || !q.loft?.poly) return q
  const P = q.loft.poly, out = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return Array.from({ length: 6 }, (_, k) => [a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6]) }).map(([x, y]) => [391 + (x - 391) * slim(y), y])
  return { ...q, loft: { ...q.loft, poly: out } }
}) }
/* Sculpted bare bodies of the Warrior and the Ranger (gen3d-test/bare-warrior, bare-ranger): shown for every slot without gear. The round plate on the hip stays on the belt and does not swing. The Technician keeps his own body and only gets the clawed feet of the Ranger, in his darker steel.
 * Only where SHOP holds: the field and the city keep the earlier bare bodies until the owner approves these there. */
const BARE_CUT = { ...BODY_CUT, pants: BODY_CUT.pants.map((q) => q[0] === 'skirt*' ? q.slice(0, 3) : q) }, BARE = { warrior: whole('mecha/solid/warrior0', false, BARE_CUT, true, true), ranger: Object.fromEntries(Object.entries(whole('mecha/solid/ranger0', false, BARE_CUT, true, true)).map(([slot, q]) => [slot, { ...q, tone: [0.78, 0.78, 0.79] }])),
  technician: { boots: { ...whole('mecha/solid/ranger0', false, { boots: BODY_CUT.boots.slice(1) }, true, true).boots, tone: [0.4, 0.38, 0.355], keep: (p) => !p.toe && (p.pin && p.bone === '*Foot' && p.at?.[0] ? { ...p, at: [p.at[0] + Math.sign(p.at[0]) * 3, p.at[1], p.at[2]] } : p) } } }
const bareSolid = (cls) => SHOP && ASK !== '0' && BARE[cls]
export const bareOf = (cls, def) => bareSolid(cls) ? { ...def, solid: BARE[cls] } : slimBare(cls, def)
