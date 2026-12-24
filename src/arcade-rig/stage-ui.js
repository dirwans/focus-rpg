/* ARCADE RIG — tampilan stage: getih, AUTO, pilihan Culprit, joystick, tombol. Mesine neng stage.js. */
(function () {
  const { Stage, WAVES } = window.ArcadeStage;
  const logo = `<span class="lgw"><i class="lg" style="--lg:url('${window.ARCADE_BASE || ''}/assets/arctron/arctron_logo.png')"></i></span>`; // lambang Arctron, padha karo sing neng app
  const GRADE = { common: [null, [0.8, 0.88, 1], 1], B: ['#38a8ff', [0.22, 0.66, 1], 1.4], A: ['#b05cff', [0.69, 0.36, 1], 2.1], S: ['#ffb820', [1, 0.72, 0.13], 3.3], SSS: ['#ff2f7d', [1, 0.2, 0.48], 5.5] };
  /* Battle bar after RF Online Next: round weapon button with small round buttons on its arc, potion + square skill slots at the bottom.
     --u = size of one small button; everything around the weapon is placed from it. Below 640px (phone upright) the controls sit under the picture. */
  const CSS = `
  .st { position:relative; max-width:min(1560px,calc((100dvh - 12px) * 16 / 9)); margin:0 auto; border:1px solid #263149; border-radius:4px; overflow:hidden; background:#10181d; container-type:inline-size; user-select:none; -webkit-user-select:none; touch-action:none; font:500 13px/1.3 Bahnschrift,'DIN Alternate','Roboto Condensed','Segoe UI',system-ui,sans-serif; color:#eaf3f7; --ice:#a9e4ff; --glass:rgba(12,18,24,.62); --line:rgba(200,226,240,.34); }
  .st canvas { display:block; width:100%; aspect-ratio:16/9; }
  .st .pn { background:var(--glass); border:1px solid var(--line); }
  .st button { font:inherit; color:inherit; background:var(--glass); border:1px solid var(--line); border-radius:0; padding:0 12px; min-height:36px; cursor:pointer; touch-action:manipulation; }
  .st button:hover { border-color:var(--ice); } .st button:focus-visible { outline:2px solid var(--ice); outline-offset:2px; }
  .st svg { display:block; width:58%; height:58%; margin:auto; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; } .st svg .f { fill:currentColor; stroke:none; }
  .st .row { display:flex; justify-content:space-between; gap:8px; } .st .sub { font-size:12px; color:#b7c8d2; }
  .st .bar2 { display:block; height:9px; background:rgba(0,0,0,.55); overflow:hidden; margin:4px 0; } .st .bar2 i { display:block; height:100%; width:100%; background:#46d483; transform-origin:0 50%; } .st .bar2 i.low { background:#ff5a4d; }
  .st .dmg { font-size:clamp(15px,1.7cqw,26px); } .st .dmg.big { font-size:clamp(22px,2.7cqw,42px); }

  .st .left { position:absolute; left:14px; top:14px; width:clamp(190px,19cqw,270px); display:grid; gap:6px; } .st .hp { padding:6px; }
  .st .who { display:block; width:100%; text-align:left; padding:4px 7px; margin-bottom:4px; background:none; border-color:transparent; } .st .who[aria-pressed=true] { background:linear-gradient(90deg,rgba(169,228,255,.22),transparent); border-color:transparent; border-left:3px solid var(--ice); } .st .who .bar2 { margin:3px 0 0; } .st .who.down { opacity:.6; } .st .hp .sub { padding:0 7px; }
  .st .lg { width:18px; height:18px; flex:none; background:#ff5a3c; -webkit-mask:var(--lg) center/108% no-repeat; mask:var(--lg) center/108% no-repeat; } .st .lgw { display:inline-flex; filter:drop-shadow(0 0 3px rgba(255,40,0,.9)); } .st .who .row > span:first-child, .st .tag b { display:inline-flex; align-items:center; gap:5px; }
  .st .pol { padding:5px 6px 6px; } .st .pol > span { display:block; margin:0 0 4px 2px; } .st .pol div { display:flex; gap:4px; } .st .pol button { flex:1; padding:0 4px; min-height:32px; font-size:12px; white-space:nowrap; } .st .pol button[aria-pressed=true], .st .way button[aria-pressed=true], .st .top button[aria-pressed=true] { background:rgba(169,228,255,.24); border-color:var(--ice); color:#fff; }
  .st .tag { position:absolute; left:0; top:0; pointer-events:none; text-align:center; white-space:nowrap; will-change:transform; z-index:1; } .st .tag b { font-weight:600; font-size:clamp(11px,1.05cqw,15px); padding:1px 7px 2px; background:rgba(8,14,20,.6); } .st .tag .bar2 { width:clamp(48px,5.4cqw,80px); height:5px; margin:2px auto 0; border:1px solid rgba(0,0,0,.6); } .st .tag.me b { box-shadow:inset 0 -2px 0 var(--ice); } .st .tag.down { opacity:.75; }

  .st .top { position:absolute; right:14px; top:14px; display:flex; gap:6px; } .st .top button { width:40px; height:40px; padding:0; font-size:15px; } .st .top svg { width:22px; height:22px; }
  .st .way { position:absolute; left:50%; top:14px; transform:translateX(-50%); display:flex; gap:4px; } .st .way button { min-height:32px; min-width:44px; padding:0 9px; } .st .way .ok { color:#8ff0b8; }
  .st .boss { position:absolute; left:50%; top:56px; transform:translateX(-50%); width:min(560px,42cqw); padding:5px 11px; } .st .boss i { background:#e0483a; }
  .st .tap { position:absolute; right:14px; top:62px; background:#ffd24a; border-color:#ffd24a; color:#1a1200; z-index:3; }
  .st .big { position:absolute; left:0; right:0; top:14.6cqw; text-align:center; pointer-events:none; opacity:0; transition:opacity .25s; font:italic 900 clamp(26px,4.6cqw,64px)/1 Impact,'Arial Black',sans-serif; -webkit-text-stroke:5px #0d1b1a; paint-order:stroke fill; } .st .big.on { opacity:1; } .st .big small { display:block; margin-top:8px; font:600 clamp(13px,1.5cqw,20px) Bahnschrift,'Segoe UI',system-ui,sans-serif; -webkit-text-stroke:3px #0d1b1a; paint-order:stroke fill; }
  .st .ask, .st .done { position:absolute; left:50%; transform:translate(-50%,-50%); background:rgba(12,18,24,.92); z-index:4; } .st .ask { top:18cqw; padding:14px 18px; width:min(440px,80cqw); border-color:#ff6a55; } .st .ask b { font-size:19px; color:#ff9382; } .st .ask p { margin:5px 0 12px; } .st .ask div { display:flex; gap:8px; } .st .ask button { flex:1; min-height:44px; } .st .go2 { background:#e9750c !important; border-color:#e9750c !important; color:#160b02 !important; }
  .st .done { top:28cqw; padding:18px 24px; text-align:center; } .st .done b { font-size:20px; } .st .done p { margin:6px 0 12px; }
  .st .load { position:absolute; inset:0; display:grid; place-items:center; background:#0c1418; font-size:16px; z-index:7; }
  .st .wt { position:absolute; inset:0; z-index:5; border:0; background:rgba(5,10,14,.55); display:grid; place-content:center; gap:4px; text-align:center; font-size:15px; } .st .wt b { font-size:clamp(26px,5cqw,58px); font-weight:700; letter-spacing:.06em; } .st .top, .st .way { z-index:6; }

  .st .joy { position:absolute; left:22px; bottom:20px; width:clamp(108px,9.4cqw,146px); aspect-ratio:1; border-radius:50%; background:radial-gradient(circle,transparent 58%,rgba(12,18,24,.4) 60%); border:1px solid var(--line); touch-action:none; } .st .joy i { position:absolute; inset:30%; border-radius:50%; background:rgba(226,242,250,.62); box-shadow:0 0 0 1px rgba(0,0,0,.3); } .st.auto .joy { opacity:.55; }

  .st .pad { --u:clamp(46px,3.7cqw,58px); } .st .wheel { position:absolute; right:0; bottom:0; width:calc(var(--u)*3.35); height:calc(var(--u)*3.35); pointer-events:none; } .st .pad button { pointer-events:auto; touch-action:none; }
  .st .wheel::before { content:''; position:absolute; right:calc(var(--u)*-.95); bottom:calc(var(--u)*-.95); width:calc(var(--u)*4.5); height:calc(var(--u)*4.5); border-radius:50%; background:rgba(12,18,24,.26); border:1px solid rgba(200,226,240,.14); }
  .st .wheel button { position:absolute; right:calc((.8 - var(--x))*var(--u)); bottom:calc((.8 + var(--y))*var(--u)); width:var(--u); height:var(--u); min-height:0; padding:0; border-radius:50%; font-size:calc(var(--u)*.25); font-weight:600; }
  .st .wheel .atk { right:calc(var(--u)*.35); bottom:calc(var(--u)*.35); width:calc(var(--u)*1.9); height:calc(var(--u)*1.9); background:radial-gradient(circle,rgba(30,40,50,.86) 56%,rgba(12,18,24,.72) 58%); border:2px solid rgba(226,242,250,.6); box-shadow:inset 0 0 0 5px rgba(12,18,24,.6),inset 0 0 0 6px rgba(226,242,250,.28); } .st .atk img { position:absolute; inset:9%; width:82%; height:82%; object-fit:contain; filter:grayscale(.55) brightness(1.35) drop-shadow(0 2px 3px #000); pointer-events:none; }
  .st .wheel button:not(.atk) svg { width:50%; height:50%; transform:translateY(-12%); } .st .wheel button:active, .st .wheel .held { background:rgba(169,228,255,.42); border-color:#fff; } .st .wheel button:disabled { opacity:.35; cursor:default; } .st .wheel .at[aria-pressed=true] { color:#07202c; background:var(--ice); border-color:#fff; box-shadow:0 0 12px rgba(169,228,255,.75); } .st .at[aria-pressed=true] .key { color:#07202c; text-shadow:none; }
  .st .slots { position:absolute; left:50%; bottom:18px; transform:translateX(-50%); display:flex; gap:6px; align-items:center; } .st .slots button { position:relative; width:var(--u); height:var(--u); min-height:0; padding:0; overflow:hidden; }
  .st .slots .pot { border-radius:50%; margin-right:6px; color:#ff8d80; border-width:2px; overflow:visible; } .st .pot u { position:absolute; left:50%; bottom:-7px; transform:translateX(-50%); min-width:22px; padding:0 4px; font-size:12px; text-decoration:none; color:#fff; background:#141d24; border:1px solid var(--line); } .st .pot.no { filter:grayscale(1); opacity:.5; }
  .st .sk::after { content:''; position:absolute; inset:0; background:conic-gradient(transparent calc(100% - var(--c,0)*1%),rgba(4,8,12,.8) 0); } .st .sk u { position:absolute; inset:0; display:grid; place-items:center; z-index:1; font-size:17px; font-weight:600; text-decoration:none; text-shadow:0 1px 3px #000; } .st .sk.use { border-color:#fff; background:rgba(169,228,255,.42); } .st .sk.ult { border-color:#ffc453; color:#ffd98d; } .st .sk.no { animation:st-no .2s; }
  @keyframes st-no { 25% { transform:translateX(-3px); } 75% { transform:translateX(3px); } }
  .st .key { position:absolute; right:3px; bottom:1px; z-index:1; font-size:10px; line-height:1.2; color:#cfdde5; text-shadow:0 1px 2px #000; pointer-events:none; } .st .wheel .key { right:50%; bottom:2px; transform:translateX(50%); } .st .pot .key { display:none; } @media (hover:none) { .st .key { display:none; } }
  .st [hidden] { display:none !important; }
  @container (max-width:900px) { .st .left { left:8px; top:8px; width:168px; gap:4px; } .st .hp { padding:3px; } .st .who { min-height:32px; padding:2px 6px; margin-bottom:2px; font-size:12px; } .st .who .bar2 { height:6px; margin-top:2px; } .st .hp .sub, .st .pol > span { font-size:11px; } .st .pol { padding:3px 4px 4px; } .st .pol button { font-size:11px; min-height:30px; } .st .top { right:8px; top:8px; gap:4px; } .st .top button { width:36px; height:36px; } .st .way { left:calc(50% + 8px); top:8px; gap:3px; } .st .way button { min-width:36px; min-height:36px; padding:0 5px; font-size:12px; } .st .boss { top:50px; } .st .tap { right:8px; top:50px; } .st .joy { left:14px; bottom:14px; } .st .slots { bottom:12px; gap:4px; left:calc(50% - 18px); } }
  @container (max-width:640px) { .st canvas { margin-bottom:296px; } .st .big { top:27cqw; } .st .left { display:contents; } .st .hp { position:absolute; left:6px; top:6px; width:36cqw; } .st .who { min-height:0; padding:1px 5px; font-size:10px; } .st .who .bar2 { height:4px; margin-top:1px; } .st .hp .sub { display:none; } .st .lg { width:12px; height:12px; } .st .tag b { font-size:9px; padding:0 4px 1px; } .st .tag .bar2 { height:3px; }
    .st .top { right:6px; top:6px; } .st .top button { width:32px; height:32px; min-height:0; } .st .way { left:50%; top:calc(56.25cqw + 8px); } .st .way button { min-height:34px; min-width:48px; white-space:nowrap; } .st .tap { right:6px; top:44px; } .st .boss { top:calc(56.25cqw - 40px); width:62cqw; padding:2px 8px; font-size:11px; }
    .st .slots { left:50%; bottom:190px; } .st .joy { left:10px; bottom:26px; width:112px; } .st .wheel::before { display:none; } .st .pol { position:absolute; left:128px; right:calc(3.4*46px); bottom:18px; padding:4px; } .st .pol > span { text-align:center; margin:0 0 4px; } .st .pol div { flex-direction:column; } .st .pol button { flex:none; min-height:36px; } }`;

  /* ---------- icons (24 x 24, drawn here so nothing has to load) ---------- */
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, p = (d, c = '') => `<path d="${d}"${c && ` class="${c}"`}/>`;
  const ICON = {
    swap: svg(p('M4 8h14l-4-4M20 16H6l4 4')), hero: svg(p('M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 2.6-6.5 6.5-6.500s6.5 2.5 6.5 6.500M16 5l3-2.500L22 5M19 3v7')), dodge: svg(p('M4 14c4-9 10-9 13-3') + p('M20 6l-2.5 6.500L12 9.500z', 'f') + p('M3 19h6M12 19h3M18 19h2')), guard: svg(p('M12 3l8 3v6c0 5-3.5 8-8 9.500C7.5 20 4 17 4 12V6z') + p('M12 6.2l5 1.9V12c0 3-2 5.2-5 6.400z', 'f')),
    potion: svg(p('M9 3h6M10 3v5l-4.5 8.500A3 3 0 0 0 8 21h8a3 3 0 0 0 2.5-4.500L14 8V3') + p('M7.800 14h8.400l1.600 3.200A1.800 1.800 0 0 1 16 20H8a1.800 1.800 0 0 1-1.800-2.800z', 'f')),
    on: svg(p('M4 9.500v5h3.500L12 19V5L7.5 9.500z', 'f') + p('M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6a9 9 0 0 1 0 12')), off: svg(p('M4 9.500v5h3.500L12 19V5L7.5 9.500z', 'f') + p('M16 9.500l5 5M21 9.500l-5 5')), pause: svg(p('M7 5h3.500v14H7zM13.5 5H17v14h-3.500z', 'f')), play: svg(p('M7 4.500v15l12-7.500z', 'f')), again: svg(p('M19.5 12a7.5 7.5 0 1 1-2.200-5.300L20 9.500M20 4v5.500h-5.5')),
  };
  const slash = (d, x = '') => svg(p(d, 'f') + p(x));
  const SKILL = { // [sword & axe, gun]
    medium: [slash('M3 20C13 19 18 12 17 3c5 9-1 18-14 17z', 'M4 13V5M1.5 7.500L4 5l2.5 2.5'), svg(p('M3 19h18M4 15.500h7M2 12h5') + p('M11 13l8-6 2 2.5-7 6z', 'f'))],
    back: [slash('M22 7C16 14 9 15 3 11c5 9 16 8 19-4z', 'M3 11l1-5M3 11l5 .5'), svg(p('M10 6l-6 6 6 6M4 12h8') + p('M15 10.500h4l3 1.5-3 1.500h-4z', 'f') + p('M15 6h4M15 18h4'))],
    diag: [slash('M20 3C18 13 12 19 3 21 14 22 22 14 20 3z', 'M4 4l6 6M10 3l4 4'), svg(p('M4 9l5-6 5 6M9 3v7') + p('M12 13l4 1-2.5 3zM16 12l4 1-2.5 3zM15 18l4 1-2.5 3z', 'f'))],
    special: [svg(p('M9 9l13 3-13 3 2-3z', 'f') + p('M2 7h7M1 12h6M2 17h7')), svg(p('M12 4a8 8 0 1 1-7.5 5.200M4 4v5.500h5.5') + p('M12 9.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', 'f'))],
    heavy: [svg(p('M10.5 2h3v10h3L12 18l-4.5-6h3z', 'f') + p('M3 21h18M4 16l2.5 2M20 16l-2.5 2')), svg(p('M2 9h8v6H2z', 'f') + p('M12 12h10M13 8.500l7-3.500M13 15.500l7 3.5'))],
    axe: svg(p('M12 4.500a7.5 7.5 0 1 1-7 4.800') + p('M12 1l6 3.500L12 8zM12 9.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', 'f')), // axe special spins
  };

  function mount(box) {
    if (!document.getElementById('st-css')) { const s = document.createElement('style'); s.id = 'st-css'; s.textContent = CSS; document.head.append(s); }
    box.innerHTML = `<div class="st"><canvas></canvas>
      <div class="left"><div class="pn hp"><div data-n="team" role="group" aria-label="Party"></div><div class="row sub"><span data-n="exp"></span><span data-n="crd"></span></div></div>
      <div class="pn pol"><span>Culprit found</span><div data-n="pol" role="group" aria-label="What AUTO does with a Culprit"></div></div></div>
      <div class="way" data-n="way"></div><div class="pn boss" data-n="boss" hidden><div class="row"><span>Lumora Behemoth</span><span data-n="bpt"></span></div><div class="bar2"><i data-n="bhp"></i></div></div>
      <div class="top"><button data-n="fast" title="Double speed" aria-label="Double speed">x2</button><button data-n="snd"></button><button data-n="halt"></button><button data-n="again" title="Restart" aria-label="Restart">${ICON.again}</button></div>
      <button class="wt" data-n="wt" hidden><b>PAUSED</b><span>Tap to continue</span></button>
      <button class="tap" data-n="tap" hidden>Tap for sound</button>
      <div class="big" data-n="big" role="status"></div>
      <div class="joy" data-n="joy"><i></i></div>
      <div class="pad"><div class="slots" data-n="slots" role="group" aria-label="Skills"></div><div class="wheel" data-n="wheel" role="group" aria-label="Attack"></div></div>
      <div class="pn ask" data-n="ask" hidden></div><div class="pn done" data-n="done" hidden></div><div class="load" data-n="load">Loading Lumora Fields…</div></div>`;
    const N = {}; box.querySelectorAll('[data-n]').forEach((e) => N[e.dataset.n] = e); const root = box.firstChild; let tid = 0, off = true, speed = 1, busy = 0, stop = '', raf = 0, fire = false;
    /* Pause tenanan: ora ana loop sing mlaku, dadi ora ngitung lan ora nggambar. why = '' lanjut, 'user' tombol, 'away' ditinggal, 'done' stage rampung. */
    const run = () => { cancelAnimationFrame(raf); raf = 0; window.ArcadeSfx?.hold(!off && !!stop); if (off) return; st.W = 0; st.resize(); if (st.ready && stop) { st.render(); bar(); } if (!stop) raf = requestAnimationFrame((t) => { last = t; acc = 0; loop(t); }); };
    const halt = (why) => { if (why && stop && why !== 'done') return; const was = stop; stop = why; fire = false; N.halt.innerHTML = why ? ICON.play : ICON.pause; N.halt.title = why ? 'Continue (P)' : 'Pause (P)'; N.halt.setAttribute('aria-label', why ? 'Continue' : 'Pause'); N.halt.setAttribute('aria-pressed', !!why); N.wt.hidden = !why || why === 'done'; N.halt.hidden = why === 'done'; st.key = {}; if (was !== why) run(); };
    const ui = {
      hit({ kind, text, big, at }) { if (busy > (big ? 11 : 7) && kind === 'dmg') return; // telu sing nggebug bareng: angkane diwatesi ben isih kewaca
        const d = document.createElement('div'); d.className = 'dmg ' + (kind === 'dmg' ? (big ? 'big' : '') : kind); d.textContent = text; d.style.left = at[0] + (Math.random() - 0.5) * 130 + 'px'; d.style.top = Math.max(50, at[1]) + (Math.random() - 0.5) * 90 + 'px'; busy++; root.append(d); setTimeout(() => { d.remove(); busy--; }, 760); },
      say(a, b) { N.big.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; N.big.append(s); } N.big.classList.add('on'); clearTimeout(tid); tid = setTimeout(() => N.big.classList.remove('on'), 1700); },
      ask(f, strong, policy) {
        N.ask.hidden = !f; if (!f) return; N.big.classList.remove('on'); const plan = policy === 'fight' || (policy === 'strong' && strong) ? 'fight' : 'avoid it';
        N.ask.innerHTML = `<b>${f.name}</b><p>${f.lore.tip}. Rewards x4.<br>${strong ? 'Your party has enough HP to fight.' : 'Your HP is too low to be safe.'}<br><span data-n="cd">${policy ? `AUTO will ${plan}…` : 'It is asleep. What now?'}</span></p><div></div>`;
        const b = (t, fn, c = '') => { const e = document.createElement('button'); e.textContent = t; e.className = c; e.onclick = fn; N.ask.lastChild.append(e); }; b('Fight myself', () => st.answer('fight', true), 'go2'); b('AUTO fight', () => { st.auto = true; st.answer('fight'); }); b('Avoid', () => st.answer('skip'));
      },
      done() { N.done.hidden = false; N.done.innerHTML = `<b>Stage 1 clear</b><p>${st.kills} enemies · ${st.exp} EXP · ${st.crd} CRD</p>`; const b = document.createElement('button'); b.textContent = 'Play again'; b.onclick = () => st.start(); N.done.append(b); halt('done'); },
      reset() { halt(''); N.done.hidden = N.ask.hidden = true; ui.sync(); },
      sync() {
        root.classList.toggle('auto', !!st.auto); W.auto.setAttribute('aria-pressed', !!st.auto); N.exp.textContent = `EXP ${(st.exp || 0).toLocaleString('en')}`; N.crd.textContent = `CRD ${(st.crd || 0).toLocaleString('en')}`; pot.lastChild.textContent = st.pots ?? 6; pot.classList.toggle('no', !st.pots); armed();
        [...N.way.children].forEach((e, i) => { const at = WAVES[Math.min(WAVES.length - 1, st.wave + (st.lock || st.ask || st.wave < 0 ? 0 : 1))]?.sub || 1; e.classList.toggle('ok', i + 1 < at || !!st.over); e.setAttribute('aria-pressed', i + 1 === at && !st.over); });
        [...N.pol.children].forEach((e) => e.setAttribute('aria-pressed', e.dataset.p === st.policy));
      },
    };
    const st = new Stage(root.querySelector('canvas'), ui); st.hooks = { hit: (q) => q.kind === 'dmg' && st.wound(q) }; const sfx = window.ArcadeSfx; sfx?.attach(st);
    const snd = () => { const w = sfx.waiting; N.snd.innerHTML = sfx.off ? ICON.off : ICON.on; N.snd.title = sfx.off ? 'Sound off' : 'Sound on'; N.snd.setAttribute('aria-label', 'Sound'); N.tap.hidden = !w; N.snd.setAttribute('aria-pressed', !sfx.off); }; if (sfx) { snd(); N.snd.onclick = () => { sfx.mute(!sfx.off); snd(); }; addEventListener('arcade-sfx', snd); N.tap.onclick = () => sfx.open(); } else N.snd.hidden = N.tap.hidden = true;
    for (let n = 1; n <= 5; n++) { const b = document.createElement('button'); b.textContent = n === 5 ? '1-5 Boss' : '1-' + n; b.onclick = () => st.ready && st.jump(n); N.way.append(b); }
    for (const [k, n] of [['fight', 'Fight'], ['strong', 'If strong'], ['skip', 'Avoid']]) { const b = document.createElement('button'); b.textContent = n; b.dataset.p = k; b.onclick = () => { st.policy = k; ui.sync(); if (st.ask && st.auto) ui.ask(st.ask, st.ask.tip, k); }; N.pol.append(b); }
    /* Battle bar. A press reacts on pointerdown; Enter / Space on a focused button arrives as a click with detail 0. */
    const push = (host, cls, html, key, fn) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html + (key ? `<span class="key">${key}</span>` : ''); b.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); fn(e); }; b.onclick = (e) => { if (!e.detail) fn(); }; host.append(b); return b; };
    const name = (b, t, key) => { b.title = key ? `${t} (${key})` : t; b.setAttribute('aria-label', t); };
    const auto = () => { st.auto = !st.auto; st.queue = []; ui.sync(); }, turn = () => { const n = st.party.length; for (let i = 1; i < n; i++) { const k = (st.lead.i + i) % n; if (!st.party[k].dead) return st.pick(k); } }, other = () => { const k = Object.keys(st.lead.d.arms), on = window.ArcadeGear.kindOf(st.lead.equip.weapon); if (k.length > 1) swap(k[(k.indexOf(on) + 1) % k.length]).catch((e) => console.error(e)); };
    const cast = (k, b) => { if (!st.ready || stop) return; if (!st.press(k)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } };
    const pot = push(N.slots, 'pot', ICON.potion, '', () => !stop && st.potion()); pot.insertAdjacentHTML('beforeend', '<u></u>'); name(pot, 'Potion', 'H');
    const slots = ['medium', 'back', 'diag', 'special', 'heavy'].map((k, i) => { const b = push(N.slots, 'sk' + (k === 'heavy' ? ' ult' : ''), '<b></b><u></u>', i + 1, () => cast(k, b)); return { k, b, ic: b.firstChild, u: b.children[1], c: 0 }; });
    const W = { atk: push(N.wheel, 'atk', '<img alt="">', 'E', (e) => { if (stop) return; st.press('attack'); if (e) { fire = true; W.atk.setPointerCapture(e.pointerId); } }) }; name(W.atk, 'Attack', 'E'); W.atk.onpointerup = W.atk.onpointercancel = W.atk.onlostpointercapture = () => { fire = false; }; W.atk.oncontextmenu = (e) => e.preventDefault();
    for (const [k, html, key, x, y, fn] of [['dodge', '', '', -1.517, -0.406, () => !stop && st.press('guard')], ['swap', ICON.swap, 'R', -1.399, 0.713, () => !stop && other()], ['hero', ICON.hero, 'C', -0.563, 1.466, turn], ['auto', 'AUTO', 'Q', 0.563, 1.466, auto]]) { const b = W[k] = push(N.wheel, k === 'auto' ? 'at' : '', html, key, fn); b.style.setProperty('--x', x); b.style.setProperty('--y', y); }
    name(W.swap, 'Switch weapon', 'R'); name(W.hero, 'Switch hero', 'C'); name(W.auto, 'AUTO', 'Q');
    const cooldowns = () => { const M = st.set.moves, mv = st.lead.mv; for (const q of slots) { const v = Math.ceil(st.cool(q.k) * 100); if (v !== q.c) { q.c = v; q.b.style.setProperty('--c', v); } const t = v ? Math.ceil(st.left(q.k) / 60) : ''; if (q.t !== t) q.u.textContent = q.t = t; const on = !!mv && mv === M[q.k]; if (q.on !== on) q.b.classList.toggle('use', q.on = on); } };
    // regu: klik jeneng = sing dipimpin (kamera & tombol manual), liyane tetep AUTO
    const team = st.party.map((h, n) => {
      const row = document.createElement('button'), tag = document.createElement('div'); row.className = 'who'; tag.className = 'tag';
      row.innerHTML = `<span class="row"><span>${logo}<span class="nk"></span></span><span class="v"></span></span><span class="bar2" style="display:block"><i></i></span>`; tag.innerHTML = `<b>${logo}<span class="nk"></span></b><div class="bar2"><i></i></div>`;
      for (const e of [row, tag]) e.querySelector('.nk').textContent = h.nick; row.onclick = () => st.pick(n); N.team.append(row); root.insertBefore(tag, N.big); return { h, row, tag, v: row.querySelector('.v'), bars: [row.querySelector('.bar2 i'), tag.querySelector('.bar2 i')] };
    });
    // The wheel follows the led hero: weapon picture, skill icons and names, dodge or guard, second weapon if there is one
    let swapN = 0, shown = '';
    function armed() {
      const h = st.lead, G = window.ArcadeGear, id = h.equip.weapon, kind = G.kindOf(id); team.forEach((q) => { q.row.setAttribute('aria-pressed', q.h === h); q.tag.classList.toggle('me', q.h === h); });
      if (shown === h.cls + id || !id) return; shown = h.cls + id; st.take(h); const M = st.set.moves, gun = kind === 'gun', img = W.atk.firstChild, src = G.CATALOG.weapon.find((c) => c[0] === id)?.[2]; if (src) img.src = src;
      for (const q of slots) { q.ic.innerHTML = kind === 'axe' && q.k === 'special' ? SKILL.axe : SKILL[q.k][+gun]; name(q.b, M[q.k]?.name || '', slots.indexOf(q) + 1); }
      W.dodge.innerHTML = (M.guard.evade ? ICON.dodge : ICON.guard) + '<span class="key">Space</span>'; name(W.dodge, M.guard.name, 'Space'); W.swap.disabled = Object.keys(h.d.arms).length < 2;
    }
    async function swap(k, h = st.lead) {
      const id = h.d.arms[k]; if (!st.ready || !id || h.dead || st.over || h.equip.weapon === id) return; const n = ++swapN; await window.ArcadeGear.parts('weapon', id); if (n !== swapN || h.dead || st.over) return; // gambare wis siap, lagi ganti
      Object.assign(h, { mv: null, next: null, queue: [], wait: 12, trail: [], ghosts: [], dark: 0, stay: h.x }); await st.setGear('weapon', id, h); armed();
    }
    N.fast.onclick = () => { speed = speed === 1 ? 2 : 1; N.fast.setAttribute('aria-pressed', speed === 2); }; N.halt.onclick = () => halt(stop ? '' : 'user'); N.wt.onclick = () => halt(''); N.again.onclick = () => st.ready && st.start();
    // joystick jempol
    const knob = N.joy.firstChild, move = (e) => { const r = N.joy.getBoundingClientRect(), q = r.width / 2; let x = (e.clientX - r.left - q) / q, y = (e.clientY - r.top - q) / q; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } st.stick = l < 0.15 ? [0, 0] : [x, -y]; knob.style.transform = `translate(${x * 75}%,${y * 75}%)`; }, end = () => { st.stick = [0, 0]; knob.style.transform = ''; };
    N.joy.onpointerdown = (e) => { N.joy.setPointerCapture(e.pointerId); move(e); }; N.joy.onpointermove = (e) => N.joy.hasPointerCapture(e.pointerId) && move(e); N.joy.onpointerup = N.joy.onpointercancel = end;
    const WALK = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }, ACT = { KeyJ: 1, KeyE: 1 }, KEY = { KeyQ: auto, KeyR: other, KeyC: turn, KeyH: () => st.potion(), Space: () => st.press('guard') };
    addEventListener('keydown', (e) => { if (off || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyP' && !e.repeat && stop !== 'done') return halt(stop ? '' : 'user'); if (stop) return; const n = +(/^Digit([1-5])$/.exec(e.code)?.[1] || 0), focus = e.code === 'Space' && e.target.matches?.('button:focus-visible'); if (focus || !st.ready) return; if (WALK[e.code]) { e.preventDefault(); st.key[WALK[e.code]] = 1; } else if (n || ACT[e.code] || KEY[e.code]) { e.preventDefault(); if (e.repeat) return; if (n) cast(slots[n - 1].k, slots[n - 1].b); else if (ACT[e.code]) { st.press('attack'); fire = true; } else KEY[e.code](); } });
    addEventListener('keyup', (e) => { if (WALK[e.code]) st.key[WALK[e.code]] = 0; if (ACT[e.code]) fire = false; }); root.addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur(); }); // after a mouse click the keys go to the fight again, not to the button
    addEventListener('blur', () => { st.key = {}; end(); fire = false; if (!off && st.ready) halt('away'); }); addEventListener('resize', () => { if (off) return; if (stop) run(); else st.resize(); });
    let last = 0, acc = 0; const bar = () => { const W = st.cv.clientWidth, H = st.cv.clientHeight;
      const put = []; for (const { h, row, tag, v, bars } of team) { const p = h.hp / h.max; for (const i of bars) { i.style.transform = `scaleX(${p})`; i.classList.toggle('low', p < 0.35); } v.textContent = h.dead ? 'Down ' + Math.ceil(h.dead / 60) : Math.ceil(h.hp); for (const e of [row, tag]) e.classList.toggle('down', !!h.dead);
        const [x, y] = st.head(h), px = (x + 1) / 2 * W, hi = W * 0.012 + 20; let py = Math.max(30, (1 - y) / 2 * H); for (const q of put) if (Math.abs(q[0] - px) < W * 0.07 && Math.abs(q[1] - py) < hi) py = q[1] - hi; put.push([px, py]); // label tumpuk: munggah siji larik
        tag.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`; tag.style.visibility = Math.abs(x) > 1.02 ? 'hidden' : ''; }
      cooldowns(); const b = st.foes.find((f) => f.d.boss); N.boss.hidden = !b; if (b) { N.bhp.style.transform = `scaleX(${b.hp / b.max})`; N.bpt.textContent = Math.ceil(b.hp / b.max * 100) + '%'; } };
    let slow = 16, bad = 0, good = 0, wait = 240;
    function loop(t) { if (off || stop) return; const gap = t - last; if (st.ready && gap < 200) { slow = slow * 0.97 + gap * 0.03; const q = st.q || 1, set = (v) => { st.q = v; st.W = 0; st.resize(); bad = good = 0; slow = 16; }; bad = slow > 25 ? bad + 1 : 0; good = slow < 19 ? good + 1 : 0; const min = Math.max(0.76, 1 / Math.min(2, window.devicePixelRatio || 1)); if (bad > 150 && q > min) { wait = Math.min(3600, wait * 2); set(Math.max(min, q * 0.87)); } else if (good > wait && q < 1) set(Math.min(1, q / 0.87)); } // mung layar rapet (HP) sing oleh mudhun, lan ora tau ngisor piksel asline layar: PC ora tau ngeblur
      acc = Math.min(acc + (t - last) * speed, 90); last = t; let did = false; if (st.ready && !api.hold) { while (acc >= 1000 / 60) { acc -= 1000 / 60; st.tick(); st.askTick(); did = true; } if (did) { if (fire) st.press('attack'); st.render(); bar(); } } if (!off && !stop) raf = requestAnimationFrame(loop); }
    const api = { st, hold: false, bar, swap,
      pause(v) { if (off === v) return; off = v; st.key = {}; run(); }, get stopped() { return stop; }, get looping() { return !!raf; },
      async wear(cls, equip, grade) { // gear bengkel -> stage
        const g = GRADE[grade] || GRADE.common; st.power = g[2]; // klambi bengkel mung dienggo jagoan sing kelase padha, liyane set-e dhewe
        const outfit = (h) => { const s = h.d.gear, mine = h.cls === cls && equip.armor && equip.armor !== 'none', o = { helmet: s, armor: s, pants: s, gloves: s, boots: s, mantle: 'none', shield: 'none' }; if (mine) for (const k in o) o[k] = equip[k] || 'none'; const w = equip.weapon, k = window.ArcadeGear.kindOf(w); o.weapon = mine && k === Object.keys(h.d.arms)[0] ? w : Object.values(h.d.arms)[0]; return o; };
        await Promise.all([...st.party.map((h) => st.dress(h, outfit(h), g[0], g[1])), st.ready || api.loading ? api.loading : (api.loading = st.load())]);
        swapN++; armed(); N.load.hidden = true; st.start(); ui.sync(); if (!document.hasFocus()) for (let i = 0; i < 24; i++) st.tick(); /* kilat ganti gear rampung dhisik */ if (!document.hasFocus()) halt('away'); } };
    return api;
  }
  window.ArcadeStage.mount = mount;
})();
