/* The five taps of the Sentinel, sword and shield, after the user's sheets in ref/sentinel-combo/. The body moves are Mixamo's (user, 2026-12-28: "mixamo tapi sesuai sketch"),
 * cut and joined by tools/sentinel-mx.mjs into clips.json; here is what goes where. After a change of PARTS, FLIP, GLIDE, TAPS or END run that tool again. Seconds are those of the full combo. */
/** One part of the way: file, blend = seconds it takes over, time = [second of the combo, second of the file]. */
export const PARTS = [
  { file: 'sns/sword and shield slash', blend: 0, time: [[0, 0.12], [0.24, 0.47], [0.34, 0.6], [0.62, 0.98]] }, // 1 deep lunge, the blade flat across
  { file: 'sns/sword and shield slash (3)', blend: 0.16, time: [[0.5, 0.3], [0.84, 0.8], [0.98, 1.0], [1.2, 1.25]] }, // 2 turns on her toes, the backhand rises
  { file: 'sns/sword and shield slash (4)', blend: 0.17, time: [[1.06, 0.22], [1.36, 0.58], [1.5, 0.74], [1.98, 1.27], [2.14, 1.46], [2.3, 1.62]] }, // 3 the shield is driven out, 4 the leap that follows from it, landing low
  { file: 'sns/sword and shield attack', blend: 0.2, time: [[2.2, 0.28], [2.42, 0.5], [2.78, 0.95], [3.02, 1.24], [3.14, 1.42], [3.75, 1.55]] }, // 5 high leap, dives and drives shield and sword into the ground
  { file: 'sns/sword and shield attack', blend: 0.3, time: [[3.75, 1.55], [4.4, 2.32]] }, // holds it, and gets up
]
export const NEXT = [0.56, 1.12, 1.52, 2.26], START = [0, ...NEXT], END = 4.4
/** The single taps, cut out of the combo: [from, to]. */
export const TAPS = [[0, 0.66], [0.5, 1.2], [1.04, 1.66], [1.46, 2.3], [2.24, 4.4]]
export const FLIP = [[0, 0], [0.76, 0], [0.92, 20], [1.0, 18], [1.16, 0], [1.6, 0], [1.84, 180], [2.08, 360], [2.6, 360], [2.86, 410], [2.96, 408], [3.12, 360], [4.4, 360]]                    // [second, degrees] of leaning forward: into the backhand, the somersault, the dive
export const GLIDE = [[0, 0], [0.14, 0.05], [0.34, 1.05], [0.62, 1.15], [0.95, 1.6], [1.2, 1.7], [1.37, 2.5], [4.4, 2.5]] // [second, way forward in lengths of the leg], on top of the motion's own steps
export const STANCE = [[0, 0.32, 0.56, 0.2], [1, 0.36, 0.56, -0.42]] // [foot 0 left 1 right, from, to, further forward]: the wide lunge of the sketch
export const SINK = [[0, 0], [0.12, 0], [0.34, 0.24], [0.44, 0.22], [0.72, 0], [3.0, 0], [3.14, 0.14], [3.75, 0.14], [4.1, 0]] // [second, hips lower, in lengths of the leg]
export const BLADE = [[0, 0], [1.96, 0], [2.12, -9], [2.24, -9], [2.44, 0]]  // [second, degrees] the blade is lifted off the floor at the landing
/** Where an arm is led away from the Mixamo motion: when = [second, how far], arm and fore = direction of upper arm and forearm. */
export const ARMS = [
  { side: 'Right', when: [[0.36, 0], [0.43, 0.9], [0.54, 0.9], [0.68, 0]], arm: [0.1, -0.3, 0.9], fore: [0.75, 0, 0.65] }, // the cut goes on over the front knee, not through it
  { side: 'Left', when: [[2.56, 0], [2.8, 1], [3.75, 1], [4.1, 0]], arm: [0.2, -0.65, 0.73], fore: [-0.05, -0.85, 0.52] },  // shield and sword are set for the stab already in the air, and go into the ground before her
  { side: 'Right', when: [[2.56, 0], [2.8, 1], [3.75, 1], [4.1, 0]], arm: [-0.55, -0.25, 0.8], fore: [0.05, 0.05, 1] },
]
/** Seconds of the blows, two for the finisher: the points going in, then the burst. */
export const IMPACT = [[0.34], [0.93], [1.37], [1.98], [3.14, 3.24]]
/** When the blade leaves light behind it, when the shield does, and when the shield's point goes out along the forearm: [from, to]. */
export const LIGHT = [[0.24, 0.5], [0.74, 1.08], [1.74, 2.12], [3.0, 3.16]], AEGIS = [[1.24, 1.46], [2.86, 3.14]], EDGE = [[1.26, 1.46], [2.6, 3.8]]
/** Where the blade goes after the two flat cuts, so that it passes beside her legs, or goes into the ground: [from, to, direction, most radians the wrist turns, seconds it takes]. */
const PASS = [[0.36, 0.66, [0.9, 0.15, 0.35]], [2.56, 3.86, [-0.05, -1, 0.22], 3.14, 0.22]]
const up = (t, [a, b], w) => { const s = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u) }; return s((t - a) / w) * s((b - t) / w) }
/** Second of the full combo for a motion's own second; null for other motions. */
export const second = (name, t) => name === 'Sentinel_Combo' ? t : /^Sentinel_Tap\d$/.test(name) ? t + TAPS[name.at(-1) - 1][0] : name === 'Sentinel_Finisher' ? t + TAPS[4][0] : null
export const range = (name) => name === 'Sentinel_Combo' ? [0, END] : TAPS[name === 'Sentinel_Finisher' ? 4 : name.at(-1) - 1]
export const glow = (list, t, w = 0.05) => Math.max(...list.map((k) => up(t, k, w)))
/** { dir, w } for the blade at a motion's own second, or null. */
export const passOf = (name, t) => { const s = second(name, t); if (s === null) return null; for (const p of PASS) { const w = up(s, p, p[4] || 0.09); if (w > 0) return { dir: p[2], w, most: p[3] || 1.3 } } return null }
export const edgeOf = (name, t) => { const s = second(name, t); return s === null ? 0 : glow(EDGE, s, 0.09) }
