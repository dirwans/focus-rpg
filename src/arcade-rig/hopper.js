/* ARCADE RIG — Moss Hopper (mantis lumut). Gambar asli dikethok dadi awak + sikil sing nduwe pinggul, dengkul & telapak (IK).
 * Mlaku: telu napak telu njangkah kaya walang. Nyerang: ngadeg medeni -> cakar nyamber -> awak nyusul -> narik bali, utawa njejak nganggo sikil mburi. */
(function () {
  const EN = window.ArcadeEnemies, D = Math.PI / 180, S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const spin = (p, o, a) => { const x = p[0] - o[0], y = p[1] - o[1], c = C(a), s = S(a); return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }, side = (x, y, at, d, r) => ease((((x - at[0]) * d[0] + (y - at[1]) * d[1]) / Math.hypot(...d) + r) / (2 * r));
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const K = 0.64, O = [400, 806], MID = 235, RP = [560, 600], HIT = EN.HIT, UP = 30, BASE = `${window.ARCADE_BASE || ''}/assets/stage1/hopper`;

  /* seni: pinggul, dengkul, polok neng gambar asli. h/a = panggonan pinggul & telapak kanggo sikil iki (sikil adoh nyilih seni sing cedhak) */
  const ART = { 1: { h: [355, 535], k: [280, 463], a: [210, 762] }, 2: { h: [408, 560], k: [491, 466], a: [545, 742] }, 3: { h: [545, 500], k: [752, 172], a: [705, 706] } };
  const LEGS = { f3: { n: 3, h: [452, 380], a: [585, 655], shade: 0.5 }, f2: { n: 2, h: [440, 560], a: [455, 690], shade: 0.46 }, f1: { n: 1, h: [262, 520], a: [96, 716], shade: 0.62 }, n3: { n: 3 }, n2: { n: 2 }, n1: { n: 1 } };
  for (const l of Object.values(LEGS)) { const r = l.art = ART[l.n]; l.h ||= r.h; l.a ||= r.a; l.l1 = Math.hypot(r.k[0] - r.h[0], r.k[1] - r.h[1]); l.l2 = Math.hypot(r.a[0] - r.k[0], r.a[1] - r.k[1]); l.sg = Math.sign((r.a[0] - r.h[0]) * (r.k[1] - r.h[1]) - (r.a[1] - r.h[1]) * (r.k[0] - r.h[0])); }

  function solve(en, pose, X, Y, time) {
    const p = (k) => pose[k] || 0, FL = 26, fl = p('fl'), sit = (y) => { const o = y - FL; return fl && o > -24 ? y - fl * (o > 24 ? o * 0.88 : (o + 24) ** 2 / 96 * 0.88) : y; };
    const out = (q) => { const a = spin([(q[0] - O[0]) * K * (pose.sx || 1) + p('px'), (q[1] - O[1]) * K * (pose.sq || 1) + p('py')], [0, 0], p('rot') * D), t = pose.tum ? spin(a, [0, -MID], pose.tum * D) : a; return [X + t[0], sit(Y + t[1] + p('drop'))]; };
    const T = (q) => { const r = spin(q, RP, p('rear') * D); return [r[0] + p('bx'), r[1] + p('by')]; }; // awak
    const NK = [222, 405], AB = [520, 500], headAt = (q) => T(spin(q, NK, p('head') * D));
    const maps = {}, J = {};
    maps.awak = (x, y) => { const w = side(x, y, NK, [-1, 0.12], 26), a = side(x, y, AB, [1, 0.3], 80); let q = [x, y]; if (a) q = spin(q, AB, p('ab') * D * a); if (w) q = spin(q, NK, p('head') * D * w); return out(T(q)); };
    for (const [id, dx, s] of [['mN', 0, 1], ['mF', -48, -0.8]]) maps[id] = (x, y) => { const q = spin([x, y], [188, 446], p('jw') * s * 34 * D); return out(headAt([q[0] + dx, q[1] + (dx ? 6 : 0)])); };
    for (const [id, bx, by, b0, bend] of [['aN', 141, 285, -118, p('aN')], ['aF', 106, 318, -134, p('aF')]]) maps[id] = (x, y) => { // sungut: pecut lemes
      const u = x / 300, t0 = b0 * D, b = (-34 + bend) * D || 1e-4, th = t0 + b * u, L = 265, q = [bx + L * (S(th) - S(t0)) / b, by - L * (C(th) - C(t0)) / b]; return out(headAt([q[0] - S(th) * (y - 14), q[1] + C(th) * (y - 14)])); };
    for (const [id, bx, by, off] of [['wF', 322, 232, -13], ['wN', 352, 262, 6]]) maps[id] = (x, y) => { const w = p('wg'), a = (lerp(24, -52, w) + off * w + p('wf') * (id === 'wN' ? 1 : -1)) * D, u = x * lerp(0.75, 1.12, w), v = (y - 96) * lerp(0.2, 1.15, w); return out(T([bx + u * C(a) - v * S(a), by + u * S(a) + v * C(a)])); };
    for (const id in LEGS) {
      const l = LEGS[id], r = l.art, b = clamp(p(id + 'b') + p('loose'), 0, 1), cu = p('cu'), H = T(l.h), rest = [lerp(l.a[0], l.h[0] - 40 + (l.n - 1) * 30, cu), lerp(l.a[1], l.h[1] + 170, cu)], off = [p(id + 'x'), p(id + 'y')];
      const g = [rest[0] + off[0] - p('px') / K, rest[1] + off[1]], f = T([rest[0] + off[0], rest[1] + off[1]]), A = [lerp(g[0], f[0], b), lerp(g[1], f[1], b)];
      const dx = A[0] - H[0], dy = A[1] - H[1], d0 = Math.hypot(dx, dy), st = clamp(d0 / ((l.l1 + l.l2) * 0.99), 1, 1.13), L1 = l.l1 * st, L2 = l.l2 * st, d = clamp(d0, Math.abs(L1 - L2) + 6, (L1 + L2) * 0.995), base = Math.atan2(dy, dx), ka = base + l.sg * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const N = [H[0] + C(ka) * L1, H[1] + S(ka) * L1], F = [H[0] + C(base) * d, H[1] + S(base) * d], a1 = ka - Math.atan2(r.k[1] - r.h[1], r.k[0] - r.h[0]), a2 = Math.atan2(F[1] - N[1], F[0] - N[0]) - Math.atan2(r.a[1] - r.k[1], r.a[0] - r.k[0]);
      const seg = (o, to, at, a) => { const u = Math.atan2(to[1] - o[1], to[0] - o[0]), c = C(u), s = S(u); return (x, y) => { let e = (x - o[0]) * c + (y - o[1]) * s; const v = -(x - o[0]) * s + (y - o[1]) * c; e *= st; return spin([at[0] + e * c - v * s, at[1] + e * s + v * c], at, a); }; };
      const m1 = seg(r.h, r.k, H, a1), m2 = seg(r.k, r.a, N, a2), wrap = Math.atan2(S(a2), C(a2)), fa = -wrap * (1 - b * 0.75) + p(id + 'a') * D, dir = [r.a[0] - r.k[0], r.a[1] - r.k[1]];
      maps[id + 'f'] = (x, y) => out(m1(x, y)); maps[id + 's'] = (x, y) => { const w = side(x, y, r.a, dir, 13); return out(w ? spin(m2(x, y), F, fa * w) : m2(x, y)); }; J[id] = [H, N, F].map(out);
    }
    void time; return { maps, J };
  }

  /* ---------- gambar tambahan ---------- */
  function wing() { // swiwi godhong: bening, otot-otot, mripat palsu kanggo medeni
    const c = mk(430, 192), x = c.getContext('2d'), o = new Path2D(); o.moveTo(4, 98); o.bezierCurveTo(90, 18, 250, -14, 420, 62); o.lineTo(404, 80); o.lineTo(424, 100); o.lineTo(392, 112); o.lineTo(402, 138); o.lineTo(362, 140); o.lineTo(352, 164); o.lineTo(312, 156); o.lineTo(290, 182); o.lineTo(250, 164); o.bezierCurveTo(170, 178, 80, 150, 4, 98); o.closePath();
    const g = x.createLinearGradient(0, 0, 430, 60); g.addColorStop(0, 'rgba(58,72,26,.98)'); g.addColorStop(0.45, 'rgba(116,138,48,.92)'); g.addColorStop(0.8, 'rgba(70,142,104,.84)'); g.addColorStop(1, 'rgba(120,88,40,.9)'); x.fillStyle = g; x.fill(o); x.save(); x.clip(o);
    const q = x.createRadialGradient(286, 88, 2, 286, 88, 52); q.addColorStop(0, '#04110d'); q.addColorStop(0.3, '#0b2a20'); q.addColorStop(0.36, '#c9ff9a'); q.addColorStop(0.5, '#39c98a'); q.addColorStop(0.66, '#5a2412'); q.addColorStop(0.8, 'rgba(226,150,50,.75)'); q.addColorStop(1, 'rgba(226,150,50,0)'); x.fillStyle = q; x.fillRect(220, 20, 140, 140);
    x.strokeStyle = 'rgba(30,34,10,.8)'; for (let i = 0; i < 9; i++) { x.lineWidth = 3.4 - i * 0.22; x.beginPath(); x.moveTo(4, 98); x.quadraticCurveTo(150, 24 + i * 17, 430, 14 + i * 24); x.stroke(); } x.lineWidth = 1; for (let i = 0; i < 34; i++) { const u = 50 + i * 11.4; x.beginPath(); x.moveTo(u, 0); x.quadraticCurveTo(u + 16, 95, u - 4, 192); x.stroke(); }
    x.restore(); x.strokeStyle = '#1b1c0a'; x.lineWidth = 4; x.stroke(o); return c;
  }
  function feeler() { const c = mk(304, 28), x = c.getContext('2d'); for (let i = 0; i < 300; i += 2) { const u = i / 300, r = lerp(6.2, 1.3, u ** 0.7) * (1 + 0.22 * (Math.floor(i / 11) % 2)), g = x.createLinearGradient(0, 14 - r, 0, 14 + r); g.addColorStop(0, '#a88a5e'); g.addColorStop(0.5, '#5d4526'); g.addColorStop(1, '#1d140a'); x.fillStyle = g; x.fillRect(i, 14 - r, 3, r * 2); } return c; }
  let busy = null;
  const build = (id) => busy ||= (async () => {
    const im = new Image(); im.src = BASE + '.webp'; const [at] = await Promise.all([fetch(BASE + '.json').then((r) => r.json()), im.decode()]);
    const cut = {}; for (const k in at) { const a = at[k], c = mk(a.w, a.h); c.getContext('2d').drawImage(im, a.u, a.v, a.w, a.h, 0, 0, a.w, a.h); cut[k] = { canvas: c, x: a.x, y: a.y, w: a.w, h: a.h }; }
    const b = cut.body, rage = mk(b.w, b.h), x = rage.getContext('2d'); x.drawImage(b.canvas, 0, 0); x.save(); x.beginPath(); x.ellipse(185 - b.x, 383 - b.y, 20, 25, 0.1, 0, 6.2832); x.clip(); x.globalCompositeOperation = 'hue'; x.fillStyle = '#ff2200'; x.fillRect(0, 0, b.w, b.h); x.globalCompositeOperation = 'color-dodge'; const g = x.createRadialGradient(183 - b.x, 380 - b.y, 1, 185 - b.x, 383 - b.y, 26); g.addColorStop(0, 'rgba(255,150,60,.85)'); g.addColorStop(1, 'rgba(150,10,0,.1)'); x.fillStyle = g; x.fillRect(0, 0, b.w, b.h); x.restore();
    const W = { canvas: wing(), x: 0, y: 0, w: 430, h: 192 }, A = { canvas: feeler(), x: 0, y: 0, w: 304, h: 28 }, open = (p) => (p.wg || 0) > 0.03, L = [];
    const leg = (i) => { const l = LEGS[i], sh = l.shade || 1; const f = { id: i + 'f', tex: cut['fem' + l.n], shade: sh, grid: [2, 3] }, s = { id: i + 's', tex: cut['shin' + l.n], shade: sh, grid: [3, 12] }; L.push(...(l.n === 3 ? [s, f] : [f, s])); };
    leg('f3'); leg('f2'); leg('f1'); L.push({ id: 'wF', tex: W, shade: 0.72, grid: [6, 3], show: open }, { id: 'aF', tex: A, shade: 0.7, grid: [14, 1], lit: 0 }, { id: 'mF', tex: cut.mand, shade: 0.6, grid: [2, 3] }, { id: 'awak', tex: b, grid: [20, 14], skins: { rage: { ...b, canvas: rage } } }, { id: 'mN', tex: cut.mand, grid: [2, 3] }, { id: 'aN', tex: A, grid: [14, 1], lit: 0 }, { id: 'wN', tex: W, grid: [6, 3], show: open }); leg('n3'); leg('n2'); leg('n1');
    return { id: id.src, def: { name: 'Moss Hopper', k: K, origin: O, mid: MID, rim: [0.3, 0.4, 0.3], reach: 400, gap: 420, clips: 'hopper', high: 1060, act, solve, soft: true }, layers: L };
  })().catch((e) => { busy = null; throw e; });

  /* ---------- gerakan ---------- */
  const W = 'loose', on = (o) => ({ al: 1, fl: 1, [W]: 1, ...o }), feet = (n, x, y, a = 0) => ({ [n + 'x']: x, [n + 'y']: y, [n + 'a']: a });
  EN.CLIPS.hopper = {
    idle: (t) => { const a = S(t * 0.07), b = S(t * 0.07 - 1), tw = (n, o) => { const u = (t + o) % n; return u < 14 ? S(u * 0.9) * (1 - u / 14) : 0; }; return { by: 5 + a * 6, bx: S(t * 0.027) * 9, rear: b * 0.9, ab: S(t * 0.07 - 1.6) * 3.4, head: S(t * 0.033) * 4 + tw(210, 0) * 7, jw: Math.max(0, S(t * 0.19)) * 0.16, aN: S(t * 0.05) * 14 + tw(150, 30) * 22, aF: S(t * 0.05 + 1.7) * 14 + tw(190, 80) * 22, ...feet('n1', tw(260, 90) * -16, -Math.abs(tw(260, 90)) * 26) }; },
    atk: { len: 62, fast: [15, 44], keys: [[10, { px: 26, by: 14, rear: 7, bx: 20, head: 6, ab: 5, jw: 0.4 }, 'out'], [18, { px: 40, by: 34, rear: 16, bx: 48, head: -6, ab: 13, jw: 0.7 }, 'io'], [HIT, { px: -96, by: 26, rear: -4, bx: -26, head: -12, ab: -8, jw: 1 }, 'in'], [30, { px: -126, by: 20, rear: 2, bx: -34, head: -8, ab: -5, jw: 0.8 }, 'out'], [37, { px: -104, by: 58, rear: -7, bx: -6, head: 9, ab: 8, jw: 0.4 }, 'io'], [49, { px: -26, by: -8, rear: 8, bx: 26, head: -7, ab: -5, jw: 0.2 }, 'io'], [62, {}, 'io']] },
    hit: { len: 26, keys: [[3, { px: 46, by: 30, rear: 9, bx: 26, head: 20, ab: -9, jw: 1, wg: 0.35, aN: 40, aF: 34 }, 'out'], [11, { px: 26, by: 14, rear: 2, head: -8, ab: 5, jw: 0.4 }, 'io'], [26, {}, 'io']] },
    launch: { len: 46, keys: [[4, { px: 40, py: -34, rear: 20, by: 20, head: 18, jw: 1, wg: 0.5 }, 'out'], [22, { px: 30, rear: 6, by: 26, head: -6 }, 'io'], [46, {}, 'io']] },
    air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, on({ tum: 26, px: 14, head: 20, ab: -16, jw: 1, wg: 0.6 }), 'out'], [22, on({ tum: 88, head: -14, ab: 12, jw: 0.6, wg: 0.3 }), 'io'], [52, on({ tum: 146, drop: 30, head: 12, ab: -10, jw: 0.5, wg: 0.5 }), 'io'], [401, on({ tum: 196, drop: 60, head: 8, ab: -8, jw: 0.5, wg: 0.3 }), 'io']] },
    air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, on({ tum: 116, px: 10, sq: 0.93, head: -20, ab: 18, jw: 1, wg: 0.7 }), 'out'], [16, on({ tum: 148, drop: 30, head: 14, ab: -12, jw: 0.6, wg: 0.3 }), 'io'], [401, on({ tum: 196, drop: 60, head: 8, ab: -8, jw: 0.5, wg: 0.3 }), 'io']] },
    crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, on({ tum: 190, drop: -20, sx: 1.07, sq: 0.84, head: 18, ab: -18, jw: 1, wg: 0.7, cu: 0 }), 'out'], [9, on({ tum: 170, drop: -74, head: -12, ab: 14, jw: 0.6, wg: 0.4, cu: 0.3 }), 'out'], [300, on({ tum: 182, drop: -70, cu: 0.3 }), 'io']] },
    down: { len: 126, fast: [1, 74], soft: 62, keys: [[2, on({ tum: 186, drop: 66, sx: 1.08, sq: 0.84, head: 16, ab: -16, jw: 1, wg: 0.8 }), 'out'], [9, on({ tum: 174, drop: 34, head: -10, ab: 12, jw: 0.6, wg: 0.5, cu: 0.2 }), 'out'], [16, on({ tum: 184, drop: 68, sx: 1.04, sq: 0.92, head: 7, ab: -8, jw: 0.5, wg: 0.5, cu: 0.35 }), 'in'], [28, on({ tum: 172, drop: 66, ab: 5, jw: 0.4, wg: 0.4, cu: 0.3 }), 'io'], [40, on({ tum: 191, drop: 66, ab: -6, jw: 0.5, wg: 0.4, cu: 0.3 }), 'io'], [50, on({ tum: 166, drop: 68, head: 10, ab: 14, jw: 0.7, wg: 0.9, cu: 0.5 }), 'io'],
      [55, on({ tum: 196, drop: 8, head: -12, ab: -14, jw: 0.7, wg: 1, cu: 0.1 }), 'in'], [60, on({ tum: 244, drop: -84, head: -10, ab: -12, jw: 0.6, wg: 1, cu: 0.6 }), 'lin'], [65, on({ tum: 294, drop: -122, head: -4, ab: 4, jw: 0.5, wg: 1, cu: 0.6 }), 'lin'], [69, on({ tum: 334, drop: -84, head: 4, ab: 8, jw: 0.4, wg: 1, cu: 0.2 }), 'lin'], [72, { al: 1, tum: 360, drop: 0, by: 20, wg: 0.8, loose: 0.3 }, 'lin'], [73, { al: 1, tum: 0, by: 24, wg: 0.7, loose: 0.2 }, 'lin'], [78, { al: 1, by: 74, head: -10, ab: -8, wg: 0.3 }, 'out'], [92, { al: 1, by: 8, rear: 6, head: 5 }, 'io'], [126, {}, 'io']] },
    dead: { len: 122, end: 'spawn', fast: [1, 48], soft: 90, keys: [[4, on({ px: 44, tum: 20, drop: -24, head: 24, ab: -18, jw: 1, wg: 0.6 }), 'out'], [15, on({ px: 96, tum: 104, drop: -130, head: -14, ab: 14, jw: 1, wg: 0.8 }), 'out'], [26, on({ px: 136, tum: 190, drop: 66, sx: 1.08, sq: 0.83, head: 18, ab: -18, jw: 1, wg: 0.9 }), 'in'], [34, on({ px: 150, tum: 172, drop: 26, head: -10, ab: 10, jw: 0.6, wg: 0.7, cu: 0.3 }), 'out'], [42, on({ px: 156, tum: 183, drop: 68, sx: 1.04, sq: 0.92, head: 8, ab: -6, jw: 0.7, wg: 0.6, cu: 0.6 }), 'in'], [58, on({ px: 158, tum: 178, drop: 66, head: 12, jw: 0.5, wg: 0.5, cu: 0.9 }), 'io'], [92, on({ px: 158, tum: 179, drop: 68, head: 15, jw: 0.5, wg: 0.4, cu: 1 }), 'io'], [122, on({ px: 158, tum: 179, drop: 72, al: 0, head: 15, jw: 0.5, wg: 0.4, cu: 1 }), 'io']].map(([f, o, e]) => [f, o, e]) },
    spawn: { len: 34, from: { px: 190, py: -160, al: 0, wg: 1, loose: 1, by: 20 }, keys: [[14, { px: -8, al: 1, by: 66, wg: 0.6 }, 'in'], [34, { al: 1 }, 'io']] },
  };

  /* Lintasan cakar ngarep (titik polok, melu awak). u = frame saka pas kena. */
  const COCK = [168, 300, 62], SWING = [[-16, ...COCK], [-7, 226, 268, 80], [-3, -20, 330, 20], [0, -78, 470, -8], [3, -22, 640, -30], [7, 78, 668, -20], [15, ...COCK]];
  const track = (u, K0) => { if (u <= K0[0][0]) return K0[0].slice(1); for (let i = 1; i < K0.length; i++) if (u <= K0[i][0]) { const a = K0[i - 1], b = K0[i], t = (u - a[0]) / (b[0] - a[0]), e = i === 3 || i === 2 ? t : ease(t); return [1, 2, 3].map((j) => lerp(a[j], b[j], e)); } return K0[K0.length - 1].slice(1); };
  const JIG = { aN: [-1.1, 1.5, 60], aF: [-1.2, 1.4, 60], ab: [-0.22, 0.12, 13] };

  function act(st, f) {
    const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), T = e.t, z = f.size, stand = !e.clip && !e.air && !e.down; f.drama = 0;
    const add = (o, k = 1) => { for (const n in o) p[n] = (p[n] || 0) + o[n] * k; }, arm = (id, g, w) => { const a = LEGS[id].a; p[id + 'b'] = w; p[id + 'x'] = lerp(p[id + 'x'] || 0, g[0] - a[0] - (id === 'f1' ? 46 : 0), w); p[id + 'y'] = lerp(p[id + 'y'] || 0, g[1] - a[1], w); p[id + 'a'] = lerp(p[id + 'a'] || 0, g[2], w); };
    const cutFx = (flip, big = 1) => { st.slashes.push({ X: X0 + to * (270 * z - (p.px || 0) * z), z: f.z, y: 330 * z, d: to, t: 0, s: z * 1.15 * big, flip }); };
    if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; f.alt = false; st.say('HOPPER ENRAGED!', 'Five claw strikes'); }
    const M = st.marks.filter((m) => m.f === f && !f.dead), claw = M.filter((m) => m.claw), q = f.rush, leap = M.find((m) => m.leap && m.t >= 0 && m.t < m.T - UP); p.rot = f.dead ? p.rot : 0;
    if (f.dead) f.guard = 0;
    else if (f.asleep) add({ by: 62, head: -10, ab: -6, aN: -26, aF: -30 });
    else if (claw.length || f.after > 0) { // 1. ngadeg medeni, 2. cakar gantian + awak nyusul, 3. narik bali
      const n = claw[0], t = n ? n.t : 99, a = ease(t / 12), lunge = n && n.i === 0 ? ease((n.t - n.T + 11) / 11) : 1, hold = a * (1 - lunge), sh = S(t * 1.9) * hold, sw = S((t - 10) * 0.2) * hold; f.after = n ? 12 : f.after - 1; const out = n ? 1 : f.after / 12;
      add({ rear: 27 * hold + sw * 7 + 5 * lunge * out, bx: 26 * hold + sw * 40, by: -10 * hold + Math.abs(sw) * 26 + 14 * lunge * out, head: -16 * hold + sh * 2 - sw * 11, ab: 12 * hold + sh * 3 - sw * 7, jw: hold * (0.75 + 0.25 * S(t * 0.7)) + lunge * out * 0.8, wg: hold, wf: sh * 9, aN: -22 * hold, aF: -26 * hold }); p.py = 0; p.sq = 1;
      if (hold > 0.5) f.drama = 0.75; if (n && n.i === 0 && t === 14) { st.shake = Math.max(st.shake, 9); st.gusts.push({ X: X0 + to * 120 * z, z: f.z, y: 420 * z, d: to, t: 0, s: z * 0.9 }); st.leaf(X0 - to * 160 * z, f.z + 30, 60 * z, 8, (i) => [(i % 2 ? 1 : -1) * (12 + 12 * Math.random()), 6 + 8 * Math.random(), 4 + Math.random() * 6]); }
      const near = (o) => { let b = 99; for (const m of [...claw, ...(f.done || [])]) if ((m.i % 2 === (o ? 1 : 0)) || m.both) { const u = (st.T - m.at); if (Math.abs(u) < Math.abs(b)) b = u; } return b; };
      const fan = (o) => S((t - 10) * 0.2 + (o ? 2.2 : 0.4)) * hold, spread = (g, o) => [g[0] + hold * (o ? -150 : -60) + sh * 9 - fan(o) * 62, g[1] - hold * (o ? 10 : 130) + fan(o) * 54, g[2] - hold * 30 - fan(o) * 26];
      for (const [id, o] of [['n1', 0], ['f1', 1]]) { const u = near(o); arm(id, spread(Math.abs(u) < 16 ? track(u, SWING) : COCK, o), n ? a : out); }
      const u = Math.min(...claw.map((m) => Math.abs(m.T - m.t))); if (hold > 0.3) for (const [id, o] of [['n2', 0], ['f2', 3.14]]) { const v = Math.max(0, S((t - 10) * 0.2 + o)) * hold; add(feet(id, -34 * v, -46 * v, 14 * v)); } if (n && lunge >= 1) { const j = Math.exp(-u * 0.35); add({ bx: -34 * j, rear: -5 * j, head: -7 * j }); }
    } else if (q && q.hop) { // njejak nganggo sikil mburi -> mabur swiwi mbukak -> nyamber mudhun
      const k = clamp(q.t / q.T, 0, 1), push = 1 - ease((k - 0.3) / 0.4), fold = ease((k - 0.55) / 0.35), ck = st.T - (f.landAt || 0); p.loose = 1; f.landAt = st.T + (q.T - q.t);
      add({ rear: lerp(24, -16, ease(k)), wg: ease(k * 5) * (q.soft ? 0.7 : 1), wf: S(q.t * 1.7) * 13, jw: 0.8 * fold, ab: lerp(16, -12, k), head: lerp(-8, 6, k) });
      for (const id of ['n3', 'f3']) add(feet(id, lerp(330, 60, fold) * (0.35 + 0.65 * push), lerp(250, -40, fold) * (0.35 + 0.65 * push), 40 * push)); for (const id of ['n2', 'f2']) add(feet(id, 90 * (1 - fold), -60, 20));
      arm('n1', track(ck - 1, SWING), 1); arm('f1', track(ck - 2, SWING), 1); if (k < 0.7 && q.t % 3 === 0) st.leaf(X0, f.z, -(p.py || 0) * z + 160, 1, () => [-to * 5, -2, Math.random() * 6 - 3]); f.land = q.soft ? -2 : -1;
    } else if (leap && stand) { // ngempet: awak mudhun, dengkul mburi munggah, gemeter
      const c = ease(leap.t / (leap.T - UP) * 1.25), sh = S(leap.t * 1.7) * c; add({ by: 108 * c + sh * 3, bx: 46 * c, rear: 6 * c, head: -8 * c, ab: 10 * c + sh * 2, jw: 0.4 * c, wg: 0.2 * c, wf: sh * 8, aN: 34 * c, aF: 38 * c }); if (leap.t % 6 === 0) st.dust(e.x + 150, 3, 1);
    } else if (stand && f.w > 0.02) { // mlaku walang: telu napak, telu njangkah; mlaku-mandheg-mlaku
      const v = f.vx || 0, R = cul ? 74 : 62; f.gp = (f.gp || 0) + v / (K * z) / (4 * R); f.pz = ((f.pz ?? f.ph) + 1) % 74; f.step = f.pz < 56 ? 1.32 : 0.05;
      for (const [id, g] of [['n1', 0], ['f2', 0.06], ['n3', 0.03], ['f1', 0.5], ['n2', 0.55], ['f3', 0.53]]) { const u = (((f.gp + g) % 1) + 1) % 1, s = u < 0.5 ? [lerp(-1, 1, u * 2), 0, 0] : [lerp(1, -1, ease(u * 2 - 1)), -S((u - 0.5) * 2 * Math.PI), 1], r = id[1] === '3' ? 0.8 : 1, w = f.w; add(feet(id, s[0] * R * r * w, s[1] * (id[1] === '1' ? 58 : 40) * w, S((u - 0.5) * 6.2832) * 24 * s[2] * w)); }
      const g = f.gp * 12.566; add({ by: 16 + S(g) * 7, bx: S(g * 0.5) * 7, rear: S(g + 1) * 1.7, head: -S(g + 0.6) * 5, ab: S(g * 0.5 + 1) * 5, aN: S(st.idle * 0.21) * 13, aF: S(st.idle * 0.21 + 2) * 13 }, f.w);
      if (!f.rush && f.pz === 20 && Math.abs(e.x - st.x) > 800 && !M.length) { const far = Math.min(880, Math.abs(e.x - st.x) - 330); f.rush = { x0: X0, x1: X0 + to * far, z0: f.z, z1: f.z, t: 0, T: 24 + far / 80, hop: 170 + far * 0.32, soft: 1 }; } // mung yen adoh: mencolot sepisan
    }
    if (stand && !f.dead && !f.asleep && !M.length && !q && !(f.after > 0) && f.land == null) { // mandheg: ngukur jarak (ngeyog), ngresiki cakar, nggesek sikil mburi - gantian
      const w = 1 - ease(f.w * 1.6), n = 92, v = st.idle + f.ph * 5, k = v % n / n, b = S(Math.PI * k) ** 0.6 * w, j = Math.floor(v / n) % 3, a = k * 6.2832;
      if (j === 0) { const y = S(a * 2) * b; add({ bx: y * 40, by: Math.abs(y) * 14, rear: y * 3, head: -y * 10, ab: -y * 5, aN: -y * 20, aF: -y * 16 }); }
      else if (j === 1) { const y = S(a * 5) * b; add({ by: 12 * b, head: -13 * b + y * 5, rear: 4 * b, jw: (0.3 + 0.3 * S(a * 9)) * b, aN: 30 * b, aF: 16 * b }); arm('n1', [150 + y * 12, 520 + y * 40, 40 + y * 16], b); }
      else { const y = S(a * 6) * b; add({ by: 26 * b, rear: 5 * b, ab: y * 6, wg: 0.16 * b, wf: y * 9, head: 5 * b }); add(feet('n3', -46 * b + y * 26, -58 * b - y * 34, y * 14)); add(feet('f3', -20 * b - y * 20, -20 * b + y * 18, -y * 10)); }
    }
    if (e.clip === 'atk' && !f.dead) { const a = ease(T / 9) * (1 - ease((T - 46) / 14)); arm('n1', track(T - HIT, SWING), a); arm('f1', track(T - HIT - 7, SWING), a); if (T === HIT - 1) cutFx(0, 0.9); if (T === HIT + 6) cutFx(1, 0.75); }
    for (const m of claw) { m.at = st.T + m.T - m.t; if (m.t === m.T - 1) { cutFx(m.i % 2, m.both ? 1.35 : 1); if (m.both) cutFx(1, 1.35); (f.done ||= []).push(m); if (f.done.length > 6) f.done.shift(); } }
    if (!q && f.land < 0) { if (f.land === -1 && cul) { cutFx(0, 1.2); cutFx(1, 1.2); st.leaf(X0, f.z, 40, 20, (i) => { const a = i / 20 * 6.28; return [C(a) * 18, 12 + 18 * Math.random(), S(a) * 9]; }); st.gusts.push({ X: X0, z: f.z, y: 0, d: 0, t: 0, s: 1.2 }); } f.land = 0; }
    if (f.land != null && f.land >= 0 && !q && !f.dead) { const t = f.land++, d = Math.exp(-t / 8) * C(t * 0.36); if (stand) { add({ by: 112 * d, head: -12 * d, ab: -12 * d, wg: Math.max(0, 1 - t / 14) }); const w = 1 - ease((t - 8) / 12); if (!claw.length) { arm('n1', track(t + 1, SWING), w); arm('f1', track(t, SWING), w); } } if (t > 34) f.land = null; }
    const flung = e.clip === 'air' || e.clip === 'air2' || e.clip === 'crash', limp = flung ? 1 : e.clip === 'down' ? (T < 60 ? 0.85 : 0) : e.clip === 'dead' ? (T < 46 ? 1 : Math.exp(-(T - 46) / 16) + ((T % 23) < 4 ? 0.28 : 0)) : 0; // mlumah: sikil nggrayang, saya suwe nekuk
    if (limp > 0.03) { let i = 0; for (const id in LEGS) { const w = T * 0.46 + f.ph + i++ * 1.7; add(feet(id, S(w) * 88 * limp, C(w * 1.13) * 66 * limp, S(w * 0.9) * 40 * limp)); } add({ head: S(T * 0.31) * 8 * limp, wf: S(T * 0.9) * 16 * limp, aN: S(T * 0.4) * 24 * limp, aF: S(T * 0.4 + 2) * 24 * limp }); }
    f.lid = f.mad && !f.dead ? 'rage' : 'open';
    const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - (p.px || 0) * to, vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to; f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35); f.jig ||= {};
    for (const n in JIG) { const [gy, gx, lim] = JIG[n], s = f.jig[n] ||= [0, 0]; s[1] = (s[1] + (clamp(vy * gy + vx * gx, -lim, lim) - s[0]) * 0.15) * 0.78; s[0] += s[1]; p[n] = (p[n] || 0) + s[0]; }
  }
  window.ArcadeHopper = { build };
})();
