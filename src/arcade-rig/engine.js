/* ARCADE RIG — balung + IK + mesh 2.5D + renderer WebGL2 + rasa arcade (hitstop, smear, kamera). */
(function () {
  const { AXIS } = window.ArcadeGear, { GUARD, SETS } = window.ArcadeMoves, EN = window.ArcadeEnemies;
  const D = Math.PI / 180, S = Math.sin, C = Math.cos;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EASE = { lin: (t) => t, in: (t) => t * t, in3: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, io: (t) => t * t * (3 - 2 * t) };
  const REST = {
    nSh: [122, 124], fSh: [275, 124], nEl: [88, 217], fEl: [309, 217], nWr: [50, 312], fWr: [347, 312],
    nHip: [150, 278], fHip: [247, 278], nKn: [131, 430], fKn: [266, 430], nAn: [116, 612], fAn: [281, 612],
  };
  const HOME = -430, FAR = -480, FOE = 370, TRAIL = 7, LIE = 140, LIMP = /^(chest|head|weapon|[lrb]\d|f[LR][xy]?)$/, JUGGLE_MAX = 10; // hit ping-10 neng udara = digebrugake
  const ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]); // 0 = mudhun, + = maju
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const rot = (x, y, r) => [x * C(r) - y * S(r), x * S(r) + y * C(r)];
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];

  /** Puteran semu: gambar gepeng dianggep nempel neng silinder lonjong, banjur diputer yaw. */
  const face = (dx, w, R, z, z0) => dx * C(w) + (z * Math.sqrt(1 - clamp(dx / R, -1, 1) ** 2) - z0) * S(w);
  const turn = (dx, yaw, R, depth) => {
    const u = clamp(dx / R, -1, 1), z = depth * Math.sqrt(1 - u * u);
    return dx * C(yaw) + (z - depth * 0.35) * S(yaw);
  };

  /* Amba awak saben dhuwur (separo). Dhadha amba, weteng ramping, dadi saben irisan duwe tabung dhewe. */
  const TORSO = [[50, 42], [85, 48], [104, 62], [150, 68], [172, 64], [195, 50], [215, 42], [236, 41], [244, 53], [262, 56]], PELVIS = [[236, 53], [262, 56], [290, 46], [324, 46]];
  const VIEW = 38 * D, SWING = 18 * D; // gambar dhadha & weteng wis 3/4, dadi mung sisane sing dibengkokke
  const girth = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]), 0, 1)); };
  /** Sudut titik gambar neng tabung. Sisih sing madhep kamera ditarik nganti pinggir tabung, dadi awak ora kempes pas nyerong. */
  const wrap = (dx, yaw, R, dp) => {
    const t = Math.asin(clamp(dx / R, -1, 1)), lo = Math.atan2(C(yaw), dp * S(yaw)) - Math.PI, e = yaw > 0 ? -lo : Math.PI + lo;
    return (yaw > 0) === (t < 0) ? t * e / (Math.PI / 2) : t;
  };
  const deep = (y) => lerp(0.42, 0.62, clamp((y - 150) / 50, 0, 1)); // dhadha rada gepeng, weteng luwih bunder
  const round = (dx, yaw, R, dp) => { const t = wrap(dx, yaw, R, dp); return R * (S(t) * C(yaw) + dp * (C(t) - 0.25) * S(yaw)) + (dx - clamp(dx, -R, R)) * C(yaw); };

  /** Balung kaku: rest0->rest1 neng gambar dadi garis saka `at` miturut `angle`. */
  function limb(rest0, rest1, at, angle, { scale = 1, stretch = 1, flip = false, w = 1 } = {}) {
    const ra = ang(rest0, rest1), sR = S(ra), cR = C(ra), sA = S(angle), cA = C(angle), f = flip ? -1 : 1;
    const map = (x, y) => {
      const dx = x - rest0[0], dy = y - rest0[1];
      const l = (dx * sR + dy * cR) * scale * stretch, p = (dx * cR - dy * sR) * scale * f * w;
      return [at[0] + l * sA + p * cA, at[1] + l * cA - p * sA];
    };
    map.ra = ra; map.a = angle; map.f = f; return map;
  }

  /** Sendi mlengkung: rong balung dilebur alus neng sakiwa-tengene poros (sudute sing dilebur, dadi ora kempes). */
  function bend(P, Q, rest, r) {
    const J = Q(rest[0], rest[1]), d = P.f > 0 ? (Q.a - Q.ra) - (P.a - P.ra) : (Q.a + Q.ra) - (P.a + P.ra), dl = Math.atan2(S(d), C(d));
    const nx = S(P.ra) + S(Q.ra), ny = C(P.ra) + C(Q.ra), nl = Math.hypot(nx, ny);
    return (x, y) => {
      let w = clamp((((x - rest[0]) * nx + (y - rest[1]) * ny) / nl + r) / (2 * r), 0, 1); w = w * w * (3 - 2 * w);
      if (w === 0) return P(x, y); if (w === 1) return Q(x, y);
      const p = P(x, y), q = Q(x, y), a = rot(p[0] - J[0], p[1] - J[1], -dl * w), b = rot(q[0] - J[0], q[1] - J[1], dl * (1 - w));
      return [J[0] + lerp(a[0], b[0], w), J[1] + lerp(a[1], b[1], w)];
    };
  }

  /** Langkah mlaku siji sikil saka klip: [fase, x, dhuwure ankle, miringe telapak]. 0 = tungkak napak ing ngarep, 0.6 = driji ninggal lemah. */
  const STANCE = 0.6, WALK = [[0, 140, 5, -20], [0.067, 108, 0, -3], [0.133, 75, 0, 0], [0.4, -53, 0, 0], [0.467, -86, 5, 10], [0.533, -118, 17, 26], [0.6, -150, 40, 46], [0.667, -148, 66, 60], [0.733, -72, 58, 50], [0.8, -4, 34, 28], [0.867, 76, 24, 4], [0.933, 134, 14, -16], [1, 140, 5, -20]];
  function walkFoot(u, slip = 0) {
    u = ((u % 1) + 1) % 1; let i = 0; while (u > WALK[i + 1][0]) i++; const a = WALK[i], b = WALK[i + 1], t = (u - a[0]) / (b[0] - a[0]);
    return { x: lerp(a[1], b[1], t) - (u < STANCE ? slip : 0), y: lerp(a[2], b[2], t), a: lerp(a[3], b[3], t) };
  }

  /** Mlayu: tlapak ditiru saka klip Lv.42 samping. Napak 34% puteran, tungkak munggah nganti pokang, banjur njangkah dawa. [fase, x, y, sudut] */
  const RUN = [[0, 150, 0, -12], [0.05, 103, 0, 0], [0.24, -76, 0, 2], [0.34, -170, 14, 34], [0.42, -232, 84, 62], [0.52, -226, 168, 82], [0.63, -92, 192, 62], [0.74, 72, 150, 24], [0.86, 196, 70, -10], [0.94, 192, 22, -18], [1, 150, 0, -12]], RUNLEN = 941;
  function runFoot(u) {
    u = ((u % 1) + 1) % 1; let i = 0; while (u > RUN[i + 1][0]) i++; const a = RUN[i], b = RUN[i + 1], h = b[0] - a[0], t = (u - a[0]) / h, P = RUN[i ? i - 1 : RUN.length - 2], N = RUN[i + 2 < RUN.length ? i + 2 : 1], pu = i ? P[0] : P[0] - 1, nu = i + 2 < RUN.length ? N[0] : N[0] + 1;
    const q = (k) => { const m0 = (b[k] - P[k]) / (b[0] - pu) * h, m1 = (N[k] - a[k]) / (nu - a[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1; };
    return u < 0.24 ? { x: 150 - RUNLEN * u, y: 0, a: lerp(a[3], b[3], t) } : { x: q(1), y: Math.max(0, q(2)), a: q(3) }; // napak: ajeg karo lemah
  }

  /** Pose -> pemetaan saben balung (ruang bodi -> donya, lemah = y 0). */
  function solve(p, X = 0) {
    const fT = p.bT || 1, fA = p.bA || 1, fL = p.bL || 1, fF = 1 + (fL - 1) * 0.5; // kandele dhadha, lengen, sikil
    const m = {}, yaw = p.yaw * D, hyaw = p.hyaw * D, lean = p.lean * D, li = p.li || 0, pr = lean * lerp(0.35, 1, li);
    const pel = [X + p.hx, -428 + p.hy + p.ry];
    m.pelvisAt = (R, dep) => (x, y) => add(pel, rot(turn(x - AXIS, hyaw, R, dep) * fT, y - 262, pr));
    m.pelvis = m.pelvisAt(92, 40);
    m.pelvisFace = (R, dep) => (x, y) => add(pel, rot(face(x - AXIS, hyaw + 22 * D, R, dep * 1.45, dep * 0.1) * fT, y - 262, pr));
    m.belt = (R, side) => (x, y) => { const dx = x - AXIS, w = hyaw + 22 * D, z = R * 0.72; return add(pel, rot((side > 0 ? face(dx, w, R, z, z * 0.12) : -face(dx, w, R, z, -z * 0.12)) * fT, y - 262, pr)); }; // sabuk mubeng pinggang: side 1 = gambar ngarep, -1 = gambar geger
    m.pelvisBody = (x, y) => add(pel, rot(round(x - AXIS, hyaw - VIEW, girth(PELVIS, y), 0.62) * fT, y - 262, pr));
    const waist = add(pel, rot(0, -22, pr));
    // weteng melu mlengkung & muter bertahap, ora patah neng pinggang
    m.torsoAt = (R, dep) => (x, y) => {
      const k = clamp((262 - y) / 110, 0, 1), b = lean * clamp((262 - y) / 90, lerp(0.35, 1, li), 1);
      return add(waist, rot(turn(x - AXIS, lerp(hyaw, yaw, k), R, dep) * fT, y - 240, b));
    };
    m.torso = m.torsoAt(92, 46);
    // mlaku / kutha: garis tengah lempengan dhadha & celana melu madhep ngarep (nyerong), ora lurus menyang kamera. Tarung tetep nganggo torsoAt / pelvisAt.
    m.torsoFace = (R, dep) => (x, y) => { const k = clamp((262 - y) / 110, 0, 1), b = lean * clamp((262 - y) / 90, lerp(0.35, 1, li), 1); return add(waist, rot(face(x - AXIS, lerp(hyaw + 22 * D, yaw + 15 * D, k), R, dep * lerp(1.45, 1.15, k), dep * 0.1) * fT, y - 240, b)); };
    const trunk = (view) => (x, y) => {
      const k = clamp((262 - y) / 110, 0, 1), b = lean * clamp((262 - y) / 90, lerp(0.35, 1, li), 1), r = view > VIEW ? clamp(yaw - view, -SWING, SWING) * k : Math.max(-SWING, lerp(hyaw, yaw, k) - VIEW);
      return add(waist, rot(round(x - AXIS, r, girth(TORSO, y), deep(y)) * fT, y - 240, b));
    };
    m.torsoBody = trunk(VIEW); m.torsoBack = trunk(Math.PI - VIEW);
    const nS = add(waist, rot(((REST.nSh[0] - AXIS) * C(yaw) + 10 * S(yaw)) * fT, REST.nSh[1] - 240, lean));
    const fS = add(waist, rot(((REST.fSh[0] - AXIS) * C(yaw) + 10 * S(yaw)) * fT, REST.fSh[1] - 240, lean));
    const nk = (1 + 76 * S(yaw) / 1100) * p.ns, fk = (1 - 76 * S(yaw) / 1100) * 0.97; // perspektif tangan
    // sirah tetep ndelok mungsuh sanajan dada muter
    const neck = m.torso(AXIS, 88), hr = lean * lerp(0.55, 1, li) + p.head * D;
    m.headFlat = (x, y) => add(neck, rot(x - AXIS - 12, y - 82, hr));
    const nk3 = add(waist, rot(30 * Math.max(0, S(yaw)), 88 - 240, lean)); m.headSolid = (x, y) => add(nk3, rot(x - AXIS - 12, y - 82, hr)); // armor 3D: sirah nancep neng tengah gelang gulu
    const nk0 = (p.yaw > 88 ? m.torsoBack : m.torsoBody)(AXIS + 2, 82); m.headBody = (x, y) => add(nk0, rot(x - AXIS - 2, y - 82, hr)); // tanpa armor: sirah nancep neng krah bodi
    // lengen (FK)
    const nu = p.nu * D, nf = p.nf * D, flip = p.nu > 32; let fu = p.fu * D, ff = p.ff * D, fe1 = 1, fe2 = 1;
    /* Bidang ayunan: tangan lan senjata obah neng bidang sing iso dimiringke (pl) lan diputer (rl).
     * Komponen "mudhun" neng bidang iku dadi nyedhaki kamera, mula memendek (K) lan mbesar (perspektif). */
    const pl = p.pl * D, rl = p.rl * D, SP = S(pl), K = C(pl) + 0.2 * SP, near = (v, r) => r + Math.atan2(S(v - r), C(v - r));
    const proj = (x, y) => rot(x, y * K, rl), aim = (a) => { const v = proj(S(a), C(a)); return { a: near(Math.atan2(v[0], v[1]), a), k: Math.max(0.34, Math.hypot(v[0], v[1])) }; };
    const U = aim(nu), F = aim(nf), zU = C(nu) * SP * 99 * nk, zF = C(nf) * SP * 136 * nk, zh = zU + zF;
    m.nUpper = limb(REST.nSh, REST.nEl, nS, U.a, { scale: nk * (1 + zU / 1800), stretch: U.k, flip, w: fA });
    const nE = m.nUpper(...REST.nEl);
    m.nFore = limb(REST.nEl, REST.nWr, nE, F.a, { scale: nk * 1.02 * (1 + (zU + zF / 2) / 900), stretch: F.k * (p.ne ?? 1), flip, w: fA });
    // ugel-ugel: tangan nyambung lengen, barisan driji-ne miring manut gagang
    const wr = m.nFore(50, 312); let grip = m.nFore(43, 346);
    if (p.gr) { // pedhang: tangan saka panel 1 Qwen (pilihane user), kaku lan muter neng ugel-ugel manut gagang
      const fa = ang(nE, wr), r = Math.atan2(S(p.w * D - fa), C(p.w * D - fa)), [gx, gy, r0] = [12.6, 36, 0.35], k = p.ns;
      const h = fa + clamp(r - r0, -1.35, 1.35), map = (x, y) => [wr[0] + (y * S(h) + x * C(h)) * k, wr[1] + (y * C(h) - x * S(h)) * k];
      m.nHandA = map; grip = map(gx, gy);
    }
    if (p.sg) { // pedhang ing tangan tengen. Bilah ing ngarep lengen = geger tangan sing katon (kepelan biasa, m.nHand); bilah segaris utawa ing mburi = telapak lan driji sing katon (nHandS)
      const fa = ang(nE, wr), rel = Math.atan2(S(p.w * D - fa), C(p.w * D - fa));
      if (rel < 0.3) {
        const off = -rel - 0.84, a = -(p.w * D) - off + clamp(off, -0.75, 1) + 132 * D, R = (x, y) => [-(x * C(a) + y * S(a)) * nk, (y * C(a) - x * S(a)) * nk], h = R(-2, 32);
        grip = [wr[0] - h[0], wr[1] - h[1]]; m.nHandS = (x, y) => { const q = R(x, y); return [grip[0] + q[0], grip[1] + q[1]]; };
      } else { // ugel-ugel nekuk, kepelan tetep wutuh: jempol neng sisih bilah, mepet pelindhung
        const b = clamp(rel - Math.PI / 2, -0.5, 0.5), k = nk * 0.92, PV = 10; // pangkal kepelan (gelang ireng) melu lengen, mung sangisore engsel sing muter: ora tau ucul
        m.nFist = (x, y) => { const t = clamp((y + 4) / 26, 0, 1), h = b * t * t * (3 - 2 * t), v = y - PV, X1 = -x * C(h) + v * S(h), Y1 = PV - 5 + x * S(h) + v * C(h); return [wr[0] + (X1 * C(fa) + Y1 * S(fa)) * k, wr[1] + (Y1 * C(fa) - X1 * S(fa)) * k]; };
        grip = m.nFist(0, 40);
      }
    }
    if (p.um) grip = m.nFore(43, 346); // tanpa gaman: kepelan lurus karo lengen, jempol neng ngarep
    const ha = ang(wr, grip), hr0 = p.um ? 0 : ((((p.w * D - ha) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2, tilt = 0.75 * S(2 * hr0), hs = len(wr, grip) / 34.7;
    const hm = p.um || S(p.w * D - ha) > 0 ? -1 : 1; // jempol mesthi neng sisih bilah
    const fz = p.um && p.nw ? 0.86 : 1; m.nHand = (x, y) => { x *= hm * fz; y *= fz; const k = clamp(y / 30, 0, 1), a = ha + Math.PI / 2 + tilt * k; return [wr[0] + (y * S(ha) + x * S(a)) * hs, wr[1] + (y * C(ha) + x * C(a)) * hs]; }; if (m.nFist) m.nHand = m.nFist;
    const wa = p.w * D, wk = Math.sqrt(p.ns);
    // senjata: gambar wis dinormalisasi, gagang neng (0,0), pucuk menyang +x
    m.weapon = (x, y) => {
      const l = (x - p.gs) * wk * p.ws, q = y * wk * (p.e < 0 ? Math.min(p.e, -0.35) : Math.max(p.e, 0.35)), vx = l * S(wa) + q * C(wa), vy = l * C(wa) - q * S(wa), v = proj(vx, vy), t = 1 + (zh + vy * SP) / 1100;
      return [grip[0] + v[0] * t, grip[1] + v[1] * t];
    };
    if (p.k2 === 1) { // K2: kepelan ngadeg ing ngarep pundhak, lengen ngisor munggah
      const dl = Math.atan2(S(wa + 132 * D), C(wa + 132 * D)), up = ang(grip, nE), t = up - dl;
      if (Math.abs(dl) < 0.75 && Math.abs(Math.atan2(S(t), C(t))) < 0.8) m.nHandK = (x, y) => [grip[0] + (x * C(dl) + y * S(dl)) * nk, grip[1] + (y * C(dl) - x * S(dl)) * nk];
    }
    m.away = C(wa) * SP < -0.3; // pucuk ngadoh saka kamera -> digambar neng mburi awak
    if (p.two > 0.01) { // tangan loro: IK tangan adoh menyang gagang, milih titik sing kejangkau
      const l1 = len(REST.fSh, REST.fEl) * fk, HOLD = [354, 346], l2 = len(REST.fEl, HOLD) * fk, at = (x) => m.weapon(x, p.ty);
      let q = at(p.tw), d = len(fS, q); const dir = Math.sign(p.gs - p.tw) || -1;
      for (let x = p.tw, n = Math.max(0, (Math.abs(p.gs - p.tw) - 44) / 13); d > l1 + l2 - 4 && n > 0; x += dir * 13, n--) { const c = at(x), e = len(fS, c); if (e < d) { d = e; q = c; } }
      // cedhak: lengen ora ditekuk metu, nanging lengen ngisor madhep kamera (memendek) kaya gambar Qwen; sikut mudhun
      const L = l1 + l2, dd = clamp(d, 40, L * 1.12), T = clamp(dd * 1.05, 0, Math.max(L, dd * 1.002)), b1 = dd > L ? l1 * T / L : Math.min(l1, T * 0.62), b2 = T - b1, base = ang(fS, q);
      const u = base - Math.acos(clamp((b1 * b1 + dd * dd - b2 * b2) / (2 * b1 * dd), -1, 1)), v = base + Math.acos(clamp((l1 * l1 + dd * dd - (l2 * 0.76) ** 2) / (2 * l1 * dd), -1, 1)), fo = p.fo || 0; // fo = sikut metu menyang ngarep (K2)
      const el = [lerp(fS[0] + b1 * S(u), fS[0] + l1 * S(v), fo), lerp(fS[1] + b1 * C(u), fS[1] + l1 * C(v), fo)], a1 = len(fS, el), a2 = len(el, q);
      const off = ang(REST.fEl, HOLD) - ang(REST.fEl, REST.fWr);
      fu = lerp(fu, near(ang(fS, el), fu), p.two); ff = lerp(ff, near(ang(el, q) - off, ff), p.two); fe1 = lerp(1, a1 / l1, p.two); fe2 = lerp(1, a2 / l2, p.two);
      const off0 = (g) => Math.atan2(S(p.w * D - g * D), C(p.w * D - g * D)), hi = p.k2 === 1 && Math.abs(off0(-130)) < Math.abs(off0(-71)), dl = off0(p.k2 === 2 ? 90 : hi ? -130 : -71); if (p.k2 && p.two > 0.5 && Math.abs(dl) < 1.1 && d < L * 1.15) m[p.k2 === 2 ? 'fGripB' : hi ? 'fGripK2' : 'fGripK'] = (x, y) => [q[0] + x * C(dl) + y * S(dl), q[1] + y * C(dl) - x * S(dl)];
    }
    m.fUpper = limb(REST.fSh, REST.fEl, fS, fu, { scale: fk, stretch: fe1, w: fA });
    const fE = m.fUpper(...REST.fEl);
    m.fFore = limb(REST.fEl, REST.fWr, fE, ff, { scale: fk, stretch: fe2, w: fA });
    const PF = p.nw ? lerp(0.12, 0, p.rn || 0) : 1; // mlaku: tameng pundhak anteng neng pundhak, ora melu ayunan lengen
    const pad = (rest, at, a, k, sh, fol = 0.32, top = 110, sq = 0.62 + 0.38 * Math.max(0, C(yaw))) => { // melu lengen mung sithik, digeser mlebu ben numpuk karo dhadha
      const r = lean - clamp(a, -60 * D, top * D) * fol * PF;
      return (x, y) => add(at, rot((x - rest[0] + sh) * sq * k, (y - rest[1]) * k, r));
    };
    const lift3 = (a) => lean - clamp(a, -60 * D, 110 * D) * 0.32 * PF;
    m.solid = { torso: { at: waist, k: 1 + (fT - 1) * 0.6, r: lean }, nPad: { at: nS, k: nk * fT, r: lift3(U.a) }, fPad: { at: fS, k: fk * fT, r: lift3(fu) } };
    m.nPad = pad(REST.nSh, nS, U.a, nk, 0); m.fPad = pad(REST.fSh, fS, fu, fk, 0);
    m.nPadBody = pad(REST.nSh, nS, U.a, nk, 0, 0.5, 160, 0.9); m.fPadBody = pad(REST.fSh, fS, fu, fk, -8);
    m.shieldBack = (x, y) => add(waist, rot(-74 * C(yaw) + x * 0.9 * C(0.3) - y * S(0.3), -122 + x * S(0.3) + y * C(0.3), lean)); // gaman loro tangan: tameng digendhong neng geger
    const fw = m.fFore(347, 312), fa0 = ang(fw, m.fFore(354, 346)), ft = p.fi ? 0 : 0.75 * S(2 * ((((wa - fa0) % Math.PI) + Math.PI) % Math.PI - Math.PI / 2));
    const fm = p.fi || S(wa - fa0) > 0 ? -1 : 1; m.fHand = (x, y) => { x *= fm; if (p.fi && p.nw) { x *= 0.86; y *= 0.86; } const k = clamp(y / 30, 0, 1), a = fa0 + Math.PI / 2 + ft * k; return [fw[0] + (y * S(fa0) + x * S(a)) * fk, fw[1] + (y * C(fa0) + x * C(a)) * fk]; };
    const hand = m.fFore(349, 325), sa = (104 - ff / D) * D * 0.35 + lean * 0.4;
    m.shield = (x, y) => add([lerp(fE[0], hand[0], 0.8), lerp(fE[1], hand[1], 0.8)], rot(x * 0.66 + (1 - (x / 150) ** 2) * 14, y, sa));
    // sikil: IK rong balung, telapak dikunci neng lemah, dengkul mesthi madhep ngarep
    const leg = (n, hip, kn, an, fx, fy, fa) => {
      const h = add(pel, rot((hip[0] - AXIS) * C(hyaw) + 8 * S(hyaw), hip[1] - 262, pr));
      const l1 = len(hip, kn), l2 = len(kn, an), dx = X + fx - h[0], dy = -78 - fy + p.ry - h[1];
      const d0 = Math.hypot(dx, dy) || 1, d = clamp(d0, 60, (l1 + l2) * 1.08), ex = Math.max(1, d / (l1 + l2) * 1.001);
      const base = Math.atan2(dx, dy), a1 = l1 * ex, a2 = l2 * ex;
      const A = Math.acos(clamp((a1 * a1 + d * d - a2 * a2) / (2 * a1 * d), -1, 1));
      m[n + 'Thigh'] = limb(hip, kn, h, base + A, { stretch: ex, w: fL });
      const k = m[n + 'Thigh'](...kn);
      m[n + 'Shin'] = limb(kn, an, k, ang(k, [h[0] + dx / d0 * d, h[1] + dy / d0 * d]), { stretch: ex, w: fL });
      const f = m[n + 'Shin'](...an);
      const cap = limb(kn, an, k, (base + A + ang(k, f)) / 2, { w: fL }); m[n + 'Knee'] = (x, y) => { const o = x - kn[0]; return cap(kn[0] + (o > 17 ? 17 + (o - 17) * 0.3 : o), y); }; // dengkul ana neng tengah-tengah tekukan
      m[n + 'Foot'] = (x, y) => add(f, rot((x - an[0]) * fF, y - an[1], fa * D));
      const sr = ang(kn, an) - ang(k, f); // puteran tulang kering saka posisi asal
      m[n + 'FootCuff'] = (x, y) => { const q = clamp((646 - y) / 56, 0, 1), w = q * q * (3 - 2 * q); return add(f, rot((x - an[0]) * fF, y - an[1], fa * D + (sr - fa * D) * 0.62 * w)); }; // gelang tungkak: ngisor melu telapak, ndhuwur nututi tulang kering
      const tr = -(base + A) * 0.5; // lempengan paha melu paha nanging rada telat
      m[n + 'Tasset'] = (x, y) => add(h, rot((x - hip[0]) * (0.7 + 0.3 * C(hyaw)), y - hip[1], tr));
      m[n + 'TassetTight'] = (x, y) => add(h, rot((x - hip[0]) * (0.7 + 0.3 * C(hyaw)), y - hip[1], tr * (p.nw ? 1.86 : 1.64))); // celana sing mbungkus paha
      m[n + 'TassetHug'] = (hx, hy, dx = 0) => (x, y) => { const ax = hip[0] + (kn[0] - hip[0]) * (y - hip[1]) / (kn[1] - hip[1]); return (p.nw ? m[n + 'Sway'] : m[n + 'Raw'])(ax + (x - ax) * hx + (n === 'n' ? dx : -dx), hip[1] + (y - hip[1]) * hy); };
      m[n + 'Raw'] = m[n + 'Thigh']; m[n + 'Sway'] = limb(hip, kn, h, lerp(ang(hip, kn), base + A, lerp(0.85, 0.9, p.rn || 0)), { stretch: ex, w: fL }); // mlaku: lempengan pupu melu balung pupu (mung 10-15% ketahan sabuk)
      return { h, k, f, a: base + A };
    };
    const nl = leg('n', REST.nHip, REST.nKn, REST.nAn, p.nx, p.ny, p.na), fl = leg('f', REST.fHip, REST.fKn, REST.fAn, p.fx, p.fy, p.fa);
    // lempengan ngarep celana: engsel neng ngisor sabuk. Kesurung yen pupu loro-lorone maju utawa dengkul munggah; pucuke luwih akeh ayune (ora kaku).
    const push = clamp(0.36 * (nl.a + fl.a - 0.74), -0.1, 0.55); // 0.74 = kuda-kuda: siji maju siji mundur, lempengan gumantung lurus ing tengah
    m.loin = (map) => { const o = map(AXIS, 286); return (x, y) => { const q = map(x, y); if (y <= 272) return q; const t = clamp((y - 272) / 150, 0, 1), w = Math.min(1, t * 5); return add(o, rot(q[0] - o[0], q[1] - o[1], -push * (p.nw ? 0.9 : w * (0.72 + 0.4 * t)))); }; };
    if (p.nw) { const at = add(pel, rot(-52, -4, pr)), a = clamp(0.2 - 0.35 * Math.min(nl.a, fl.a), 0.12, 0.42); m.tail = (x, y) => add(at, rot(x * 0.8, y * 1.04, a)); } // gumantung ing geger, kesurung sikil mburi
    m.J = { pel, waist, neck, nS, nE, grip, fS, fE, hand, nH: nl.h, nK: nl.k, nA: nl.f, fH: fl.h, fK: fl.k, fA: fl.f };
    m.capeRoot = m.torso(AXIS, 104);
    const flare = (T, hip, kn) => (x, y) => { // pangkal pupu ngamba nyambung menyang dengkul
      const t = clamp((y - hip[1]) / (kn[1] - hip[1]), 0, 1.1), c = lerp(hip[0], kn[0], t); return T(c + (x - c) * (1 + 0.42 * clamp((t - 0.35) / 0.55, 0, 1) ** 1.5), y + 13 * clamp((t - 0.3) / 0.55, 0, 1));
    };
    m.stiff = { nThigh: flare(m.nThigh, REST.nHip, REST.nKn), nShin: m.nShin, fThigh: flare(m.fThigh, REST.fHip, REST.fKn), fShin: m.fShin }; // dengkul bodi asli wis duwe piringan engsel, dadi ora perlu dilengkungke
    m.rigidArm = { fUpper: m.fUpper, fFore: m.fFore }; m.rigidFore = m.nFore; // lengen saka gambar Qwen duwe mangkokan sikut dhewe: kaku, ora melu mlengkung
    m.nShinRaw = m.nShin; m.fShinRaw = m.fShin; // sepatu gear: siji wesi kaku, ora mlengkung ing dhengkul
    /*bend*/for (const [a, b, j, r] of [['nUpper', 'nFore', REST.nEl, 24], ['fUpper', 'fFore', REST.fEl, 24], ['nThigh', 'nShin', REST.nKn, 30], ['fThigh', 'fShin', REST.fKn, 30]]) if (!(a === 'nUpper' && m.nHandK)) m[a] = m[b] = bend(m[a], m[b], j, r);
    return p.sp % 360 ? spin(m, [lerp(pel[0], neck[0], 0.4), lerp(pel[1], neck[1], 0.4)], p.sp * D) : m;
  }
  /** Puter sak awak wutuh (guling / salto): kabeh pemetaan dibungkus puteran sing padha. */
  function spin(m, c, a) {
    const r = (q) => add(c, rot(q[0] - c[0], q[1] - c[1], a)), w = (g) => (...v) => r(g(...v)), o = { ...m };
    for (const k in m) {
      if (k === 'loin') continue; // nampa pemetaan sing wis kaputer
      if (/At$|Hug$/.test(k)) o[k] = (...v) => w(m[k](...v));
      else if (typeof m[k] === 'function') o[k] = w(m[k]);
    }
    for (const k of ['stiff', 'rigidArm']) o[k] = Object.fromEntries(Object.entries(m[k]).map(([n, g]) => [n, w(g)]));
    o.J = Object.fromEntries(Object.entries(m.J).map(([n, q]) => [n, r(q)])); o.capeRoot = r(m.capeRoot);
    o.solid = Object.fromEntries(Object.entries(m.solid).map(([n, q]) => [n, { ...q, at: r(q.at), r: q.r + a }]));
    return o;
  }

  const nearDeg = (v, r) => r + ((((v - r) % 360) + 540) % 360) - 180; // sudut sing padha, dipilih sing paling cedhak karo r
  function evalMove(mv, t, from, out) {
    const keys = mv.keys, lenK = mv.len, k0w = keys[0][1].w;
    let f0 = 0, a = from, aw = nearDeg(from.w, k0w);
    for (let i = 0; i < keys.length; i++) {
      const kf = keys[i], f = kf[0], b = kf[1], e = kf[2];
      const bw = f === lenK ? nearDeg(b.w, aw) : b.w; // bali menyang kuda-kuda lewat dalan paling cedhak
      if (t <= f) {
        const k = EASE[e](clamp((t - f0) / (f - f0 || 1), 0, 1)), o = out || {};
        for (const q in GUARD) {
          const av = q === 'w' ? aw : a[q], bv = q === 'w' ? bw : b[q];
          o[q] = lerp(av, q === 'nf' && (a.ne < 1 || b.ne < 1) ? nearDeg(bv, av) : bv, k); // kapak: lengen ngisor uga lewat dalan paling cedhak
        }
        return o;
      }
      f0 = f; a = b; aw = bw;
    }
    const o = out || {};
    for (const q in a) o[q] = a[q];
    o.w = aw;
    return o;
  }

  /* ---------- shader ---------- */
  const VS = `#version 300 es
in vec2 p; in vec2 t; in vec4 c; uniform vec4 cam; uniform vec2 rol; uniform float mir; out vec2 v; out vec4 k;
void main(){ vec2 q=(p-cam.xy)*vec2(cam.z*(1.-2.*mir),-cam.z)*vec2(1.,cam.w); float a=cam.w; vec2 s=vec2(q.x,q.y/a);
 s=vec2(s.x*rol.x-s.y*rol.y,s.x*rol.y+s.y*rol.x); gl_Position=vec4(s.x,s.y*a,0,1); v=t; k=c; }`;
  /* s = gambar, n = peta wujud (RG lereng, B alpha sing diburemake). lit = kuwate cahya, sh = mode bayangan.
   * Lereng diowahi menyang ruang layar nganggo turunan UV, dadi cahyane tetep saka siji arah sanajan part-e muter. */
  const FS_TEX = `#version 300 es
precision highp float; in vec2 v; in vec4 k; uniform sampler2D s, n; uniform vec4 flash; uniform vec4 nt; uniform vec2 ns; uniform float lit, sh; out vec4 o;
void main(){ vec2 u=v*nt.xy+nt.zw; vec4 m=texture(n,u);
 if(sh>0.){ o=vec4(0.,0.,0.,smoothstep(.2,.9,m.b)*sh); return; }
 vec4 c=texture(s,v); vec3 g=vec3(1.), sp=vec3(0.);
 if(lit>0.){ vec2 px=u*ns, dx=dFdx(px), dy=dFdy(px), t=m.rg*2.-1.; float q=sqrt(max(abs(dx.x*dy.y-dx.y*dy.x),1e-5));
  vec2 e=vec2(dot(t,dx),dot(t,dy))/q; float l=length(e); if(l>.93) e*=.93/l;
  vec3 N=vec3(e,sqrt(1.-dot(e,e))), L=vec3(.443,.590,.675); float d=dot(N,L);
  g=mix(vec3(1.),mix(vec3(.20,.23,.36),vec3(1.40,1.37,1.30),smoothstep(-.35,1.05,d))*1.03,lit);
  float hi=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),26.); sp=vec3(.30,.31,.34)*hi*lit*smoothstep(.25,.8,dot(c.rgb,vec3(.33))/max(c.a,.01))*c.a; }
 c.rgb=min(c.rgb*k.rgb*g+sp*k.rgb,vec3(c.a)); c.rgb=mix(c.rgb,flash.rgb*c.a,flash.a); o=c*k.a; }`;
  // tinta outline + rim light kanggo sak karakter wutuh, dadi kabeh gear katon siji gambar
  const FS_COMP = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D s; uniform vec2 px; uniform float r; uniform vec4 solid; uniform float al; uniform vec3 rim; uniform float ink; out vec4 o;
void main(){ vec4 c=texture(s,v); float m=0.;
 for(int i=0;i<16;i++){ float a=float(i)*.3927; m=max(m,texture(s,v+vec2(cos(a),sin(a))*px*r).a); }
 float e=c.a-texture(s,v+vec2(.75,.66)*px*r*1.7).a;
 c.rgb+=rim*clamp(e,0.,1.)*c.a; c.rgb=mix(c.rgb,solid.rgb*c.a,solid.a);
 vec3 ic=mix(vec3(.025,.03,.06),solid.rgb,step(.99,solid.a));
 o=(c+vec4(ic,1.)*m*ink*(1.-c.a))*al; }`;
  /* Lempengan 3D: diputer yaw neng ruang, terus miring neng layar. Sisih sing mbukak menyang lampu padhang, ana kilat logam. */
  const VS_SOLID = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in float k;
uniform vec4 cam; uniform vec2 rol; uniform float mir; uniform vec4 at; uniform vec3 yw; out vec2 v; out vec3 N; out float K;
vec3 turn(vec3 q){ float c=cos(yw.x), s=sin(yw.x); return vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c); }
vec2 tilt(vec2 q){ float c=cos(yw.y), s=sin(yw.y); return vec2(q.x*c-q.y*s,q.x*s+q.y*c); }
void main(){ vec3 q=turn(p)*at.z; vec2 w=at.xy+tilt(q.xy)*(1.+q.z/1400.); vec3 m=turn(n); N=vec3(tilt(m.xy),m.z); v=t; K=k;
 vec2 g=(w-cam.xy)*vec2(cam.z*(1.-2.*mir),-cam.z)*vec2(1.,cam.w); float a=cam.w; vec2 s=vec2(g.x,g.y/a); s=vec2(s.x*rol.x-s.y*rol.y,s.x*rol.y+s.y*rol.x); gl_Position=vec4(s.x,s.y*a,-q.z/600.,1); }`;
  const FS_SOLID = `#version 300 es
precision highp float; in vec2 v; in vec3 N; in float K; uniform sampler2D s; uniform vec4 flash; uniform vec3 tone; out vec4 o;
void main(){ vec3 n=normalize(N), L=vec3(.443,-.590,.675); float d=dot(n,L); vec3 c=texture(s,v).rgb;
 vec3 g=mix(vec3(.26,.29,.40),vec3(1.16,1.14,1.10),smoothstep(-.45,.95,d)); float h=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),40.);
 c=c*K*g*1.06+vec3(.30,.31,.34)*h*smoothstep(.2,.8,dot(c,vec3(.33))); c=mix(min(c*tone,vec3(1.)),flash.rgb,flash.a); o=vec4(c,1.); }`;
  const FS_COPY = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D s; uniform float sh; out vec4 o; void main(){ vec4 c=texture(s,v); o=sh>0.?vec4(0.,0.,0.,c.a*sh):c; }`;
  const FS_FX = `#version 300 es
precision highp float; in vec2 v; in vec4 k; uniform int kind; out vec4 o;
void main(){ vec3 c=k.rgb; float a=k.a;
 if(kind==1){ float edge=smoothstep(0.,.08,v.y)*smoothstep(1.,.985,v.y), body=smoothstep(v.x*.95-.02,v.x*.95+.02,v.y), core=smoothstep(.84+v.x*.15,.87+v.x*.13,v.y);
  c=mix(c,vec3(1.),core); a*=edge*body*(1.-v.x*v.x)*mix(.12+.5*v.y*v.y,.96,core); }
 if(kind==2){ a*=smoothstep(1.,0.,length(v)); }
 o=vec4(c*a,a); }`;

  const GRID = new Float32Array(32 * 32 * 8), VERT = new Float32Array(31 * 31 * 48); // wadhah jala, dienggo bola-bali
  let TRIS = new Float32Array(4096); // wadhah Float32Array dienggo bola-bali kanggo tris()
  const TMPV = []; // wadhah vertex JS dienggo bola-bali
  const COS28 = new Float64Array(29), SIN28 = new Float64Array(29), COS40 = new Float64Array(41), SIN40 = new Float64Array(41);
  for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832; COS28[i] = C(a); SIN28[i] = S(a); }
  for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; COS40[i] = C(a); SIN40[i] = S(a); }
  const compact = (arr, pred) => { let w = 0; for (let i = 0; i < arr.length; i++) { const it = arr[i]; if (pred(it)) arr[w++] = it; } arr.length = w; };
  const QUAD_STD = new Float32Array([-1, -1, 0, 1, 1, 1, 1, 1, 1, -1, 1, 1, 1, 1, 1, 1, -1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1]);
  class Rig {
    constructor(canvas, hooks = {}, { view = 1880, asp = 16 / 9 } = {}) { // view = amba donya sing katon, asp = lebar / dhuwur layar
      this.cv = canvas; this.hooks = hooks; this.view = view; this.asp = asp;
      const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
      if (!gl) throw new Error('This browser does not support WebGL2');
      const prog = (fs, vs = VS) => {
        const p = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
          const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
          if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
          gl.attachShader(p, h);
        }
        if (vs === VS) ['p', 't', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
        const u = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
        return { p, u };
      };
      this.P = { tex: prog(FS_TEX), comp: prog(FS_COMP), fx: prog(FS_FX), solid: prog(FS_SOLID, VS_SOLID), copy: prog(FS_COPY) };
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      for (const [i, n, o] of [[0, 2, 0], [1, 2, 8], [2, 4, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.P.tex.p); gl.uniform1i(this.P.tex.u.n, 1);
      this.vb = gl.getParameter(gl.ARRAY_BUFFER_BINDING); this.ms = { fbo: gl.createFramebuffer(), out: gl.createFramebuffer(), tex: gl.createTexture(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; this.vao = new WeakMap();
      this.fbo = gl.createFramebuffer(); this.fboTex = gl.createTexture();
      this.cls = 'warrior'; this.tex = new Map(); this.equip = {}; this.parts = {}; this.drawList = []; this.flashT = {};
      this.opt = { step: true, bones: false, skin: true, flash: true, volume: true, solid: true };
      this.reset(); this.resize();
    }
    get eye() { return 199 - this.view / this.asp / 2; } // lemah tetep 199 saka ngisor layar, wujud layar apa wae
    /** Ganti bingkai (HP: luwih kothak & cedhak, boss: luwih amba). */
    frame(view, asp) { if (view === this.view && asp === this.asp) return; this.view = view; this.asp = asp; this.W = 0; this.resize(); }
    /** Buwang kabeh memori GPU, dipanggil pas layar battle ditutup. */
    dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.tex.clear(); }
    get kind() { return window.ArcadeGear.kindOf(this.equip.weapon) || 'sword'; }
    get duo() { return this.kind === 'axe' || this.kind === 'gun'; } // gaman loro tangan: tameng pindhah neng geger
    get set() { return SETS[this.kind === 'sword' && (this.equip.shield || 'none') !== 'none' ? 'shield' : this.kind] || SETS.sword; }
    /** Kekare awak: bagean sing nganggo armor luwih kandel, polosan tetep kaya gambar asline. */
    get fat() { const on = (s) => (this.equip[s] || 'none') !== 'none', b = this.cls === 'technician' && this.parts.armor?.length ? 0.06 : 0; return [on('armor') ? 1.16 + b / 2 : 1, on('armor') || on('gloves') ? 1.24 + b : 1, on('pants') || on('boots') ? 1.34 : 1]; }
    hands(p) { [p.bT, p.bA, p.bL] = this.fat; if (!this.duo) p.two = 0; const sw = this.kind === 'sword'; p.nw = p.go || this.calmHands ? 1 : 0; /* nw = tangan mlaku/kutha; tarung tetep nganggo cekelan asline */ p.gr = sw && !p.nw ? 1 : 0; p.um = sw && (this.equip.weapon || 'none') === 'none' ? 1 : 0; p.sg = sw && !p.um && p.nw ? 1 : 0; p.fi = sw && (p.um || p.go) && !this.parts.shield?.length ? 1 : 0; /* um = ora nyekel gaman, fi = tangan adoh ngepel */ p.gb = (this.equip.gloves || 'none') === 'none' ? 1 : 0; p.k2 = this.kind === 'gun' ? 2 : this.kind === 'axe' ? 1 : 0; if (this.parts.armor?.length && !(this.opt.solid && this.parts.armor[0].solid)) p.yaw = Math.min(p.yaw, 76); return p; } // armor durung duwe gambar geger
    /** Panggonan ngadeg: gunner luwih adoh saka mungsuh. */
    get home() { return this.kind === 'gun' ? FAR : HOME; }
    reset() {
      const at = this.home;
      Object.assign(this, {
        x: at, x0: at, x1: at, aimD: 0, mv: null, f: 0, stop: 0, idle: 0, next: null, pose: this.hands({ ...this.set.guard }), from: { ...this.set.guard }, blend: 0,
        combo: 0, comboT: 0, trail: [], fx: [], ghosts: [], shake: 0, roll: 0, imp: 0, dark: 0, chain: null,
        cam: { x: (HOME + FOE) / 2, y: this.eye, z: 1 }, e: { x: FOE, vx: 0, y: 0, vy: 0, flash: 0, clip: null, t: 0, air: 0, down: 0, pose: {}, from: {} },
      });
    }
    params(min) {
      const gl = this.gl;
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    resize() {
      const gl = this.gl, d = Math.min(2, window.devicePixelRatio || 1) * (this.q || 1), w = Math.max(320, Math.round((this.cv.clientWidth || 960) * d)), h = Math.round(w / this.asp);
      if (this.W === w) return;
      this.W = this.cv.width = w; this.H = this.cv.height = h;
      gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.params(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTex, 0);
      const M = this.ms, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); // wadhah lempengan 3D: ana kedalaman, pinggire alus
      gl.bindRenderbuffer(gl.RENDERBUFFER, M.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, M.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT16, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, M.fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, M.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, M.d);
      gl.bindTexture(gl.TEXTURE_2D, M.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.params(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, M.out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, M.tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    texture(c) {
      let t = this.tex.get(c); if (t) return t;
      const gl = this.gl; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      this.params(gl.LINEAR_MIPMAP_LINEAR); this.tex.set(c, t); return t;
    }

    /** Peta wujud: alpha diburemake dadi dhuwur, lerenge disimpen. Siji gambar gepeng dadi katon mbendhung. */
    form(c) {
      const M = this.forms ||= new WeakMap(); if (M.has(c)) return M.get(c);
      const q = Math.min(0.5, 420 / Math.max(c.width, c.height)), P = 18, w = Math.ceil(c.width * q) + 2 * P, h = Math.ceil(c.height * q) + 2 * P, o = document.createElement('canvas');
      o.width = w; o.height = h; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, P, P, w - 2 * P, h - 2 * P);
      const im = x.getImageData(0, 0, w, h), d = im.data, A = new Float32Array(w * h); for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3] / 255;
      const pass = (a, r, st, n, m) => { const b = new Float32Array(a.length), k = 1 / (2 * r + 1), up = st === 1 ? w : 1; // box blur siji arah
        for (let j = 0; j < m; j++) { let t = 0; const g = (i) => i < 0 || i >= n ? 0 : a[j * up + i * st]; for (let i = -r; i < r; i++) t += g(i); for (let i = 0; i < n; i++) { t += g(i + r); b[j * up + i * st] = t * k; t -= g(i - r); } } return b; };
      const blur = (r) => { let a = A; for (let i = 0; i < 2; i++) a = pass(pass(a, r, 1, w, h), r, w, h, w); return a; };
      const s1 = blur(3), s2 = blur(9), H = s1.map((v, i) => v * 3.2 + s2[i] * 13);
      for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
        const j = y * w + i, gx = i && i < w - 1 ? H[j - 1] - H[j + 1] : 0, gy = y && y < h - 1 ? H[j - w] - H[j + w] : 0, l = Math.hypot(gx, gy), f = l > 0.95 ? 0.95 / l : 1;
        d[j * 4] = 127.5 + gx * f * 127.5; d[j * 4 + 1] = 127.5 + gy * f * 127.5; d[j * 4 + 2] = s1[j] * 255; d[j * 4 + 3] = 255;
      }
      x.putImageData(im, 0, 0); const sx = (w - 2 * P) / w, sy = (h - 2 * P) / h, r = { canvas: o, nt: [sx, sy, P / w, P / h], ns: [w, h], px: P / (w - 2 * P), py: P / (h - 2 * P) };
      M.set(c, r); return r;
    }

    /** Pasang gear siji slot; slot liyane ora kesenggol. Aman dipanggil tengah-tengah attack. */
    async setGear(slot, id) {
      if (!window.ArcadeGear.canEquip(this.cls, slot, id)) throw new Error(`${window.ArcadeGear.CLASSES[this.cls].name} cannot use this weapon`);
      if (slot === 'weapon' || slot === 'shield') this.blend = 14; // kuda-kuda ganti alus
      this.equip[slot] = id;
      const [parts, base] = await Promise.all([window.ArcadeGear.parts(slot, id), window.ArcadeGear.body()]);
      if (this.equip[slot] !== id) return; // wis kebacut diganti maneh
      this.parts.base = base.always; this.parts[slot] = parts; this.flashT[slot] = 16;
      if (slot === 'weapon') this.makeGlow();
      this.drawList = Object.entries(this.parts).flatMap(([s, l]) => l.map((q) => ({ ...q, slot: s }))).sort((a, b) => a.z - b.z);
    }
    setGrade(css, rgb) { this.gradeCss = css; this.gradeRgb = rgb; this.makeGlow(); }
    makeGlow() {
      const w = this.parts.weapon?.[0];
      if (this.glow) { this.gl.deleteTexture(this.tex.get(this.glow.canvas)); this.tex.delete(this.glow.canvas); this.glow = null; }
      if (!w || !this.gradeCss) return;
      const t = w.tex, q = 0.5, P = 40, gw = t.canvas.width * q, gh = t.canvas.height * q, c = document.createElement('canvas');
      c.width = gw + 2 * P; c.height = gh + 2 * P; const x = c.getContext('2d');
      x.filter = 'blur(12px)'; x.drawImage(t.canvas, P, P, gw, gh); x.filter = 'none';
      x.globalCompositeOperation = 'source-in'; x.fillStyle = this.gradeCss; x.fillRect(0, 0, c.width, c.height);
      const mx = P / gw * t.w, my = P / gh * t.h;
      this.glow = { canvas: c, x: t.x - mx, y: t.y - my, w: t.w + 2 * mx, h: t.h + 2 * my };
    }
    /** id = kunci ENEMIES, utawa { src, name, boss } kanggo monster sing mung duwe gambar siji. */
    async setEnemy(id) {
      const n = this.enN = (this.enN || 0) + 1, en = await EN.load(id); if (n !== this.enN) return; // wis kesusul mungsuh liyane
      const old = this.enemy, keep = new Set(en.layers.map((l) => l.tex.canvas)); this.enemy = en;
      for (const l of old?.layers || []) if (!keep.has(l.tex.canvas)) for (const c of [l.tex.canvas, this.forms?.get(l.tex.canvas)?.canvas]) if (c && this.tex.has(c)) { this.gl.deleteTexture(this.tex.get(c)); this.tex.delete(c); }
      Object.assign(this.e, { x: FOE, vx: 0, y: 0, vy: 0, air: 0, down: 0, spike: 0, clip: null, pose: {} }); this.enemyPlay('spawn');
    }
    /** Bobot neng udara: saya akeh hit saya abot; kapak alon, dadi ngambange luwih suwe. */
    airG() { return (0.72 + this.e.air * 0.045) * (this.kind === 'axe' ? 0.42 : 1); }
    /** Gebrug lemah: bledug, layar geter, mantul sithik. Pukulan mudhun (spike) luwih banter. */
    boom() {
      const e = this.e, big = e.spike ? 1.5 : 1; e.air = 0; e.y = LIE; e.vy = e.spike ? -13 : -8; e.vx *= 0.5; e.down = 1; e.spike = 0; e.flash = 3; this.enemyPlay('crash');
      this.thud(e.x, big); this.hooks.boom?.(this.combo);
    }
    thud(x, big = 1) {
      const e = { x }, col = this.gradeRgb || [1, 0.7, 0.2];
      this.stop = Math.max(this.stop, Math.round(5 * big)); this.shake = Math.max(this.shake, 17 * big);
      this.fx.push({ k: 'ring', x: e.x, y: -4, age: 0, life: 20, s: 420 * big, c: [1, 0.95, 0.85] }, { k: 'ring', x: e.x, y: -4, age: 0, life: 14, s: 250 * big, c: col }, { k: 'halo', x: e.x, y: -30, age: 0, life: 10, s: 300 * big, c: [1, 0.85, 0.6] });
      this.dust(e.x, Math.round(16 * big), 0); this.dust(e.x - 80, 6, -1); this.dust(e.x + 80, 6, 1);
      for (let i = 0; i < 12 * big; i++) this.fx.push({ k: 'dart', x: e.x + (Math.random() - 0.5) * 180, y: -6, vx: (Math.random() - 0.5) * 24, vy: -8 - Math.random() * 16 * big, g: 1.3, age: 0, life: 16 + Math.random() * 12, s: 5 + Math.random() * 6, c: [0.55, 0.5, 0.48] });
    }
    enemyPlay(name) {
      if (!this.enemy || (this.e.clip === 'dead' && name !== 'spawn')) return;
      const c = EN.CLIPS[this.enemy.def.clips][name];
      Object.assign(this.e, { clip: name, t: 0, sp: name === 'spawn' ? {} : this.e.sp || {}, from: c.from || { al: 1, ...this.e.pose } }); if (c.from) this.e.pose = { ...c.from };
    }
    enemyTick() {
      const e = this.e, set = this.enemy && EN.CLIPS[this.enemy.def.clips]; if (!set) return;
      const idle = set.idle(this.opt.step ? Math.floor(this.idle / 5) * 5 : this.idle), c = set[e.clip];
      if (!c) { e.pose = idle; return; }
      const f = ++e.t, q = this.opt.step && !(c.fast && f >= c.fast[0] && f <= c.fast[1]) ? Math.min(c.len, Math.ceil(f / 3) * 3) : f;
      const prev = e.pose, o = (e._pA === prev ? (e._pB ||= {}) : (e._pA ||= {}));
      for (const n in o) delete o[n];
      let f0 = 0, a = e.from, matched = false;
      const keys = c.keys;
      for (let i = 0; i < keys.length; i++) {
        const kv = keys[i], kf = kv[0], b = kv[1], ez = kv[2];
        const isIdle = kf === c.len && !c.end;
        const to = isIdle ? idle : b; // bali alus menyang idle
        if (q <= kf) {
          const k = EASE[ez](clamp((q - f0) / (kf - f0 || 1), 0, 1));
          for (const n in a) {
            const d = n === 'al' || n === 'sq' || n === 'sx' ? 1 : 0;
            const tv = n === 'al' && isIdle ? 1 : (to[n] ?? d);
            o[n] = lerp(a[n] ?? d, tv, k);
          }
          for (const n in to) {
            if (n in a) continue;
            const d = n === 'al' || n === 'sq' || n === 'sx' ? 1 : 0;
            o[n] = lerp(d, to[n] ?? d, k);
          }
          if (isIdle && !('al' in a) && !('al' in to)) o.al = 1;
          matched = true;
          break;
        }
        f0 = kf; a = to;
      }
      if (!matched) for (const n in a) o[n] = a[n];
      if (c.soft) { // lemes: tangan, sikil lan buntut nyusul awak nganggo per, dadi ana ayunan susulan
        const w = clamp((c.soft + 14 - f) / 14, 0, 1), sp = e.sp;
        for (const n in o) if (LIMP.test(n)) { const s = sp[n] ||= { x: e.from[n] || 0, v: 0 }; s.v = (s.v + (o[n] - s.x) * 0.16) * 0.74; s.x += s.v; o[n] = lerp(o[n], s.x, w); }
        if (this.opt.step && f % 3 && !(c.fast && f <= c.fast[1])) for (const n in o) if (LIMP.test(n)) o[n] = prev[n] ?? o[n];
      } else if (e.sp) { for (const n in e.sp) delete e.sp[n]; }
      e.pose = o;
      if (f >= c.len) { e.clip = null; e.down = 0; if (c.end) { e.x = FOE; e.vx = 0; this.enemyPlay(c.end); } }
    }
    async setBg(src) {
      const im = new Image(); im.src = window.optAsset?.(src) ?? src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); this.bg = c;
    }

    /* ---------- logika ---------- */
    canCancel() { const m = this.mv; return !m || m.cancel === 0 || (m.cancel < 99 && this.f >= m.cancel && !this.stop); }
    play(name) {
      const mv = this.set.moves[name]; if (!mv) return; // bedhil durung duwe jurus
      if (!this.canCancel() || (mv.enemyHits && (this.e.air || this.e.down))) { this.next = name; return; } // input buffer; mungsuh sing isih mlumah ngenteni tangi dhisik
      Object.assign(this, { from: { ...this.pose }, mv, f: 0, aimD: 0, next: null, x0: this.x, enemyFrom: this.e.x });
      this.x1 = mv.gap != null ? Math.max(this.x - 40, (this.e.air ? this.e.x : FOE) - mv.gap) : mv.home ? this.home : this.x;
      if (mv.enemyHits) Object.assign(this.e, { air: 0, down: 0, spike: 0, y: 0, vy: 0 });
      this.hooks.move?.(name, mv);
    }
    rootAt(f) {
      const mv = this.mv; if (!mv) return this.x;
      if (mv.path) { // geser bebas saka HOME (gunner); null = tetep neng panggonane
        let f0 = 0, x = this.x0;
        for (const [kf, d, rel, ez = 'io'] of mv.path) { const to = d == null ? x : rel ? Math.min(this.x0, Math.max(this.home - 390, this.x0 + d)) : this.home + d; if (f <= kf) return lerp(x, to, EASE[ez]((f - f0) / (kf - f0))); f0 = kf; x = to; }
        return x;
      }
      if (mv.knock) { const [a, b, d, r0, r1] = mv.knock; return this.x0 - d * (EASE.out(clamp((f - a) / (b - a), 0, 1)) - EASE.io(clamp((f - r0) / (r1 - r0), 0, 1))); } // kepental mundur, pas tangi maju maneh
      const go = (a, b) => lerp(this.x0, this.x1, EASE.io(clamp((f - a) / (b - a), 0, 1)));
      if (mv.home) return go(3, 17);
      if (mv.gap == null) return this.x0;
      const h = mv.hit[0]; return go(mv.slam ? 7 : Math.max(0, h - 9), h);
    }
    poseAt(f, out) {
      const p = this.hands(evalMove(this.mv, f, this.from, out)), mv = this.mv, d = this.aimD;
      if (mv.fire && d) { p.w += d; p.nf += d * 0.8; p.nu += d * 0.45; p.lean -= d * 0.12; p.head -= d * 0.3; } // laras ngetutake mungsuh
      const fires = mv.fire;
      if (fires) for (let i = 0; i < fires.length; i++) { const s = fires[i]; if (f > s) { const k = Math.exp((s - f) / 4) * (mv.kick || 1); p.hx -= 9 * k; p.lean -= 2.4 * k; p.nu -= 7 * k; p.w += Math.min(4, 3.4 * k); p.head += 2 * k; } } // sentakan bedhil
      return p;
    }
    /** Titik pucuk laras, digoleki saka piksel paling tengen gambar senjata. */
    muzzle(m) {
      const t = this.parts.weapon?.[0]?.tex; if (!t) return m.J.grip;
      const M = this.muz ||= new WeakMap(); let q = M.get(t.canvas);
      if (!q) {
        const w = t.canvas.width, h = t.canvas.height, d = t.canvas.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => d[(y * w + x) * 4 + 3] > 120; let x = w - 1, n = 0, sy = 0;
        while (x > 0) { let c = 0; for (let y = 0; y < h; y++) if (on(x, y)) c++; if (c > 3) break; x--; }
        for (let i = Math.max(0, x - Math.round(w * 0.03)); i <= x; i++) for (let y = 0; y < h; y++) if (on(i, y)) { n++; sy += y; }
        M.set(t.canvas, q = [t.x + t.w * x / w, t.y + t.h * (n ? sy / n : h / 2) / h]);
      }
      return m.weapon(q[0], q[1]);
    }
    /** Sudut laras neng donya (0 = lurus maju, + = mudhun) sakwise kabeh pose & puteran awak. */
    barrel(m) { const a = m.weapon(0, 0), b = m.weapon(100, 0); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
    /** Bidikan: sakdurunge nembak laras diputer alus menyang mungsuh (uga sing lagi mabur), bar iku bali. */
    aimTick(mv, f) {
      const s = mv.fire.find((h) => h >= f), hold = f <= mv.fire[mv.fire.length - 1] + 5; let to = 0, k = 0.25;
      if (s != null && s - f <= 9) {
        const p = this.poseAt(s), m = solve(p, this.rootAt(s)), q = this.muzzle(m), e = this.e, b = this.barrel(m), dx = Math.max(200, e.x - 60 - q[0]);
        const y = clamp(q[1] + dx * Math.tan(clamp(b, -1.2, 1.2)), e.y - 390, e.y - 210), want = Math.atan2(y - q[1], dx); // yen larase wis pas neng awak mungsuh, ora diowahi
        to = clamp(this.aimD - Math.atan2(S(want - b), C(want - b)) / D, -38, 38); k = 1 / Math.max(1, (s - f) * 0.6);
      } else if (hold) return;
      this.aimD = lerp(this.aimD, to, Math.min(1, k));
    }
    /** Peluru metu: kilat laras, peluru mabur, selongsong mencolot. */
    shoot(mv) {
      const m = solve(this.pose, this.x), p = this.muzzle(m), e = this.e, col = this.gradeRgb || [1, 0.62, 0.2], s = (mv.big || 1) * (mv.impact && this.f !== mv.fire[mv.fire.length - 1] ? 0.6 : 1), T = mv.travel, ray = mv.beam && this.f > (mv.ray || 0); // ray = sakdurunge frame iki isih peluru biasa
      const r = this.barrel(m), dx = Math.max(60, e.x - 60 - p[0]), at = [p[0] + dx, p[1] + dx * Math.tan(clamp(r, -1.2, 1.2))]; this.aim = at; // peluru lurus terusane laras
      const sh = new Array(14); for (let i = 0; i < 14; i++) sh[i] = (i % 2 ? 0.22 : 0.55 + Math.random() * 0.4) * (i > 3 && i < 11 ? 0.55 : 1);
      this.fx.push({ k: 'halo', x: p[0], y: p[1], age: 0, life: 7, s: 190 * s, c: [1, 0.6, 0.22], mz: 0 }, { k: 'star', x: p[0] + C(r) * 34 * s, y: p[1] + S(r) * 34 * s, age: 0, life: 6, s: 118 * s, c: [1, 0.66, 0.2], sh, r, mz: 34 * s });
      this.fx.push({ k: ray ? 'beam' : 'shot', x: p[0], y: p[1], x1: at[0], y1: at[1], age: 0, life: ray ? T + 6 * mv.beam : T + 1, T, s: 9 * s, c: col, mz: ray ? 0 : null });
      for (let i = 0; i < 6 * s; i++) { const b = r + (Math.random() - 0.5) * 0.9, v = 12 + Math.random() * 22; this.fx.push({ k: 'dart', x: p[0], y: p[1], vx: C(b) * v, vy: S(b) * v, g: 0.5, age: 0, life: 7 + Math.random() * 7, s: 3 + Math.random() * 4, c: [1, 0.8, 0.4] }); }
      const g = m.weapon(20, -14); this.fx.push({ k: 'dart', x: g[0], y: g[1], vx: -5 - Math.random() * 5, vy: -13 - Math.random() * 6, g: 1.5, age: 0, life: 24, s: 5, c: [1, 0.82, 0.45] });
      this.shake = Math.max(this.shake, 3 * s); if (s > 2) this.fx.push({ k: 'ring', x: this.x, y: -4, age: 0, life: 16, s: 300, c: [0.8, 0.75, 0.7] });
    }
    tick() { // siji frame 60fps
      const slow = this.stop > 0, e = this.e;
      this.shake = this.shake > 0.2 ? this.shake * 0.86 : 0;
      if (this.imp) this.imp--; if (e.flash && !this.on) e.flash--;
      if (this.comboT && !--this.comboT) { this.combo = 0; this.hooks.combo?.(0); }
      for (const k in this.flashT) if (this.flashT[k] > 0) this.flashT[k]--;
      const dt = slow ? 0.35 : 1;
      compact(this.fx, (q) => (q.age += dt) < q.life);
      if (slow) { this.stop--; this.camera(); return; } // hitstop: donya mandheg
      for (let i = 0; i < this.fx.length; i++) { const q = this.fx[i]; if (q.vx != null) { q.x += q.vx; q.y += q.vy; q.vx *= 0.92; q.vy = q.vy * 0.92 + (q.g || 0); } }
      if (!this.on) this.foePhys(e); this.idle++; if (!this.on) this.enemyTick();
      compact(this.trail, (t) => ++t.age < TRAIL);
      compact(this.ghosts, (q) => ++q.age < 14);
      this.moveTick();
    }
    /** Tiba, mabur, mantul: mungsuh siji neng bengkel (stage duwe dhewe: foeBody). */
    foePhys(e) {
      e.x += e.vx; e.vx *= 0.86; if (e.air) e.x = Math.min(e.x, FOE + 200); e.y += e.vy;
      const fly = e.air || e.down === 1; // LIE: awak sing mlumah luwih cedhak lemah tinimbang ngadeg
      if (e.y < (fly ? LIE : 0)) e.vy += e.air ? (e.spike ? 3 : this.airG()) : 1.5;
      else if (e.air) { if (e.vy > 0) this.boom(); }
      else { if (e.down === 1) { e.down = 2; e.pose.drop = (e.pose.drop || 0) + LIE; this.enemyPlay('down'); this.dust(e.x, 7, 0); this.shake = Math.max(this.shake, 6); } e.y = 0; e.vy = 0; }
      if ((!this.mv || this.mv.home) && !e.air && !e.down) e.x = lerp(e.x, FOE, 0.09);
    }
    moveTick() {
      const mv = this.mv, e = this.e;
      if (!mv) { if (this.next && !this.e.air && !this.e.down) { this.play(this.next); this.camera(); this.cape(); return; } this.dark = 0; this.aimD = 0; if (this.x !== this.home) this.x = Math.abs(this.x - this.home) < 1 ? this.home : lerp(this.x, this.home, 0.2); const to = this.idlePose(); if (this.blend > 0) { this.blend--; this.pose.w = nearDeg(this.pose.w, to.w); for (const q in to) to[q] = lerp(this.pose[q], to[q], 0.3); } this.pose = to; this.camera(); this.cape(); return; }
      const prev = this.f, f = ++this.f;
      const scratch = (this._pScratch ||= {});
      if (mv.trail && f > mv.trail[0] && f <= mv.trail[1] && this.parts.weapon?.length) {
        const L = this.parts.weapon[0].len;
        for (let i = 1; i <= 9; i++) { // sampling 9x saben frame ben lengkungane alus
          const t = prev + i / 9, m = solve(this.poseAt(t, scratch), this.rootAt(t));
          this.trail.push({ a: m.weapon(L * (mv.thrust ? 0.5 : 0.22), 0), b: m.weapon(L * 1.03, 0), age: 1 - i / 9 });
        }
      }
      this.x = this.rootAt(f); if (mv.fire) this.aimTick(mv, f);
      let hit = false, nh = null; const hits = mv.hit;
      for (let i = 0; i < hits.length; i++) { const h = hits[i]; if (h === f) hit = true; if (nh == null && h >= f) nh = h; }
      let fire = false, nf = null; const fires = mv.fire;
      if (fires) for (let i = 0; i < fires.length; i++) { const h = fires[i]; if (h === f) fire = true; if (nf == null && h >= f) nf = h; }
      const smear = (mv.trail && f > mv.trail[0] && f <= mv.trail[1]) || Math.abs(this.poseAt(f, scratch).sp % 360) > 8; // sabetan full 60fps, liyane ditahan
      let q = this.opt.step && !hit && !fire && !smear ? Math.min(mv.len, Math.ceil(f / 3) * 3) : f; // pose ditahan 3 frame kaya game arcade
      if (nh != null && q > nh) q = nh;
      if (nf != null && q > nf) q = nf;
      this.pose = this.poseAt(q);
      if (mv.ghost && f >= mv.ghost[0] && f <= mv.ghost[1] && f % 3 === 0) this.ghosts.push({ p: { ...this.pose }, x: this.x, age: 0 });
      this.dark = mv.dark && f >= mv.dark[0] && f <= mv.dark[1] ? Math.min(1, this.dark + 0.2) : Math.max(0, this.dark - 0.12);
      if (mv.enemyHits) {
        const h = hits[0], near = (mv.evade ? this.x0 + 130 : this.x) + (this.enemy?.def.reach || 330); if (f === 1) this.enemyPlay('atk');
        e.x = f <= h ? lerp(this.enemyFrom, near, EASE.in(f / h)) : lerp(near, FOE, EASE.io(clamp((f - h) / (mv.len - h), 0, 1)));
      }
      if (fire) this.shoot(mv);
      if (mv.fire) {
        let hasMz = false; for (let i = 0; i < this.fx.length; i++) if (this.fx[i].mz != null) { hasMz = true; break; }
        if (hasMz) { const m = solve(this.pose, this.x), p = this.muzzle(m), r = this.barrel(m); for (let i = 0; i < this.fx.length; i++) { const fxq = this.fx[i]; if (fxq.mz != null && Math.abs(r - (fxq.r0 ??= r)) < 0.2) { fxq.x = p[0] + C(r) * fxq.mz; fxq.y = p[1] + S(r) * fxq.mz; } } } // kilat & sinar tetep nempel pucuk laras
      }
      if (mv.charge && f >= mv.charge[0] && f <= mv.charge[1]) { // daya nglumpuk neng pucuk laras
        const p = this.muzzle(solve(this.pose, this.x)), k = (f - mv.charge[0]) / (mv.charge[1] - mv.charge[0]), a = Math.random() * 6.28, d = 90 + Math.random() * 90, c = this.gradeRgb || [1, 0.62, 0.2];
        this.fx.push({ k: 'dart', x: p[0] + C(a) * d, y: p[1] + S(a) * d, vx: -C(a) * d / 7, vy: -S(a) * d / 7, age: 0, life: 9, s: 4 + 5 * k, c }); if (f % 3 === 0) this.fx.push({ k: 'halo', x: p[0], y: p[1], age: 0, life: 6, s: 40 + 110 * k, c });
      }
      if (mv.slide && f >= mv.slide[0] && f <= mv.slide[1] && f % 2 === 0) this.dust(this.x + (this.rootAt(f + 1) < this.x ? -190 : 150), 2, this.rootAt(f + 1) < this.x ? 1 : -1);
      if (mv.sparks && f >= mv.sparks[0] && f <= mv.sparks[1]) for (let i = 0; i < 3; i++) this.fx.push({ k: 'dart', x: this.x + (i % 2 ? this.pose.fx : this.pose.nx), y: -8, vx: 14 + Math.random() * 20, vy: -3 - Math.random() * 11, g: 1, age: 0, life: 8 + Math.random() * 8, s: 3 + Math.random() * 3, c: [1, 0.72, 0.3] }); // percikan telapak nggesek lemah
      if (mv.burst?.includes(f)) { // njejak dash: bledug maju, garis angin nyabet awak
        this.dust(this.x + 60, 10, 1); this.fx.push({ k: 'ring', x: this.x + 40, y: -4, age: 0, life: 14, s: 230, c: [0.8, 0.8, 0.85] });
        for (let i = 0; i < 12; i++) this.fx.push({ k: 'dart', x: this.x - 120 + Math.random() * 260, y: -40 - Math.random() * 420, vx: 26 + Math.random() * 22, vy: 0, age: 0, life: 9 + Math.random() * 7, s: 2 + Math.random() * 2, c: [0.72, 0.8, 0.92] });
      }
      if (f === mv.land) { this.dust(this.x, 9, 0); this.shake = Math.max(this.shake, 6); }
      if (hit) this.onHit(mv, f);
      if (mv.thud) { const i = mv.thud.indexOf(f); if (i === 0) this.thud(this.x + this.pose.hx - 60, 1); else if (i > 0) { this.dust(this.x + this.pose.hx - 60, 7, 0); this.shake = Math.max(this.shake, 6); } }
      if (f === 2 && mv.gap != null) this.dust(this.x - 110, 5, -1);
      if (mv.slam && f === 9) this.dust(this.x, 8, 0);
      if (this.next && this.canCancel()) this.play(this.next);
      else if (f >= mv.len) {
        const n = this.next; this.mv = null; this.next = null;
        if (n) this.play(n); else if (Math.abs(this.x - this.home) > 30) this.play('hop'); else { this.x = this.home; this.blend = 8; this.hooks.move?.(null); }
      }
      this.camera(); this.cape();
    }
    idlePose() {
      const k = this.opt.step ? Math.floor(this.idle / 6) * 6 : this.idle, a = S(k * 0.085), b = S(k * 0.085 - 0.9);
      const G = this.set.guard; return this.hands({ ...G, hy: G.hy + a * 7, lean: G.lean + b * 1.6, yaw: G.yaw + b * 3, nu: G.nu + b * 4, nf: G.nf + b * 5, w: G.w + b * 5, fu: G.fu - b * 4, ff: G.ff - b * 4, head: -a * 1.5 });
    }
    /** Mlaku / mlayu ing pose 3/4. ph = fase (1 = rong langkah), k = kuwate 0..1, run 0 = mlaku, 1 = mlayu, G = pose ngadege, slip = adoh sing wis dilakoni sakwise gambar pungkasan (tlapak sing napak tetep nempel lemah). */
    stepPose(ph, k = 1, run = 0, G = this.set.guard, slip = 0) {
      const T = Math.PI * 2, gun = this.kind === 'gun', axe = this.kind === 'axe', sw = C(ph * T), smooth = (t) => t * t * (3 - 2 * t), P = [];
      if (run < 1) { // mlaku: kunci-kuncine diwaca saka klip warrior polos (15 gambar saben puteran)
        const n = walkFoot(ph, slip), f = walkFoot(ph + 0.5, slip), s = C((ph - 0.04) * T), bob = C((ph - 0.08) * T * 2);
        const p = { ...G, hx: 2, hy: 17 + bob * 7, ry: 0, lean: 4, head: -2, yaw: 30, hyaw: 30, nx: n.x, ny: n.y, na: n.a, fx: f.x, fy: f.y, fa: f.a };
        if (gun) Object.assign(p, { nu: G.nu + sw * 5, nf: G.nf + sw * 4, w: G.w - bob * 3 }); else if (axe) Object.assign(p, { nu: G.nu + sw * 5, w: G.w + sw * 4 });
        else Object.assign(p, (this.equip.weapon || 'none') === 'none' ? { nu: -4 - s * 16, nf: 18 - s * 21, w: 0 } : { nu: -6 - s * 12, nf: 16 - s * 14, w: 58 - s * 8 }, this.parts.shield?.length ? {} : { fu: 4 + s * 18, ff: 22 + s * 16 }); // tangan ngayun kosok balen karo sikil
        P.push(p);
      }
      if (run > 0) {
        // mlayu: ditiru saka klip Lv.42 (samping): awak doyong, tungkak nendhang mburi, ana wektu melayang, sikut nekuk 90 derajat
        const n = runFoot(ph), f = runFoot(ph + 0.5), h = ((ph * 2) % 1 + 1) % 1, air = h > 0.68 ? S(Math.PI * (h - 0.68) / 0.32) : 0, bob = C((ph - 0.42) * T * 2), s = C((ph + 0.03) * T);
        const p = { ...G, hx: 22, hy: 50 - bob * 16, ry: -air * 20, lean: 19, head: -9, yaw: 30, hyaw: 30, /* ajeg: dhadha, gulu, sirah lan tameng pundhak siji blok, ora mulur-mungkret */ nx: n.x, ny: n.y, na: n.a, fx: f.x, fy: f.y, fa: f.a };
        if (gun) Object.assign(p, { nu: G.nu + sw * 5, nf: G.nf + sw * 4, w: G.w - bob * 3 }); else if (axe) Object.assign(p, { nu: G.nu + sw * 5, w: G.w + sw * 4 });
        else Object.assign(p, { nu: -12 - s * 36, nf: 58 - s * 46, w: -20 - s * 12 }, this.parts.shield?.length ? {} : { fu: -8 + s * 36, ff: 62 + s * 46 }); // tangan ngayun kosok balen karo sikil
        P.push(p);
      }
      const q = {}; for (const a in G) q[a] = lerp(G[a], P[1] ? lerp(P[0][a], P[1][a], run) : P[0][a], k); q.go = 1; q.rn = run * k; return this.hands(q);
    }
    onHit(mv, f) {
      const last = f === mv.hit[mv.hit.length - 1], e = this.e, m = solve(this.pose, this.x), col = this.gradeRgb || [1, 0.7, 0.2];
      this.stop = (last && mv.lastStop) || mv.stop; this.shake = mv.shake * (last ? 1 : 0.6);
      if (mv.enemyHits) {
        const block = mv.enemyHits === 'block', p = block ? m.J.hand : [m.J.neck[0] + 20, m.J.neck[1] + 110];
        if (!mv.evade) this.spark(p[0] + 30, p[1] + 20, block ? [0.35, 0.95, 1] : [1, 0.25, 0.3], 1);
        this.hooks.hit?.({ kind: mv.enemyHits, evade: !!mv.evade, at: this.screen(p[0], p[1] - 120) }); return;
      }
      const tip = m.weapon((this.parts.weapon?.[0]?.len || 40) * 0.72, 0);
      e.vx = mv.push * (last ? 0.32 : 0.12); e.flash = 5; let scale = 1; const late = e.down || e.spike;
      if (late) scale = 0.5; // wis ngglethak: mung kena sithik, ora iso diangkat maneh
      else if (e.air || mv.lift) { // JUGGLE: angkat, terus saben hit nahan neng udara nganti wates
        const n = ++e.air, rise = Math.max(8, (this.kind === 'axe' ? 270 : 215) + (mv.lift ? 30 : 0) - n * 9 + Math.min(0, e.y)); scale = Math.max(0.4, 1 - (n - 1) * 0.08);
        e.spike = (last && mv.slam) || n >= JUGGLE_MAX ? 1 : 0;
        e.vy = e.spike ? 24 : -Math.sqrt(2 * this.airG() * rise); if (last && mv.impact && !mv.slam) e.vx = mv.push * 0.6;
        this.enemyPlay(n > 1 ? 'air2' : 'air');
      } else this.enemyPlay(last && mv.impact ? 'launch' : 'hit');
      if (last && mv.impact && this.opt.flash) this.imp = 4;
      if (!late) this.combo++; this.comboT = 90;
      if (mv.fire) this.spark(e.x - 60, this.aim?.[1] ?? -290, col, last && mv.impact ? 1.9 : mv.lift ? 1.2 : 0.75);
      else this.spark(clamp(tip[0], e.x - 90, e.x + 60), clamp(tip[1], e.y - 430, e.y - 120), col, last && mv.impact ? 1.9 : 1.15);
      if (mv.slam) { this.fx.push({ k: 'ring', x: e.x - 60, y: -4, age: 0, life: 20, s: 460, c: col }); this.dust(e.x - 90, 14, 0); }
      this.hooks.combo?.(this.combo);
      this.hooks.hit?.({ kind: 'dmg', base: scale * mv.dmg / (mv.hit.length > 1 ? 2 : 1), big: last && !!mv.impact, at: this.screen(e.x, -470 + e.y * 0.7) });
    }
    spark(x, y, c, s) {
      const sh = new Array(26); for (let i = 0; i < 26; i++) sh[i] = i % 2 ? 0.26 + Math.random() * 0.12 : 0.6 + Math.random() * 0.55;
      this.fx.push({ k: 'halo', x, y, age: 0, life: 12, s: 330 * s, c }, { k: 'star', x, y, age: 0, life: 9, s: 210 * s, c, sh, r: Math.random() * 6 });
      for (let i = 0; i < 16 * s; i++) {
        const a = -0.2 + (Math.random() - 0.5) * 3, v = (14 + Math.random() * 26) * s;
        this.fx.push({ k: 'dart', x, y, vx: C(a) * v, vy: S(a) * v, g: 0.9, age: 0, life: 12 + Math.random() * 12, s: 5 + Math.random() * 6, c: i % 3 ? c : [1, 1, 1] });
      }
    }
    dust(x, n, dir) {
      for (let i = 0; i < n; i++) this.fx.push({ k: 'puff', x: x + (Math.random() - 0.5) * 60, y: -8, vx: (dir || (i % 2 ? 1 : -1)) * (4 + Math.random() * 11), vy: -Math.random() * 3.4, age: 0, life: 16 + Math.random() * 12, s: 16 + Math.random() * 26, c: [0.62, 0.6, 0.66] });
    }
    camera() {
      const mv = this.mv, act = mv && mv.gap != null, c = this.cam, k = this.stop ? 0.22 : 0.1;
      const mid = act ? lerp(this.x + this.pose.hx, this.e.x, 0.52) : (this.x + this.e.x) / 2;
      c.x = lerp(c.x, clamp(mid, -330, 330), k); const air = act && mv.slam && this.f < mv.hit[0], high = Math.min(0, this.parts.weapon?.[0] ? solve(this.pose, this.x).weapon(this.parts.weapon[0].len, 0)[1] + 760 : 0);
      const far = this.kind === 'gun' ? clamp(880 / (Math.max(this.e.x, FOE) - this.x), 0.7, 1) : 1, mz = air ? 0.94 : act ? mv.zoom : 1; // gunner: saya adoh saya zoom out
      c.z = lerp(c.z, (far < 1 ? Math.min(mz, 1) * Math.max(far, mz < 0.95 ? 0.8 : 0) : mz) * (this.stop && act ? 1.06 : 1), k);
      c.y = lerp(c.y, this.eye / far + (c.z / far - 1) * 210 + this.pose.ry * 0.2 + high * 0.4 + this.e.y * 0.22, k);
      this.roll = lerp(this.roll, act && this.stop && mv.impact ? -0.035 : 0, 0.2);
    }
    cape() { // jubah: rante verlet, obah susulan dhewe
      if (!this.parts.mantle?.length) { this.chain = null; return; }
      const r = solve(this.pose, this.x).capeRoot, N = 7, L = 56; r[0] -= 14;
      if (!this.chain) this.chain = Array.from({ length: N }, (_, i) => ({ x: r[0] - i * 14, y: r[1] + i * L, px: r[0] - i * 14, py: r[1] + i * L }));
      const c = this.chain;
      for (let i = 1; i < N; i++) {
        const q = c[i], vx = clamp((q.x - q.px) * 0.9, -34, 34), vy = clamp((q.y - q.py) * 0.9, -34, 34);
        q.px = q.x; q.py = q.y; q.x += vx - 0.75 - 0.5 * S(this.idle * 0.07 + i * 0.7); q.y += vy + 2.1;
      }
      c[0].x = c[0].px = r[0]; c[0].y = c[0].py = r[1];
      for (let k = 0; k < 8; k++) for (let i = 1; i < N; i++) {
        const a = c[i - 1], b = c[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - L) / d, s = i === 1 ? 0 : 0.5;
        a.x += dx * m * s; a.y += dy * m * s; b.x -= dx * m * (1 - s); b.y -= dy * m * (1 - s); if (b.y > -14) b.y = -14;
      }
    }

    /* ---------- gambar ---------- */
    screen(x, y) { const w = this.cv.clientWidth, s = w / this.view * this.cam.z; return [(x - this.cam.x) * s + w / 2, (y - this.cam.y) * s + w / this.asp / 2]; }
    use(P) {
      const gl = this.gl, u = P.u; gl.useProgram(P.p);
      gl.uniform4f(u.cam, this.cam.x + this.off[0], this.cam.y + this.off[1], 2 / this.view * this.cam.z, this.asp); gl.uniform2f(u.rol, C(this.roll), S(this.roll)); gl.uniform1f(u.mir, this.mir || 0); return u; // mir = 1: madhep kosok balen (stage)
    }
    tris(a, strip) {
      const gl = this.gl, n = a.length; if (!n) return;
      if (a instanceof Float32Array) { gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); }
      else {
        if (n > TRIS.length) { let cap = TRIS.length; while (cap < n) cap *= 2; TRIS = new Float32Array(cap); }
        for (let i = 0; i < n; i++) TRIS[i] = a[i];
        gl.bufferData(gl.ARRAY_BUFFER, TRIS.subarray(0, n), gl.STREAM_DRAW);
      }
      gl.drawArrays(strip ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, n / 8);
    }
    mesh(tex, map, nx, ny, col, cull = false, lit = 0, shade = null) {
      const gl = this.gl, U = this.P.tex.u, G = GRID, sh = shade && this.opt.volume;
      gl.uniform1f(U.sh, 0); gl.uniform1f(U.lit, this.opt.volume ? lit : 0); if (lit) this.bindForm(tex);
      const gridFn = !sh && map.fill;
      if (gridFn) {
        gridFn(tex, nx, ny, G, col);
      } else {
        let o = 0; for (let j = 0; j <= ny; j++) { const y = tex.y + tex.h * j / ny; for (let i = 0; i <= nx; i++) { const x = tex.x + tex.w * i / nx, q = map(x, y), k = sh ? shade(x, y) : 1; G[o] = q[0]; G[o + 1] = q[1]; G[o + 2] = i / nx; G[o + 3] = j / ny; G[o + 4] = col[0] * k; G[o + 5] = col[1] * k; G[o + 6] = col[2] * k; G[o + 7] = col[3]; o += 8; } } // saben titik diitung sepisan
      }
      gl.bindTexture(gl.TEXTURE_2D, this.texture(tex.canvas)); this.grid(nx, ny, cull);
    }
    /** Jala GRID -> segitelu, dikirim sepisan. cull = sisih sing wis mburi ora digambar. */
    grid(nx, ny, cull) {
      const gl = this.gl, G = GRID, V = VERT, R = (nx + 1) * 8; let n = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * R + i * 8, b = a + 8, d = a + R, e = d + 8; if (cull && (G[b] - G[a]) * (G[d + 1] - G[a + 1]) - (G[b + 1] - G[a + 1]) * (G[d] - G[a]) <= 0) continue;
        for (let c = 0; c < 8; c++) { V[n + c] = G[a + c]; V[n + 8 + c] = V[n + 24 + c] = G[b + c]; V[n + 16 + c] = V[n + 40 + c] = G[d + c]; V[n + 32 + c] = G[e + c]; } n += 48;
      }
      if (n) { gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, n), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n / 8); }
    }
    bindForm(tex) {
      const gl = this.gl, U = this.P.tex.u, f = this.form(tex.canvas), t = this.texture(f.canvas);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(U.nt, f.nt[0], f.nt[1], f.nt[2], f.nt[3]); gl.uniform2f(U.ns, f.ns[0], f.ns[1]); return f;
    }
    /** Bayangan alus sing mung tiba neng part sing wis kegambar neng ngisore. */
    shadow(tex, map, nx, ny, a) {
      const gl = this.gl, U = this.P.tex.u, f = this.bindForm(tex), G = GRID, X = tex.x - tex.w * f.px, Y = tex.y - tex.h * f.py, W = tex.w * (1 + 2 * f.px), H = tex.h * (1 + 2 * f.py);
      if (map.fillShadow) {
        map.fillShadow(X, Y, W, H, f.nt, nx, ny, G);
      } else {
        let o = 0;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const q = map(X + W * i / nx, Y + H * j / ny); G[o] = q[0] - 7; G[o + 1] = q[1] + 10; G[o + 2] = (i / nx - f.nt[2]) / f.nt[0]; G[o + 3] = (j / ny - f.nt[3]) / f.nt[1]; G[o + 4] = G[o + 5] = G[o + 6] = 0; G[o + 7] = 1; o += 8; }
      }
      gl.bindTexture(gl.TEXTURE_2D, this.texture(f.canvas)); // unit 0 ojo nganti isih nyekel tekstur FBO sing lagi digambari
      gl.uniform1f(U.sh, a); gl.blendFunc(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA); this.grid(nx, ny); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.sh, 0);
    }
    /** Gambar siji klompok lempengan 3D: awak mung ngisi kedalaman, terus lempengan, banjur ditempel neng lapisan karakter. */
    solid(q, at, k, yaw, tilt, col) {
      const gl = this.gl, M = this.ms, u = this.use(this.P.solid), W = this.W, H = this.H;
      const vao = (a) => { let r = this.vao.get(a); if (!r) { r = gl.createVertexArray(); gl.bindVertexArray(r); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); [[3, 0], [3, 12], [2, 24], [1, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); }); this.vao.set(a, r); } gl.bindVertexArray(r); return a.length / 9; };
      const tex = this.texture(q.tex.canvas); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform4f(u.at, at[0], at[1], k, 0); gl.uniform3f(u.yw, yaw, tilt, 0); gl.uniform3f(u.tone, col[0], col[1], col[2]); gl.uniform4f(u.flash, 1, 1, 1, Math.min(1, (this.flashT[q.slot] || 0) / 9));
      gl.bindFramebuffer(gl.FRAMEBUFFER, M.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false); gl.drawArrays(gl.TRIANGLES, 0, vao(q.solid.o)); gl.colorMask(true, true, true, true); gl.drawArrays(gl.TRIANGLES, 0, vao(q.solid.v));
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, M.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, M.out); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); const c = this.P.copy; gl.useProgram(c.p); gl.uniform4f(c.u.cam, 0, 0, 1, 1); gl.uniform2f(c.u.rol, 1, 0); gl.bindTexture(gl.TEXTURE_2D, M.tex);
      const s = 2 / this.view * this.cam.z, quad = (x, y) => this.tris([-1 + x, -1 + y, 0, 1, 1, 1, 1, 1, 1 + x, -1 + y, 1, 1, 1, 1, 1, 1, -1 + x, 1 + y, 0, 0, 1, 1, 1, 1, 1 + x, 1 + y, 1, 0, 1, 1, 1, 1], true);
      if (this.opt.volume) { gl.uniform1f(c.u.sh, 0.45); gl.blendFunc(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA); quad(-4 * s, 7 * s * this.asp); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } // bayangan nempel awak
      gl.uniform1f(c.u.sh, 0); quad(0, 0); this.use(this.P.tex);
    }
    hero(pose, X, chain) {
      if (pose.view && window.ArcadeFacing?.loaded(this.equip || {})) { this.use(this.P.tex); return window.ArcadeFacing.draw(this, pose, X); } // madhep ngarep / geger: boneka dhewe (facing.js)
      const b0 = (q) => q.bone === 'torso';
      const gl = this.gl, m = solve(pose, X), u = this.use(this.P.tex);
      // tangan tameng sing diayunke mburi digambar neng mburi awak
      const back = pose.ff < 48, isArm = (q) => q.bone === 'fFore' || (q.bone === 'shield' && !this.duo);
      const turned = pose.yaw > 88, lift = (q) => (q.bone === 'weapon' && m.away ? 5 : q.bone === 'shield' && this.duo ? (turned ? 45.5 : 5) : q.bone === 'cape' && turned ? 45 : q.z); // awak muter: jubah neng ngarep, bilah sing ngadoh neng mburi
      const list = m.away || turned || this.duo ? (this._list ||= []) : this.drawList;
      if (list !== this.drawList) { list.length = 0; for (let i = 0; i < this.drawList.length; i++) list.push(this.drawList[i]); list.sort((a, b) => lift(a) - lift(b)); }
      let order = list;
      if (back) {
        order = (this._order ||= []); order.length = 0;
        for (let i = 0; i < list.length; i++) if (lift(list[i]) < 10) order.push(list[i]);
        for (let i = 0; i < list.length; i++) if (isArm(list[i])) order.push(list[i]);
        for (let i = 0; i < list.length; i++) if (lift(list[i]) >= 10 && !isArm(list[i])) order.push(list[i]);
      }
      const col = (this._col4 ||= [1, 1, 1, 1]);
      for (let oi = 0; oi < order.length; oi++) {
        const q = order[oi];
        if (q.own && b0(q) && !!q.back !== turned) continue; // dhadha: gambar ngarep utawa geger
        if (q.bone === 'nHand' || q.bone === 'nHandA' ? (pose.um ? q.bone !== 'nHand' : q.hold !== (pose.gr || 0) || (q.hold && !m[q.bone])) : (q.hold != null && !q.dyed && q.hold !== (q.own && q.bone === 'nFore' && !pose.gb ? 0 : pose.gr || 0)) || (q.hold && !m[q.bone])) continue; // tangan & lengen miturut gaman
        if (q.arm != null && q.arm !== (pose.k2 === 1 ? 1 : 0)) continue; // kapak nganggo lengen ngarep K2
        if ((q.two && !m[q.bone]) || (q.grip && (m.fGripK || m.fGripK2 || m.fGripB)) || (q.bone === 'nHand' && (m.nHandK || m.nHandS)) || (q.shut && !(this.duo ? pose.two > 0.5 : this.parts.shield?.length || pose.fi)) || (q.open && !this.duo && (this.parts.shield?.length || pose.fi))) continue; // tangan mbukak ndhelik neng mburi tameng
        if ((q.walk && !pose.nw) || (q.still && pose.nw)) continue; // buntut celana: mung mlaku, tarung tetep asline
        if ((q.palm && !(pose.fi && pose.nw)) || (q.grip && !(pose.fi && !pose.nw) && !(this.duo && pose.two > 0.5)) || (q.open && this.duo && pose.two > 0.5)) continue; // tangan adoh: nggegem mung yen nyekel gagang
        if (q.bare && !q.dyed && this.parts.armor?.length) continue; // armor duwe tameng pundhak dhewe
        if (this.opt.solid ? q.flat : q.solid) continue; // versi gepeng <-> versi 3D
        gl.uniform4f(u.flash, 1, 1, 1, Math.min(1, (this.flashT[q.slot] || 0) / 9));
        const b = q.bone, far = b[0] === 'f', s = far ? (/^f(Upper|Fore|Hand|Grip)/.test(b) ? 0.82 : 0.6) : b === 'cape' || b === 'tail' ? 0.62 : b === 'nUpper' || b === 'nFore' || b.startsWith('nHand') ? 1.08 : 1;
        col[0] = s; col[1] = s; col[2] = far ? s * (s > 0.7 ? 1.05 : 1.12) : s; col[3] = 1;
        if (q.own && b !== 'torso' && b !== 'pelvis') for (let i = 0; i < 3; i++) col[i] *= 0.86; // gambare wis duwe padhang-peteng dhewe
        if (this.opt.solid && q.dyed && b === 'torso' && this.parts.armor?.[0]?.solid) { col[0] *= 0.6; col[1] *= 0.62; col[2] *= 0.68; } // awak ngisor lempengan peteng, dadi armor-e metu
        if (this.opt.solid && q.bare && q.dyed && this.parts.armor?.[0]?.solid?.ball) for (let i = 0; i < 3; i++) col[i] *= this.parts.armor[0].solid.ball; // bal pundhak luwih peteng tinimbang lempengane
        if (q.solid) { const s3 = m.solid[b]; this.solid(q, s3.at, s3.k, Math.max(VIEW - SWING - 38 * D, pose.yaw * D), s3.r, col); continue; }
        if (b === 'cape') {
          if (!chain) continue;
          const N = chain.length - 1, w = 0.62 + 0.38 * C(pose.yaw * D);
          const dir = (i) => { const a = chain[Math.max(0, i - 1)], c = chain[Math.min(N, i + 1)]; return Math.atan2(c.x - a.x, c.y - a.y); };
          this.mesh(q.tex, (x, y) => {
            const t = clamp((y - q.tex.y) / q.tex.h, 0, 1) * N, i = Math.min(N - 1, Math.floor(t)), k = t - i, d = lerp(dir(i), dir(i + 1), k), o = (x - AXIS) * w;
            return [lerp(chain[i].x, chain[i + 1].x, k) + o * C(d), lerp(chain[i].y, chain[i + 1].y, k) - o * S(d)];
          }, 5, 18, col);
        } else if (b === 'torso' || b === 'pelvis') {
          const half = Math.max(92, AXIS - q.tex.x, q.tex.x + q.tex.w - AXIS), base = b === 'torso' ? 46 : 40, yw = (b === 'torso' ? pose.yaw : pose.hyaw) * D;
          if (!q.depth) { // bodi asli: tabung ngetutake wangun awak
            const T = b === 'torso' ? TORSO : PELVIS;
            this.mesh(q.tex, q.back ? m.torsoBack : m[b + 'Body'], 24, 20, col, true, 0.4, (x, y) => { let w = b === 'torso' ? lerp(pose.hyaw * D, yw, clamp((262 - y) / 110, 0, 1)) - VIEW : yw - VIEW; w = q.back ? 0 : Math.max(-SWING, w); return 0.46 + 0.5 * Math.max(0, C(wrap(x - AXIS, w, girth(T, y), b === 'torso' ? deep(y) : 0.62) + w - 0.35)); });
            continue;
          }
          if (q.wrap) { const g = q.wrap > 0 ? m.loin(m.belt(q.R, 1)) : m.belt(q.R, -1); if (this.opt.volume) this.shadow(q.tex, g, 12, 12, 0.5);
            this.mesh(q.tex, g, 28, 24, col, true, 0.75, (x) => q.wrap < 0 ? 0.72 : 0.62 + 0.42 * Math.max(0, C(Math.asin(clamp((x - AXIS) / q.R, -1, 1)) + yw - 0.5))); continue; }
          const at = m[b + (pose.nw ? 'Face' : 'At')](half, base * q.depth), map = b === 'pelvis' ? m.loin(at) : at, rows = b === 'pelvis' ? 24 : 12;
          if (this.opt.volume) this.shadow(q.tex, map, 10, b === 'pelvis' ? 16 : 8, 0.5);
          this.mesh(q.tex, map, 18, rows, col, true, 0.75, (x) => 0.62 + 0.42 * Math.max(0, C(Math.asin(clamp((x - AXIS) / half, -1, 1)) + yw - 0.5))); // awak tabung: sisih adoh cahya luwih peteng
        } else {
          const map = b === 'head' ? (this.opt.solid && this.parts.armor?.[0]?.solid ? m.headSolid : q.own ? m.headBody : m.headFlat) : b === 'shield' && this.duo ? m.shieldBack : q.cuff ? m[b + 'Cuff'] : pose.nw && q.slot === 'boots' && !q.dyed && m[b + 'Raw'] ? m[b + 'Raw'] : q.hug ? m[b + 'Hug'](...(pose.nw && q.hugW || q.hug)) : q.tight ? m[b + 'Tight'] : q.bare ? m[b + 'Body'] : (q.own && (q.rig ? m.rigidArm[b] : q.hold && b === 'nFore' ? m.rigidFore : m.stiff[b])) || m[b], g = q.cuff ? [4, 16] : b === 'shield' ? [6, 1] : /Upper|Fore|Thigh|Shin|Hand/.test(b) ? [4, 16] : [1, 1];
          if (this.opt.volume && !q.dyed) this.shadow(q.tex, map, g[0], g[1], b === 'weapon' || b === 'shield' ? 0.6 : 0.5);
          if (this.opt.volume && (b === 'weapon' || b === 'shield')) for (const o of [6, 4, 2]) { // pinggiran kandel
            const e = 0.42 - o * 0.03; this.mesh(q.tex, (x, y) => { const t = map(x, y); return [t[0] - o, t[1] + o * 0.6]; }, g[0], g[1], [col[0] * e, col[1] * e, col[2] * e, col[3]]);
          }
          this.mesh(q.tex, map, g[0], g[1], col, false, b === 'weapon' ? 0.45 : q.own ? 0.5 : b === 'head' ? 0.7 : 0.9);
        }
      }
    }
    layer(draw, { solid, alpha = 1, rim, ink = 1 }) {
      const gl = this.gl, P = this.P.comp, u = P.u;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.cast?.(alpha, ink); gl.useProgram(P.p); // cast = bayangan awak neng lemah (stage)
      gl.uniform4f(u.cam, 0, 0, 1, 1); gl.uniform2f(u.rol, 1, 0); gl.uniform2f(u.px, 1 / this.W, 1 / this.H); gl.uniform1f(u.r, this.W / this.view * this.cam.z * 3.4);
      if (solid) gl.uniform4f(u.solid, solid[0], solid[1], solid[2], solid[3]); else gl.uniform4f(u.solid, 0, 0, 0, 0);
      gl.uniform1f(u.al, alpha);
      if (rim) gl.uniform3f(u.rim, rim[0], rim[1], rim[2]); else gl.uniform3f(u.rim, 0, 0, 0);
      gl.uniform1f(u.ink, ink);
      gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
      this.tris(QUAD_STD, true);
    }
    fxKind(k) { const u = this.use(this.P.fx); this.gl.uniform1i(u.kind, k); }
    disc(x, y, rx, ry, c, a, kind = 2) {
      this.fxKind(kind); const v = TMPV; v.length = 0; const c0 = c[0], c1 = c[1], c2 = c[2];
      for (let i = 0; i < 28; i++) {
        const cp = COS28[i], sp = SIN28[i], cq = COS28[i + 1], sq = SIN28[i + 1];
        v.push(x, y, 0, 0, c0, c1, c2, a, x + cp * rx, y + sp * ry, cp, sp, c0, c1, c2, a, x + cq * rx, y + sq * ry, cq, sq, c0, c1, c2, a);
      }
      this.tris(v);
    }
    render() {
      const gl = this.gl, g = this.gradeRgb || [1, 0.7, 0.2], imp = this.imp > 0, inv = this.imp > 2, r = this.shake;
      this.off = this.stop ? [(Math.random() - 0.5) * r * 2.2, (Math.random() - 0.5) * r * 1.6] : [S(this.idle * 2.3) * r, C(this.idle * 1.9) * r];
      gl.viewport(0, 0, this.W, this.H);
      gl.clearColor(...(imp ? (inv ? [0.02, 0.02, 0.04] : [1, 1, 1]) : [0.03, 0.05, 0.09]), 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (this.bg && !imp) {
        const u = this.use(this.P.tex), k = 0.62 * (1 - this.dark * 0.82), z = this.cam.z, r = this.bg.height / this.bg.width, vw = this.view / z / 2 + 60, vh = this.view / this.asp / z / 2 + 40;
        // latar luwih adoh tinimbang petarung: melu cilik separo pas zoom out, lan mesthi nutup sak layar
        const w = Math.max(2560 * Math.max(1, z ** -0.5), 2 * (vw + Math.abs(this.cam.x) * 0.65), (vh - this.cam.y - 190) / (0.62 * r)), h = w * r; gl.uniform4f(u.flash, 0, 0, 0, 0);
        this.mesh({ canvas: this.bg, x: this.cam.x * 0.35 - w / 2, y: -h * 0.62 - 190, w, h }, (x, y) => [x, y], 1, 1, [k, k, k * 1.06, 1]);
        this.fxKind(0); const row = (y, a) => [-2800, y, 0, 0, 0.02, 0.03, 0.06, a, 2800, y, 0, 0, 0.02, 0.03, 0.06, a];
        this.tris([...row(-150, 0), ...row(-40, 0.75), ...row(500, 1)], true);
      }
      if (!imp) { const k = 1 + this.pose.ry / 500; this.disc(this.x + this.pose.hx * 0.5, -4, 210 * k, 30 * k, [0, 0, 0], 0.85); const t = clamp((this.e.pose.tum || 0) / 85, 0, 1); this.disc(this.e.x + 20 * t, -4 + 26 * t, 190 + 110 * t, 28 + 10 * t, [0, 0, 0], 0.8 + 0.15 * t); }
      if (this.dark > 0.05) {
        this.fxKind(0); const v = [];
        for (let i = 0; i < 22; i++) { const y = -640 + ((i * 97.3 + this.f * 61) % 640), x = -1300 + ((i * 413 + this.f * 190) % 2600); v.push(x, y, 0, 0, ...g, this.dark * 0.5, x + 420, y + 2, 0, 0, ...g, 0, x, y + 5, 0, 0, ...g, this.dark * 0.5); }
        this.tris(v);
      }
      const solid = imp ? (inv ? [1, 1, 1, 1] : [0.03, 0.03, 0.06, 1]) : null;
      const foe = () => {
        const e = this.e, en = this.enemy, jx = this.stop && this.mv?.gap != null ? (this.stop % 2 ? 9 : -9) : 0, m = EN.solve(en, e.pose, e.x + jx, e.y, this.idle);
        this.layer(() => {
          const u = this.use(this.P.tex); gl.uniform4f(u.flash, 1, 1, 1, e.flash > 2 ? 0.85 : 0);
          if (this.opt.skin) for (const l of en.layers) { const s = l.shade || 1, g = l.grid || [14, 14]; if (this.opt.volume && en.layers.length > 2) this.shadow(l.tex, m.maps[l.id], g[0], g[1], 0.45); this.mesh(l.tex, m.maps[l.id], g[0], g[1], [s, s, s, 1], false, en.layers.length > 2 ? 0.6 : 0.3); }
        }, { solid, rim: en.def.rim, alpha: e.pose.al ?? 1 });
        this.enemyJ = m.J;
      }, front = this.e.clip === 'atk'; // pas nyerang, mungsuh ana neng ngarep
      if (this.enemy && !front) foe();
      for (const q of this.ghosts) this.layer(() => this.hero(q.p, q.x, null), { solid: [...g, 1], alpha: (1 - q.age / 14) * 0.42, ink: 0 });
      const pulse = 0.75 + 0.25 * S(this.idle * 0.12), glow = (a) => {
        if (!this.glow || imp || !this.opt.skin) return;
        const u = this.use(this.P.tex); gl.uniform4f(u.flash, 0, 0, 0, 0); gl.blendFunc(gl.ONE, gl.ONE);
        this.mesh(this.glow, solve(this.pose, this.x).weapon, 1, 1, [a, a, a, 1]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      };
      glow(0.95 * pulse);
      const X = this.x + (this.stop && this.mv?.enemyHits ? (this.stop % 2 ? 5 : -5) : 0);
      if (this.opt.skin) this.layer(() => this.hero(this.pose, X, this.chain), { solid, rim: [0.42, 0.5, 0.62] });
      glow(0.1 * pulse);
      if (this.enemy && front) foe();
      if (this.opt.bones || !this.opt.skin) this.bones();
      this.drawTrail(imp ? [1, 1, 1] : g); this.drawFx(imp);
    }
    bones() {
      const m = solve(this.pose, this.x), J = m.J, n = [1, 0.62, 0.15], f = [0.25, 0.6, 1], c = [0.9, 0.95, 1]; this.fxKind(0);
      const L = (a, b, w, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, x = -dy / d * w, y = dx / d * w, v = (p, s) => [p[0] + x * s, p[1] + y * s, 0, 0, ...k, 1]; this.tris([...v(a, 1), ...v(a, -1), ...v(b, 0.55), ...v(b, -0.55)], true); };
      const toe = (a) => [a[0] + 60, a[1] + 60];
      for (const [a, b, w, k] of [[J.fS, J.fE, 9, f], [J.fE, J.hand, 8, f], [J.fH, J.fK, 11, f], [J.fK, J.fA, 9, f], [J.fA, toe(J.fA), 7, f], [J.pel, J.waist, 12, c], [J.waist, J.neck, 13, c], [J.neck, m.headFlat(AXIS, 20), 16, c],
        [J.nS, J.fS, 6, c], [J.nH, J.fH, 6, c], [J.nH, J.nK, 11, n], [J.nK, J.nA, 9, n], [J.nA, toe(J.nA), 7, n], [J.nS, J.nE, 10, n], [J.nE, J.grip, 9, n]]) L(a, b, w, k);
      const wl = this.parts.weapon?.[0]?.len; if (wl) L(J.grip, m.weapon(wl, 0), 5, [1, 0.25, 0.35]);
      for (const k in J) this.disc(J[k][0], J[k][1], 9, 9, [1, 1, 1], 1, 0);
      if (this.enemy) for (const j of Object.values(this.enemyJ || {})) { this.fxKind(0); for (let i = 1; i < j.length; i++) L(j[i - 1], j[i], 8, [0.45, 1, 0.45]); for (const q of j) this.disc(q[0], q[1], 8, 8, [1, 1, 1], 1, 0); }
    }
    drawTrail(c) {
      const t = this.trail; if (t.length < 2) return; this.fxKind(1); const v = TMPV; v.length = 0; const c0 = c[0], c1 = c[1], c2 = c[2];
      for (let i = 0; i < t.length; i++) { const q = t[i], k = clamp(q.age / TRAIL, 0, 1), s = k * 0.7; v.push(lerp(q.a[0], q.b[0], s), lerp(q.a[1], q.b[1], s), k, 0, c0, c1, c2, 1, q.b[0], q.b[1], k, 1, c0, c1, c2, 1); }
      this.tris(v, true);
    }
    drawFx(imp) {
      const v = TMPV, fx = this.fx;
      for (let fi = 0; fi < fx.length; fi++) {
        const q = fx[fi], k = q.age / q.life, c = imp ? [0.5, 0.5, 0.5] : q.c, c0 = c[0], c1 = c[1], c2 = c[2];
        if (q.k === 'halo' && !imp) this.disc(q.x, q.y, q.s * (0.6 + k), q.s * (0.6 + k), c, 0.55 * (1 - k));
        else if (q.k === 'puff') this.disc(q.x, q.y, q.s * (1 + k), q.s * (0.8 + k * 0.6), c, 0.5 * (1 - k));
        else if (q.k === 'star') {
          const s = q.s * (0.55 + EASE.out(k) * 0.7), w = 1 - k * k, n = q.sh.length; if (w < 0.15) continue; this.fxKind(0);
          const step = 6.2832 / n;
          for (let pass = 0; pass < 2; pass++) {
            const m = pass ? 0.66 : 1, r0 = pass ? 1 : c0, r1 = pass ? 1 : c1, r2 = pass ? 1 : c2;
            v.length = 0;
            const sw = s * m * w;
            let pa = q.r, pr = q.sh[0] * sw, px = q.x + C(pa) * pr, py = q.y + S(pa) * pr * 0.82;
            for (let i = 0; i < n; i++) {
              const ni = (i + 1) % n, na = (i + 1) * step + q.r, nr = q.sh[ni] * sw, nx = q.x + C(na) * nr, ny = q.y + S(na) * nr * 0.82;
              v.push(q.x, q.y, 0, 0, r0, r1, r2, 1, px, py, 0, 0, r0, r1, r2, 1, nx, ny, 0, 0, r0, r1, r2, 1);
              px = nx; py = ny;
            }
            this.tris(v);
          }
        } else if (q.k === 'shot' || q.k === 'beam') { // peluru: garis padhang mlaku; sinar: garis wutuh sing ngurus
          this.fxKind(0); const t = clamp(q.age / q.T, 0, 1), dx = q.x1 - q.x, dy = q.y1 - q.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, f = q.k === 'beam' ? clamp((q.life - q.age) / (q.life - q.T), 0, 1) : 1, a = q.k === 'beam' ? 0 : clamp(t - 0.3, 0, 1);
          const X = q.x + dx * t, Y = q.y + dy * t, x = q.x + dx * a, y = q.y + dy * a, ux = dx / d, uy = dy / d;
          for (let pass = 0; pass < 3; pass++) {
            const w = (pass === 0 ? 2.1 : pass === 1 ? 1.15 : 0.55) * q.s * f;
            const cr = pass === 2 && !imp ? 1 : c0, cg = pass === 2 && !imp ? 1 : c1, cb = pass === 2 && !imp ? 1 : c2;
            const al = pass === 0 ? 0.45 : 1, tail = q.k === 'beam' ? al : 0;
            v.length = 0;
            v.push(
              x + nx * w * 0.5, y + ny * w * 0.5, 0, 0, cr, cg, cb, tail,
              x - nx * w * 0.5, y - ny * w * 0.5, 0, 0, cr, cg, cb, tail,
              X + nx * w, Y + ny * w, 0, 0, cr, cg, cb, al,
              X - nx * w, Y - ny * w, 0, 0, cr, cg, cb, al,
              X + ux * w * 3, Y + uy * w * 3, 0, 0, cr, cg, cb, al
            );
            this.tris(v, true);
          }
          if (!imp && q.k === 'shot') this.disc(X, Y, q.s * 5, q.s * 5, c, 0.5);
        } else if (q.k === 'dart') {
          this.fxKind(0); const d = Math.hypot(q.vx, q.vy) || 1, x = q.vx / d, y = q.vy / d, l = d * 3 + 8, w = q.s * (1 - k);
          const ax = q.x - y * w, ay = q.y + x * w, bx = q.x + y * w, by = q.y - x * w;
          v.length = 0;
          v.push(
            q.x + x * l * 0.4, q.y + y * l * 0.4, 0, 0, c0, c1, c2, 1,
            ax, ay, 0, 0, c0, c1, c2, 1,
            bx, by, 0, 0, c0, c1, c2, 1,
            q.x - x * l, q.y - y * l, 0, 0, c0, c1, c2, 0.2,
            ax, ay, 0, 0, c0, c1, c2, 1,
            bx, by, 0, 0, c0, c1, c2, 1
          );
          this.tris(v);
        } else if (q.k === 'ring') {
          this.fxKind(0); v.length = 0; const r = q.s * EASE.out(k), w = 46 * (1 - k), al = 1 - k;
          for (let i = 0; i <= 40; i++) { const ca = COS40[i], sa = SIN40[i]; v.push(q.x + ca * r, q.y + sa * r * 0.16, 0, 0, c0, c1, c2, al, q.x + ca * (r + w), q.y + sa * (r + w) * 0.16 - w * 0.4, 0, 0, 1, 1, 1, al); }
          this.tris(v, true);
        }
      }
    }
    /** Pose diam neng frame tartamtu, kanggo sketch / screenshot. */
    freeze(name, f) { this.reset(); this.play(name); const mv = this.mv; while (this.mv === mv && this.f < f) this.tick(); this.stop = 0; }
  }
  window.ArcadeRig = { walkFoot, runFoot, RUNLEN, Rig, solve, HOME, FOE, LIE };
})();
