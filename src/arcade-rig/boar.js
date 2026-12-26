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
  const LEG_IDS = Object.keys(LEGS);
  for (const l of Object.values(LEGS)) {
    const r = l.art = ART[l.n];
    l.h ||= r.h; l.a ||= r.a;
    l.l1 = Math.hypot(r.k[0] - r.h[0], r.k[1] - r.h[1]);
    l.l2 = Math.hypot(r.a[0] - r.k[0], r.a[1] - r.k[1]);
    l.sg = Math.sign((r.a[0] - r.h[0]) * (r.k[1] - r.h[1]) - (r.a[1] - r.h[1]) * (r.k[0] - r.h[0]));
    l.u1 = Math.atan2(r.k[1] - r.h[1], r.k[0] - r.h[0]);
    l.u2 = Math.atan2(r.a[1] - r.k[1], r.a[0] - r.k[0]);
    l.kdx = r.a[0] - r.h[0]; l.kdy = r.a[1] - r.h[1]; l.kdl = Math.hypot(l.kdx, l.kdy);
  }
  const CH_DL = Math.hypot(-1, 0.1), TL_DL = Math.hypot(1, 0.35), HD_DL = Math.hypot(-1, -0.12);
  const _pt = [0, 0];

  function solve(en, pose, X, Y) {
    const FL = 26, fl = pose.fl || 0, px = pose.px || 0, py = pose.py || 0, sx = pose.sx || 1, sq = pose.sq || 1;
    const bx = pose.bx || 0, by = pose.by || 0, drop = pose.drop || 0;
    const rotA = (pose.rot || 0) * D, cRot = C(rotA), sRot = S(rotA);
    const hasTum = !!pose.tum, tumA = hasTum ? pose.tum * D : 0, cTum = hasTum ? C(tumA) : 1, sTum = hasTum ? S(tumA) : 0;
    const rearA = (pose.rear || 0) * D, cRear = C(rearA), sRear = S(rearA);
    const chA = (pose.ch || 0) * D, ruA = -(pose.ru || 0) * D;
    const headA = (pose.head || 0) * D, cHead = C(headA), sHead = S(headA);
    const hx = pose.hx || 0, jw = pose.jw || 0, mn = pose.mn || 0, be = pose.be || 0, ab = pose.ab || 0, up = pose.up || 0;
    const tlA = (pose.tl || 0) * D;
    const kSx = K * sx, kSq = K * sq, Ox = O[0], Oy = O[1], HPx = HP[0], HPy = HP[1], NKx = NK[0], NKy = NK[1], CHx = CH[0], CHy = CH[1], JHx = JH[0], JHy = JH[1], TLx = TL[0], TLy = TL[1];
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
    const bendXY = (qx, qy, dst) => {
      let x = qx, y = qy;
      const w = chA ? ease((((qx - CHx) * -1 + (qy - CHy) * 0.1) / CH_DL + 70) / 140) : 0;
      const u = ruA ? ease(((qx - CHx) + 70) / 140) : 0;
      if (w) { const dx = x - CHx, dy = y - CHy, a = chA * w, ca = C(a), sa = S(a); x = CHx + dx * ca - dy * sa; y = CHy + dx * sa + dy * ca; }
      if (u) { const dx = x - CHx, dy = y - CHy, a = ruA * u, ca = C(a), sa = S(a); x = CHx + dx * ca - dy * sa; y = CHy + dx * sa + dy * ca; }
      dst[0] = x; dst[1] = y;
    };
    const bT = (x, y, dst) => {
      bendXY(x, y, dst);
      const rx = dst[0] - HPx, ry = dst[1] - HPy;
      dst[0] = HPx + rx * cRear - ry * sRear + bx;
      dst[1] = HPy + rx * sRear + ry * cRear + by;
    };
    const head0XY = (x, y, dst) => {
      const dx = x + hx - NKx, dy = y - NKy;
      bT(NKx + dx * cHead - dy * sHead, NKy + dx * sHead + dy * cHead, dst);
    };
    let hy = 0;
    if (!hasTum && (pose.loose || 0) <= 0.5) {
      const t0 = [0, 0], t1 = [0, 0];
      head0XY(98, 290, t0); head0XY(48, 282, t1);
      hy = -Math.max(0, Math.max(t0[1], t1[1]) - 334 - jw * 4);
    }
    const maps = {}, J = {}, _t = [0, 0];
    maps.body = (x, y) => {
      const top = clamp((118 - y) / 90, 0, 1) ** 1.4, low = clamp((y - 236) / 60, 0, 1);
      const bdx = (x - 215) / 90, bdy = (y - 225) / 50, belly = Math.exp(-(bdx * bdx + bdy * bdy));
      let qx = x + top * mn + low * be * (x < 210 ? 1 : 0.3);
      let qy = y + belly * ab - top * up * 0.4;
      if (tlA && x > 326 && y > 196) {
        const t = ease((((x - TLx) + (y - TLy) * 0.35) / TL_DL + 9) / 18);
        if (t) { const dx = qx - TLx, dy = qy - TLy, a = tlA * t, ca = C(a), sa = S(a); qx = TLx + dx * ca - dy * sa; qy = TLy + dx * sa + dy * ca; }
      }
      const w = ease((((x - 128) * -1 + (y - 178) * -0.12) / HD_DL + 46) / 92);
      if (w && (hx || headA)) {
        const dx = qx + hx * w - NKx, dy = qy - NKy, a = headA * w * 0.82, ca = C(a), sa = S(a);
        qx = NKx + dx * ca - dy * sa; qy = NKy + dx * sa + dy * ca;
      }
      bT(qx, qy, _t);
      return outXY(_t[0], _t[1] + hy * w, _pt);
    };
    maps.head = (x, y) => { head0XY(x, y, _t); return outXY(_t[0], _t[1] + hy, _pt); };
    const jawA = -jw * 30 * D, cJaw = C(jawA), sJaw = S(jawA), jOff = -4 * (1 - jw);
    maps.jaw = (x, y) => {
      const dx = x - JHx, dy = y + jOff - JHy;
      head0XY(JHx + dx * cJaw - dy * sJaw, JHy + dx * sJaw + dy * cJaw, _t);
      return outXY(_t[0], _t[1] + hy, _pt);
    };
    maps.maw = (x, y) => {
      const ax = 50 + x, ay = 272 - ((x / 92) ** 2) * 16, v = y / 30;
      const dx = ax + 2 - JHx, dy = ay + 8 - JHy;
      const bx0 = JHx + dx * cJaw - dy * sJaw, by0 = JHy + dx * sJaw + dy * cJaw;
      head0XY(lerp(ax, bx0, v), lerp(ay - 4, by0, v), _t);
      return outXY(_t[0], _t[1] + hy, _pt);
    };
    const cu = pose.cu || 0, loose = pose.loose || 0, pxK = px / K;
    for (let li = 0; li < LEG_IDS.length; li++) {
      const id = LEG_IDS[li], l = LEGS[id], r = l.art, b = clamp((pose[id + 'b'] || 0) + loose, 0, 1);
      const hTmp = [0, 0], fTmp = [0, 0];
      bT(l.h[0], l.h[1], hTmp); const Hx = hTmp[0], Hy = hTmp[1];
      const restX = lerp(l.a[0], l.h[0] - 22, cu), restY = lerp(l.a[1], l.h[1] + 62, cu);
      const ox0 = pose[id + 'x'] || 0, oy0 = pose[id + 'y'] || 0;
      const gx = restX + ox0 - pxK, gy = restY + oy0;
      bT(restX + ox0, restY + oy0, fTmp);
      const Ax = lerp(gx, fTmp[0], b), Ay = lerp(gy, fTmp[1], b);
      const dx = Ax - Hx, dy = Ay - Hy, d0 = Math.hypot(dx, dy), st = clamp(d0 / ((l.l1 + l.l2) * 0.985), 1, 1.12);
      const L1 = l.l1 * st, L2 = l.l2 * st, d = clamp(d0, Math.abs(L1 - L2) + 26, (L1 + L2) * 0.995), base = Math.atan2(dy, dx);
      const ka = base + l.sg * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const Nx = Hx + C(ka) * L1, Ny = Hy + S(ka) * L1, Fx = Hx + C(base) * d, Fy = Hy + S(base) * d;
      const d1 = ka - l.u1, a1 = Math.atan2(S(d1), C(d1)), cA1 = C(a1), sA1 = S(a1);
      const d2 = Math.atan2(Fy - Ny, Fx - Nx) - l.u2 - a1, a2 = a1 + Math.atan2(S(d2), C(d2)), cA2 = C(a2), sA2 = S(a2);
      const fa = a2 * b * 0.7 + (pose[id + 'a'] || 0) * D, cFa = C(fa), sFa = S(fa);
      const rhx = r.h[0], rhy = r.h[1], rkx = r.k[0], rky = r.k[1], rax = r.a[0], ray = r.a[1], kdx = l.kdx, kdy = l.kdy, kdl = l.kdl;
      maps[id] = (x, y) => {
        const w1 = ease((((x - rkx) * kdx + (y - rky) * kdy) / kdl + 20) / 40);
        const w2 = ease(((y - ray) + 11) / 22);
        const pdx = x - rhx, pdy = y - rhy, Px = Hx + pdx * cA1 - pdy * sA1, Py = Hy + pdx * sA1 + pdy * cA1;
        let qx = Px, qy = Py;
        if (w1) { const qdx = x - rkx, qdy = y - rky, Sx = Nx + qdx * cA2 - qdy * sA2, Sy = Ny + qdx * sA2 + qdy * cA2; qx = lerp(Px, Sx, w1); qy = lerp(Py, Sy, w1); }
        if (w2) { const fdx = x - rax, fdy = y - ray, Sx = Fx + fdx * cFa - fdy * sFa, Sy = Fy + fdx * sFa + fdy * cFa; qx = lerp(qx, Sx, w2); qy = lerp(qy, Sy, w2); }
        return outXY(qx, qy, _pt);
      };
      J[id] = [outXY(Hx, Hy, [0, 0]), outXY(Nx, Ny, [0, 0]), outXY(Fx, Fy, [0, 0])];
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
    const im = new Image(); const src = BASE + '.webp'; im.src = window.optAsset?.(src) ?? src; const [at] = await Promise.all([fetch(window.optAsset?.(BASE + '.json') ?? BASE + '.json').then((r) => r.json()), im.decode()]), cut = {};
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

  const addFoot = (p, n, x, y, a = 0) => { p[n + 'x'] = (p[n + 'x'] || 0) + x; p[n + 'y'] = (p[n + 'y'] || 0) + y; p[n + 'a'] = (p[n + 'a'] || 0) + a; };
  const _GAIT = [['nf', 0], ['fh', 0.06], ['ff', 0.5], ['nh', 0.56]];
  const _LEG_ORDER = ['fh', 'ff', 'nh', 'nf'];
  function addGallop(p, g, k) {
    const a = g * 6.2832;
    p.by = (p.by || 0) + (-12 * k * Math.max(0, S(a + 0.6)) + 6) * k;
    p.rear = (p.rear || 0) + S(a) * 6.5 * k * k;
    p.ch = (p.ch || 0) + S(a + 1.1) * 8 * k * k;
    p.ru = (p.ru || 0) + S(a + 0.4) * 9 * k * k;
    p.head = (p.head || 0) + (-17 * k - S(a + 0.5) * 7 * k) * k;
    p.jw = (p.jw || 0) + 0.45 * k * k;
    p.up = (p.up || 0) + 6 * k * k;
    p.tl = (p.tl || 0) + S(a * 2) * 22 * k;
    for (let i = 0; i < 4; i++) {
      const id = i === 0 ? 'nf' : i === 1 ? 'ff' : i === 2 ? 'nh' : 'fh';
      const off = i === 0 ? 0 : i === 1 ? 0.1 : i === 2 ? 0.48 : 0.58;
      const u = (((g + off) % 1) + 1) % 1;
      let lx, ly, lr;
      if (u < 0.4) { lx = lerp(-46, 44, u / 0.4); ly = 0; lr = u > 0.26 ? (u - 0.26) * 220 : 0; }
      else { const e = (u - 0.4) / 0.6; lx = lerp(44, -46, ease(e)); ly = -S(e * Math.PI) * 40; lr = lerp(34, -20, e); }
      addFoot(p, id, lx * k * k, ly * k * k, lr * k * k);
    }
  }
  function act(st, f) {
    const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), T = e.t, z = f.size, stand = !e.clip && !e.air && !e.down && !f.dead; let lid = 'open'; f.drama = 0;
    const clods = (n, back = 1) => st.leaf(X0 - to * 120 * z, f.z, 14, n, () => [-to * (8 + 12 * Math.random()) * back, 8 + 12 * Math.random(), Math.random() * 6 - 3]);
    if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; f.alt = false; st.say('BOAR ENRAGED!', 'Charges back and forth'); }
    if (f.again && st.T >= f.again.at) { if (!f.dead && !f.rush) f.rush = f.again; f.again = null; }
    let hasM = false, slam = null;
    if (!f.dead) {
      const mks = st.marks;
      for (let i = 0; i < mks.length; i++) { const m = mks[i]; if (m.f !== f) continue; hasM = true; if (!slam && m.slam) slam = m; }
    }
    const q = f.rush; if (!f.dead && stand) { p.rot = 0; p.py = 0; p.sq = 1; p.sx = 1; }
    if (f.asleep) {
      lid = 'shut';
      p.by = (p.by || 0) + 36 + S(st.idle * 0.05) * 1.6; p.head = (p.head || 0) - 13; p.ch = (p.ch || 0) - 3; p.sq = 0; p.ab = (p.ab || 0) + S(st.idle * 0.05) * 4;
      addFoot(p, 'nf', -40, 4, 12); addFoot(p, 'ff', -38, 10, 12); addFoot(p, 'nh', 16, 14, 0); addFoot(p, 'fh', 14, 12, 0);
    } else if (q) {
      if (q.t <= 0) { // nyakar lemah, endhas mudhun, ngempet
        const L = q.t0 || 64, c = ease((q.t + L) / 14), w = q.t * 0.3, s = S(w); f.drama = cul && q.t > -52 && q.t < -14 ? 0.55 : 0;
        p.by = (p.by || 0) + 13 * c; p.bx = (p.bx || 0) + 9 * c; p.rear = (p.rear || 0) - 5 * c; p.ch = (p.ch || 0) - 6 * c; p.ru = (p.ru || 0) - 4 * c;
        p.head = (p.head || 0) + (-24 + S(q.t * 1.7) * 1.6) * c; p.jw = (p.jw || 0) + (0.35 + 0.15 * S(q.t * 0.5)) * c; p.up = (p.up || 0) + 7 * c; p.tl = (p.tl || 0) + S(q.t * 0.8) * 24 * c;
        addFoot(p, 'nf', (C(w) * 30 - 6) * c, -Math.max(0, s) * 26 * c, Math.max(0, s) * 30 * c);
        if (s < -0.2 && q.t % 2 === 0) { st.dust(e.x + 60, 3, 1); if (q.t % 6 === 0) clods(2); }
        if (q.t === -30) { st.shake = Math.max(st.shake, 8); st.gusts.push({ X: X0 + to * 230 * z, z: f.z, y: 130 * z, d: to, t: 0, s: 0.7 * z }); }
        if (q.t === -30 || q.t === -26) st.leaf(X0 + to * 250 * z, f.z, 90, 5, () => [to * (12 + 10 * Math.random()), 2 + 4 * Math.random(), Math.random() * 6 - 3]);
      } else { // nyruduk; pungkasane nyundhang munggah
        const k = clamp(q.t / q.T, 0, 1), n = ease((k - 0.78) / 0.22), g1 = 1 - n * 0.6; f.gp = (f.gp || 0) + 0.074;
        addGallop(p, f.gp, g1);
        p.head = (p.head || 0) + 44 * n; p.ch = (p.ch || 0) + 9 * n; p.rear = (p.rear || 0) + 9 * n; p.jw = (p.jw || 0) + 0.5 * n;
        if (q.t % 2 === 0) clods(2); if (q.t % 5 === 0) st.shake = Math.max(st.shake, 5); f.land = -1; f.hot = to;
      }
    } else if (slam) { // ngadeg nganggo sikil mburi, terus nggebrug sikil ngarep
      const u = slam.t - slam.T, a = ease((u + 34) / 20), b = ease((u + 7) / 7), sh = S(u * 1.4) * a * (1 - b), k = a * (1 - b); f.drama = 0.7 * k; f.land = -3;
      p.rear = (p.rear || 0) + 41 * k - 7 * b; p.bx = (p.bx || 0) + 10 * k - 10 * b; p.by = (p.by || 0) - 4 * k + 12 * b;
      p.ch = (p.ch || 0) + 9 * k - 8 * b; p.ru = (p.ru || 0) + 5 * k; p.head = (p.head || 0) + 16 * k - 22 * b + sh * 3;
      p.jw = (p.jw || 0) + Math.max(k, 0.4 * b); p.up = (p.up || 0) + 8 * k; p.tl = (p.tl || 0) + sh * 30;
      const w = S(u * 0.32); p.nfb = (p.nfb || 0) + k; p.ffb = (p.ffb || 0) + k;
      addFoot(p, 'nf', (-22 - w * 20) * k, (-26 - w * 22) * k, 34 * k);
      addFoot(p, 'ff', (-34 + w * 20) * k, (-30 + w * 22) * k, 34 * k);
      if (u === -14) { st.shake = Math.max(st.shake, 7); st.gusts.push({ X: X0 + to * 150 * z, z: f.z, y: 420 * z, d: to, t: 0, s: z }); }
    } else if (stand && f.w > 0.02) { // mlaku: sikil nyilang, abot, endhas manthuk
      const R = 27, w = f.w; f.gp = (f.gp || 0) + (f.vx || 0) / (K * z) / (4 * R); f.step = 1;
      for (let i = 0; i < 4; i++) {
        const gt = _GAIT[i], id = gt[0], u = (((f.gp + gt[1]) % 1) + 1) % 1;
        let sx, sy, sa;
        if (u < 0.5) { sx = lerp(-1, 1, u * 2); sy = 0; sa = 0; }
        else { sx = lerp(1, -1, ease(u * 2 - 1)); sy = -S((u - 0.5) * 6.2832); sa = S((u - 0.5) * 12.566) * -26; }
        addFoot(p, id, sx * R * w, sy * 20 * w, sa * w);
      }
      const g = f.gp * 12.566;
      p.by = (p.by || 0) + (3 + S(g) * 3.4) * w; p.rear = (p.rear || 0) + S(g * 0.5) * 2.2 * w; p.ch = (p.ch || 0) + S(g * 0.5 + 1) * 3 * w;
      p.ru = (p.ru || 0) + S(g * 0.5 + 2.2) * 3 * w; p.head = (p.head || 0) + (-5 - S(g + 0.8) * 4.5) * w; p.tl = (p.tl || 0) + S(g * 0.5) * 16 * w; p.mn = (p.mn || 0) + S(g) * 2.5 * w;
      const n = Math.floor(f.gp * 2); if (n !== f.gn) { f.gn = n; st.dust(e.x, cul ? 4 : 2, 0); if (cul) st.shake = Math.max(st.shake, 2.5); }
    } else if (stand && f.land == null && !hasM) { // mandheg: ngendus lemah / nyakar / ngosek siyung
      const n = 110, v = st.idle + f.ph * 4, k = v % n / n, b = S(Math.PI * k) ** 0.6 * (1 - ease(f.w * 1.6)), a = k * 6.2832, j = Math.floor(v / n) % 3;
      if (j === 0) { p.by = (p.by || 0) + 13 * b; p.bx = (p.bx || 0) - 7 * b; p.rear = (p.rear || 0) - 6 * b; p.ch = (p.ch || 0) - 6 * b; p.head = (p.head || 0) + (-14 + S(a * 6) * 4) * b; p.jw = (p.jw || 0) + Math.max(0, S(a * 6)) * 0.3 * b; if (b > 0.7 && v % 16 === 0) st.dust(e.x - 330 * z, 2, -1); }
      else if (j === 1) { const s = S(a * 4); p.by = (p.by || 0) + 5 * b; p.bx = (p.bx || 0) + 5 * b; p.head = (p.head || 0) - 13 * b; p.ch = (p.ch || 0) - 3 * b; addFoot(p, 'nf', C(a * 4) * 22 * b, -Math.max(0, s) * 20 * b, Math.max(0, s) * 28 * b); if (s < -0.5 && v % 6 === 0) st.dust(e.x + 40, 2, 1); }
      else { const s = S(a * 3) * b; p.head = (p.head || 0) + s * 16; p.ch = (p.ch || 0) + s * 5; p.ru = (p.ru || 0) - s * 3; p.bx = (p.bx || 0) + s * 4; p.by = (p.by || 0) + Math.abs(s) * 4; p.jw = (p.jw || 0) + 0.35 * b; p.tl = (p.tl || 0) + s * 30; }
    }
    if (e.clip === 'atk' && !f.dead) {
      const c = ease(T / 10) * (1 - ease((T - 19) / 5)), s = S(T * 0.7);
      addFoot(p, 'nf', C(T * 0.7) * 20 * c, -Math.max(0, s) * 18 * c, 0);
      const n = ease((T - 22) / 5) * (1 - ease((T - 32) / 8)); p.nfb = (p.nfb || 0) + 0.5 * n; p.ffb = (p.ffb || 0) + 0.5 * n;
      if (T === HIT) { st.slashes.push({ X: X0 + to * (330 * z - (p.px || 0) * z), z: f.z, y: 300 * z, d: to, t: 0, s: z * 1.05, flip: 1 }); st.shake = Math.max(st.shake, 6); clods(4); }
      if (T === 38) st.dust(e.x - 180, 5, 0);
    }
    if (!q && !slam && f.land < 0) {
      if (f.land === -3) { st.leaf(X0 + to * 180 * z, f.z, 30, 26, (i) => { const a = i / 26 * 6.28; return [C(a) * (14 + 12 * Math.random()), 13 + 20 * Math.random(), S(a) * 10]; }); st.gusts.push({ X: X0 + to * 200 * z, z: f.z, y: 0, d: 0, t: 0, s: 1.5 }, { X: X0 + to * 200 * z, z: f.z, y: 0, d: 0, t: -6, s: 2 }); st.shake = Math.max(st.shake, 18); f.heavy = 1; }
      else { f.heavy = 0; st.slashes.push({ X: X0 + to * 300 * z, z: f.z, y: 320 * z, d: to, t: 0, s: z * 1.25, flip: 1 }); clods(8, -1); }
      f.land = 0;
    }
    if (f.land != null && f.land >= 0 && !q && !slam && !f.dead) {
      const t = f.land++, d = Math.exp(-t / 9) * C(t * 0.3);
      if (stand && f.heavy) { p.by = (p.by || 0) + 24 * d; p.rear = (p.rear || 0) - 8 * d; p.ch = (p.ch || 0) - 8 * d; p.head = (p.head || 0) - 20 * d; p.ab = (p.ab || 0) + 16 * d; p.jw = (p.jw || 0) + 0.5 * Math.max(0, d); }
      else if (stand) {
        const b = 1 - ease((t - 10) / 18);
        p.rear = (p.rear || 0) + 13 * d; p.ch = (p.ch || 0) + 7 * d; p.head = (p.head || 0) + 40 * d; p.bx = (p.bx || 0) + 16 * b; p.by = (p.by || 0) + 12 * b; p.jw = (p.jw || 0) + 0.8 * b;
        addFoot(p, 'nf', -32 * b, 0, -14 * b); addFoot(p, 'ff', -26 * b, 0, -14 * b); addFoot(p, 'nh', -22 * b, 0, 0); addFoot(p, 'fh', -18 * b, 0, 0);
        if (t < 14 && t % 2 === 0) st.dust(e.x - 160, 4, -1);
      }
      if (t > 38) f.land = null;
    }
    const cl = e.clip, flung = cl === 'air' || cl === 'air2' || cl === 'crash', limp = flung ? 1 : cl === 'down' ? (T < 66 ? 0.8 : T < 78 ? 0.35 : 0) : 0; // sikil nggrayang
    if (limp) {
      for (let i = 0; i < 4; i++) { const w = T * 0.34 + f.ph + i * 1.9; addFoot(p, _LEG_ORDER[i], S(w) * 34 * limp, C(w * 1.1) * 22 * limp, S(w * 0.9) * 34 * limp); }
      p.head = (p.head || 0) + S(T * 0.24) * 7 * limp; p.tl = (p.tl || 0) + S(T * 0.4) * 30 * limp; p.jw = (p.jw || 0) + 0.2 * limp * Math.max(0, S(T * 0.3));
    }
    if (cl === 'down' && T > 106 && T < 134) {
      const a = S((T - 106) / 28 * Math.PI), w = S(T * 1.25) * a;
      p.head = (p.head || 0) + w * 12; p.ch = (p.ch || 0) - w * 5; p.ru = (p.ru || 0) + w * 5; p.mn = (p.mn || 0) + w * 9; p.be = (p.be || 0) - w * 9; p.tl = (p.tl || 0) - w * 34;
      if (T % 4 === 0) st.leaf(X0, f.z, 330 * z, 1, () => [Math.random() * 16 - 8, 7, Math.random() * 6 - 3]);
    }
    if (cl === 'dead' && T === 44) { st.shake = Math.max(st.shake, cul ? 16 : 6); st.dust(e.x, 9, 0); clods(5); }
    if (f.dead || cl === 'hit' || cl === 'air' || cl === 'air2' || cl === 'launch' || cl === 'crash' || (cl === 'down' && T < 90)) lid = 'shut'; else if (f.mad) lid = 'rage'; else if (lid === 'open' && (st.idle + f.ph) % 190 < 6) lid = 'shut'; f.lid = lid;
    const Y = e.y + (p.py || 0) + (p.drop || 0) + (p.by || 0) * K, X = X0 - ((p.px || 0) + (p.bx || 0) * K) * to, vy = f.y0 == null ? 0 : Y - f.y0, fw = f.wx0 == null ? 0 : (X0 - f.wx0) * to, vx = f.x0 == null ? 0 : (X - f.x0) * to; f.y0 = Y; f.x0 = X; f.wx0 = X0; f.vx = lerp(f.vx || 0, clamp(fw, -26, 26), 0.35);
    const jig = f.jig ||= { mn: [0, 0], be: [0, 0], ab: [0, 0], tl: [0, 0], up: [0, 0] };
    let s;
    s = jig.mn; s[1] = (s[1] + (clamp(vy * -0.42 + vx * 0.5, -15, 15) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p.mn = (p.mn || 0) + s[0];
    s = jig.be; s[1] = (s[1] + (clamp(vy * -0.3 + vx * 0.6, -14, 14) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p.be = (p.be || 0) + s[0];
    s = jig.ab; s[1] = (s[1] + (clamp(vy * 0.55, -12, 12) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p.ab = (p.ab || 0) + s[0];
    s = jig.tl; s[1] = (s[1] + (clamp(vy * -1.1 + vx * 0.9, -40, 40) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p.tl = (p.tl || 0) + s[0];
    s = jig.up; s[1] = (s[1] + (clamp(vy * 0.5, -10, 10) - s[0]) * 0.16) * 0.76; s[0] += s[1]; p.up = (p.up || 0) + s[0];
  }
  window.ArcadeBoar = { build };
})();
