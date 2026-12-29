/* The five taps of the Pathfinder, after the user's sheet: snap shot, cross-step shot, spin fan shot, backflip shot, finisher. Own keyed motions.
 * Seconds, release and cancel are the sheet's. Each tap is written from its own starting place; the combo chains them at the cancel times and carries place, spin and flip on. */
import { POSE, LOOK_AT, through, but, PN, PD, PR } from '../../src/chars/celestra/poses.js'

const K = (base, o = {}) => but({ ...structuredClone(base), root: [0, 0, 0], flip: 0, look: 1 }, o), at = (p, x, z, yaw = 0, flip = 0) => ({ ...p, root: [p.root[0] + x, p.root[1] + z, p.root[2] + yaw], flip: p.flip + flip })
// ready: low, wide, side on
const RD = K(PN, { at: [0, -0.12, 0], chest: [6, -58, 0], L: { ball: [0.06, 0, 0.36], yaw: -10, reach: [0.04, 1.14, 0.5], pole: [0.8, -0.6, 0], lift: 0 }, R: { ball: [-0.1, 0, -0.3], reach: [-0.14, 1.04, 0.16], curl: 48 } })
const DR = K(PD, { at: [0, -0.11, -0.02], L: { ball: [0.06, 0, 0.38], reach: [0.0, 1.49, 0.66] }, R: { ball: [-0.1, 0, -0.32], reach: [-0.055, 1.51, 0.04] } })
const RL = K(DR, { chest: [-3, -78, 0], R: { reach: [-0.14, 1.52, -0.14], hand: [0.1, 0.3, 0.9], curl: 6 } })
// 2: a hop to the side, front knee up, leaning into it
const HOP = K(DR, { at: [0, 0.02, 0], chest: [4, -70, -14], L: { ball: [0.1, 0.42, 0.3], heel: 34, reach: [0.0, 1.55, 0.66] }, R: { ball: [-0.1, 0.16, -0.38], heel: 56, reach: [-0.055, 1.57, 0.04] } })
// 3: the spin, arms close, then a wide stance with the bow out
const SP = K(RD, { at: [0, -0.16, 0], chest: [4, -46, 0], L: { ball: [0.08, 0.06, 0.18], reach: [0.12, 1.3, 0.3] }, R: { ball: [-0.08, 0, -0.14], reach: [-0.14, 1.28, 0.06] } })
const FAN = K(DR, { at: [0, -0.2, 0], chest: [2, -74, -4], L: { ball: [0.08, 0, 0.56], reach: [0.0, 1.42, 0.66] }, R: { ball: [-0.12, 0, -0.44], heel: 22, reach: [-0.055, 1.43, 0.04] } })
// 4: a back salto with a half twist: at the top she hangs head down and still faces the enemy, so the draw stays the usual one, only raised
const UPS = K(DR, { at: [0, 0.95, 0], hips: [0, -56, 0], chest: [-6, -74, 0], head: [-24, -4, 0], look: 0, L: { ball: [0.1, 1.16, 0.3], heel: 45, reach: [0.02, 2.64, 0.58], hand: [0.0, 0.2, 0.98] }, R: { ball: [-0.1, 1.05, -0.2], heel: 60, reach: [-0.055, 2.54, 0.0], hand: [0.05, 0.2, 0.98] } })
const TUCK = K(RD, { at: [0, 0.55, 0], head: [8, -20, 0], look: 0, L: { ball: [0.08, 0.72, 0.28], heel: 40 }, R: { ball: [-0.1, 0.62, -0.22], heel: 55 } })
const LAND = K(RD, { at: [0, -0.3, -0.04], chest: [20, -54, -4], L: { ball: [0.12, 0, 0.34], reach: [0.14, 0.9, 0.44] }, R: { ball: [-0.14, 0, -0.34], heel: 24, reach: [-0.3, 0.98, -0.1] } })
// 5: the finisher, H = height of the leap
const H = 1.6, FC = K(RD, { at: [0, -0.34, -0.03], chest: [22, -54, -6], L: { reach: [0.08, 0.9, 0.42] }, R: { heel: 30, reach: [-0.08, 0.94, 0.12] } })
const FU = K(PN, { at: [0, 0.8, 0.02], hips: [0, -58, -4], chest: [-6, -66, -4], L: { ball: [0.04, 0.72, 0.3], heel: 30, reach: [0.04, 2.3, 0.56], lift: 6 }, R: { ball: [-0.08, 0.5, -0.16], heel: 55, reach: [-0.04, 2.4, 0.2], pole: [-0.9, 0, -0.4], hand: [0.08, -0.25, 1], lift: 8 } })
const FA = K(PD, { at: [0, H, 0.04], hips: [2, -62, -12], chest: [-2, -72, -18], L: { ball: [0.05, H + 0.42, 0.33], heel: 34, yaw: -10, reach: [0.01, 1.4 + H, 0.62], pole: [0.7, -0.6, -0.2], hand: [0.05, -0.34, 0.94], lift: 4 }, R: { ball: [-0.1, H + 0.1, -0.36], heel: 62, yaw: -66, reach: [-0.06, 1.63 + H, 0.06], pole: [-0.9, 0.3, -0.45], hand: [0.08, -0.34, 0.94], lift: 14 } })
const FR = K(FA, { at: [0, H - 0.05, -0.06], chest: [-8, -78, -8], L: { reach: [0.02, 1.47 + H, 0.58] }, R: { reach: [-0.2, 1.8 + H, -0.13], hand: [0.15, -0.2, 0.95], curl: 6 } })

