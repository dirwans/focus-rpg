/* KUTHA ARCTRON — wujud 3D: gedhong, lapak, reaktor, lampu. Kabeh digawe saka rumus, ora ana file model.
 * Saben titik = posisi 3, lereng 3, bahan 3: [jinis, werna, padhang]. jinis 0 = lempengan mesin, 1 = lampu, 2 = logam peteng alus, 3 = kristal flux.
 * Z negatif = madhep kamera. */
(function () {
  const S = Math.sin, C = Math.cos, PI2 = Math.PI * 2;
  const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const PANEL = [0, 0, 1], DARK = [2, 0, 1], lit = (h, b = 1) => [1, h, b];

  class Kit {
    constructor() { this.v = []; }
    tri(a, b, c, m, n) { n ||= unit(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) this.v.push(...p, ...n, ...m); }
    /** Bidang papat titik; away = titik njero, supaya lerenge mesthi madhep metu. */
    quad(a, b, c, d, m, away) { let n = unit(cross(sub(b, a), sub(d, a))); if (away) { const o = sub(a, away); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = n.map((q) => -q); } this.tri(a, b, c, m, n); this.tri(a, c, d, m, n); }
    box(x0, y0, z0, x1, y1, z1, m = PANEL, b = 0) { // b = pinggir dipapras
      const o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], F = (X0, Y0, X1, Y1, z) => [[X0, Y0, z], [X1, Y0, z], [X1, Y1, z], [X0, Y1, z]], f = F(x0 + b, y0 + b, x1 - b, y1 - b, z0), g = F(x0, y0, x1, y1, z0 + b), k = F(x0, y0, x1, y1, z1);
      this.quad(...f, m, o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (b) this.quad(f[i], f[j], g[j], g[i], m, o); this.quad(g[i], g[j], k[j], k[i], m, o); }
    }
    /** Wangun [x, y] ditarik mundur saka z0 menyang z1, pinggir ngarep dipapras b. */
    plate(P, z0, z1, m = PANEL, b = 22) {
      const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, o = [cx, cy, (z0 + z1) / 2], f = P.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x - (x - cx) / l * b, y - (y - cy) / l * b, z0]; }), g = P.map(([x, y]) => [x, y, z0 + b]), k = P.map(([x, y]) => [x, y, z1]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tri([cx, cy, z0], f[i], f[j], m, [0, 0, -1]); this.quad(f[i], f[j], g[j], g[i], m, o); this.quad(g[i], g[j], k[j], k[i], m, o); }
    }
    both(P, ...a) { this.plate(P, ...a); this.plate(P.map(([x, y]) => [-x, y]), ...a); }
    cyl(x, z, r, y0, y1, n = 14, m = DARK, r2 = r) { for (let i = 0; i < n; i++) { const a = i / n * PI2, b = (i + 1) / n * PI2, p = (g, y, q) => [x + C(g) * q, y, z + S(g) * q], A = p(a, y0, r), B = p(b, y0, r), D = p(b, y1, r2), E = p(a, y1, r2), N = (g) => [C(g), 0.05, S(g)]; for (const [q, g] of [[A, a], [B, b], [D, b], [A, a], [D, b], [E, a]]) this.v.push(...q, ...N(g), ...m); this.tri([x, y1, z], E, D, m, [0, 1, 0]); } }
    pipe(a, b, r, m = DARK, n = 9) { const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u); for (let i = 0; i < n; i++) { const P = (k, q) => { const g = k / n * PI2, N = [0, 1, 2].map((j) => u[j] * C(g) + w[j] * S(g)); return [[0, 1, 2].map((j) => q[j] + N[j] * r), N]; }; const A = P(i, a), B = P(i + 1, a), D = P(i + 1, b), E = P(i, b); for (const [q, N] of [A, B, D, A, D, E]) this.v.push(...q, ...N, ...m); } }
    ring(R, r, y, m, n = 48, k = 6, tilt = 0) { const P = (i, j) => { const a = i / n * PI2, b = j / k * PI2, x = C(a) * (R + r * C(b)), z = S(a) * (R + r * C(b)), h = r * S(b); return [[x, y + h + x * tilt, z], [C(a) * C(b), S(b), S(a) * C(b)]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const A = P(i, j), B = P(i + 1, j), D = P(i + 1, j + 1), E = P(i, j + 1); for (const [q, N] of [A, B, D, A, D, E]) this.v.push(...q, ...N, ...m); } }
    /** Sungu / cakar mesin: ruas kothak ngetutake lengkungan [jarak, dhuwur, kandel] neng arah a. */
    horn(a, L, m = PANEL, glow) { const at = ([d, y, w], i, j) => [C(a) * (d + w * 0.7 * j) - S(a) * w * i, y, S(a) * (d + w * 0.7 * j) + C(a) * w * i]; for (let k = 0; k < L.length - 1; k++) { const p = L[k], q = L[k + 1], o = [C(a) * (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, S(a) * (p[0] + q[0]) / 2]; for (const [i, j, u, v] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.quad(at(p, i, j), at(p, u, v), at(q, u, v), at(q, i, j), m, o); if (glow) for (const j of [1.12, -1.12]) this.quad(at(p, -0.22, j), at(p, 0.22, j), at(q, 0.22, j), at(q, -0.22, j), glow); } }
  }

  /** Gedhong gedhe neng tembok lor. */
  function hall({ w, h, hue, kind }, seed) {
    const k = new Kit(), R = seeded(seed * 97 + 13), gate = kind === 'gate', dw = gate ? w * 0.5 : w * 0.3, dh = gate ? h * 0.46 : 760, E = lit(hue);
    k.plate([[-w * 1.02, 0], [-w * 1.02, h * 0.66], [-w * 0.8, h * 0.84], [-w * 0.42, h * 0.88], [-w * 0.3, h], [w * 0.3, h], [w * 0.42, h * 0.88], [w * 0.8, h * 0.84], [w * 1.02, h * 0.66], [w * 1.02, 0]], 230, 1000, PANEL, 30);
    k.both([[-w, 0], [-w, h * 0.6], [-w * 0.88, h * 0.76], [-w * 0.66, h * 0.76], [-w * 0.56, h * 0.64], [-w * 0.56, 0]], -70, 240, PANEL, 30); // pilar
    k.both([[-w * 1.08, 0], [-w * 1.08, 190], [-w * 0.98, 260], [-w * 0.58, 260], [-w * 0.5, 190], [-w * 0.5, 0]], -120, 200, DARK, 24); // sikil pilar
    k.plate([[-w * 0.6, dh + 60], [-w * 0.6, h * 0.62], [-w * 0.34, h * 0.8], [w * 0.34, h * 0.8], [w * 0.6, h * 0.62], [w * 0.6, dh + 60], [w * 0.4, dh], [-w * 0.4, dh]], -20, 260, PANEL, 26); // bathuk
    k.both([[-w * 0.36, h * 0.78], [-w * 0.58, h * 1.1], [-w * 0.5, h * 0.72]], 40, 180, DARK, 12); k.both([[-w * 0.9, h * 0.7], [-w * 1.02, h * 0.95], [-w * 0.98, h * 0.62]], 20, 160, DARK, 10); // sungu
    k.quad([-dw, 0, 215], [dw, 0, 215], [dw, dh, 215], [-dw, dh, 215], gate ? [1, hue, 0.12] : [1, hue, 0.3]); // lawang murub alon
    if (!gate) for (let y = 70; y < dh - 40; y += 118) k.box(-dw, y, 176, dw, y + 74, 214, DARK, 10);
    for (const s of [-1, 1]) { k.box(s * (dw + 34) - 34, 0, -30, s * (dw + 34) + 34, dh + 40, 230, DARK, 14); k.box(s * dw - 7, 40, -42, s * dw + 7, dh, -28, E); k.box(s * w * 0.76 - 9, 330, -84, s * w * 0.76 + 9, h * 0.62, -66, E); k.cyl(s * w * 0.575, -30, 27, 0, h * 0.66, 10); k.pipe([s * w * 0.62, h * 0.66, 60], [s * w * 1.0, h * 0.66, 60], 20); }
    k.box(-dw, dh - 7, -42, dw, dh + 7, -28, E); k.box(-w * 0.32, h * 0.805, 24, w * 0.32, h * 0.815, 40, E);
    for (let y = 340; y < h * 0.56; y += 92) for (const s of [-1, 1]) for (const q of [0.62, 0.89]) if (R() < 0.6) { const x = s * w * q; k.box(x - w * 0.045, y, -78, x + w * 0.045, y + 16, -68, lit(R() < 0.8 ? 3 : hue, 0.5 + R() * 0.5)); }
    for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * w * 1.5, y = h * 0.84, H = 120 + R() * 380; k.cyl(x, 500, 12 + R() * 22, y - 40, y + H, 8); if (R() < 0.7) k.box(x - 12, y + H, 488, x + 12, y + H + 22, 512, lit(2, 1.2)); }
    return k.v;
  }
  const gap = (i) => { const k = new Kit(), R = seeded(i * 31 + 5), h = [1150, 1700, 1400][i]; k.plate([[-330, 0], [-330, h * 0.9], [-250, h], [180, h], [330, h * 0.86], [330, 0]], 0, 700, PANEL, 26); for (let y = 220; y < h - 160; y += 120) for (let x = -240; x < 250; x += 120) if (R() < 0.42) k.box(x, y, -8, x + 66, y + 20, 4, lit(R() < 0.75 ? 3 : 0, 0.35 + R() * 0.6)); for (const x of [-290, -230, 270]) k.cyl(x, -34, 24, 0, h * (0.6 + R() * 0.3), 9); k.pipe([-330, 260, -40], [330, 260, -40], 34); k.pipe([-330, 180, -30], [330, 180, -30], 18); return k.v; };
  function stall(hue) {
    const k = new Kit(), R = seeded(hue * 17 + 3), E = lit(hue);
    k.plate([[-330, 0], [-330, 560], [-270, 660], [270, 660], [330, 560], [330, 0]], 165, 235, PANEL, 20); k.plate([[-315, 0], [-285, 205], [285, 205], [315, 0]], -95, 70, DARK, 18); k.box(-300, 200, -110, 300, 226, 85, PANEL, 8); k.box(-262, 96, -104, 262, 108, -86, E);
    for (const s of [-1, 1]) { k.box(s * 318 - 24, 0, -130, s * 318 + 24, 690, -78, DARK, 8); k.box(s * 318 - 5, 60, -138, s * 318 + 5, 640, -128, E); }
    const t = [[-372, 690, -205], [372, 690, -205], [372, 790, 250], [-372, 790, 250]], u = t.map(([x, y, z]) => [x, y + 42, z]), o = [0, 750, 20]; k.quad(...u, PANEL, o); k.quad(...t, DARK, o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(t[i], t[j], u[j], u[i], DARK, o); } k.box(-372, 700, -216, 372, 716, -204, E);
    for (let y = 300; y < 560; y += 118) { k.box(-285, y, 96, 285, y + 14, 168, DARK); for (let x = -262; x < 240; x += 52 + R() * 26) { const g = 26 + R() * 44; if (R() < 0.8) k.box(x, y + 14, 112, x + 20 + R() * 24, y + 14 + g, 156, R() < 0.34 ? lit(hue, 0.7) : DARK, 4); } }
    return k.v;
  }
  function post(hue) { const k = new Kit(), E = lit(hue); k.cyl(0, 0, 118, 0, 26, 8, DARK, 104); k.plate([[-70, 0], [-46, 330], [46, 330], [70, 0]], -46, 60, PANEL, 14); k.box(-6, 40, -54, 6, 300, -44, E); const a = [[-150, 330, -70], [150, 330, -70], [165, 560, 40], [-165, 560, 40]], b = a.map(([x, y, z]) => [x, y + 6, z + 42]), o = [0, 450, 10]; k.quad(...a, DARK, o); k.quad(...b, PANEL, o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(a[i], a[j], b[j], b[i], PANEL, o); } const q = (x, t) => [x, 330 + 230 * t, -73 + 110 * t]; k.quad(q(-126, 0.12), q(126, 0.12), q(134, 0.9), q(-134, 0.9), lit(hue, 0.13)); const bar = (x0, x1, t, h, b) => { const u = (x, v) => { const p = q(x, v); return [p[0], p[1] + 3, p[2] - 3]; }; k.quad(u(x0, t), u(x1, t), u(x1, t + h), u(x0, t + h), lit(hue, b)); }; bar(-120, 40, 0.76, 0.07, 1); bar(-120, -50, 0.3, 0.38, 0.45); for (let i = 0; i < 5; i++) bar(-36, [110, 84, 116, 60, 96][i], 0.62 - i * 0.082, 0.03, 0.7); k.pipe([-172, 566, 44], [172, 566, 44], 9, E); return k.v; }
  function core() {
    const k = new Kit(); k.cyl(0, 0, 430, 0, 46, 32, DARK, 400); k.cyl(0, 0, 402, 46, 58, 32, lit(1)); k.cyl(0, 0, 330, 46, 150, 24, PANEL, 290); k.cyl(0, 0, 210, 150, 190, 24, lit(1, 0.9), 200);
    for (let i = 0; i < 6; i++) k.horn(i * PI2 / 6 + 0.26, [[330, 0, 74], [372, 260, 66], [362, 560, 56], [292, 860, 44], [196, 1090, 30], [150, 1290, 6]], PANEL, lit(1, 0.9));
    for (let i = 0; i < 6; i++) { const a = i * PI2 / 6, b = a + PI2 / 6, p = (g, r, y) => [C(g) * r, y, S(g) * r]; k.tri(p(a, 112, 620), p(b, 112, 620), [0, 1130, 0], [3, 1, 1]); k.tri(p(b, 112, 620), p(a, 112, 620), [0, 250, 0], [3, 1, 1]); } // kristal flux
    return k.v;
  }
  const rings = () => { const k = new Kit(); k.ring(250, 15, 640, lit(1, 0.9), 56, 6, 0.28); k.ring(205, 9, 760, lit(0, 1), 48, 5, -0.4); for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; k.box(C(a) * 250 - 20, 622 + C(a) * 70, S(a) * 250 - 20, C(a) * 250 + 20, 662 + C(a) * 70, S(a) * 250 + 20, DARK, 6); } return k.v; };
  const lamp = () => { const k = new Kit(); k.cyl(0, 0, 50, 0, 40, 8, DARK, 38); k.cyl(0, 0, 20, 40, 940, 8, DARK, 13); k.box(-7, 300, -24, 7, 560, -14, lit(0, 0.9)); for (const s of [-1, 1]) { k.pipe([0, 900, 0], [s * 150, 965, 0], 11); k.box(s * 150 - 62, 948, -24, s * 150 + 62, 976, 24, DARK, 6); k.box(s * 150 - 54, 938, -18, s * 150 + 54, 949, 18, lit(3, 1.3)); } return k.v; };
  const crates = (i) => { const k = new Kit(); k.box(-122, 0, -80, 8, 128, 60, PANEL, 12); if (i !== 1) k.box(16, 0, -60, 122, 96, 70, DARK, 10); if (i) k.box(-100, 128, -56, -8, 216, 40, DARK, 10); k.box(-104, 58, -86, -10, 68, -76, lit(i === 1 ? 1 : 0, 0.9)); if (i === 2) { k.cyl(70, 0, 40, 96, 210, 12); k.cyl(70, 0, 42, 140, 150, 12, lit(5, 0.9)); } return k.v; };
  const rail = () => { const k = new Kit(); for (const x of [-250, 0]) k.plate([[x - 26, 0], [x - 18, 150], [x + 18, 150], [x + 26, 0]], -22, 24, DARK, 6); k.pipe([-250, 138, 0], [250, 138, 0], 13); k.pipe([-250, 74, 0], [250, 74, 0], 8, lit(0, 0.85)); return k.v; };
  const wall = () => { const k = new Kit(), o = [-300, 500, 0]; k.quad([90, 0, -340], [90, 0, 340], [40, 1150, 340], [40, 1150, -340], PANEL, o); k.quad([90, 0, -340], [-300, 0, -340], [-300, 1150, -340], [40, 1150, -340], PANEL, o); k.quad([40, 1150, -340], [40, 1150, 340], [-300, 1150, 340], [-300, 1150, -340], DARK, o); k.box(60, 0, -60, 150, 980, 60, DARK, 14); k.box(148, 200, -8, 156, 860, 8, lit(0, 0.9)); k.pipe([110, 300, -340], [110, 300, 340], 26); k.pipe([108, 380, -340], [108, 380, 340], 14); return k.v; };
  const vent = () => { const k = new Kit(); k.cyl(0, 0, 118, 0, 9, 20, DARK, 112); k.cyl(0, 0, 92, 9, 11, 20, lit(0, 0.34)); for (let x = -78; x <= 78; x += 26) { const z = Math.sqrt(92 * 92 - x * x); k.box(x - 6, 9, -z, x + 6, 17, z, DARK); } return k.v; };
  const archp = () => { const k = new Kit(), E = lit(0); k.plate([[-95, 0], [-95, 120], [-62, 190], [-54, 1010], [54, 1010], [62, 190], [95, 120], [95, 0]], -62, 66, PANEL, 18); k.box(-9, 220, -72, 9, 900, -60, E); return k.v; };
  const archb = () => { const k = new Kit(); k.box(-60, 1000, -1100, 60, 1110, 60, PANEL, 16); for (const s of [-1, 1]) k.box(s * 62 - 4, 1046, -1080, s * 62 + 4, 1062, 40, lit(0)); return k.v; };
  window.ArcadeCityBuild = { Kit, hall, gap, stall, post, core, rings, lamp, crates, rail, wall, vent, archp, archb };
})();
