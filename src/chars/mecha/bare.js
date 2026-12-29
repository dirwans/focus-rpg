/* Awak polos Arctron: Warrior lan Ranger. Angka = piksel mecha/<class>_front.webp (788 x 1404), sisih kiwa gambar.
 * Sendhi gambar -> balung: N gulu, S pundhak, E sikut, W tangan, H pinggul, K dhengkul, A tungkak. */
import { ART } from './art.js'
import { kneeLinks } from './gear3d.js'
const rnd = { n: 16, crease: 0.5, slab: 0.7 }
const U = 1.04 // piksel gambar -> piksel balungan, padha kanggo kabeh bagean: wujude persis gambar
function body(o) {
  const { C, N, S, E, W, H, K, A } = o, sym = (p) => [...p, ...p.slice().reverse().map(([x, y]) => [2 * C - x, y])], down = { A: [C, N], B: [C, N + 100] }, dy = o.sideShift || 0
  const trunk = (slot, bone, y0, y1, poly, sd, x = {}) => ({ slot, mid: true, bone, a: 'Neck', loft: { ...down, ...rnd, n: 24, from: y0 - N, to: y1 - N, e: 2.5, wrap: 0.25, poly: sym(poly), ...sd, ...x } })
  const limb = (slot, bone, b, P, Q, from, to, poly, x = {}, y = {}) => ({ slot, bone: '*' + bone, b: '*' + b, loft: { A: P, B: Q, ...rnd, from, to, poly, e: 2.4, wrap: 0.3, step: 8, ...x }, ...y })
  const pin = (slot, bone, r, w, cap, at = [0, 0, 0]) => ({ slot, bone: '*' + bone, at, pin: { r, w, art: o.dark, cap } })
  // engsel gedhe: as peteng cilik + cakram ing loro pinggire, gambar cakrame saka samping
  const joint = (slot, bone, R, w, cap) => [pin(slot, bone, R * 0.8, w - 8), pin(slot, bone, R, 6, cap, [w - 6, 0, 0]), pin(slot, bone, R, 6, cap, [6 - w, 0, 0])]
  const L = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]), core = (slot, bone, b, span, y0, y1, w) => ({ slot, bone: '*' + bone, b: '*' + b, span, hull: { art: [...o.dark, o.dark[1] + 20, 0.2, 0.2], rows: [[y0, w, w, w], [y1, w * 0.9, w * 0.9, w * 0.9]] } })
  return [
    ...(o.extra || []).map((q) => ({ ...q, extra: true })),
    ...o.head.map((q) => ({ slot: 'helmet', bone: 'Head', a: 'Neck', ...q, ...(q.loft && { loft: { ...down, ...rnd, n: 24, wrap: 0.3, ...q.loft } }) })),
    trunk('armor', 'Neck', ...o.neck), trunk('armor', 'Spine2', ...o.chest), trunk('armor', 'Spine', ...o.belly), trunk('pants', 'Hips', ...o.pelvis),
    { slot: 'armor', mid: true, bone: 'Spine2', a: 'Neck', ring: o.collar },
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [34, 8, 0], pin: { r: o.joint, w: 50, art: o.dark } }, { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [44, 8, 0], pin: { r: o.joint + 4, w: 3, art: o.light } }, { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [58, 8, 0], pin: { r: o.joint + 4, w: 3, art: o.light } },
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', loft: { A: S, B: [S[0], S[1] + 100], ...rnd, e: 2.2, wrap: 0.3, step: 8, ...o.pad } },
    core('armor', 'Arm', 'ForeArm', L(S, E), 0, L(S, E), 25), limb('armor', 'Arm', 'ForeArm', S, E, ...o.upper), pin('gloves', 'ForeArm', 24, 27), core('gloves', 'ForeArm', 'Hand', L(E, W), 0, L(E, W) + 6, 20), limb('gloves', 'ForeArm', 'Hand', E, W, ...o.fore),
    { slot: 'pants', bone: '*UpLeg', at: [8, -6, 0], ball: { r: 42, art: o.dark } }, { slot: 'pants', bone: 'Hips', a: '*UpLeg', loft: { A: H, B: [H[0], H[1] + 100], ...rnd, e: 2.4, wrap: 0.3, ...o.hip } },
    core('pants', 'UpLeg', 'Leg', L(H, K), 20, L(H, K), 32), limb('pants', 'UpLeg', 'Leg', H, K, ...o.thigh), ...joint('boots', 'Leg', 45, o.kneeW, [140, 862]), core('boots', 'Leg', 'Foot', L(K, A), 0, L(K, A), 20), ...kneeLinks({ span: L(K, A), w: o.kneeW - 13, r: 41, art: o.linkArt }),
    // braket: nutup sela peteng ing antarane pupu, engsel lan kempol
    { slot: 'pants', back: true, bone: '*UpLeg', b: '*Leg', span: L(H, K), hull: { art: o.bracketArt, sect: 'plate', rows: [[L(H, K) - 92, 26, -14, 44], [L(H, K) - 62, 33, -14, 44], [L(H, K) - 40, 30, -14, 34], [L(H, K) - 28, 24, -14, 26]] } },
    { slot: 'boots', back: true, bone: '*Leg', b: '*Foot', span: L(K, A), hull: { art: o.bracketArt, sect: 'plate', rows: [[26, 24, -12, 26], [40, 30, -12, 34], [66, 32, -12, 42], [96, 24, -12, 40]] } },
    limb('boots', 'Leg', 'Foot', K, A, ...o.knee), limb('boots', 'Leg', 'Foot', K, A, ...o.shin), ...joint('boots', 'Foot', 42, o.ankleW, [100, 1220]),
    { slot: 'boots', bone: '*Foot', toe: '*ToeBase', loft: { A: [A[0], A[1]], B: [A[0], A[1] + 100], ...rnd, n: 20, step: 8, from: -16, to: 1387 - A[1], e: 2.8, wrap: 0.2, poly: [[60, 1200], [420, 1200], [420, 1395], [60, 1395]], half: o.sole, front: o.toe, rear: [[-16, 38], [50, 50], [150, 54]], sd: { ax: [100, 100], tex: true } } },
  ].map((q) => ({ fat: U, ky: U, ...q, ...(q.b && !q.ky && { ky: 1 }) }))
}
const url = (n) => ART + 'mecha/' + n

