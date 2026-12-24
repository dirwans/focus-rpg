/* DONYA — peta Lumora Fields (DIPARKIR 2026-12-23: kutha Arctron digarap dhisik; durung ana kaca sing nganggo file iki).
 * Mung data & itungan (ora nggambar), butuh world-nav.js.
 * X = kiwa -> tengen, Z = ngisor (0, cedhak kamera) -> ndhuwur (adoh). Satuane padha karo rig: 680 = Warrior 220 cm.
 * Kabeh alangan dadi siji "jarak bebas" (clear): positif = iso dipijak, negatif = njero alangan. Gambar lemah & tabrakan nganggo angka sing padha. */
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const X0 = 0, X1 = 18000, Z0 = 0, Z1 = 8000, BODY = 105;

  const PATHS = [ // dalan setapak: [separo amba, ...titik]
    [170, [-900, 2300], [900, 2300], [2300, 2500], [4100, 3150], [6300, 3100], [8300, 2800], [9900, 3000], [11700, 3500], [13600, 3900], [15300, 4700], [16100, 5300]],
    [140, [6300, 3100], [5900, 4000], [5300, 4700], [4600, 5150]],
    [130, [6300, 3100], [7200, 4200], [8300, 5500], [9300, 6150], [10900, 6300], [12300, 6100]],
    [130, [11700, 3500], [12500, 2500], [13300, 1700], [14300, 1350]],
    [120, [2300, 2500], [2900, 1700], [3900, 1100], [5000, 900]],
  ];
  const RIVER = [260, [8300, 9600], [8700, 7900], [9400, 6900], [9250, 5700], [8900, 4600], [9500, 3600], [9850, 2500], [9500, 1300], [9950, 200], [9900, -1600]];
  const PONDS = [[3700, 6200, 1150, 720], [15100, 700, 520, 300]]; // [x, z, rx, rz]
  const FORDS = [[9780, 3000, 330], [9330, 6170, 330]]; // panggonan cethek sing iso disebrangi
  const PLACES = [
    { id: 'gate', name: 'Gapura Lumora', x: 1500, z: 2350, r: 1300 },
    { id: 'lake', name: 'Tlaga Kristal', x: 3900, z: 5800, r: 1750 },
    { id: 'cross', name: 'Prapatan Tengah', x: 6300, z: 3100, r: 1100 },
    { id: 'rock', name: 'Watu Lawas', x: 5300, z: 900, r: 1200 },
    { id: 'tree', name: 'Wit Sepuh', x: 12500, z: 6500, r: 1700 },
    { id: 'shroom', name: 'Kebon Jamur', x: 14500, z: 1400, r: 1500 },
    { id: 'nest', name: 'Sarang Behemoth', x: 16500, z: 5600, r: 1500 },
  ];
  const SPAWN = { x: 1500, z: 2350 };
  const GROVES = [[7600, 7000, 900, 6], [2300, 4300, 900, 6], [7600, 1200, 900, 6], [11500, 1300, 900, 6], [14300, 6900, 700, 4], [13500, 5000, 520, 3], [11200, 4800, 620, 3], [600, 700, 700, 3], [17000, 2700, 800, 5]]; // [x, z, jembar, cacah wit]

  const seg = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return hyp(px - a[0] - dx * t, pz - a[1] - dz * t); };
  /** Garis patah dialusake dadi lengkungan (Catmull-Rom). */
  const smooth = (P, n = 8) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(P[P.length - 1]); return o; };
  const line = (P, x, z) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, seg(x, z, P[i - 1], P[i])); return d; };
  const paths = PATHS.map(([w, ...p]) => [w, smooth(p)]), river = [RIVER[0], smooth(RIVER.slice(1))];

  /** Jarak menyang pinggir banyu (negatif = njero banyu). Ford motong kali. */
  function waterAt(x, z) {
    let d = line(river[1], x, z) - river[0] - 40 * Math.sin(x * 0.004 + z * 0.003);
    for (const [fx, fz, r] of FORDS) d = Math.max(d, r - hyp((x - fx) * 0.62, z - fz));
    for (const [px, pz, rx, rz] of PONDS) { const k = hyp((x - px) / rx, (z - pz) / rz), a = Math.atan2(z - pz, x - px); d = Math.min(d, (k - 1 - 0.07 * Math.sin(a * 3 + 1)) * Math.min(rx, rz)); }
    return d;
  }
  const pathAt = (x, z) => { let d = 1e9; for (const [w, P] of paths) d = Math.min(d, line(P, x, z) - w); return d; };
  const edgeAt = (x, z) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z) + 70 * Math.sin(x * 0.0021 + 1) * Math.sin(z * 0.0027);

  /* ---------- isi peta: wit, watu, kristal, tanduran ---------- */
  function scatter() {
    const R = seeded(20261223), r = (a, b) => a + R() * (b - a), D = [], solid = [], add = (q, rad) => { D.push(q); if (rad) solid.push([q.x, q.z, rad]); return q; };
    const free = (x, z, m) => solid.every((s) => hyp(s[0] - x, s[1] - z) > s[2] + m);
    const tree = (x, z, h, i = R() * 4 | 0) => add({ k: 't', i, x, z, h, flip: R() < 0.5 }, h * 0.085);
    const rock = (x, z, i, s = 1) => add({ k: 'm', i, x, z, s }, [165, 105, 225, 60][i] * s);
    const crys = (x, z, i, s = 1) => add({ k: 'm', i: 4 + i, x, z, s, glow: 1 }, [70, 55, 90][i] * s);
    const plant = (x, z, i, h) => add({ k: 'p', i, x, z, h, flip: R() < 0.5 });

    // tetenger
    tree(12650, 6900, 5600, 3); for (const [x, z, i, s] of [[12050, 6900, 1, 1], [13150, 6750, 0, 1.1], [12300, 7150, 2, 1.1]]) crys(x, z, i, s); // Wit Sepuh
    for (let a = 0; a < 9; a++) { const t = 0.75 + a * 0.62; if (Math.abs(t - 3.85) < 0.35) continue; const x = 16600 + Math.cos(t) * 950, z = 5700 + Math.sin(t) * 780; if (a % 2) crys(x, z, 2, 1.5); else rock(x, z, 2, 1.35); } // Sarang Behemoth: gelanggang watu & kristal
    crys(2350, 6500, 2, 1.7); crys(2500, 5900, 0, 1.3); crys(5000, 6500, 2, 1.4); crys(4950, 5950, 1, 1.4); crys(3500, 7150, 2, 1.9); crys(4250, 7100, 0, 1.4); // Tlaga Kristal
    rock(5000, 1350, 2, 1.7); rock(5650, 1250, 0, 1.6); rock(5900, 650, 2, 1.3); rock(4550, 1500, 1, 1.4); crys(5330, 1420, 2, 1.2); // Watu Lawas
    rock(1000, 2850, 2, 1.25); crys(1400, 2900, 2, 1.3); rock(1050, 1750, 0, 1.2); crys(1330, 1720, 0, 1.1); // Gapura
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = 250 + 850 * Math.sqrt(R()), x = 14550 + Math.cos(a) * d, z = 1500 + Math.sin(a) * d * 0.8; if (waterAt(x, z) > 60 && pathAt(x, z) > 20) plant(x, z, 3, r(230, 560)); }

    // tembok alas neng pinggir: lor, kulon, wetan. Pinggir kidul mung grumbul cendhek ben ora nutupi kamera
    for (let x = X0 - 1500; x < X1 + 1600; x += r(430, 620)) { if (waterAt(x, Z1 + 300) > 150) tree(x, Z1 + r(230, 420), r(2700, 3300)); if (waterAt(x, Z1 + 1100) > 150) tree(x + 250, Z1 + r(950, 1300), r(3000, 3700)); }
    for (let z = Z0 + 500; z < Z1; z += r(560, 760)) { if (Math.abs(z - 2300) > 520) tree(X0 - r(230, 420), z, r(2500, 3000)); tree(X0 - r(1000, 1300), z + 250, r(2800, 3300)); tree(X1 + r(230, 420), z, r(2500, 3000)); tree(X1 + r(1000, 1300), z + 250, r(2800, 3300)); }
    for (let x = X0 - 1200; x < X1 + 1200; x += r(170, 300)) { if (waterAt(x, -120) < 60) continue; if (R() < 0.3) rock(x, r(-260, -150), R() * 2 | 0, r(0.8, 1.1)); else plant(x, r(-330, -90), [0, 2, 6, 5][R() * 4 | 0], r(230, 380)); }

    // grumbul wit
    for (const [gx, gz, gr, n] of GROVES) for (let i = 0, t = 0; i < n && t < 60; t++) { const a = R() * 6.28, d = gr * Math.sqrt(R()), x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d * 0.8; if (edgeAt(x, z) < 200 || pathAt(x, z) < 330 || waterAt(x, z) < 330 || !free(x, z, 430)) continue; tree(x, z, r(2300, 3000)); i++; }
    // watu lan kristal ngecer
    for (let i = 0, t = 0; i < 64 && t < 900; t++) { const x = r(X0 + 200, X1 - 200), z = r(Z0 + 200, Z1 - 200); if (pathAt(x, z) < 190 || waterAt(x, z) < 60 || !free(x, z, 300)) continue; if (R() < 0.62) rock(x, z, R() < 0.15 ? 2 : [0, 1, 3][R() * 3 | 0], r(0.8, 1.15)); else crys(x, z, R() * 3 | 0, r(0.7, 1.05)); i++; }
    // tanduran: suket rapet neng ara-ara, pakis neng cedhak wit, kembang neng pinggir dalan
    for (let i = 0; i < 5200; i++) {
      const x = r(X0 - 1300, X1 + 1300), z = r(Z0 - 300, Z1 + 900), p = pathAt(x, z), w = waterAt(x, z); if (p < 25 || w < 25) continue;
      const lush = Math.sin(x * 0.0017 + 2) * Math.sin(z * 0.0023 + x * 0.0004) + 0.35; if (R() > 0.42 + lush * 0.6) continue;
      const q = R(), shade = GROVES.some(([a, b, c]) => hyp(a - x, b - z) < c * 1.15) || edgeAt(x, z) < 350;
      const i2 = shade ? (q < 0.42 ? 0 : q < 0.6 ? 2 : q < 0.78 ? 6 : q < 0.88 ? 5 : q < 0.93 ? 3 : 1) : w < 150 ? (q < 0.8 ? 1 : 6) : p < 190 ? (q < 0.62 ? 1 : q < 0.9 ? 4 : 0) : q < 0.8 ? 1 : q < 0.91 ? 4 : q < 0.97 ? 0 : 2;
      plant(x, z, i2, [r(170, 270), r(130, 230), r(150, 240), r(130, 210), r(140, 230), r(150, 220), r(150, 230), 160][i2]);
    }
    for (let i = 0, t = 0; i < 16 && t < 300; t++) { const x = r(X0 + 300, X1 - 300), z = r(Z0 + 300, Z1 - 300); if (pathAt(x, z) < 200 || waterAt(x, z) < 200 || !free(x, z, 260)) continue; add({ k: 'p', i: 7, x, z, h: r(210, 270), flip: R() < 0.5 }, 120); i++; } // kayu ambruk
    D.sort((a, b) => b.z - a.z); return { D, solid };
  }
  const { D: DECOR, solid: SOLID } = scatter();

  const nav = root.ArcadeNav.make({ X0, X1, Z0, Z1, BODY, solid: SOLID, field: (x, z) => Math.min(edgeAt(x, z), waterAt(x, z) + 45) }); // oleh nginjak pinggir banyu sithik
  const placeAt = (x, z) => PLACES.find((p) => hyp(p.x - x, p.z - z) < p.r) || null;

  const api = { X0, X1, Z0, Z1, BODY, SPAWN, PLACES, GROVES, DECOR, SOLID, paths, river, PONDS, FORDS, seeded, waterAt, pathAt, edgeAt, placeAt, ...nav };
  root.ArcadeLumoraMap = api;
})(typeof window !== 'undefined' ? window : globalThis);
