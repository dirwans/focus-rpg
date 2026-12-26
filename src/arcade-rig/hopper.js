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
  const LEG_IDS = Object.keys(LEGS);
  for (const l of Object.values(LEGS)) {
    const r = l.art = ART[l.n];
    l.h ||= r.h; l.a ||= r.a;
    l.l1 = Math.hypot(r.k[0] - r.h[0], r.k[1] - r.h[1]);
    l.l2 = Math.hypot(r.a[0] - r.k[0], r.a[1] - r.k[1]);
    l.sg = Math.sign((r.a[0] - r.h[0]) * (r.k[1] - r.h[1]) - (r.a[1] - r.h[1]) * (r.k[0] - r.h[0]));
    l.u1 = Math.atan2(r.k[1] - r.h[1], r.k[0] - r.h[0]); l.c1 = C(l.u1); l.s1 = S(l.u1);
    l.u2 = Math.atan2(r.a[1] - r.k[1], r.a[0] - r.k[0]); l.c2 = C(l.u2); l.s2 = S(l.u2);
    l.dx = r.a[0] - r.k[0]; l.dy = r.a[1] - r.k[1]; l.dl = Math.hypot(l.dx, l.dy);
  }
  const NK_DL = Math.hypot(-1, 0.12), AB_DL = Math.hypot(1, 0.3);
  const _pt = [0, 0];

  function solve(en, pose, X, Y, time) {
    const FL = 26, fl = pose.fl || 0, px = pose.px || 0, py = pose.py || 0, sx = pose.sx || 1, sq = pose.sq || 1;
    const bx = pose.bx || 0, by = pose.by || 0, drop = pose.drop || 0;
    const rotA = (pose.rot || 0) * D, cRot = C(rotA), sRot = S(rotA);
    const hasTum = !!pose.tum, tumA = hasTum ? pose.tum * D : 0, cTum = hasTum ? C(tumA) : 1, sTum = hasTum ? S(tumA) : 0;
    const rearA = (pose.rear || 0) * D, cRear = C(rearA), sRear = S(rearA);
    const headA = (pose.head || 0) * D, cHead = C(headA), sHead = S(headA);
    const abA = (pose.ab || 0) * D, cAb = C(abA), sAb = S(abA);
    const kSx = K * sx, kSq = K * sq, Ox = O[0], Oy = O[1], RPx = RP[0], RPy = RP[1], NKx = 222, NKy = 405, ABx = 520, ABy = 500;
    const outXY = (qx, qy, dst) => {
      const ax = (qx - Ox) * kSx + px, ay = (qy - Oy) * kSq + py;
      const rx = ax * cRot - ay * sRot, ry = ax * sRot + ay * cRot;
      let tx, ty;
      if (hasTum) { const dy = ry + MID; tx = rx * cTum - dy * sTum; ty = rx * sTum + dy * cTum - MID; }
      else { tx = rx; ty = ry; }
      let y = Y + ty + drop;
      if (fl) { const o = y - FL; if (o > -24) y -= fl * (o > 24 ? o * 0.88 : (o + 24) ** 2 / 96 * 0.88); }
      dst[0] = X + tx; dst[1] = y;
      return dst;
    };
    const maps = {}, J = {};
    maps.awak = (x, y) => {
      let qx = x, qy = y;
      if (abA) {
        const a = ease((((x - ABx) * 1 + (y - ABy) * 0.3) / AB_DL + 80) / 160);
        if (a) { const dx = qx - ABx, dy = qy - ABy, ang = abA * a, ca = C(ang), sa = S(ang); qx = ABx + dx * ca - dy * sa; qy = ABy + dx * sa + dy * ca; }
      }
      if (headA) {
        const w = ease((((x - NKx) * -1 + (y - NKy) * 0.12) / NK_DL + 26) / 52);
        if (w) { const dx = qx - NKx, dy = qy - NKy, ang = headA * w, ca = C(ang), sa = S(ang); qx = NKx + dx * ca - dy * sa; qy = NKy + dx * sa + dy * ca; }
      }
      const rx = qx - RPx, ry = qy - RPy;
      return outXY(RPx + rx * cRear - ry * sRear + bx, RPy + rx * sRear + ry * cRear + by, _pt);
    };
    const jw = pose.jw || 0;
    for (let mi = 0; mi < 2; mi++) {
      const id = mi ? 'mF' : 'mN', dx0 = mi ? -48 : 0, dy0 = mi ? 6 : 0, s = mi ? -0.8 : 1;
      const ja = jw * s * 34 * D, cJ = C(ja), sJ = S(ja);
      maps[id] = (x, y) => {
        const jx = x - 188, jy = y - 446;
        const hx = 188 + jx * cJ - jy * sJ + dx0 - NKx, hy = 446 + jx * sJ + jy * cJ + dy0 - NKy;
        const tx = NKx + hx * cHead - hy * sHead - RPx, ty = NKy + hx * sHead + hy * cHead - RPy;
        return outXY(RPx + tx * cRear - ty * sRear + bx, RPy + tx * sRear + ty * cRear + by, _pt);
      };
    }
    for (let ai = 0; ai < 2; ai++) {
      const id = ai ? 'aF' : 'aN', ax0 = ai ? 106 : 141, ay0 = ai ? 318 : 285, t0 = (ai ? -134 : -118) * D;
      const b = (-34 + (pose[id] || 0)) * D || 1e-4, st0 = S(t0), ct0 = C(t0), L = 265, invB = L / b;
      maps[id] = (x, y) => {
        const th = t0 + b * (x / 300), sth = S(th), cth = C(th), dy = y - 14;
        const hx = ax0 + invB * (sth - st0) - sth * dy - NKx, hy = ay0 - invB * (cth - ct0) + cth * dy - NKy;
        const tx = NKx + hx * cHead - hy * sHead - RPx, ty = NKy + hx * sHead + hy * cHead - RPy;
        return outXY(RPx + tx * cRear - ty * sRear + bx, RPy + tx * sRear + ty * cRear + by, _pt);
      };
    }
    const wg = pose.wg || 0, wf = pose.wf || 0, sU = lerp(0.75, 1.12, wg), sV = lerp(0.2, 1.15, wg);
    for (let wi = 0; wi < 2; wi++) {
      const id = wi ? 'wN' : 'wF', bx0 = wi ? 352 : 322, by0 = wi ? 262 : 232, off = wi ? 6 : -13;
      const a = (lerp(24, -52, wg) + off * wg + wf * (wi ? 1 : -1)) * D, cW = C(a), sW = S(a);
      maps[id] = (x, y) => {
        const u = x * sU, v = (y - 96) * sV;
        const tx = bx0 + u * cW - v * sW - RPx, ty = by0 + u * sW + v * cW - RPy;
        return outXY(RPx + tx * cRear - ty * sRear + bx, RPy + tx * sRear + ty * cRear + by, _pt);
      };
    }
    const cu = pose.cu || 0, loose = pose.loose || 0, pxK = px / K;
    for (let li = 0; li < LEG_IDS.length; li++) {
      const id = LEG_IDS[li], l = LEGS[id], r = l.art, b = clamp((pose[id + 'b'] || 0) + loose, 0, 1);
      const hrx = l.h[0] - RPx, hry = l.h[1] - RPy;
      const Hx = RPx + hrx * cRear - hry * sRear + bx, Hy = RPy + hrx * sRear + hry * cRear + by;
      const restX = lerp(l.a[0], l.h[0] - 40 + (l.n - 1) * 30, cu), restY = lerp(l.a[1], l.h[1] + 170, cu);
      const ox0 = pose[id + 'x'] || 0, oy0 = pose[id + 'y'] || 0;
      const gx = restX + ox0 - pxK, gy = restY + oy0;
      const frx = restX + ox0 - RPx, fry = restY + oy0 - RPy;
      const fx = RPx + frx * cRear - fry * sRear + bx, fy = RPy + frx * sRear + fry * cRear + by;
      const Ax = lerp(gx, fx, b), Ay = lerp(gy, fy, b);
      const dx = Ax - Hx, dy = Ay - Hy, d0 = Math.hypot(dx, dy), st = clamp(d0 / ((l.l1 + l.l2) * 0.99), 1, 1.13);
      const L1 = l.l1 * st, L2 = l.l2 * st, d = clamp(d0, Math.abs(L1 - L2) + 6, (L1 + L2) * 0.995), base = Math.atan2(dy, dx);
      const ka = base + l.sg * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const Nx = Hx + C(ka) * L1, Ny = Hy + S(ka) * L1, Fx = Hx + C(base) * d, Fy = Hy + S(base) * d;
      const a1 = ka - l.u1, cA1 = C(a1), sA1 = S(a1), cu1 = l.c1, su1 = l.s1, rhx = r.h[0], rhy = r.h[1];
      const a2 = Math.atan2(Fy - Ny, Fx - Nx) - l.u2, cA2 = C(a2), sA2 = S(a2), cu2 = l.c2, su2 = l.s2, rkx = r.k[0], rky = r.k[1];
      const wrap = Math.atan2(sA2, cA2), fa = -wrap * (1 - b * 0.75) + (pose[id + 'a'] || 0) * D;
      const ldx = l.dx, ldy = l.dy, ldl = l.dl, rax = r.a[0], ray = r.a[1];
      maps[id + 'f'] = (x, y) => {
        const dx1 = x - rhx, dy1 = y - rhy, e = (dx1 * cu1 + dy1 * su1) * st, v = -dx1 * su1 + dy1 * cu1;
        const px1 = e * cu1 - v * su1, py1 = e * su1 + v * cu1;
        return outXY(Hx + px1 * cA1 - py1 * sA1, Hy + px1 * sA1 + py1 * cA1, _pt);
      };
      maps[id + 's'] = (x, y) => {
        const dx2 = x - rkx, dy2 = y - rky, e = (dx2 * cu2 + dy2 * su2) * st, v = -dx2 * su2 + dy2 * cu2;
        const px2 = e * cu2 - v * su2, py2 = e * su2 + v * cu2;
        let mx = Nx + px2 * cA2 - py2 * sA2, my = Ny + px2 * sA2 + py2 * cA2;
        const w = ease((((x - rax) * ldx + (y - ray) * ldy) / ldl + 13) / 26);
        if (w) { const fx1 = mx - Fx, fy1 = my - Fy, faw = fa * w, cf = C(faw), sf = S(faw); mx = Fx + fx1 * cf - fy1 * sf; my = Fy + fx1 * sf + fy1 * cf; }
        return outXY(mx, my, _pt);
      };
      J[id] = [outXY(Hx, Hy, [0, 0]), outXY(Nx, Ny, [0, 0]), outXY(Fx, Fy, [0, 0])];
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
    const im = new Image(); const src = BASE + '.webp'; im.src = window.optAsset?.(src) ?? src; const [at] = await Promise.all([fetch(window.optAsset?.(BASE + '.json') ?? BASE + '.json').then((r) => r.json()), im.decode()]);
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

    const addFoot = (p, n, x, y, a = 0) => { p[n + 'x'] = (p[n + 'x'] || 0) + x; p[n + 'y'] = (p[n + 'y'] || 0) + y; p[n + 'a'] = (p[n + 'a'] || 0) + a; };
    const setArm = (p, id, g, w) => { const a = LEGS[id].a; p[id + 'b'] = w; p[id + 'x'] = lerp(p[id + 'x'] || 0, g[0] - a[0] - (id === 'f1' ? 46 : 0), w); p[id + 'y'] = lerp(p[id + 'y'] || 0, g[1] - a[1], w); p[id + 'a'] = lerp(p[id + 'a'] || 0, g[2], w); };
    const _trk = [0, 0, 0];
    const trackInto = (u, K0, out) => {
      if (u <= K0[0][0]) { out[0] = K0[0][1]; out[1] = K0[0][2]; out[2] = K0[0][3]; return out; }
      for (let i = 1; i < K0.length; i++) if (u <= K0[i][0]) {
        const a = K0[i - 1], b = K0[i], t = (u - a[0]) / (b[0] - a[0]), e = i === 3 || i === 2 ? t : ease(t);
        out[0] = lerp(a[1], b[1], e); out[1] = lerp(a[2], b[2], e); out[2] = lerp(a[3], b[3], e); return out;
      }
      const last = K0[K0.length - 1]; out[0] = last[1]; out[1] = last[2]; out[2] = last[3]; return out;
    };
    const _claws = [];
    const _LEG_ORDER = ['f3', 'f2', 'f1', 'n3', 'n2', 'n1'];
    const _GAIT = [['n1', 0, 1, 58], ['f2', 0.06, 1, 40], ['n3', 0.03, 0.8, 40], ['f1', 0.5, 1, 58], ['n2', 0.55, 1, 40], ['f3', 0.53, 0.8, 40]];
  function act(st, f) {
    const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), T = e.t, z = f.size, stand = !e.clip && !e.air && !e.down; f.drama = 0;
    const arm = (id, g, w) => setArm(p, id, g, w);
    const cutFx = (flip, big = 1) => { st.slashes.push({ X: X0 + to * (270 * z - (p.px || 0) * z), z: f.z, y: 330 * z, d: to, t: 0, s: z * 1.15 * big, flip }); };
    if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; f.alt = false; st.say('HOPPER ENRAGED!', 'Five claw strikes'); }
    let hasM = false, leap = null; _claws.length = 0;
    if (!f.dead) {
      const mks = st.marks;
      for (let i = 0; i < mks.length; i++) {
        const m = mks[i]; if (m.f !== f) continue; hasM = true;
        if (m.claw) _claws.push(m);
        if (!leap && m.leap && m.t >= 0 && m.t < m.T - UP) leap = m;
      }
    }
    const q = f.rush; p.rot = f.dead ? p.rot : 0;
    if (f.dead) f.guard = 0;
    else if (f.asleep) { p.by = (p.by || 0) + 62; p.head = (p.head || 0) - 10; p.ab = (p.ab || 0) - 6; p.aN = (p.aN || 0) - 26; p.aF = (p.aF || 0) - 30; }
    else if (_claws.length || f.after > 0) { // 1. ngadeg medeni, 2. cakar gantian + awak nyusul, 3. narik bali
      const n = _claws[0], t = n ? n.t : 99, a = ease(t / 12), lunge = n && n.i === 0 ? ease((n.t - n.T + 11) / 11) : 1, hold = a * (1 - lunge), sh = S(t * 1.9) * hold, sw = S((t - 10) * 0.2) * hold; f.after = n ? 12 : f.after - 1; const out = n ? 1 : f.after / 12;
      p.rear = (p.rear || 0) + 27 * hold + sw * 7 + 5 * lunge * out;
      p.bx = (p.bx || 0) + 26 * hold + sw * 40;
      p.by = (p.by || 0) - 10 * hold + Math.abs(sw) * 26 + 14 * lunge * out;
      p.head = (p.head || 0) - 16 * hold + sh * 2 - sw * 11;
      p.ab = (p.ab || 0) + 12 * hold + sh * 3 - sw * 7;
      p.jw = (p.jw || 0) + hold * (0.75 + 0.25 * S(t * 0.7)) + lunge * out * 0.8;
      p.wg = (p.wg || 0) + hold; p.wf = (p.wf || 0) + sh * 9;
      p.aN = (p.aN || 0) - 22 * hold; p.aF = (p.aF || 0) - 26 * hold;
      p.py = 0; p.sq = 1;
      if (hold > 0.5) f.drama = 0.75;
      if (n && n.i === 0 && t === 14) { st.shake = Math.max(st.shake, 9); st.gusts.push({ X: X0 + to * 120 * z, z: f.z, y: 420 * z, d: to, t: 0, s: z * 0.9 }); st.leaf(X0 - to * 160 * z, f.z + 30, 60 * z, 8, (i) => [(i % 2 ? 1 : -1) * (12 + 12 * Math.random()), 6 + 8 * Math.random(), 4 + Math.random() * 6]); }
      const near = (o) => {
        let b = 99;
        for (let i = 0; i < _claws.length; i++) { const m = _claws[i]; if ((m.i % 2 === (o ? 1 : 0)) || m.both) { const u = st.T - m.at; if (Math.abs(u) < Math.abs(b)) b = u; } }
        if (f.done) for (let i = 0; i < f.done.length; i++) { const m = f.done[i]; if ((m.i % 2 === (o ? 1 : 0)) || m.both) { const u = st.T - m.at; if (Math.abs(u) < Math.abs(b)) b = u; } }
        return b;
      };
      for (let o = 0; o < 2; o++) {
        const u = near(o), fan = S((t - 10) * 0.2 + (o ? 2.2 : 0.4)) * hold;
        const g = Math.abs(u) < 16 ? trackInto(u, SWING, _trk) : COCK;
        const sx = g[0] + hold * (o ? -150 : -60) + sh * 9 - fan * 62;
        const sy = g[1] - hold * (o ? 10 : 130) + fan * 54;
        const sa = g[2] - hold * 30 - fan * 26;
        arm(o ? 'f1' : 'n1', [sx, sy, sa], n ? a : out);
      }
      if (hold > 0.3 && _claws.length) {
        let u = Infinity; for (let i = 0; i < _claws.length; i++) { const d = Math.abs(_claws[i].T - _claws[i].t); if (d < u) u = d; }
        for (let o = 0; o < 2; o++) { const v = Math.max(0, S((t - 10) * 0.2 + (o ? 3.14 : 0))) * hold; addFoot(p, o ? 'f2' : 'n2', -34 * v, -46 * v, 14 * v); }
        if (n && lunge >= 1) { const j = Math.exp(-u * 0.35); p.bx = (p.bx || 0) - 34 * j; p.rear = (p.rear || 0) - 5 * j; p.head = (p.head || 0) - 7 * j; }
      } else if (n && lunge >= 1) {
        let u = Infinity; for (let i = 0; i < _claws.length; i++) { const d = Math.abs(_claws[i].T - _claws[i].t); if (d < u) u = d; }
        const j = Math.exp(-u * 0.35); p.bx = (p.bx || 0) - 34 * j; p.rear = (p.rear || 0) - 5 * j; p.head = (p.head || 0) - 7 * j;
      }
    } else if (q && q.hop) { // njejak nganggo sikil mburi -> mabur swiwi mbukak -> nyamber mudhun
      const k = clamp(q.t / q.T, 0, 1), push = 1 - ease((k - 0.3) / 0.4), fold = ease((k - 0.55) / 0.35), ck = st.T - (f.landAt || 0); p.loose = 1; f.landAt = st.T + (q.T - q.t);
      p.rear = (p.rear || 0) + lerp(24, -16, ease(k)); p.wg = (p.wg || 0) + ease(k * 5) * (q.soft ? 0.7 : 1); p.wf = (p.wf || 0) + S(q.t * 1.7) * 13; p.jw = (p.jw || 0) + 0.8 * fold; p.ab = (p.ab || 0) + lerp(16, -12, k); p.head = (p.head || 0) + lerp(-8, 6, k);
      const fx3 = lerp(330, 60, fold) * (0.35 + 0.65 * push), fy3 = lerp(250, -40, fold) * (0.35 + 0.65 * push), fa3 = 40 * push;
      addFoot(p, 'n3', fx3, fy3, fa3); addFoot(p, 'f3', fx3, fy3, fa3);
      addFoot(p, 'n2', 90 * (1 - fold), -60, 20); addFoot(p, 'f2', 90 * (1 - fold), -60, 20);
      arm('n1', trackInto(ck - 1, SWING, _trk), 1); arm('f1', trackInto(ck - 2, SWING, _trk), 1);
      if (k < 0.7 && q.t % 3 === 0) st.leaf(X0, f.z, -(p.py || 0) * z + 160, 1, () => [-to * 5, -2, Math.random() * 6 - 3]);
      f.land = q.soft ? -2 : -1;
    } else if (leap && stand) { // ngempet: awak mudhun, dengkul mburi munggah, gemeter
      const c = ease(leap.t / (leap.T - UP) * 1.25), sh = S(leap.t * 1.7) * c;
      p.by = (p.by || 0) + 108 * c + sh * 3; p.bx = (p.bx || 0) + 46 * c; p.rear = (p.rear || 0) + 6 * c; p.head = (p.head || 0) - 8 * c; p.ab = (p.ab || 0) + 10 * c + sh * 2; p.jw = (p.jw || 0) + 0.4 * c; p.wg = (p.wg || 0) + 0.2 * c; p.wf = (p.wf || 0) + sh * 8; p.aN = (p.aN || 0) + 34 * c; p.aF = (p.aF || 0) + 38 * c;
      if (leap.t % 6 === 0) st.dust(e.x + 150, 3, 1);
    } else if (stand && f.w > 0.02) { // mlaku walang: telu napak, telu njangkah; mlaku-mandheg-mlaku
      const v = f.vx || 0, R = cul ? 74 : 62, w = f.w; f.gp = (f.gp || 0) + v / (K * z) / (4 * R); f.pz = ((f.pz ?? f.ph) + 1) % 74; f.step = f.pz < 56 ? 1.32 : 0.05;
      for (let i = 0; i < 6; i++) {
        const gt = _GAIT[i], id = gt[0], u = (((f.gp + gt[1]) % 1) + 1) % 1, r = gt[2], lift = gt[3];
        let sx, sy, sa;
        if (u < 0.5) { sx = lerp(-1, 1, u * 2); sy = 0; sa = 0; }
        else { sx = lerp(1, -1, ease(u * 2 - 1)); sy = -S((u - 0.5) * 2 * Math.PI); sa = S((u - 0.5) * 6.2832) * 24; }
        addFoot(p, id, sx * R * r * w, sy * lift * w, sa * w);
      }
      const g = f.gp * 12.566;
      p.by = (p.by || 0) + (16 + S(g) * 7) * w; p.bx = (p.bx || 0) + S(g * 0.5) * 7 * w; p.rear = (p.rear || 0) + S(g + 1) * 1.7 * w; p.head = (p.head || 0) - S(g + 0.6) * 5 * w; p.ab = (p.ab || 0) + S(g * 0.5 + 1) * 5 * w; p.aN = (p.aN || 0) + S(st.idle * 0.21) * 13 * w; p.aF = (p.aF || 0) + S(st.idle * 0.21 + 2) * 13 * w;
      if (!f.rush && f.pz === 20 && Math.abs(e.x - st.x) > 800 && !hasM) { const far = Math.min(880, Math.abs(e.x - st.x) - 330); f.rush = { x0: X0, x1: X0 + to * far, z0: f.z, z1: f.z, t: 0, T: 24 + far / 80, hop: 170 + far * 0.32, soft: 1 }; }
    }
    if (stand && !f.dead && !f.asleep && !hasM && !q && !(f.after > 0) && f.land == null) { // mandheg: ngukur jarak (ngeyog), ngresiki cakar, nggesek sikil mburi - gantian
      const w = 1 - ease(f.w * 1.6), n = 92, v = st.idle + f.ph * 5, k = v % n / n, b = S(Math.PI * k) ** 0.6 * w, j = Math.floor(v / n) % 3, a = k * 6.2832;
      if (j === 0) { const y = S(a * 2) * b; p.bx = (p.bx || 0) + y * 40; p.by = (p.by || 0) + Math.abs(y) * 14; p.rear = (p.rear || 0) + y * 3; p.head = (p.head || 0) - y * 10; p.ab = (p.ab || 0) - y * 5; p.aN = (p.aN || 0) - y * 20; p.aF = (p.aF || 0) - y * 16; }
      else if (j === 1) { const y = S(a * 5) * b; p.by = (p.by || 0) + 12 * b; p.head = (p.head || 0) - 13 * b + y * 5; p.rear = (p.rear || 0) + 4 * b; p.jw = (p.jw || 0) + (0.3 + 0.3 * S(a * 9)) * b; p.aN = (p.aN || 0) + 30 * b; p.aF = (p.aF || 0) + 16 * b; _trk[0] = 150 + y * 12; _trk[1] = 520 + y * 40; _trk[2] = 40 + y * 16; arm('n1', _trk, b); }
      else { const y = S(a * 6) * b; p.by = (p.by || 0) + 26 * b; p.rear = (p.rear || 0) + 5 * b; p.ab = (p.ab || 0) + y * 6; p.wg = (p.wg || 0) + 0.16 * b; p.wf = (p.wf || 0) + y * 9; p.head = (p.head || 0) + 5 * b; addFoot(p, 'n3', -46 * b + y * 26, -58 * b - y * 34, y * 14); addFoot(p, 'f3', -20 * b - y * 20, -20 * b + y * 18, -y * 10); }
    }
    if (e.clip === 'atk' && !f.dead) { const a = ease(T / 9) * (1 - ease((T - 46) / 14)); arm('n1', trackInto(T - HIT, SWING, _trk), a); arm('f1', trackInto(T - HIT - 7, SWING, _trk), a); if (T === HIT - 1) cutFx(0, 0.9); if (T === HIT + 6) cutFx(1, 0.75); }
    for (let i = 0; i < _claws.length; i++) { const m = _claws[i]; m.at = st.T + m.T - m.t; if (m.t === m.T - 1) { cutFx(m.i % 2, m.both ? 1.35 : 1); if (m.both) cutFx(1, 1.35); (f.done ||= []).push(m); if (f.done.length > 6) f.done.shift(); } }
    if (!q && f.land < 0) { if (f.land === -1 && cul) { cutFx(0, 1.2); cutFx(1, 1.2); st.leaf(X0, f.z, 40, 20, (i) => { const a = i / 20 * 6.28; return [C(a) * 18, 12 + 18 * Math.random(), S(a) * 9]; }); st.gusts.push({ X: X0, z: f.z, y: 0, d: 0, t: 0, s: 1.2 }); } f.land = 0; }
    if (f.land != null && f.land >= 0 && !q && !f.dead) { const t = f.land++, d = Math.exp(-t / 8) * C(t * 0.36); if (stand) { p.by = (p.by || 0) + 112 * d; p.head = (p.head || 0) - 12 * d; p.ab = (p.ab || 0) - 12 * d; p.wg = (p.wg || 0) + Math.max(0, 1 - t / 14); const w = 1 - ease((t - 8) / 12); if (!_claws.length) { arm('n1', trackInto(t + 1, SWING, _trk), w); arm('f1', trackInto(t, SWING, _trk), w); } } if (t > 34) f.land = null; }
    const cl = e.clip, flung = cl === 'air' || cl === 'air2' || cl === 'crash', limp = flung ? 1 : cl === 'down' ? (T < 60 ? 0.85 : 0) : cl === 'dead' ? (T < 46 ? 1 : Math.exp(-(T - 46) / 16) + ((T % 23) < 4 ? 0.28 : 0)) : 0; // mlumah: sikil nggrayang, saya suwe nekuk
    if (limp > 0.03) {
      for (let i = 0; i < 6; i++) { const w = T * 0.46 + f.ph + i * 1.7; addFoot(p, _LEG_ORDER[i], S(w) * 88 * limp, C(w * 1.13) * 66 * limp, S(w * 0.9) * 40 * limp); }
      p.head = (p.head || 0) + S(T * 0.31) * 8 * limp; p.wf = (p.wf || 0) + S(T * 0.9) * 16 * limp; p.aN = (p.aN || 0) + S(T * 0.4) * 24 * limp; p.aF = (p.aF || 0) + S(T * 0.4 + 2) * 24 * limp;
    }
    f.lid = f.mad && !f.dead ? 'rage' : 'open';
    const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - (p.px || 0) * to, vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to; f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35);
    const jig = f.jig ||= { aN: [0, 0], aF: [0, 0], ab: [0, 0] };
    let s;
    s = jig.aN; s[1] = (s[1] + (clamp(vy * -1.1 + vx * 1.5, -60, 60) - s[0]) * 0.15) * 0.78; s[0] += s[1]; p.aN = (p.aN || 0) + s[0];
    s = jig.aF; s[1] = (s[1] + (clamp(vy * -1.2 + vx * 1.4, -60, 60) - s[0]) * 0.15) * 0.78; s[0] += s[1]; p.aF = (p.aF || 0) + s[0];
    s = jig.ab; s[1] = (s[1] + (clamp(vy * -0.22 + vx * 0.12, -13, 13) - s[0]) * 0.15) * 0.78; s[0] += s[1]; p.ab = (p.ab || 0) + s[0];
  }
  window.ArcadeHopper = { build };
})();