const side = (a, b, clip, tex) => ({ sd: { ax: [a, b], z: true, clip, tex } })
export const BODY = {
  warrior: { name: 'Warrior', height: 1, src: ['front', 'back', 'side'].map((k) => url(`warrior_${k}.webp`)), axis: 398, scale: 0.001366, palm: 0.68, hand: 0x4c4b4d, U,
    at: { C: 398, N: 204, S: [205, 265], E: [165, 430], W: [108, 620], H: [290, 570], K: [255, 870], A: [215, 1220] },
    glow: (r, g, b) => Math.min(1, Math.max(0, g - r - 22) / 40) * (g > 105 ? 1 : 0) },
  ranger: { name: 'Ranger', height: 205 / 220, src: ['front', 'back', 'side'].map((k) => url(`ranger_${k}.webp`)), axis: 391, scale: 0.001366, palm: 0.7, hand: 0x8a8886, U,
    at: { C: 391, N: 244, S: [226, 310], E: [184, 485], W: [116, 668], H: [300, 628], K: [272, 900], A: [246, 1236] },
    glow: (r, g, b) => Math.min(1, Math.max(0, r - b - 95) / 50) * (r > 190 ? 1 : 0) },
  technician: { name: 'Technician', shade: 0.62, height: 205 / 220, src: ['front', 'back', 'side'].map((k) => url(`technician_${k}.webp`)), axis: 367, scale: 0.001366, palm: 0.7, hand: 0x6e6b68, U,
    at: { C: 367, N: 244, S: [212, 325], E: [172, 505], W: [122, 690], H: [276, 640], K: [256, 915], A: [232, 1240] },
    glow: (r, g, b) => Math.min(1, Math.max(0, r - b - 95) / 50) * (r > 185 ? 1 : 0) },
}
BODY.warrior.parts = body({ ...BODY.warrior.at, dark: [255, 285], light: [300, 280], joint: 36, kneeW: 47, linkArt: [236, 1000, 1028, 0.5], bracketArt: [237, 1114, 1154, 0.4, 0.2], ankleW: 45, toe: [[-16, 44], [30, 60], [70, 76], [100, 98], [128, 126], [150, 144], [167, 146]], sole: [[-16, 35], [40, 41], [110, 46], [168, 47]],
  head: [{ loft: { from: -189, to: -34, step: 6, e: 2.2, sharp: 1.75, ...side(150, 150, [-62, 92], true), poly: [[330, 10], [466, 10], [466, 120], [436, 150], [416, 172], [380, 172], [360, 150], [330, 120]] } }],
  neck: [128, 200, [[352, 120], [352, 205]], { front: 44, rear: 52 }],
  chest: [178, 378, [[355, 170], [282, 182], [278, 300], [268, 340], [300, 392], [398, 392]], { front: [[-26, 46], [10, 84], [56, 112], [116, 122], [150, 104], [174, 70]], rear: [[-26, 60], [10, 104], [60, 130], [130, 118], [174, 72]] }],
  belly: [340, 528, [[300, 330], [300, 535]], side(150, 150, [-62, 92])],
  pelvis: [462, 630, [[296, 452], [290, 482], [348, 532], [352, 570], [374, 632]], side(150, 150, [-88, 100])],
  collar: { rx: 80, zf: 82, zb: 80, top: [14, 58, 96], low: -34, flare: 12, t: 14, rim: 165, art: [318, 0.5, 150, 180] },
  pad: { from: -92, to: 80, front: [[-92, 26], [-50, 60], [20, 66], [80, 24]], rear: [[-92, 26], [-50, 60], [20, 66], [80, 24]], sd: { ax: [130, 130], tex: true }, poly: [[238, 172], [238, 292], [185, 302], [134, 348], [124, 332], [134, 262], [168, 200]] },
  upper: [30, 168, [[160, 296], [246, 296], [238, 345], [202, 425], [138, 425], [148, 330]], { deep: 1 }],
  fore: [-34, 200, [[118, 396], [130, 440], [150, 466], [200, 466], [192, 512], [134, 626], [54, 632], [58, 600], [82, 500], [92, 436]], { deep: 0.95, sd: { ax: [108, 166], tex: true } }],
  hip: { from: -80, to: 34, deep: 2.1, poly: [[282, 484], [300, 520], [296, 556], [252, 606], [244, 562], [258, 516]] },
  thigh: [-22, 256, [[246, 600], [282, 546], [312, 546], [352, 610], [346, 700], [320, 830], [226, 830], [230, 700]], side(168, 140, [-84, 76])],
  knee: [-74, 64, [[220, 850], [238, 798], [284, 798], [294, 860], [274, 936], [236, 936], [220, 896]], { sharp: 1.8, ...side(140, 100, [20, 96], true) }],
  shin: [36, 344, [[198, 905], [232, 952], [280, 918], [312, 900], [312, 990], [264, 1160], [244, 1220], [176, 1220], [192, 1150], [192, 960]], side(140, 100, [-84, 72], true)] })
