/* The five taps of the Summoner (Oracle) with a staff, after ref/arcanist-combo/muse-sketch-v3.png (drawn for the Arcanist, given to the Summoner by the user, 2026-12-28): ranged fast cast, the staff never strikes.
 * The body moves are Mixamo's (Pro Magic Pack), cut and joined by tools/oracle-mx.mjs into clips.json. After a change of PARTS, TAPS, ARMS or END run that tool again. Seconds are those of the full combo. */
/** The sheet's seconds are stretched by SLOW: at its own pace the arms snapped (and the user wants time to enjoy it). */
export const SLOW = 1.5
const sec = (v) => +(v * SLOW).toFixed(3), keys = (l) => l.map(([t, ...r]) => [sec(t), ...r])
const SHEET = [ // time = [second of the combo, second of the file]
  { file: 'magic/Standing 1H Magic Attack 01', blend: 0, time: [[0, 0.55], [0.12, 0.92], [0.3, 1.25]] },                     // 1 flick
  { file: 'magic/Standing 1H Magic Attack 03', blend: 0.1, time: [[0.3, 0.55], [0.42, 0.92], [0.64, 1.2]] },                 // 2 from below, upward
  { file: 'magic/Standing 1H Magic Attack 02', blend: 0.1, time: [[0.64, 0.4], [0.8, 0.65], [0.88, 0.75], [1.06, 0.95]] },   // 3 sweep across, three bolts
  { file: 'magic/Standing 2H Magic Attack 01', blend: 0.12, time: [[1.06, 1.05], [1.2, 1.35], [1.42, 1.7]] },                // 4 pointed straight
  { file: 'magic/standing 1H cast spell 01', blend: 0.16, time: [[1.42, 0.42], [1.62, 0.6], [1.78, 0.75], [1.92, 0.9], [2.14, 1.05], [2.38, 1.5], [2.62, 1.95]] }, // 5 raise, blast, lower
]
export const PARTS = SHEET.map((p) => ({ ...p, blend: sec(p.blend), time: p.time.map(([t, f]) => [sec(t), f]) }))
export const END = sec(2.62), TAPS = [[0, 0.42], [0.3, 0.76], [0.64, 1.18], [1.06, 1.56], [1.42, 2.62]].map((l) => l.map(sec))
/** The free arm opens to the side while the staff is raised: when = [second, how far], arm and fore = direction of upper arm and forearm. */
export const ARMS = [
  // during the taps and on the way down the free arm is held out before her side: in the Mixamo motion it swings into her back
  { side: 'Left', when: keys([[0, 0.5], [0.12, 0.8], [1.45, 0.85], [1.75, 0]]), arm: [0.85, -0.5, 0.12], fore: [0.72, -0.32, 0.62] },
  { side: 'Left', when: keys([[2.15, 0], [2.4, 0.75], [2.62, 0.75]]), arm: [0.66, -0.75, 0.02], fore: [0.55, -0.76, 0.34] },
  { side: 'Left', when: keys([[1.5, 0], [1.76, 1], [2.14, 1], [2.45, 0]]), arm: [0.85, -0.45, 0.1], fore: [0.9, -0.15, 0.35] }]
/** Releases: [second, kind, aside in metres at the target]. */
export const SHOTS = keys([[0.12, 'bolt', 0], [0.42, 'arc', 0], [0.8, 'small', -0.45], [0.84, 'small', 0], [0.88, 'small', 0.45], [1.2, 'pierce', 0]])
export const BLAST = sec(1.92), CIRCLE = [1.55, 2.2].map(sec), SPIN = [0.68, 0.94].map(sec) // the staff twirls once before the three bolts
/** Where the tip of the staff points: [second, direction]. She looks along +z. */
const AIM = keys([[0, [-0.15, 1, 0.15]], [0.12, [0, 0.3, 1]], [0.24, [-0.1, 0.6, 0.8]], [0.32, [-0.3, -0.45, 0.85]], [0.42, [0, 0.45, 0.9]], [0.6, [-0.1, 1, 0.3]], [0.72, [0, 0.4, 0.9]], [0.96, [0, 0.4, 0.9]], [1.08, [-0.2, 0.5, 0.85]], [1.2, [0, 0.03, 1]], [1.36, [0, 0.03, 1]], [1.52, [-0.2, 1, 0.3]], [1.78, [0, 1, 0]], [2.14, [0, 1, 0.08]], [2.62, [-0.15, 1, 0.15]]])
const ss = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u) }
/** Second of the full combo for a motion's own second; null for other motions. */
export const second = (name, t) => name === 'Oracle_Combo' ? t : /^Oracle_Tap\d$/.test(name) ? t + TAPS[name.at(-1) - 1][0] : name === 'Oracle_Finisher' ? t + TAPS[4][0] : null
export const range = (name) => name === 'Oracle_Combo' ? [0, END] : TAPS[name === 'Oracle_Finisher' ? 4 : name.at(-1) - 1]
export const passOf = (name, t) => { const s = second(name, t); if (s === null) return null; let i = 0; while (i < AIM.length - 2 && s > AIM[i + 1][0]) i++; const [a, A] = AIM[i], [b, B] = AIM[i + 1], u = ss((s - a) / (b - a)); return { dir: A.map((v, k) => v + (B[k] - v) * u), w: 1, most: 1.05 } }
