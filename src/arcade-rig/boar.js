/* ARCADE RIG — Leaf Boar. Dikethok saka lembar monster: awak, endhas (cula + siyung), rahang, sikil ngarep & mburi (IK, dengkul mlengkung alus).
 * Abot: mlaku nyilang, nyruduk congklang, nyundhang munggah, ngadeg terus nggebrug. Koordinat = piksel panel asli (364 x 355). */
(function () {
  const EN = window.ArcadeEnemies, D = Math.PI / 180, S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const spin = (p, o, a) => { const x = p[0] - o[0], y = p[1] - o[1], c = C(a), s = S(a); return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }, side = (x, y, at, d, r) => ease((((x - at[0]) * d[0] + (y - at[1]) * d[1]) / Math.hypot(...d) + r) / (2 * r));
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const K = 1.62, O = [200, 337], MID = 262, HP = [312, 205], NK = [168, 172], JH = [142, 252], CH = [236, 190], TL = [336, 212], HIT = EN.HIT, BASE = `${window.ARCADE_BASE || ''}/assets/stage1/boar`;

  /* sikil adoh nyilih seni sing cedhak, luwih peteng */
  const ART = { f: { h: [232, 206], k: [240, 262], a: [205, 314] }, h: { h: [313, 186], k: [323, 252], a: [320, 303] } };
  const LEGS = { fh: { n: 'h', h: [268, 186], a: [262, 290], shade: 0.5 }, ff: { n: 'f', h: [122, 202], a: [84, 304], shade: 0.56 }, nh: { n: 'h' }, nf: { n: 'f' } };
  for (const l of Object.values(LEGS)) { const r = l.art = ART[l.n]; l.h ||= r.h; l.a ||= r.a; l.l1 = Math.hypot(r.k[0] - r.h[0], r.k[1] - r.h[1]); l.l2 = Math.hypot(r.a[0] - r.k[0], r.a[1] - r.k[1]); l.sg = Math.sign((r.a[0] - r.h[0]) * (r.k[1] - r.h[1]) - (r.a[1] - r.h[1]) * (r.k[0] - r.h[0])); }

  function solve(en, pose, X, Y) {
    const p = (k) => pose[k] || 0, FL = 26, fl = p('fl'), sit = (y) => { const o = y - FL; return fl && o > -24 ? y - fl * (o > 24 ? o * 0.88 : (o + 24) ** 2 / 96 * 0.88) : y; };
    const out = (q) => { const a = spin([(q[0] - O[0]) * K * (pose.sx || 1) + p('px'), (q[1] - O[1]) * K * (pose.sq || 1) + p('py')], [0, 0], p('rot') * D), t = pose.tum ? spin(a, [0, -MID], pose.tum * D) : a; return [X + t[0], sit(Y + t[1] + p('drop'))]; };
    const T = (q) => { const r = spin(q, HP, p('rear') * D); return [r[0] + p('bx'), r[1] + p('by')]; }; // awak ngadeg saka bokong
    const bend = (q) => { const w = side(q[0], q[1], CH, [-1, 0.1], 70), u = side(q[0], q[1], CH, [1, 0], 70); if (w) q = spin(q, CH, p('ch') * D * w); if (u) q = spin(q, CH, -p('ru') * D * u); return q; }; // geger mlengkung
    const head0 = (q) => T(bend(spin([q[0] + p('hx'), q[1]], NK, p('head') * D))), hy = pose.tum || p('loose') > 0.5 ? 0 : -Math.max(0, Math.max(head0([98, 290])[1], head0([48, 282])[1]) - 334 - p('jw') * 4), headAt = (q) => { const r = head0(q); return [r[0], r[1] + hy]; }; // congor ora oleh kleleb lemah
    const maps = {}, J = {};
    maps.body = (x, y) => {
      let q = [x, y]; const top = clamp((118 - y) / 90, 0, 1) ** 1.4, low = clamp((y - 236) / 60, 0, 1), belly = Math.exp(-(((x - 215) / 90) ** 2 + ((y - 225) / 50) ** 2)); q = [q[0] + top * p('mn') + low * p('be') * (x < 210 ? 1 : 0.3), q[1] + belly * p('ab') - top * p('up') * 0.4];
      const t = side(x, y, TL, [1, 0.35], 9); if (t && x > 326 && y > 196) q = spin(q, TL, p('tl') * D * t);
      const w = side(x, y, [128, 178], [-1, -0.12], 46); if (w) q = spin([q[0] + p('hx') * w, q[1]], NK, p('head') * D * w * 0.82); q = T(bend(q)); return out([q[0], q[1] + hy * w]); };
    maps.head = (x, y) => out(headAt([x, y]));
    const jaw = (q) => spin(q, JH, -p('jw') * 30 * D);
    maps.jaw = (x, y) => out(headAt(jaw([x, y - 4 * (1 - p('jw'))])));
    maps.maw = (x, y) => { const u = [50 + x, 272 - ((x / 92) ** 2) * 16], v = y / 30, a = u, b = jaw([u[0] + 2, u[1] + 8]); return out(headAt([lerp(a[0], b[0], v), lerp(a[1] - 4, b[1], v)])); };
    for (const id in LEGS) {
      const l = LEGS[id], r = l.art, b = clamp(p(id + 'b') + p('loose'), 0, 1), cu = p('cu'), H = T(bend(l.h)), rest = [lerp(l.a[0], l.h[0] - 22, cu), lerp(l.a[1], l.h[1] + 62, cu)], off = [p(id + 'x'), p(id + 'y')];
      const g = [rest[0] + off[0] - p('px') / K, rest[1] + off[1]], f = T(bend([rest[0] + off[0], rest[1] + off[1]])), A = [lerp(g[0], f[0], b), lerp(g[1], f[1], b)];
      const dx = A[0] - H[0], dy = A[1] - H[1], d0 = Math.hypot(dx, dy), st = clamp(d0 / ((l.l1 + l.l2) * 0.985), 1, 1.12), L1 = l.l1 * st, L2 = l.l2 * st, d = clamp(d0, Math.abs(L1 - L2) + 26, (L1 + L2) * 0.995), base = Math.atan2(dy, dx), ka = base + l.sg * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const N = [H[0] + C(ka) * L1, H[1] + S(ka) * L1], F = [H[0] + C(base) * d, H[1] + S(base) * d], wr = (a) => Math.atan2(S(a), C(a)), a1 = wr(ka - Math.atan2(r.k[1] - r.h[1], r.k[0] - r.h[0])), a2 = a1 + wr(Math.atan2(F[1] - N[1], F[0] - N[0]) - Math.atan2(r.a[1] - r.k[1], r.a[0] - r.k[0]) - a1), fa = a2 * b * 0.7 + (b > 0.5 ? 0 : p('rear') * D * 0) + p(id + 'a') * D;
      const put = (x, y, o, to, a) => { const q = spin([x, y], o, a); return [q[0] - o[0] + to[0], q[1] - o[1] + to[1]]; }, kd = [(r.a[0] - r.h[0]), (r.a[1] - r.h[1])];
      maps[id] = (x, y) => { const w1 = side(x, y, r.k, kd, 20), w2 = side(x, y, r.a, [0, 1], 11), P = put(x, y, r.h, H, a1); let q = P; if (w1) { const s = put(x, y, r.k, N, a2); q = [lerp(P[0], s[0], w1), lerp(P[1], s[1], w1)]; } if (w2) { const s = put(x, y, r.a, F, fa); q = [lerp(q[0], s[0], w2), lerp(q[1], s[1], w2)]; } return out(q); }; J[id] = [H, N, F].map(out);
    }
    return { maps, J };
  }

  /* ---------- lukisan tambahan ---------- */
  function mouth() { // cangkem njero + untu, 92 x 30 satuan
    const q = 4, c = mk(92 * q, 30 * q), x = c.getContext('2d'); x.scale(q, q); const g = x.createLinearGradient(0, 0, 92, 0); g.addColorStop(0, '#34090a'); g.addColorStop(0.5, '#1c0506'); g.addColorStop(1, '#0a0203'); x.fillStyle = g; x.fillRect(0, 0, 92, 30);
    const t = x.createLinearGradient(0, 17, 0, 30); t.addColorStop(0, '#8a3f3a'); t.addColorStop(1, '#3c1012'); x.fillStyle = t; x.beginPath(); x.moveTo(8, 30); x.quadraticCurveTo(14, 17, 40, 18); x.quadraticCurveTo(70, 20, 84, 30); x.fill();
    const tooth = (a, y, w, h) => { const u = x.createLinearGradient(a - w, 0, a + w, 0); u.addColorStop(0, '#f3e8c4'); u.addColorStop(0.5, '#cdbb88'); u.addColorStop(1, '#6d5a36'); x.fillStyle = u; x.strokeStyle = 'rgba(20,8,4,.9)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(a - w, y); x.quadraticCurveTo(a - w * 0.5, y + h * 0.7, a + w * 0.2, y + h); x.quadraticCurveTo(a + w * 0.9, y + h * 0.5, a + w, y); x.closePath(); x.fill(); x.stroke(); };
    for (const [a, w, h] of [[6, 2.6, 9], [13, 2.4, 7], [20, 2.8, 10], [28, 2.6, 8], [37, 3, 9], [47, 3, 8], [57, 3, 7], [67, 3, 6]]) tooth(a, 0, w, h); for (const [a, w, h] of [[9, 2.6, -8], [17, 2.4, -9], [25, 2.6, -7], [34, 2.8, -8], [44, 2.8, -7], [54, 2.8, -6]]) tooth(a, 30, w, h); return c;
  }
  let busy = null;
  const build = (id) => busy ||= (async () => {
    const im = new Image(); im.src = BASE + '.webp'; const [at] = await Promise.all([fetch(BASE + '.json').then((r) => r.json()), im.decode()]), cut = {};
    for (const k in at) { const a = at[k], c = mk(a.w, a.h); c.getContext('2d').drawImage(im, a.u, a.v, a.w, a.h, 0, 0, a.w, a.h); cut[k] = { canvas: c, x: a.x, y: a.y, w: a.w / 2, h: a.h / 2 }; }
    const h = cut.head, skin = (mode) => { // mripat & cula: mrem, utawa ngamuk (abang murub)
      const c = mk(h.canvas.width, h.canvas.height), x = c.getContext('2d'); x.drawImage(h.canvas, 0, 0); x.scale(2, 2); x.translate(-h.x, -h.y); const eye = (s) => { x.beginPath(); x.ellipse(105, 199, 8.5 * s, 6.5 * s, -0.35, 0, 6.2832); };
      if (mode === 'shut') { x.save(); eye(1.15); x.clip(); x.drawImage(h.canvas, (88 - h.x) * 2, (168 - h.y) * 2, 40, 32, 94, 191, 20, 16); x.restore(); x.strokeStyle = '#120c08'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(97, 203); x.quadraticCurveTo(106, 205, 113, 195); x.stroke(); return { ...h, canvas: c }; }
      const horn = () => { x.beginPath(); for (const [a, b] of [[15, 95], [23, 102], [34, 128], [42, 155], [52, 178], [65, 192], [55, 212], [42, 220], [32, 205], [19, 176], [12, 145], [11, 118]]) x.lineTo(a, b); x.closePath(); };
      for (const f of [() => eye(1), horn]) { x.save(); f(); x.clip(); x.globalCompositeOperation = 'hue'; x.fillStyle = '#ff2a10'; x.fillRect(0, 90, 130, 140); x.globalCompositeOperation = 'color-dodge'; x.fillStyle = 'rgba(190,40,10,.5)'; x.fillRect(0, 90, 130, 140); x.restore(); }
      x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(105, 199, 1, 105, 199, 22); g.addColorStop(0, 'rgba(255,190,120,.9)'); g.addColorStop(0.3, 'rgba(255,60,20,.45)'); g.addColorStop(1, 'rgba(255,30,0,0)'); x.fillStyle = g; x.fillRect(80, 175, 50, 50); return { ...h, canvas: c }; };
    const L = [], leg = (i) => { const l = LEGS[i], sh = l.shade || 1; L.push({ id: i, tex: cut[l.n === 'f' ? 'ff' : 'hh'], shade: sh, grid: [8, 14] }); };
    leg('fh'); leg('ff'); L.push({ id: 'body', tex: cut.body, grid: [24, 20] }); leg('nh'); leg('nf'); L.push({ id: 'maw', tex: { canvas: mouth(), x: 0, y: 0, w: 92, h: 30 }, grid: [8, 3], show: (p) => (p.jw || 0) > 0.05, lit: 0 }, { id: 'jaw', tex: cut.jaw, shade: 0.9, grid: [8, 4] }, { id: 'head', tex: h, grid: [10, 10], skins: { shut: skin('shut'), rage: skin('rage') } });
    return { id: id.src, def: { name: 'Leaf Boar', k: K, origin: O, mid: MID, rim: [0.3, 0.4, 0.3], reach: 380, gap: 330, clips: 'boar', high: 1000, act, solve, soft: true }, layers: L };
  })().catch((e) => { busy = null; throw e; });

  /* ---------- gerakan ---------- */
  const on = (o) => ({ al: 1, fl: 1, loose: 1, ...o }), feet = (n, x, y, a = 0) => ({ [n + 'x']: x, [n + 'y']: y, [n + 'a']: a });
  const belly = { by: 40, ...feet('nf', -40, 4, 12), ...feet('ff', -38, 10, 12), ...feet('nh', 16, 14), ...feet('fh', 14, 12) }; // ndheprok: weteng nempel lemah, sikil mlaut
  EN.CLIPS.boar = {
    idle: (t) => { const a = S(t * 0.06), b = S(t * 0.06 - 0.9), tw = (n, o) => { const u = (t + o) % n; return u < 16 ? S(u * 0.8) * (1 - u / 16) : 0; }; return { by: 2 + a * 2, ch: b * 1.2, ru: S(t * 0.06 - 1.5), head: S(t * 0.027) * 4 + S(t * 0.06 - 1.3) * 1.6 + tw(230, 40) * 7, jw: Math.max(0, S(t * 0.06 + 0.6)) * 0.12, ab: b * 2.5, tl: S(t * 0.12) * 14 + tw(120, 0) * 34, mn: S(t * 0.05) * 1.6 }; },
    atk: { len: 64, fast: [15, 46], keys: [
      [10, { px: 30, by: 12, bx: 6, rear: -3, ch: -4, head: -20, jw: 0.3 }, 'out'], [18, { px: 54, by: 20, bx: 12, rear: -5, ch: -7, ru: -5, head: -31, jw: 0.5 }, 'io'],
      [HIT, { px: -96, by: 2, bx: -10, rear: 6, ch: 8, ru: 6, head: 16, jw: 0.9 }, 'in'], [29, { px: -124, by: -8, bx: -12, rear: 13, ch: 12, ru: 8, head: 34, jw: 1 }, 'out'],
      [39, { px: -104, by: 16, bx: 2, rear: -3, ch: -4, head: -8, jw: 0.4 }, 'in'], [51, { px: -30, by: -2, rear: 2, ch: 3, head: 9, jw: 0.2 }, 'io'], [64, {}, 'io']] },
    hit: { len: 28, keys: [[3, { px: 34, by: 12, bx: 10, rear: 5, ch: 7, head: 20, jw: 0.8, ab: 9 }, 'out'], [12, { px: 20, by: 4, rear: -2, ch: -4, head: -10, jw: 0.3, ab: -5 }, 'io'], [28, {}, 'io']] },
    launch: { len: 46, keys: [[4, { px: 34, rear: 13, by: 6, ch: 9, head: 22, jw: 1 }, 'out'], [20, { px: 26, rear: -3, by: 16, ch: -6, head: -12, jw: 0.3 }, 'io'], [46, {}, 'io']] },
    air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, on({ tum: 20, px: 14, rear: 6, ch: 13, ru: 9, head: 28, jw: 1 }), 'out'], [24, on({ tum: 74, ch: -10, ru: -9, head: -20, jw: 0.6 }), 'io'], [56, on({ tum: 128, drop: 20, ch: 9, ru: 7, head: 16, jw: 0.5, cu: 0.3 }), 'io'], [401, on({ tum: 176, drop: 40, ch: -5, ru: -4, head: -8, jw: 0.5, cu: 0.3 }), 'io']] },
    air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, on({ tum: 96, px: 10, sq: 0.94, ch: -14, ru: -10, head: -26, jw: 1 }), 'out'], [18, on({ tum: 132, drop: 20, ch: 11, ru: 8, head: 20, jw: 0.6, cu: 0.3 }), 'io'], [401, on({ tum: 176, drop: 40, ch: -5, ru: -4, head: -8, jw: 0.5, cu: 0.3 }), 'io']] },
    crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, on({ tum: 168, drop: 60, sx: 1.1, sq: 0.8, ch: 9, head: 22, jw: 1, ab: 14 }), 'out'], [9, on({ tum: 160, drop: -6, ch: -8, ru: -6, head: -14, jw: 0.6, cu: 0.3 }), 'out'], [300, on({ tum: 180, drop: 0, cu: 0.3 }), 'io']] },
    // gebruk ing geger -> mentul cilik (abot) -> goyang-goyang -> nggulung ing lemah -> ndheprok -> ngadeg, ngipatake awak
    down: { len: 140, fast: [1, 92], soft: 72, keys: [[2, on({ tum: 170, drop: 106, sx: 1.12, sq: 0.78, ch: 10, ru: 8, head: 24, jw: 1, ab: 16 }), 'out'], [9, on({ tum: 163, drop: 70, sx: 0.98, sq: 1.02, ch: -8, ru: -7, head: -16, jw: 0.6, cu: 0.2 }), 'out'], [16, on({ tum: 176, drop: 104, sx: 1.05, sq: 0.88, ch: 5, head: 12, jw: 0.5, ab: 8, cu: 0.3 }), 'in'], [30, on({ tum: 194, drop: 98, ch: -5, head: -9, jw: 0.4, cu: 0.35 }), 'io'], [44, on({ tum: 166, drop: 98, ch: 6, head: 10, jw: 0.5, cu: 0.3 }), 'io'], [56, on({ tum: 206, drop: 92, ch: -9, ru: -7, head: -14, jw: 0.6, cu: 0.6 }), 'io'], [63, on({ tum: 192, drop: 96, ch: 4, head: 6, jw: 0.6, cu: 0.6 }), 'io'],
      [71, on({ tum: 246, drop: 52, ch: -9, ru: -9, head: -20, jw: 0.7, cu: 0.8 }), 'in'], [79, on({ tum: 308, drop: 20, ch: -7, ru: -7, head: -16, jw: 0.5, cu: 0.6 }), 'lin'], [86, on({ tum: 360, drop: 0, sx: 1.06, sq: 0.93, ch: -5, head: -14, ab: 9, jw: 0.5, ...belly }), 'out'], [87, on({ tum: 0, drop: 0, sx: 1.06, sq: 0.93, ch: -5, head: -14, ab: 9, jw: 0.5, ...belly }), 'lin'], [100, { al: 1, loose: 0, rear: 11, by: 18, bx: 8, ch: 6, head: 13, jw: 0.3, ...feet('nh', 10, 0), ...feet('fh', 8, 0) }, 'io'], [112, { al: 1, by: 4, rear: -2, ch: -2, head: -8 }, 'io'], [140, {}, 'io']] },
    // mati: dengkul ngarep ambruk, nggeblag weteng, napas pungkasan
    dead: { len: 126, end: 'spawn', fast: [1, 44], soft: 96, keys: [[4, { al: 1, px: 30, rear: 9, ch: 9, head: 28, jw: 1 }, 'out'], [15, { al: 1, px: 44, rear: 15, by: -6, ch: 11, head: 34, jw: 1, ...feet('nf', -26, -46, -30), ...feet('ff', -10, -34, -30) }, 'io'], [27, { al: 1, px: 50, rear: -12, by: 26, bx: -8, ch: -8, head: -14, jw: 0.7, ...feet('nf', 26, -4, 70), ...feet('ff', 30, -2, 70) }, 'in'], [33, { al: 1, px: 46, rear: -10, by: 20, ch: -3, head: 6, jw: 0.8, ...feet('nf', 20, -4, 60), ...feet('ff', 26, -2, 60) }, 'out'], [44, { al: 1, px: 40, sx: 1.07, sq: 0.9, rear: -3, ch: -5, head: -16, jw: 0.6, ab: 10, ...belly, by: 46 }, 'in'], [54, { al: 1, px: 40, sx: 1.02, sq: 0.97, rear: -2, ch: -2, head: -10, jw: 0.5, ...belly, by: 43 }, 'out'], [70, { al: 1, px: 40, sx: 1.04, sq: 0.92, rear: -3, ch: -5, head: -19, jw: 0.4, ...belly, by: 46 }, 'io'], [100, { al: 1, px: 40, sx: 1.05, sq: 0.88, rear: -3, ch: -6, head: -21, jw: 0.3, ...belly, by: 47 }, 'io'], [126, { al: 0, px: 40, sx: 1.05, sq: 0.86, rear: -3, ch: -6, head: -21, jw: 0.3, ...belly, by: 48 }, 'io']] },
    spawn: { len: 34, from: { px: 220, al: 0, head: -22, ch: -5 }, keys: [[16, { px: -16, al: 1, by: 14, head: -14, rear: -3 }, 'out'], [34, { al: 1 }, 'io']] },
  };

  const JIG = { mn: [-0.42, 0.5, 15], be: [-0.3, 0.6, 14], ab: [0.55, 0, 12], tl: [-1.1, 0.9, 40], up: [0.5, 0, 10] }; // moss, jenggot, weteng, buntut
  /** Congklang: sikil ngarep bareng, sikil mburi nyusul, geger mlengkung-mbukak. g = fase. */
  function gallop(g, k) {
    const leg = (o) => { const u = (((g + o) % 1) + 1) % 1; return u < 0.4 ? [lerp(-46, 44, u / 0.4), 0, u > 0.26 ? (u - 0.26) * 220 : 0] : [lerp(44, -46, ease((u - 0.4) / 0.6)), -S((u - 0.4) / 0.6 * Math.PI) * 40, lerp(34, -20, (u - 0.4) / 0.6)]; }, a = g * 6.2832, o = { by: -12 * k * Math.max(0, S(a + 0.6)) + 6, rear: S(a) * 6.5 * k, ch: S(a + 1.1) * 8 * k, ru: S(a + 0.4) * 9 * k, head: -17 * k - S(a + 0.5) * 7 * k, jw: 0.45 * k, up: 6 * k, tl: S(a * 2) * 22 };
    for (const [id, off] of [['nf', 0], ['ff', 0.1], ['nh', 0.48], ['fh', 0.58]]) { const [x, y, r] = leg(off); Object.assign(o, feet(id, x * k, y * k, r * k)); } return o;
  }

  function act(st, f) {
    const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), T = e.t, z = f.size, stand = !e.clip && !e.air && !e.down && !f.dead; let lid = 'open'; f.drama = 0;
    const add = (o, k = 1) => { for (const n in o) p[n] = (p[n] || 0) + o[n] * k; }, clods = (n, back = 1) => st.leaf(X0 - to * 120 * z, f.z, 14, n, () => [-to * (8 + 12 * Math.random()) * back, 8 + 12 * Math.random(), Math.random() * 6 - 3]);
    if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; f.alt = false; st.say('BOAR ENRAGED!', 'Charges back and forth'); }
    if (f.again && st.T >= f.again.at) { if (!f.dead && !f.rush) f.rush = f.again; f.again = null; }
    const M = st.marks.filter((m) => m.f === f && !f.dead), slam = M.find((m) => m.slam), q = f.rush; if (!f.dead && stand) { p.rot = 0; p.py = 0; p.sq = 1; p.sx = 1; }
    if (f.asleep) { lid = 'shut'; add({ ...belly, by: 36, head: -13, ch: -3, sq: 0 }); add({ ab: S(st.idle * 0.05) * 4, by: S(st.idle * 0.05) * 1.6 }); }
    else if (q) {
      if (q.t <= 0) { // nyakar lemah, endhas mudhun, ngempet
        const L = q.t0 || 64, c = ease((q.t + L) / 14), w = q.t * 0.3, s = S(w); f.drama = cul && q.t > -52 && q.t < -14 ? 0.55 : 0; add({ by: 13, bx: 9, rear: -5, ch: -6, ru: -4, head: -24 + S(q.t * 1.7) * 1.6, jw: 0.35 + 0.15 * S(q.t * 0.5), up: 7, tl: S(q.t * 0.8) * 24 }, c);
        add(feet('nf', C(w) * 30 - 6, -Math.max(0, s) * 26, Math.max(0, s) * 30), c); if (s < -0.2 && q.t % 2 === 0) { st.dust(e.x + 60, 3, 1); if (q.t % 6 === 0) clods(2); }
        if (q.t === -30) { st.shake = Math.max(st.shake, 8); st.gusts.push({ X: X0 + to * 230 * z, z: f.z, y: 130 * z, d: to, t: 0, s: 0.7 * z }); } if (q.t === -30 || q.t === -26) st.leaf(X0 + to * 250 * z, f.z, 90, 5, () => [to * (12 + 10 * Math.random()), 2 + 4 * Math.random(), Math.random() * 6 - 3]);
      } else { // nyruduk; pungkasane nyundhang munggah
        const k = clamp(q.t / q.T, 0, 1), n = ease((k - 0.78) / 0.22); f.gp = (f.gp || 0) + 0.074; add(gallop(f.gp, 1), 1 - n * 0.6); add({ head: 44, ch: 9, rear: 9, jw: 0.5 }, n); if (q.t % 2 === 0) clods(2); if (q.t % 5 === 0) st.shake = Math.max(st.shake, 5); f.land = -1; f.hot = to;
      }
    } else if (slam) { // ngadeg nganggo sikil mburi, terus nggebrug sikil ngarep
      const u = slam.t - slam.T, a = ease((u + 34) / 20), b = ease((u + 7) / 7), sh = S(u * 1.4) * a * (1 - b), k = a * (1 - b); f.drama = 0.7 * k; f.land = -3;
      add({ rear: 41 * k - 7 * b, bx: 10 * k - 10 * b, by: -4 * k + 12 * b, ch: 9 * k - 8 * b, ru: 5 * k, head: 16 * k - 22 * b + sh * 3, jw: Math.max(k, 0.4 * b), up: 8 * k, tl: sh * 30 });
      const w = S(u * 0.32); add({ nfb: k, ffb: k, ...feet('nf', (-22 - w * 20) * k, (-26 - w * 22) * k, 34 * k), ...feet('ff', (-34 + w * 20) * k, (-30 + w * 22) * k, 34 * k) });
      if (u === -14) { st.shake = Math.max(st.shake, 7); st.gusts.push({ X: X0 + to * 150 * z, z: f.z, y: 420 * z, d: to, t: 0, s: z }); }
    } else if (stand && f.w > 0.02) { // mlaku: sikil nyilang, abot, endhas manthuk
      const R = 27; f.gp = (f.gp || 0) + (f.vx || 0) / (K * z) / (4 * R); f.step = 1;
      for (const [id, g] of [['nf', 0], ['fh', 0.06], ['ff', 0.5], ['nh', 0.56]]) { const u = (((f.gp + g) % 1) + 1) % 1, s = u < 0.5 ? [lerp(-1, 1, u * 2), 0, 0] : [lerp(1, -1, ease(u * 2 - 1)), -S((u - 0.5) * 6.2832), 1]; add(feet(id, s[0] * R * f.w, s[1] * 20 * f.w, S((u - 0.5) * 12.566) * -26 * s[2] * f.w)); }
      const g = f.gp * 12.566; add({ by: 3 + S(g) * 3.4, rear: S(g * 0.5) * 2.2, ch: S(g * 0.5 + 1) * 3, ru: S(g * 0.5 + 2.2) * 3, head: -5 - S(g + 0.8) * 4.5, tl: S(g * 0.5) * 16, mn: S(g) * 2.5 }, f.w); const n = Math.floor(f.gp * 2); if (n !== f.gn) { f.gn = n; st.dust(e.x, cul ? 4 : 2, 0); if (cul) st.shake = Math.max(st.shake, 2.5); }
    } else if (stand && f.land == null && !M.length) { // mandheg: ngendus lemah / nyakar / ngosek siyung
      const n = 110, v = st.idle + f.ph * 4, k = v % n / n, b = S(Math.PI * k) ** 0.6 * (1 - ease(f.w * 1.6)), a = k * 6.2832, j = Math.floor(v / n) % 3;
      if (j === 0) { add({ by: 13 * b, bx: -7 * b, rear: -6 * b, ch: -6 * b, head: (-14 + S(a * 6) * 4) * b, jw: Math.max(0, S(a * 6)) * 0.3 * b }); if (b > 0.7 && v % 16 === 0) st.dust(e.x - 330 * z, 2, -1); }
      else if (j === 1) { const s = S(a * 4); add({ by: 5 * b, bx: 5 * b, head: -13 * b, ch: -3 * b }); add(feet('nf', C(a * 4) * 22 * b, -Math.max(0, s) * 20 * b, Math.max(0, s) * 28 * b)); if (s < -0.5 && v % 6 === 0) st.dust(e.x + 40, 2, 1); }
      else { const s = S(a * 3) * b; add({ head: s * 16, ch: s * 5, ru: -s * 3, bx: s * 4, by: Math.abs(s) * 4, jw: 0.35 * b, tl: s * 30 }); }
    }
    if (e.clip === 'atk' && !f.dead) { const c = ease(T / 10) * (1 - ease((T - 19) / 5)), s = S(T * 0.7); add(feet('nf', C(T * 0.7) * 20 * c, -Math.max(0, s) * 18 * c)); const n = ease((T - 22) / 5) * (1 - ease((T - 32) / 8)); add({ nfb: 0.5 * n, ffb: 0.5 * n }); if (T === HIT) { st.slashes.push({ X: X0 + to * (330 * z - (p.px || 0) * z), z: f.z, y: 300 * z, d: to, t: 0, s: z * 1.05, flip: 1 }); st.shake = Math.max(st.shake, 6); clods(4); } if (T === 38) st.dust(e.x - 180, 5, 0); }
    if (!q && !slam && f.land < 0) { // ngerem utawa bar nggebrug
      if (f.land === -3) { st.leaf(X0 + to * 180 * z, f.z, 30, 26, (i) => { const a = i / 26 * 6.28; return [C(a) * (14 + 12 * Math.random()), 13 + 20 * Math.random(), S(a) * 10]; }); st.gusts.push({ X: X0 + to * 200 * z, z: f.z, y: 0, d: 0, t: 0, s: 1.5 }, { X: X0 + to * 200 * z, z: f.z, y: 0, d: 0, t: -6, s: 2 }); st.shake = Math.max(st.shake, 18); f.heavy = 1; } else { f.heavy = 0; st.slashes.push({ X: X0 + to * 300 * z, z: f.z, y: 320 * z, d: to, t: 0, s: z * 1.25, flip: 1 }); clods(8, -1); } f.land = 0; }
    if (f.land != null && f.land >= 0 && !q && !slam && !f.dead) {
      const t = f.land++, d = Math.exp(-t / 9) * C(t * 0.3); if (stand && f.heavy) add({ by: 24 * d, rear: -8 * d, ch: -8 * d, head: -20 * d, ab: 16 * d, jw: 0.5 * Math.max(0, d) });
      else if (stand) { const b = 1 - ease((t - 10) / 18); add({ rear: 13 * d, ch: 7 * d, head: 40 * d, bx: 16 * b, by: 12 * b, jw: 0.8 * b }); add({ ...feet('nf', -32 * b, 0, -14 * b), ...feet('ff', -26 * b, 0, -14 * b), ...feet('nh', -22 * b, 0), ...feet('fh', -18 * b, 0) }); if (t < 14 && t % 2 === 0) { st.dust(e.x - 160, 4, -1); } } if (t > 38) f.land = null; }
    const flung = e.clip === 'air' || e.clip === 'air2' || e.clip === 'crash', limp = flung ? 1 : e.clip === 'down' ? (T < 66 ? 0.8 : T < 78 ? 0.35 : 0) : 0; // sikil nggrayang
    if (limp) { let i = 0; for (const id in LEGS) { const w = T * 0.34 + f.ph + i++ * 1.9; add(feet(id, S(w) * 34 * limp, C(w * 1.1) * 22 * limp, S(w * 0.9) * 34 * limp)); } add({ head: S(T * 0.24) * 7 * limp, tl: S(T * 0.4) * 30 * limp, jw: 0.2 * limp * Math.max(0, S(T * 0.3)) }); }
    if (e.clip === 'down' && T > 106 && T < 134) { const a = S((T - 106) / 28 * Math.PI), w = S(T * 1.25) * a; add({ head: w * 12, ch: -w * 5, ru: w * 5, mn: w * 9, be: -w * 9, tl: -w * 34 }); if (T % 4 === 0) st.leaf(X0, f.z, 330 * z, 1, () => [Math.random() * 16 - 8, 7, Math.random() * 6 - 3]); }
    if (e.clip === 'dead' && T === 44) { st.shake = Math.max(st.shake, cul ? 16 : 6); st.dust(e.x, 9, 0); clods(5); }
    if (f.dead || ['hit', 'air', 'air2', 'launch', 'crash'].includes(e.clip) || (e.clip === 'down' && T < 90)) lid = 'shut'; else if (f.mad) lid = 'rage'; else if (lid === 'open' && (st.idle + f.ph) % 190 < 6) lid = 'shut'; f.lid = lid;
    const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - ((p.px || 0) + (p.bx || 0) * K) * to, vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to; f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35); f.jig ||= {};
    for (const n in JIG) { const [gy, gx, lim] = JIG[n], s = f.jig[n] ||= [0, 0]; s[1] = (s[1] + (clamp(vy * gy + vx * gx, -lim, lim) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p[n] = (p[n] || 0) + s[0]; }
  }
  window.ArcadeBoar = { build };
})();
