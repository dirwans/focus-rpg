/* ARCADE RIG — musuh. Loro jinis rig, mung data:
 *  - "awak"  : gambar dipotong dadi lapisan (ndas, dada, pinggul, tangan, sikil), sikil nganggo IK.
 *  - "hantu" : gambar wutuh dadi mesh alus; ndas/tangan/buntut mlengkung miturut bobot, ora ana potongan bolong.
 * Balung = { at: poros, d: arah wilayah sing melu, r: alusing lekukan, and: wates tambahan }.
 * Sudut pose = selisih derajat saka gambar asli, + = searah jarum jam. Musuh madhep kiwa. */
(function () {
  const D = Math.PI / 180, S = Math.sin, C = Math.cos;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const spin = (p, o, a) => { const x = p[0] - o[0], y = p[1] - o[1], c = C(a), s = S(a); return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
  const side = (x, y, at, d, r) => { const l = Math.hypot(d[0], d[1]); return smooth((((x - at[0]) * d[0] + (y - at[1]) * d[1]) / l + r) / (2 * r)); };

  /* ---------- Twig Imp (sektor 1, Lumora Fields) ---------- */
  const LEG = { h: [318, 412], k: [205, 455], a: [285, 512] };
  const IMP = {
    name: 'Twig Imp', src: '/ref/World-Map/Lumora/twig_imp.png', k: 1.02, origin: [345, 572], rim: [0.3, 0.42, 0.22], reach: 345, clips: 'imp',
    bones: {
      hip: { at: [345, 405] }, chest: { at: [345, 378], d: [0, -1], r: 34 }, head: { at: [292, 262] },
      l0: { at: [240, 322] }, l1: { at: [196, 374], d: [-0.8, 0.6], r: 26 }, l2: { at: [118, 428], d: [-0.75, 0.66], r: 18 }, l3: { at: [82, 472], d: [-0.35, 0.94], r: 26 },
      r0: { at: [398, 285] }, r1: { at: [474, 332], d: [0.6, 0.8], r: 26, or: [[500, 0], [1, 0], 14] }, r2: { at: [474, 425], d: [-0.1, 1], r: 22 }, r3: { at: [462, 498], d: [0, 1], r: 26 },
      t: { at: LEG.h }, s: { at: LEG.k, d: [-0.1, 0.99], r: 16 }, f: { at: LEG.a, d: [-0.09, 0.99], r: 12 },
    },
    // bone + '*' = kabeh lapisan melu (dudu mung sisih siji)
    layers: [
      { id: 'legR', leg: 'R', shade: 0.6, use: 'legL' },
      { id: 'armL', shade: 0.86, bones: ['l3', 'l2', 'l1', 'l0*', 'chest*', 'hip*'], poly: [[204, 316], [230, 306], [256, 330], [262, 380], [240, 412], [172, 442], [142, 472], [112, 548], [0, 578], [0, 430], [92, 396], [122, 342], [190, 340]] },
      { id: 'legL', leg: 'L', bones: ['f', 's', 't*'], poly: [[340, 392], [300, 394], [240, 402], [183, 430], [183, 492], [238, 497], [256, 506], [200, 528], [138, 552], [138, 588], [322, 562], [318, 528], [288, 524], [314, 482], [308, 464], [296, 470], [345, 442]] },
      { id: 'pelvis', bones: ['hip*'], poly: [[286, 382], [305, 362], [400, 358], [446, 398], [402, 402], [378, 420], [382, 498], [345, 516], [306, 492], [312, 432]] },
      { id: 'torso', bones: ['chest', 'hip*'], blob: [[228, 296], [300, 232], [352, 224], [350, 300], [290, 336], [244, 316]],
        poly: [[125, 244], [186, 264], [205, 301], [235, 311], [262, 296], [292, 282], [305, 261], [318, 231], [350, 217], [380, 188], [500, 182], [496, 276], [440, 284], [428, 300], [398, 316], [420, 345], [412, 364], [394, 372], [386, 392], [345, 404], [306, 392], [286, 372], [250, 350], [228, 326], [190, 330], [185, 290], [125, 264]] },
      { id: 'armR', shade: 1.05, bones: ['r3', 'r2', 'r1', 'r0*', 'chest*', 'hip*'], poly: [[360, 306], [372, 285], [398, 256], [426, 262], [470, 300], [489, 300], [493, 252], [522, 250], [530, 165], [641, 140], [641, 478], [600, 478], [593, 492], [578, 526], [556, 543], [532, 535], [512, 516], [500, 498], [490, 482], [485, 502], [491, 545], [505, 573], [523, 604], [505, 601], [478, 576], [461, 540], [455, 505], [450, 488], [432, 488], [430, 498], [416, 505], [410, 530], [425, 586], [418, 591], [398, 562], [392, 520], [399, 480], [425, 449], [450, 425], [458, 385], [454, 345], [430, 332], [400, 317], [372, 314]] },
      { id: 'pad', bones: ['chest', 'hip*'], poly: [[340, 236], [385, 184], [500, 184], [492, 276], [442, 280], [426, 262], [400, 258], [380, 280], [362, 302], [330, 312], [296, 332], [320, 280]] },
      { id: 'head', sway: [292, 200, 130, 5], bones: ['head*', 'chest*', 'hip*'], poly: [[100, 90], [150, 30], [200, 88], [280, 68], [330, 58], [365, 0], [480, 0], [480, 152], [402, 188], [366, 190], [350, 218], [318, 232], [305, 262], [292, 283], [262, 297], [235, 312], [205, 302], [188, 264], [165, 236], [138, 202], [122, 160], [106, 140]] },
    ],
  };

  /* ---------- Dementor: awak separo + buntut ---------- */
  const ghost = (file, name, W, H, o) => {
    const at = (x, y) => [x * W, y * H], u = W / 233, c = o.cx, tail = o.tail || [[c, 0.5], [c, 0.61], [c, 0.72], [c, 0.82]];
    return {
      name, src: `${window.ARCADE_BASE || ''}/assets/${file}Dementor_rembg.png`, k: 640 / H, origin: at(c, o.foot || 0.93), rim: [0.35, 0.16, 0.5], reach: 300, clips: 'ghost', hover: 14, trim: o.trim,
      bones: {
        b3: { at: at(...tail[3]), d: [0, 1], r: H * 0.05 }, b2: { at: at(...tail[2]), d: [0, 1], r: H * 0.06 }, b1: { at: at(...tail[1]), d: [0, 1], r: H * 0.07 }, b0: { at: at(...tail[0]), d: [0, 1], r: H * 0.08 },
        head: { at: at(...o.head), d: [0, -1], r: 9 * u, and: [[at(o.head[0] - 0.1, 0), [1, 0], 8 * u], [at(o.head[0] + 0.1, 0), [-1, 0], 8 * u]] },
        l0: { at: at(...o.armL), d: [-1, 0.1], r: 16 * u, and: [[at(0, o.armEnd || 0.76), [0, -1], 30 * u]] },
        r0: { at: at(...o.armR), d: [1, 0.2], r: 16 * u, and: [[at(0, o.armEnd || 0.76), [0, -1], 30 * u]] },
        weapon: { at: at(...(o.weaponAt || o.armR)) }, chest: { at: at(c, 0.48), d: [0, -1], r: H * 0.1 },
      },
      layers: [{ id: 'awak', bones: ['b3', 'b2', 'b1', 'b0', 'head', 'l0', 'r0', 'chest'], not: o.weapon, grid: [22, 30] },
        ...(o.weapon ? [{ id: 'senjata', bones: ['weapon*', 'chest*'], poly: o.weapon }] : [])],
    };
  };
  const ENEMIES = {
    imp: IMP,
    sentry: ghost('1F-Sentry', 'Sentry Dementor', 233, 380, { cx: 0.42, foot: 0.84, head: [0.34, 0.27], armL: [0.24, 0.34], armR: [0.6, 0.29], armEnd: 0.47, tail: [[0.42, 0.49], [0.45, 0.59], [0.52, 0.68], [0.57, 0.77]],
      weaponAt: [0.6, 0.235], weapon: [[0, 0], [233, 0], [233, 114], [165, 114], [150, 93], [128, 95], [138, 84], [146, 62], [120, 49], [75, 50], [48, 61], [20, 90], [0, 96]] }),
    borg: ghost('2F-Borg', 'Borg Dementor', 326, 349, { cx: 0.52, head: [0.51, 0.16], armL: [0.32, 0.25], armR: [0.7, 0.25], trim: [[0, 0.875, 1, 0.13]] }),
    mutation: ghost('3F-Mutation', 'Mutation Dementor', 277, 383, { cx: 0.6, foot: 0.82, head: [0.58, 0.2], armL: [0.36, 0.2], armR: [0.78, 0.3], armEnd: 0.46, trim: [[0, 0.77, 0.56, 0.23], [0, 0.83, 1, 0.17]] }),
    orc: ghost('4F-Orc', 'Orc Dementor', 289, 323, { cx: 0.55, head: [0.59, 0.29], armL: [0.32, 0.35], armR: [0.78, 0.35], foot: 0.98, tail: [[0.55, 0.6], [0.55, 0.7], [0.55, 0.8], [0.55, 0.9]] }),
    ghost: ghost('5F-Ghost', 'Ghost Dementor', 403, 327, { cx: 0.44, armEnd: 0.9, foot: 0.72, head: [0.45, 0.16], armL: [0.28, 0.16], armR: [0.6, 0.36], tail: [[0.42, 0.38], [0.42, 0.46], [0.42, 0.53], [0.42, 0.6]] }),
  };

  /* ---------- Monster liyane: gambar siji -> mesh lemes. Sikil nempel lemah, dhadha & ndhas mlengkung. ---------- */
  const FLY = /iron-wasp|core_phantom/i; // sing mabur
  function beast({ name, boss, fly }, W, H) {
    const k = boss ? Math.min(720 / H, 800 / W) : Math.min(540 / H, 600 / W), w = W * k, h = H * k, side = w > h * 0.95; // sikil papat: ceblok mlumah kewolak; ngadeg: ambruk mengisor
    return { name, k, W, H, origin: [Math.min(W / 2, 300 / k), H * (fly ? 0.96 : 0.965)], mid: h / 2, rim: [0.3, 0.32, 0.4], reach: Math.min(390, 90 + Math.min(w / 2, 300)), clips: fly ? 'ghost' : side ? 'beast' : 'biped', hover: fly ? 60 : 0,
      lift: fly ? h * 0.5 - w * 0.36 - 140 : side ? 0 : h * 0.5 - w * 0.36 - 124, // awak miring: dhuwure manut kandele, ora kleleb neng lemah
      bones: { chest: { at: [W * 0.55, H * 0.72], d: [0, -1], r: H * 0.3 }, head: { at: [W * 0.42, H * 0.42], d: [-0.5, -0.85], r: H * 0.2 } },
      layers: [{ id: 'awak', bones: ['head', 'chest'], grid: [22, 22] }] };
  }

  /* ---------- gerakan: [frame, pose, ease] ---------- */
  const L = (o) => ({ tum: 88, drop: 100, fl: 1, loose: 1, ...o }); // awak mlumah
  const Z = {}, HIT = 24; // HIT kudu padha karo hit neng jurus guard/hurt
  const CLIPS = {
    imp: {
      idle: (t) => { const a = S(t * 0.09), b = S(t * 0.09 - 0.8), c = S(t * 0.045); return { py: 7 + a * 7, px: c * 6, hip: b, chest: -2 + b * 3, head: -a * 3 + c * 3, l0: b * 6, l1: a * 6, l2: b * 5, l3: a * 8, r0: -b * 5, r1: -a * 5, r2: b * 5, r3: a * 8 }; },
      atk: { len: 54, fast: [18, 30], keys: [
        [12, { px: 34, py: 34, hip: 4, chest: 16, head: -14, r0: -52, r1: -46, r2: -18, r3: -14, l0: 24, l1: 18, l2: 8 }, 'out'], [18, { px: 44, py: 42, hip: 5, chest: 20, head: -18, r0: -64, r1: -54, r2: -24, r3: -18, l0: 28, l1: 22, l2: 10 }, 'io'],
        [HIT, { px: -66, py: 34, hip: -8, chest: -22, head: 14, r0: 80, r1: 22, r2: 16, r3: 6, l0: 20, l1: 18, fLx: -54, fRx: 20 }, 'in'], [30, { px: -72, py: 44, hip: -10, chest: -27, head: 18, r0: 102, r1: 34, r2: 24, r3: 22, l0: 8, l1: 14, fLx: -54, fRx: 20 }, 'out'],
        [38, { px: -62, py: 40, hip: -8, chest: -22, head: 14, r0: 88, r1: 30, r2: 18, r3: 16, l0: 10, l1: 14, fLx: -54, fRx: 20 }, 'io'], [54, Z, 'io']] },
      hit: { len: 26, keys: [[3, { px: 40, py: 16, hip: 8, chest: 24, head: 30, l0: 52, l1: -34, l2: -26, r0: -34, r1: 26, r2: 22, r3: 14 }, 'out'], [10, { px: 30, py: 26, hip: 5, chest: 15, head: -10, l0: 30, l1: -14, l2: 10, r0: -22, r1: 12, r2: -10 }, 'io'], [26, Z, 'io']] },
      // juggle: air = kelambung (dibaleni saben kena hit), down = gebruk, ngglethak, tangi
      air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, { fl: 1, loose: 1, tum: 40, px: 14, hip: 14, chest: 34, head: 44, l0: 60, l1: -40, l2: -30, l3: -20, r0: -60, r1: 30, r2: 30, fLx: -50, fLy: -40, fL: 34, fRx: -30, fRy: -20, fR: 30 }, 'out'], [18, L({ tum: 72, drop: 0, hip: -6, chest: 14, head: 26, l0: 10, l1: 16, l2: 16, r0: -50, r1: -20, r2: 26, fLx: -50, fLy: 30, fL: 18, fRx: -10, fRy: 50, fR: 14 }), 'io'], [60, L({ tum: 94, drop: 0, hip: -10, chest: 18, head: 34, l0: 30, l1: 24, r0: -70, r1: -30, r2: 20, fLx: -60, fLy: 40, fRx: -30, fRy: 70 }), 'io'], [400, L({ tum: 98, drop: 0, hip: -10, chest: 18, head: 34, l0: 34, l1: 24, r0: -74, r1: -30, r2: 20, fLx: -60, fLy: 40, fRx: -30, fRy: 70 }), 'lin']] },
      air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, L({ tum: 66, drop: 0, px: 10, hip: 18, chest: -26, head: -30, l0: 40, l1: -30, r0: 10, r1: 24, fLx: -90, fLy: -30, fL: 30, fRx: -60, fRy: 0, fR: 30 }), 'out'], [16, L({ tum: 84, drop: 0, hip: -8, chest: 16, head: 30, l0: 10, l1: 30, r0: -60, r1: -20, r2: 20, fLx: -40, fLy: 50, fRx: -20, fRy: 70 }), 'io'], [400, L({ tum: 100, drop: 0, hip: -10, chest: 18, head: 34, l0: 34, l1: 24, r0: -74, r1: -30, r2: 20, fLx: -60, fLy: 40, fRx: -30, fRy: 70 }), 'lin']] },
      crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, L({ tum: 84, drop: -6, sx: 0.7, sq: 1.08, chest: -4, head: 10, l0: 20, l1: 20, r0: 60, r1: -40, r2: -20, fLx: -60, fLy: 40, fRx: -30, fRy: 70 }), 'out'], [9, L({ tum: 93, drop: -20, sx: 0.88, hip: -12, chest: 20, head: 20, l0: -30, l1: 30, r0: 60, r1: -40, r2: -20, fLx: 10, fLy: 80, fRx: 20, fRy: 100, fR: 30 }), 'out'], [300, L({ tum: 93, drop: -20, sx: 0.88, hip: -12, chest: 20, head: 20, l0: -30, l1: 30, r0: 60, r1: -40, r2: -20, fLx: 10, fLy: 80, fRx: 20, fRy: 100, fR: 30 }), 'lin']] },
      down: { len: 112, fast: [1, 4], soft: 62, keys: [
        [2, L({ drop: 122, sx: 0.64, sq: 1.05, chest: -4, head: -2, l0: -50, l1: 8, r0: 74, r1: -50, r2: -30, fLx: -10, fLy: 60, fRx: 20, fRy: 100, fR: 40 }), 'out'],
        [12, L({ drop: 116, sx: 0.73, tum: 83, chest: 0, head: -12, l0: -74, l1: 14, l2: 10, r0: 88, r1: -60, r2: -40, fLx: 10, fLy: 30, fL: 10, fRx: 20, fRy: 100, fR: 40 }), 'io'], [38, L({ drop: 117, sx: 0.71, tum: 83, chest: 0, head: -12, l0: -74, l1: 14, l2: 10, r0: 88, r1: -60, r2: -40, fLx: 10, fLy: 30, fL: 10, fRx: 20, fRy: 100, fR: 40 }), 'io'],
        [52, L({ tum: 66, drop: 120, sx: 0.86, loose: 0.6, chest: -20, head: -10, l0: -40, r0: 34, r1: -20, r2: -10 }), 'io'],
        [66, { tum: 40, drop: 92, fl: 1, loose: 0.1, chest: -32, head: -10, l0: 8, l1: 6, r0: 24, r1: 10 }, 'io'],
        [78, { tum: 14, drop: 34, py: 44, fl: 1, chest: -34, head: 0, l0: 14, l1: 10, r0: 20, r1: 14 }, 'io'],
        [90, { tum: -4, py: 66, px: -8, fl: 1, chest: -28, head: 10, l0: 12, r0: 20, r1: 8 }, 'io'], [112, Z, 'io']] },
      launch: { len: 46, keys: [[4, { px: 34, py: -30, hip: 14, chest: 30, head: 36, l0: 74, l1: -40, l2: -30, l3: -20, r0: -58, r1: 34, r2: 28, fLx: -40, fLy: -70, fL: 30, fRx: -20, fRy: -40, fR: 20 }, 'out'], [20, { px: 30, py: -10, hip: 10, chest: 18, head: 8, l0: 60, l1: -10, r0: -48, r1: 10, fLx: -30, fLy: -44, fL: 20, fRy: -24 }, 'io'], [30, { py: 62, hip: -4, chest: -14, head: 12, l0: -10, r0: 14, r1: -10 }, 'in'], [46, Z, 'io']] },
      dead: { len: 110, end: 'spawn', fast: [1, 20], soft: 80, keys: [[4, { al: 1, fl: 1, loose: 0.4, tum: 14, px: 40, py: -10, chest: 28, head: 38, l0: 64, l1: -30, r0: -44, r1: 26 }, 'out'], [16, L({ al: 1, px: 60, drop: 122, sx: 0.66, sq: 1.06, chest: -4, head: 10, l0: 20, l1: 20, r0: 60, r1: -40, r2: -20, fLx: -60, fLy: 40, fRx: -30, fRy: 70 }), 'in'], [24, L({ al: 1, px: 70, tum: 93, drop: 84, sx: 0.86, hip: -12, chest: 20, head: 20, l0: -30, l1: 30, r0: 60, r1: -40, r2: -20, fLx: 10, fLy: 80, fRx: 20, fRy: 100, fR: 30 }), 'out'], [32, L({ al: 1, px: 74, drop: 122, sx: 0.68, tum: 83, chest: 0, head: -12, l0: -74, l1: 14, l2: 10, r0: 88, r1: -60, r2: -40, fLx: 10, fLy: 30, fL: 10, fRx: 20, fRy: 100, fR: 40 }), 'in'], [76, L({ al: 1, px: 74, drop: 117, sx: 0.72, tum: 83, chest: 0, head: -12, l0: -74, l1: 14, l2: 10, r0: 88, r1: -60, r2: -40, fLx: 10, fLy: 30, fL: 10, fRx: 20, fRy: 100, fR: 40 }), 'out'], [110, L({ al: 0, px: 74, drop: 122, sx: 0.7, tum: 83, chest: 0, head: -12, l0: -74, l1: 14, l2: 10, r0: 88, r1: -60, r2: -40, fLx: 10, fLy: 30, fL: 10, fRx: 20, fRy: 100, fR: 40 }), 'lin']] },
      spawn: { len: 30, from: { py: 150, chest: -40, head: 30, l0: -40, r0: 40, r1: 30, al: 0 }, keys: [[14, { py: -16, chest: 10, head: -14, l0: 30, r0: -30, al: 1 }, 'out'], [30, { al: 1 }, 'io']] },
    },
    ghost: {
      idle: (t) => { const w = (p, a) => S(t * 0.075 - p) * a; return { py: -8 + w(0, 13), px: S(t * 0.04) * 10, chest: w(0.6, 3), head: w(1.4, 6), l0: w(1, 6), r0: w(1.8, 7), weapon: w(0.9, 4), b0: w(1, 5), b1: w(1.8, 9), b2: w(2.7, 13), b3: w(3.6, 18) }; },
      atk: { len: 54, fast: [18, 30], keys: [
        [12, { px: 46, py: -34, chest: 22, head: -12, weapon: 20, l0: 16, r0: -20, b0: -10, b1: -14, b2: -14, b3: -14 }, 'out'], [18, { px: 58, py: -40, chest: 27, head: -16, weapon: 27, l0: 20, r0: -26, b0: -12, b1: -16, b2: -18, b3: -18 }, 'io'],
        [HIT, { px: -90, py: 18, chest: -34, head: 14, weapon: -40, l0: -22, r0: 24, b0: -16, b1: -18, b2: -14, b3: -10 }, 'in'], [30, { px: -96, py: 26, chest: -42, head: 18, weapon: -52, l0: -26, r0: 32, b0: -10, b1: -22, b2: -24, b3: -26 }, 'out'],
        [38, { px: -80, py: 20, chest: -34, head: 12, weapon: -42, l0: -20, r0: 24, b0: -4, b1: -8, b2: -16, b3: -24 }, 'io'], [54, Z, 'io']] },
      hit: { len: 26, keys: [[3, { px: 38, chest: 24, head: 20, weapon: 14, l0: 26, r0: -22, b0: 12, b1: 14, b2: 10, b3: 6 }, 'out'], [12, { px: 26, chest: 12, head: -8, weapon: -6, b0: -4, b1: 10, b2: 18, b3: 22 }, 'io'], [26, Z, 'io']] },
      air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, { fl: 1, tum: 34, px: 14, chest: 38, head: 30, weapon: 34, l0: 44, r0: -38, b0: 24, b1: 24, b2: 16, b3: 10 }, 'out'], [18, L({ tum: 62, drop: 0, chest: 12, head: 18, weapon: 10, l0: 24, r0: -16, b0: -10, b1: -14, b2: -18, b3: -22 }), 'io'], [60, L({ tum: 84, drop: 0, chest: 14, head: 26, weapon: -10, l0: 34, r0: -8, b0: -14, b1: -20, b2: -24, b3: -28 }), 'io'], [400, L({ tum: 90, drop: 0, chest: 14, head: 26, weapon: -10, l0: 34, r0: -8, b0: -14, b1: -20, b2: -24, b3: -28 }), 'lin']] },
      air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, L({ tum: 58, drop: 0, px: 10, chest: -24, head: -22, weapon: 24, l0: 36, r0: -26, b0: 26, b1: 26, b2: 18, b3: 10 }), 'out'], [16, L({ tum: 78, drop: 0, chest: 12, head: 22, l0: 24, r0: -10, b0: -12, b1: -18, b2: -24, b3: -28 }), 'io'], [400, L({ tum: 92, drop: 0, chest: 14, head: 26, weapon: -10, l0: 34, r0: -8, b0: -14, b1: -20, b2: -24, b3: -28 }), 'lin']] },
      crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, L({ tum: 84, drop: 20, sx: 0.62, sq: 1.1, chest: -6, head: 10, weapon: 20, l0: 40, r0: -20, b0: 14, b1: 22, b2: 26, b3: 28 }), 'out'], [9, L({ tum: 90, drop: 0, sx: 0.85, chest: 20, head: 20, l0: 10, r0: -14, b0: -14, b1: -20, b2: -14, b3: 6 }), 'out'], [300, L({ tum: 90, drop: 0, sx: 0.85, chest: 20, head: 20, l0: 10, r0: -14, b0: -14, b1: -20, b2: -14, b3: 6 }), 'lin']] },
      down: { len: 106, fast: [1, 4], soft: 74, keys: [
        [2, L({ tum: 86, drop: 146, sx: 0.56, sq: 1.1, chest: 0, head: 6, weapon: 10, l0: 16, r0: -14, b0: 6, b1: 12, b2: 18, b3: 24 }), 'out'],
        [12, L({ tum: 86, drop: 140, sx: 0.65, sq: 1.04, chest: 4, head: -10, l0: -10, r0: -10, b0: -6, b1: -8, b2: -10, b3: -8 }), 'io'],
        [38, L({ tum: 86, drop: 142, sx: 0.62, sq: 1.04, chest: 4, head: -8, l0: -12, r0: -10, b0: -6, b1: -8, b2: -10, b3: -8 }), 'io'],
        [54, L({ tum: 54, drop: 80, sx: 0.88, chest: -30, head: 22, l0: -20, r0: 16, b0: 14, b1: 20, b2: 20, b3: 14 }), 'io'],
        [70, { tum: 10, drop: 0, py: -30, fl: 1, chest: -22, head: 24, l0: -22, r0: 20, b0: 16, b1: 24, b2: 28, b3: 30 }, 'io'],
        [82, { py: -44, fl: 1, chest: 10, head: -12, l0: 16, r0: -16, weapon: 8, b0: -8, b1: -10, b2: -6, b3: 4 }, 'out'], [106, Z, 'io']] },
      launch: { len: 46, keys: [[4, { px: 40, py: -30, chest: 32, head: 26, weapon: 24, l0: 36, r0: -30, b0: 18, b1: 18, b2: 12, b3: 8 }, 'out'], [22, { px: 30, py: -20, chest: 16, l0: 18, r0: -14, b0: -8, b1: 8, b2: 22, b3: 28 }, 'io'], [46, Z, 'io']] },
      dead: { len: 80, end: 'spawn', keys: [[5, { px: 44, chest: 34, head: 26, weapon: 30, l0: 40, r0: -34, b0: 14, b1: 14, al: 1 }, 'out'], [30, { px: 30, py: 60, chest: -20, head: -26, weapon: -18, l0: -24, r0: 30, b0: 24, b1: 28, b2: 30, b3: 30, al: 0.9 }, 'io'], [80, { px: 20, py: 190, chest: -46, head: -30, weapon: -40, l0: -40, r0: 46, b0: 40, b1: 46, b2: 46, b3: 40, sq: 0.35, al: 0 }, 'in']] },
      spawn: { len: 34, from: { py: 170, sq: 0.4, b0: 40, b1: 44, b2: 40, al: 0 }, keys: [[18, { py: -40, chest: 8, b0: -8, b1: -8, al: 1 }, 'out'], [34, { al: 1 }, 'io']] },
    },
  };

  /* Clip monster generik, dibangun saka sudut tiba T (derajat) lan jero gepenge. */
  const mob = (T) => {
    const G = CLIPS.ghost, side = T > 120, dn = side ? 0 : 124, F = (o) => ({ tum: T, fl: 1, loose: 1, drop: dn, ...o });
    return {
      idle: (t) => { const a = S(t * 0.08), b = S(t * 0.08 - 0.9); return { sq: 1 + a * 0.014, sx: 1 - a * 0.007, chest: b * 1.8, head: S(t * 0.08 - 1.8) * 2.6 }; },
      atk: { len: 54, fast: [18, 30], keys: [
        [12, { px: 48, sq: 0.93, sx: 1.03, chest: 9, head: 7 }, 'out'], [18, { px: 60, sq: 0.9, sx: 1.05, chest: 12, head: 10 }, 'io'],
        [HIT, { px: -96, py: -26, sq: 1.05, sx: 1.03, chest: -13, head: -14, rot: -5 }, 'in'], [30, { px: -104, sq: 0.96, sx: 1.04, chest: -16, head: -10, rot: -3 }, 'out'],
        [38, { px: -88, chest: -11, head: -5 }, 'io'], [54, Z, 'io']] },
      hit: { len: 26, keys: [[3, { px: 36, sq: 0.97, chest: 13, head: 16, rot: 4 }, 'out'], [11, { px: 24, chest: 5, head: -5, rot: 1 }, 'io'], [26, Z, 'io']] },
      launch: { len: 46, keys: [[4, { px: 40, py: -34, chest: 16, head: 18, rot: 12 }, 'out'], [20, { px: 30, py: -8, chest: 8, head: -6, rot: 5 }, 'io'], [46, Z, 'io']] },
      air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, F({ tum: T * 0.3, drop: 0, px: 14, chest: 15, head: 18 }), 'out'], [18, F({ tum: T * 0.6, drop: 0, chest: -6, head: -10 }), 'io'], [60, F({ drop: 0, chest: 6, head: 8 }), 'io'], [401, F({ drop: 0 }), 'io']] },
      air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, F({ tum: T * 0.72, drop: 0, px: 10, chest: -13, head: -16 }), 'out'], [16, F({ tum: T * 0.9, drop: 0, chest: 8, head: 10 }), 'io'], [401, F({ drop: 0 }), 'io']] },
      crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, F({ drop: dn - 100, sx: 1.08, sq: 0.76, chest: 6, head: 8 }), 'out'], [9, F({ drop: dn - 130, sx: 0.98, sq: 0.95, chest: -6, head: -10 }), 'out'], [300, F({ drop: dn - 130, sq: 0.92 }), 'io']] },
      down: { len: 106, fast: [1, 4], soft: 60, keys: [[2, F({ sx: 1.09, sq: 0.74 }), 'out'], [12, F({ sx: 1.03, sq: 0.87, head: -5 }), 'io'], [38, F({ sx: 1.02, sq: 0.9, head: 4 }), 'io'], [56, F({ tum: T * 0.55, drop: dn * 0.7, sq: 0.95, chest: -9, head: -12, loose: 0.4 }), 'io'], [74, { tum: T * 0.1, drop: dn * 0.1, fl: 1, sq: 0.88, sx: 1.05, chest: -8, head: -9 }, 'io'], [88, { sq: 1.04, chest: 4, head: 6 }, 'out'], [106, Z, 'io']] },
      dead: { len: 84, end: 'spawn', fast: [1, 20], soft: 60, keys: [[4, { al: 1, px: 40, chest: 16, head: 20, rot: 8 }, 'out'], [18, F({ al: 1, px: 60, sx: 1.08, sq: 0.76 }), 'in'], [26, F({ al: 1, px: 60, sq: 0.9 }), 'out'], [56, F({ al: 1, px: 60, sq: 0.86 }), 'io'], [84, F({ al: 0, px: 60, sq: 0.8 }), 'io']] },
      spawn: { len: 30, from: { px: 190, sq: 0.9, chest: -8, al: 0 }, keys: [[14, { px: -14, sq: 1.04, chest: 5, head: 8, al: 1 }, 'out'], [30, { al: 1 }, 'io']] },
    };
  };
  CLIPS.beast = mob(172); CLIPS.biped = mob(86);

  /* ---------- solver ---------- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const SMALL = new Map();
  /** Gambar monster (kadang 2048px) dicilikake & dikethok pas awake, ben entheng neng HP. */
  const small = (src) => { if (!SMALL.has(src)) SMALL.set(src, (async () => {
    const im = new Image(); im.src = window.optAsset?.(src) ?? src; await im.decode();
    let q = Math.min(1, 900 / Math.max(im.width, im.height)), c = mk(im.width * q, im.height * q), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = 0, f = 0;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 60) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
    const o = mk(e - a + 9, f - b + 9); o.getContext('2d').drawImage(c, 4 - a, 4 - b); return o;
  })().catch((e) => { SMALL.delete(src); throw e; })); return SMALL.get(src); };
  async function load(id) {
    if (id.build) return id.build(id);
    const key = typeof id === 'string' ? id : Object.keys(ENEMIES).find((n) => ENEMIES[n].src === id.src), any = !key;
    const im = any ? await small(id.src) : await window.ArcadeGear.load(ENEMIES[key].src), def = id.rig ? id.rig(im) : any ? beast({ ...id, fly: FLY.test(id.src) }, im.width, im.height) : ENEMIES[key], W = im.width, H = im.height, cut = {};
    const path = (x, p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
    for (const l of def.layers) {
      if (l.use) continue;
      const c = mk(W, H), x = c.getContext('2d'); x.drawImage(im, 0, 0);
      for (const [a, b, w, h] of def.trim || []) { const y = b * H, F = 0.09 * H, g = x.createLinearGradient(0, y - F, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(a * W, y - F, w * W, h * H + F); x.globalCompositeOperation = 'source-over'; } // sisa gambar liyane, dipudarake
      if (l.poly) { x.globalCompositeOperation = 'destination-in'; path(x, l.poly); }
      if (l.not) { x.globalCompositeOperation = 'destination-out'; path(x, l.not); }
      if (l.blob) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#1a120b'; path(x, l.blob); } // gulu mburine ndas
      const xs = l.poly ? l.poly.map((p) => p[0]) : [0, W], ys = l.poly ? l.poly.map((p) => p[1]) : [0, H];
      const x0 = Math.max(0, Math.min(...xs) - 2), y0 = Math.max(0, Math.min(...ys) - 2), w = Math.min(W, Math.max(...xs) + 2) - x0, h = Math.min(H, Math.max(...ys) + 2) - y0;
      const o = mk(w, h); o.getContext('2d').drawImage(c, -x0, -y0); cut[l.id] = { canvas: o, x: x0, y: y0, w, h };
    }
    const en = { id: key || id.src, def, layers: def.layers.map((l) => ({ ...(l.use ? def.layers.find((q) => q.id === l.use) : {}), ...l, tex: cut[l.use || l.id] })) }; def.paint?.(en); return en;
  }

  /** Pose -> fungsi pemetaan saben lapisan (piksel gambar -> donya). */
  const TALL = 235;
  const _out = [0, 0], _pre = [0, 0];
  function prepBone(b) {
    if (b._ready) return b;
    if (b.d) { b._dl = Math.hypot(b.d[0], b.d[1]); b._2r = 2 * b.r; }
    if (b.or) { const o = b.or; b._orL = Math.hypot(o[1][0], o[1][1]); b._or2r = 2 * o[2]; }
    if (b.and) { b._andL = b.and.map((q) => Math.hypot(q[1][0], q[1][1])); b._and2r = b.and.map((q) => 2 * q[2]); }
    b._ready = true;
    return b;
  }
  const sideP = (x, y, at, d, l, r, r2) => smooth((((x - at[0]) * d[0] + (y - at[1]) * d[1]) / l + r) / r2);
  function prepLayer(l, B) {
    if (l._bList) return l._bList;
    const list = l.bones.map((n) => {
      const full = n.endsWith('*'), id = full ? n.slice(0, -1) : n;
      return { b: prepBone(B[id]), id, full };
    });
    l._bList = list;
    l._act = [];
    l._wCaches = new Map(); // shared across all same-type enemies & passes (mesh + shadow)
    return list;
  }
  function getWeightCache(l, bl, x0, y0, w, h, nx, ny) {
    const key = `${x0}|${y0}|${w}|${h}|${nx}|${ny}`;
    let cache = l._wCaches.get(key);
    if (cache) return cache;
    const nb = bl.length, nv = (nx + 1) * (ny + 1);
    const weights = new Float64Array(nv * nb);
    const xs = new Float64Array(nv), ys = new Float64Array(nv);
    let idx = 0;
    for (let j = 0; j <= ny; j++) {
      const y = y0 + h * j / ny;
      for (let i = 0; i <= nx; i++) {
        const x = x0 + w * i / nx;
        xs[idx] = x; ys[idx] = y;
        const base = idx * nb;
        for (let bi = 0; bi < nb; bi++) {
          const e = bl[bi], b = e.b;
          let wt = e.full ? 1 : sideP(x, y, b.at, b.d, b._dl, b.r, b._2r);
          if (!e.full && b.or) { const ow = sideP(x, y, b.or[0], b.or[1], b._orL, b.or[2], b._or2r); if (ow > wt) wt = ow; }
          if (b.and && wt) for (let ai = 0; ai < b.and.length; ai++) { const q = b.and[ai]; wt *= sideP(x, y, q[0], q[1], b._andL[ai], q[2], b._and2r[ai]); }
          weights[base + bi] = wt;
        }
        idx++;
      }
    }
    cache = { xs, ys, weights, nb, nv };
    if (l._wCaches.size < 8) l._wCaches.set(key, cache);
    return cache;
  }
  function solve(en, pose, X, Y, time) {
    if (en.def.solve) return en.def.solve(en, pose, X, Y, time);
    const { def } = en, MID = def.mid || TALL, B = def.bones, k = def.k, Ox = def.origin[0], Oy = def.origin[1];
    const FL = 26, fl = pose.fl || 0, px = pose.px || 0, py = pose.py || 0, sx = pose.sx || 1, sq = pose.sq || 1;
    const rotA = (pose.rot || 0) * D, cR = C(rotA), sR = S(rotA);
    const hasTum = !!pose.tum, tumA = hasTum ? pose.tum * D : 0, cT = hasTum ? C(tumA) : 1, sT = hasTum ? S(tumA) : 0;
    const drop = pose.drop || 0, lift = hasTum ? fl * (def.lift || 0) : 0, hover = def.hover || 0;
    const kSx = k * sx, kSq = k * sq, yAdd = drop + lift;
    const outXY = (qx, qy, dst) => {
      const ax = (qx - Ox) * kSx + px, ay = (qy - Oy) * kSq + py - hover;
      const rx = ax * cR - ay * sR, ry = ax * sR + ay * cR;
      let tx, ty;
      if (hasTum) { const dy = ry + MID; tx = rx * cT - dy * sT; ty = rx * sT + dy * cT - MID; }
      else { tx = rx; ty = ry; }
      let y = Y + ty + yAdd;
      if (fl) { const o = y - FL; if (o > -24) y -= fl * (o > 24 ? o * 0.88 : (o + 24) ** 2 / 96 * 0.88); }
      dst[0] = X + tx; dst[1] = y;
      return dst;
    };
    const p = (n) => pose[n] || 0;
    const maps = {}, J = {};
    for (let li = 0; li < en.layers.length; li++) {
      const l = en.layers[li];
      if (l.leg) {
        const R = l.leg === 'R', { h, k: kn, a } = LEG, ho = R ? [34, 2] : [0, 0], fo = R ? [112, -12] : [0, 0], n = 'f' + l.leg;
        const hip = spin([h[0] + ho[0], h[1] + ho[1]], B.hip.at, p('hip') * D); // pinggul melu obah
        const T = [a[0] + fo[0] + p(n + 'x') - px / k, a[1] + fo[1] + p(n + 'y') - py / k]; // telapak tetep neng lemah
        if (hasTum && p('loose') < 1) { // tangi: telapak napak lemah sanajan awak isih miring
          const w = spin([(T[0] - Ox) * k + px, (T[1] - Oy) * k + py - drop], [0, -MID], -tumA), z = 1 - p('loose');
          T[0] += ((w[0] - px) / k + Ox - T[0]) * z; T[1] += ((w[1] - py) / k + Oy - T[1]) * z;
        }
        const l1 = Math.hypot(kn[0] - h[0], kn[1] - h[1]), l2 = Math.hypot(a[0] - kn[0], a[1] - kn[1]);
        const dx = T[0] - hip[0], dy = T[1] - hip[1], d = clamp(Math.hypot(dx, dy), 40, (l1 + l2) * 0.995), base = Math.atan2(dy, dx);
        const ka = base + Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); // dengkul madhep ngarep
        const K = [hip[0] + C(ka) * l1, hip[1] + S(ka) * l1], A = [hip[0] + C(base) * d, hip[1] + S(base) * d];
        const wrap = (v) => Math.atan2(S(v), C(v)) / D;
        const dt = wrap(ka - Math.atan2(kn[1] - h[1], kn[0] - h[0])), ds = wrap(Math.atan2(A[1] - K[1], A[0] - K[0]) - Math.atan2(a[1] - kn[1], a[0] - kn[0])) - dt;
        const g = { t: dt, s: ds, f: p(n) - dt - ds };
        const bl = prepLayer(l, B), active = l._act; active.length = 0;
        for (let bi = 0; bi < bl.length; bi++) {
          const e = bl[bi], av = (g[e.id] || 0) * D;
          if (av) active.push(bi, e.b, e.full, av, e.full ? C(av) : 0, e.full ? S(av) : 0);
        }
        const dhx = hip[0] - h[0], dhy = hip[1] - h[1], alen = active.length;
        const evalCached = (x0, y0, w0, h0, nx, ny, dst, ox, oy, isShadow, nt, col) => {
          const wc = getWeightCache(l, bl, x0, y0, w0, h0, nx, ny), ws = wc.weights, xs = wc.xs, ys = wc.ys, nb = wc.nb;
          let o = 0, idx = 0;
          const c0 = col ? col[0] : 0, c1 = col ? col[1] : 0, c2 = col ? col[2] : 0, c3 = col ? col[3] : 1;
          for (let j = 0; j <= ny; j++) {
            const tv = j / ny;
            for (let i = 0; i <= nx; i++) {
              let qx = xs[idx], qy = ys[idx];
              const baseW = idx * nb;
              for (let ai = 0; ai < alen; ai += 6) {
                const bi = active[ai], b = active[ai + 1], wt = ws[baseW + bi];
                if (!wt) continue;
                const bx = b.at[0], by = b.at[1], rx = qx - bx, ry = qy - by;
                let cw, sw;
                if (active[ai + 2]) { cw = active[ai + 4]; sw = active[ai + 5]; }
                else { const wa = active[ai + 3] * wt; cw = C(wa); sw = S(wa); }
                qx = bx + rx * cw - ry * sw; qy = by + rx * sw + ry * cw;
              }
              outXY(qx + dhx, qy + dhy, _out);
              if (isShadow) {
                dst[o] = _out[0] - 7; dst[o + 1] = _out[1] + 10;
                dst[o + 2] = (i / nx - nt[2]) / nt[0]; dst[o + 3] = (tv - nt[3]) / nt[1];
                dst[o + 4] = dst[o + 5] = dst[o + 6] = 0; dst[o + 7] = 1;
              } else {
                dst[o] = _out[0]; dst[o + 1] = _out[1];
                dst[o + 2] = i / nx; dst[o + 3] = tv;
                dst[o + 4] = c0; dst[o + 5] = c1; dst[o + 6] = c2; dst[o + 7] = c3;
              }
              o += 8; idx++;
            }
          }
        };
        const fn = (x, y) => {
          let qx = x, qy = y;
          for (let ai = 0; ai < alen; ai += 6) {
            const b = active[ai + 1], full = active[ai + 2], av = active[ai + 3];
            let wt = full ? 1 : sideP(x, y, b.at, b.d, b._dl, b.r, b._2r);
            if (!full && b.or) { const ow = sideP(x, y, b.or[0], b.or[1], b._orL, b.or[2], b._or2r); if (ow > wt) wt = ow; }
            if (b.and && wt) for (let ki = 0; ki < b.and.length; ki++) { const q = b.and[ki]; wt *= sideP(x, y, q[0], q[1], b._andL[ki], q[2], b._and2r[ki]); }
            if (wt) {
              const bx = b.at[0], by = b.at[1], rx = qx - bx, ry = qy - by;
              const cw = full ? active[ai + 4] : C(av * wt), sw = full ? active[ai + 5] : S(av * wt);
              qx = bx + rx * cw - ry * sw; qy = by + rx * sw + ry * cw;
            }
          }
          return outXY(qx + dhx, qy + dhy, _out);
        };
        fn.fill = (tex, nx, ny, dst, col) => evalCached(tex.x, tex.y, tex.w, tex.h, nx, ny, dst, 0, 0, false, null, col);
        fn.fillShadow = (x0, y0, w0, h0, nt, nx, ny, dst) => evalCached(x0, y0, w0, h0, nx, ny, dst, 0, 0, true, nt, null);
        maps[l.id] = fn;
        J[l.id] = [outXY(hip[0], hip[1], [0, 0]), outXY(K[0], K[1], [0, 0]), outXY(A[0], A[1], [0, 0])];
      } else {
        const bl = prepLayer(l, B), active = l._act; active.length = 0;
        const jPts = new Array(bl.length);
        for (let bi = 0; bi < bl.length; bi++) {
          const e = bl[bi], av = (pose[e.id] || 0) * D;
          if (av) active.push(bi, e.b, e.full, av, e.full ? C(av) : 0, e.full ? S(av) : 0);
        }
        const alen = active.length, sw = l.sway, pre = l.pre, preXY = l.preXY;
        const canUseCache = !sw && (!pre || (l.preStatic ? l.preStatic(pose) : false));
        const evalPt = (x, y, dst) => {
          if (preXY) { preXY(x, y, pose, _pre); x = _pre[0]; y = _pre[1]; }
          else if (pre) { const pv = pre(x, y, p); x = pv[0]; y = pv[1]; }
          if (sw && y < sw[1]) x += S(time * 0.07 + x * 0.012) * sw[3] * ((sw[1] - y) / sw[2]) ** 1.5;
          let qx = x, qy = y;
          for (let ai = 0; ai < alen; ai += 6) {
            const b = active[ai + 1], full = active[ai + 2], av = active[ai + 3];
            let wt = full ? 1 : sideP(x, y, b.at, b.d, b._dl, b.r, b._2r);
            if (!full && b.or) { const ow = sideP(x, y, b.or[0], b.or[1], b._orL, b.or[2], b._or2r); if (ow > wt) wt = ow; }
            if (b.and && wt) for (let ki = 0; ki < b.and.length; ki++) { const q = b.and[ki]; wt *= sideP(x, y, q[0], q[1], b._andL[ki], q[2], b._and2r[ki]); }
            if (wt) {
              const bx = b.at[0], by = b.at[1], rx = qx - bx, ry = qy - by;
              const cw = full ? active[ai + 4] : C(av * wt), sw2 = full ? active[ai + 5] : S(av * wt);
              qx = bx + rx * cw - ry * sw2; qy = by + rx * sw2 + ry * cw;
            }
          }
          return outXY(qx, qy, dst);
        };
        const fn = (x, y) => evalPt(x, y, _out);
        if (canUseCache) {
          const evalCached = (x0, y0, w0, h0, nx, ny, dst, isShadow, nt, col) => {
            const wc = getWeightCache(l, bl, x0, y0, w0, h0, nx, ny), ws = wc.weights, xs = wc.xs, ys = wc.ys, nb = wc.nb;
            let o = 0, idx = 0;
            const c0 = col ? col[0] : 0, c1 = col ? col[1] : 0, c2 = col ? col[2] : 0, c3 = col ? col[3] : 1;
            for (let j = 0; j <= ny; j++) {
              const tv = j / ny;
              for (let i = 0; i <= nx; i++) {
                let qx = xs[idx], qy = ys[idx];
                const baseW = idx * nb;
                for (let ai = 0; ai < alen; ai += 6) {
                  const bi = active[ai], b = active[ai + 1], wt = ws[baseW + bi];
                  if (!wt) continue;
                  const bx = b.at[0], by = b.at[1], rx = qx - bx, ry = qy - by;
                  let cw, sw2;
                  if (active[ai + 2]) { cw = active[ai + 4]; sw2 = active[ai + 5]; }
                  else { const wa = active[ai + 3] * wt; cw = C(wa); sw2 = S(wa); }
                  qx = bx + rx * cw - ry * sw2; qy = by + rx * sw2 + ry * cw;
                }
                outXY(qx, qy, _out);
                if (isShadow) {
                  dst[o] = _out[0] - 7; dst[o + 1] = _out[1] + 10;
                  dst[o + 2] = (i / nx - nt[2]) / nt[0]; dst[o + 3] = (tv - nt[3]) / nt[1];
                  dst[o + 4] = dst[o + 5] = dst[o + 6] = 0; dst[o + 7] = 1;
                } else {
                  dst[o] = _out[0]; dst[o + 1] = _out[1];
                  dst[o + 2] = i / nx; dst[o + 3] = tv;
                  dst[o + 4] = c0; dst[o + 5] = c1; dst[o + 6] = c2; dst[o + 7] = c3;
                }
                o += 8; idx++;
              }
            }
          };
          fn.fill = (tex, nx, ny, dst, col) => evalCached(tex.x, tex.y, tex.w, tex.h, nx, ny, dst, false, null, col);
          fn.fillShadow = (x0, y0, w0, h0, nt, nx, ny, dst) => evalCached(x0, y0, w0, h0, nx, ny, dst, true, nt, null);
        }
        maps[l.id] = fn;
        for (let bi = 0; bi < bl.length; bi++) { const q = bl[bi].b.at; jPts[bi] = evalPt(q[0], q[1], [0, 0]); }
        J[l.id] = jPts;
      }
    }
    return { maps, J };
  }
  window.ArcadeEnemies = { ENEMIES, CLIPS, HIT, load, solve };
})();
