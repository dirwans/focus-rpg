/* Celestra gear: hard plates (made by gen3d-test/celestra-sentinel-1/tools; breastplate and shoulder plates by celestra-sentinel-1b/tools; Sentinel 32, 42 and 55 by celestra-sentinel-32/tools) hang on the bones of the body; everything soft (shorts, sleeves, gloves)
 * is a second skin made from the body itself, so it is tight and bends exactly as the body does. Every slot can be put on and taken off. */
import * as THREE from 'three'
import { outline } from '../celestra.js'
import { cloth as panels } from './cloth.js'
import { holo } from './holo.js'
import { collar } from './collar.js'
import { blades } from './blades.js'
import { fan } from './skirt.js'
import { charms } from './charms.js'
import { gate } from './gate.js'
import { gate55 } from './gate55.js'
import { fx, loadRing } from './arcanist55-fx.js'
import { plates, rims, holoSkirt } from './arcanist55-skirt.js'
import { ASSET_BASE } from '../../config.js'

const GEAR = ASSET_BASE + 'celestra/gear/', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ss = THREE.MathUtils.smoothstep
export const SLOTS = ['helmet', 'armor', 'gloves', 'pants', 'boots']
const SLOT = { tiara: 'helmet', lining: 'armor', chest: 'armor', belt: 'armor', dome: 'armor', lame: 'armor', guard: 'gloves', back: 'gloves', hips: 'pants', boot: 'boots', scales: 'armor', wing: 'armor', shorts: 'pants', groin: 'pants', knee: 'boots', greave: 'boots', shoe: 'boots', strap: 'pants', tail: 'pants', cord: 'helmet', belt00: 'armor', visor: 'helmet', flank: 'pants', bladeF: 'pants', bladeS: 'pants', bladeB: 'pants' }
/** The sleeve keeps the full thickness of the arm, so the muscles stay; it only sinks under the shoulder dome (top, outer side) and a little under the forearm guard. */
const sleeve = (r) => r.arm < -0.5 ? -0.004 : 0.0016 - 0.009 * (1 - ss(r.arm, 0.22, 0.52)) * ss(r.out, 0.0, 0.7) - 0.0025 * ss(r.arm, 0.9, 1.04) * (1 - ss(r.arm, 1.26, 1.36))
/** Sets of loose plates (S32, S42, S55): close cloth from the shoulders to the belt line, sleeves, gloves and stockings up to the knee plates, in the dark color of the set. */
const cloth = (dark, trim, glove) => [
  { slot: 'pants', color: 0x0d0e12, trim: 0x23252c, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .876, 1.262 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.876, 1.262 - r.y)) },
  { slot: 'armor', color: dark, trim, rough: 0.8, off: sleeve, glsl: 'arm < -.5 ? min(min(p.y - 1.34, 1.605 - p.y), abs(p.x) - .088) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.34, 1.605 - r.y, Math.abs(r.x) - 0.088) : 1.42 - r.arm) },
  { slot: 'gloves', color: glove, trim, rough: 0.7, off: 0.0014, glsl: 'arm - 1.4', on: (r) => r.arm - 1.4 },
  { slot: 'boots', color: dark, trim, rough: 0.8, off: 0.0016, glsl: 'arm > -.5 ? -1. : min(p.y - .075, .742 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.075, 0.742 - r.y)) }]
/** Second skins. on(r): r = place in the rest pose { x (outwards), y, z, arm (0 shoulder, 1 elbow, 2 wrist; -1 not on an arm) } > 0 where the cloth is. */
const SOFT = {
  sentinel32: cloth(0x12181b, 0x26343a, 0x15171a), sentinel42: cloth(0x141a38, 0x2a3566, 0x141a38), sentinel55: cloth(0x2c1c14, 0x4a3020, 0x3a241a),
  pathfinder1: [ // tight black shorts, blue-grey sleeves and brown gloves under the vest and guards
    { slot: 'pants', color: 0x0d0e12, trim: 0x23252c, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .912, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.912, 1.165 - r.y)) },
    { slot: 'armor', color: 0x2f3b4a, trim: 0x1c232d, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < -.5 ? min(p.y - 1.15, max(1.47 - p.y, min(1.54 - p.y, abs(p.x) - .09))) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.15, Math.max(1.47 - r.y, Math.min(1.54 - r.y, Math.abs(r.x) - 0.09))) : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x3a2318, trim: 0x24140d, rough: 0.7, off: 0.0014, glsl: 'arm - 1.4', on: (r) => r.arm - 1.4 }],
  pathfinder32: [ // the same, dark green sleeves and black gloves
    { slot: 'pants', color: 0x0d0e12, trim: 0x23252c, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .912, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.912, 1.165 - r.y)) },
    { slot: 'armor', color: 0x14281f, trim: 0x0d1a14, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < -.999 ? min(p.y - 1.15, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.15, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x17191a, trim: 0x0c0d0e, rough: 0.7, off: 0.0014, glsl: 'arm - 1.4', on: (r) => r.arm - 1.4 }],
  pathfinder42: [ // dark violet body suit with a high collar, short tight shorts, gloves and over-knee socks under the loose plates
    { slot: 'pants', color: 0x0d0c13, trim: 0x2a2438, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .83, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.83, 1.165 - r.y)) },
    { slot: 'pants', color: 0x7c46c4, trim: 0x7c46c4, rough: 0.45, off: 0.0034, glsl: 'arm > -.5 || abs(p.x) < .085 ? -1. : min(.0045 - abs(p.z + .018 - (p.y - .98) * .12), min(p.y - .845, 1.12 - p.y))', on: (r) => (r.arm > -0.5 || Math.abs(r.x) < 0.085 ? -1 : Math.min(0.0045 - Math.abs(r.z + 0.018 - (r.y - 0.98) * 0.12), r.y - 0.845, 1.12 - r.y)) }, // violet side piping
    { slot: 'armor', color: 0x191622, trim: 0x0f0d16, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < -.999 ? min(p.y - 1.15, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.15, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x131218, trim: 0x0a0a0d, rough: 0.7, off: 0.0014, glsl: 'arm - 1.4', on: (r) => r.arm - 1.4 },
    { slot: 'boots', color: 0x14121b, trim: 0x2a2438, rough: 0.8, off: 0.0016, glsl: 'arm > -.5 ? -1. : min(p.y - .075, .742 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.075, 0.742 - r.y)) }],
  pathfinder55: [ // black body suit with a high collar, opaque short tights, fingerless gloves and stockings up to the knee plates
    { slot: 'pants', color: 0x0c0d11, trim: 0x23252c, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .845, 1.185 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.845, 1.185 - r.y)) },
    { slot: 'armor', color: 0xb58645, trim: 0x8a6230, rough: 0.4, metal: 0.55, plain: true, off: (r) => sleeve(r) + 0.004, glsl: 'arm < 0. ? -1. : .017 - abs(arm - .72)', on: (r) => (r.arm < 0 ? -1 : 0.05 - Math.abs(r.arm - 0.72)) }, // gold ring round the upper arm
    { slot: 'armor', color: 0x15171c, trim: 0x0c0d11, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < -.999 ? min(p.y - 1.13, 1.632 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.13, 1.632 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x131418, trim: 0x0a0a0d, rough: 0.7, off: 0.0014, glsl: 'min(arm - 1.4, 2.44 - arm)', on: (r) => Math.min(r.arm - 1.4, 2.44 - r.arm) },
    { slot: 'boots', color: 0x15171c, trim: 0x2a2c33, rough: 0.8, off: 0.0016, glsl: 'arm > -.5 ? -1. : min(p.y - .075, .722 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.075, 0.722 - r.y)) }],
  arcanist1: [ // very short tight shorts, dark plum body under the robe top with a high black collar, black sleeves and fingerless gloves (made by gen3d-test/celestra-arcanist-1/tools)
    { slot: 'pants', color: 0x0d0e12, trim: 0x2a1f30, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .925, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.925, 1.165 - r.y)) },
    { slot: 'armor', plain: true, color: 0x121015, trim: 0x08070a, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r) - 0.0095 * (1 - ss(r.arm, 0.3, 0.6)) * ss(r.out, 0.0, 0.7)), glsl: 'arm < .15 ? min(p.y - 1.15, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : -1.', on: (r) => (r.arm < 0.15 ? Math.min(r.y - 1.15, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : -1) },
    { slot: 'armor', color: 0x121015, trim: 0x08070a, rough: 0.82, off: (r) => sleeve(r) - 0.0095 * (1 - ss(r.arm, 0.3, 0.6)) * ss(r.out, 0.0, 0.7), glsl: 'arm < -.5 ? -1. : 1.42 - arm', on: (r) => (r.arm < -0.5 ? -1 : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x17110f, trim: 0x0a0807, rough: 0.7, off: 0.0014, glsl: 'min(arm - 1.4, 2.44 - arm)', on: (r) => Math.min(r.arm - 1.4, 2.44 - r.arm) }],
  oracle32: [ // shorts cut like the other classes, over all of her sport wear; a dark green band under the chest plate (made by gen3d-test/celestra-oracle-32/tools)
    { slot: 'pants', color: 0x0c2419, trim: 0x3fae7c, rough: 0.74, off: 0.0024, glsl: 'arm > -.5 ? -1. : min(p.y - .915, 1.178 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.915, 1.178 - r.y)) },
    { slot: 'armor', color: 0x0c2419, trim: 0x8a5f4c, rough: 0.74, off: 0.0016, glsl: 'arm > -.5 ? -1. : min(p.y - 1.335, 1.45 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 1.335, 1.45 - r.y)) }],
  oracle42: [ // shorts cut like the other classes, over all of her sport wear (made by gen3d-test/celestra-oracle-42/tools)
    { slot: 'pants', color: 0xe6e8ee, trim: 0x1c3f8c, rough: 0.74, off: 0.0024, glsl: 'arm > -.5 ? -1. : min(p.y - .915, 1.178 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.915, 1.178 - r.y)) },
  ],
  oracle55: [ // nothing of ours: the model is worn as Meshy made it
  ],
  oracle1: [ // shorts cut like the other classes, over all of her sport wear; a white band under the chest plate (made by gen3d-test/celestra-oracle-1/tools)
    { slot: 'pants', color: 0xe6e3dc, trim: 0x2fb8c4, rough: 0.74, off: 0.0024, glsl: 'arm > -.5 ? -1. : min(p.y - .915, 1.178 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.915, 1.178 - r.y)) },
    { slot: 'armor', color: 0xe6e3dc, trim: 0xc9b88f, rough: 0.72, off: 0.0016, glsl: 'arm > -.5 ? -1. : min(p.y - 1.335, 1.45 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 1.335, 1.45 - r.y)) }],
  arcanist32: [ // very short black shorts, black body under the crimson coat, black sleeves and fingerless gloves (made by gen3d-test/celestra-arcanist-32/tools)
    { slot: 'pants', color: 0x0d0e12, trim: 0x2a1418, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .925, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.925, 1.165 - r.y)) },
    { slot: 'armor', plain: true, color: 0x120f11, trim: 0x08070a, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < .15 ? min(p.y - 1.15, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : -1.', on: (r) => (r.arm < 0.15 ? Math.min(r.y - 1.15, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : -1) },
    { slot: 'armor', color: 0x120f11, trim: 0x08070a, rough: 0.82, off: (r) => sleeve(r), glsl: 'arm < -.5 ? -1. : 1.42 - arm', on: (r) => (r.arm < -0.5 ? -1 : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x131113, trim: 0x08070a, rough: 0.7, off: 0.0014, glsl: 'min(arm - 1.4, 2.44 - arm)', on: (r) => Math.min(r.arm - 1.4, 2.44 - r.arm) }],
  arcanist42: [ // very short black shorts, black body under the purple coat, black sleeves and fingerless gloves (made by gen3d-test/celestra-arcanist-42/tools)
    { slot: 'pants', color: 0x0d0e12, trim: 0x1c1426, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .925, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.925, 1.165 - r.y)) },
    { slot: 'armor', plain: true, color: 0x120f11, trim: 0x08070a, rough: 0.82, off: (r) => (r.arm < -0.5 ? 0.0014 : sleeve(r)), glsl: 'arm < .15 ? min(p.y - 1.15, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : -1.', on: (r) => (r.arm < 0.15 ? Math.min(r.y - 1.15, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : -1) },
    { slot: 'armor', color: 0x120f11, trim: 0x08070a, rough: 0.82, off: (r) => sleeve(r), glsl: 'arm < -.5 ? -1. : 1.42 - arm', on: (r) => (r.arm < -0.5 ? -1 : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x131113, trim: 0x08070a, rough: 0.7, off: 0.0014, glsl: 'min(arm - 1.4, 2.44 - arm)', on: (r) => Math.min(r.arm - 1.4, 2.44 - r.arm) }],
  arcanist55: [ // very short black shorts, black body under the navy armour, black sleeves and fingerless gloves (made by gen3d-test/celestra-arcanist-55/tools)
    { slot: 'pants', color: 0x0d0e12, trim: 0x141a30, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .925, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.925, 1.165 - r.y)) },
    { slot: 'armor', plain: true, color: 0x0d1022, trim: 0x070914, rough: 0.82, off: (r) => (r.arm < -0.5 ? -0.003 : sleeve(r)), glsl: 'arm < .15 ? min(p.y - 1.08, 1.592 - .35 * p.z + .07 * clamp((abs(p.x) - .062) * 60., 0., 1.) - p.y) : -1.', on: (r) => (r.arm < 0.15 ? Math.min(r.y - 1.08, 1.592 - 0.35 * r.z + 0.07 * Math.max(0, Math.min(1, (Math.abs(r.x) - 0.062) * 60)) - r.y) : -1) },
    { slot: 'armor', color: 0x0d1022, trim: 0x070914, rough: 0.82, off: (r) => sleeve(r), glsl: 'arm < -.5 ? -1. : 1.42 - arm', on: (r) => (r.arm < -0.5 ? -1 : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x0d1022, trim: 0x070914, rough: 0.7, off: 0.0014, glsl: 'min(arm - 1.4, 2.44 - arm)', on: (r) => Math.min(r.arm - 1.4, 2.44 - r.arm) }],
  sentinel1: [
    { slot: 'pants',color: 0x0d0e12, trim: 0x23252c, rough: 0.78, off: 0.0022, glsl: 'arm > -.5 ? -1. : min(p.y - .876, 1.165 - p.y)', on: (r) => (r.arm > -0.5 ? -1 : Math.min(r.y - 0.876, 1.165 - r.y)) },
    { slot: 'armor', color: 0x14161c, trim: 0x23252c, rough: 0.8, off: sleeve, glsl: 'arm < -.5 ? min(min(p.y - 1.34, 1.605 - p.y), abs(p.x) - .088) : 1.42 - arm', on: (r) => (r.arm < -0.5 ? Math.min(r.y - 1.34, 1.605 - r.y, Math.abs(r.x) - 0.088) : 1.42 - r.arm) },
    { slot: 'gloves', color: 0x4a2c1e, trim: 0x2f1a11, rough: 0.7, off: 0.0014, glsl: 'arm - 1.4', on: (r) => r.arm - 1.4 }],
}
/** Skin that a slot covers completely. */
const bare = { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.262 && (r.y < 1.545 || (r.y < 1.632 && (r.z < -0.03 || Math.abs(r.x) > 0.062)))), gloves: (r) => r.arm > 1.405, pants: (r) => r.arm < -0.5 && r.y > 0.879 && r.y < 1.257, boots: (r) => r.arm < -0.5 && r.y < 0.738 }
/** Top edge of the Arcanist S55 boots every 30 degrees round the leg, from behind over the front: the thigh boots are cut low at the back. */
const RIM55 = [0.54, 0.6, 0.69, 0.73, 0.73, 0.75, 0.76, 0.79, 0.79, 0.73, 0.69, 0.65, 0.54]
const rim55 = (r) => { const t = (Math.atan2(Math.abs(r.x) - 0.057, r.z + 0.015) * 180 / Math.PI + 180) / 30, i = Math.min(11, Math.floor(t)); return RIM55[i] + (RIM55[i + 1] - RIM55[i]) * (t - i) }
const HIDE = {
  pathfinder1: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.17 && (r.y < 1.455 || (r.y < 1.53 && Math.abs(r.x) > 0.1))), gloves: (r) => r.arm > 1.405, pants: (r) => r.arm < -0.5 && r.y > 0.915 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.5 },
  pathfinder32: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.23 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405, pants: (r) => r.arm < -0.5 && r.y > 0.915 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.69 },
  pathfinder42: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.23 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405, pants: (r) => r.arm < -0.5 && r.y > 0.835 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.738 },
  pathfinder55: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.2 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405 && r.arm < 2.42, pants: (r) => r.arm < -0.5 && r.y > 0.85 && r.y < 1.18, boots: (r) => r.arm < -0.5 && r.y < 0.717 },
  arcanist1: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.2 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405 && r.arm < 2.42, pants: (r) => r.arm < -0.5 && r.y > 0.93 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.41 },
  arcanist32: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.2 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405 && r.arm < 2.42, pants: (r) => r.arm < -0.5 && r.y > 0.93 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.44 },
  arcanist42: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.2 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405 && r.arm < 2.42, pants: (r) => r.arm < -0.5 && r.y > 0.93 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.43 },
  arcanist55: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.2 && r.y < 1.572 - 0.35 * r.z + (Math.abs(r.x) > 0.08 ? 0.07 : 0)), gloves: (r) => r.arm > 1.405 && r.arm < 2.42, pants: (r) => r.arm < -0.5 && r.y > 0.93 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < rim55(r) },
  oracle32: { helmet: () => false, armor: () => false, gloves: (r) => r.arm > 0.95 && r.arm < 1.7, pants: (r) => r.arm < -0.5 && r.y > 0.918 && r.y < 1.175, boots: (r) => r.arm < -0.5 && r.y < 0.5 },
  oracle42: { helmet: () => false, armor: () => false, gloves: (r) => r.arm > 1.08 && r.arm < 1.75, pants: (r) => r.arm < -0.5 && r.y > 0.918 && r.y < 1.175, boots: (r) => r.arm < -0.5 && r.y < 0.5 },
  oracle55: { helmet: () => false, armor: () => false, gloves: (r) => r.arm > 1.1 && r.arm < 1.7, pants: () => false, boots: () => false }, // the rest comes from its own list
  oracle1: { helmet: () => false, armor: () => false, gloves: (r) => r.arm > 1.08 && r.arm < 1.7, pants: (r) => r.arm < -0.5 && r.y > 0.918 && r.y < 1.175, boots: (r) => r.arm < -0.5 && r.y < 0.44 },
  sentinel32: bare, sentinel42: bare, sentinel55: bare,
  sentinel1: { helmet: () => false, armor: (r) => (r.arm > -0.5 ? r.arm < 1.41 : r.y > 1.17 && (r.y < 1.545 || (r.y < 1.632 && (r.z < -0.03 || Math.abs(r.x) > 0.062)))), gloves: (r) => r.arm > 1.405, pants: (r) => r.arm < -0.5 && r.y > 0.879 && r.y < 1.16, boots: (r) => r.arm < -0.5 && r.y < 0.728 + 0.055 * Math.exp(-(((Math.atan2(Math.abs(r.x) - 0.066, r.z) - 0.1) / 0.7) ** 2)) },
}
/** Cloth in a deep fold (armpit with the arm across the chest) has normals that look away from the camera and flash white: these sets turn them back. */
const FOLD = ['pathfinder42', 'pathfinder55', 'arcanist1', 'arcanist32', 'arcanist42', 'arcanist55']
/** Files of a set: the first one also brings the bones that every piece hangs on. */
const FILES = { pathfinder1: ['pathfinder1'], pathfinder32: ['pathfinder32', 'pathfinder32b'], pathfinder42: ['pathfinder42', 'pathfinder42b'], pathfinder55: ['pathfinder55', 'pathfinder55b'], sentinel1: ['sentinel1', 'sentinel1b'], sentinel32: ['sentinel32'], sentinel42: ['sentinel42'], sentinel55: ['sentinel55'], arcanist1: ['arcanist1'], arcanist32: ['arcanist32'], arcanist42: ['arcanist42'], arcanist55: ['arcanist55'], oracle1: ['oracle1'], oracle32: ['oracle32'], oracle42: ['oracle42'], oracle55: ['oracle55'] }
/** Sets with a closed helmet: hair under it is pressed into the shell. */
const HELM = ['pathfinder32', 'pathfinder42', 'sentinel42']
/** Hoods: the long elf ears and the free ends of the hair stay inside. */
const HOOD = ['pathfinder32', 'pathfinder42']
/** Arm plates made wider around the bone (metres), where they were cut close to a thinner sleeve. */
/** Skin right under an arm plate, at least `edge` away from its rim: it can never be seen, only come through, so it is left out while the plate is worn. */
const UNDER = ['oracle1', 'oracle32'], underCache = {}
function under(set, list, geo) { if (underCache[set]) return underCache[set]
  const P = geo.attributes.position, N = geo.attributes.normal, out = {}, edge = 0.012
  for (const o of list) { const at = o.geometry.attributes.position, ix = o.geometry.index.array, T = [], box = new THREE.Box3().setFromBufferAttribute(at).expandByScalar(0.03), m = o.name.endsWith('L') ? 1 : -1, cand = []
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; T.push([at.getX(a), at.getY(a), at.getZ(a), at.getX(b) - at.getX(a), at.getY(b) - at.getY(a), at.getZ(b) - at.getZ(a), at.getX(c) - at.getX(a), at.getY(c) - at.getY(a), at.getZ(c) - at.getZ(a)]) }
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x * m < 0.13 || !box.containsPoint({ x, y, z })) continue
      const dx = N.getX(i), dy = N.getY(i), dz = N.getZ(i), ox = x - dx * 0.012, oy = y - dy * 0.012, oz = z - dz * 0.012; let hit = false
      for (const t of T) { const hx = dy * t[8] - dz * t[7], hy = dz * t[6] - dx * t[8], hz = dx * t[7] - dy * t[6], det = t[3] * hx + t[4] * hy + t[5] * hz; if (Math.abs(det) < 1e-12) continue; const sx = ox - t[0], sy = oy - t[1], sz = oz - t[2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * t[5] - sz * t[4], qy = sz * t[3] - sx * t[5], qz = sx * t[4] - sy * t[3], v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const l = (t[6] * qx + t[7] * qy + t[8] * qz) / det; if (l > 0 && l < 0.085) { hit = true; break } }
      cand.push([i, x, y, z, hit]) }
    const open = cand.filter((c) => !c[4]), set1 = out[SLOT[o.name.replace(/[LR]$/, '')]] ??= new Set()
    for (const c of cand) if (c[4] && !open.some((q) => (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2 + (q[3] - c[3]) ** 2 < edge * edge)) set1.add(c[0]) }
  return underCache[set] = out }
