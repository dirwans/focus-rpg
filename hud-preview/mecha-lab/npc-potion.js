/* Potion Merchant: awak botol kaca isi cairan ijo, sirah tutup botol, tameng lengkung ing geger. Piksel = mecha/npc/potion-merchant_front.webp, sisih kiwa. */
import { kit } from './npc-parts.js'
const J = { C: 540, N: 235, S: [285, 418], E: [205, 638], W: [128, 885], H: [385, 890], K: [400, 1092], A: [392, 1296] }, { S, E, W, H, K, A } = J, CAP = [255, 640], KN = [287, 1100], HUB = [287, 1300], DARK = [180, 640]
const { mid, limb, pin, joint, core, pad, foot, links, head, at, tex } = kit(J, { dark: DARK, iron: [180, 640] })
const Z = 32, O = [538, Z], BELLY = [[402, 122], [430, 160], [470, 199], [520, 227], [580, 242], [640, 246], [700, 240], [760, 222], [805, 194], [838, 150], [852, 110]], cut = (y0, d) => BELLY.filter(([y]) => y > y0).map(([y, r]) => [y - (y > 800 ? 8 : 0), r - d])
const flask = (o) => ({ mid: true, bone: 'Spine2', c: O, ...o })
export default {
  at: J, height: 1.02, shade: 0.95, palm: 0.86, hand: 0x35332f, plate: 0x2f5a5c, steel: 0x565c5b, edge: 0x2b4a4c, spread: { all: 0.05, Walking: 0.1, Running: 0.18 },
  glow: () => 0,
  skin: { patch: [540, 500] },
  parts: [
    // tutup botol = sirah
    head(44, 252, [[400, 36], [404, 116], [428, 130], [470, 132], [478, 176], [488, 180], [488, 252], [540, 252]], 0, 0, { n: 40, step: 4, e: 2, wrap: 0.1, front: undefined, rear: undefined, deep: 1, crease: 1.1 }),
    mid('pants', 'Hips', 838, 932, [[362, 836], [380, 872], [440, 912], [500, 934], [540, 934]], [[838, 156], [880, 126], [932, 40]], [[838, 156], [880, 126], [932, 40]], { e: 2.2 }), { slot: 'armor', mid: true, bone: 'Spine', a: 'Neck', at: at(540, 838, 20), ball: { r: 92, art: DARK } },
    // pundhak lan lengen
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', ball: { r: 44, art: DARK } }, pin('armor', 'Shoulder', 20, 52, [66, 18, 0], undefined, { a: '*Arm' }),
    pad(328, 432, [[214, 408], [224, 384], [264, 344], [318, 328], [362, 332], [346, 396], [292, 434]], [[328, 30], [350, 58], [390, 74], [432, 66]], [[328, 30], [350, 58], [390, 74], [432, 66]], { ...tex(455) }),
    core('armor', 'Arm', S, E, 24), limb('armor', 'Arm', S, E, 446, 622, [[208, 440], [308, 470], [262, 604], [206, 624], [150, 606]], { deep: 1, e: 2.2, ...tex(455) }), ...joint('gloves', 'ForeArm', 38, 38, CAP), core('gloves', 'ForeArm', E, W, 24),
    limb('gloves', 'ForeArm', E, W, 676, 894, [[96, 664], [238, 690], [184, 902], [90, 890], [102, 780]], { deep: 0.96, e: 2.3, ...tex(452, 468) }),
    // sikil
    { slot: 'pants', bone: '*UpLeg', at: [14, 0, 0], ball: { r: 52, art: DARK } }, { slot: 'pants', bone: 'Hips', a: '*UpLeg', at: [42, 10, 0], pin: { r: 42, w: 28, art: DARK } }, core('pants', 'UpLeg', H, K, 32),
    limb('pants', 'UpLeg', H, K, 864, 1066, [[322, 852], [346, 860], [420, 926], [472, 950], [466, 1005], [446, 1066], [360, 1066], [312, 1000], [298, 950], [302, 890]], { e: 2.5, f: [[864, 40], [910, 68], [980, 74], [1066, 52]], r: [[864, 40], [910, 68], [980, 72], [1066, 50]], ...tex(1047) }),
    ...joint('boots', 'Leg', 36, 44, KN), core('boots', 'Leg', K, A, 28), ...links(34, 42, [400, 1075, 1100, 0.6]),
    limb('boots', 'Leg', K, A, 1046, 1146, [[372, 1044], [430, 1044], [438, 1118], [404, 1148], [366, 1120]], { e: 2.4, f: [[1046, 44], [1080, 66], [1120, 62], [1146, 44]], r: -18 }),
    limb('boots', 'Leg', K, A, 1116, 1236, [[354, 1114], [452, 1114], [446, 1236], [360, 1236]], { deep: 1, e: 2.3, ...tex(490) }), limb('boots', 'Leg', K, A, 1222, 1312, [[350, 1220], [456, 1220], [452, 1312], [352, 1312]], { deep: 1.02, e: 2.3, grow: 1.04, ...tex(490) }),
    ...joint('boots', 'Foot', 30, 46, HUB), foot(1296, [[1296, 44], [1330, 56], [1360, 64], [1387, 68]], [[1296, 52], [1325, 92], [1350, 126], [1387, 146]], [[1296, 44], [1330, 56], [1387, 62]], 487),
  ],
  solids: [
    // cairan lan kaca
    flask({ shape: 'lathe', mat: 'liquid', plain: true, crease: 1.2, n: 48, p: [[612, 0], [612, 234], ...cut(612, 10), [846, 0]] }), flask({ shape: 'lathe', mat: 'surface', plain: true, p: [[610, 0], [610, 233], [614, 233]] }),
    { mid: true, bone: 'Spine2', shape: 'balls', mat: 'surface', plain: true, crease: 1, list: [[470, 706, 252, 11], [462, 678, 246, 7], [600, 668, 258, 9], [604, 690, 256, 7], [474, 764, 220, 6], [582, 764, 230, 8], [548, 640, 270, 6], [360, 660, 150, 8], [716, 670, 148, 8], [340, 700, 100, 6]].map(([x, y, z, r]) => { const i = BELLY.findIndex((q) => q[0] > y), [a, b] = [BELLY[i - 1], BELLY[i]], R = a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) - 11, d = (x - 538) * 0.95; return [538 + d, y, Z + Math.sqrt(R * R - d * d) - r * 0.35, r] }) },
    flask({ shape: 'lathe', mat: 'glass', plain: true, crease: 1.2, n: 56, p: [[212, 62], [260, 62], [310, 65], [350, 76], [385, 98], ...BELLY] }),
    flask({ shape: 'lathe', mat: 'lip', n: 40, p: [[180, 60], [180, 78], [210, 78], [214, 60], [180, 60]] }),
    // kurungan wesi
    flask({ shape: 'lathe', mat: 'steel', n: 56, p: [[398, 112], [398, 128], [410, 146], [432, 178], [444, 178], [440, 160], [418, 124], [398, 112]] }), flask({ shape: 'lathe', mat: 'steel', n: 56, p: [[796, 202], [796, 216], [822, 200], [846, 164], [866, 130], [866, 90], [846, 120], [796, 202]] }),
    ...[34, 90, 146].map((az) => ({ shape: 'rib', bone: 'Spine2', mat: 'steel', c: O, az, p: BELLY.slice(1, 10), t: 11 })),
    // tameng geger
    { mid: true, shape: 'dome', bone: 'Spine2', crease: 0.7, c: [545, 574], r: [181, 288], e: 2.35, z: -262, bow: 118, t: 18 },
    ...[430, 740].map((y) => ({ mid: true, shape: 'box', bone: 'Spine2', mat: 'steel', c: [540, y, y < 500 ? -178 : -172], s: [120, 34, 60] })),
  ],
}
