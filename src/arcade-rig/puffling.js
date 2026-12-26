/* ARCADE RIG — Puffling. Gambar siji, nanging kuping, jambul, buntut, bokong, sikil & cangkem duwe balung dhewe.
 * Kuping/jambul/buntut nganggo per: ketinggalan pas mencolot, kesabet pas tiba. Koordinat = piksel gambar asli (273 x 292). */
(function () {
  const EN = window.ArcadeEnemies, S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, HIT = EN.HIT, UP = 30; // UP = suwene neng awang-awang
  const MX = 71, MY = 201; // cangkem

  /* cangkem mbukak: ngisor irung mudhun, irung munggah sithik, dhadha ngisor nahan */
  /* sikil: uL/uR/uH = ngangkat telapak (piksel), balung pL/pR/hi = ngayunake sikil */
  const jawXY = (x, y, pose, dst) => {
    const up = ease((y - 226) / 34);
    if (up) {
      const a = (pose.uL || 0) * ease((76 - x) / 16);
      const b = (pose.uR || 0) * ease((x - 98) / 14) * ease((190 - x) / 16);
      const c = (pose.uH || 0) * ease((x - 192) / 16);
      y -= (a + b + c) * up;
    }
    const j = pose.jaw || 0;
    if (j) {
      const dx = (x - MX) / 44, g = Math.exp(-(dx * dx));
      if (y < MY) y -= 7 * j * g * clamp((y - 120) / 70, 0, 1);
      else y += 30 * j * g * clamp((y - MY) / 5, 0, 1) * (1 - ease((y - 208) / 62));
    }
    dst[0] = x; dst[1] = y;
  };
  const mawXY = (x, y, pose, dst) => {
    const j = pose.jaw || 0;
    dst[0] = MX + (x - MX) * (0.62 + 0.38 * j);
    dst[1] = MY - 6 * j + (y - MY) * j;
  };
  const legs = (x, y, p) => { const up = ease((y - 226) / 34); if (up) { const a = p('uL') * ease((76 - x) / 16), b = p('uR') * ease((x - 98) / 14) * ease((190 - x) / 16), c = p('uH') * ease((x - 192) / 16); y -= (a + b + c) * up; } return [x, y]; };
  const jaw = (x, y, p) => { [x, y] = legs(x, y, p); const j = p('jaw'); if (!j) return [x, y]; const g = Math.exp(-(((x - MX) / 44) ** 2)); if (y < MY) return [x, y - 7 * j * g * clamp((y - 120) / 70, 0, 1)]; return [x, y + 30 * j * g * clamp((y - MY) / 5, 0, 1) * (1 - ease((y - 208) / 62))]; };
  const maw = (x, y, p) => { const j = p('jaw'); return [MX + (x - MX) * (0.62 + 0.38 * j), MY - 6 * j + (y - MY) * j]; };

  const jawStatic = (pose) => !pose.jaw && !pose.uL && !pose.uR && !pose.uH;
  const rig = (im) => { const W = im.width, H = im.height, k = Math.min(540 / H, 600 / W), h = H * k; return {
    name: 'Puffling', k, W, H, origin: [Math.min(W / 2, 300 / k), H * 0.965], mid: h * 0.45, rim: [0.3, 0.32, 0.4], reach: 300, clips: 'puff', hover: 0, lift: 0, act, paint,
    bones: {
      eL: { at: [52, 90], d: [-0.25, -1], r: 11, and: [[[64, 60], [-1, -0.1], 7]] }, eR: { at: [163, 94], d: [0.5, -0.87], r: 15, and: [[[146, 52], [1, 0.2], 10]] }, cr: { at: [88, 112], d: [0.4, -0.92], r: 34, and: [[[62, 60], [1, 0.1], 8], [[150, 52], [-1, -0.2], 10]] },
      t1: { at: [250, 140], d: [0.1, -1], r: 18, and: [[[228, 130], [1, 0], 6]] }, t0: { at: [238, 172], d: [1, -0.1], r: 9 },
      pL: { at: [42, 220], d: [0, 1], r: 16, and: [[[70, 250], [-1, 0], 10]] }, pR: { at: [152, 218], d: [0, 1], r: 18, and: [[[106, 250], [1, 0], 11], [[190, 250], [-1, 0], 12]] }, hi: { at: [214, 200], d: [0, 1], r: 22, and: [[[194, 230], [1, 0], 14]] },
      head: { at: [W * 0.46, H * 0.62], d: [-0.6, -0.8], r: H * 0.24 }, rump: { at: [150, 262], d: [1, -0.2], r: 60 }, chest: { at: [W * 0.55, H * 0.8], d: [0, -1], r: H * 0.3 },
    },
    layers: [{ id: 'awak', bones: ['eL', 'eR', 'cr', 't1', 't0', 'pL', 'pR', 'hi', 'head', 'rump', 'chest'], grid: [24, 26], pre: jaw, preXY: jawXY, preStatic: jawStatic }, { id: 'maw', use: 'awak' }],
  }; };

  /* ---------- lukisan: kelopak mripat & cangkem ---------- */
  const EYES = [[111, 160, 16.5, 19, -0.05], [45, 161, 9.5, 15, -0.18]];
  function lids(src, mode) {
    const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); if (mode === 'open') return c;
    for (const [i, [ex, ey, rx, ry, rot]] of EYES.entries()) {
      const oval = (s = 1) => { x.beginPath(); x.ellipse(ex, ey, rx * s, ry * s, rot, 0, 6.2832); };
      if (mode === 'rage') { x.save(); oval(0.86); x.clip(); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#ff8a5a'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'hue'; x.fillStyle = '#ff2a10'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'color-dodge'; const g = x.createRadialGradient(ex, ey + 4, 1, ex, ey, rx); g.addColorStop(0, 'rgba(255,130,50,.75)'); g.addColorStop(1, 'rgba(120,10,0,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.restore(); }
      x.save(); oval(1.04); x.clip(); const sl = i ? -0.5 : 0.5; // galak: kelopak mudhun miring menyang irung
      if (mode !== 'shut') { x.beginPath(); const yy = ey - ry * 0.28, l = ex - 40, r = ex + 40; x.moveTo(l, yy - (l - ex) * sl); x.lineTo(r, yy - (r - ex) * sl); x.lineTo(r, 0); x.lineTo(l, 0); x.closePath(); x.clip(); }
      x.drawImage(src, ex - 24, ey - 24 - ry * 1.75, 48, 48, ex - 24, ey - 24, 48, 48); // wulu bathuk dadi kelopak
      const g = x.createLinearGradient(0, ey - ry, 0, ey + ry); g.addColorStop(0, 'rgba(30,20,14,.5)'); g.addColorStop(0.4, 'rgba(30,20,14,.08)'); g.addColorStop(1, 'rgba(30,20,14,.35)'); x.fillStyle = g; x.fillRect(ex - 30, ey - 30, 60, 60); x.restore();
      x.strokeStyle = '#1c120c'; x.lineCap = 'round'; x.lineWidth = 2.2; x.beginPath();
      if (mode === 'shut') x.ellipse(ex, ey + 1, rx * 0.9, ry * 0.42, rot, 0.15, 2.99); else { const yy = ey - ry * 0.28, w = rx * 0.98; x.moveTo(ex - w, yy + w * sl); x.lineTo(ex + w, yy - w * sl); } x.stroke();
    }
    return c;
  }
  function mouth() { // 80 x 60 satuan, digambar kaping 5 ben alus
    const q = 5, c = mk(80 * q, 62 * q), x = c.getContext('2d'); x.scale(q, q); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const shape = () => { x.beginPath(); x.moveTo(5, 14); x.quadraticCurveTo(18, 4, 38, 7); x.quadraticCurveTo(62, 2, 75, 12); x.quadraticCurveTo(76, 40, 56, 53); x.quadraticCurveTo(40, 60, 24, 52); x.quadraticCurveTo(5, 40, 5, 14); x.closePath(); };
    const g = x.createRadialGradient(40, 24, 2, 40, 30, 40); g.addColorStop(0, '#090102'); g.addColorStop(0.5, '#2b0509'); g.addColorStop(0.85, '#7a1b1c'); g.addColorStop(1, '#3a0c0c'); shape(); x.fillStyle = g; x.fill(); x.save(); x.clip();
    const t = x.createRadialGradient(38, 44, 2, 40, 52, 24); t.addColorStop(0, '#ee8a83'); t.addColorStop(0.6, '#b5423f'); t.addColorStop(1, '#5e1517'); x.fillStyle = t; x.beginPath(); x.ellipse(39, 53, 21, 15, 0, 0, 6.2832); x.fill(); x.strokeStyle = 'rgba(80,12,14,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(39, 40); x.quadraticCurveTo(37, 47, 39, 56); x.stroke(); x.fillStyle = 'rgba(255,225,215,.45)'; x.beginPath(); x.ellipse(32, 43, 5, 1.6, -0.3, 0, 6.2832); x.fill();
    x.restore();
    const tooth = (a, y, w, h) => { const u = x.createLinearGradient(a - w, 0, a + w, 0); u.addColorStop(0, '#fffbe8'); u.addColorStop(0.55, '#e9dcb4'); u.addColorStop(1, '#8f7a55'); x.beginPath(); x.moveTo(a - w, y); x.quadraticCurveTo(a - w * 0.7, y + h * 0.6, a + w * 0.15, y + h); x.quadraticCurveTo(a + w * 0.9, y + h * 0.5, a + w, y); x.closePath(); x.fillStyle = u; x.fill(); x.strokeStyle = 'rgba(40,18,10,.85)'; x.lineWidth = 0.7; x.stroke(); };
    for (const [a, y, w, h] of [[27, 7, 2.6, 7], [33, 7, 2.4, 6], [39, 7, 2.4, 6], [45, 6.5, 2.6, 7], [51, 6, 2.8, 8], [12, 9, 2.4, 7], [67, 7.5, 2.8, 8], [19.5, 6.5, 4.2, 21], [59, 5.5, 4.6, 23]]) tooth(a, y, w, h);
    for (const [a, y, w, h] of [[33, 55, 2.2, -6], [39, 56, 2.2, -5.5], [45, 55.5, 2.2, -6], [25.5, 52, 3.4, -15], [53.5, 53, 3.6, -16]]) tooth(a, y, w, h);
    const hair = (a, b, dx, dy, l) => { const v = 120 + R() * 90 | 0; x.strokeStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.88 | 0})`; x.lineWidth = 0.8 + R() * 1.3; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + dx * l * 0.5 + R() * 2 - 1, b + dy * l * 0.5, a + dx * l + R() * 3 - 1.5, b + dy * l); x.stroke(); };
    for (let i = 0; i < 90; i++) { const a = i / 89 * Math.PI, ex = 40 + C(a) * 35.5, ey = 17 + S(a) * 40; hair(ex, ey, C(a) * -0.25, -0.25 + S(a) * 0.9, 4 + R() * 4); } // wulu dagu nutupi pinggir
    for (let i = 0; i < 46; i++) { const a = 5 + i / 45 * 70; hair(a, 8.5 - 3.5 * S((a - 5) / 70 * 3.14), (a - 40) / 90, 0.8, 2.5 + R() * 3); }
    return c;
  }
  function paint(en) {
    const [a, m] = en.layers, src = a.tex.canvas; a.skins = Object.fromEntries(['shut', 'angry', 'rage'].map((k) => [k, lids(src, k)])); a.skins = Object.fromEntries(Object.entries(a.skins).map(([k, c]) => [k, { ...a.tex, canvas: c }]));
    Object.assign(m, { tex: { canvas: mouth(), x: MX - 39, y: MY - 7, w: 80, h: 62 }, pre: maw, preXY: mawXY, grid: [8, 8], show: (p) => (p.jaw || 0) > 0.06, lit: 0 });
  }

  /* ---------- gerakan ---------- */
  const B = EN.CLIPS.beast, back = { eL: 30, eR: 38, cr: 12 };
  EN.CLIPS.puff = { ...B,
    idle: (t) => { const a = S(t * 0.075), fl = (n, o) => { const u = (t + o) % n; return u < 16 ? S(u * 1.18) * 13 * (1 - u / 16) : 0; }; return { sq: 1 + a * 0.024, sx: 1 - a * 0.014, chest: S(t * 0.075 - 0.9) * 1.8, head: S(t * 0.031) * 4.5, rump: S(t * 0.075 - 1.4) * 1.5, eL: S(t * 0.075 - 1.2) * 3 + fl(190, 0), eR: S(t * 0.075 - 1.5) * 3 + fl(233, 60), cr: S(t * 0.075 - 1.8) * 3, t0: S(t * 0.06) * 9, t1: S(t * 0.06 - 1) * 17 }; },
    atk: { len: 56, fast: [16, 34], keys: [
      [10, { ...back, px: 42, sq: 0.82, sx: 1.09, head: 6, rump: -8, jaw: 0.25 }, 'out'], [17, { ...back, px: 56, sq: 0.74, sx: 1.13, head: 9, rump: -12, jaw: 0.4 }, 'io'],
      [21, { px: -34, py: -112, sq: 1.15, sx: 0.94, rot: 18, head: 10, jaw: 1, pL: 26, pR: 26 }, 'in'], [HIT, { px: -126, py: -46, sq: 1.04, rot: -14, head: -4, jaw: 1, pL: 40, pR: 40 }, 'lin'],
      [27, { px: -140, sq: 0.74, sx: 1.16, rot: -8, head: -12, jaw: 0 }, 'in'], [34, { px: -128, sq: 1.05, sx: 0.98, head: 8, jaw: 0.3 }, 'out'], [42, { px: -66, py: -58, sq: 1.06, rot: 8 }, 'io'], [49, { px: -10, sq: 0.86, sx: 1.07 }, 'in'], [56, {}, 'io']] },
    // tiba: ora muter kaku. Awak lemes, mentul loro-telu, sikil nggrayang, nggulung, tangi karo ngipatake wulu
    air: { len: 401, fast: [1, 5], soft: 401, keys: [[4, { al: 1, fl: 1, loose: 1, tum: 30, px: 14, sq: 1.12, sx: 0.93, chest: 16, head: 22, rump: -14, jaw: 1 }, 'out'], [20, { al: 1, fl: 1, loose: 1, tum: 92, chest: -9, head: -16, rump: 12, jaw: 0.6 }, 'io'], [46, { al: 1, fl: 1, loose: 1, tum: 148, chest: 8, head: 14, rump: -9, jaw: 0.5 }, 'io'], [401, { al: 1, fl: 1, loose: 1, tum: 205, chest: 6, head: 12, rump: -8, jaw: 0.5 }, 'io']] },
    air2: { len: 401, fast: [1, 4], soft: 401, keys: [[3, { al: 1, fl: 1, loose: 1, tum: 118, px: 10, sq: 0.84, sx: 1.1, chest: -17, head: -22, rump: 16, jaw: 1 }, 'out'], [16, { al: 1, fl: 1, loose: 1, tum: 150, sq: 1.06, chest: 12, head: 17, rump: -12, jaw: 0.6 }, 'io'], [401, { al: 1, fl: 1, loose: 1, tum: 205, chest: 6, head: 10, rump: -7, jaw: 0.5 }, 'io']] },
    crash: { len: 300, fast: [1, 5], soft: 300, keys: [[2, { al: 1, fl: 1, loose: 1, tum: 204, drop: -80, sx: 1.2, sq: 0.62, chest: 10, head: 16, jaw: 1 }, 'out'], [9, { al: 1, fl: 1, loose: 1, tum: 226, drop: -130, sx: 0.94, sq: 1.08, chest: -10, head: -16, rump: 12, jaw: 0.6 }, 'out'], [300, { al: 1, fl: 1, loose: 1, tum: 262, drop: -130, jaw: 0.5 }, 'io']] },
    down: { len: 122, fast: [1, 23], soft: 62, keys: [[2, { al: 1, fl: 1, loose: 1, tum: 236, sx: 1.2, sq: 0.62, chest: 12, head: 18, rump: -14, jaw: 1 }, 'out'], [12, { al: 1, fl: 1, loose: 1, tum: 318, drop: -66, sx: 0.95, sq: 1.07, chest: -8, head: -10, rump: 10, jaw: 0.5 }, 'out'], [20, { al: 1, fl: 1, loose: 1, tum: 360, sx: 1.28, sq: 0.54, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.6 }, 'in'], [21, { al: 1, fl: 1, loose: 1, tum: 0, sx: 1.28, sq: 0.54, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.6 }, 'lin'], [29, { al: 1, fl: 1, loose: 1, sx: 1.04, sq: 0.9, py: -12, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.3 }, 'out'], [37, { al: 1, fl: 1, loose: 1, sx: 1.2, sq: 0.64, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.35 }, 'in'], [46, { al: 1, fl: 1, loose: 1, sx: 1.1, sq: 0.76, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.2 }, 'io'], [66, { al: 1, fl: 1, loose: 1, sx: 1.15, sq: 0.68, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.25 }, 'io'],
      [80, { al: 1, sx: 1.08, sq: 0.8, head: -12, eL: 8, eR: 10 }, 'io'], [87, { al: 1, py: -40, sq: 1.12, sx: 0.94, head: 10 }, 'out'], [93, { al: 1, sq: 0.8, sx: 1.1 }, 'in'], [122, {}, 'io']] },
    dead: { len: 108, end: 'spawn', fast: [1, 42], soft: 84, keys: [[4, { al: 1, fl: 1, px: 44, drop: -30, tum: 22, sq: 1.1, chest: 16, head: 22, jaw: 1 }, 'out'], [14, { al: 1, fl: 1, loose: 1, px: 92, drop: -150, tum: 138, chest: -10, head: -14, rump: 12, jaw: 1 }, 'out'], [24, { al: 1, fl: 1, loose: 1, px: 128, tum: 236, sx: 1.2, sq: 0.64, chest: 10, head: 16, jaw: 1 }, 'in'], [33, { al: 1, fl: 1, loose: 1, px: 146, drop: -58, tum: 326, sq: 1.05, head: -12, rump: 10, jaw: 0.6 }, 'out'], [40, { al: 1, fl: 1, loose: 1, px: 156, tum: 360, sx: 1.3, sq: 0.52, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.6 }, 'in'], [41, { al: 1, fl: 1, loose: 1, px: 156, tum: 0, sx: 1.3, sq: 0.52, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.6 }, 'lin'], [49, { al: 1, fl: 1, loose: 1, px: 158, sx: 1.08, sq: 0.82, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.35 }, 'out'], [57, { al: 1, fl: 1, loose: 1, px: 158, sx: 1.24, sq: 0.58, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.4 }, 'in'], [66, { al: 1, fl: 1, loose: 1, px: 158, sx: 1.18, sq: 0.66, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.35 }, 'io'], [86, { al: 1, fl: 1, loose: 1, px: 158, sx: 1.24, sq: 0.57, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.35 }, 'io'], [108, { al: 0, fl: 1, loose: 1, px: 158, sx: 1.27, sq: 0.52, pL: -26, pR: 38, hi: -40, eL: -26, eR: 42, cr: 10, jaw: 0.35 }, 'io']] },
    hit: { len: 26, keys: [[3, { px: 44, sq: 0.86, sx: 1.08, chest: 13, head: 18, rot: 9, jaw: 0.75, eL: 26, eR: 34 }, 'out'], [11, { px: 26, sq: 1.04, chest: 4, head: -6, rot: 1, jaw: 0.3 }, 'io'], [26, {}, 'io']] },
  };

  const JIG = { eL: [-0.85, 0.7, 40], eR: [-0.95, 0.8, 44], cr: [-0.4, 0.35, 20], t0: [-0.3, 0.2, 14], t1: [-0.5, 0.35, 24] }; // [munggah-mudhun, maju, wates]
  /** Dipanggil saben frame sawise pikirane mungsuh: nemtokake ekspresi, ancang-ancang, tiba, lan ayunan. */
  function act(st, f) {
    const e = f.e, p = e.pose, cul = f.culprit, to = -(f.face ?? 1) * st.dir, X0 = st.fx2w(e.x), fur = !e.clip && !e.air && !e.down;
    const cl = e.clip, flung = cl === 'air' || cl === 'air2' || cl === 'crash'; let lid = 'open'; f.drama = 0;
    if (cul && !f.dead && !f.mad && f.hp < f.max * 0.5) { f.mad = true; f.sig = 0; st.say('PUFFLING ENRAGED!', 'Triple slam'); }
    let m = null; const mks = st.marks;
    for (let i = 0; i < mks.length; i++) { const mq = mks[i]; if (mq.f === f && mq.leap && mq.t >= 0 && mq.t < mq.T - UP) { m = mq; break; } }
    const q = f.rush;
    const addSq = (v, k = 1) => { p.sq = (p.sq ?? 1) * lerp(1, v, k); };
    const addSx = (v, k = 1) => { p.sx = (p.sx ?? 1) * lerp(1, v, k); };
    const addBack = (k) => { p.eL = (p.eL || 0) + 30 * k; p.eR = (p.eR || 0) + 38 * k; p.cr = (p.cr || 0) + 12 * k; };
    if (f.dead) lid = 'shut';
    else if (f.asleep) { lid = 'shut'; p.eL = (p.eL || 0) + 16; p.eR = (p.eR || 0) + 22; p.cr = (p.cr || 0) + 6; p.t1 = (p.t1 || 0) + 30; }
    else if (q && !q.hop) { // nyruduk: nyakar lemah, mlayu congklang, pungkasane nerkam
      lid = 'angry'; p.rot = 0; p.py = 0;
      if (q.t <= 0) {
        const c = ease((q.t + 64) / 18), w = q.t * 0.42, s = Math.max(0, S(w)); f.drama = q.t < -20 ? 0.6 : 0;
        addBack(c); addSq(0.8, c); addSx(1.1, c); p.px = (p.px || 0) + 30 * c; p.head = (p.head || 0) + 12 * c; p.rump = (p.rump || 0) - 6 * c; p.jaw = (p.jaw || 0) + 0.45 * c;
        p.uR = (p.uR || 0) + (s * 34 - 6) * c; p.pR = (p.pR || 0) + C(w) * 52 * c; p.t1 = (p.t1 || 0) + S(q.t * 0.8) * 12 * c;
        if (S(w) < 0 && q.t % 3 === 0) st.dust(e.x + 60, 3, 1);
      } else {
        const k = q.t / q.T, n = ease((k - 0.68) * 5), g = q.t * 0.62, u = S(g), v = C(g), k1 = 1 - n, lk = clamp((k - 0.68) / 0.32, 0, 1);
        p.py = (p.py || 0) + (-26 - Math.max(0, u) * 62) * k1 - S(Math.PI * lk) * 150 * n;
        addSq(1.02 - 0.12 * v, k1); addSx(1 + 0.12 * v, k1);
        addSq(1.1, n); addSx(1.06, n);
        p.rot = (p.rot || 0) + u * 11 * k1 + lerp(14, -20, lk) * n;
        p.pL = (p.pL || 0) + v * 62 * k1 + 58 * n; p.pR = (p.pR || 0) + v * 58 * k1 + 64 * n; p.hi = (p.hi || 0) - v * 56 * k1 - 50 * n;
        p.uL = (p.uL || 0) + (-14 - v * 6) * k1 - 16 * n; p.uR = (p.uR || 0) + (-16 - v * 6) * k1 - 18 * n; p.uH = (p.uH || 0) + (-12 + v * 8) * k1 - 12 * n;
        p.chest = (p.chest || 0) + v * 5 * k1; p.jaw = (p.jaw || 0) + 0.5 * k1 + n;
        if (q.t % 3 === 0) st.leaf(X0, f.z, 20, 1, () => [-to * 8 * Math.random(), 8 + 8 * Math.random(), Math.random() * 6 - 3]);
      }
      f.land = -1;
    } else if (q) { // neng awang-awang
      const k = clamp(q.t / q.T, 0, 1); lid = 'angry'; p.rot = 0;
      if (q.spin) {
        p.tum = -360 * k; p.fl = 0; p.drop = p.py; p.py = 0;
        addSq(0.94); addSx(0.95); p.eL = (p.eL || 0) + 34; p.eR = (p.eR || 0) + 40; p.cr = (p.cr || 0) + 16; p.t0 = (p.t0 || 0) + 12; p.t1 = (p.t1 || 0) + 20; p.uL = (p.uL || 0) + 16; p.uR = (p.uR || 0) + 18; p.uH = (p.uH || 0) + 14; p.pL = (p.pL || 0) + 20; p.pR = (p.pR || 0) + 24; p.hi = (p.hi || 0) - 20;
      } else {
        p.rot = (p.rot || 0) + lerp(26, -26, ease(k));
        addSq(1 + 0.2 * (1 - ease(k * 3)) + 0.1 * ease(k * 4 - 3)); addSx(1 - 0.08 * (1 - ease(k * 3)));
        p.jaw = (p.jaw || 0) + ease((k - 0.25) * 4); p.pL = (p.pL || 0) + lerp(-34, 48, ease(k * 1.6)); p.pR = (p.pR || 0) + lerp(-38, 52, ease(k * 1.6)); p.hi = (p.hi || 0) + lerp(-46, 26, ease(k * 1.4 - 0.3)); p.uL = (p.uL || 0) - 10 * (1 - k); p.uR = (p.uR || 0) - 10 * (1 - k); p.head = (p.head || 0) + 8;
      }
      f.land = -1;
    } else if (m && fur) {
      lid = 'angry'; const L = m.T - UP, r = m.roar || 0, c = ease((m.t - r) / Math.max(6, (L - r) * 0.7));
      if (m.t < r) { // ambegan, terus nggereng
        const a = ease(m.t / 9), b = ease((m.t - 9) / 5) * (1 - ease((m.t - r + 7) / 7)), sh = S(m.t * 2.4); f.drama = 1;
        addSq(1 + 0.1 * a * (1 - b)); addSx(1 - 0.03 * a);
        p.rot = (p.rot || 0) + 9 * a - 14 * b + sh * 1.5 * b; p.head = (p.head || 0) + 10 * a - 8 * b; p.px = (p.px || 0) + 30 * a - 58 * b + sh * 5 * b;
        p.jaw = (p.jaw || 0) + Math.max(b, 0.12 * a) * (0.93 + 0.07 * sh);
        p.eL = (p.eL || 0) + 28 * b + sh * 3; p.eR = (p.eR || 0) + 36 * b - sh * 3; p.cr = (p.cr || 0) + 14 * b; p.t1 = (p.t1 || 0) + sh * 12 * b;
        if (m.t === 11) { st.shake = Math.max(st.shake, 13); for (let i = 0; i < 3; i++) st.gusts.push({ X: X0 + to * 150 * f.size, z: f.z, y: 200 * f.size, d: to, t: -i * 6, s: f.size }); }
        if (b > 0.5) { st.shake = Math.max(st.shake, 4); st.leaf(X0 + to * 170 * f.size, f.z - 10, 190 * f.size, 2, (i) => [to * (16 + 16 * Math.random()), Math.random() * 9 - 3, Math.random() * 10 - 5, i]); }
      } else {
        const w = S(m.t * 0.85) * c;
        addBack(c); addSq(0.7, c); addSx(1.16, c); p.px = (p.px || 0) + 34 * c; p.head = (p.head || 0) + 9 * c; p.jaw = (p.jaw || 0) + 0.22 * c;
        p.rump = (p.rump || 0) + w * 7; p.rot = (p.rot || 0) + w * 2.2; p.uL = (p.uL || 0) + Math.max(0, S(m.t * 0.42)) * 13 * c; p.uR = (p.uR || 0) + Math.max(0, -S(m.t * 0.42)) * 13 * c; p.hi = (p.hi || 0) + w * 8; p.t0 = (p.t0 || 0) + w * 7; p.t1 = (p.t1 || 0) + w * 12;
        if (m.t % 5 === 0) st.dust(e.x + 130, 3, 1);
      }
    } else if (fur && f.w > 0.02) { // mlaku: jongkok - mabur - napak
      const u = f.hp0 = ((f.hp0 || 0) + 1 / (cul ? 25 : 20)) % 1, w = f.w, a = clamp((u - 0.2) / 0.52, 0, 1), air = u > 0.2 && u < 0.72; f.step = air ? 1.75 : 0.12;
      if (air) {
        const sa = S(Math.PI * a);
        p.py = (p.py || 0) - sa * (cul ? 95 : 120) * w; p.rot = (p.rot || 0) + lerp(13, -13, a) * w;
        addSq(1.09 - 0.05 * a, w); addSx(0.96, w);
        p.pL = (p.pL || 0) + lerp(-24, 34, a) * w; p.pR = (p.pR || 0) + lerp(-30, 38, a) * w; p.hi = (p.hi || 0) + lerp(-34, 22, a) * w;
        p.uL = (p.uL || 0) + 9 * sa * w; p.uR = (p.uR || 0) + 12 * sa * w;
      } else {
        const c = (u <= 0.2 ? S(u / 0.2 * Math.PI) * 0.8 : 1 - ease((u - 0.72) / 0.28)) * w;
        addSq(0.83, c); addSx(1.08, c); p.head = (p.head || 0) - 5 * c;
      }
      if (f.wasAir && !air && w > 0.5) st.dust(e.x, cul ? 5 : 2, 0); f.wasAir = air;
    }
    if (!q && f.land === -1) { f.land = 0; if (cul) { const n = f.mad ? 16 : 26; st.leaf(X0, f.z, 40, n, (i) => { const a = i / n * 6.28; return [C(a) * (12 + 14 * Math.random()), 14 + 20 * Math.random(), S(a) * (7 + 8 * Math.random()), i]; }); st.gusts.push({ X: X0, z: f.z, y: 0, d: 0, t: 0, s: 1 }, { X: X0, z: f.z, y: 0, d: 0, t: -5, s: 1.4 }); st.shake = Math.max(st.shake, 16); } }
    if (f.land >= 0 && !q && !f.dead) { const t = f.land++, d = Math.exp(-t / 6) * C(t * 0.42); addSq(1 - 0.42 * d); addSx(1 + 0.24 * d); p.head = (p.head || 0) - 10 * d; if (t < 3) p.jaw = (p.jaw || 0) + 0.5; p.rump = (p.rump || 0) - 6 * d; if (t < 14 && lid !== 'shut') lid = 'angry'; if (t > 34) f.land = null; }
    if (cl === 'atk') lid = 'angry';
    if (cl === 'hit' || cl === 'air' || cl === 'air2' || cl === 'launch' || cl === 'crash' || cl === 'down') { lid = 'shut'; if (flung || cl === 'launch') p.jaw = Math.max(p.jaw || 0, 0.6); }
    const T = e.t, limp = flung ? 1 : cl === 'down' ? (T < 66 ? Math.exp(-T / 16) + 0.06 : 0) : cl === 'dead' ? Math.exp(-T / 16) : 0;
    if (limp > 0.03) {
      const w = T * 0.36 + f.ph;
      p.pL = (p.pL || 0) + S(w) * 40 * limp; p.pR = (p.pR || 0) + S(w + 2) * 44 * limp; p.hi = (p.hi || 0) + S(w + 4) * 34 * limp;
      p.uL = (p.uL || 0) + S(w + 1) * 8 * limp; p.uR = (p.uR || 0) + S(w + 3) * 8 * limp; p.uH = (p.uH || 0) + S(w + 5) * 8 * limp;
      p.head = (p.head || 0) + S(w * 0.7) * 7 * limp; p.eL = (p.eL || 0) + S(w * 0.8) * 16 * limp; p.eR = (p.eR || 0) + S(w * 0.8 + 1) * 16 * limp; p.t1 = (p.t1 || 0) + S(w * 0.6) * 24 * limp;
    }
    if (cl === 'down' && T > 94 && T < 120) {
      const a = S((T - 94) / 26 * Math.PI), w = S(T * 1.5) * a;
      p.head = (p.head || 0) + w * 13; p.chest = (p.chest || 0) - w * 4; p.rot = (p.rot || 0) + w * 2;
      p.eL = (p.eL || 0) + w * 22; p.eR = (p.eR || 0) + w * 22; p.cr = (p.cr || 0) + w * 14; p.t1 = (p.t1 || 0) - w * 30;
      if (T % 5 === 0) st.leaf(X0, f.z, 260 * f.size, 1, () => [Math.random() * 14 - 7, 6, Math.random() * 6 - 3]);
    }
    if (f.mad && lid !== 'shut') lid = 'rage'; if (lid === 'open' && (st.idle + f.ph) % 170 < 6) lid = 'shut'; f.lid = lid;
    const Y = e.y + (p.py || 0) + (p.drop || 0), X = X0 - (p.px || 0) * to, vy = f.y0 == null ? 0 : Y - f.y0, vx = f.x0 == null ? 0 : (X - f.x0) * to; f.y0 = Y; f.x0 = X;
    const jig = f.jig ||= { eL: [0, 0], eR: [0, 0], cr: [0, 0], t0: [0, 0], t1: [0, 0] };
    let s;
    s = jig.eL; s[1] = (s[1] + (clamp(vy * -0.85 + vx * 0.7, -28, 40) - s[0]) * 0.17) * 0.74; s[0] += s[1]; p.eL = (p.eL || 0) + s[0];
    s = jig.eR; s[1] = (s[1] + (clamp(vy * -0.95 + vx * 0.8, -30.8, 44) - s[0]) * 0.17) * 0.74; s[0] += s[1]; p.eR = (p.eR || 0) + s[0];
    s = jig.cr; s[1] = (s[1] + (clamp(vy * -0.4 + vx * 0.35, -14, 20) - s[0]) * 0.17) * 0.74; s[0] += s[1]; p.cr = (p.cr || 0) + s[0];
    s = jig.t0; s[1] = (s[1] + (clamp(vy * -0.3 + vx * 0.2, -9.8, 14) - s[0]) * 0.17) * 0.74; s[0] += s[1]; p.t0 = (p.t0 || 0) + s[0];
    s = jig.t1; s[1] = (s[1] + (clamp(vy * -0.5 + vx * 0.35, -16.8, 24) - s[0]) * 0.17) * 0.74; s[0] += s[1]; p.t1 = (p.t1 || 0) + s[0];
  }
  window.ArcadePuff = { rig, UP };
})();
