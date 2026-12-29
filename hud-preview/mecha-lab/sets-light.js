/* Set gear Ranger lan Technician (1, 32, 42, 55). Gambar mung ana potongan (dhadha, rok, sarung tangan, sepatu, helm), ora ana awak wutuh utawa mburi:
 * dhasare wujud awak polos sing diwarnai manut set, banjur potongan asli dipasang ing ndhuwure. Atlas digawe make-set-art.py; angka x >= 800 = potongan gear. */
import { ART } from './art.js'
import { BODY } from './bare.js'

const PX = 0.001366, U = 1.04, hot = { amber: (r, g, b) => Math.min(1, Math.max(0, r - b - 120) / 50) * (r > 222 && g > 125 ? 1 : 0), cyan: (r, g, b) => Math.min(1, Math.max(0, Math.min(g, b) - r - 70) / 50) * (g > 160 ? 1 : 0), blue: (r, g, b) => Math.min(1, Math.max(0, b - r - 110) / 50) * (b > 225 && g > 120 ? 1 : 0) }
const src = (n) => ['front', 'back', 'side'].map((k) => `${ART}mecha/sets/${n}_${k}.webp`)

function light(cls, id, o) {
  const b = BODY[cls], { C, N, S, E, W } = b.at, front = o.face, keep = b.parts.filter((q) => !q.extra && !(q.loft && (q.bone === '*Shoulder' || q.bone === '*ForeArm')) && !(front && q.slot === 'helmet' && q.loft))
  const base = keep.map((q) => ({ ...q, fat: (q.fat || 1) * (q.slot === 'helmet' ? 1 : q.loft ? 1.07 : 1.02), ...(q.toe && { ky: U }) }))
  const t = o.top, D = ([x, y]) => [x - o.C, y], A0 = [o.C, t], up = { a: 'Neck', fat: U, ky: U }
  // tameng dhadha: gambar asli, dadi lapisan ing ngarep awak
  const plate = (bone, y0, y1, w, z) => ({ slot: 'armor', bone, mid: true, ...up, loft: { A: A0, B: [o.C, t + 100], n: 24, crease: 0.5, slab: 0.6, wrap: 0.3, e: 2.6, step: 6, from: y0, to: y1, poly: [[w * 0.6, 0], [w * 0.6, t - 12], [w, t + 42], [w, t + 100], [62, t + 176], [62, 465]].flatMap(([x, y], i, P) => i ? [] : [...P.map(([x, y]) => [o.C + x, y]), ...P.slice().reverse().map(([x, y]) => [o.C - x, y])]), front: z, rear: -20 } })
  const Sa = [o.C - (C - S[0]), t + S[1] - N], hip = (q, x, z, yaw, k, s = 1, roll = 0, lean = 0) => { const [ox, oy] = q.O; return { slot: 'pants', bone: 'Hips', a: 'Neck', fat: U * s, ky: U, at: [x, N - 552 - (oy - 485), z], rot: [lean, yaw, roll], shell: { p: q.p, O: q.O, thick: 11 }, hinge: [0, 0, 0], swing: { k, follow: true } } }
  const cen = (p) => ({ p, O: [p.reduce((s, q) => s + q[0], 0) / p.length, Math.min(...p.map((q) => q[1])) + 10] }), inner = cen(o.inner), outer = cen(o.outer || o.inner)
  const loin = (z, back) => ({ slot: 'pants', bone: 'Hips', mid: true, a: 'Neck', fat: U, ky: U, at: [0, N - 552, z], shell: { p: [[1010 - o.loin[0], 474], [1010 + o.loin[0], 474], [1010 + o.loin[0], 540], [1010 + 14, o.loin[1]], [1010 - 14, o.loin[1]], [1010 - o.loin[0], 540]], O: [1010, 485], thick: 14 }, hinge: [0, (N - 552) * U * PX, z * PX * 0.9], swing: back ? { k: 0.7, min: -1, max: 0.1 } : { k: 0.6, push: 1, min: 0 } })
  const [a, w] = o.arm, len = Math.hypot(a[0] - w[0], a[1] - w[1]), th = C - (b.at.H[0] + b.at.K[0]) / 2
  const parts = [...base, plate('Spine2', -12, 176, o.w, [[-12, 52], [30, 98], [80, 122], [130, 116], [176, 88]]), plate('Spine', 168, o.end - t, 60, [[168, 88], [230, 74], [o.end - t, 66]]),
    { slot: 'armor', bone: '*Shoulder', a: '*Arm', fat: U, ky: U, loft: { A: Sa, B: [Sa[0], Sa[1] + 100], n: 18, crease: 0.5, slab: 0.7, wrap: 0.3, e: 2.2, step: 6, from: -135, to: 150, poly: o.pad, front: [[-130, 8], [-70, 40], [-20, 62], [40, 60], [110, 20]], rear: [[-130, 8], [-70, 40], [-20, 62], [40, 60], [110, 20]] } },
    { slot: 'gloves', bone: '*ForeArm', b: '*Hand', fat: o.arm[2], loft: { A: a, B: w, n: 20, crease: 0.5, slab: 0.7, wrap: 0.3, e: 2.4, step: 8, from: -56, to: len + 2, poly: [[795, 880], [1095, 880], [1095, 1290], [795, 1290]], deep: 0.8 } },
    loin(84), { ...loin(-96, true), rot: [0, 180, 0] }, hip(inner, -th - 6, 96, -14, 1), hip(inner, -th - 2, -74, 14, 0.9, 0.95, 0, -9), hip(outer, -th - 50, -4, -56, 0.95, 1, 17),
    ...(front ? [{ slot: 'helmet', bone: 'Head', a: 'Neck', mid: true, fat: front.k, ky: front.k, loft: { A: [1320, front.N], B: [1320, front.N + 100], n: 26, crease: 0.5, slab: 0, wrap: 0.3, e: 2.2, sharp: 1.65, step: 10, ...front } }]
      // helm: loro cangkang saka gambar samping, ketemu ing moncong
      : [{ slot: 'helmet', bone: 'Head', a: 'Neck', fat: 0.66, ky: 0.66, at: [-72, 168 + (o.helm[2] || 0), 0], rot: [0, 110, o.helm[3] || 0], shell: { p: [[1125, 888], [1515, 888], [1515, 1295], [1125, 1295]], O: o.helm, thick: 30 } }]), ...(o.more || [])]
  return { src: src(cls + id), axis: C, scale: PX, tint: [1, 1, 1], shade: o.shade || 0.85, glow: (r, g, q) => Math.max(...o.glow.map((n) => hot[n](r, g, q))), parts }
}
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
export const LIGHT = { ranger: {
  1: light('ranger', 1, { C: 1042, top: 100, w: 108, end: 392, glow: ['amber'], shade: 0.75, pad: [[795, 70], [935, 70], [940, 250], [800, 260]], loin: [44, 600], arm: [[985, 960], [905, 1235], 0.7],
    inner: [[905, 505], [945, 505], [972, 610], [960, 690], [925, 737], [900, 737], [885, 690], [895, 600]], outer: [[905, 480], [915, 500], [905, 560], [870, 610], [800, 672], [798, 655], [845, 570], [850, 540]],
    face: { k: 0.555, N: 1299, from: -389, to: -44, poly: box(1207, 1433, 900, 1270), front: [[-389, 20], [-340, 95], [-260, 150], [-180, 172], [-110, 160], [-44, 90]], rear: [[-389, 40], [-320, 120], [-230, 150], [-130, 135], [-44, 85]] } }),
  32: light('ranger', 32, { C: 1033, top: 130, w: 112, end: 412, glow: ['cyan', 'blue'], pad: [[795, 85], [915, 85], [905, 250], [930, 300], [800, 300]], loin: [48, 640], arm: [[1000, 985], [905, 1195], 0.72], helm: [1345, 1090],
    inner: [[950, 500], [965, 540], [960, 610], [940, 690], [910, 742], [880, 742], [880, 690], [900, 600], [895, 560], [925, 510]], outer: [[900, 485], [925, 490], [920, 520], [890, 570], [895, 600], [880, 640], [798, 712], [820, 650], [860, 550]] }),
  42: light('ranger', 42, { C: 1043, top: 135, w: 98, end: 456, glow: ['amber'], pad: [[810, 70], [905, 70], [925, 150], [975, 200], [965, 335], [815, 300]], loin: [45, 645], arm: [[1005, 965], [880, 1205], 0.68], helm: [1330, 1085],
    inner: [[897, 470], [950, 510], [968, 550], [965, 680], [945, 740], [925, 785], [885, 745], [890, 610], [910, 570], [885, 510]], outer: [[885, 510], [908, 560], [890, 600], [885, 690], [798, 740], [815, 660], [835, 590], [850, 540]] }),
  55: light('ranger', 55, { C: 1043, top: 110, w: 118, end: 308, glow: ['cyan'], pad: [[795, 30], [945, 55], [930, 170], [915, 230], [860, 200]], loin: [40, 650], arm: [[990, 980], [905, 1190], 0.7], helm: [1315, 1110],
    inner: [[930, 510], [960, 540], [970, 620], [950, 665], [935, 735], [905, 740], [895, 650], [900, 560], [915, 520]], outer: [[900, 485], [925, 500], [900, 560], [900, 600], [805, 715], [798, 700], [850, 570]] }),
}, technician: {
  1: light('technician', 1, { C: 1043, top: 115, w: 115, end: 402, glow: ['cyan'], pad: [[795, 50], [915, 50], [915, 160], [900, 270], [800, 230]], loin: [60, 610], arm: [[985, 975], [890, 1205], 0.68],
    inner: [[890, 480], [930, 500], [930, 600], [895, 695], [825, 737], [798, 720], [825, 600], [850, 540]],
    face: { k: 0.48, N: 1340, from: -450, to: -52, poly: box(1140, 1500, 888, 1292), front: [[-450, 25], [-390, 110], [-300, 170], [-210, 198], [-130, 180], [-52, 90]], rear: [[-450, 45], [-380, 135], [-270, 175], [-150, 155], [-52, 90]] } }),
  32: light('technician', 32, { C: 1043, top: 130, w: 100, end: 370, glow: ['amber'], shade: 1, pad: [[795, 60], [912, 60], [935, 200], [900, 275], [830, 220]], loin: [30, 625], arm: [[960, 980], [880, 1215], 0.7], helm: [1375, 1080, 0, -4],
    inner: [[920, 475], [945, 475], [975, 500], [972, 620], [955, 690], [935, 715], [920, 690], [905, 600], [920, 560]], outer: [[925, 480], [935, 520], [920, 590], [860, 620], [800, 702], [798, 680], [850, 610], [835, 580], [870, 520]] }),
  42: light('technician', 42, { C: 1043, top: 120, w: 100, end: 402, glow: ['amber'], shade: 1, pad: [[795, 75], [925, 75], [945, 200], [920, 290], [820, 270]], loin: [32, 655], arm: [[985, 980], [900, 1190], 0.68], helm: [1340, 1110],
    inner: [[900, 478], [935, 510], [965, 560], [965, 680], [920, 700], [903, 750], [890, 720], [893, 600]], outer: [[880, 480], [900, 500], [893, 600], [860, 650], [800, 737], [798, 720], [815, 640], [845, 540]] }),
  55: light('technician', 55, { C: 1046, top: 110, w: 105, end: 336, glow: ['amber', 'cyan'], pad: [[795, 30], [920, 85], [935, 170], [950, 330], [880, 260]], loin: [34, 655], arm: [[1000, 1000], [910, 1210], 0.66], helm: [1355, 1110],
    inner: [[905, 470], [940, 500], [955, 560], [955, 700], [925, 725], [905, 660], [890, 600], [895, 520]], outer: [[890, 500], [900, 520], [895, 600], [870, 650], [800, 714], [798, 690], [830, 590], [860, 525]],
    more: [{ slot: 'armor', bone: 'Spine2', a: 'Neck', fat: U, ky: U, at: [-78, -20, -10], rot: [-8, 0, 0], shell: { p: [[925, 0], [943, 0], [985, 130], [980, 165], [945, 130]], O: [965, 130], thick: 10 } }] }),
} }