const BACK = 2.6, SIDE = -1.4, IN = 1.2 // metres: the salto back, the step aside, the finisher's leap forward
const back = (p, part, flip = 0, twist = 0) => at(p, 0, -BACK * part, twist, flip)
/** [second, pose, passes through without stopping] */
const TAPS = [
  [[0, RD], [0.065, DR, true], [0.085, DR, true], [0.14, RL], [0.22, RL], [0.42, RD]],
  [[0, RD], [0.06, at(HOP, SIDE * 0.15, 0), true], [0.16, at(HOP, SIDE * 0.7, 0), true], [0.22, at(RL, SIDE * 0.92, 0), true], [0.3, at(RD, SIDE, 0)], [0.5, at(RD, SIDE, 0)]],
  [[0, RD], [0.05, at(SP, 0, 0, 50), true], [0.12, at(SP, 0, 0, 180), true], [0.17, at(SP, 0, 0, 285), true], [0.235, at(FAN, 0, 0, 360)], [0.34, at(FAN, 0, 0, 360), true], [0.4, at(K(FAN, { R: { reach: [-0.14, 1.45, -0.14], curl: 6 } }), 0, 0, 360)], [0.65, at(RD, 0, 0, 360)]],
  [[0, RD], [0.09, K(LAND, { look: 0.6 }), true], [0.16, back(TUCK, 0.16, -45, 25), true], [0.3, back(UPS, 0.48, -180, 180)], [0.36, back(UPS, 0.56, -180, 180), true], [0.47, back(TUCK, 0.8, -285, 310), true], [0.58, back(LAND, 1, -360, 360)], [0.66, back(LAND, 1, -360, 360)], [0.8, back(RD, 1, -360, 360)]],
  [[0, RD], [0.13, FC], [0.27, at(FU, 0, IN * 0.45), true], [0.45, at(FA, 0, IN)], [0.52, at(FA, 0, IN)], [0.6, at(FR, 0, IN), true], [0.68, at(FR, 0, IN)], [0.86, at(LAND, 0, IN), true], [1.0, at(LAND, 0, IN)], [1.25, at(RD, 0, IN)]],
]
export const START = [0, 0.22, 0.54, 0.96, 1.58], LEN = [0.42, 0.5, 0.65, 0.8, 1.25]
/** Releases of each tap: [second, turn of the arrow aside in degrees, size]. */
export const SHOTS = [[[0.08, 0, 1]], [[0.16, 0, 1]], [[0.24, -13, 0.9], [0.27, -4.5, 0.9], [0.3, 4.5, 0.9], [0.33, 13, 0.9]], [[0.34, 0, 1.6]], [[0.5, 0, 3.4]]]
const DRAW = [[0, 0.08], [0.02, 0.16], [0.18, 0.33], [0.2, 0.34], [0.22, 0.5]] // the string is held from, to

// chain: every tap begins where the one before was cut off, turned to the enemy
const chain = []; let x = 0, z = 0, spin = 0, flip = 0
TAPS.forEach((keys, i) => { const yaw = Math.atan2(LOOK_AT[0] - x, LOOK_AT[2] - z), c = Math.cos(yaw), s = Math.sin(yaw), deg = yaw * 180 / Math.PI, until = i < 4 ? START[i + 1] - START[i] : 9
  const place = (p) => { const [px, pz, py] = p.root; return { ...p, root: [x + px * c + pz * s, z - px * s + pz * c, deg + spin + py], flip: flip + p.flip } }
  let last; for (const [t, p, pass] of keys) { if (i && t === 0) continue; if (t > until - 0.02) break; last = p; chain.push([START[i] + t, place(p), pass]) }
  const [px, pz, py] = last.root; x += px * c + pz * s; z += -px * s + pz * c; spin += Math.round(py / 360) * 360; flip += Math.round(last.flip / 360) * 360 })

const held = (list) => (t) => ({ hold: list.some(([a, b]) => t >= a && t < b), fly: 0 })
TAPS.forEach((keys, i) => { POSE[i < 4 ? 'Pathfinder_Tap' + (i + 1) : 'Pathfinder_Finisher'] = { len: LEN[i] + (i < 4 ? 0.25 : 0.25), bow: held([DRAW[i]]), at: through([...keys, [LEN[i] + 0.25, keys.at(-1)[1]]]) } })
const END = START[4] + LEN[4]
POSE.Pathfinder_Combo = { len: END + 0.4, bow: held(DRAW.map(([a, b], i) => [START[i] + a, START[i] + b])), at: through([...chain, [END + 0.4, chain.at(-1)[1]]]) }
