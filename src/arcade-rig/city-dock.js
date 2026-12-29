/* KUTHA ARCTRON — urip ing Skydock: pesawat teka, ndharat, mabur maneh; siluet pesawat adoh; papan jadwal ing menara.
 * Diceluk city.js sawise barang tekstur (city-kit.js) kundhuh. Ora ana gambar utawa model anyar. */
(function () {
  const S = Math.sin, C = Math.cos, Q = Math.PI / 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => t * t * (3 - 2 * t), rnd = (a, b) => a + Math.random() * (b - a);
  const PAD = { x: window.ArcadeCityMap.PADX, z: 5480, y: 188 }, HOVER = 1250, HIGH = 3300;
  /* Puteran 74 detik (60 ketukan = 1 detik): teka 9, medhun 8, parkir 26, munggah 7, lunga 6, sepi 18 */
  const PLAN = [['ARRIVING', 540], ['LANDING', 480], ['DOCKED', 1560], ['TAKE-OFF', 420], ['DEPARTED', 360], ['AWAY', 1080]], LOOP = PLAN.reduce((a, p) => a + p[1], 0);
  const SHIP = 1.05, JETS = [[-338, 46, 38], [338, 46, 38], [-338, 40, 455], [338, 40, 455]].map((p) => p.map((v) => v * SHIP)); // ujung knalpot

  /** Papan pesawat ing ketukan t: { x, y, z, power 0-1, nose, bank, state, left }. */
  function flight(t) {
    t = ((t % LOOP) + LOOP) % LOOP; let i = 0; while (t >= PLAN[i][1]) t -= PLAN[i++][1]; const [state, n] = PLAN[i], u = t / n, o = { x: PAD.x, y: PAD.y, z: PAD.z, power: 0, nose: 0, bank: 0, state, left: Math.ceil((n - t) / 60), i };
    if (i === 0) { const e = 1 - (1 - u) ** 2.4, a = (1 - e) ** 2, b = 2 * e * (1 - e), c = e * e; o.x = a * 3300 + b * PAD.x + c * PAD.x; o.y = a * 3000 + b * 1900 + c * HOVER; o.z = a * 12600 + b * 8200 + c * PAD.z; o.power = 0.75; o.nose = -0.16 * S(Math.min(1, u * 1.25) * Math.PI) * u; o.bank = 0.16 * (1 - e); }
    else if (i === 1) { const e = 1 - (1 - u) ** 1.7; o.y = lerp(HOVER, PAD.y, e) + S(u * 19) * 7 * (1 - u); o.power = u > 0.96 ? (1 - u) / 0.04 : 0.95; o.bank = S(u * 11) * 0.014 * (1 - u); }
    else if (i === 3) { const e = Math.max(0, (u - 0.13) / 0.87); o.y = lerp(PAD.y, HIGH, e ** 2.3); o.power = Math.min(1, u / 0.13); o.bank = S(u * 13) * 0.012; }
    else if (i === 4) { const e = u ** 1.8; o.y = HIGH + 500 * e; o.z = lerp(PAD.z, -3200, e); o.power = 1; o.nose = 0.12 * soft(Math.min(1, u * 3)); }
    else if (i === 5) o.gone = 1; return o;
  }

  /** Papan jadwal: teks digambar ing kanvas, mung nalika isine ganti. */
  function schedule(gl) {
    const c = document.createElement('canvas'); c.width = 640; c.height = 400; const x = c.getContext('2d'), tex = gl.createTexture(); let last = '';
    const mm = (s) => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
    return (T, f) => {
      const next = f.i === 5 ? f.left : f.i === 2 ? f.left : 0, row1 = f.i === 5 ? ['#ffb14a', 'DUE ' + mm(next)] : f.i === 2 ? ['#7dff9a', 'DOCKED ' + mm(next)] : f.i === 4 ? ['#8d8f98', 'DEPARTED'] : ['#ffb14a', f.state], blink = (f.i === 1 || f.i === 3) && (T / 30 | 0) & 1, sig = row1.join() + blink; if (sig === last) return tex; last = sig;
      x.fillStyle = '#0a0a0d'; x.fillRect(0, 0, 640, 400); x.fillStyle = '#c4531c'; x.fillRect(0, 0, 640, 74); x.fillStyle = '#fff3e6'; x.textBaseline = 'middle'; x.font = '800 44px Oxanium, "Segoe UI", sans-serif'; x.fillText('FLIGHTS', 24, 40); x.textAlign = 'right'; x.font = '700 30px Oxanium, "Segoe UI", sans-serif'; x.fillText('SKYDOCK', 616, 40); x.textAlign = 'left';
      [['SD-07', 'CARGO', ...row1], ['RX-21', 'ORE', '#8d8f98', 'ON HOLD'], ['HQ-02', 'CREW', '#7dff9a', 'ON TIME']].forEach(([a, b, col, s], i) => { const y = 128 + i * 98; if (i & 1) { x.fillStyle = '#15151b'; x.fillRect(0, y - 48, 640, 96); } x.fillStyle = '#ffd9a8'; x.font = '700 40px Oxanium, "Segoe UI", sans-serif'; x.fillText(a, 24, y); x.fillStyle = '#b9bac2'; x.font = '600 32px Oxanium, "Segoe UI", sans-serif'; x.fillText(b, 184, y); x.fillStyle = !i && blink ? '#5a3414' : col; x.font = '700 38px Oxanium, "Segoe UI", sans-serif'; x.textAlign = 'right'; x.fillText(s, 616, y); x.textAlign = 'left'; });
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return tex;
    };
  }

  /* ---------- pelabuhan njaba: kapal raksasa ing mburi kutha, mung siluet kabut ---------- */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  /** Siluet kapal: P = wangun-wangun [[x, y]...], L = larikan cendhela [x0, x1, y], G = garis lempengan. */
  function hull(P, L, G, seed, deep) {
    const [c, x] = cv(1024, 400), R = window.ArcadeCityMap.seeded(seed), path = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
    const g = x.createLinearGradient(0, 40, 0, 380); g.addColorStop(0, deep[0]); g.addColorStop(1, deep[1]); for (const p of P) { path(p); x.fillStyle = g; x.fill(); }
    x.globalCompositeOperation = 'source-atop'; x.lineJoin = 'round'; for (const p of P) { path(p); x.strokeStyle = 'rgba(28,12,30,.30)'; x.lineWidth = 3; x.stroke(); }
    x.strokeStyle = 'rgba(28,12,30,.22)'; x.lineWidth = 1.6; for (const [a, b, d, e] of G) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
    for (let i = 0; i < 70; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,170,120,.05)' : 'rgba(20,8,26,.10)'; x.fillRect(R() * 1024, 60 + R() * 280, 14 + R() * 70, 5 + R() * 18); }
    for (const p of P) { x.save(); path(p); x.clip(); x.translate(0, 3); path(p); x.strokeStyle = 'rgba(255,176,112,.55)'; x.lineWidth = 2.6; x.globalCompositeOperation = 'source-atop'; x.beginPath(); p.forEach(([a, b], i) => { const [d, e] = p[(i + 1) % p.length]; if (d > a && Math.abs(e - b) < (d - a) * 1.2) { x.moveTo(a, b); x.lineTo(d, e); } }); x.stroke(); x.restore(); } // pinggir ndhuwur kena srengenge
    for (const [a, b, y] of L) for (let i = a; i < b; i += 7) if (R() < 0.62) { x.fillStyle = `rgba(255,${190 + R() * 45 | 0},${120 + R() * 60 | 0},${0.35 + R() * 0.5})`; x.fillRect(i, y, 3, 2.4); }
    return c;
  }
  const box = (a, b, c, d, k = 0) => [[a + k, b], [c - k, b], [c, b + k], [c, d], [a, d], [a, b + k]];
  /** Kapal induk, irung ing kiwa. */
  const carrier = () => hull([
    box(640, 96, 652, 170), box(690, 60, 698, 150), box(720, 84, 726, 150), [[600, 176], [622, 132], [742, 126], [770, 150], [786, 178]], [[560, 206], [590, 168], [800, 168], [842, 206]], box(420, 182, 520, 210, 10), box(300, 196, 372, 214, 6),
    [[14, 244], [120, 216], [330, 204], [880, 198], [952, 218], [964, 262], [930, 296], [700, 312], [430, 306], [210, 282], [60, 262]], [[470, 300], [500, 344], [640, 350], [690, 306]], [[250, 284], [290, 316], [420, 318], [440, 300]], box(906, 186, 1004, 238, 12), box(906, 250, 1010, 304, 12), box(1000, 196, 1016, 230), box(1004, 260, 1020, 296), box(548, 344, 554, 384), box(596, 346, 600, 372),
  ], [[620, 760, 146], [604, 780, 184], [130, 860, 232], [220, 880, 250], [300, 640, 268], [510, 640, 328]], [[210, 210, 190, 278], [380, 204, 372, 304], [540, 202, 540, 306], [700, 200, 706, 310], [840, 198, 850, 300], [60, 240, 940, 226], [100, 262, 930, 276]], 21, ['#2c1b38', '#5a2f45']);
  /** Kapal kargo: balung dawa nggawa kontainer, irung ing tengen. */
  const freighter = () => { const P = [box(60, 214, 860, 238), box(20, 168, 150, 296, 22), box(0, 184, 24, 222), box(0, 244, 24, 282), [[830, 176], [900, 150], [968, 172], [1006, 220], [990, 262], [900, 292], [830, 276]], [[866, 156], [884, 116], [940, 116], [958, 170]], box(904, 70, 910, 120), box(930, 88, 935, 120), box(80, 130, 88, 172), box(110, 112, 116, 172)]; for (let i = 0; i < 8; i++) { const a = 172 + i * 82; P.push(box(a, 166 - (i % 3 === 1 ? 22 : 0), a + 72, 212, 4), box(a, 240, a + 72, 288 + (i % 4 === 2 ? 26 : 0), 4)); } return hull(P, [[872, 950, 136], [850, 990, 206], [846, 985, 226], [40, 140, 200], [40, 140, 260], [180, 820, 225]], Array.from({ length: 24 }, (_, i) => { const a = 184 + (i / 3 | 0) * 82 + (i % 3) * 22; return [a, 150, a, 316]; }), 33, ['#33203e', '#653547']); };
  /** Cagak sandhar: menara kerangka karo lengen lan pod. */
  const pylon = () => { const [c, x] = cv(256, 512), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#3a2340'); g.addColorStop(1, '#8a4848'); x.fillStyle = x.strokeStyle = g; x.lineWidth = 5; for (const a of [104, 152]) { x.beginPath(); x.moveTo(a, 40); x.lineTo(a + (a - 128) * 0.7, 512); x.stroke(); } x.lineWidth = 2.5; for (let y = 50; y < 500; y += 30) { x.beginPath(); x.moveTo(103, y); x.lineTo(154, y + 30); x.moveTo(153, y); x.lineTo(102, y + 30); x.stroke(); } x.fillRect(124, 0, 5, 46); x.fillRect(84, 34, 88, 26); x.fillRect(16, 92, 224, 14); x.fillRect(30, 106, 44, 20); x.fillRect(182, 106, 44, 20); x.fillRect(60, 190, 136, 10); x.fillStyle = 'rgba(255,205,140,.8)'; for (let i = 0; i < 26; i++) x.fillRect(22 + i * 8.4, 98, 3, 2.4); for (let i = 0; i < 8; i++) x.fillRect(90 + i * 10, 45, 4, 4); return c; };
  /* w = separo amba layar, y = dhuwure saka cakrawala, blink = [u, v, werna, wektu, gedhe] */
  const GIANTS = [
    { art: carrier, x: -0.56, y: 0.5, w: 0.5, p: 0.000013, bob: 0.006, sp: 0.0065, ph: 0, dir: -1, dock: [0.02, 0.16], blink: [[0.676, 0.15, 'r', 0, 1], [0.02, 0.61, 'w', 40, 1], [0.54, 0.95, 'r', 70, 0.8], [0.93, 0.48, 'g', 20, 0.7]], jets: [[0.995, 0.53], [1, 0.69]] },
    { art: freighter, x: 0.47, y: 0.42, w: 0.42, p: 0.000016, bob: 0.005, sp: 0.0052, ph: 2, dir: 1, trip: 1, dock: [-0.1, 0.14], blink: [[0.885, 0.18, 'r', 30, 1], [0.98, 0.55, 'w', 75, 1], [0.08, 0.3, 'g', 10, 0.7]], jets: [[0.0, 0.5], [0.0, 0.66]] },
    { art: carrier, x: 0.02, y: 0.71, w: 0.2, p: 0.00001, bob: 0.004, sp: 0.0044, ph: 4, dir: 1, flip: 1, fade: 0.7, drift: 0.05, blink: [[0.676, 0.15, 'r', 50, 0.6], [0.02, 0.61, 'w', 5, 0.6]], jets: [] },
  ], TRIP = [3300, 1500, 1500, 2100]; // kargo: sandhar 55 dtk, lunga 25, sepi 25, teka 35
  /** Papan kapal kargo: 0 = sandhar, 1 = wis ora katon. */
  const away = (t) => { t %= TRIP[0] + TRIP[1] + TRIP[2] + TRIP[3]; if (t < TRIP[0]) return [0, 0]; t -= TRIP[0]; if (t < TRIP[1]) { const u = t / TRIP[1]; return [u ** 2.2, Math.min(1, u * 6)]; } t -= TRIP[1]; if (t < TRIP[2]) return [1, 0]; const u = (t - TRIP[2]) / TRIP[3]; return [(1 - u) ** 2.4, 0.55 * Math.min(1, (1 - u) * 5)]; };
  function port(c, M, ASP) {
    const art = new Map(), pic = (f) => art.get(f) || art.set(f, f()).get(f), COL = { r: [1, 0.16, 0.1], g: [0.4, 1, 0.55], w: [1, 0.92, 0.8] }; for (const g of GIANTS) pic(g.art); pic(pylon); c.giantT = 1500;
    c.port = (top, zoom) => {
      const T = c.T, tx = (f) => c.texture(pic(f)); for (const g of GIANTS) {
        const [go, fire] = g.trip ? away(T + c.giantT) : [0, 0], w = g.w * zoom, h = w * 400 / 1024 * ASP, bx = (g.x - (c.view0 - M.CORE.x) * g.p) * zoom, by = top + g.y * zoom, X = bx + (g.drift || 0) * S(T * 0.0011) + g.dir * go * 1.9, Y = by + g.bob * S(T * g.sp + g.ph) + go * 0.2, k = g.fade || 1;
        if (g.dock) for (const d of [g.dock[0] - 0.13, g.dock[1]]) { const a = bx + d * zoom, b = 0.085 * zoom, y1 = by - h * 0.42; c.card(0, tx(pylon)); c.quad(a - b, y1 - b * 2 * 2 * ASP, a + b, y1 + 0.02, [0, 0, 1, 1], [1, 1, 1, 0.85]); const q = 0.5 + 0.5 * S(T * 0.05 + a * 9); c.lume(a, y1 + 0.015, 0.014, 0.014, COL.r, 0.25 + 0.7 * q); }
        if (Math.abs(X) > 1 + w) continue; const put = (u, v) => [X + (g.flip ? 1 - 2 * u : 2 * u - 1) * w, Y + (1 - 2 * v) * h];
        for (const [u, v] of g.jets) { const f = g.trip ? fire : 0.12 + 0.05 * S(T * 0.09); if (f > 0.02) { const [a, b] = put(u, v); c.lume(a - g.dir * 0.03, b, 0.09 * zoom, 0.03 * zoom, [1, 0.6, 0.3], 0.9 * f); c.lume(a, b, 0.03 * zoom, 0.024 * zoom, [1, 0.9, 0.75], f); } }
        c.card(0, tx(g.art)); c.quad(X - w, Y - h, X + w, Y + h, g.flip ? [1, 0, 0, 1] : [0, 0, 1, 1], [1, 1, 1, k]);
        for (const [u, v, col, at, s] of g.blink) { const n = (T + at) % 110, on = col === 'w' ? (n < 6 || (n > 12 && n < 18) ? 1 : 0) : 0.2 + 0.8 * Math.max(0, S((T + at) * 0.045)) ** 3; if (on) { const [a, b] = put(u, v); c.lume(a, b, 0.024 * s * zoom, 0.024 * s * zoom, COL[col], on); } }
      }
      c.lume(0, top + 0.06, 1.7, 0.2, [0.9, 0.4, 0.2], 0.34); // kabut ing sikile pelabuhan
    };
  }

  /** Pasang kabeh menyang kutha c. */
  function life(c, { make, M, ASP }) {
    port(c, M, ASP); const D = c.things, fx = (key, f) => D.push({ fx: f, key, z: key, x: 0 }), at = (x, y, z) => { const q = c.proj(z); return [(x - c.view0) * q * c.K, c.hor - (c.camh - y) * q * c.K * ASP, q * c.K]; };
    const model = make('ship'), ship = { m: model, kit: [1.9, 1.8, 1.75], near: 0.6, x: PAD.x, y: PAD.y, z: PAD.z, key: M.HALL + 28, w: 900, hue: 3 }; D.push(ship); c.dust = []; c.shipT = 900; // wiwit nalika lagi parkir
    /** Titik iki ketutup gedhong lor? (cahya ora ngerti kedhalaman, dadi diitung) */
    const hid = (x, y, z) => { const k = c.proj(z) / c.proj(M.HALL), X = c.view0 + (x - c.view0) * k, Y = c.camh + (y - c.camh) * k; return M.PLACES.some((h) => h.type === 'hall' && Math.abs(X - h.x) < h.w * 1.04 && Y < h.h * 0.9); };
    c.dockTick = () => {
      const f = c.fly = flight(c.shipT++), h = f.y - PAD.y; Object.assign(ship, { x: f.x, y: f.y, z: f.z, lean: [f.nose, f.bank] }); ship.skip = f.gone || at(f.x, f.y, f.z)[1] > 1.05 || f.z < c.cz + 60; ship.key = f.z > M.HALL ? M.HALL + 28 : f.z;
      if (!f.gone && f.power > 0.2 && h < 620 && c.T % 2 === 0) for (let i = 0; i < 3; i++) { const a = rnd(0, 6.283), v = rnd(5, 11) * (1 - h / 900), r = rnd(120, 420); c.dust.push({ x: PAD.x + C(a) * r, y: PAD.y + rnd(0, 20), z: PAD.z + S(a) * r * 0.9, vx: C(a) * v, vy: rnd(0.4, 2.2), vz: S(a) * v * 0.7, s: rnd(50, 95), t: 0, T: rnd(55, 115), a: 0.5 * (1 - h / 640) }); }
      for (const p of c.dust) { p.t++; p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vx *= 0.965; p.vz *= 0.965; } c.dust = c.dust.filter((p) => p.t < p.T);
      for (const s of far) s.p = (s.p + s.v + 1) % 1;
    };
    /* bayangan: cilik lan peteng yen cedhak, amba lan tipis yen dhuwur; nalika lunga nyabrang pasar */
    const shade = (y, half, a) => { const f = c.fly; if (!f || f.gone || a < 0.02) return; const v = [], r = half, P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const q = at(f.x + i * r, y, Math.max(f.z + j * r * 0.95, c.cz - 900)); return [q[0], q[1], i, j]; }); for (const p of P) v.push(...p, 0.015, 0.01, 0.02, a); c.card(2); c.tris(v, true); };
    const spread = (h) => 430 + h * 0.2, dark = (h) => 0.82 / (1 + h / 900);
    fx(M.HALL + 29, () => { const f = c.fly; if (f && Math.abs(f.z - PAD.z) < 700) shade(PAD.y + 9, Math.min(560, spread(f.y - PAD.y)), dark(f.y - PAD.y)); });
    c.under = () => { const f = c.fly, hz = c.ground(0, c.cz + 6500)[1]; if (hz < 1.1) c.lume(0, hz, 2.2, 0.085, [0.95, 0.42, 0.2], 0.42); if (f && f.i === 4 && f.z < 4700) shade(2, spread(f.y) * 0.9, 0.42); };
    const glow = () => {
      const f = c.fly; if (!f || f.gone || ship.skip) return; const p = f.power * (0.88 + 0.12 * S(c.T * 1.7)), rows = JETS.map((j) => [f.x + j[0], f.y + j[1] + j[2] * f.nose + j[0] * f.bank, f.z + j[2]]);
      if (p > 0.02) for (const [x, y, z] of rows) if (!hid(x, y, z)) { const [X, Y, k] = at(x, y, z), len = 210 * p * (0.9 + 0.1 * S(c.T * 2.3 + x)); c.lume(X, Y, 190 * k * p, 190 * k * p, [1, 0.45, 0.14], 0.5 * p); c.lume(X, Y - len * 0.5 * k * ASP, 40 * k, len * k, [1, 0.62, 0.28], 0.85 * p); c.lume(X, Y, 46 * k, 46 * k, [1, 0.95, 0.85], p); }
      if (p > 0.02 && f.y < 900) { const a = p * (1 - f.y / 900); const [X, Y, k] = at(PAD.x, PAD.y + 6, PAD.z - 60); c.lume(X, Y, 640 * k, 190 * k, [1, 0.42, 0.14], 0.55 * a); }
      for (const [s, col, ph] of [[-1, [1, 0.12, 0.08], 0], [1, [0.3, 1, 0.45], 0], [0, [1, 1, 1], 1]]) { const y = f.y + (s ? 330 : 470) * SHIP + s * 440 * f.bank, x = f.x + s * 440, z = f.z + (s ? -40 : 120), on = ph ? (c.T % 80 < 6 ? 1 : 0) : 0.55 + 0.35 * S(c.T * 0.08); if (on && !hid(x, y, z)) { const [X, Y, k] = at(x, y, z); c.lume(X, Y, 70 * k, 70 * k, col, on); } }
    };
    const jet = { fx: glow, get key() { return ship.key - 1; }, z: 0, x: 0 }; D.push(jet);
    fx(4900, () => { for (const p of c.dust) { const [x, y, k] = at(p.x, p.y, p.z), t = p.t / p.T, r = p.s * (1 + t * 2.4) * k; if (Math.abs(x) > 1.4) continue; c.card(2); c.quad(x - r, y - r * 0.62 * ASP, x + r, y + r * 0.62 * ASP, [-1, -1, 1, 1], [0.62, 0.47, 0.37, p.a * Math.min(1, t * 7) * (1 - t)]); } });
    // lampu landasan nuntun: kelip gantian nalika pesawat teka utawa mangkat
    fx(M.HALL + 26.5, () => { const f = c.fly, busy = f && (f.i < 2 || f.i === 3); for (let i = 0; i < 4; i++) { const [X, Y, k] = at(PAD.x + (i & 1 ? 455 : -455), PAD.y + 38, PAD.z + (i & 2 ? 400 : -430)), on = busy ? ((c.T / 12 | 0) % 4 === i ? 1 : 0.25) : 0.35; c.lume(X, Y, 90 * k, 90 * k, [1, 0.6, 0.15], on); } });

    /* pesawat adoh: model sing padha, dadi siluet kabut ing langit */
    const far = [{ p: 0.18, v: 0.00042, y: 0.72, s: 0.42, ry: -1.1 }, { p: 0.62, v: -0.0003, y: 0.56, s: 0.34, ry: 1.1 }, { p: 0.9, v: 0.00023, y: 0.36, s: 0.26, ry: -1.1 }]; c.far = far; c.ships = [];
    c.distant = (top) => { const z = c.cz + 6900, q = c.proj(z) * c.K; for (const s of far) { const X = s.p * 3 - 1.5, Y = Math.min(top + s.y, 0.985 - 0.09 * s.s * 0.5) + 0.006 * S(c.T * 0.012 + s.s * 9); c.mesh3({ m: model, kit: [1.2, 0.95, 1.05], near: 0.4, hue: 3, x: c.view0 + X / q, y: c.camh - (c.hor - Y) / (q * ASP), z, w: 4000, s: s.s, ry: s.ry, lean: [0.03, 0] }); const d = Math.sign(s.v); c.lume(X - d * 440 * s.s * q, Y + 190 * s.s * q * ASP, 0.022 * s.s, 0.022 * s.s, [1, 0.55, 0.25], 1); c.lume(X - d * 760 * s.s * q, Y + 170 * s.s * q * ASP, 0.07 * s.s, 0.006 * s.s, [1, 0.5, 0.25], 0.5); if ((c.T + s.s * 40 | 0) % 90 < 8) c.lume(X, Y + 430 * s.s * q * ASP, 0.012, 0.012, [1, 0.25, 0.2], 1); } };

    /* menara dermaga */
    const t = D.find((q) => q.tower); if (t) {
      const board = schedule(c.gl), [x, z] = [t.x, t.z];
      fx(z - 3, () => { const al = t.al ?? 1, tex = board(c.T, c.fly || flight(0)), a = at(x - 318, 430, z - 262), b = at(x + 318, 828, z - 262); if (b[0] < -1.1 || a[0] > 1.1 || z < c.cz) return; c.lume((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 430 * a[2], 330 * a[2], [1, 0.5, 0.2], 0.2 * al); c.card(0, tex, c.haze(z) * 0.4); c.quad(a[0], a[1], b[0], b[1], [0, 0, 1, 1], [1.15, 1.05, 1.05, al]); });
      fx(z - 4, () => { if (z < c.cz) return; const al = t.al ?? 1; for (const [dx, y, r, col, ph] of [[-46, 1935, 100, [1, 0.12, 0.06], 0], [70, 1800, 70, [1, 0.12, 0.06], 2.2], [-232, 1190, 62, [1, 0.6, 0.15], 1], [232, 1190, 62, [1, 0.6, 0.15], 4.1]]) { const [X, Y, k] = at(x + dx, y, z - (y < 1300 ? 230 : 0)), b = Math.max(0, S(c.T * 0.06 + ph)) ** 4; c.lume(X, Y, r * (0.5 + b) * k, r * (0.5 + b) * k, col, (0.25 + 0.75 * b) * al); } const [X, Y, k] = at(x, 1370, z - 200); c.lume(X, Y, 330 * k, 200 * k, [1, 0.72, 0.4], 0.3 * al); });
    }
  }
  window.ArcadeCityDock = { life, flight, PAD, PLAN, LOOP, SHIP };
})();
