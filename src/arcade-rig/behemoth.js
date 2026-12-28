/* ARCADE RIG — Lumora Behemoth (boss Stage 1). Dikethok saka gambar 3/4 (behemoth-kf/0-master.png): awak, bau, lengen, tangan, sikil papat.
 * Semi-3D: awak duwe jero (yw nggeser rai menyang tengah), lengen bisa memendek merga perspektif, malik lewat pandangan ngarep.
 * Koordinat = piksel master (2752 x 1536). Angka lengen: posisi ugel-ugel saka bau (lx, ly), puteran tangan (lh). */
(function () {
  const EN = window.ArcadeEnemies, D = Math.PI / 180, S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wr = (a) => Math.atan2(S(a), C(a)), rnd = (a, b) => a + Math.random() * (b - a);
  const spin = (p, o, a) => { const x = p[0] - o[0], y = p[1] - o[1], c = C(a), s = S(a); return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }, ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const K = 0.325, O = [1460, 1500], WAIST = [1430, 930], CORE = [1205, 700], EYE = [1252, 502], BASE = `${window.ARCADE_BASE || ''}/assets/stage1/behemoth`;

  const LEGS = { // h pinggul, k dengkul, a polok; f* = panggonane pas madhep ngarep
    BL: { h: [1120, 1000], k: [1112, 1140], a: [1095, 1255], fh: [1340, 1000], fa: [1215, 1262], r: 46, shade: 0.8, grid: [6, 9] },
    BR: { h: [1660, 890], k: [1850, 975], a: [2075, 1265], fh: [1580, 1000], fa: [1705, 1262], r: 80, shade: 0.84, grid: [13, 12] },
    FL: { h: [1130, 930], k: [810, 925], a: [570, 1215], fh: [1230, 920], fa: [890, 1255], r: 95, grid: [16, 12] },
    FR: { h: [1530, 900], k: [1592, 1055], a: [1650, 1235], fh: [1690, 920], fa: [2030, 1255], r: 52, grid: [10, 13] },
  };
  const LEG_IDS = Object.keys(LEGS);
  for (const id of LEG_IDS) {
    const l = LEGS[id];
    l.l1 = len(l.h, l.k); l.l2 = len(l.k, l.a);
    l.sg = Math.sign((l.a[0] - l.h[0]) * (l.k[1] - l.h[1]) - (l.a[1] - l.h[1]) * (l.k[0] - l.h[0]));
    l.js = [l.h, l.k, l.a];
    l.a0 = ang(l.h, l.k); l.a1 = ang(l.k, l.a);
    l.A = [l.a0, l.a1, Math.PI / 2];
    const u1 = (l.A[0] + l.A[0] + wr(l.A[1] - l.A[0])) / 2;
    const u2 = (l.A[1] + l.A[1] + wr(l.A[2] - l.A[1])) / 2;
    l.cu = [C(u1), C(u2)]; l.su = [S(u1), S(u2)];
  }
  const ARMS = { L: { s: [1040, 600], e: [745, 645], w: [520, 660], fs: 1080, sg: 1, r: 88 }, R: { s: [1810, 595], e: [2085, 665], w: [2400, 680], fs: 1840, sg: -1, r: 95 } };
  for (const n of ['L', 'R']) {
    const m = ARMS[n];
    m.l1 = len(m.s, m.e); m.l2 = len(m.e, m.w);
    m.js = [m.s, m.e];
    m.a0 = ang(m.s, m.e); m.a1 = ang(m.e, m.w);
    m.A = [m.a0, m.a1];
    const u1 = (m.A[0] + m.A[0] + wr(m.A[1] - m.A[0])) / 2;
    m.cu = [C(u1)]; m.su = [S(u1)];
  }
  const _pt = [0, 0], _tmp = [0, 0];

  /** Rantai balung alus (zero-alloc scalar version): menulis ke dst[0..1]. */
  function chainXY(vx, vy, js, cu, su, N, A, B, L, r, z, dst) {
    let i = 0, w = 0;
    for (let j = 1; j < js.length; j++) {
      const q = ease((((vx - js[j][0]) * cu[j - 1] + (vy - js[j][1]) * su[j - 1]) / r + 1) / 2);
      if (q > 0) { i = j; w = q; }
    }
    const at = i > 1 ? i : 1, o = js[at], n = N[at], a0 = A[at - 1], a1 = a0 + wr(A[at] - a0), b0 = B[at - 1], b1 = b0 + wr(B[at] - b0 - (a1 - a0)) + (a1 - a0);
    const a = lerp(a0, a1, w), b = lerp(b0, b1, w), s = lerp(L[at - 1], L[at], w);
    const ca = C(a), sa = S(a), cb = C(b), sb = S(b);
    const x = vx - o[0], y = vy - o[1], U = (x * ca + y * sa) * s, V = (y * ca - x * sa) * z;
    dst[0] = n[0] + U * cb - V * sb;
    dst[1] = n[1] + U * sb + V * cb;
  }
  /** Loro ruas saka P menyang W; k = sepira mlengkunge (-1..1). Kurang saka 1 = sikute madhep kamera, dadi ketok luwih cendhak. */
  function bend(P, W, l1, l2, k) { const d = Math.max(40, len(P, W)), t = ang(P, W), m = Math.max(1, d / ((l1 + l2) * 0.995)), a1 = l1 * m, a2 = l2 * m, a = clamp((a1 * a1 - a2 * a2 + d * d) / (2 * d), -a1, a1), h = Math.sqrt(Math.max(0, a1 * a1 - a * a)) * k; return [P[0] + C(t) * a - S(t) * h, P[1] + S(t) * a + C(t) * h]; }

  function solve(en, pose, X, Y, time) {
    const p = (k) => pose[k] || 0, yw = pose.yw || 0, ywC = clamp(yw, 0, 1);
    const nod = (pose.nod || 0) * D, op = pose.op || 0, ln = (pose.ln || 0) * D, bow = pose.bow || 0, br1 = (pose.ab || 0) * 0.01;
    const px = pose.px || 0, py = pose.py || 0, bx = pose.bx || 0, by = pose.by || 0, tw = pose.tw || 0, be = pose.be || 0;
    const Ox = O[0], Oy = O[1], Wx = WAIST[0], Wy = WAIST[1], Cx = CORE[0], Cy = CORE[1];
    const outXY = (qx, qy, dst) => { dst[0] = X + (qx - Ox) * K + px; dst[1] = Y + (qy - Oy) * K + py; return dst; };
    const leanXY = (x, y, dst) => {
      const w = ease((960 - y) / 330);
      y = lerp(y, Wy + (y - Wy) * (1 - bow * 0.3), w);
      const a = ln * w, dx = x - Wx, dy = y - Wy, ca = C(a), sa = S(a);
      dst[0] = Wx + dx * ca - dy * sa + bx;
      dst[1] = Wy + dx * sa + dy * ca + by;
      return dst;
    };
    const Txy = (x, y, dst) => {
      if (op) { const dx = x - Cx, dy = y - Cy, r = Math.hypot(dx, dy) || 1, k = Math.exp(-((r / 210) ** 2)) * op * 0.34; x += dx * k; y += dy * k; }
      if (nod) {
        const dxn = (x - 1215) / 330, dyn = (y - 420) / 330, nw = Math.exp(-(dxn * dxn) - dyn * dyn);
        const na = nod * nw, cn = C(na), sn = S(na), rx = x - 1330, ry = y - 640;
        x = 1330 + rx * cn - ry * sn; y = 640 + rx * sn + ry * cn;
      }
      if (y < 330) { const s3 = (330 - y) / 300; x += S(time * 0.045 + x * 0.006) * (s3 ** 1.6) * 9 + tw * (s3 ** 1.5); }
      if (y > 840) x += (S(time * 0.05 + y * 0.01) * 5 + be) * (((y - 840) / 330) ** 1.3) * clamp((1330 - x) / 60, 0, 1);
      if (y > 660 && x > 1620) x += be * 0.5 * ((y - 660) / 150);
      if (yw) x += yw * 260 * (x < Cx ? ease((x - 880) / 320) : ease((2040 - x) / 835)) * clamp((1180 - y) / 260, 0, 1);
      if (br1) { const dbx = (x - 1450) / 460, dby = (y - 620) / 330, bw = Math.exp(-(dbx * dbx) - dby * dby); x += (x - 1450) * br1 * bw; y += (y - 760) * br1 * bw; }
      return leanXY(x, y, dst);
    };
    const maps = {}, J = {};
    maps.body = maps.padL = maps.padR = (x, y) => { Txy(x, y, _tmp); return outXY(_tmp[0], _tmp[1], _pt); };
    for (let li = 0; li < LEG_IDS.length; li++) {
      const id = LEG_IDS[li], l = LEGS[id];
      const H = leanXY(lerp(l.h[0], l.fh[0], ywC), lerp(l.h[1], l.fh[1], ywC), [0, 0]);
      const F = [lerp(l.a[0], l.fa[0], ywC) + (pose[id + 'x'] || 0), lerp(l.a[1], l.fa[1], ywC) + (pose[id + 'y'] || 0)];
      const N = bend(H, F, l.l1, l.l2, l.sg);
      const ns = [H, N, F], B = [ang(H, N), ang(N, F), Math.PI / 2 + (pose[id + 'a'] || 0) * D], L = [len(H, N) / l.l1, len(N, F) / l.l2, 1];
      const js = l.js, cu = l.cu, su = l.su, A = l.A, rr = l.r;
      maps[id] = (x, v) => { chainXY(x, v, js, cu, su, ns, A, B, L, rr, 1, _tmp); return outXY(_tmp[0], _tmp[1], _pt); };
      J[id] = [outXY(H[0], H[1], [0, 0]), outXY(N[0], N[1], [0, 0]), outXY(F[0], F[1], [0, 0])];
    }
    for (let ai = 0; ai < 2; ai++) {
      const n = ai ? 'R' : 'L', m = ARMS[n], q = ai ? 'r' : 'l', g = pose[q + 'g'] || 0;
      const sx0 = lerp(m.s[0], m.fs, ywC), sy0 = m.s[1];
      const P = leanXY(sx0, sy0, [0, 0]);
      const W = [lerp(P[0], sx0, g) + (pose[q + 'x'] || 0), lerp(P[1], sy0, g) + (pose[q + 'y'] || 0)];
      const N = bend(P, W, m.l1, m.l2, m.sg * (pose[q + 'k'] || 0)), z = pose[q + 'z'] || 1, zHalf = lerp(1, z, 0.5);
      const B = [ang(P, N), ang(N, W)], L = [len(P, N) / m.l1, len(N, W) / m.l2], h = (pose[q + 'h'] || 0) * D, cuA = (pose[q + 'c'] || 0) * D * m.sg;
      const js = m.js, cu = m.cu, su = m.su, A = m.A, rr = m.r, wx0 = m.w[0], wy0 = m.w[1], Wx0 = W[0], Wy0 = W[1];
      maps['arm' + n] = (x, v) => { chainXY(x, v, js, cu, su, [P, N], A, B, L, rr, zHalf, _tmp); return outXY(_tmp[0], _tmp[1], _pt); };
      const handXY = (x, v, dst) => {
        const angH = h + cuA * (clamp((wy0 - v) / 380, 0, 1) ** 1.3), ch = C(angH), sh = S(angH);
        const rx = x - wx0, ry = v - wy0;
        return outXY(Wx0 + (rx * ch - ry * sh) * z, Wy0 + (rx * sh + ry * ch) * z, dst);
      };
      maps['hand' + n] = (x, v) => handXY(x, v, _pt);
      J['arm' + n] = [outXY(P[0], P[1], [0, 0]), outXY(N[0], N[1], [0, 0]), outXY(W[0], W[1], [0, 0])];
      J['tip' + n] = handXY(wx0 + 40 * m.sg, 340, [0, 0]);
    }
    Txy(CORE[0], CORE[1], _tmp); J.core = outXY(_tmp[0], _tmp[1], [0, 0]);
    Txy(EYE[0], EYE[1], _tmp); J.eye = outXY(_tmp[0], _tmp[1], [0, 0]);
    Txy(1315, 200, _tmp); J.top = outXY(_tmp[0], _tmp[1], [0, 0]);
    return { maps, J };
  }

  let busy = null;
  const build = (id) => busy ||= (async () => {
    const im = new Image(); const src = BASE + '.webp'; im.src = window.optAsset?.(src) ?? src; const [at] = await Promise.all([fetch(window.optAsset?.(BASE + '.json') ?? BASE + '.json').then((r) => r.json()), im.decode()]), cut = {}, s = im.width / 2040; // koordinat .json digawe kanggo gambar amba 2040; salinan sing dicilikke (opt) kudu melu diskala
    for (const k in at) { const a = at[k], c = mk(a.w, a.h); c.getContext('2d').drawImage(im, a.u * s, a.v * s, a.w * s, a.h * s, 0, 0, a.w, a.h); cut[k] = { canvas: c, x: a.x, y: a.y, w: a.ww, h: a.hh }; }
    const L = [], leg = (i) => L.push({ id: i, tex: cut[i], shade: LEGS[i].shade, grid: LEGS[i].grid }); leg('BL'); leg('BR'); leg('FL'); L.push({ id: 'body', tex: cut.body, grid: [28, 26] }); leg('FR');
    for (const n of ['R', 'L']) L.push({ id: 'arm' + n, tex: cut['arm' + n], grid: [18, 10] }, { id: 'hand' + n, tex: cut['hand' + n], grid: [9, 11] }, { id: 'pad' + n, tex: cut['pad' + n], grid: [9, 10] });
    return { id: id.src, def: { name: 'Lumora Behemoth', k: K, origin: O, rim: [0.3, 0.45, 0.32], reach: 380, clips: 'behemoth', high: 760, act, solve, mind, fx, soft: true, root: cut.armR }, layers: L };
  })().catch((e) => { busy = null; throw e; });

  /* ---------- pose ---------- */
  const REST = { lx: -455, ly: 268, lh: -138, lk: 0.9, lz: 1, rx: 320, ry: 385, rh: 163, rk: 0.8, rz: 1 };
  const WIDE = { lx: -505, ly: 40, lh: -4, lk: 0.5, rx: 560, ry: 60, rh: 4, rk: 0.5 }, EVEN = { lx: -390, ly: 330, lh: -150, lk: 0.7, rx: 390, ry: 330, rh: 150, rk: 0.7 };
  const UP = { lx: 120, ly: -430, lh: 24, lk: -0.75, rx: -120, ry: -430, rh: -24, rk: -0.75 }, SIDE = { lx: -470, ly: -130, lh: -20, lk: 0.6, rx: 500, ry: -130, rh: 20, rk: 0.6 };
  const SOIL = { lg: 1, lx: -290, ly: 530, lh: -172, lk: 0.7, lc: 14, lz: 1.12, rg: 1, rx: -270, ry: 610, rh: 186, rk: 0.6, rc: 14, rz: 1.18 };
  const MOVES = {
    // loro tangan diangkat -> dibanting
    shake: { len: 132, keys: [[16, { by: 95, ln: 3, nod: 5, lx: -400, ly: 300, lh: -140, rx: 400, ry: 300, rh: 140 }, 'io'], [28, { by: 20, ln: 4, nod: -4, ...SIDE }, 'io'], [42, { by: -45, ln: 5, nod: -9, op: 0.2, ...UP }, 'out'], [61, { by: -62, ln: 7, nod: -12, op: 0.3, ...UP, ly: -455, ry: -455 }, 'io'], [70, { by: 165, bx: -40, ln: -7, bow: 0.75, nod: 9, ...SOIL }, 'in'], [75, { by: 185, bx: -40, ln: -7, bow: 0.85, nod: 11, ...SOIL }, 'out'], [96, { by: 150, bx: -36, ln: -6, bow: 0.65, nod: 6, ...SOIL }, 'io'], [114, { by: 40, ln: 1, ...EVEN }, 'io'], [132, {}, 'io']] },
    // backhand kiwa: tangan nyilang dhadha -> disapu nyrempet lemah
    sweep: { len: 104, keys: [[30, { by: 45, bx: 75, ln: 6, yw: 0.42, nod: 4, lx: 270, ly: 190, lh: -262, lk: 0.5, lz: 1.2, rx: 470, ry: 160, rh: 88, rk: 0.6 }, 'io'], [45, { by: 58, bx: 95, ln: 8, yw: 0.5, nod: 6, lx: 310, ly: 170, lh: -272, lk: 0.5, lz: 1.22, rx: 490, ry: 130, rh: 80, rk: 0.6 }, 'io'], [52, { by: 120, bx: -20, ln: -3, yw: 0.1, bow: 0.4, lx: 20, ly: 500, lh: -205, lk: 0.2, lz: 1.42, rx: 430, ry: 240, rh: 105 }, 'in'], [58, { by: 105, bx: -170, ln: -10, yw: -0.3, bow: 0.3, nod: -4, lx: -500, ly: 330, lh: -112, lk: 0.3, lz: 1.3, lc: -14, rx: 340, ry: 360, rh: 140 }, 'lin'], [68, { by: 70, bx: -175, ln: -9, yw: -0.34, nod: -6, lx: -540, ly: 20, lh: -48, lk: 0.6, lz: 1.12, lc: 10, rx: 320, ry: 380, rh: 150 }, 'out'], [82, { by: 40, bx: -110, ln: -5, yw: -0.2, lx: -480, ly: 120, lh: -80 }, 'io'], [104, {}, 'io']] },
    // ngamuk: tangan tengen nyusul saka ndhuwur
    hook: { len: 100, keys: [[26, { by: 20, bx: -40, ln: 6, yw: -0.2, nod: -5, rx: 430, ry: -260, rh: 40, rk: 0.7, lx: -420, ly: 260, lh: -120 }, 'io'], [40, { by: 5, bx: 30, ln: 9, yw: -0.2, nod: -8, rx: 390, ry: -330, rh: 30, rk: 0.7, lx: -430, ly: 240, lh: -120 }, 'io'], [50, { by: 150, bx: -190, ln: -11, yw: 0.32, bow: 0.55, nod: 6, rg: 1, rx: -560, ry: 560, rh: 214, rk: 0.4, rz: 1.38, lx: -330, ly: 200, lh: -60 }, 'in'], [58, { by: 165, bx: -200, ln: -12, yw: 0.34, bow: 0.6, nod: 8, rg: 1, rx: -600, ry: 560, rh: 222, rk: 0.4, rz: 1.34, lx: -340, ly: 190, lh: -60 }, 'out'], [76, { by: 80, bx: -110, ln: -5, rx: -60, ry: 470, rh: 190, rz: 1.1 }, 'io'], [100, {}, 'io']] },
    // ngamuk: nggero -> tangan nancep lemah (oyot metu) -> kristal dikumpulne neng ndhuwur -> udan kristal
    rage: { len: 262, keys: [[14, { by: 90, bow: 0.4, nod: 8, lx: -260, ly: 330, rx: 260, ry: 330 }, 'io'], [28, { by: -45, ln: 5, nod: -17, op: 0.7, ...WIDE, ly: -20, ry: 0, lc: -16, rc: -16 }, 'out'], [50, { by: -50, ln: 6, nod: -18, op: 0.8, ...WIDE, ly: -50, ry: -30, lc: -20, rc: -20 }, 'io'], [62, { by: 200, bow: 0.8, ln: -5, nod: 12, op: 0.2, ...SOIL, ly: 580, ry: 660 }, 'in'], [128, { by: 188, bow: 0.75, ln: -5, nod: 9, op: 0.35, ...SOIL, ly: 580, ry: 660 }, 'io'], [146, { by: 10, ln: 3, nod: -8, op: 0.5, ...SIDE }, 'io'], [160, { by: -50, ln: 5, nod: -14, op: 0.7, ...UP, lx: -60, rx: 60, lh: 6, rh: -6 }, 'out'], [186, { by: -62, ln: 7, nod: -16, op: 0.9, ...UP, lx: -70, rx: 70, ly: -455, ry: -455, lh: 2, rh: -2 }, 'io'], [196, { by: 60, bx: -90, ln: -9, nod: 2, op: 0.2, lx: -500, ly: 90, lh: -74, lk: 0.4, lz: 1.18, rx: 60, ry: 330, rh: 230, rk: 0.4, rz: 1.3 }, 'in'], [226, { by: 85, bx: -80, ln: -7, nod: 6, lx: -480, ly: 170, lh: -92, lk: 0.4, rx: 120, ry: 380, rh: 214, rk: 0.4 }, 'io'], [262, {}, 'io']] },
    // ultimate: ngumpulne cahya -> dhadha mbukak -> sinar -> lemes, ngebul
    ult: { len: 380, keys: [[20, { by: 80, bow: 0.2, nod: 4, ...EVEN }, 'io'], [44, { by: 125, bow: 0.35, ln: 2, nod: 8, op: 0.2, lx: 70, ly: 230, lh: -262, lk: 0.9, lz: 1.12, rx: -230, ry: 250, rh: 262, rk: 0.9, rz: 1.15 }, 'io'], [96, { by: 150, bow: 0.45, ln: 3, nod: 11, op: 0.45, lx: 90, ly: 215, lh: -266, lk: 0.9, lz: 1.14, rx: -250, ry: 235, rh: 266, rk: 0.9, rz: 1.17 }, 'io'], [108, { by: -35, bx: 40, ln: 7, nod: -20, op: 1.15, ...WIDE, ly: -90, ry: -70, lc: -24, rc: -24 }, 'out'], [118, { by: 40, bx: 55, ln: 2, nod: -15, op: 1.25, ...WIDE, ly: 60, ry: 60, lh: -40, rh: 40, lc: -20, rc: -20 }, 'io'], [226, { by: 60, bx: 85, ln: 4, nod: -17, op: 1.3, ...WIDE, ly: 90, ry: 90, lh: -46, rh: 46, lc: -20, rc: -20 }, 'io'], [246, { by: 190, bx: 0, ln: -6, bow: 0.8, nod: 14, op: 0.2, lg: 1, lx: -350, ly: 540, lh: -160, rg: 1, rx: 260, ry: 570, rh: 170 }, 'io'], [345, { by: 205, bx: 0, ln: -6, bow: 0.9, nod: 16, lg: 1, lx: -350, ly: 540, lh: -160, rg: 1, rx: 260, ry: 570, rh: 170 }, 'io'], [380, {}, 'io']] },
    turn: { len: 52, keys: [[26, { yw: 1, by: 40, ...EVEN }, 'io'], [52, {}, 'io']] },
    spawn: { len: 118, keys: [[1, { by: 330, bow: 1, ln: -4, nod: 18, lg: 1, lx: -300, ly: 560, rg: 1, rx: 240, ry: 600 }, 'lin'], [28, { by: 320, bow: 1, ln: -4, nod: 18, lg: 1, lx: -300, ly: 560, rg: 1, rx: 240, ry: 600 }, 'lin'], [58, { by: 40, ln: 2, nod: 2, ...EVEN }, 'io'], [74, { by: -45, ln: 6, nod: -18, op: 0.6, ...WIDE, ly: -30, ry: -10, lc: -16, rc: -16 }, 'out'], [96, { by: -48, ln: 7, nod: -19, op: 0.7, ...WIDE, ly: -50, ry: -30, lc: -20, rc: -20 }, 'io'], [118, {}, 'io']] },
    // mati: goyah -> dengkul ambruk -> gebruk -> cahya padham
    dead: { len: 9999, keys: [[10, { by: -30, bx: 60, ln: 9, nod: -16, op: 0.8, ...WIDE, ly: -40, ry: -60 }, 'out'], [40, { by: 90, bx: 20, ln: -3, nod: 6, op: 0.3, lx: -300, ly: 380, lh: -150, rx: 420, ry: 200, rh: 110 }, 'io'], [54, { by: 100, bx: 60, ln: 5, nod: -8, op: 0.5, lx: -380, ly: 300, lh: -140, rx: 380, ry: 330, rh: 140 }, 'io'], [74, { by: 400, bx: -30, ln: -8, bow: 1, nod: 16, FLx: -120, FRx: 60, BRx: 150, BLx: -60, lg: 1, lx: -420, ly: 640, lh: -110, rg: 1, rx: 330, ry: 650, rh: 110 }, 'in'], [82, { by: 370, bx: -30, ln: -7, bow: 0.9, nod: 9, FLx: -120, FRx: 60, BRx: 150, BLx: -60, lg: 1, lx: -430, ly: 650, lh: -100, rg: 1, rx: 340, ry: 660, rh: 100 }, 'out'], [96, { by: 415, bx: -30, ln: -9, bow: 1.05, nod: 20, FLx: -120, FRx: 60, BRx: 150, BLx: -60, lg: 1, lx: -430, ly: 660, lh: -98, rg: 1, rx: 340, ry: 670, rh: 98 }, 'io']] },
  };
  const EASE = { in: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, io: ease, lin: (t) => t };
  const compact = (arr, pred) => { let w = 0; for (let i = 0; i < arr.length; i++) { const it = arr[i]; if (pred(it)) arr[w++] = it; } arr.length = w; };
  function play(f, n) { f.mv = { n, t: 0, from: { ...(f.P || REST) } }; }
  function step(f) {
    const m = f.mv;
    if (!m) { const P = f.P ||= { ...REST }; for (const k in P) P[k] = lerp(P[k], REST[k] || 0, 0.12); return P; }
    const M = MOVES[m.n], t = ++m.t, keys = M.keys;
    let a = m.from, t0 = 0, b = keys[0];
    for (let i = 0; i < keys.length; i++) { b = keys[i]; if (t <= b[0]) break; a = b[1]; t0 = b[0]; }
    if (t > b[0]) a = b[1];
    const b1 = b[1], u = t > b[0] ? 1 : EASE[b[2]]((t - t0) / Math.max(1, b[0] - t0));
    const P = (f._pA === f.P ? (f._pB ||= {}) : (f._pA ||= {}));
    for (const k in P) delete P[k];
    for (const k in REST) P[k] = lerp(a[k] ?? REST[k], b1[k] ?? REST[k], u);
    for (const k in a) if (!(k in P)) P[k] = lerp(a[k], b1[k] ?? 0, u);
    for (const k in b1) if (!(k in P)) P[k] = lerp(0, b1[k], u);
    f.P = P; if (t >= M.len) f.mv = null; return P;
  }
  EN.CLIPS.behemoth = {
    idle: () => ({}), atk: { len: 30, keys: [[30, {}, 'io']] }, launch: { len: 20, keys: [[20, {}, 'io']] }, air: { len: 401, keys: [[401, {}, 'io']] }, air2: { len: 401, keys: [[401, {}, 'io']] }, crash: { len: 300, keys: [[300, {}, 'io']] }, down: { len: 30, keys: [[30, {}, 'io']] },
    hit: { len: 24, keys: [[3, { bx: 26, by: 14, ln: 2.6, nod: -6, tw: 24 }, 'out'], [11, { bx: 8, by: -4, ln: -1, nod: 3, tw: -14 }, 'io'], [24, {}, 'io']] },
    dead: { len: 215, end: 'spawn', keys: [[2, { al: 1 }, 'lin'], [165, { al: 1 }, 'lin'], [215, { al: 0 }, 'io']] }, spawn: { len: 24, from: { al: 0 }, keys: [[24, { al: 1 }, 'io']] },
  };

  /* ---------- utek ---------- */
  const mid = (st, f) => st.fx2w(f.e.x) - f.way * f.d.off;
  function mind(st, f) {
    if (f.dead) return; f.way ||= -1; f.face = -f.way * st.dir; f.cd--; f.ucd = (f.ucd ?? 260) - 1; f.go = 0; f.wide = f.mv && f.mv.n !== 'turn' && f.mv.n !== 'sweep'; if (f.mv) return cast(st, f); if (st.dead) return;
    const c = mid(st, f), p = f.hp / f.max, n = p < 0.35 ? 3 : p < 0.7 ? 2 : 1, far = (st.wx - c) * f.way, gap = far - f.d.off;
    if (far < -260) { play(f, 'turn'); return; }
    if (f.sum < n - 1) { f.sum++; f.cd = 330; play(f, 'rage'); st.say('BEHEMOTH ENRAGED!', 'Watch for roots and falling crystals'); return; }
    if (n === 3 && f.ucd <= 0 && f.cd <= 30) { f.ucd = 1150; f.cd = 480; play(f, 'ult'); st.say('LUMORA BEAM', 'Get out of its path!'); return; }
    if (f.cd <= 0) { f.i = (f.i || 0) + 1; f.near = f.i % 2 === 1; const s = gap < 900 && f.i % 2 === 0, r = n > 1 && !s && f.i % 5 === 0; f.cd = (r ? 345 : s ? 235 : 262) - n * 20; play(f, r ? 'rage' : s ? 'sweep' : 'shake'); f.combo = s && n > 1; return; }
    const to = f.near ? 330 : 880, d = gap - to; f.pace = Math.abs(d) > (f.pace ? 40 : 120); if (f.cd > 12 && f.pace) f.go = Math.sign(d); // bar nyerang: maju nyedhak, bar kuwi mundur, gantian
  }
  const mark = (st, f, x, z, r, T, o = {}) => { const m = { x: clamp(x, st.lim[0], st.lim[1]), z: clamp(z, st.zlim[0], st.zlim[1]), r, t: 0, T, f, cue: false, ...o }; st.marks.push(m); return m; };
  function cast(st, f) { // tandha abang + akibate saben jurus
    const m = f.mv, t = m.t, w = f.way, c = mid(st, f), X = st.wx, z = st.z, n = f.hp / f.max < 0.35 ? 3 : f.hp / f.max < 0.7 ? 2 : 1, reach = (x, a, b) => c + w * clamp((x - c) * w, a, b);
    if (m.n === 'shake') { if (t === 1) { m.x = reach(X, 1150, 2150); mark(st, f, m.x, z, 430, 69, { dmg: 1.05 }); if (n > 1) for (const s of [-1, 1]) mark(st, f, m.x + s * 640, z + s * 120, 260, 92, { quiet: 1, dmg: 0.6 }); } if (t === 70) { ring(st, m.x, 460, 1.9); ring(st, m.x, 460, 2.7, -7); st.shake = 24; crash(st, f, m.x, z, 1.35, 5); crash(st, f, c + w * 820, 260, 1.25); st.leaf(m.x, z, 20, 26, (i) => { const a = i / 26 * 6.28; return [C(a) * rnd(10, 26), rnd(12, 34), S(a) * 9]; }); } if (t === 92 && n > 1) { ring(st, m.x, 460, 3.6); st.shake = Math.max(st.shake, 12); st.jolt(70); } }
    if (m.n === 'sweep') { if (t === 1) for (let i = 0; i < 5; i++) mark(st, f, c + w * (850 + i * 330), z, 270, 51 + i * 2, { quiet: 1, dmg: 0.85 }); if (t === 53) { st.jolt(60); st.gusts.push({ X: c + w * 1350, z: 300, y: 330, d: w, t: 0, s: 2.6 }); st.slashes.push({ X: c + w * 1500, z: 250, y: 420, d: w, t: 0, s: 2.7, flip: 1 }); st.shake = Math.max(st.shake, 15); st.leaf(c + w * 1100, 320, 60, 24, () => [w * rnd(16, 40), rnd(3, 20), rnd(-4, 4)]); } if (t === 74 && f.combo) { f.combo = false; play(f, 'hook'); } }
    if (m.n === 'hook') { if (t === 1) { m.x = reach(X, 1100, 2000); mark(st, f, m.x, z, 340, 50, { dmg: 0.9 }); } if (t === 50) { ring(st, m.x, 400, 1.8); st.shake = Math.max(st.shake, 18); crash(st, f, m.x, z, 1.3, 4); } }
    if (m.n === 'rage') {
      if (t === 28) { st.shake = Math.max(st.shake, 12); st.gusts.push({ X: c + w * 500, z: 500, y: 1500, d: w, t: 0, s: 3.4 }, { X: c + w * 500, z: 500, y: 1500, d: w, t: -7, s: 3.4 }); } if (t >= 28 && t < 52 && t % 4 === 0) st.shake = Math.max(st.shake, 7);
      if (t === 40 && f.sum === 1 && !f.called) { f.called = 1; for (const [k, x, y] of [['puff', -900, 250], ['puff', -1050, 620]]) st.spawn(k, st.lock + x, y); }
      if (t === 62) { st.shake = Math.max(st.shake, 14); crash(st, f, c + w * 760, 330, 1.2, 3); [0, 1, 2, 3, 4].slice(0, n + 2).forEach((i) => mark(st, f, X + [0, -430, 430, -230, 260][i], i < 3 ? z : z + (z > 430 ? -330 : 330), 220, 46 + i * 9, { dmg: 0.6, quiet: 1, big: 1 })); }
      if (t === 176) { const N = 4 + n; for (let i = 0; i < N; i++) mark(st, f, X + (i ? rnd(-760, 760) : 0), i ? rnd(st.zlim[0] + 20, st.zlim[1] - 20) : z, 200, 44 + i * 7, { dmg: 0.5, quiet: 1, cry: 1, s: rnd(0.85, 1.25), a: rnd(-0.2, 0.2) }); }
    }
    if (m.n === 'ult') { // loro jalur: jalur kapindho ngetutake panggonane jagone
      const lane = (at, T0) => { const a = c + w * 900, N = 6; f.lanes = [...(f.lanes || []).filter((l) => l.at > t - 90), { at: t + T0, z, a, b: a + w * 2100 }]; for (let i = 0; i < N; i++) mark(st, f, a + w * i * 400, z, 235, T0 + i * 6, { quiet: 1, dmg: 0.95 }); };
      if (t === 58) lane(0, 56); if (t === 122) lane(1, 50); if (t === 108) { st.shake = 22; st.jolt(80); ring(st, c, 600, 3.6); } if (t > 110 && t < 212) st.shake = Math.max(st.shake, 6); if (t === 246) f.lanes = null;
    }
    if (m.n === 'turn' && t === 26) { const k = c; f.way = -w; f.e.x = st.lx(k + f.way * f.d.off); f.face = -f.way * st.dir; }
  }
  const ring = (st, X, z, s, t = 0) => st.gusts.push({ X, z, y: 0, d: 0, t, s });

  /* ---------- saben frame ---------- */
  const JIG = { tw: [0.16, -1.1, 46], be: [-0.1, -1.3, 60] };
  function act(st, f) {
    const e = f.e, p = e.pose; f.way ||= -1; if (f.dead && f.mv?.n !== 'dead') { play(f, 'dead'); f.lanes = null; } if (!f.dead && !f.born) { f.born = 1; f.cd = 200; play(f, 'spawn'); }
    const P = step(f), t = st.idle, busy = f.mv ? 0.35 : 1, c = mid(st, f), mv = f.mv, T = mv?.t || 0; for (const k in P) p[k] = (p[k] || 0) * (mv && k !== 'al' ? 0.5 : 1) + P[k]; if (f.dead && T > 96) p.by += (T < 170 ? S(T * 0.05) * 4 : 0);
    const live = f.dead ? 0 : 1, b = S(t * 0.045), sl = (q) => S(t * 0.045 - q); p.by = (p.by || 0) + b * 9 * busy * live; p.ab = b * 2.4 * live; p.nod = (p.nod || 0) + sl(0.8) * 1.6 * live; p.ln = (p.ln || 0) + S(t * 0.021) * 1.1 * busy * live; p.yw = (p.yw || 0) + S(t * 0.017) * 0.1 * busy * live; p.lc = (p.lc || 0) + sl(1.4) * 7 * live; p.rc = (p.rc || 0) + sl(2) * 7 * live;
    p.lx += S(t * 0.031) * 16 * busy; p.ly += sl(0.6) * 12 * busy; p.rx += S(t * 0.029 + 1) * 16 * busy; p.ry += sl(1.1) * 12 * busy; p.lh += sl(1.3) * 5 * busy; p.rh -= sl(1.7) * 5 * busy;
    if (mv && (mv.n === 'ult' && T > 24 && T < 226 || mv.n === 'rage' && T > 28 && T < 190 || mv.n === 'shake' && T > 42 && T < 62)) { const q = mv.n === 'ult' ? 5 : 3.4; p.bx = (p.bx || 0) + S(T * 1.9) * q; p.lh += S(T * 1.7) * 1.4; p.rh += S(T * 2.1) * 1.4; }
    // mlaku: siji sikil saben jangkah, awak ngayun abot
    f.v = lerp(f.v || 0, f.go * (f.go > 0 ? 7.5 : 5.6), 0.08); if (Math.abs(f.v) < 0.05) f.v = 0; if (f.v && !f.dead) e.x = st.lx(st.fx2w(e.x) + f.way * f.v);
    const k = clamp(Math.abs(f.v) / 3, 0, 1), R = 118, turning = mv?.n === 'turn'; f.gp = (f.gp || 0) + f.v / (K * f.size) * 0.62 / (2 * R) + (turning ? 1 / 26 : 0);
    if (k > 0.01 || turning) {
      let i = 0; for (const [id, g] of [['FL', 0], ['BR', 0.25], ['FR', 0.5], ['BL', 0.75]]) { const u = (((f.gp + g) % 1) + 1) % 1, a = u < 0.62 ? lerp(-1, 1, u / 0.62) : lerp(1, -1, ease((u - 0.62) / 0.38)), up = u < 0.62 ? 0 : S((u - 0.62) / 0.38 * Math.PI), far = id[0] === 'B' ? 0.8 : 1, kk = turning ? S(clamp(T / 52, 0, 1) * Math.PI) : k; p[id + 'x'] = (p[id + 'x'] || 0) + (turning ? 0 : a * R * far * k); p[id + 'y'] = (p[id + 'y'] || 0) - up * 92 * far * kk; p[id + 'a'] = (p[id + 'a'] || 0) + S((u - 0.62) / 0.38 * Math.PI * 2) * (u < 0.62 ? 0 : 12) * kk; const on = u < 0.62; f.ft ||= []; if (on && f.ft[i] === false && kk > 0.3) { st.shake = Math.max(st.shake, 7); const X = c + (LEGS[id].a[0] - O[0]) * -f.way * K * f.size; st.dust(st.lx(X), 5, 0); st.leaf(X, f.z - 100, 12, 3, () => [rnd(-9, 9), rnd(6, 13), rnd(-3, 3)]); } f.ft[i++] = on; }
      const a = f.gp * 6.2832; if (!turning) { p.by += (S(a * 2 + 0.6) * 13 + 14) * k; p.bx = (p.bx || 0) + S(a + 0.5) * 16 * k; p.ln += S(a + 0.9) * 3 * k - 1.5 * k; p.yw += S(a) * 0.1 * k; p.nod += S(a * 2 + 1.6) * 2.4 * k; p.lx += S(a) * 92 * k; p.ly -= Math.abs(C(a)) * 26 * k; p.lh += S(a - 0.5) * 17 * k; p.rx += S(a + 0.35) * 86 * k; p.rh += S(a - 0.2) * 16 * k; }
    }
    if (f.dead) { if (T === 74) { st.shake = 28; crash(st, f, c - 500, 300, 1.4); crash(st, f, c + 500, 300, 1.4); ring(st, c, 460, 4); ring(st, c, 460, 5, -8); st.leaf(c, 420, 60, 34, () => [rnd(-34, 34), rnd(10, 40), rnd(-9, 9)]); for (const q of [-700, 0, 700]) st.dust(st.lx(c + q), 9, 0); } if (T > 150 && T % 2 === 0) st.leaf(c + rnd(-1100, 1100), 500, rnd(200, 1500), 1, () => [rnd(-5, 5), rnd(4, 12), rnd(-3, 3)]); }
    if (mv?.n === 'spawn' && T > 24 && T < 60 && T % 3 === 0) { st.shake = Math.max(st.shake, 8); st.leaf(c + rnd(-900, 900), 500, rnd(100, 900), 2, () => [rnd(-12, 12), rnd(4, 16), rnd(-4, 4)]); } if (mv?.n === 'spawn' && T === 72) { st.jolt(90); st.shake = 18; st.gusts.push({ X: c + f.way * 500, z: 500, y: 1500, d: f.way, t: 0, s: 3.4 }); }
    // cahya inti: kuwat pas ngetokne sihir, padham pas lemes / mati
    const want = f.dead ? clamp(1.4 - T / 60, 0, 1.4) : mv?.n === 'ult' ? (T < 100 ? 0.6 + T / 60 : T < 226 ? 2.6 : 0.15) : mv?.n === 'rage' ? 1.8 : f.hp / f.max < 0.35 ? 1.15 : 0.6; f.gl = lerp(f.gl ?? 0.4, want, 0.1);
    const vx = f.x0 == null ? 0 : clamp((p.bx || 0) - f.x0, -40, 40), vy = f.y0 == null ? 0 : clamp((p.by || 0) - f.y0, -40, 40); f.x0 = p.bx || 0; f.y0 = p.by || 0; f.jig ||= {}; for (const n in JIG) { const [gy, gx, lim] = JIG[n], s = f.jig[n] ||= [0, 0]; s[1] = (s[1] + (clamp((vy * gy + vx * gx) * 3, -lim, lim) - s[0]) * 0.13) * 0.82; s[0] += s[1]; p[n] = (p[n] || 0) + s[0]; }
    for (const m of st.marks) if (m.f === f && m.t === m.T - 1) { if (m.big) (f.sp ||= []).push({ X: m.x, z: m.z, t: 0, s: rnd(0.85, 1.15), d: Math.random() < 0.5 ? 1 : -1 }); if (m.cry) { ring(st, m.x, m.z, 0.9); st.leaf(m.x, m.z, 20, 4, () => [rnd(-14, 14), rnd(10, 20), rnd(-4, 4)]); } }
    burn(st, f, T);
    if (f.sp) { for (let i = 0; i < f.sp.length; i++) f.sp[i].t++; compact(f.sp, (q) => q.t < 70); }
  }

  /** Sinar ngenani lemah: retak mlaku ngetutake sinar, bongkahan & percikan mencelat, bledug ngebul. */
  function burn(st, f, T) {
    f.cr ||= []; f.db ||= []; f.pf ||= [];
    for (const l of f.lanes || []) { const k = (T - l.at) / 40; if (k < 0 || k > 1.04) continue; const w = f.way, X = lerp(l.a, l.b, Math.min(1, k)), n = l.n = (l.n || 0) + 1;
      if (n % 2 === 1) { // siji ruas retakan + cabang-cabange
        const P = [X, l.z + rnd(-55, 55)], L = [[l.p || [X - w * 60, l.z], P]]; l.p = P;
        for (const i of [1, -1]) { let a = i * rnd(0.7, 2.4), q = P; const N = 2 + (Math.random() * 3 | 0), Z = []; for (let j = 0; j < N; j++) { a += rnd(-0.75, 0.75); const d = rnd(60, 125) * (1 - j * 0.16), v = [q[0] + C(a) * d * 0.9, Math.max(st.zlim[0] - 180, q[1] + S(a) * d * 1.5)]; Z.push([q, v]); q = v; } L.push(...Z.map((v, j) => [...v, 0.75 * (1 - (j + 1) / N), 0.75 * (1 - j / N)])); }
        f.cr.push({ L, t: 0 });
      }
      for (let i = 0; i < 2; i++) { const h = new Array(6); for (let j = 0; j < 6; j++) h[j] = rnd(0.65, 1.1); f.db.push({ X: X + rnd(-60, 60), z: l.z + rnd(-50, 50), y: 10, vx: rnd(-13, 13) + w * 5, vy: rnd(15, 38), vz: rnd(-6, 6), r: rnd(0, 6.28), w: rnd(-0.35, 0.35), s: Math.random() < 0.2 ? rnd(44, 70) : rnd(14, 34), h, t: 0, T: rnd(55, 95) }); }
      for (let i = 0; i < 4; i++) f.db.push({ hot: 1, X, z: l.z, y: 14, vx: rnd(-30, 30) + w * 8, vy: rnd(10, 46), vz: rnd(-8, 8), s: rnd(5, 10), t: 0, T: rnd(14, 30) });
      if (n % 3 === 0) f.pf.push({ X: X + rnd(-50, 50), z: l.z + rnd(-30, 30), y: 40, vx: rnd(-3, 3), vy: rnd(3, 8), s: rnd(170, 300), t: 0, T: rnd(38, 60) }); }
    for (let i = 0; i < f.db.length; i++) { const q = f.db[i]; q.t++; q.X += q.vx; q.y += q.vy; q.z += q.vz; q.vy -= q.hot ? 1.9 : 1.75; if (!q.hot) q.r += q.w; if (q.y < 8) { q.y = 8; q.vy = Math.abs(q.vy) > 6 ? Math.abs(q.vy) * 0.32 : 0; q.vx *= 0.55; q.vz *= 0.5; q.w *= 0.4; } }
    for (let i = 0; i < f.cr.length; i++) f.cr[i].t++;
    for (let i = 0; i < f.pf.length; i++) { const q = f.pf[i]; q.t++; q.X += q.vx; q.vx *= 0.95; q.y += q.vy; q.vy *= 0.95; }
    compact(f.db, (q) => q.t < q.T); if (f.db.length > 240) f.db.splice(0, f.db.length - 240);
    compact(f.cr, (q) => q.t < 170);
    compact(f.pf, (q) => q.t < q.T);
  }
  /** Hantaman abot: layar njondhil, lemah amblong & pecah mubeng, bongkahan mumbul, bledug nyebar. */
  function crash(st, f, X, z, s, stop = 0) {
    f.cr ||= []; f.db ||= []; f.pf ||= []; st.jolt(120 * s); if (stop) st.stop = Math.max(st.stop, stop); const N = Math.round(9 * s) + 3;
    for (let i = 0; i < N; i++) { let a = i / N * 6.28 + rnd(-0.2, 0.2), q = [X + C(a) * 50 * s, Math.max(st.zlim[0] - 180, z + S(a) * 50 * s)]; const M = 4, L = []; for (let j = 0; j < M; j++) { a += rnd(-0.45, 0.45); const d = rnd(80, 150) * s * (1 - j * 0.12), v = [q[0] + C(a) * d, clamp(q[1] + S(a) * d, st.zlim[0] - 180, st.zlim[1] + 140)]; L.push([q, v, 1.5 * (1 - (j + 1) / M), 1.5 * (1 - j / M)]); q = v; } f.cr.push({ L, t: 0, cold: 1 }); }
    for (let i = 0; i < 34 * s; i++) { const a = rnd(0, 6.28), v = rnd(8, 30); f.db.push({ X: X + C(a) * rnd(40, 200) * s, z: clamp(z + S(a) * 110 * s, st.zlim[0] - 120, st.zlim[1] + 40), y: 10, vx: C(a) * v, vy: rnd(24, 72) * Math.sqrt(s), vz: S(a) * v * 0.35, r: rnd(0, 6.28), w: rnd(-0.35, 0.35), s: Math.random() < 0.14 ? rnd(70, 115) * s : rnd(14, 48), h: Array.from({ length: 6 }, () => rnd(0.65, 1.1)), t: 0, T: rnd(60, 105) }); }
    for (let i = 0; i < 16 * s; i++) { const a = i / (16 * s) * 6.28; f.pf.push({ X: X + C(a) * 160 * s, z: clamp(z + S(a) * 120 * s, st.zlim[0] - 120, st.zlim[1] + 40), y: 50, vx: C(a) * rnd(12, 24), vy: rnd(6, 24), s: rnd(300, 560) * s, big: 1, t: 0, T: rnd(42, 72) }); }
  }
  const COS18 = new Float64Array(19), SIN18 = new Float64Array(19);
  for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832; COS18[i] = C(a); SIN18[i] = S(a); }
  const _v = [], _u = [], _g = [], _b = [];
  /** Bunderan alus: tengah kandel, pinggir ilang. */
  function soft(v, x, y, rx, ry, cr, cg, cb, a) {
    for (let i = 0; i < 18; i++) {
      v.push(x, y, 0, 0, cr, cg, cb, a, x + COS18[i] * rx, y + SIN18[i] * ry, 0, 0, cr, cg, cb, 0, x + COS18[i + 1] * rx, y + SIN18[i + 1] * ry, 0, 0, cr, cg, cb, 0);
    }
  }
  function pushStrip(o, x0, y0, x1, y1, nx, ny, k, r, w0, w1, cr, cg, cb, b, my) {
    const A = 16 / 9, a0x = x0 - nx * r * w0 * k, a0y = y0 + (-ny * r * w0 * 0.6 + my) * k * A;
    const a1x = x0 + nx * r * w0 * k, a1y = y0 + (ny * r * w0 * 0.6 + my) * k * A;
    const b0x = x1 - nx * r * w1 * k, b0y = y1 + (-ny * r * w1 * 0.6 + my) * k * A;
    const b1x = x1 + nx * r * w1 * k, b1y = y1 + (ny * r * w1 * 0.6 + my) * k * A;
    o.push(
      a0x, a0y, 0, 0, cr, cg, cb, b, a1x, a1y, 0, 0, cr, cg, cb, b, b0x, b0y, 0, 0, cr, cg, cb, b,
      a1x, a1y, 0, 0, cr, cg, cb, b, b1x, b1y, 0, 0, cr, cg, cb, b, b0x, b0y, 0, 0, cr, cg, cb, b
    );
  }
  function scar(st, f) { // retakan: juglangan peteng, jerone mawa ijo sing alon-alon adhem
    if (!f.cr?.length) return; _v.length = _u.length = _g.length = _b.length = 0; const A = 16 / 9;
    for (let ci = 0; ci < f.cr.length; ci++) {
      const q = f.cr[ci], a = clamp((170 - q.t) / 60, 0, 1), hot = q.cold ? 0 : Math.max(0, 1 - q.t / 75), on = Math.min(1, q.t / 4);
      const [bx, by] = st.ground(q.L[0][1][0], q.L[0][1][1]), bk = st.K * st.proj(q.L[0][1][1]);
      soft(_b, bx, by, 210 * bk, 62 * bk * A, 0.05, 0.035, 0.02, 0.34 * a * on);
      for (let li = 0; li < q.L.length; li++) {
        const seg = q.L[li], p0 = seg[0], p1 = seg[1], w1 = seg[2] ?? 0.8, w0 = seg[3] ?? 1;
        const ex = lerp(p0[0], p1[0], on), ey = lerp(p0[1], p1[1], on);
        const [x0, y0] = st.ground(p0[0], p0[1]), [x1, y1] = st.ground(ex, ey);
        const k = st.K * st.proj(p0[1]), dx = x1 - x0, dy = (y1 - y0) / A, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        pushStrip(_v, x0, y0, x1, y1, nx, ny, k, 21, w0, w1, 0.3, 0.2, 0.12, 0.6 * a, 5);
        pushStrip(_u, x0, y0, x1, y1, nx, ny, k, 13, w0, w1, 0.025, 0.02, 0.015, 0.95 * a, 0);
        if (hot) {
          pushStrip(_g, x0, y0, x1, y1, nx, ny, k, 8, w0, w1, 0.3, 1, 0.5, hot, 0);
          pushStrip(_g, x0, y0, x1, y1, nx, ny, k, 3.5, w0, w1, 0.92, 1, 0.88, hot * hot, 0);
        }
      }
    }
    st.bb(4);
    if (_b.length) st.tris(_b);
    if (_v.length) st.tris(_v);
    if (_u.length) st.tris(_u);
    if (_g.length) st.tris(_g);
  }
  function debris(st, f) {
    const A = 16 / 9; st.bb(4);
    if (f.pf?.length) {
      _v.length = 0;
      for (let i = 0; i < f.pf.length; i++) {
        const q = f.pf[i], [x, y] = st.ground(q.X, q.z), k = st.K * st.proj(q.z), m = q.t / q.T, R = q.s * (0.5 + m) * k;
        soft(_v, x, y + q.y * k * A, R, R * 0.8 * A, q.big ? 0.55 : 0.46, q.big ? 0.47 : 0.37, q.big ? 0.36 : 0.26, (q.big ? 0.27 : 0.62) * (1 - m) * Math.min(1, q.t / 5));
      }
      st.tris(_v);
    }
    if (!f.db?.length) return;
    _v.length = 0;
    for (let i = 0; i < f.db.length; i++) {
      const q = f.db[i], [x, y] = st.ground(q.X, q.z), k = st.K * st.proj(q.z), cy = y + q.y * k * A, a = Math.min(1, (q.T - q.t) / 12);
      if (q.hot) {
        const L = Math.hypot(q.vx, q.vy) || 1, tx = q.vx / L, ty = q.vy / L, l = Math.min(110, L * 3) * k, w = q.s * k;
        _v.push(x + tx * w, cy + ty * w * A, 0, 0, 0.95, 1, 0.9, a, x - ty * w, cy + tx * w * A, 0, 0, 0.5, 1, 0.6, a, x + ty * w, cy - tx * w * A, 0, 0, 0.5, 1, 0.6, a, x - ty * w, cy + tx * w * A, 0, 0, 0.5, 1, 0.6, a, x + ty * w, cy - tx * w * A, 0, 0, 0.5, 1, 0.6, a, x - tx * l, cy - ty * l * A, 0, 0, 0.2, 0.9, 0.4, 0);
        continue;
      }
      const N = q.h.length, step = 6.2832 / N;
      for (let j = 0; j < N; j++) {
        const p0 = j * step + q.r, d0 = q.h[j] * q.s * k, p1 = (j + 1) * step + q.r, d1 = q.h[(j + 1) % N] * q.s * k;
        const l = 0.36 + 0.95 * Math.max(0, S((j + 0.5) * step + q.r));
        _v.push(x, cy, 0, 0, 0.35, 0.27, 0.19, a, x + C(p0) * d0, cy + S(p0) * d0 * 0.85 * A, 0, 0, 0.4 * l, 0.29 * l, 0.19 * l, a, x + C(p1) * d1, cy + S(p1) * d1 * 0.85 * A, 0, 0, 0.4 * l, 0.29 * l, 0.19 * l, a);
      }
    }
    st.tris(_v);
  }

  const _GR = [0.25, 1, 0.55], _WH = [0.85, 1, 0.9], _GLOW_COL = [0, 0, 0, 0], _UV_QUAD = [-1, -1, 1, 1];
  const _SHARD_C = [[0.62, 0.95, 0.8], [0.16, 0.5, 0.36], [0.35, 0.78, 0.58], [0.09, 0.33, 0.24]];
  const _BEAM_P = [[95, 250, 0.25, 1, 0.55, 0.34], [62, 130, 0.45, 1, 0.65, 0.75], [26, 60, 0.97, 1, 0.95, 1]];
  /* ---------- sihir: digambar sawise awake ---------- */
  function fx(st, f, J, m, alpha) {
    const G = f.size, u = st.K * st.proj(f.z), A = 16 / 9, X = st.fx2w(f.e.x) - f.way * f.d.off, [nx, ny] = st.ground(X, f.z), sgn = m ? -1 : 1;
    const atX = (j) => nx + sgn * (j[0] - f.e.x) * G * u, atY = (j) => ny - j[1] * G * u * A;
    const glow = (qx, qy, r, cr, cg, cb, a) => { _GLOW_COL[0] = cr; _GLOW_COL[1] = cg; _GLOW_COL[2] = cb; _GLOW_COL[3] = a; st.quad(qx - r * u, qy - r * u * A, qx + r * u, qy + r * u * A, _UV_QUAD, _GLOW_COL); };
    const cx = atX(J.core), cy = atY(J.core), g = f.gl * alpha, w = 0.85 + 0.15 * S(st.idle * 0.13), mv = f.mv, T = mv?.t || 0;
    st.bb(1); glow(cx, cy, 420 + 330 * g, 0.25, 1, 0.55, 0.34 * g * w); glow(cx, cy, 170 + 90 * g, 0.85, 1, 0.9, 0.3 * g * w); glow(atX(J.eye), atY(J.eye), 100, 0.25, 1, 0.55, 0.55 * Math.min(1.3, g) * w); if (g > 1) glow(atX(J.top), atY(J.top), 480, 0.25, 1, 0.55, 0.16 * g);
    if (mv?.n === 'rage' && T > 56 && T < 132) { glow(atX(J.tipL), atY(J.tipL), 430, 0.25, 1, 0.55, 0.45 * w); glow(atX(J.tipR), atY(J.tipR), 430, 0.25, 1, 0.55, 0.45 * w); }
    if (mv?.n === 'rage' && T > 150 && T < 192) {
      const qx = (atX(J.tipL) + atX(J.tipR)) / 2, qy = Math.min(0.86, (atY(J.tipL) + atY(J.tipR)) / 2), k = ease((T - 150) / 24);
      glow(qx, qy, 700 * k, 0.25, 1, 0.55, 0.6 * w);
      for (let i = 0; i < 7; i++) { const v = i * 0.9 + T * 0.09, r = lerp(620, 260, k) * u; shard(st, qx + C(v) * r, qy + S(v) * r * 0.4 * A, 95 * u * k, S(v) * 0.5, 1); }
    }
    if (mv?.n === 'ult' && T > 18 && T < 108) for (let i = 0; i < 26; i++) { const q = ((T * 0.024 + i * 0.137) % 1), v = i * 2.4 + q * 1.3, d = 1500 * (1 - q) ** 1.5 * u, cc = i % 3 ? _GR : _WH; glow(cx + C(v) * d, cy + S(v) * d * 0.75 * A, 46 + 60 * q, cc[0], cc[1], cc[2], 0.9 * S(q * Math.PI) * Math.min(1, (T - 18) / 20)); }
    scar(st, f);
    // sinar: saka inti nyrempet lemah, mlaku saka cedhak menyang adoh
    if (f.lanes) for (let li = 0; li < f.lanes.length; li++) {
      const l = f.lanes[li], k = (T - l.at) / 40; if (k < -0.05 || k > 1.25) continue;
      const [gx, gy] = st.ground(lerp(l.a, l.b, clamp(k, 0, 1)), l.z), a = Math.min(1, (k + 0.05) * 9) * clamp((1.25 - k) * 5, 0, 1), k2 = st.K * st.proj(l.z), dx = gx - cx, dy = (gy - cy) / A, L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L * A, V = 1 + 0.12 * S(st.idle * 1.7);
      st.bb(4);
      for (let bi = 0; bi < 3; bi++) {
        const bp = _BEAM_P[bi], R0 = bp[0] * V * u, R1 = bp[1] * 0.62 * V * k2, cr = bp[2], cg = bp[3], cb = bp[4], oa = bp[5] * a;
        _v.length = 0;
        soft(_v, gx, gy, bp[1] * 1.25 * V * k2, bp[1] * 0.46 * V * k2 * A, cr, cg, cb, oa);
        for (let s = -1; s <= 1; s += 2) {
          const e0x = cx + px * R0 * s, e0y = cy + py * R0 * s, e1x = gx + px * R1 * s, e1y = gy + py * R1 * s;
          _v.push(
            cx, cy, 0, 0, cr, cg, cb, oa, e0x, e0y, 0, 0, cr, cg, cb, 0, gx, gy, 0, 0, cr, cg, cb, oa,
            e0x, e0y, 0, 0, cr, cg, cb, 0, e1x, e1y, 0, 0, cr, cg, cb, 0, gx, gy, 0, 0, cr, cg, cb, oa
          );
        }
        st.tris(_v);
      }
      st.bb(1); _GLOW_COL[0] = 0.5; _GLOW_COL[1] = 1; _GLOW_COL[2] = 0.6; _GLOW_COL[3] = 0.85 * a; st.quad(gx - 560 * k2, gy - 200 * k2 * A, gx + 560 * k2, gy + 260 * k2 * A, _UV_QUAD, _GLOW_COL); glow(cx, cy, 760, 0.85, 1, 0.9, 0.5 * a);
      _v.length = 0;
      for (let i = 0; i < 9; i++) { const p = i / 9 * Math.PI + 0.17 + S(st.idle * 0.9 + i * 2.1) * 0.13, h = (190 + 170 * Math.abs(S(st.idle * 0.73 + i * 1.7))) * k2 * a, w0 = 30 * k2, tx = gx + C(p) * h * 1.15, ty = gy + S(p) * h * A; _v.push(gx - w0 * S(p), gy + w0 * C(p) * 0.4 * A, 0, 0, 0.75, 1, 0.8, 0.8 * a, gx + w0 * S(p), gy - w0 * C(p) * 0.4 * A, 0, 0, 0.75, 1, 0.8, 0.8 * a, tx, ty, 0, 0, 0.25, 1, 0.5, 0); }
      st.bb(4); st.tris(_v);
    }
    debris(st, f);
    // oyot raksasa: kulit kayu lengene dhewe, nyuwun metu saka lemah
    const R = f.en.def.root;
    if (f.sp) for (let si = 0; si < f.sp.length; si++) {
      const q = f.sp[si], [gx, gy] = st.ground(q.X, q.z), k = st.K * st.proj(q.z) * q.s, up = Math.min(1, q.t / 7) * clamp((70 - q.t) / 22, 0, 1), Hh = 1050 * (1 - (1 - up) ** 2), N = 12;
      _v.length = 0; st.bb(1); _GLOW_COL[0] = 0.25; _GLOW_COL[1] = 1; _GLOW_COL[2] = 0.5; _GLOW_COL[3] = 0.7 * up; st.quad(gx - 300 * k, gy - 90 * k * A, gx + 300 * k, gy + 170 * k * A, _UV_QUAD, _GLOW_COL); st.bb(0, R.canvas);
      for (let oi = 0; oi < 3; oi++) {
        const o = oi === 0 ? 2 : oi === 1 ? 1 : 0, h = Hh * [1, 0.62, 0.46][o], d = q.d * [1, -1, 1][o], b = [0, -90, 120][o], ph = q.X * 0.01 + o * 2;
        const P = (i, s) => { const a = i / N, r = [128, 92, 78][o] * (1 - a) ** 0.7 * (1 + 0.16 * S(a * 17 + ph)) + 3, x = b + d * (S(a * 3.4 + ph + q.t * 0.035) * 130 * a + a * a * 300), y = h * a * (1 - a * 0.12), l = (s < 0 ? 0.42 : s ? 0.62 : 1.5) * (0.62 + 0.5 * a) * (o ? 0.8 : 1); _v.push(gx + (x + s * r) * k, gy + (y - 24) * k * A, lerp(0.34, 0.84, a), 0.53 + s * 0.15, 1.28 * l, 1.2 * l, 1.02 * l, i ? 1 : 0); };
        for (let i = 0; i < N; i++) for (let s = -1; s <= 0; s++) { P(i, s); P(i, s + 1); P(i + 1, s); P(i, s + 1); P(i + 1, s + 1); P(i + 1, s); }
      }
      st.tris(_v);
    }
    const mks = st.marks;
    for (let mi = 0; mi < mks.length; mi++) {
      const c = mks[mi]; if (c.f === f && c.cry && c.T - c.t < 24) {
        const n = c.T - c.t, [gx, gy] = st.ground(c.x, c.z), k = st.K * st.proj(c.z), y = n * 105;
        st.bb(1); _GLOW_COL[0] = 0.3; _GLOW_COL[1] = 1; _GLOW_COL[2] = 0.6; _GLOW_COL[3] = 0.55; st.quad(gx - 210 * k, gy + (y - 60) * k * A, gx + 210 * k, gy + (y + 700) * k * A, _UV_QUAD, _GLOW_COL);
        shard(st, gx, gy + (y + 210) * k * A, 210 * c.s * k, c.a, 1);
      }
    }
  }
  function shard(st, qx, qy, h, a, o) { // kristal dawa, patang sisih
    const A = 16 / 9, ca = C(a), sa = S(a); _v.length = 0;
    const pushP = (x, y, c) => { _v.push(qx + (x * ca - y * sa) * h, qy + (x * sa + y * ca) * h * A, 0, 0, c[0], c[1], c[2], o); };
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, c0 = _SHARD_C[i], c2 = _SHARD_C[i + 2];
      pushP(0, 1, c0); pushP(0.3 * s, 0.35, c0); pushP(0.05, -1, c2);
      pushP(0, 1, c0); pushP(0.05, 0.25, c0); pushP(0.05, -1, c2);
    }
    st.bb(4); st.tris(_v);
  }
  window.ArcadeBehemoth = { build, play, MOVES, REST };
})();
