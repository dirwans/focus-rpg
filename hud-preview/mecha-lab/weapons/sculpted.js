/* Weapons with a real sculpted shape: free CC0 models from hud-preview/gen3d-test/weapons (credits.md there), realistic metal, no black line. One light mesh plus four pictures: color, glow, orm (G = roughness, B = metal), normal (the carving of the heavy source, in the frame of the weapon).
 * Blades: y+ = tip, x+ = edge, 0 = middle of the grip. Guns: x+ = muzzle, y+ = up. Shields: z+ = front. Metres. */
import * as THREE from 'three'
import { loadGlb } from '../opt-glb.js'
import { ART } from '../art.js'
import { folder } from './library.js'
import { electrify } from './electric.js'
import { ignite } from './fire.js'

const load = new THREE.TextureLoader()
/** The mesh alone. from = other folder (review pages). */
export async function sculpt(id, { glow = 1.15, from } = {}) {
  const at = from ? from + id : `${ART}mecha/weapons/${folder(id)}/${id}`, tex = async (f, srgb) => { const t = await load.loadAsync(`${at}-${f}.webp`); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
  const [g, map, emissiveMap, orm, normalMap] = await Promise.all([loadGlb(at + '.glb'), tex('color', true), tex('glow', true), tex('orm'), tex('normal')]); let geo; g.scene.traverse((o) => { if (o.isMesh) geo = o.geometry })
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap, emissiveIntensity: glow, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, normalMap, normalMapType: THREE.ObjectSpaceNormalMap, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m
}
/* How a gun is held, measured on the model: grip = middle of the grip, lean = how far the grip leans back (degrees), fore = left hand [far, near], hip = big ones, carried at the waist. extra = the model has no grip, so one is added. */
const HOLD = {
  gun1: { grip: [-0.262, -0.044], lean: 20, fore: [[0.13, 0.02], [0, 0.01]], muzzle: [0.52, 0.045] },
  gun32: { grip: [-0.312, -0.082], lean: 38, fore: [[0.3, -0.08], [0.08, -0.09]], muzzle: [0.57, 0.03] },
  gun42: { grip: [-0.349, -0.082], lean: 20, fore: [[0.2, -0.03], [0, -0.05]], muzzle: [0.65, 0.025] },
  gun55: { grip: [-0.02, -0.165], lean: 14, fore: [[0.42, -0.08], [0.33, -0.08]], muzzle: [0.6, 0], hip: true, extra: true },
  launcher32: { grip: [-0.483, -0.1], lean: 26, fore: [[0.2, -0.07], [0, -0.1]], muzzle: [0.7, 0.06] },
  launcher42: { grip: [-0.325, -0.143], lean: 20, fore: [[0.25, -0.14], [0, -0.13]], muzzle: [0.7, 0.02], hip: true },
  launcher55: { grip: [-0.395, -0.113], lean: 16, fore: [[0.25, -0.09], [0.05, -0.1]], muzzle: [0.72, 0] },
}
/* Axes are two-handed: the plain part of the handle, from a to b, is made longer by add; bottom = where the end of the handle goes, seen from the right hand. */
const HANDLE = { axe32: [-0.2, 0.26, 0.42, -0.56], axe42: [-0.18, 0.14, 0.34, -0.54], axe55: [-0.1, 0.48, 0.3, -0.56] }
function lengthen(g, [a, b, add, bottom]) { const P = g.attributes.position, y = (v) => v + add * THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); let lo = 9; for (let i = 0; i < P.count; i++) { P.setY(i, y(P.getY(i))); lo = Math.min(lo, P.getY(i)) } g.translate(0, bottom - lo, 0); g.computeBoundingBox(); g.computeBoundingSphere() }
/* Bows: x+ = where the arrow flies. grip = middle of the left hand, string = its two ends, all measured on the model. */
const BOW = {
  bow1: { grip: [0.02, 0.1], string: [[-0.06, 0.635], [-0.116, -0.6]], tint: 0x6ff5e0 },
  bow32: { grip: [0.054, 0], string: [[-0.19, 0.57], [-0.18, -0.56]], tint: 0xff7a2a },
  bow42: { grip: [-0.042, -0.061], string: [[-0.262, 0.685], [-0.262, -0.685]], tint: 0x59b8ff },
  bow55: { grip: [0.094, -0.122], string: [[-0.088, 0.51], [-0.088, -0.505]], tint: 0x8fc4ff },
}
/* Electric blades: from, to = the charged part of the blade (y), wide, deep = half its size there. */
const VOLT = { sword32: { from: 0.2, to: 1.05, wide: 0.032, deep: 0.02, tint: 0x18dcff } }
/* Burning blades: what the glow does, see fire.js. */
const FIRE = { sword55a: 'blood', sword55b: 'lava' }
const NOCK = 0.075 // the arrow lies on top of the fist
function strung(out, { grip: [gx, gy], string, tint }) {
  const [A, B] = string.map(([x, y]) => new THREE.Vector3(x - gx, y - gy, 0)), rest = A.clone().lerp(B, (A.y - NOCK) / (A.y - B.y)), at = new THREE.Vector3(), mat = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.7, roughness: 0.4 }), rod = (r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat); out.gun.frame.add(m); return m }, up = rod(0.0042), low = rod(0.0042)
  const arrow = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 8).rotateZ(Math.PI / 2).translate(0.4, 0, 0), new THREE.MeshStandardMaterial({ color: 0x8c93a3, metalness: 0.9, roughness: 0.35 })), tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.45).translate(0.84, 0, 0), mat); arrow.add(shaft, tip); for (const a of [0, 2.1, 4.2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.002).translate(0.08, 0.013, 0), mat); f.rotation.x = a; arrow.add(f) } out.gun.frame.add(arrow)
  const span = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()) }
  /** d = how far the string is pulled (metres); nock = where the fingers hold it. */
  out.gun.draw = (d, loaded) => { at.copy(rest); at.x -= d; span(up, A, at); span(low, B, at); arrow.visible = !!loaded; arrow.position.copy(at); return at }; out.gun.draw(0)
}
/* Towers stand on the ground next to the hero: 0 = the ground, the crystal breathes slowly. */
function standing(out, body) {
  body.geometry.computeBoundingBox(); body.position.y = -body.geometry.boundingBox.min.y; const lamp = new THREE.PointLight(0x35f2ea, 0.8, 1.6), glow = body.material.emissiveIntensity; lamp.position.y = 0.85; out.add(lamp)
  out.gun.tower = true; out.gun.update = (t) => { const a = 0.5 + 0.5 * Math.sin(t * 2.4); body.material.emissiveIntensity = glow * (0.75 + a * 0.5); lamp.intensity = 0.6 + a * 0.7 }; return out
}
export async function makeSculpted(id, how) {
  const body = await sculpt(id, how), h = HOLD[id.replace('rifle', 'gun')], frame = new THREE.Group(), out = new THREE.Group(); frame.add(body); out.add(frame); out.gun = { id, frame, tris: body.geometry.index.count / 3 }; if (id.startsWith('tower')) return standing(out, body); if (VOLT[id]) { frame.add(electrify(body, VOLT[id])); out.gun.live = true } if (FIRE[id]) { frame.add(ignite(body, FIRE[id])); out.gun.live = true } if (HANDLE[id]) { lengthen(body.geometry, HANDLE[id]); out.gun.long = true } const b = BOW[id]; if (b) { body.position.set(-b.grip[0], -b.grip[1], 0); out.gun.bow = out.gun.melee = true; strung(out, b); return out } if (!h) { out.gun.melee = true; return out }
  const [gx, gy] = h.grip, at = ([x, y]) => new THREE.Vector3(x - gx, y - gy, 0); body.position.set(-gx, -gy, 0); frame.rotation.z = h.lean * Math.PI / 180; Object.assign(out.gun, { hip: h.hip, fore: h.fore.map(at), muzzle: at(h.muzzle) })
  if (h.extra) { const g = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.12, 4, 12).scale(1.15, 1, 0.9), new THREE.MeshStandardMaterial({ color: 0x24262c, metalness: 0.5, roughness: 0.5 })); g.rotation.z = -frame.rotation.z; g.castShadow = true; frame.add(g) }
  return out
}
