/* KUTHA ARCTRON — jagoan saka klip video: saben arah nduwe lembar bingkai dhewe (samping, ngarep, mburi, muter), kaya sprite game arcade nanging saka gambar realistis.
 * Murup nganggo ?walker=warrior-42. Bingkai dipilih saka ADOH sing wis dilakoni, dudu saka wektu, dadi sikil ora mleset. */
(function () {
  const lerp = (a, b, t) => a + (b - a) * t, City = window.ArcadeCity.City, BASE = '/assets/arctron/hero/';
  /** walk/run = piksel klip saben bingkai (diukur saka tlapak sing napak), sc = satuan kutha saben piksel klip, turn = nomer bingkai lembar muter kanggo saben arah. */
  const HERO = { 'warrior-42': { sc: 1.28, shrink: 0.85, walk: 17, run: 45, ring: 28, turn: { R: 0, F: 4, L: 8, B: 17.4 } } };
  const name = new URLSearchParams(location.search).get('walker'), H = HERO[name]; window.ArcadeCitySprite = { HERO }; if (!H) return;
  const V = 18, FPS = 24, pace = (px) => px * H.sc * FPS / 60 / V, held = { run: false }, load = City.prototype.load, draw = City.prototype.drawHero, stride = City.prototype.stride;
  addEventListener('keydown', (e) => { if (e.key === 'Shift') held.run = true; if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') || e.repeat) return; if (e.key === 'j' || e.key === 'J') held.hit = true; }); addEventListener('keyup', (e) => { if (e.key === 'Shift') held.run = false; }); addEventListener('blur', () => { held.run = false; });
  Object.assign(City.prototype, {
    async load() {
      const j = await (await fetch(`${BASE}${name}.json`)).json(), gl = this.gl, s = this.lite ? 0.6 : 1, a = {};
      const get = async (k) => { const b = await (await fetch(`${BASE}${name}-${k}.webp`)).blob(), im = await createImageBitmap(b, s < 1 ? { resizeWidth: Math.round(j[k].W * s), resizeHeight: Math.round(j[k].H * s), resizeQuality: 'high' } : {}), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); this.params(gl.LINEAR_MIPMAP_LINEAR); im.close(); a[k] = { ...j[k], t }; };
      this.pace = pace(H.walk); this.sp = { a, v: 'R', c: H.turn.R, d: 0, x: null, z: null, w: 0, cur: null, old: null, f: 1, act: null };
      const first = ['walk', 'turn', 'front', 'back'].map(get); Promise.all(first).then(() => Promise.all(Object.keys(j).filter((k) => !a[k]).map(get))).catch((e) => console.error('hero sprite', e)); await Promise.all(first); return load.call(this);
    },
    stride(mx, mz) {
      const q = this.sp; if (!q) return stride.call(this, mx, mz); if (held.hit) { held.hit = false; if (q.a.punch && !q.act) { q.act = { k: 'punch', t: 0 }; if (q.v === 'F' || q.v === 'B') { q.v = this.dir < 0 ? 'L' : 'R'; } } }
      if (q.act) { q.act.t++; if (q.act.t * FPS / 60 >= q.a[q.act.k].n - 1) q.act = null; mx = mz = 0; }
      const side = q.v === 'R' || q.v === 'L', far = this.way.reduce((o, [x, z]) => [o[0] + Math.hypot(x - o[1], z - o[2]), x, z], [0, this.wx, this.z])[0], full = Math.hypot(...this.stick) > 0.92;
      if (far > 900) q.dash = 1; else if (far < 320) q.dash = 0; const run = (held.run || full || q.dash) && q.a[side ? 'run' : q.v === 'F' ? 'runf' : 'runb'];
      q.run = lerp(q.run || 0, run ? 1 : 0, 0.12); this.pace = lerp(pace(H.walk), pace(H.run), q.run); return stride.call(this, mx, mz);
    },
    /** Bingkai sing kudu digambar saiki: [lembar, nomer, diwalik]. */
    pickFrame() {
      const q = this.sp, X = this.wx, Z = this.z, d = q.x === null ? 0 : Math.hypot(X - q.x, (Z - q.z) / 0.85), dt = Math.min(4, Math.max(0, this.T - (q.T ?? this.T))); q.x = X; q.z = Z; q.T = this.T; if (d < 300) q.d += d; if (dt) q.go = d / dt > 1; const u = Math.abs(this.vx), w = Math.abs(this.vz), n = H.ring;
      if (q.go && Math.max(u, w) > 0.12 && !q.act) { const side = q.v === 'R' || q.v === 'L'; if (side ? w > u * 1.35 : w > u * 0.8) q.v = this.vz > 0 ? 'B' : 'F'; else q.v = this.vx > 0 ? 'R' : 'L'; }
      const goal = H.turn[q.v]; let e = ((goal - q.c) % n + n * 1.5) % n - n / 2; if (Math.abs(e) > 0.01) { q.c += Math.sign(e) * Math.min(Math.abs(e), 0.85 * dt); q.c = (q.c % n + n) % n; e = ((goal - q.c) % n + n * 1.5) % n - n / 2; }
      const flip = q.v === 'L', px = q.d / H.sc, at = (k, i) => [q.a[k], ((Math.floor(i) % q.a[k].n) + q.a[k].n) % q.a[k].n, flip && k !== 'turn', k];
      if (Math.abs(e) > 0.6) return at('turn', Math.round(q.c)); if (q.act) return at(q.act.k, q.act.t * FPS / 60);
      if (!q.go) { q.d = 0; return q.v === 'R' || q.v === 'L' ? (q.a.idle ? [...at('idle', this.T * 8 / 60), this.T * 8 / 60 % 1] : [q.a.turn, 0, flip, 'stand']) : at('turn', Math.round(goal)); }
      const R = q.run > 0.5, [wk, rn] = q.v === 'F' ? ['front', 'runf'] : q.v === 'B' ? ['back', 'runb'] : ['walk', 'run']; return R && q.a[rn] ? at(rn, px / H.run) : at(wk, px / H.walk);
    },
    drawHero() {
      const q = this.sp; if (!q) return draw.call(this); const X = this.wx, Z = this.z, f = this.pickFrame(); if (q.cur && q.cur[3] !== f[3]) { q.old = q.cur; q.f = 0; } q.cur = f; q.f = Math.min(1, q.f + 0.2); if (q.f >= 1) q.old = null;
      const [x, y] = this.ground(X, Z), A = window.ArcadeCity.ASP, K = this.K * this.proj(Z) * H.sc, L = this.lampAt(X, Z - 60), w = q.lit = (q.lit || L).map((v, i) => lerp(v, L[i], 0.12)), c = w.map((v, i) => (1.08 + v * 0.58) * [1.05, 0.99, 0.95][i]);
      this.blob(X, Z, 230, 0.8); this.blob(X, Z, 130, 0.55); this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vb);
      const put = ([s, i, flip], a) => { const k = K / (s.s || H.shrink), cx = i % s.col * (s.w + 2), cy = Math.floor(i / s.col) * (s.h + 2), u0 = cx / s.W, u1 = (cx + s.w) / s.W, v0 = cy / s.H, v1 = (cy + s.h) / s.H, l = flip ? s.w - s.ox : s.ox; this.card(0, s.t); this.quad(x - l * k, y - (s.h - s.oy) * k * A, x + (s.w - l) * k, y + s.oy * k * A, flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1], [...c, a]); };
      if (q.old) put(q.old, Math.min(1, 2 - 2 * q.f)); const al = q.old ? Math.min(1, q.f * 2) : 1; put(f, al); if (f[4]) put([f[0], (f[1] + 1) % f[0].n, f[2]], al * f[4]); // ambegan alon: bingkai candhake dicampur supaya alus
    },
  });
})();