BODY.ranger.parts = body({ ...BODY.ranger.at, dark: [235, 340], light: [320, 350], joint: 33, kneeW: 42, linkArt: [256, 1046, 1074, 0.45], bracketArt: [253, 1121, 1161, 0.4, 0.2], ankleW: 40, toe: [[-16, 40], [30, 56], [62, 72], [90, 94], [115, 120], [136, 138], [151, 140]], sole: [[-16, 32], [40, 38], [100, 43], [151, 45]],
  head: [{ loft: { from: -197, to: -22, step: 6, e: 2.1, sharp: 1.55, slab: 0, front: [[-197, 12], [-180, 50], [-145, 80], [-100, 94], [-60, 86], [-22, 50]], rear: [[-197, 20], [-170, 60], [-125, 78], [-70, 68], [-22, 42]], poly: [[336, 40], [446, 40], [446, 180], [418, 206], [402, 224], [380, 224], [364, 206], [336, 180]] } },
    { at: [-57, 112, 0], pin: { r: 26, w: 13, art: [320, 300] } }, { at: [-64, 112, 0], pin: { r: 15, w: 11, art: [235, 340] } },
    { at: [-68, 118, -6], rot: [-12, 0, 3], hull: { art: [320, 292, 312, 0.5, 0.5], rows: [[-122, 1.2, 2, 2], [-50, 4, 8, 7], [-6, 6, 13, 12], [16, 4, 8, 8]] } }],
  neck: [160, 256, [[338, 160], [338, 262]], { front: 42, rear: 50 }],
  chest: [226, 408, [[340, 214], [286, 232], [276, 300], [270, 372], [316, 414], [391, 392]], { front: [[-18, 44], [20, 86], [74, 108], [118, 98], [164, 60]], rear: [[-18, 60], [30, 96], [96, 96], [164, 54]] }],
  belly: [376, 606, [[262, 368], [262, 420], [300, 500], [298, 612]], { front: [[132, 60], [196, 60], [276, 54], [362, 60]], rear: [[132, 56], [236, 48], [362, 60]] }],
  pelvis: [536, 696, [[296, 528], [284, 560], [340, 604], [348, 640], [372, 700]], { front: [[292, 54], [336, 72], [386, 68], [452, 30]], rear: [[292, 54], [346, 80], [396, 78], [452, 34]] }],
  collar: { rx: 70, zf: 70, zb: 72, top: [-10, 34, 56], low: -46, flare: 10, t: 12, rim: 296, art: [318, 0.5, 296, 310] },
  pad: { from: -88, to: 62, front: [[-88, 22], [-46, 50], [20, 50], [62, 18]], rear: [[-88, 22], [-46, 50], [20, 50], [62, 18]], poly: [[204, 220], [232, 230], [242, 286], [212, 330], [160, 374], [152, 360], [166, 290], [180, 250]] },
  upper: [34, 180, [[180, 366], [264, 366], [256, 410], [218, 480], [148, 480], [166, 420]], { deep: 0.95 }],
  fore: [-26, 192, [[126, 456], [140, 500], [160, 530], [212, 520], [210, 560], [156, 680], [76, 680], [82, 640], [104, 560], [112, 490]], { deep: 0.9 }],
  hip: { from: -76, to: 40, deep: 1.9, poly: [[284, 552], [292, 600], [262, 630], [240, 670], [236, 630], [252, 580]] },
  thigh: [-26, 230, [[240, 660], [262, 606], [300, 596], [340, 640], [372, 700], [366, 760], [342, 850], [238, 850], [234, 720]], { deep: [[-26, 1], [90, 1], [230, 0.95]] }],
  knee: [-86, 90, [[240, 880], [262, 812], [298, 812], [318, 880], [312, 930], [288, 994], [252, 994], [240, 930]], { sharp: 1.8, front: [[-86, 60], [-10, 80], [90, 62]], rear: -20 }],
  shin: [48, 330, [[218, 950], [250, 1000], [292, 1000], [318, 950], [346, 960], [346, 1040], [306, 1130], [306, 1236], [206, 1236], [234, 1130], [218, 1040]], side(140, 100, [-78, 62], true)] })
