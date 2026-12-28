/* The five taps of the Arcanist, bare hands and rings on her forearms, after ref/arcanist-combo/muse-ring-sketch.png. The body moves are Mixamo's (Pro Magic Pack),
 * cut and joined by `tools/oracle-mx.mjs <packs> arcanist` into clips.json. Seconds below are the sheet's; SLOW stretches them. */
export const ID = 'Arcanist', SLOW = 1.3
const sec = (v) => +(v * SLOW).toFixed(3), keys = (l) => l.map(([t, ...r]) => [sec(t), ...r]), M = 'magic/Standing '
const SHEET = [ // time = [second of the combo, second of the file]; mirror = the other hand does it
  { file: M + '1H Magic Attack 01', blend: 0, time: [[0, 0.55], [0.2, 0.95], [0.43, 1.2]] },                         // 1 palm, right
  { file: M + '1H Magic Attack 01', mirror: true, blend: 0.12, time: [[0.43, 0.45], [0.68, 0.95], [0.93, 1.2]] },    // 2 palm, left: the rings go in an arc
  { file: M + '2H Cast Spell 01', blend: 0.12, time: [[0.93, 0.15], [1.23, 0.62], [1.52, 0.85]] },                   // 3 both arms open like a lotus
  { file: M + '2H Magic Attack 01', blend: 0.14, time: [[1.52, 0.95], [1.79, 1.35], [2.03, 1.55]] },                 // 4 both palms
  { file: M + '2H Cast Spell 01', blend: 0.14, time: [[2.03, 0.15], [2.32, 1.4], [2.52, 1.6]] },                     // 5 both arms up: the halo
  { file: M + '2H Magic Attack 01', blend: 0.12, time: [[2.48, 1.05], [2.66, 1.38], [2.98, 1.65], [3.3, 2.6]] },     //   and pushed at the target
]
export const PARTS = SHEET.map((p) => ({ ...p, blend: sec(p.blend), time: p.time.map(([t, f]) => [sec(t), f]) }))
export const END = sec(3.3), TAPS = [[0, 0.52], [0.43, 1.01], [0.93, 1.59], [1.52, 2.12], [2.03, 3.3]].map((l) => l.map(sec))
/** when = [second, how far], arm and fore = direction of upper arm and forearm, turning with her chest (x+ = her left). */
export const ARMS = [
  { side: 'Left', when: keys([[1.95, 0], [2.1, 0.6], [2.2, 0.6], [2.32, 0]]), arm: [0.72, -0.2, 0.66], fore: [0.4, 0.35, 0.85] }, // on the way up to the halo her left forearm would touch her shoulder
  { side: 'Left', when: keys([[0.4, 0], [0.48, 0.7], [0.58, 0.7], [0.68, 0]]), arm: [0.8, -0.42, 0.42], fore: [0.55, -0.2, 0.8] }, // her left hand would brush her side on the way up
  ...[1, -1].map((k) => ({ side: k > 0 ? 'Left' : 'Right', when: keys([[1.0, 0], [1.18, 0.9], [1.42, 0.9], [1.56, 0]]), arm: [0.82 * k, -0.3, 0.48], fore: [0.7 * k, 0.02, 0.72] })),
]
/** Rings leaving: [second, side, ring 0..2 counted from the elbow, way, aside in metres at the target]. */
export const SHOTS = keys([[0.2, 'R', 2, 'straight', 0.05], [0.25, 'R', 1, 'straight', -0.05], [0.68, 'L', 2, 'arc', 0.2], [0.73, 'L', 1, 'arc', -0.1],
  [1.23, 'R', 2, 'fan', -0.75], [1.23, 'R', 1, 'fan', -0.25], [1.23, 'L', 1, 'fan', 0.25], [1.23, 'L', 2, 'fan', 0.75], [1.79, 'R', 0, 'pierce', 0], [1.83, 'L', 0, 'pierce', 0], [1.87, 'R', 1, 'pierce', 0]])
export const HALO = [2.05, 2.3].map(sec), RELEASE = sec(2.63), BLAST = sec(2.8), HOME = [2.95, 3.22].map(sec)
export const second = (name, t) => name === 'Arcanist_Combo' ? t : /^Arcanist_Tap\d$/.test(name) ? t + TAPS[name.at(-1) - 1][0] : name === 'Arcanist_Finisher' ? t + TAPS[4][0] : null
export const range = (name) => name === 'Arcanist_Combo' ? [0, END] : TAPS[name === 'Arcanist_Finisher' ? 4 : name.at(-1) - 1]