const CLING = { oracle1: ['lame'], oracle32: ['dome'] }
/** An arm plate carried by the skin under it (its own weights, smoothed), so the arm can turn inside it and never comes through. The top of a shoulder guard stays on its joint. */
function cling(g, side, pad, skin, rest) { const at = g.attributes.position, n = at.count, P = skin.geometry.attributes.position, S = skin.geometry.attributes.skinIndex, W = skin.geometry.attributes.skinWeight, m = side === 'Left' ? 1 : -1, near = [], B = skin.skeleton.bones, own = new RegExp('^' + side + '(Shoulder|Arm|ForeArm)')
  for (let i = 0; i < P.count; i++) if (P.getX(i) * m > 0.1 && P.getY(i) > 1.05 && own.test(B[S.getX(i)].name)) near.push(i)
  const a = rest[side + 'Arm'], d = rest[side + 'ForeArm'].clone().sub(a), v = new THREE.Vector3(), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), D = new Float32Array(near.length)
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(at, i); let least = 9; near.forEach((k, j) => { D[j] = Math.hypot(P.getX(k) - v.x, P.getY(k) - v.y, P.getZ(k) - v.z); least = Math.min(least, D[j]) })
    const sum = new Map(), add = (b, w) => sum.set(b, (sum.get(b) || 0) + w), top = pad ? 1 - THREE.MathUtils.smoothstep(v.clone().sub(a).dot(d) / d.lengthSq(), -0.05, 0.2) : 0; let all = 0
    near.forEach((k, j) => { const w = Math.exp(-(((D[j] - least) / 0.012) ** 2)); if (w < 0.02) return; all += w; for (let c = 0; c < 4; c++) if (W.getComponent(k, c)) add(S.getComponent(k, c), w * W.getComponent(k, c)) })
    for (const [b, w] of sum) sum.set(b, w / all * (1 - top)); if (top) add(B.length, top)
    const best = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), total = best.reduce((s, x) => s + x[1], 0); best.forEach(([b, w], c) => { si[i * 4 + c] = b; sw[i * 4 + c] = w / total }) }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
  return new THREE.Skeleton(pad ? [...B, pad] : B, pad ? [...skin.skeleton.boneInverses, pad.userData.inverse] : skin.skeleton.boneInverses) }
