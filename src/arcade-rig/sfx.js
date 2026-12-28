/* SFX arcade: mung ngrungokake kahanan rig / stage saben tick, ora ngowahi gerakan utawa damage.
   Swarane diracik dening hud-preview/arcade-rig/sfx/build.py. Ganti swara = ganti file wav kanthi jeneng sing padha, banjur jalanake hud-preview/city/tools/pack-field.py (sing diputer salinan mp3). */
(() => {
  const DIR = (window.ARCADE_BASE || '') + '/assets/arcade-sfx/', KEY = 'arcade-sfx-off';
  // [banter, jarak minimal (ms), cacah paling akeh bareng]
  const S = {
    swing1: [0.5, 50, 3], swing2: [0.55, 50, 3], swingaxe: [0.85, 60, 3], cut: [0.8, 45, 4], cutbig: [1, 80, 2], chop: [1, 50, 3], axeground: [1.1, 160, 2], block: [0.8, 90, 2], hurt: [0.8, 120, 2], fall: [0.75, 90, 3], step: [0.35, 90, 2], dodge: [0.6, 120, 2],
    shot1: [0.95, 45, 6], shot2: [1, 45, 6], shotbig: [1.25, 90, 2], charge: [0.55, 200, 1], ray: [0.85, 60, 5], bullet: [0.38, 45, 3],
    puff: [0.55, 160, 2], puffhurt: [0.5, 130, 2], puffdie: [0.7, 90, 3], puffroar: [1, 300, 1], hop: [0.5, 180, 2], hophurt: [0.5, 130, 2], hopdie: [0.7, 90, 3], hoproar: [1, 300, 1], imp: [0.55, 160, 2], imphurt: [0.55, 130, 2], impdie: [0.75, 90, 3], improar: [1, 300, 1], boar: [0.7, 180, 2], boarhurt: [0.65, 160, 2], boardie: [0.85, 90, 2], boarroar: [1, 300, 1],
    behroar: [1.1, 900, 1], behgroan: [0.7, 700, 1], behdie: [1.1, 900, 1], behhurt: [0.5, 900, 1], whoosh: [0.95, 200, 2], behstep: [0.55, 130, 2], quake: [1.35, 160, 2], slam: [0.85, 90, 3], root: [0.75, 70, 3], crystal: [0.6, 50, 4], ultcharge: [0.9, 900, 1], beam: [1, 300, 2],
  };
  const VOICE = { puff: 'puff', hopper: 'hop', imp: 'imp', boar: 'boar' }, buf = {}, got = {}, last = {}, live = {}, count = {};
  let ctx = null, out = null, city = false, off = false; try { off = localStorage.getItem(KEY) === '1'; } catch { /* mode privat */ }

  let held = false; // pause: swara mandheg ing panggonane, lanjut saka kono maneh
  function open() { // browser mung ngolehi swara sawise ana sentuhan / tombol
    if (off) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ctx) { ctx = new AC(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.008; lim.release.value = 0.14; const low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 130; low.gain.value = 3; out = ctx.createGain(); out.gain.value = 0.95; out.connect(low); low.connect(lim); const top = ctx.createWaveShaper(); top.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); }); lim.connect(top); top.connect(ctx.destination); }
    if (ctx.state !== 'running' && !held) ctx.resume().catch(() => {}); ctx.onstatechange ||= () => dispatchEvent(new Event('arcade-sfx'));
    return Promise.all((city ? ['step'] : Object.keys(S)).map((n) => got[n] ||= (async () => { try { const read = async (e) => { const u = DIR + n + e, r = await fetch(window.optAsset?.(u) ?? u); if (!r.ok) throw new Error(r.status); return ctx.decodeAudioData(await r.arrayBuffer()); }; buf[n] = await read('.mp3').catch(() => read('.wav')); } catch (e) { console.warn('SFX failed to load:', n, e); } })()));
  }
  /** v = pengali banter, r = nada, pan = -1 kiwa .. 1 tengen */
  function play(n, v = 1, r = 1, pan = 0) {
    const s = S[n]; if (!s) return; count[n] = (count[n] || 0) + 1; if (off || !ctx || ctx.state !== 'running' || held || !buf[n] || document.hidden) return;
    const t = performance.now(); if (t - (last[n] ?? -1e9) < s[1]) return; last[n] = t; if (window.sfxSwap?.(n, v, pan, ctx, out)) return; const L = live[n] ||= []; while (L.length >= s[2]) { const o = L.shift(); o.g.gain.setTargetAtTime(0, ctx.currentTime, 0.012); o.q.stop(ctx.currentTime + 0.06); } // kebak: sing paling lawas dipotong alus, sing anyar mesthi metu
    const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = buf[n]; q.playbackRate.value = r * (0.95 + Math.random() * 0.1); g.gain.value = s[0] * v * (0.9 + Math.random() * 0.15); q.connect(g);
    let e = g; if (ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(e); } e.connect(out); const v0 = { q, g }; L.push(v0); q.onended = () => { const i = L.indexOf(v0); if (i >= 0) L.splice(i, 1); e.disconnect(); }; q.start();
  }
  const sound = play;
  const mute = (v) => { off = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* mode privat */ } if (v) ctx?.suspend(); else open(); };
  const hold = (v) => { if (held === v) return; held = v; if (v) ctx?.suspend(); else if (ctx) open(); dispatchEvent(new Event('arcade-sfx')); };
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => open(), { passive: true });

  /** Pasang kuping neng rig bengkel utawa stage. */
  function attach(r) {
    if (r.sfx) return; r.sfx = true; city = !!window.ArcadeCity && r instanceof window.ArcadeCity.City; /* kutha mung butuh swara jangkah; liyane diundhuh pas tarung */ open(); /* swara dikemot saiki, dadi klik kapisan langsung muni */ const tick = r.tick, HS = new WeakMap(), seen = new WeakSet(), mem = new WeakMap(), pan = (f) => (f.e.x - r.x) * (r.dir || 1) / 1900, panX = (x) => (x - (r.wx ?? x)) / 1900;
    const big = (f) => f?.d?.boss || f?.k === 'boar' || f?.culprit;
    const wrap = (h) => ({ ...h, hit: (q) => { h?.hit?.(q); if (q.kind === 'dmg') land(q); else if (!q.evade) play(q.kind === 'block' ? 'block' : 'hurt'); } }); let hooks = wrap(r.hooks); Object.defineProperty(r, 'hooks', { configurable: true, enumerable: true, get: () => hooks, set: (h) => { hooks = wrap(h); } }); // mode solo masang hooks anyar sawise iki: swara kena kudu tetep muni
    if (r.ui) { const u = r.ui.hit; r.ui.hit = (q) => { u?.(q); if (q.kind === 'hurt') play('hurt'); else if (q.kind === 'block' && !q.evade) play('block'); }; }
    function land(q) { const f = r.cur || r.tgt, p = f ? pan(f) : 0.2; if (r.kind === 'gun') play('bullet', q.big ? 1.3 : 1, big(f) ? 0.8 : 1, p); else if (q.big && r.kind !== 'axe') play('cutbig', 1, 1, p); else play(r.kind === 'axe' ? 'chop' : 'cut', 1, (big(f) ? 0.85 : 1) * (q.big ? 0.9 : 1), p); }

    function hero(pn = 0) {
      window.sfxWho = r.cls; const H = HS.get(r.me || r) || { mv: null, f: 0, g: 0 }; HS.set(r.me || r, H); const play = (n, v = 1, q = 1, p = pn) => sound(n, v * (pn ? 0.85 : 1), q, p);
      const m = r.mv, f = r.f, p = m === H.mv && f >= H.f ? H.f : 0, at = (n) => n != null && p < n && f >= n; H.mv = m; H.f = f;
      if (m) {
        if (m.fire) { for (const s of m.fire) if (at(s)) { const l = s === m.fire[m.fire.length - 1]; if ((m.big || 1) > 2) { play('shotbig'); play('ray', 1, 0.8); } else if (m.beam && s > (m.ray || 0)) play('ray', 0.9, l ? 0.92 : 1.08); else play(l ? 'shot2' : 'shot1', 1, (m.big || 1) > 1.3 ? 0.88 : 1); } if (at(m.charge?.[0])) play('charge'); }
        else if (m.gap != null && r.kind !== 'gun') { const w = r.kind === 'axe' ? 'swingaxe' : m.impact || m.lift ? 'swing2' : 'swing1'; m.hit.forEach((h, i) => at(Math.max(1, h - (r.kind === 'axe' ? 10 : 4))) && play(w, 1, 1 + (i % 2) * 0.12)); if (r.kind === 'axe' && (m.slam || m.impact) && at(m.hit[m.hit.length - 1])) play('axeground', m.slam ? 1 : 0.75, m.slam ? 1 : 1.12); } // lemah pecah: bareng karo gambare, sanajan ora ana sing kena
        if (at(2) && (m.evade || m.home || m.path && !m.gap && m.fire)) play('dodge', m.evade ? 1 : 0.6); if (at(m.thud?.[0])) play('fall'); if (at(m.land)) play('step', 1.6, 0.8);
      }
      if (r.on && r.walk > 0.3) { const g = Math.floor(r.gait * 2); if (g !== H.g) play('step', 1, 1, 0); H.g = g; }
    }
    function foe(f) {
      const o = mem.get(f) || {}, v = VOICE[f.k] || 'imp', e = f.e, s = f.size || 1, cul = f.culprit, rate = cul ? 0.78 : Math.max(0.85, 1.2 - s * 0.15), P = pan(f), say = (n, a = 1) => play(v + n, a, rate, P);
      if (f.d?.boss) boss(f, o, P); else {
        if (e.clip !== o.clip || (e.clip && e.t < o.t)) { if (e.clip === 'atk') say(''); else if (e.clip === 'dead' && !o.dead) { say('die'); o.dead = 1; } else if (!f.dead && ['hit', 'launch', 'air', 'air2'].includes(e.clip) && Math.random() < 0.5) say('hurt'); }
        if (f.dead && !o.dead) { o.dead = 1; say('die'); } if (e.down === 2 && o.down === 1) play('fall', 0.7 * Math.min(1.3, s), 1 / Math.max(0.8, s), P);
        if (cul && (o.asleep && !f.asleep || f.mad && !o.mad)) play(v + 'roar', 1, f.mad ? 0.85 : 1, P);
        const q = f.rush; if (q && q.t > 0) { if (o.q !== q) { play('whoosh', q.hop ? 0.5 : 0.7, q.hop ? 1.7 : 1.4, P); if (!q.hop) say('', 1.2); o.q = q; } if (f.k === 'boar' && !q.hop && q.t % 6 === 0) play('behstep', 0.7, 1.5, P); }
      }
      Object.assign(o, { clip: e.clip, t: e.t, down: e.down, asleep: f.asleep, mad: f.mad }); mem.set(f, o);
    }
    function boss(f, o, P) {
      const m = f.mv, t = m?.t || 0, p = o.mv === m ? o.mt : 0, at = (n) => p < n && t >= n; if (!m || o.mv !== m) o.mv = m; o.mt = t; P *= 0.4;
      if (m) switch (m.n) {
        case 'spawn': if (at(24)) play('root', 1, 0.6, P); if (at(70)) play('behroar', 1, 1, P); break;
        case 'shake': if (at(14)) play('behgroan', 1, 1, P); if (at(58)) play('whoosh', 0.8, 1, P); if (at(70)) play('quake', 1, 1, P); break;
        case 'sweep': if (at(8)) play('behgroan', 0.8, 1.15, P); if (at(36)) play('whoosh', 1.1, 0.85, P); if (at(53)) play('slam', 0.7, 0.8, P); break;
        case 'hook': if (at(32)) play('whoosh', 0.9, 1.1, P); if (at(50)) play('quake', 0.85, 1.2, P); break;
        case 'rage': if (at(26)) play('behroar', 1, 1, P); if (at(62)) play('slam', 1, 0.75, P); if (at(176)) play('ultcharge', 0.6, 1.3, P); break;
        case 'ult': if (at(12)) play('ultcharge', 1, 1, P); if (at(106)) play('behroar', 0.9, 1.15, P); if (at(248)) play('behgroan', 1, 0.85, P); break;
        case 'turn': if (at(6)) play('behgroan', 0.8, 1.05, P); if (at(12) || at(38)) play('behstep', 1, 1, P); break;
        case 'dead': if (at(2)) play('behdie', 1, 1, P); if (at(74)) play('quake', 1.1, 0.85, P); break;
      }
      for (const l of f.lanes || []) if (!seen.has(l) && t >= l.at) { seen.add(l); play('beam', 1, 1, P); }
      const g = Math.floor((f.gp || 0) * 4); if (o.g != null && g !== o.g && !m) play('behstep', 1, 1, P); o.g = g;
      if (!f.dead && !m && f.hurt === 60 && Math.random() < 0.3) play('behhurt', 1, 1, P);
    }
    function marks() {
      for (const m of r.marks || []) { if (m.t < m.T || seen.has(m) || m.f.dead) continue; seen.add(m); const P = panX(m.x);
        if (m.f.d.boss) { if (m.big) play('root', 1.1, 0.8, P); else if (m.cry) play('crystal', 1, 0.9 + Math.random() * 0.3, P); else if (m.quiet && m.f.mv?.n === 'shake') play('slam', 0.8, 0.8, P); }
        else if (m.root) play('root', 1, 1.1, P); else if (m.claw) play('swing2', 1.3, m.both ? 0.75 : 0.95, P); else if (m.leap || m.slam) play('slam', m.slam ? 1.2 : 1, m.f.k === 'puff' ? 1.15 : 0.9, P); else if (m.quiet && m.f.k === 'hopper') play('slam', 0.5, 1.3, P); }
    }
    const lab = { k: '', d: {}, size: 1 };
    r.tick = function (...a) { const v = tick.apply(this, a); if (r.on) { const a = r.me; for (const h of r.party) { r.take(h); hero(Math.max(-0.6, Math.min(0.6, (r.wx - r.sc.x) / 1900)) || 0.001); } r.take(a); for (const f of r.foes) foe(f); marks(); } else { hero(); if (r.enemy) { lab.e = r.e; lab.k = r.enemy.key || r.enemy.id || ''; lab.dead = r.e.clip === 'dead'; if (!lab.dead && mem.get(lab)) mem.get(lab).dead = 0; foe(lab); } } return v; };
  }
  window.ArcadeSfx = { get waiting() { return !off && !held && ctx?.state !== 'running'; }, open, play, mute, hold, attach, count, buf, get off() { return off; }, get ctx() { return ctx; } };
})();
