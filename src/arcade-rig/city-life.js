/* KUTHA ARCTRON — sing nggawe urip: menara sorot HQ, lampu langit, drone patroli, percikan las, uap, lampu tandha.
 * Kabeh rumus, ora ana gambar anyar. Butuh city-map.js, city-build.js lan city.js luwih dhisik. */
(function () {
  const { City, MAP: M, ASP } = window.ArcadeCity, B = window.ArcadeCityBuild, { Kit } = B, P = City.prototype, S = Math.sin, C = Math.cos;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const DARK = [2, 0, 1], PANEL = [0, 0, 1], lit = (h, b = 1) => [1, h, b], WARM = [1, 0.8, 0.52], ICE = [0.62, 0.86, 1], AMBER = [1, 0.5, 0.08], RED = [1, 0.1, 0.06], TOP = 1300;

  /* ---------- wujud ---------- */
  B.mast = () => {
    const k = new Kit(), w = 62; k.cyl(0, 0, 112, 0, 34, 8, DARK, 100); k.box(-84, 34, -84, 84, 96, 84, PANEL, 12);
    for (const x of [-w, w]) for (const z of [-w, w]) k.pipe([x, 90, z], [x * 0.62, TOP - 90, z * 0.62], 9, DARK, 6);
    for (let i = 0; i < 7; i++) { const a = 120 + i * 160, b = a + 160, f = (y) => w * lerp(1, 0.62, y / TOP), s = i & 1 ? 1 : -1; k.pipe([-s * f(a), a, -f(a)], [s * f(b), b, -f(b)], 6, DARK, 5); k.pipe([-f(b), b, -f(b)], [f(b), b, -f(b)], 6, DARK, 5); }
    k.box(-9, 180, -74, 9, 620, -62, lit(0, 0.9)); k.box(-190, TOP - 90, -52, 190, TOP - 62, 52, PANEL, 8);
    for (const x of [-126, 0, 126]) { k.box(x - 54, TOP - 60, -44, x + 54, TOP + 44, 40, DARK, 12); k.box(x - 42, TOP - 48, -52, x + 42, TOP + 32, -43, lit(3, 1.5)); }
    k.cyl(0, 0, 15, TOP + 44, TOP + 82, 8, lit(0, 1.2)); return k.v;
  };
  const drone = () => {
    const k = new Kit(), y = 1010; k.box(-92, y, -58, 92, y + 54, 58, PANEL, 16); k.box(-40, y + 54, -34, 40, y + 78, 34, DARK, 8); k.box(-60, y + 16, -66, 60, y + 28, -57, lit(0, 1.1)); k.cyl(0, 0, 26, y - 16, y, 10, lit(3, 1.4));
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.pipe([x * 70, y + 30, z * 30], [x * 146, y + 44, z * 92], 8, DARK, 6); k.cyl(x * 146, z * 92, 46, y + 40, y + 56, 12, DARK, 46); k.cyl(x * 146, z * 92, 30, y + 34, y + 40, 10, lit(1, 0.8)); } return k.v;
  };

  /* ---------- sorot: [sumber x, y, z] -> bunder ing lemah sing obah alon ---------- */
  const mast = (i) => M.MASTS[i], SPOTS = [];
  const from = (i, dx, o) => SPOTS.push({ x: mast(i)[0] + dx, y: TOP - 8, z: mast(i)[1] - 50, ...o });
  from(0, 126, { tx: 6080, tz: 3860, ax: 330, az: 150, sp: 0.0061, ph: 0, r: 330, c: WARM, a: 1.15 }); from(1, -126, { tx: 6920, tz: 3860, ax: 330, az: 150, sp: 0.0053, ph: 2.1, r: 330, c: WARM, a: 1.15 }); // HQ
  from(2, 126, { tx: 6080, tz: 1330, ax: 300, az: 170, sp: 0.0047, ph: 1.2, r: 300, c: ICE, a: 0.95 }); from(3, -126, { tx: 6920, tz: 1330, ax: 300, az: 170, sp: 0.0057, ph: 4, r: 300, c: ICE, a: 0.95 }); // alun-alun
  const FLY = [{ x0: 700, x1: 12300, z: 3480, v: 0.00052, ph: 0.4 }, { x0: 12300, x1: 700, z: 1900, v: 0.00043, ph: 2.5 }]; // drone patroli: siji saben dalan
  FLY.forEach((d) => SPOTS.push({ fly: d, y: 1000, r: 210, c: ICE, a: 0.8 }));
  const WELD = [[3860, 430, 4870, 300], [5920, 620, 4860, 370], [8150, 330, 2060, 430]], VENTS = [[5360, 4700], [7640, 4700], [4700, 2060], [8300, 3240]], N = SPOTS.length + WELD.length;
  const beacon = (T, ph) => Math.max(0, S(T * 0.055 + ph)) ** 5;

  /** Sing nyenter titik iki: [{ c werna, k kuwat, dx, dz arah menyang lampu }]. Dienggo jagoan, NPC lan warga. */
  P.spotAt = function (x, z) { const o = []; for (const q of this.live3 || []) { const d = Math.hypot(x - q.px, (z - q.pz) * 1.1) / (q.r * 1.12); if (d < 1 && q.k > 0.02) { const dx = q.x - x, dz = q.z - z, l = Math.hypot(dx, dz) || 1; o.push({ c: q.c, k: q.k * Math.min(1, (1 - d) * 2.2), dx: dx / l, dz: dz / l }); } } return o; };
  /** Bunderan sorot dikirim menyang shader lemah. */
  P.pools = function (u) { const gl = this.gl, a = new Float32Array(N * 4), c = new Float32Array(N * 3); (this.live3 || []).forEach((q, i) => { a.set([q.px, q.pz, q.r, q.k], i * 4); c.set(q.c, i * 3); }); gl.uniform4fv(u['pool[0]'] ?? u.pool, a); gl.uniform3fv(u['pcol[0]'] ?? u.pcol, c); };
  window.ArcadeCity.POOLS = N;

  const at = (s, X, y, z) => { const q = s.proj(z); return [(X - s.view0) * q * s.K, s.hor - (s.camh - y) * q * s.K * ASP, q * s.K]; };
  /** Sinar: trapesium alus saka titik a menyang b, dipecah ben pinggire lurus. */
  const ray = (s, a, b, w0, w1, c, al) => { const dx = b[0] - a[0], dy = (b[1] - a[1]) / ASP, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l * ASP, v = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), w = lerp(w0, w1, t); for (const e of [-1, 1]) v.push(x + nx * w * e, y + ny * w * e, e, t * 0.62, ...c, al); } s.card(7); s.tris(v, true); };
  const beam = (s, q) => { if (q.k < 0.02 || q.z < s.cz - 150 || q.pz < s.cz - 500) return; const a = at(s, q.x, q.y, q.z), b = at(s, q.px, 0, q.pz); if (Math.min(a[0], b[0]) > 1.3 || Math.max(a[0], b[0]) < -1.3) return; ray(s, a, b, 34 * a[2], q.r * 0.92 * b[2], q.c, q.k * 0.4); s.lume(a[0], a[1], 150 * a[2], 150 * a[2], q.c, 0.5); };
  /** Rong lampu langit ing gendheng HQ. */
  const sky = (s) => { for (const [x, ph, sp] of [[5850, 0, 0.0043], [7150, 2, 0.0036]]) { const a = at(s, x, M.LOW ? 1290 : 1500, 5450), g = S(s.T * sp + ph) * 0.42 + (x < 6500 ? -0.22 : 0.22); if (Math.abs(a[0]) < 1.9) ray(s, a, [a[0] + S(g) * 1.25, a[1] + C(g) * 1.25 * ASP], 0.014, 0.12, WARM, M.LOW ? 0.3 : 0.75); } };

  const start = P.start, tick = P.tick, mesh3 = P.mesh3;
  P.start = function () {
    start.call(this); const gl = this.gl, D = this.things, v = gl.createVertexArray(), data = drone(), z = [];
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
    this.live3 = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, px: 0, pz: -9e4, r: 1, k: 0, c: ICE })); this.sparks = []; this.spots(); const fx = (key, f) => D.push({ fx: f, key, z: key, x: 0 });
    fx(9e5, () => sky(this)); SPOTS.forEach((o, i) => { if (o.fly) { const m = { m: { v, n: data.length / 9 }, x: 0, z: o.fly.z, key: o.fly.z, w: 220 }; o.body = m; D.push(m); } fx(o.fly ? o.fly.z - 2 : Math.min(o.z, o.tz) - 2, () => beam(this, this.live3[i])); });
    M.MASTS.forEach(([x, z], i) => fx(z - 1, () => { if (z < this.cz - 150) return; const [X, Y, k] = at(this, x, TOP + 66, z), b = beacon(this.T, i * 1.6); this.lume(X, Y, (60 + 190 * b) * k, (60 + 190 * b) * k, AMBER, 0.35 + 0.6 * b); for (const q of [-126, 0, 126]) this.lume(X + q * k, Y - 76 * k * ASP, 105 * k, 80 * k, i < 2 ? WARM : ICE, 0.34); }));
    for (const h of M.PLACES) if (h.type === 'hall') fx(M.HALL - 40, () => { for (const e of [-1, 1]) { const [X, Y, k] = at(this, h.x + e * (M.LOW ? (h.id === 'base' ? 420 : h.id === 'char' ? 370 : 480) : h.w * 0.54), M.LOW ? (h.id === 'base' ? (e > 0 ? 1790 : 1650) : h.id === 'char' ? 1000 : 876) : h.h * 1.08, M.HALL + (M.LOW && h.id === 'base' ? 700 : 20)), b = beacon(this.T, h.x * 0.01 + (e > 0 ? 3.1 : 0)); this.lume(X, Y, (40 + 130 * b) * k, (40 + 130 * b) * k, RED, 0.2 + 0.75 * b); } });
    WELD.forEach(([x, y, zz], i) => fx(zz - 3, () => { const q = this.live3[SPOTS.length + i]; if (q.k > 0.05) { const [X, Y, k] = at(this, x, y, zz); this.lume(X, Y, 260 * k * q.k, 260 * k * q.k, [0.45, 0.72, 1], 0.6); this.lume(X, Y, 46 * k, 46 * k, [1, 1, 1], 1); } for (const p of this.sparks) if (p.i === i) { const a = at(this, p.x, p.y, p.z), b = at(this, p.x - p.vx * 2.4, p.y - p.vy * 2.4, p.z), l = 1 - p.t / p.T, dx = b[0] - a[0], dy = (b[1] - a[1]) / ASP, n = Math.hypot(dx, dy) || 1, w = 3.4 * a[2], c = [1, 0.45 + 0.45 * l, 0.12 + 0.5 * l * l]; this.card(1); this.tris([a[0] - dy / n * w, a[1] + dx / n * w * ASP, 0, 0, ...c, l, a[0] + dy / n * w, a[1] - dx / n * w * ASP, 0, 0, ...c, l, b[0], b[1], 0, 0, ...c, 0], true); } }));
    for (const q of D) if (M.MASTS.some(([x, z]) => q.m && q.x === x && q.z === z)) q.tall = 1; // menara ing mburi kamera ora digambar
    D.sort((a, b) => b.key - a.key);
  };
  P.spots = function () {
    const T = this.T; SPOTS.forEach((o, i) => { const q = this.live3[i]; Object.assign(q, { y: o.y, r: o.r, c: o.c, k: o.a }); if (o.fly) { const f = o.fly, a = T * f.v + f.ph, t = 0.5 - 0.5 * C(a); q.x = lerp(f.x0, f.x1, t); q.z = f.z; q.px = q.x + S(a) * 130 * Math.sign(f.x1 - f.x0); q.pz = f.z - 130; if (o.body) o.body.x = q.x; } else { q.x = o.x; q.z = o.z; q.px = o.tx + S(T * o.sp + o.ph) * o.ax; q.pz = o.tz + S(T * o.sp * 1.7 + o.ph) * o.az; } });
    WELD.forEach(([x, y, z, per], i) => { const n = (T + i * 170) % per, on = n < 95 && (n % 40) < 29; Object.assign(this.live3[SPOTS.length + i], { x, y, z, px: x, pz: z - 70, r: 520, c: [0.5, 0.75, 1], k: on ? 0.45 + Math.random() * 0.75 : 0 }); if (on && Math.abs(x - this.sc.x) < this.reach) for (let j = 0; j < 2; j++) this.sparks.push({ i, x, y, z, vx: rnd(-7, 7), vy: rnd(-1, 9), t: 0, T: rnd(22, 46) }); });
  };
  P.tick = function () {
    tick.call(this); if (!this.on || !this.live3) return; this.spots(); for (const p of this.sparks) { p.t++; p.x += p.vx; p.y += p.vy; p.vy -= 0.55; if (p.y < 6) { p.y = 6; p.vy *= -0.35; p.vx *= 0.6; } } this.sparks = this.sparks.filter((p) => p.t < p.T);
    VENTS.forEach(([x, z], i) => { const n = (this.T + i * 130) % 420; if (n < 60 && n % 4 === 0 && Math.abs(x - this.sc.x) < this.reach) this.puffs.push({ x: x + rnd(-14, 14), z, y: 30, vx: rnd(-1.4, 1.4), vy: rnd(8, 12), s: rnd(34, 58), g: 3.4, t: 0, T: rnd(50, 85), a: 0.17, c: [0.52, 0.47, 0.47] }); });
  };
  P.mesh3 = function (q) { if (q.tall && q.z < this.cz - 150) return; return q.fx ? q.fx() : mesh3.call(this, q); };
})();