const EASE = { sentinel1: { lame: 0.009, guard: 0.0048 } }
function ease(at, kind, side, by, rest) { const a = rest[side + (kind === 'lame' ? 'Arm' : 'ForeArm')], d = rest[side + (kind === 'lame' ? 'ForeArm' : 'Hand')].clone().sub(a).normalize(), p = V(), o = V()
  for (let i = 0; i < at.length; i += 3) { p.set(at[i], at[i + 1], at[i + 2]).sub(a); o.copy(p).addScaledVector(d, -p.dot(d)); const l = o.length(); if (l > 1e-4) { at[i] += o.x / l * by; at[i + 1] += o.y / l * by; at[i + 2] += o.z / l * by } } }
/** Panels that move as cloth (cloth.js). */
const CLOTH = { pathfinder42: { tail: { rows: 9, cols: 4, top: 1.075, back: true, stiff: 1 }, groin: { rows: 6, cols: 4, top: 1.07, back: false, stiff: 1.6 } },
  arcanist1: { flank: { rows: 10, cols: 5, top: 1.07, back: false, stiff: 1.8, gap: 0.03 }, tail: { rows: 9, cols: 4, top: 1.07, back: true, stiff: 1.2, gap: 0.024 }, groin: { rows: 6, cols: 3, top: 1.07, back: false, stiff: 1.6, side: 0 }, strap: { rows: 3, cols: 3, top: 1.075, back: true, stiff: 2, side: 0 } },
  arcanist32: { flank: { rows: 11, cols: 8, top: 1.07, back: false, stiff: 1.8, gap: 0.032 }, tail: { rows: 9, cols: 4, top: 1.07, back: true, stiff: 1.2, gap: 0.024 }, groin: { rows: 6, cols: 3, top: 1.07, back: false, stiff: 1.6, side: 0 }, strap: { rows: 3, cols: 3, top: 1.075, back: true, stiff: 2, side: 0 } },
  arcanist42: { hips: { rows: 11, cols: 9, top: 1.085, back: false, wrap: true, stiff: 2, gap: 0.028, leg: 0.4 }, groin: { rows: 6, cols: 3, top: 1.085, back: false, stiff: 1.6, side: 0 }, strap: { rows: 9, cols: 5, top: 1.09, back: true, stiff: 1.8, gap: 0.034, side: 0 } },
  oracle32: { hips: { fan: true, cols: 16, top: 1.017, gap: 0.022 } },
  oracle1: { hips: { fan: true, cols: 16, top: 1.012, gap: 0.022 } },
  oracle42: { hips: { fan: true, cols: 16, top: 1.102, gap: 0.022, tail: 2.4 } },
  oracle55: { hips: { fan: true, hold: 0.5, cols: 16, top: 1.055, gap: 0.022, tail: 2.4, soft: 5, near: 1, front: 0.118 } },
  arcanist55: { bladeF: { rigid: true, leg: 0.55 }, bladeS: { rigid: true, leg: 0.35 }, bladeB: { rigid: true, leg: 0.2 } } }
