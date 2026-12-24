/* Quest Manager: android kuru, sirah sirip karo loro lensa kuning, tabung data lan antena ing geger. Piksel = mecha/npc/quest-manager_front.webp, sisih kiwa.
 * Raine manut gambar NGAREP (gambar samping kaya tengkorak, ora dienggo). */
import { kit } from './npc-parts.js'
const J = { C: 540, N: 293, S: [380, 400], E: [340, 590], W: [312, 785], H: [425, 705], K: [418, 990], A: [410, 1288] }, { S, E, W, H, K, A } = J, CAP = [170, 995]
const { mid, limb, pin, joint, core, pad, foot, links, head, chest, at, tex } = kit(J, { dark: [540, 600], iron: [380, 400] })
const eye = (y, r) => [{ slot: 'helmet', mid: true, bone: 'Head', a: 'Neck', at: at(540, y, 92), rot: [0, 90, 0], pin: { r: r + 6, w: 10, art: [380, 400] } }, { slot: 'helmet', mid: true, bone: 'Head', a: 'Neck', at: at(540, y, 101), gem: { O: [0, 0], h: 7, tint: [0xd07a10, 0xfff0b0], p: Array.from({ length: 10 }, (_, i) => [Math.sin(i * Math.PI / 5) * r, -Math.cos(i * Math.PI / 5) * r]) } }]
const Z = -128
export default {
  at: J, height: 1.02, shade: 0.8, palm: 0.8, hand: 0x5c5148, plate: 0x3b3f5c, steel: 0x5d5044, edge: 0x4a4036, spread: { all: 0.03, Running: 0.1 },
  glow: () => 0,
  parts: [
    head(168, 292, [[518, 164], [492, 190], [483, 230], [494, 264], [518, 294], [540, 296]], [[168, 52], [200, 84], [235, 94], [270, 92], [292, 74]], [[168, 14], [200, 38], [235, 42], [270, 18], [292, -20]], { e: 2.2 }),
    { slot: 'helmet', bone: 'Head', a: 'Neck', at: at(486, 235, 20), pin: { r: 30, w: 10, art: [380, 400], cap: [190, 235] } }, ...eye(238, 15), ...eye(269, 12),
    mid('armor', 'Spine2', 352, 556, [[472, 350], [414, 364], [408, 440], [420, 482], [446, 545], [500, 560]], [[352, 50], [400, 100], [455, 118], [500, 102], [556, 56]], [[352, 60], [400, 88], [460, 88], [556, 46]], { n: 32, sharp: 2 }),
    // tabung data malang ing geger
    { slot: 'armor', mid: true, back: true, bone: 'Spine2', a: 'Neck', at: at(372, 310, Z), rot: [0, 0, 90], loft: { A: [372, 310], B: [708, 310], n: 20, crease: 0.6, step: 7, from: 2, to: 334, e: 2, deep: 1, wrap: 0.1, poly: [[368, 268], [712, 268], [712, 356], [368, 356]] } },
    chest({ mid: true, back: true, at: at(540, 400, -84), hull: { art: [540, 340, 455, 1, 0.4], sect: 'foot', rows: [[-58, 38, -4, 18], [-44, 44, -4, 34], [40, 42, -4, 34], [56, 34, -4, 14]] } }),
    mid('pants', 'Hips', 626, 782, [[450, 622], [452, 652], [500, 690], [498, 740], [518, 786]], [[626, 48], [685, 78], [740, 64], [782, 34]], [[626, 48], [685, 74], [740, 62], [782, 34]], { sharp: 2 }),
    pin('armor', 'Shoulder', 24, 42, [34, 0, 0], undefined, { a: '*Arm' }), pin('armor', 'Shoulder', 36, 36, [0, 0, 0], CAP, { a: '*Arm', rot: [0, 90, 0] }),
    core('armor', 'Arm', S, E, 16), limb('armor', 'Arm', S, E, 440, 566, [[344, 436], [404, 440], [396, 500], [372, 570], [322, 562], [334, 500]], { deep: 0.95, e: 2.1 }), ...joint('gloves', 'ForeArm', 26, 28, CAP), core('gloves', 'ForeArm', E, W, 16),
    limb('gloves', 'ForeArm', E, W, 622, 786, [[292, 620], [368, 626], [362, 690], [338, 790], [280, 790], [288, 700]], { deep: 0.85, e: 3, ...tex(312, 376) }),
    { slot: 'pants', bone: '*UpLeg', at: [14, 0, 0], ball: { r: 38, art: [540, 600] } }, { slot: 'pants', bone: 'Hips', a: '*UpLeg', at: [44, 0, 0], pin: { r: 26, w: 26, art: [380, 400] } }, ...joint('pants', 'UpLeg', 44, 30, CAP), core('pants', 'UpLeg', H, K, 20),
    limb('pants', 'UpLeg', H, K, 670, 960, [[398, 666], [440, 668], [462, 700], [468, 760], [452, 900], [430, 964], [384, 928], [382, 820], [392, 700]], { e: 3, f: [[670, 28], [720, 58], [850, 58], [960, 42]], r: [[670, 28], [720, 54], [850, 50], [960, 38]] }),
    ...joint('boots', 'Leg', 32, 36, CAP), core('boots', 'Leg', K, A, 18), ...links(28, 36, [420, 975, 1030, 0.6]),
    limb('boots', 'Leg', K, A, 962, 1082, [[380, 960], [434, 962], [446, 1020], [422, 1084], [394, 1084], [382, 1020]], { e: 3, sharp: 1.8, f: [[962, 40], [1000, 70], [1040, 62], [1082, 42]], r: -12 }),
    limb('boots', 'Leg', K, A, 1034, 1256, [[382, 1036], [442, 1030], [472, 1080], [472, 1112], [446, 1180], [440, 1258], [384, 1258], [382, 1120]], { e: 2.8, sharp: 2.1, f: [[1034, 28], [1085, 44], [1200, 36], [1256, 30]], r: [[1034, 30], [1085, 46], [1160, 32], [1200, 20], [1256, 18]], ...tex(365, 347) }),
    ...joint('boots', 'Foot', 28, 34, CAP), foot(1296, [[1296, 24], [1325, 38], [1360, 50], [1387, 54]], [[1296, 34], [1320, 70], [1350, 104], [1387, 132]], [[1296, 26], [1340, 46], [1387, 54]], 345),
  ],
  slabs: [
    { bone: '*Shoulder', a: '*Arm', from: S, view: 'side', O: [350, 410], at: [336, 410, 0], t: 12, bevel: 8, rot: [0, 0, 5], p: [[320, 338], [376, 336], [396, 380], [386, 470], [346, 486], [306, 470], [300, 390]] },
    { mid: true, bone: 'Head', slot: 'helmet', view: 'side', O: [370, 235], at: [540, 235, 0], t: 30, bevel: 5, edge: 0x3c4266, p: [[392, 176], [430, 168], [470, 104], [480, 108], [474, 214], [452, 206], [420, 188]] },
  ],
  hoses: [
    { mid: true, bone: 'Spine', r: 32, ribs: 28, p: [[540, 545, 0], [540, 590, 6], [540, 640, 0]] }, { bone: 'Spine', r: 8, p: [[478, 548, 30], [470, 590, 40], [486, 648, 30]] }, { bone: 'Spine', r: 8, p: [[486, 548, -30], [476, 590, -38], [490, 648, -30]] },
    { mid: true, bone: 'Neck', r: 20, ribs: 18, p: [[540, 360, 6], [540, 320, 18], [540, 280, 34]] }, { bone: 'Neck', r: 6, p: [[478, 360, 40], [500, 330, 44], [522, 290, 50]] }, { bone: 'Neck', r: 6, p: [[486, 356, -30], [506, 326, -16], [524, 280, 4]] },
    { bone: 'Spine2', r: 9, p: [[432, 336, -100], [430, 344, -50], [446, 356, 10], [490, 372, 62]] }, { bone: 'Spine2', r: 12, ribs: 13, p: [[458, 470, 78], [428, 506, 66], [410, 528, 40]] },
    { mid: true, bone: 'Spine2', r: 17, ribs: 15, p: [[420, 270, Z], [420, 230, Z], [420, 188, Z]] }, { mid: true, bone: 'Spine2', r: 4, p: [[420, 190, Z], [420, 178, Z], [420, 166, Z]] },
    ...[[630, 20], [665, 110], [604, 152]].flatMap(([x, y], i) => [{ mid: true, bone: 'Spine2', r: i === 2 ? 4 : 11, ribs: 13, p: [[x, 270, Z], [x, 238, Z], [x, 205, Z]] }, { mid: true, bone: 'Spine2', r: 3.4, p: [[x, 210, Z], [x, (210 + y) / 2, Z], [x, y, Z]] }]),
  ],
}
