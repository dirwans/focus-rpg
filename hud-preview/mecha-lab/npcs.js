/* Warga (NPC) Arctron 3D. Formate padha kabeh: siji berkas npc-<id>.js, gambare mecha/npc/<sheet>_front|side|back.webp (digawe make-npc-art.py), balungan lan gerakan nunut mecha.js.
 * Saben NPC duwe awak lan rai dhewe, ora nunut Warrior/Ranger/Technician. */
import * as THREE from 'three'
import { ART } from '../../src/chars/mecha/art.js'
import { BODY } from '../../src/chars/mecha/bare.js'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { ink, pace } from '../../src/chars/mecha/gear3d.js'
import craft from './npc-craft.js'
import guild from './npc-guild.js'
import premium from './npc-premium.js'
import quest from './npc-quest.js'
import weapon from './npc-weapon.js'
import enchant from './npc-enchant.js'
import warehouse from './npc-warehouse.js'
import auction from './npc-auction.js'
import eminence from './npc-eminence.js'
import armor from './npc-armor.js'
import potion from './npc-potion.js'
import mining from './npc-mining.js'
import { SHAPES, outward, project, solidMaterial } from './npc-solids.js'

const REF = '/ref/Arctron/NPC Arctron Char/'
const npc = (id, name, sheet, def) => ({ id, name, ref: sheet && REF + sheet + '.jpg', def: def && { name, height: 1, axis: 540, scale: 0.001366, U: 1, src: ['front', 'back', 'side'].map((k) => `${ART}mecha/npc/${sheet}_${k}.webp`), ...def } })
/** Kabeh NPC kutha; sing durung duwe `def` durung digawe 3D. */
export const NPCS = [
  npc('craft', 'Craft Master', 'craft-master', craft), npc('guild', 'Guild Manager', 'guild-manager', guild), npc('premium', 'Premium Shop', 'premium-shop', premium), npc('quest', 'Quest Manager', 'quest-manager', quest),
  npc('weapon', 'Weapon Master', 'weapon-master', weapon), npc('armor', 'Armor Master', 'armor-master', armor), npc('potion', 'Potion Merchant', 'potion-merchant', potion), npc('mining', 'Mining Supplier', 'mining-supplier', mining), npc('enchant', 'Enchantment Master', 'enchantment-master', enchant), npc('warehouse', 'Warehouse Keeper', 'warehouse-keeper', warehouse), npc('auction', 'Auction Manager', 'auction-manager', auction), npc('eminence', 'Eminence QM', 'eminence-qm', eminence)]
export const BUILT = NPCS.filter((n) => n.def)
/** Dipanggil SADURUNGE mecha(): awak NPC mlebu dhaptar awak. */
export const register = () => { for (const n of BUILT) BODY[n.id] = n.def; return BUILT.map((n) => n.id) }

/** Bagean sing ora ana ing gear3d (selang, pipa): p = titik [x, y, z] piksel gambar, z saka sumbu awak; ribs = gelang saben sakmene piksel. */
function hose({ p, r, ribs = 0, open, lit }, at) {
  const c = new THREE.CatmullRomCurve3(p.map(at)), k = 0.001366, L = c.getLength() / k, n = Math.max(8, Math.round(L / 9)), g = new THREE.TubeGeometry(c, n, r * k, 12), P = g.attributes.position
  if (ribs) for (let i = 0; i <= n; i++) if (Math.round(i / n * L / ribs * 2) % 2) { const o = c.getPointAt(i / n); for (let j = 0; j <= 12; j++) { const a = i * 13 + j, v = new THREE.Vector3().fromBufferAttribute(P, a).sub(o).multiplyScalar(lit ? 1.16 : 1.22).add(o); P.setXYZ(a, v.x, v.y, v.z) } } else if (lit) { const o = c.getPointAt(i / n); for (let j = 0; j <= 12; j++) { const a = i * 13 + j, v = new THREE.Vector3().fromBufferAttribute(P, a).sub(o).multiplyScalar(0.8).add(o); P.setXYZ(a, v.x, v.y, v.z) } }
  g.computeVertexNormals(); const out = [g]; if (lit) return [g, new THREE.TubeGeometry(c, n, r * k, 12)]; for (const [u, s] of open === undefined ? [[0, -1], [1, 1]] : [[open, open ? 1 : -1]]) { const d = new THREE.CircleGeometry(r * k, 12), t = c.getTangentAt(u).multiplyScalar(s); d.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)); d.translate(...c.getPointAt(u).addScaledVector(t, open === undefined ? 0 : 0.0005)); out.push(d) } return out
}
/** Lempeng kandel (sirip, rok wesi, tutup pundhak). view = gambar sing ditempel; p = garis pinggir ing gambar kuwi; O = titik poros ing gambar; at = [x, y, z] poros ing gambar ngarep.
 *  view 'side' = lempeng madhep nyamping, liyane madhep ngarep. long = [arah x, arah y] dawane sing mlengos. */
