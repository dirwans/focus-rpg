/* Mining Supplier: awak bak bijih mbukak munggah isi watu, tanpa sirah, lampu tambang siji ing dhadha. Piksel = mecha/npc/mining-supplier_front.webp (amba 2000), sisih kiwa. */
import { kit } from './npc-parts.js'
const J = { C: 540, N: 240, S: [205, 505], E: [192, 737], W: [158, 1018], H: [412, 868], K: [400, 1068], A: [396, 1296] }, { S, E, W, H, K, A } = J, CAP = [290, 737], DARK = [540, 768]
const { mid, limb, pin, joint, core, foot, links, at, tex } = kit(J, { dark: DARK, iron: [195, 735] })
const lin = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] })
const rocks = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 26); rocks.push([540 + Math.sin(a) * r * 275, 226 - (i * 7 % 5) * 5 - (1 - r) * 34, Math.cos(a) * r * 245, 52 + (i * 11 % 7) * 6]) } rocks.push([420, 172, 40, 78], [650, 190, 90, 56], [520, 186, -90, 70])
const hop = (x) => ({ mid: true, bone: 'Spine2', ...x })
export default {
  at: J, height: 0.98, shade: 0.85, palm: 1.08, hand: 0x34302b, plate: 0x86601c, steel: 0x6a6660, edge: 0x6f4f18, spread: { all: 0.06, Walking: 0.1, Running: 0.17 },
  glow: () => 0,
  skin: { W: 2000, ax: 556, patch: [420, 280] },
  parts: [
    // bak
    mid('armor', 'Spine2', 216, 740, [[270, 210], [270, 745], [540, 745]], 0, 0, { n: 56, e: 14, wrap: 0.02, slab: 0.4, step: 14, half: lin([-24, 366], [500, 194]), front: lin([-24, 336], [500, 180]), rear: lin([-24, 336], [500, 180]), ...tex(1316) }),
    mid('armor', 'Spine', 728, 792, [[392, 726], [396, 756], [416, 794]], [[728, 140], [792, 108]], [[728, 140], [792, 108]], { e: 4 }),
    mid('pants', 'Hips', 780, 898, [[440, 780], [446, 846], [496, 868], [506, 900]], [[780, 88], [850, 92], [898, 56]], [[780, 88], [850, 88], [898, 50]], { e: 3 }),
    // lengen
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', at: [4, 0, 0], ball: { r: 74, art: DARK } },
    core('armor', 'Arm', S, E, 40), limb('armor', 'Arm', S, E, 562, 724, [[146, 560], [264, 590], [258, 640], [242, 726], [148, 722]], { deep: 1, e: 2.3, ...tex(530, 490) }), ...joint('gloves', 'ForeArm', 46, 48, CAP), core('gloves', 'ForeArm', E, W, 36),
    limb('gloves', 'ForeArm', E, W, 756, 1022, [[88, 742], [270, 752], [268, 900], [244, 1030], [74, 1014], [92, 850]], { deep: 1, e: 2.15, step: 7, ...tex(500, 548) }),
    // sikil
    { slot: 'pants', bone: '*UpLeg', at: [20, 0, 0], ball: { r: 56, art: DARK } }, { slot: 'pants', bone: 'Hips', a: '*UpLeg', at: [48, 10, 0], pin: { r: 44, w: 32, art: DARK } }, core('pants', 'UpLeg', H, K, 42),
    limb('pants', 'UpLeg', H, K, 808, 1050, [[360, 802], [386, 802], [444, 862], [488, 936], [466, 1054], [350, 1050], [350, 850]], { e: 2.6, f: [[808, 44], [860, 74], [950, 82], [1050, 74]], r: [[808, 44], [860, 74], [950, 80], [1050, 66]], ...tex(1308) }),
    ...joint('boots', 'Leg', 46, 58), core('boots', 'Leg', K, A, 42), ...links(46, 54, [448, 1060, 1078, 0.4]),
    limb('boots', 'Leg', K, A, 1016, 1138, [[338, 1014], [426, 1014], [430, 1138], [342, 1138]], { e: 4.5, f: [[1016, 84], [1050, 106], [1110, 104], [1138, 92]], r: -40 }),
    limb('boots', 'Leg', K, A, 1090, 1300, [[322, 1084], [486, 1090], [486, 1300], [320, 1300]], { deep: 1, e: 2.5, ...tex(1308) }),
    ...joint('boots', 'Foot', 40, 56), foot(1262, [[1262, 74], [1310, 88], [1350, 96], [1387, 98]], [[1262, 86], [1300, 130], [1330, 160], [1387, 172]], [[1262, 72], [1387, 78]], 548),
  ],
  solids: [
    // bibir bak, jeron peteng, watu
    hop({ shape: 'frame', x: 387, z: 356, w: 34, y: [188, 224], crease: 0.3 }), hop({ shape: 'box', mat: 'dark', plain: true, c: [540, 214, 0], s: [710, 6, 650] }), hop({ shape: 'rocks', mat: 'rock', crease: 0.01, list: rocks }),
    // lampu tambang lan palange
    hop({ shape: 'lathe', axis: 'z', c: [540, 664], mat: 'edge', p: [[170, 0], [170, 104], [286, 104], [294, 98], [294, 84], [280, 82], [280, 0]] }), hop({ shape: 'lathe', axis: 'z', c: [540, 664], mat: 'lamp', plain: true, crease: 1, p: [[278, 84], [292, 74], [302, 52], [308, 26], [310, 0]] }),
    // bongkot pundhak
    { shape: 'lathe', axis: 'x', bone: '*Shoulder', a: '*Arm', from: S, c: [500, 0], crease: 0.4, skin: { ax: 545 }, p: [[320, 0], [320, 132], [262, 132], [224, 120], [188, 96], [176, 78], [180, 60], [200, 0]] },
  ],
  hoses: [624, 704].flatMap((y) => [{ mid: true, bone: 'Spine2', r: 9, p: [[428, y - 14, 240], [430, y, 296], [450, y, 322], [540, y, 326], [630, y, 322], [650, y, 296], [652, y - 14, 240]] }]),
}
