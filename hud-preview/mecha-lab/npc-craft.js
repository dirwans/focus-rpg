/* Craft Master: awak tungku, tanpa endhas (jendhela las ing ndhuwur dhadha), cerobong loro, lengen palu. Piksel = mecha/npc/craft-master_front.webp, sisih kiwa. */
import { kneeLinks } from '../../src/chars/mecha/gear3d.js'
const C = 540, N = 438, S = [262, 490], E = [182, 675], W = [150, 945], H = [368, 850], K = [345, 1075], A = [345, 1285]
const DARK = [540, 775], IRON = [431, 501], down = { A: [C, N], B: [C, N + 100] }, R = { n: 24, crease: 0.5, slab: 0.7 }, sym = (p) => [...p, ...p.slice().reverse().map(([x, y]) => [2 * C - x, y])], L = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1])
const T = (rows) => rows.map(([y, z]) => [y - N, z]), tex = (a, b) => ({ sd: { ax: [a - 200, b - 200], tex: true } })
const trunk = (slot, bone, y0, y1, poly, f, r, x) => ({ slot, mid: true, bone, a: 'Neck', loft: { ...down, ...R, n: 32, from: y0 - N, to: y1 - N, e: 2.5, wrap: 0.25, poly: sym(poly), front: T(f), rear: T(r), ...x } })
const limb = (slot, bone, b, P, Q, from, to, poly, x) => ({ slot, bone: '*' + bone, b: '*' + b, loft: { A: P, B: Q, ...R, from, to, poly, e: 2.5, wrap: 0.3, step: 8, ...x } })
const core = (slot, bone, b, span, w) => ({ slot, bone: '*' + bone, b: '*' + b, span, hull: { art: [...DARK, DARK[1] + 20, 0.2, 0.2], rows: [[0, w, w, w], [span, w * 0.9, w * 0.9, w * 0.9]] } })
const pin = (slot, bone, r, w, at, cap) => ({ slot, bone: '*' + bone, at, pin: { r, w, art: IRON, cap } })
const at = (x, y, z) => [x - C, N - y, z], chest = (x) => ({ slot: 'armor', bone: 'Spine2', a: 'Neck', ...x }), box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const bar = (x) => chest({ mid: true, at: at(x, 622, 280), rot: [9, 0, 0], plate: { O: [x, 622], p: box(x - 7, 545, x + 7, 698), t: 14, bevel: 3 } })
export default {
  palm: 1.02, hand: 0x55483f, plate: 0x5a2c24, shade: 0.68, spread: { all: 0.04, Walking: 0.12, Running: 0.2 },
  at: { C, N, S, E, W, H, K, A }, glow: (r, g, b) => Math.min(1, Math.max(0, r - b - 120) / 50) * (r > 205 ? 1 : 0),
  parts: [
    // awak tungku: kandel ing ngarep, sampinge nganggo gambar samping sing lengene wis dibusak
    trunk('armor', 'Spine2', 244, 752, [[462, 240], [425, 300], [335, 330], [328, 420], [328, 570], [345, 622], [398, 690], [425, 722], [455, 752]],
      [[244, 60], [275, 135], [310, 195], [350, 245], [400, 268], [450, 275], [505, 302], [600, 292], [700, 262], [735, 240], [752, 200]], [[244, 50], [280, 105], [340, 140], [500, 150], [620, 130], [700, 90], [752, 60]], { n: 40, e: 2.7, sharp: 2.9, ...tex(1005, 1005) }),
    trunk('armor', 'Spine', 728, 812, [[452, 720], [452, 815]], [[728, 118], [812, 92]], [[728, 90], [812, 92]], { e: 2.1 }),
    trunk('pants', 'Hips', 748, 962, [[402, 742], [398, 775], [468, 822], [484, 880], [502, 965]], [[748, 100], [790, 128], [860, 118], [962, 62]], [[748, 100], [790, 128], [860, 118], [962, 62]]),
    // jendhela las lan pigura tungku: timbul tenan
    chest({ mid: true, at: at(540, 375, 248), rot: [-19, 0, 0], plate: { O: [540, 375], p: [[466, 341], [614, 341], [618, 410], [462, 410]], hole: [[480, 352], [600, 352], [603, 398], [477, 398]], t: 22, bevel: 4 } }),
    chest({ mid: true, at: at(540, 625, 278), rot: [9, 0, 0], plate: { O: [540, 625], p: [[456, 534], [624, 534], [640, 552], [640, 690], [622, 710], [458, 710], [440, 690], [440, 552]], hole: box(459, 552, 621, 692), t: 34, bevel: 7 } }),
    ...[489, 522, 555, 588].map(bar),
    chest({ at: at(372, 553, 205), ball: { r: 24, art: [372, 553] } }), chest({ at: at(395, 662, 232), ball: { r: 36, art: DARK } }),
    // cerobong: tabung abang, pipa bolong-bolong
    chest({ back: true, a: 'Neck', at: [0, 0, -186], loft: { A: [C, N], B: [C, N + 100], n: 20, crease: 0.6, step: 8, from: 384 - N, to: 604 - N, e: 2, deep: 1, wrap: 0.1, poly: [[332, 380], [434, 380], [434, 548], [418, 572], [408, 606], [360, 606], [350, 572], [332, 548]] } }),
    chest({ back: true, at: [0, 0, -182], loft: { A: [C, N], B: [C, N + 100], n: 20, crease: 0.6, step: 6, from: 212 - N, to: 392 - N, e: 2, deep: 1, wrap: 0.1, poly: [[345, 208], [414, 208], [414, 394], [345, 394]] } }),
    chest({ mid: true, back: true, at: at(540, 450, -146), hull: { art: [540, 372, 528, 1, 0.3], sect: 'plate', rows: [[-78, 72, -4, 14], [-70, 78, -4, 26], [66, 78, -4, 26], [78, 72, -4, 14]] } }),
    // pundhak
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [48, 0, 0], pin: { r: 118, w: 14, art: IRON } }, { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [30, 0, 0], pin: { r: 88, w: 22, art: DARK } }, { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [0, 0, 0], pin: { r: 50, w: 44, art: IRON } },
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', loft: { A: S, B: [S[0], S[1] + 100], ...R, n: 28, step: 7, from: -180, to: 46, e: 2.15, wrap: 0.3, front: [[-180, 28], [-150, 84], [-110, 118], [-60, 138], [0, 144], [46, 112]], rear: [[-180, 28], [-150, 78], [-110, 106], [-60, 122], [0, 122], [46, 96]], ...tex(445, 445), poly: [[290, 306], [306, 330], [304, 442], [250, 452], [218, 490], [206, 540], [130, 520], [122, 488], [140, 440], [152, 370], [190, 345], [250, 318]] } },
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [-76, 132, 0], rot: [0, 0, 32], hull: { art: [188, 340, 385, 0.5, 0.5], rows: [[-22, 13, 13, 13], [-16, 17, 17, 17], [8, 17, 17, 17], [12, 25, 25, 25], [24, 25, 25, 25]] } },
    // lengen
    core('armor', 'Arm', 'ForeArm', L(S, E), 30), limb('armor', 'Arm', 'ForeArm', S, E, 46, 184, [[196, 530], [302, 545], [290, 600], [262, 668], [176, 640], [172, 590]], { deep: 0.95, ...tex(440, 425) }),
    pin('gloves', 'ForeArm', 38, 68, [0, 0, 0]), pin('gloves', 'ForeArm', 48, 16, [66, 0, 0], [222, 672]), pin('gloves', 'ForeArm', 48, 16, [-66, 0, 0], [222, 672]),
    core('gloves', 'ForeArm', 'Hand', L(E, W), 34),
    limb('gloves', 'ForeArm', 'Hand', E, W, 34, 262, [[92, 705], [150, 700], [262, 736], [256, 830], [238, 960], [50, 960], [50, 890], [68, 780]], { e: 2.2, deep: [[34, 0.92], [80, 1.05], [262, 1.02]], ...tex(425, 530) }),
    limb('gloves', 'ForeArm', 'Hand', E, W, 70, 112, [[60, 740], [262, 736], [258, 790], [60, 790]], { e: 2.2, deep: 1.05, grow: 1.045 }), limb('gloves', 'ForeArm', 'Hand', E, W, 212, 256, [[48, 870], [246, 870], [240, 940], [48, 940]], { e: 2.2, deep: 1.02, grow: 1.05 }),
    { slot: 'gloves', bone: '*ForeArm', b: '*Hand', span: L(E, W), at: [-92, 0, 0], hull: { art: [88, 750, 872, 0.6, 0.35], sect: 'foot', rows: [[92, 12, 30, 30], [98, 17, 40, 40], [196, 17, 40, 40], [202, 12, 30, 30]] } },
    // pinggul lan pupu
    { slot: 'pants', bone: '*UpLeg', at: [26, 0, 0], ball: { r: 64, art: DARK } }, { slot: 'pants', bone: 'Hips', a: '*UpLeg', at: [70, 0, 0], pin: { r: 58, w: 26, art: DARK } }, pin('pants', 'UpLeg', 66, 14, [-64, 0, 0], [178, 858]),
    core('pants', 'UpLeg', 'Leg', L(H, K), 42),
    limb('pants', 'UpLeg', 'Leg', H, K, -66, 172, [[304, 782], [380, 782], [396, 830], [440, 905], [458, 940], [432, 1040], [370, 1000], [272, 998], [290, 900], [302, 830]], { e: 2.8, front: [[-66, 58], [-30, 104], [30, 122], [110, 112], [172, 84]], rear: [[-66, 58], [-30, 96], [30, 112], [110, 104], [172, 80]]}),
    // dhengkul, kempol, tungkak
    pin('boots', 'Leg', 44, 70, [0, 0, 0]), pin('boots', 'Leg', 52, 12, [68, 0, 0], [225, 1285]), pin('boots', 'Leg', 52, 12, [-68, 0, 0], [225, 1285]), core('boots', 'Leg', 'Foot', L(K, A), 38),
    ...kneeLinks({ span: L(K, A), w: 52, r: 58, art: [345, 1030, 1056, 0.6] }),
    limb('boots', 'Leg', 'Foot', K, A, -36, 88, [[268, 1036], [382, 1040], [386, 1165], [268, 1165]], { e: 3, front: [[-36, 74], [0, 100], [60, 104], [88, 84]], rear: [[-36, -40], [88, -40]]}),
    limb('boots', 'Leg', 'Foot', K, A, 48, 214, [[268, 1110], [390, 1120], [420, 1102], [452, 1120], [440, 1200], [412, 1244], [374, 1292], [262, 1292], [274, 1200]], { e: 2.8, front: [[48, 70], [90, 98], [130, 112], [180, 96], [214, 78]], rear: [[48, 84], [90, 108], [130, 88], [180, 66], [214, 58]], ...tex(1030, 988) }),
    pin('boots', 'Foot', 38, 64, [0, 0, 0]), pin('boots', 'Foot', 44, 12, [64, 0, 0], [225, 1285]), pin('boots', 'Foot', 44, 12, [-64, 0, 0], [225, 1285]),
    { slot: 'boots', bone: '*Foot', toe: '*ToeBase', loft: { A, B: [A[0], A[1] + 100], ...R, step: 8, from: 4, to: 102, e: 3.4, wrap: 0.2, poly: [[180, 1270], [470, 1270], [470, 1395], [180, 1395]], half: [[4, 50], [34, 70], [70, 84], [74, 94], [102, 96]], front: [[4, 70], [24, 128], [50, 190], [70, 212], [74, 222], [102, 226]], rear: [[4, 60], [40, 88], [70, 102], [74, 110], [102, 112]], ...tex(425, 425) } },
  ],
  hoses: [
    { mid: true, bone: 'Spine2', r: 44, p: [[470, 640, -152], [540, 640, -152], [610, 640, -152]] }, { bone: 'Spine2', r: 52, p: [[488, 640, -152], [494, 640, -152], [500, 640, -152]] }, { bone: 'Spine2', r: 34, p: [[430, 640, -151], [450, 640, -151], [470, 640, -152]] },
    { bone: 'Spine2', r: 23, open: 1, p: [[380, 216, -182], [380, 186, -182], [380, 162, -194], [380, 152, -222]] },
    { bone: 'Spine2', r: 23, ribs: 26, p: [[440, 640, -150], [392, 652, -158], [352, 694, -128], [336, 706, -60], [336, 706, 60], [346, 704, 150], [372, 690, 205], [395, 664, 232]] },
    { bone: 'Spine2', r: 10, p: [[446, 300, -100], [440, 262, -84], [456, 238, -40], [480, 236, 2], [482, 262, 14]] },
    { bone: 'Spine2', r: 15, p: [[356, 372, 160], [352, 330, 120], [362, 300, 60], [372, 296, 0], [378, 306, -70], [382, 330, -118]] },
    { bone: '*Arm', a: '*Arm', from: S, r: 9, p: [[158, 545, 0], [150, 640, 0]] },
  ],
}