function slab({ view = 'front', p, O, t = 14, bevel = 5, rot = [0, 0, 0], shift = 0, long = [1, 1] }) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x - O[0], O[1] - y))), { depth: t, bevelEnabled: true, bevelThickness: t * 0.4, bevelSize: 0.5, bevelOffset: -bevel, bevelSegments: 1, steps: 1 }).translate(0, 0, -t / 2), P = g.attributes.position, U = g.attributes.uv
  for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + O[0] + shift) / 1500, (O[1] - P.getY(i)) / 1404); g.scale(long[0], long[1], 1)
  if (view === 'side') g.rotateY(-Math.PI / 2); const d = Math.PI / 180; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0] * d, rot[1] * d, rot[2] * d, 'YXZ'))); g.computeVertexNormals(); return g
}
const flip = (g) => { g.scale(-1, 1, 1); if (g.index) g.setIndex(null); for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize, A = a.array; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const x = A[(i + 1) * n + c]; A[(i + 1) * n + c] = A[(i + 2) * n + c]; A[(i + 2) * n + c] = x } } g.computeVertexNormals(); return g }
const outline = (g) => { const q = g.clone(); for (const k of ['uv', 'normal']) q.deleteAttribute(k); const m = mergeVertices(q, 1e-5); m.computeVertexNormals(); return m }
const STEEL = new THREE.MeshStandardMaterial({ color: 0x5b4c42, metalness: 0.55, roughness: 0.48 }), SOOT = new THREE.MeshBasicMaterial({ color: 0x080605 })
const neon = {}
/** Sawise awake dadi: tambah selang lan pasang tangan. */
export async function finish(M, id) { let w8 // tanpa pace.rest kabeh rampung langsung, ora ana jedhane
  const def = BODY[id], w = M.bare[id]; if (!w?.slots || w.done) return; w.done = true; const steel = def.steel ? STEEL.clone() : STEEL; if (def.steel) steel.color.set(def.steel); const edge = steel.clone(); if (def.edge) edge.color.set(def.edge); const B = M.sk[id + 0].bind, joint = (n) => new THREE.Vector3().setFromMatrixPosition(B[n])
  for (const q of def.slabs || []) for (const d of q.mid ? [''] : ['Right', 'Left']) { if (w8 = pace.rest?.()) await w8; const bone = q.bone.replace('*', d), [ox, oy] = q.from || [def.at.C, def.at.N], a = joint(q.a ? q.a.replace('*', d) : 'Neck'), k = def.scale, holder = new THREE.Group(); holder.applyMatrix4(B[bone].clone().invert())
    const g = slab(q).translate(q.at[0] - ox, oy - q.at[1], q.at[2]).scale(k, k, k); if (d === 'Left') flip(g); g.translate(a.x, a.y, a.z); const m = new THREE.Mesh(g, [w.mats[{ front: 0, back: 1, side: 2 }[q.view || 'front']], q.edge ? Object.assign(edge.clone(), { color: new THREE.Color(q.edge) }) : edge]); m.castShadow = m.receiveShadow = true; m.add(new THREE.Mesh(outline(g), ink)); holder.add(m); M.bones[bone].add(holder); w.slots[q.slot || 'armor'].push(holder); holder.visible = M.cls === id }
  // wujud saka npc-solids.js: { shape, ...ukuran, bone, a, from, mat: 'art' | 'edge' | 'steel' | jeneng bahan, crease }
  for (const q of def.solids || []) for (const d of q.mid ? [''] : ['Right', 'Left']) { if (w8 = pace.rest?.()) await w8; const bone = q.bone.replace('*', d), [ox, oy] = q.from || [def.at.C, def.at.N], a = joint(q.a ? q.a.replace('*', d) : 'Neck'), k = def.scale, holder = new THREE.Group(), art = !q.mat || q.mat === 'art', clear = q.mat === 'glass'; holder.applyMatrix4(B[bone].clone().invert())
    let g = outward(SHAPES[q.shape](q)); if (art) g = project(g, { ...def.skin, ...q.skin }); g.translate(-ox, oy, 0).scale(k, k, k); if (d === 'Left') flip(g); g.translate(a.x, a.y, a.z); g.computeVertexNormals(); if (q.crease !== 0) g = toCreasedNormals(g, q.crease ?? 0.5)
    const m = new THREE.Mesh(g, art ? w.mats : q.mat === 'edge' ? edge : q.mat === 'steel' ? steel : solidMaterial(q.mat)); m.castShadow = !clear; m.receiveShadow = !clear; if (clear) m.renderOrder = 2; if (!clear && !q.plain) m.add(new THREE.Mesh(outline(g), ink)); holder.add(m); M.bones[bone].add(holder); w.slots[q.slot || 'armor'].push(holder); holder.visible = M.cls === id }
  for (const h of def.hoses || []) for (const d of h.mid ? [''] : ['Right', 'Left']) { if (w8 = pace.rest?.()) await w8; const s = d === 'Left' ? -1 : 1, bone = h.bone.replace('*', d), [ox, oy] = h.from || [def.at.C, def.at.N], a = joint(h.a ? h.a.replace('*', d) : 'Neck'), at = ([x, y, z]) => new THREE.Vector3(a.x + (x - ox) * s * def.scale, a.y - (y - oy) * def.scale, a.z + z * def.scale), holder = new THREE.Group(); holder.applyMatrix4(B[bone].clone().invert())
    hose(h, at).forEach((g, i) => { const m = new THREE.Mesh(g, i && h.lit ? (neon[h.lit] ||= new THREE.MeshStandardMaterial({ color: 0x160a26, emissive: h.lit, emissiveIntensity: 1.1, roughness: 0.4 })) : i && h.open !== undefined ? SOOT : steel); m.castShadow = m.receiveShadow = true; if (!i) m.add(new THREE.Mesh(g, ink)); holder.add(m) }); M.bones[bone].add(holder); w.slots[h.slot || 'armor'].push(holder); holder.visible = M.cls === id }
}
const paint = {}
/** Punggung tangan melu cete NPC (tangan bawaan mung wesi peteng). */
export function hands(M) { const c = BODY[M.cls]?.plate; if (!c) return; paint[c] ||= new THREE.MeshStandardMaterial({ color: c, metalness: 0.35, roughness: 0.5 }); for (const d in M.hands) { const m = M.hands[d].plates[0]; m.visible = true; m.material = paint[c] } }
const Z = new THREE.Vector3(0, 0, 1), Q = () => new THREE.Quaternion()
/** Awak amba: lengen dibukak metu (radian) ben ora nyenggol awak lan pupu. Dipanggil sawise M.pose(). */
const last = {}
export function clear(M) {
  // mixer ora nulis maneh balung sing ora obah (Stand), dadi bukaan frame wingi kudu dibalekake dhisik; yen ora, numpuk terus
  for (const n of ['LeftArm', 'RightArm']) { const q = M.bones[n].quaternion, l = last[n]; if (l && q.equals(l.out)) q.copy(l.base); last[n] = { base: q.clone(), out: q.clone() } }
  M.hero.updateMatrixWorld(true); const k = BODY[M.cls]?.spread?.[M.now] ?? BODY[M.cls]?.spread?.all; if (!k) return; const ax = Z.clone().applyQuaternion(M.hero.quaternion)
  for (const [n, s] of [['LeftArm', 1], ['RightArm', -1]]) { const b = M.bones[n], w = b.parent.getWorldQuaternion(Q()); b.quaternion.premultiply(w.clone().invert().multiply(Q().setFromAxisAngle(ax, s * k)).multiply(w)); last[n].out.copy(b.quaternion) }
  M.hero.updateMatrixWorld(true)
}
