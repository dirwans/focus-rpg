/* Set 42 Warrior with a shoe built from separate plates: ankle, instep, toe cap, heel and sole each stand out, so every seam shows. Only the shoe differs from set42.js, and only pages that ask for it use it.
 * Pictures: facing/lv42_front|back.webp, as in set42.js. rows = [y down, half width, front, back] in pixels of the picture. */
import set42 from './set42.js'
const shoe = { slot: 'boots', bone: '*Foot', toe: '*ToeBase', ky: 0.77, fat: 1.02 }
const SHOE = [
  { ...shoe, back: true, hull: { sect: 'foot', art: [268, 1262, 1312, 0.4, 0.3], rows: [[-34, 38, 35, 42], [24, 47, 50, 53], [80, 53, 88, 62], [112, 56, 112, 68], [138, 56, 118, 70]] } }, // ankle and inner shoe, dark
  { ...shoe, hull: { sect: 'plate', art: [232, 1318, 1366, 0.8, 0.3], rows: [[-6, 20, 60, -34], [24, 41, 84, -26], [64, 48, 112, -44], [90, 42, 126, -66]] } }, // instep
  { ...shoe, hull: { sect: 'foot', art: [232, 1370, 1428, 0.8, 0.2], rows: [[74, 38, 130, -24], [84, 58, 152, -28], [112, 67, 166, -32], [134, 68, 170, -34]] } }, // toe cap
  { ...shoe, hull: { sect: 'foot', art: [232, 1322, 1364, 0.7, 0.2], rows: [[36, 40, -30, 70], [48, 54, -26, 85], [110, 63, -22, 91], [134, 63, -22, 89]] } }, // heel
  { ...shoe, back: true, hull: { sect: 'foot', art: [268, 1408, 1448, 0.5, 0.2], rows: [[126, 67, 171, 88], [132, 75, 181, 96], [149, 75, 181, 96], [153, 70, 175, 91]] } }, // sole, dark
  { ...shoe, back: true, pin: { r: 21, w: 59, art: [268, 1285] }, at: [0, 6, 0] }, // ankle disc
]
export default { ...set42, parts: [...set42.parts.filter((q) => q.bone !== '*Foot'), ...SHOE] }