/** Color of the light in the stones. */
const GLOW = { sentinel42: '.06, .5, .2', pathfinder42: '.62, .16, 1.15', pathfinder55: '.02, .44, .43', arcanist1: '.55, .28, 1.1', arcanist32: '.6, .03, .07', arcanist42: '.3, .03, .03', arcanist55: '.6, .28, .01', oracle1: '.03, .5, .6', oracle32: '.09, .34, .2', oracle42: '.015, .2, .32', oracle55: '.22, .03, .42' }
/** Shoulder: share of the arm's swing that the dome takes (forwards, sideways turn, out, down), how far it may stay behind, how far the lower plate may turn against it (radians), share of the arm's own turn. */
export const PAD = { fore: 1, side: 1, out: 0.62, down: 0.9, slack: 0.4, lame: 0.36, twist: 0.35 }
/** Shoulder caps that face outwards with the arm inside the cup: they swing with the arm but never take its roll. Once the arm is up they also turn (rad), move (m) and grow a little, all in the swung frame of the left side (x out, y back along the arm); rise: share of the joint's climb; clear: how far out, per metre of that climb, to make room for the collar. Fitted by numbers to the Flow redraw of the Blast pose (gen3d-test/celestra-arcanist-1/art/blast-pose-flow-ref.png). */
const SEAT = { oracle55: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0.05, rise: 0.74, clear: 0.35 }, oracle42: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0.05, rise: 0.74, clear: 0.35 }, oracle32: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0.07, rise: 0.74, clear: 0.35 }, arcanist1: { turn: [-0.18, 0.025, -0.282], move: [0.0353, -0.0013, -0.0126], grow: 0.257, rise: 0.74, clear: 0.6 }, arcanist32: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0, rise: 0.74, clear: 0.35 }, arcanist42: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0, rise: 0.74, clear: 0.35 }, arcanist55: { turn: [0, 0, 0], move: [0, 0, 0], grow: 0, rise: 0.74, clear: 0.35 } }
// asked for by the user (2026-12-29): in Oracle Set 55 her own sport wear shows as skin in the opening of the breastplate and above the belt. Under the cups and the shorts it stays
const BARE = { oracle55: (r, worn) => r.arm < -0.5 && ((worn.has('armor') && r.y > 1.38 && r.y < 1.52 && r.z > 0.03 && Math.abs(r.x) < 0.13) || (worn.has('pants') && worn.has('armor') /* the belt */ && r.y > (Math.abs(r.x) > 0.05 ? 1.095 : 1.07) && r.y < 1.25)) }
/** the skin of that opening: a soft shadow line down the middle */
const cleft = (flesh) => { const m = flesh.clone(); m.userData = {}; m.onBeforeCompile = (f) => { f.vertexShader = 'varying vec3 cp;\n' + f.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncp = position;')
  f.fragmentShader = 'varying vec3 cp;\n' + f.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float down = smoothstep(1.492, 1.44, cp.y) * smoothstep(1.34, 1.38, cp.y) * step(.03, cp.z), x = abs(cp.x), wide = mix(.006, .015, down); diffuseColor.rgb *= mix(vec3(1.), vec3(.80, .66, .62), down * exp(-x * x / (wide * wide))); diffuseColor.rgb *= mix(vec3(1.), vec3(.58, .40, .36), down * exp(-x * x / 5e-6)); }`) }; m.customProgramCacheKey = () => 'cleft'; return m }
const COLLAR = ['arcanist1'] // sets with a big soft collar that gives way to the shoulder caps (collar.js)
export async function gear(set, M) {
  const files = await Promise.all(FILES[set].map(async (f) => { const [J, bin, ...maps] = await Promise.all([fetch(GEAR + f + '.json').then((r) => r.json()), fetch(GEAR + f + '.bin').then((r) => r.arrayBuffer()), ...['', '-normal', '-orm'].map((n) => new THREE.TextureLoader().loadAsync(GEAR + f + n + '.webp'))])
    for (const t of maps) { t.flipY = false; t.anisotropy = 8 } maps[0].colorSpace = THREE.SRGBColorSpace; return { J, bin, maps } }))
  const mask = files[0].J.hide; if (mask) for (const k in mask) HIDE[set][k] = (r, i) => mask[k][i] === '1' // skin behind the closed shell, listed by the tools (Oracle Set 55)
  const { bones, rest, hero, skin } = M, all = skin.skeleton.bones, own = {}, PIVOT = { Pad: ['Spine2', (m) => rest[(m > 0 ? 'Left' : 'Right') + 'Arm'].clone()], Lame: ['Spine2', (m) => rest[(m > 0 ? 'Left' : 'Right') + 'Arm'].clone()], Plate: ['Hips', (m) => V(m * 0.135, 1.115, 0)], Tail: ['Hips', (m) => V(m * 0.06, 1.115, -0.095)] }
  for (const [s, m] of [['Left', 1], ['Right', -1]]) for (const k in PIVOT) { const b = own[s + k] = Object.assign(new THREE.Bone(), { name: s + k }), at = PIVOT[k][1](m); b.position.copy(at).sub(rest[PIVOT[k][0]]); b.userData.inverse = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z); bones[PIVOT[k][0]].add(b) }
  { const at = set === 'oracle42' ? V(0, 1.026, 0.12) /* the gem hangs by its tip, right under the crescent */ : set === 'oracle55' ? V(0, 1.052, 0.118) : V(0, 1.118, 0.085), b = own.Front = Object.assign(new THREE.Bone(), { name: 'Front' }); b.position.copy(at).sub(rest.Hips); b.userData.inverse = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z); bones.Hips.add(b) }
  // ---- plates
  const parts = Object.fromEntries(SLOTS.map((k) => [k, []])), put = (slot, o) => { hero.add(o); parts[slot].push(o); return o }, loose = Object.fromEntries(files.flatMap(({ J }) => J.pieces).filter((p) => CLOTH[set]?.[p.name.slice(0, -1)]).map((p) => [p.name, { side: p.name.endsWith('L') ? 1 : -1, ...CLOTH[set][p.name.slice(0, -1)], front: false }])), hung = []; let sway
  for (const { J, bin, maps } of files) {
    const list = J.bones.map((n) => own[n] || all.find((b) => b.name === n)), skeleton = new THREE.Skeleton(list, list.map((b) => b.userData.inverse || skin.skeleton.boneInverses[all.indexOf(b)]))
    const mat = new THREE.MeshStandardMaterial({ map: maps[0], normalMap: maps[1], roughnessMap: maps[2], metalnessMap: maps[2], roughness: 1, metalness: 1, side: THREE.DoubleSide }); mat.userData.metalwork = true // look.js gives it the studio to mirror
    mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vec3(${GLOW[set] || '.05, .55, .5'}) * .45 * texture2D(roughnessMap, vRoughnessMapUv).r;`); if (set === 'pathfinder55') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 eye = normalize(vViewPosition); float nv = dot(normal, eye); if (nv < .32) normal = normalize(normal + (.34 - nv) * eye); }') }; mat.customProgramCacheKey = () => 'plate' + (GLOW[set] || '')
    for (const p of J.pieces) { if (set === 'arcanist55' && p.name.startsWith('blade')) continue // its skirt is built in arcanist55-skirt.js
      const g = new THREE.BufferGeometry(), n = p.verts; const at = new Float32Array(bin, p.P, n * 3).slice(), kind = p.name.replace(/[LR]$/, ''), by = EASE[set]?.[kind]; if (by) ease(at, kind, p.name.endsWith('L') ? 'Left' : 'Right', by, rest); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, p.N, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, p.U, n * 2), 2, true))
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, p.B, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, p.W, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, p.I, p.tris * 3), 1))
      const glass = p.name === 'visor', o = new THREE.SkinnedMesh(g, glass ? new THREE.MeshStandardMaterial({ color: 0x1fb9c4, emissive: 0x0a8f9c, emissiveIntensity: 0.16, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }) : mat); if (glass) o.renderOrder = 4; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = p.name; const slot = SLOT[p.name.replace(/[LR]$/, '')], hang = (k) => { o.bind(k, skin.bindMatrix); put(slot, o); if (!glass) put(slot, outline(o, 0.0013)) }; const hold = CLING[set]?.includes(kind) && cling(g, p.name.endsWith('L') ? 'Left' : 'Right', kind === 'dome' && own[(p.name.endsWith('L') ? 'Left' : 'Right') + 'Pad'], skin, rest); if (hold) hang(hold); else if (loose[p.name]) hung.push([{ ...loose[p.name], geo: g }, hang]); else if (p.name === 'belt' && CLOTH[set]?.hips?.fan) hung.push([{ fan: true, belt: true, geo: g }, hang]); else if (p.name === 'groin' && CLOTH[set]?.hips?.front) hung.push([{ fan: true, front: CLOTH[set].hips.front, top: CLOTH[set].hips.top, geo: g }, hang]); else hang(skeleton) }
  }
  for (const { mesh, panel } of await holo(set)) hung.push([panel, (k) => { mesh.bind(k, skin.bindMatrix); put('pants', mesh) }]) // panels of light, no ink line
  const cut = set === 'arcanist55' ? plates() : []
  for (const q of cut) hung.push([{ side: q.side, leg: q.leg, rigid: true, geo: q.geo }, (k) => { const o = new THREE.SkinnedMesh(q.geo, q.mats); o.bind(k, skin.bindMatrix); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; put('pants', o); const body = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(q.geo.attributes)) body.setAttribute(name, new THREE.BufferAttribute(a.array.slice(0, q.geo.groups[0].count * a.itemSize), a.itemSize, a.normalized)); // ink round the body only, not the inlay and the light
     const ink = new THREE.SkinnedMesh(body, q.mats[0]); ink.bind(k, skin.bindMatrix); put('pants', outline(ink, 0.0013)) }])
  if (hung.length) { // the fan skirt and the cloth nets are two solvers: a set may use both
    const made = [hung.filter((h) => h[0].fan), hung.filter((h) => !h[0].fan)].filter((g) => g.length).map((g) => { const s = (g[0][0].fan ? fan : g[0][0].rigid ? blades : panels)(M, g.map((h) => ({ ...h[0], hang: own[h[0].on] }))); g.forEach((h, i) => h[1](s.panels[i].skeleton)); return s })
    sway = made.length === 1 ? made[0] : { panels: made.flatMap((s) => s.panels), solids: made[0].solids, update(dt, air) { for (const s of made) s.update(dt, air) }, reset() { for (const s of made) s.reset() } } }

  if (cut.length) for (const { geo, mat } of rims()) { const o = new THREE.SkinnedMesh(geo, mat); o.bind(new THREE.Skeleton([bones.Hips], [skin.skeleton.boneInverses[all.indexOf(bones.Hips)]]), skin.bindMatrix); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; put('pants', o) }
  const veil = cut.length ? holoSkirt(hero, cut, sway.panels) : null; if (veil) put('pants', veil.mesh)
  const lights = set === 'arcanist55' ? fx(M, await loadRing()) : null; lights?.parts.forEach(([slot, o]) => put(slot, o)) // halo, floating blades, rings
  const trinkets = charms(set, M, put) // hip accessories made in code (Oracle Set 1)
  const halo = gate(set, M, put) || gate55(set, M, put) // summoning gate behind the back (Oracle Set 42 and 55)
  const piece = (n) => parts.armor.find((o) => o.name === n).geometry, yieldTo = COLLAR.includes(set) && collar(piece('chest'), { Left: piece('domeL'), Right: piece('domeR') }, { Left: rest.LeftArm, Right: rest.RightArm }), capAt = { Left: new THREE.Matrix4(), Right: new THREE.Matrix4() }

  // ---- where every point of the skin is
  const geo = skin.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = pos.count, arm = new Float32Array(n), place = [], v = V()
  const isArm = all.map((b) => /(Shoulder|Arm|Hand|Finger|Thumb)/.test(b.name))
  for (let i = 0; i < n; i++) { let w = 0; for (let j = 0; j < 4; j++) if (isArm[si.getComponent(i, j)]) w += sw.getComponent(i, j); v.fromBufferAttribute(pos, i); const x = Math.abs(v.x); arm[i] = -1
    if (w > 0.5 && x > 0.1) { const A = rest.LeftArm, E = rest.LeftForeArm, H = rest.LeftHand, q = V(x, v.y, v.z), t = (a, b) => { const d = b.clone().sub(a); return q.clone().sub(a).dot(d) / d.lengthSq() }, u = t(A, E), f = t(E, H); arm[i] = Math.max(0, f > 0 ? 1 + f : Math.min(1, u)) } place.push({ x: v.x, y: v.y, z: v.z, arm: arm[i], out: Math.sign(v.x) * nor.getX(i) * 0.8 + nor.getY(i) * 0.6 }) }
  geo.setAttribute('armAt', new THREE.BufferAttribute(arm, 1))

  // ---- second skins
  const { full, groups } = geo.userData.whole ??= { full: geo.index.array.slice(), groups: geo.groups.map((g) => ({ ...g })) } // the whole skin, also when another set was put on first
  for (const s of SOFT[set]) { const on = place.map(s.on), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), near = [], inside = []; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = pos.getComponent(i, j) + nor.getComponent(i, j) * (s.off.call ? s.off(place[i]) : s.off)
    for (let i = 0; i < full.length; i += 3) { const a = on[full[i]], b = on[full[i + 1]], c = on[full[i + 2]]; if (Math.max(a, b, c) > 0) near.push(full[i], full[i + 1], full[i + 2]); if (Math.min(a, b, c) > 0) inside.push(full[i], full[i + 1], full[i + 2]) }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (const k of ['normal', 'skinIndex', 'skinWeight', 'armAt']) g.setAttribute(k, geo.attributes[k]); g.setAttribute('restAt', pos); g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = true; const line = g.clone(); g.setIndex(near); line.setIndex(inside); line.morphAttributes = geo.morphAttributes; line.morphTargetsRelative = true
    const m = new THREE.MeshStandardMaterial({ color: s.color, roughness: s.rough, metalness: s.metal || 0, polygonOffset: s.slot === 'pants', polygonOffsetFactor: -3, polygonOffsetUnits: -12 }), trim = new THREE.Color(s.trim)
    m.onBeforeCompile = (f) => { f.vertexShader = 'attribute float armAt; attribute vec3 restAt; varying float arm; varying vec3 p;\n' + f.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\narm = armAt; p = restAt;'); f.fragmentShader = 'varying float arm; varying vec3 p;\n' + f.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nfloat cloth = ${s.glsl}; if (cloth < 0.) discard; if (cloth < .007) diffuseColor.rgb = vec3(${trim.toArray().map((x) => x.toFixed(4))});`); if (FOLD.includes(set)) f.fragmentShader = f.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 eye = normalize(vViewPosition); float nv = dot(normal, eye); if (nv < .06) normal = normalize(normal + (.35 - nv) * eye); }') }
    m.customProgramCacheKey = () => 'soft' + s.glsl + s.trim + FOLD.includes(set)
    const o = new THREE.SkinnedMesh(g, m); o.bind(skin.skeleton, skin.bindMatrix); o.morphTargetInfluences = skin.morphTargetInfluences; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; put(s.slot, o); if (s.plain) continue; const e = outline(Object.assign(new THREE.SkinnedMesh(line, m), { skeleton: skin.skeleton, bindMatrix: skin.bindMatrix }), 0.0016); e.morphTargetInfluences = skin.morphTargetInfluences; put(s.slot, e); }

  // ---- plates that swing with arm and leg
  const a0 = V(), d = V(), one = Q(), sw1 = Q(), turn = Q(), slip = V(), tw = Q(), half = Q(), mt = new THREE.Matrix4(), sc = V(), g = V(), X = V(1), Z = V(0, 0, 1)
  const v0 = V(), v1 = V(), v2 = V(), v3 = V(), vec = (q, o) => { const w = Math.min(1, Math.abs(q.w)), g = q.w < 0 ? -1 : 1, n = Math.sqrt(1 - w * w); return o.set(q.x, q.y, q.z).multiplyScalar(n < 1e-5 ? 2 * g : (g * 2 * Math.acos(w)) / n) }, rot = (u, o) => { const l = u.length(); return l < 1e-6 ? o.identity() : o.setFromAxisAngle(v0.copy(u).divideScalar(l), l) }
  /** Oracle Set 42: the belt gem hangs by its tip and lies on whichever thigh comes up, just clear of it. */
  const GEM = [[0, 0.004], [0.022, 0.035], [-0.022, 0.035], [0.034, 0.066], [-0.034, 0.066], [0.02, 0.1], [-0.02, 0.1], [0, 0.128]], legs = [V(), V()], tops = ['Left', 'Right'].map((s) => rest[s + 'UpLeg'].clone().sub(rest.Hips)), gemAt = own.Front.position.clone(), gp = V(), lift = { a: 0, to: 0, z: gemAt.z, zTo: gemAt.z, fresh: true }
  /** the thigh lifts it at once, it falls back softer */
  const settle = (dt) => { if (lift.fresh) { lift.a = lift.to; lift.z = lift.zTo; lift.fresh = false } else { const k = 1 - Math.exp(-dt * (lift.to > lift.a ? 26 : 11)); lift.a += (lift.to - lift.a) * k; lift.z += (lift.zTo - lift.z) * k } }
  function pendant() {
    ['Left', 'Right'].forEach((s, i) => legs[i].copy(rest[s + 'Leg']).sub(rest[s + 'UpLeg']).normalize().applyQuaternion(bones[s + 'UpLeg'].quaternion))
    // how far a point lies inside a thigh
    const inside = (x, y, z) => { let most = -1; for (let i = 0; i < 2; i++) { gp.set(x, y, z).sub(tops[i]); const t = Math.max(0, gp.dot(legs[i])); most = Math.max(most, THREE.MathUtils.lerp(0.094, 0.072, Math.min(1, t / 0.4)) + 0.006 - gp.addScaledVector(legs[i], -t).length()) } return most }
    let out = 0; for (; out < 0.05 && inside(0, gemAt.y, gemAt.z + out) > 0; out += 0.002); const z0 = gemAt.z + out
    const deep = (a) => { let most = -1; for (const [x, l] of GEM) most = Math.max(most, inside(x, gemAt.y - l * Math.cos(a), z0 + l * Math.sin(a))); return most }
    const top = THREE.MathUtils.clamp(Math.max(...legs.map((l) => Math.atan2(l.z, Math.max(0.05, -l.y)))) + 0.12, 0, 1.5) // never steeper than the thigh it lies on
    let a = 0, was = deep(0); while (was > 0 && a < top) { const now = deep(a + 0.08); if (now <= 0) { a += 0.08 * was / (was - now); break } a += 0.08; was = now }
    lift.to = Math.min(a, top); lift.zTo = z0; own.Front.position.set(gemAt.x, gemAt.y, lift.z); own.Front.quaternion.setFromAxisAngle(X, -lift.a) }
  function drive() { let front = 0; for (const [s, m] of [['Left', 1], ['Right', -1]]) {
    // shoulder: dome and lower plate turn on the real joint, one after the other. The lower plate goes with the arm; the dome comes after it, less so when the arm goes out or down
    const pad = own[s + 'Pad'], lame = own[s + 'Lame']; a0.copy(rest[s + 'ForeArm']).sub(rest[s + 'Arm']).normalize(); mt.copy(bones.Spine2.matrixWorld).invert().multiply(bones[s + 'Arm'].matrixWorld).decompose(pad.position, turn, sc); lame.position.copy(pad.position); d.copy(a0).applyQuaternion(turn); sw1.setFromUnitVectors(a0, d)
    tw.copy(sw1).invert().multiply(turn); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); vec(sw1, v1); const up = m * v1.z
    v2.set(v1.x * PAD.fore, v1.y * PAD.side, m * (up > 0 ? Math.max(up * PAD.out, up - PAD.slack) : Math.max(up * PAD.down, -0.35))); v3.copy(v1).sub(v2).clampLength(0, PAD.lame).add(v2)
    pad.quaternion.copy(rot(v2, half)).multiply(sw1.copy(one).slerp(tw, PAD.twist)); lame.quaternion.copy(rot(v3, half)).multiply(sw1.copy(one).slerp(tw, PAD.twist * 1.25))
    // a seated cap: the arm stays inside the cup
    const seat = SEAT[set]; if (seat) { const y = rest[s + 'Arm'].y - rest.Spine2.y, k = ss(a0.angleTo(d), 0.35, 1.2), p = pad.position, climb = Math.min(0.09, Math.max(0, p.y - y)); if (p.y > y) p.y = y + (p.y - y) * seat.rise; p.x += m * climb * seat.clear; sw1.setFromUnitVectors(a0, d); pad.quaternion.copy(sw1).multiply(rot(g.set(seat.turn[0], seat.turn[1] * m, seat.turn[2] * m).multiplyScalar(k), half)); p.add(g.set(seat.move[0] * m, seat.move[1], seat.move[2]).multiplyScalar(k).applyQuaternion(sw1)); p.x += m * 0.006 * (1 - k); pad.scale.setScalar(1.04 + (seat.grow - 0.04) * k) }
    if (yieldTo) { capAt[s].compose(v3.copy(pad.position).add(rest.Spine2), pad.quaternion, pad.scale); if (m < 0) yieldTo(capAt) }
    a0.copy(rest[s + 'Leg']).sub(rest[s + 'UpLeg']).normalize(); d.copy(a0).applyQuaternion(bones[s + 'UpLeg'].quaternion); own[s + 'Plate'].quaternion.copy(one).slerp(sw1.setFromUnitVectors(a0, d), 0.25 + 0.6 * ss(d.z, -0.25, 0.1))
    front = Math.max(front, Math.atan2(d.z, Math.max(0.05, -d.y))); const back = Math.atan2(-d.z, Math.max(0.05, -d.y)), out = Math.atan2(m * d.x, Math.max(0.05, -d.y)); g.set(0, -1, 0).applyQuaternion(bones.Hips.getWorldQuaternion(sw1).invert()); const hang = Math.atan2(-g.z, Math.max(0.05, -g.y))
    own[s + 'Tail'].quaternion.setFromAxisAngle(X, THREE.MathUtils.clamp(Math.max(back - 0.05, hang * 0.8, -0.12), -0.12, 1.45)).multiply(sw1.setFromAxisAngle(Z, m * THREE.MathUtils.clamp(out * 0.7, 0, 1))) }
    if (set === 'oracle42') pendant(); else own.Front.quaternion.setFromAxisAngle(X, -THREE.MathUtils.clamp(front * 1.02 - 0.06, 0, 1.5)); for (const k in own) own[k].updateMatrixWorld(true) }
  const before = hero.updateMatrixWorld; hero.updateMatrixWorld = function (f) { before.call(this, f); drive() }

  /** Hair under a closed helmet: every point that would come through the shell goes 3 mm inside it; the free ends stay as they are. */
  let shell
  function tuck(mesh) {
    if (!mesh) return
    const at = mesh.geometry.attributes.position, first = mesh.geometry.userData.loose ??= at.array.slice(), on = HELM.includes(set) && worn.has('helmet'), NT = 72, NP = 36, C = V(0, 1.80, -0.012), p = V(), q = V()
    mesh.parent.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.visible = !on }) // the ring of a ponytail sits under the helmet
    if (!on) { if (mesh.geometry.userData.tucked) { at.array.set(first); at.needsUpdate = true; mesh.geometry.userData.tucked = false } return }
    const cell = (v) => { const l = v.length(); return [Math.min(NP - 1, Math.floor(Math.acos(v.y / l) / Math.PI * NP)) * NT + (Math.floor((Math.atan2(v.x, v.z) / Math.PI / 2 + 1) * NT) % NT), l] }
    if (!shell) { shell = { a: new Float32Array(NT * NP).fill(9), b: new Float32Array(NT * NP) }; const g = parts.helmet[0].geometry, gp = g.attributes.position, ix = g.index.array, t = [V(), V(), V()]
      for (let i = 0; i < ix.length; i += 3) { t.forEach((v, k) => v.fromBufferAttribute(gp, ix[i + k]).sub(C)); for (let j = 0; j <= 6; j++) for (let k = 0; k <= 6 - j; k++) { p.copy(t[0]).multiplyScalar((6 - j - k) / 6).addScaledVector(t[1], j / 6).addScaledVector(t[2], k / 6); const [c, l] = cell(p); if (l > (HOOD.includes(set) ? 0.2 : 0.145) || l < 0.07) continue; shell.a[c] = Math.min(shell.a[c], l); shell.b[c] = Math.max(shell.b[c], l) } } }
    for (let i = 0; i < at.count; i++) { p.set(first[i * 3], first[i * 3 + 1], first[i * 3 + 2]); q.copy(p).sub(C); const [c, l] = cell(q); if (HOOD.includes(set) && q.z < 0 && l > 0.06) p.copy(C).addScaledVector(q, 0.06 / l); else if (shell.a[c] < 1 && l > shell.a[c] - 0.003 && (l < shell.b[c] + 0.022 || HOOD.includes(set))) p.copy(C).addScaledVector(q, Math.max(0.06, shell.a[c] - 0.003) / l); if (set === 'pathfinder42') { p.x = THREE.MathUtils.clamp(p.x, -0.076, 0.076); q.copy(p).sub(C); const r = q.length(), most = q.z < 0.02 ? 0.075 : 0.092; if (r > most) p.copy(C).addScaledVector(q, most / r) } at.setXYZ(i, p.x, p.y, p.z) }
    at.needsUpdate = true; mesh.geometry.userData.tucked = true
  }
  /** Sport wear that would show above a low belt: those faces get the skin material instead. */
  const cleftAt = BARE[set] ? (skin.material.cleft ??= skin.material.push(cleft(skin.material[0])) - 1) : 0
  // her own shorts are white under the white shorts of this set (asked for by the user, 2026-12-29)
  const whiteAt = BARE[set] ? (skin.material.white ??= skin.material.push(new THREE.MeshStandardMaterial({ color: 0xe9eaee, roughness: 0.74, metalness: 0 })) - 1) : 0
  function bare(index) { const on = BARE[set], skinned = [], white = [], kept = [], list = geo.groups.map((g) => ({ ...g })); geo.clearGroups()
    for (const g of list) { const at = kept.length; for (let i = g.start; i < g.start + g.count; i += 3) { const t = [index[i], index[i + 1], index[i + 2]]; (g.materialIndex > 0 && t.some((v) => on(place[v], worn)) ? skinned : worn.has('pants') && place[t[0]].arm < -0.5 && (g.materialIndex > 0 ? place[t[0]].y < 1.25 : place[t[0]].y > 0.94 && place[t[0]].y < 1.1) /* also what lies under the outer shorts up to the belt: a raised thigh shows it there */ ? white : kept).push(...t) } geo.addGroup(at, kept.length - at, g.materialIndex) }
    geo.addGroup(kept.length, skinned.length, cleftAt); geo.addGroup(kept.length + skinned.length, white.length, whiteAt); index.length = 0; for (const v of kept) index.push(v); for (const v of skinned) index.push(v); for (const v of white) index.push(v) }
  const worn = new Set()
  function show() { for (const k of SLOTS) for (const o of parts[k]) o.visible = worn.has(k)
    for (const o of hero.children) if (o.isSkinnedMesh && o.geometry.attributes.color) o.visible = !(HOOD.includes(set) && worn.has('helmet')) // the long elf ears are under the hood
    const cover = UNDER.includes(set) ? under(set, SLOTS.flatMap((k) => parts[k]).filter((o) => /^(lame|dome|guard)[LR]$/.test(o.name)), geo) : {}, gone = place.map((r, i) => [...worn].some((k) => HIDE[set][k](r, i) || (r.arm > 0.55 && cover[k]?.has(i)))), index = []; geo.clearGroups(); for (const q of groups) { const at = index.length; for (let i = q.start; i < q.start + q.count; i += 3) if (!(gone[full[i]] && gone[full[i + 1]] && gone[full[i + 2]])) index.push(full[i], full[i + 1], full[i + 2]); geo.addGroup(at, index.length - at, q.materialIndex) } if (BARE[set]) { skin.material[cleftAt].map = skin.material[0].map; bare(index) }; geo.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1)) }
  show()
  return { worn, parts, own, tuck, sway, update(dt, air) { settle(dt); if (sway && worn.has('pants')) sway.update(dt, air); veil?.update(performance.now() / 1000); lights?.update(dt); if (worn.has('pants')) trinkets?.update(dt, air); if (worn.has('armor')) halo?.update(dt) }, reset() { lift.fresh = true; sway?.reset(); trinkets?.reset(); halo?.reset() }, wear(slots) { worn.clear(); for (const k of slots) worn.add(k); show() } }
}