// Technician: gambar mburi dhewe, dadi alat ing sabuk lan ing lengen kiwa digawe saka gambare. px(x, y, z) = panggonan ing gambar -> geseran saka gulu
const px = (x, y, z) => [x - 367, 244 - y, z], belt = (x) => ({ slot: 'pants', bone: 'Hips', a: 'Neck', ...x })
const tool = (x, y, z, rows, art, sect = 'keel') => ({ slot: 'armgun', only: 'Left', bone: '*ForeArm', b: '*Hand', span: Math.hypot(50, 185), at: [x, y, z], hull: { art, sect, rows } })
const can = (x) => belt({ mid: true, back: true, at: px(x, 524, -92), hull: { art: [x, 524, 634, 1, 0.5], rows: [[0, 13, 13, 13], [6, 19, 19, 19], [22, 20, 20, 20], [24, 17, 17, 17], [84, 17, 17, 17], [86, 20, 20, 20], [104, 19, 19, 19], [110, 13, 13, 13]] } })
BODY.technician.parts = body({ ...BODY.technician.at, dark: [246, 335], light: [285, 330], joint: 33, kneeW: 44, linkArt: [272, 905, 940, 0.6], bracketArt: [272, 856, 892, 0.6, 0.2], ankleW: 41, toe: [[-16, 40], [30, 56], [62, 72], [90, 94], [115, 120], [134, 138], [147, 140]], sole: [[-16, 34], [40, 42], [100, 50], [147, 54]],
  head: [{ loft: { from: -197, to: -24, step: 6, e: 2.15, sharp: 1.6, slab: 0, front: [[-197, 14], [-180, 50], [-145, 80], [-100, 92], [-60, 88], [-24, 54]], rear: [[-197, 24], [-170, 64], [-125, 82], [-70, 72], [-24, 44]], poly: [[312, 44], [422, 44], [422, 185], [400, 212], [382, 224], [352, 224], [334, 212], [312, 185]] } },
    { at: [-58, 110, 0], pin: { r: 28, w: 13, art: [303, 130] } }, { at: [-66, 110, 0], pin: { r: 16, w: 10, art: [246, 335] } },
    { at: [-66, 136, -6], rot: [-10, 0, 3], hull: { art: [304, 16, 98, 0.5, 0.5], rows: [[-98, 1.2, 2, 2], [-44, 4, 8, 7], [-8, 6, 13, 12], [14, 4, 8, 8]] } }],
  neck: [160, 256, [[314, 160], [314, 262]], { front: 42, rear: 50 }],
  chest: [226, 414, [[316, 220], [262, 240], [252, 300], [250, 372], [288, 424], [367, 400]], { front: [[-18, 44], [20, 84], [74, 108], [122, 100], [170, 62]], rear: [[-18, 62], [30, 98], [96, 100], [170, 58]] }],
  belly: [382, 612, [[244, 380], [244, 432], [276, 500], [276, 618]], { front: [[138, 60], [200, 60], [280, 56], [368, 62]], rear: [[138, 58], [240, 50], [368, 62]] }],
  pelvis: [540, 702, [[274, 536], [266, 566], [316, 606], [326, 650], [350, 706]], { front: [[296, 56], [340, 74], [390, 70], [458, 30]], rear: [[296, 58], [350, 82], [400, 80], [458, 34]] }],
  collar: { rx: 74, zf: 70, zb: 74, top: [-12, 48, 62], low: -46, flare: 10, t: 13, rim: 345, art: [318, 0.5, 325, 362] },
  pad: { from: -76, to: 78, front: [[-76, 22], [-34, 52], [30, 52], [78, 14]], rear: [[-76, 22], [-34, 52], [30, 52], [78, 14]], poly: [[196, 248], [224, 260], [240, 290], [234, 302], [206, 316], [190, 346], [150, 386], [134, 405], [128, 396], [144, 340], [146, 300], [166, 268]] },
  upper: [40, 166, [[165, 376], [250, 376], [242, 420], [205, 492], [138, 492], [150, 430]], { deep: 0.95 }],
  fore: [-26, 190, [[116, 474], [128, 478], [140, 505], [152, 535], [206, 530], [200, 570], [166, 690], [166, 704], [82, 704], [86, 640], [98, 560], [104, 500]], { deep: 0.9 }],
  hip: { from: -40, to: 58, deep: 1.6, poly: [[258, 602], [274, 610], [264, 650], [238, 700], [222, 692], [240, 642]] },
  thigh: [-24, 228, [[216, 672], [238, 618], [276, 608], [316, 652], [350, 712], [346, 770], [322, 872], [214, 872], [206, 720]], { deep: [[-26, 1], [90, 1], [230, 0.95]] }],
  knee: [-88, 78, [[228, 895], [242, 832], [278, 832], [298, 895], [290, 940], [272, 990], [238, 990], [228, 945]], { sharp: 1.8, front: [[-88, 58], [-10, 80], [78, 62]], rear: -20 }],
  shin: [48, 324, [[206, 965], [238, 1012], [272, 1012], [300, 965], [328, 980], [324, 1050], [294, 1120], [290, 1240], [186, 1240], [212, 1130], [204, 1060]], side(140, 100, [-78, 62], true)],
  extra: [
    // eri pundhak
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [0, 62, 0], blade: { O: [212, 262], A: [214, 262], B: [186, 214], deep: 0.7, p: [[183, 213], [196, 211], [216, 235], [232, 268], [204, 268], [193, 240]] } },
    // tas samping lan cilik ing ngarep sabuk
    belt({ at: px(243, 533, 0), rot: [0, 0, -5], hull: { art: [237, 533, 638, 1, 0.55], sect: 'foot', rows: [[0, 22, 30, 30], [8, 27, 38, 38], [92, 27, 38, 38], [104, 21, 30, 30]] } }),
    belt({ at: px(287, 552, 58), rot: [0, -24, 0], hull: { art: [284, 553, 602, 1, 0.6], sect: 'foot', rows: [[0, 16, 14, 14], [5, 20, 19, 16], [42, 20, 19, 16], [50, 15, 13, 13]] } }),
    // mburi sabuk: tas tengah, tabung loro, piranti layar
    belt({ mid: true, back: true, at: px(367, 526, -76), hull: { art: [367, 527, 608, 1, 0.5], sect: 'foot', rows: [[0, 32, 16, 18], [8, 38, 16, 28], [70, 38, 16, 28], [82, 30, 16, 18]] } }),
    can(292), can(251),
    belt({ mid: true, back: true, at: px(450, 524, -80), rot: [0, -16, 0], hull: { art: [450, 525, 626, 0.95, 0.3], sect: 'foot', rows: [[0, 28, 8, 12], [6, 34, 10, 18], [90, 34, 10, 18], [102, 26, 8, 12]] } }),
    // bedhil lengen kiwa, barang dhewe (slot armgun), dudu bagean awak: bodi, tutup dawa, laras loro (gambar sisih tengen, diwalik)
    tool(-54, -34, 0, [[0, 14, 14, 14], [10, 21, 24, 24], [92, 21, 24, 24], [108, 13, 16, 16]], [642, 575, 672, -1, 0.5]),
    tool(-76, 4, 0, [[-8, 4, 7, 7], [10, 11, 15, 15], [130, 12, 16, 16], [150, 8, 11, 11]], [662, 520, 650, -1, 0.4]),
    tool(-58, -138, 9, [[0, 7, 7, 7], [52, 6, 6, 6], [56, 3, 3, 3]], [670, 655, 710, -1, 1]), tool(-76, -146, -7, [[0, 7, 7, 7], [66, 6, 6, 6], [70, 3, 3, 3]], [680, 660, 735, -1, 1]),
  ] })
