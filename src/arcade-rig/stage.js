/* ARCADE RIG — STAGE. Donya 3D (lemah, watu, kristal) + petarung 2.5D saka engine.js.
 * Koordinat donya: X = maju, Z = jero (0 = cedhak kamera, 900 = adoh), Y = munggah.
 * Rig asline mung ngerti siji garis (lokal): X donya = ox + dir * x lokal, dir = -1 yen jagone madhep kiwa.
 * Saben petarung digambar nganggo kamera dhewe-dhewe miturut Z-ne, dadi cilik-gedhene lan pijakane mesthi pas karo lemah. */
(function () {
  const CALM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1; // sing ora kuwat layar goyang
  const { Rig, FOE, LIE } = window.ArcadeRig, EN = window.ArcadeEnemies, BASE = (window.ARCADE_BASE || '') + '/assets/stage1/';
  const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const NONE = [0, 0], VIEW = 2900, ASP = 16 / 9, FOCAL = 2400, CAMH = 1280, HOR = 0.71, Z0 = 60, HZ0 = 230, Z1 = 860, FOG = [0.50, 0.66, 0.62];
  const DEPTH_PARAM = new URLSearchParams(location.search).get('depth');
  const DEPTH2 = DEPTH_PARAM === null || DEPTH_PARAM === 'abcd2';
  const WIDE = new URLSearchParams(location.search).get('wide') === '1';
  const WHZ0 = 400, WZ1 = 1950, WZBASE = 860, WCAMH = 1360, WHOR = 0.85, WFOLLOW = 0.42, WFSTART = 430, WSLOTR = 340, WBOSSZ = 660;

  /* Dhuwur tenan (cm): Arctron ras paling gedhe. Balung rig ngadeg = 680 satuan = Warrior 220 cm, liyane manut. */
  const TALL = { warrior: 220, ranger: 205, technician: 200 }, CM = 680 / 220, AVG = (TALL.warrior + TALL.ranger + TALL.technician) / 3, BOSS = 4.5;

  /* ---------- isi stage ---------- */
  /* Culprit: getih & pukulan mundhak alon-alon saka 1-1 nganti 1-4, saben jinis duwe serangan khas (tandha abang neng lemah dhisik). */
  const CUL = {
    puff: { size: 2.0, hp: 7, atk: 1.7, gap: 230, tip: 'Roars, pounces and charges' },
    hopper: { size: 1.6, hp: 7, atk: 2.1, gap: 215, tip: 'Claw rush, then three long leaps' },
    imp: { size: 1.55, hp: 7.5, atk: 1.9, gap: 220, tip: 'Roots burst from the ground in a line' },
    boar: { size: 1.55, hp: 6.5, atk: 1.7, gap: 240, tip: 'Charges down a lane, then slams the ground' },
  };
  const T = {
    puff: { name: 'Puffling', src: '/ref/World-Map/Lumora/puffling.png', size: 0.5, hp: 2600, atk: 37, exp: 10, crd: 6, sp: 5.2, hop: 46, w: 0.2, rig: window.ArcadePuff.rig },
    hopper: { name: 'Moss Hopper', src: '/ref/World-Map/Lumora/moss_hopper.png', size: 0.66, hp: 4200, atk: 42, exp: 12, crd: 7, sp: 6.4, hop: 90, w: 0.15, build: window.ArcadeHopper.build },
    boar: { name: 'Leaf Boar', src: '/ref/World-Map/Lumora/leaf_boar.png', size: 0.78, hp: 8200, atk: 84, exp: 14, crd: 9, sp: 4.2, hop: 14, w: 0.26, build: window.ArcadeBoar.build },
    imp: { name: 'Twig Imp', id: 'imp', size: 0.8, hp: 5600, atk: 57, exp: 15, crd: 10, sp: 4.8, hop: 16, w: 0.24, legs: true },
    boss: { name: 'Lumora Behemoth', src: '/ref/World-Map/Lumora/lumora_behemoth.png', size: BOSS * AVG * CM / 495, off: 1250, hp: 110000, atk: 165, exp: 150, crd: 100, sp: 0, hop: 0, w: 0.05, armor: true, boss: true, build: window.ArcadeBehemoth.build },
  };
  // Sub-stage 1-1 .. 1-4: grombolan + susulan, ditutup Culprit-e dhewe karo pengiringe. 1-5 = boss. [jinis, geser X saka tengah, Z]. more = susulan, metu yen kari telu.
  const SUBS_BASE = [
    { mobs: [['puff', 640, 180], ['puff', 900, 680], ['puff', 1120, 420], ['puff', 1320, 190], ['puff', 1420, 690]], more: [[['puff', 1350, 260], ['puff', 1400, 660], ['hopper', -1380, 440], ['puff', -1400, 700]]], culprit: 'puff', with: ['puff', 'puff'] },
    { mobs: [['hopper', 760, 690], ['puff', 620, 180], ['hopper', 1140, 420], ['puff', 1360, 700], ['puff', -1350, 400]], more: [[['hopper', 1380, 240], ['hopper', 1400, 660], ['puff', -1380, 220], ['puff', -1400, 660]], [['imp', 1380, 460], ['hopper', -1400, 460]]], culprit: 'hopper', with: ['hopper', 'puff'] },
    { mobs: [['imp', 720, 580], ['imp', 980, 190], ['hopper', 1240, 690], ['imp', 1380, 420], ['puff', -1350, 420]], more: [[['imp', 1390, 640], ['hopper', 1360, 200], ['hopper', -1400, 620], ['imp', -1390, 240]], [['boar', 1400, 440], ['imp', -1400, 440]]], culprit: 'imp', with: ['imp', 'hopper'] },
    { mobs: [['boar', 840, 260], ['imp', 1020, 680], ['boar', 1280, 480], ['hopper', 1400, 190], ['hopper', -1400, 580]], more: [[['boar', 1400, 640], ['imp', 1370, 220], ['imp', -1390, 660], ['boar', -1400, 280]], [['boar', 1400, 440], ['hopper', 1380, 700], ['imp', -1400, 440]]], culprit: 'boar', with: ['boar', 'imp'] },
  ];
  const SUBS_WIDE = [
    { mobs: [['puff', 620, 180], ['puff', 900, 1780], ['puff', 1140, 920], ['puff', 1340, 170], ['puff', 1440, 1700]], more: [[['puff', 1360, 300], ['puff', 1410, 1560], ['hopper', -1380, 820], ['puff', -1400, 1780]]], culprit: 'puff', with: ['puff', 'puff'], culZ: 980, withZ: [300, 1640] },
    { mobs: [['hopper', 760, 1700], ['puff', 620, 170], ['hopper', 1140, 980], ['puff', 1360, 1800], ['puff', -1350, 900]], more: [[['hopper', 1380, 250], ['hopper', 1400, 1650], ['puff', -1380, 160], ['puff', -1400, 1680]], [['imp', 1380, 1000], ['hopper', -1400, 1100]]], culprit: 'hopper', with: ['hopper', 'puff'], culZ: 1020, withZ: [360, 1580] },
    { mobs: [['imp', 720, 1500], ['imp', 980, 180], ['hopper', 1240, 1780], ['imp', 1380, 900], ['puff', -1350, 380]], more: [[['imp', 1390, 1650], ['hopper', 1360, 240], ['hopper', -1400, 1400], ['imp', -1390, 300]], [['boar', 1400, 1000], ['imp', -1400, 980]]], culprit: 'imp', with: ['imp', 'hopper'], culZ: 920, withZ: [280, 1680] },
    { mobs: [['boar', 840, 260], ['imp', 1020, 1700], ['boar', 1280, 1000], ['hopper', 1400, 200], ['hopper', -1400, 1500]], more: [[['boar', 1400, 1600], ['imp', 1370, 280], ['imp', -1390, 1700], ['boar', -1400, 420]], [['boar', 1400, 1000], ['hopper', 1380, 1720], ['imp', -1400, 980]]], culprit: 'boar', with: ['boar', 'imp'], culZ: 980, withZ: [340, 1640] },
  ];
  const SUBS = WIDE ? SUBS_WIDE : SUBS_BASE;
  const WAVES = [...SUBS.flatMap((s, i) => [{ x: 1700 + i * 5000, sub: i + 1, foes: s.mobs, more: s.more }, { x: 4200 + i * 5000, sub: i + 1, culprit: true, foes: [[s.culprit, 850, s.culZ ?? 560, 'culprit']], more: s.with ? [s.with.map((k, n) => [k, n ? -1290 : 1290, s.withZ ? s.withZ[n] : 200 + n * 480])] : [] }]), { x: 22000, sub: 5, boss: true, foes: [['boss', 500, 700]] }];
  const END = 26500;
  /* Regu: urutan = baris (0 = ngarep). at = papan mlaku saka sing dipimpin, lane = jalur dhewe pas ngroyok, hard = kaping pira kuwate mungsuh tinimbang mungsuh siji jagoan. */
  const PARTY_BASE = [
    { cls: 'warrior', job: 'Warrior', nick: 'Warrior', hp: 1250, at: [0, -60], lane: -40, boss: -40, gear: 'lv42', arms: { axe: 'axe42', sword: 'sword42' } },
    { cls: 'ranger', job: 'Ranger', nick: 'Ranger', hp: 850, at: [-1020, 40], lane: 40, boss: -260, gear: 'rg32', arms: { gun: 'gun42' } },
    { cls: 'technician', job: 'Technician', nick: 'Technician', hp: 1000, at: [-680, 290], lane: 280, boss: 300, gear: 'tc32', arms: { gun: 'gun32' } },
  ], PARTY_WIDE = [
    { cls: 'warrior', job: 'Warrior', nick: 'Warrior', hp: 1250, at: [0, -180], lane: -140, boss: -40, gear: 'lv42', arms: { axe: 'axe42', sword: 'sword42' } },
    { cls: 'ranger', job: 'Ranger', nick: 'Ranger', hp: 850, at: [-820, 20], lane: 70, boss: -260, gear: 'rg32', arms: { gun: 'gun42' } },
    { cls: 'technician', job: 'Technician', nick: 'Technician', hp: 1000, at: [-1400, 360], lane: 380, boss: 320, gear: 'tc32', arms: { gun: 'gun32' } },
  ], PARTY = WIDE ? PARTY_WIDE : PARTY_BASE, HARD = { hp: 2.7, atk: 3.4, boss: 3.3, bossAtk: 1.8, up: 0.15 }, DOWN = 600;
  /* Skill slots 1-5 of the battle bar and their cooldown in frames. Only skills the player presses cool down; AUTO keeps its own rhythm. */
  const SKILLS = { medium: 240, back: 240, diag: 360, special: 600, heavy: 900 };
  const KEYS = 'i x x0 x1 aimD mv f stop next pose from blend combo comboT trail fx ghosts shake dark chain e enemy tgt enemyFrom aim dir ox z vx walk gait stay queue wait hp max dead calm spc cl ci cls equip parts drawList flashT glow gradeCss gradeRgb blind'.split(' ');

  /* ---------- shader ---------- */
  const PASS = `#version 300 es
in vec2 p; in vec2 t; in vec4 c; out vec2 v; out vec4 k; void main(){ gl_Position=vec4(p,0.,1.); v=t; k=c; }`;
  const NOISE = `float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }`;
  /* Alas luwih kalem ing mburi jagoan: calm = [suda padhang, suda werna], 0 = lumrah. */
  const CALMF = 'uniform vec2 calm; vec3 quiet(vec3 c){ return mix(c,vec3(dot(c,vec3(.3,.59,.11))),calm.y)*(1.-calm.x); }';
  /* Lemah: saben piksel layar diitung bali menyang titik neng donya, dadi perspektife tenan, dudu gambar miring. */
  const FS_FLOOR = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D s; uniform vec4 cam; uniform vec3 fog; uniform float time, dark, farDim, cz, wide; uniform vec4 mk[12]; ${CALMF} out vec4 o; ${NOISE}
void main(){ float q=(cam.z-v.y)/cam.w; if(q<.2) discard; float zr=${FOCAL}./q-${FOCAL}., x=v.x/(q*cam.y)+cam.x, z=zr+cz; vec2 w=vec2(x,z);
 vec3 a=texture(s,w/980.).rgb, b=texture(s,vec2(w.y,-w.x)/1530.+.37).rgb; float m=fb(w/520.); vec3 c=mix(a,b,smoothstep(.38,.62,m));
 float edge=wide>.5?max(1.-smoothstep(40.,300.,z+(fb(w/260.+9.)-.5)*260.),smoothstep(2040.,2400.,z+(fb(w/260.+9.)-.5)*300.+(fb(w/90.+5.)-.5)*70.)):smoothstep(330.,640.,abs(z-440.)+(fb(w/260.+9.)-.5)*420.); float l=dot(c,vec3(.3,.5,.2));
 vec3 grass=wide>.5?vec3(.31,.45,.16)*(.34+1.95*l)*(.78+.44*fb(w/180.+3.)):vec3(.30,.42,.17)*(.35+1.9*l);
 c=mix(c*vec3(1.10,1.02,.92),grass,edge*(wide>.5?.82:.72));
 float d=fb(w/vec2(420.,300.)+vec2(time*.012,0.)); c*=mix(vec3(.50,.60,.62),vec3(1.42,1.30,1.02),smoothstep(.44,.62,d));
 float f=wide>.5?smoothstep(2420.,2650.,zr):smoothstep(mix(700.,640.,farDim),mix(2700.,2080.,farDim),zr); c=mix(c,fog*mix(1.,.86,farDim),f*mix(.92,.93,farDim)); c*=mix(1.,.55,smoothstep(-150.,-620.,zr));
 c=quiet(c); for(int i=0;i<12;i++){ if(mk[i].z<=0.) continue; float r=length(w-mk[i].xy)/mk[i].z, t=mk[i].w; if(r<1.03){ float ring=smoothstep(.93,.97,r)*smoothstep(1.03,1.,r), fill=step(r,t)*.42+.16; c=mix(c,vec3(1.,.16,.08)*(1.1+.5*ring),max(ring,fill)); } }
 o=vec4(c*(1.-dark*.72),1.); }`;
  /* Papan gambar + efek cahya. mode 0 = gambar, 1 = bunderan alus, 2 = sorot srengenge, 3 = pinggir layar peteng, 4 = werna polos, 5 = gambar jagoan sing dilandhepake (px = sak piksel layar) */
  const FS_BB = `#version 300 es
precision highp float; in vec2 v; in vec4 k; uniform sampler2D s; uniform int mode; uniform vec4 fog; uniform float time; uniform vec3 px; ${CALMF} out vec4 o;
void main(){ if(mode==0){ vec4 c=texture(s,v); c.rgb=quiet(mix(c.rgb*k.rgb,fog.rgb*c.a,fog.a)); o=c*k.a; return; }
 if(mode==5){ vec4 c=texture(s,v), a=texture(s,v+vec2(px.x,0.)), b=texture(s,v-vec2(px.x,0.)), d=texture(s,v+vec2(0.,px.y)), e=texture(s,v-vec2(0.,px.y)); if(min(min(a.a,b.a),min(d.a,e.a))>.9) c.rgb=clamp(c.rgb+px.z*(c.rgb-(a.rgb+b.rgb+d.rgb+e.rgb)*.25),0.,c.a); o=vec4(c.rgb*k.rgb,c.a)*k.a; return; }
 float a=k.a; if(mode==1){ float r=length(v); a*=pow(max(0.,1.-r),2.2); }
 if(mode==2){ a*=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*smoothstep(1.,.15,v.y)*(.75+.25*sin(time*.6+v.x*9.)); }
 if(mode==3){ a*=smoothstep(.55,1.5,length(v*vec2(.92,.86))); }
 o=vec4(k.rgb*a,mode==1||mode==2?0.:a); }`;
  const VS_3D = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; uniform vec4 cam; uniform vec2 kh; uniform vec3 at; uniform float ch, cz; out vec3 W; out vec3 N; out vec3 K;
void main(){ vec3 w=p+at; float zr=w.z-cz, q=${FOCAL}./(${FOCAL}.+zr); gl_Position=vec4((w.x-cam.x)*q*cam.y,cam.z-(ch-w.y)*q*kh.x,(zr+700.)/4000.,1.); W=w; N=n; K=c; }`;
  const FS_3D = `#version 300 es
precision highp float; in vec3 W; in vec3 N; in vec3 K; uniform sampler2D s; uniform vec3 fog; uniform vec4 cam; uniform float time, dark, cz, wide; ${CALMF} out vec4 o; ${NOISE}
void main(){ if(W.y<0.) discard; vec3 m=normalize(N), L=normalize(vec3(-.55,.70,-.42)), E=normalize(vec3((cam.x-W.x)*.5,900.,-${FOCAL}.)); float d=dot(m,L); vec3 c;
 if(K.b>.9){ float fr=pow(1.-abs(dot(m,E)),2.), g=.55+.45*sin(time*1.4+W.x*.01); c=mix(vec3(.02,.26,.13),vec3(.16,.80,.42),smoothstep(-.5,1.,d))*(.65+.5*clamp(W.y/170.,0.,1.)); if(wide>.5) c=mix(vec3(.01,.25,.09),vec3(.14,.88,.35),smoothstep(-.5,1.,d))*(.72+.52*clamp(W.y/170.,0.,1.)); c+=vec3(.25,1.,.55)*fr*.6*g+vec3(.9,1.,.92)*pow(max(dot(m,normalize(L+E)),0.),18.)*.8; }
 else { vec3 b=abs(m); b/=b.x+b.y+b.z; vec3 t=texture(s,W.yz/420.).rgb*b.x+texture(s,W.xz/420.).rgb*b.y+texture(s,W.xy/420.).rgb*b.z; float l=dot(t,vec3(.33));
  c=vec3(.50,.52,.50)*(.30+1.7*l); float ms=smoothstep(.30,.75,m.y+(fb(W.xz/70.+W.y/90.)-.5)*1.1); c=mix(c,vec3(.27,.40,.13)*(.45+1.9*l),ms*K.r);
  c*=mix(vec3(.26,.34,.40),vec3(1.40,1.30,1.08),smoothstep(-.35,.95,d))*mix(.45,1.,clamp(W.y/90.,0.,1.)); }
 o=vec4(quiet(mix(c,fog,wide>.5?smoothstep(2380.,3100.,W.z)*.55:smoothstep(700.,2700.,W.z-cz)*.85))*(1.-dark*.72),1.); }`;

  /* ---------- wujud 3D ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  /** Watu: bal segitelu sing dipenyok-penyokake, lereng alus. */
  function rock(seed, rx, ry, rz) {
    const R = seeded(seed), t = (1 + Math.sqrt(5)) / 2; let P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let k = 0; k < 3; k++) { const M = {}, mid = (a, b) => M[a < b ? a + '_' + b : b + '_' + a] ??= P.push(unit(P[a].map((v, i) => v + P[b][i]))) - 1; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
    const cuts = Array.from({ length: 11 }, () => [unit([R() * 2 - 1, R() * 1.6 - 0.5, R() * 2 - 1]), 0.62 + R() * 0.26]); // dikethok-kethok, dadi pasuryane kaya watu tenan
    const V = P.map((p) => { let q = p; for (const [n, d] of cuts) { const k = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] - d; if (k > 0) q = q.map((v, i) => v - n[i] * k * 0.88); } return [q[0] * rx, q[1] * ry + ry * 0.45, q[2] * rz]; });
    const N = V.map(() => [0, 0, 0]); for (const f of F) { const n = cross(sub(V[f[1]], V[f[0]]), sub(V[f[2]], V[f[0]])); for (const i of f) n.forEach((v, j) => N[i][j] += v); }
    return F.flatMap((f) => f.flatMap((i) => [...V[i], ...unit(N[i]), 1, 0, 0]));
  }
  /** Kristal: prisma enem sisi lancip, metu saka siji oyot. */
  function crystal(seed, n, H) {
    const R = seeded(seed), out = [];
    for (let i = 0; i < n; i++) {
      const h = H * (i ? 0.4 + R() * 0.45 : 1), r = h * (0.13 + R() * 0.05), a = R() * 6.28, tl = i ? 0.25 + R() * 0.5 : 0.08, bx = i ? C(a) * H * 0.16 : 0, bz = i ? S(a) * H * 0.12 : 0, tw = R() * 6;
      const at = (k, y, q) => { const g = tw + k * Math.PI / 3; return [bx + C(g) * r * q + C(a) * tl * y, y, bz + S(g) * r * q + S(a) * tl * y * 0.6]; };
      for (let k = 0; k < 6; k++) {
        const A = at(k, -20, 0.8), B = at(k + 1, -20, 0.8), D = at(k, h * 0.7, 1), E = at(k + 1, h * 0.7, 1), F = at(0, h, 0);
        for (const t of [[A, D, B], [B, D, E], [D, F, E]]) { const nn = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))); for (const p of t) out.push(...p, ...nn, 0, 0, 1); }
      }
    }
    return out;
  }

  /** Oyot Twig Imp: cucuk kayu lengkung metu saka lemah. */
  function thorns(seed, n, H) {
    const R = seeded(seed), out = [], SEG = 6, SD = 7;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(), h = H * (0.65 + R() * 0.45), r = 34 + R() * 14, d = i ? 60 + R() * 60 : 0, bend = 60 + R() * 90, at = (j, k) => { const t = j / SEG, g = k / SD * 6.2832, w = r * (1 - t) ** 0.8, o = d + S(t * 2.2) * bend * (i ? 1 : 0.3); return [C(a) * o + C(g) * w, t * h, S(a) * o * 0.7 + S(g) * w]; };
      for (let j = 0; j < SEG; j++) for (let k = 0; k < SD; k++) { const A = at(j, k), B = at(j, k + 1), E = at(j + 1, k), F = at(j + 1, k + 1), N = (q) => { const g = q / SD * 6.2832; return [C(g), 0.25, S(g)]; }; for (const [p, q] of [[A, k], [E, k], [B, k + 1], [B, k + 1], [E, k], [F, k + 1]]) out.push(...p, ...N(q), 0.35, 0, 0); } }
    return out;
  }

  const leafArt = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 8, 0, 56); g.addColorStop(0, '#b9cf5a'); g.addColorStop(0.5, '#7f9a35'); g.addColorStop(1, '#43581c'); x.beginPath(); x.moveTo(4, 34); x.bezierCurveTo(30, 2, 84, 0, 124, 26); x.bezierCurveTo(92, 62, 34, 66, 4, 34); x.fillStyle = g; x.fill(); x.strokeStyle = '#20300c'; x.lineWidth = 3; x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(6, 34); x.quadraticCurveTo(60, 26, 120, 27); for (let i = 0; i < 5; i++) { x.moveTo(28 + i * 17, 31 - i); x.lineTo(42 + i * 17, 15 + i * 2); x.moveTo(28 + i * 17, 31 - i); x.lineTo(42 + i * 17, 47 - i * 2); } x.globalAlpha = 0.6; x.stroke(); return c; };
  const loadImg = async (src) => { const im = new Image(); im.src = window.optAsset?.(src) ?? src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c; };
  const blank = () => ({ x: FOE, vx: 0, y: 0, vy: 0, flash: 0, clip: null, t: 0, air: 0, down: 0, spike: 0, pose: {}, from: {}, sp: {} });

  class Stage extends Rig {
    /** Regu: saben jagoan duwe kahanan dhewe (H); kabeh kode sing nganggo this.x, this.mv, lsp. ngurusi jagoan sing lagi "dicekel". */
    take(h) { // ganti cekelan: koordinat mungsuh dipindhah menyang pigura lokale jagoan kuwi
      const a = this.me; if (a === h) return h; const s = a.dir * h.dir, d = (a.ox - h.ox) * h.dir; this.me = h;
      for (const f of this.foes || []) { f.e.x = d + s * f.e.x; if (s < 0) { f.e.vx *= -1; if (f.face) f.face *= -1; } } return h;
    }
    as(h, fn) { const a = this.me; this.take(h); try { return fn(); } finally { this.take(a); } }
    get up() { return this.party.filter((h) => !h.dead); }
    get idle() { return (this.T || 0) + (this.iO || 0); } set idle(v) { /* wektune siji kanggo kabeh */ }
    get lone() { return !this.auto && this.me === this.lead; } // lagi dicekel pemain
    /** Pilih jagoan sing dipimpin (kamera + tombol manual). */
    pick(i) { const h = this.party[i]; if (!h || h === this.lead) return; this.queue = []; this.lead = h; this.take(h); this.queue = []; this.ui.sync?.(); }
    async setGear(slot, id, h = this.me) {
      const G = window.ArcadeGear; if (!G.canEquip(h.cls, slot, id)) return; h.equip[slot] = id; const [parts, base] = await Promise.all([G.parts(slot, id), G.body()]); if (h.equip[slot] !== id) return;
      h.parts.base = base.always; h.parts[slot] = parts; h.flashT[slot] = 16; h.blend = 14; h.drawList = Object.entries(h.parts).flatMap(([s, l]) => l.map((q) => ({ ...q, slot: s }))).sort((a, b) => a.z - b.z); if (slot === 'weapon') { const a = this.me; this.me = h; this.makeGlow(); this.me = a; }
    }
    async dress(h, equip, css, rgb) { h.gradeCss = css; h.gradeRgb = rgb; await Promise.all(Object.entries(equip).map(([s, id]) => this.setGear(s, id, h))); }
    constructor(canvas, ui = {}) {
      super(canvas, {}, { view: VIEW, asp: ASP }); this.wide = WIDE && this.constructor === Stage; const wz = this.wide, h0 = this.me;
      this.zlim = wz ? [Z0, WZ1] : [Z0, Z1]; this.hz0 = wz ? WHZ0 : HZ0; this.zBase = wz ? WZBASE : 430; this.camh = wz ? WCAMH : CAMH; this.horBase = wz ? WHOR : HOR; this.cz = 0; this.slotR = wz ? WSLOTR : 190;
      this.party = (wz ? PARTY_WIDE : PARTY_BASE).map((d, i) => { this.me = i ? {} : h0; Object.assign(this, { cls: d.cls, equip: {}, parts: {}, drawList: [], flashT: {}, dir: 1, ox: 0 }); Object.assign(this.me, { i, d, nick: d.nick }); if (i) this.reset(); return this.me; }); this.me = this.lead = h0;
      this.ui = ui; this.opt.flash = false; this.off = [0, 0]; const gl = this.gl;
      const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } if (vs === PASS) ['p', 't', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, u: new Proxy({}, { get: (o, n) => o[n] ??= gl.getUniformLocation(p, n) }) }; };
      this.Q = { floor: prog(PASS, FS_FLOOR), bb: prog(PASS, FS_BB), solid: prog(VS_3D, FS_3D) };
      this.sets = new WeakMap(); this.policy = 'strong'; this.auto = true; this.key = {}; this.stick = [0, 0]; this.ready = false; this.pass = {};
      this._mk = new Float32Array(48); this._renderList = []; this._fogCol = [0, 0, 0, 0]; this._fogTris = new Array(32); this._moteCol = [0, 0, 0, 0]; this._moteUv = [-1, -1, 1, 1]; this._skyUvA = [0, 0, 1, 1]; this._skyUvB = [1, 0, 0, 1]; this._skyCol = [1, 1, 1, 1]; this._tint = [1, 1, 1, 1];
    }
    /** Muat kabeh gambar siji-siji sepisan, monster sing padha nganggo gambar sing padha. */
    async load() {
      const gl = this.gl, [far, ground, trees, plants] = await Promise.all([loadImg(BASE + 'far.webp'), loadImg(BASE + 'ground.webp'), fetch(window.optAsset?.(BASE + 'atlas.json') ?? BASE + 'atlas.json').then((r) => r.json()).then(async (a) => ({ a, c: await loadImg(BASE + 'trees.webp') })), loadImg(BASE + 'plants.webp')]);
      this.far = far; this.trees = trees.c; this.plants = plants; this.atlas = trees.a;
      const t = this.groundTex = gl.createTexture(), ext = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ground); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      this.kinds = Object.fromEntries(await Promise.all(Object.entries(T).map(async ([k, d]) => [k, await EN.load(d.id || { src: d.src, name: d.name, boss: d.boss, rig: d.rig, build: d.build })])));
      const mesh = (a) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindVertexArray(null); return { v, n: a.length / 9 }; };
      this.meshes = [rock(11, 190, 130, 130), rock(42, 120, 90, 100), rock(97, 260, 200, 170), rock(5, 70, 46, 60), crystal(7, 6, 250), crystal(23, 5, 170), crystal(61, 7, 340), thorns(31, 7, 300)].map(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
      this.scatter(); this.ready = true; this.start();
    }
    /** Nyebar wit, watu, kristal lan suket. Ora ana sing neng dalan (Z0..Z1), dadi ora ngalang-alangi. */
    scatter() {
      const R = seeded(2026), A = this.atlas, D = this.decor = [], r = (a, b) => a + R() * (b - a), tree = (x, z, h) => { const i = R() * A.trees.length | 0; D.push({ k: 't', i, x, z, h: h * r(0.92, 1.1) * lerp(1, 1.95, clamp((x - 16600) / 1900, 0, 1)), flip: R() < 0.5 }); };
      if (!this.wide) {
        for (let x = -2600; x < END + 2800; x += r(620, 900)) tree(x, r(1960, 2350), 2500);
        for (let x = -2400; x < END + 2600; x += r(980, 1500)) tree(x, r(1220, 1480), 2700);
        for (let x = -1800; x < END + 2000; x += r(420, 820)) { const big = R() < 0.3; D.push({ k: 'm', i: big ? 2 : R() * 2 | 0, x, z: big ? r(1130, 1300) : r(1010, 1200), y: 0 }); if (R() < 0.62) D.push({ k: 'm', i: 4 + (R() * 3 | 0), x: x + r(-150, 170), z: r(1000, 1160), y: 0, glow: 1 }); }
        for (let x = -1800; x < END + 2000; x += r(240, 460)) D.push({ k: 'p', i: R() * A.plants.length | 0, x, z: r(960, 1420), h: r(190, 330), flip: R() < 0.5 });
        for (let x = -1500; x < END + 1800; x += r(1300, 2300)) { D.push({ k: 'm', i: 3, x, z: r(-150, -60), y: 0 }); D.push({ k: 'p', i: R() * A.plants.length | 0, x: x + r(120, 300), z: r(-190, -110), h: r(150, 220), flip: R() < 0.5 }); }
        for (let x = -1500; x < END + 1800; x += r(1500, 2400)) D.push({ k: 'p', i: [0, 1, 6][R() * 3 | 0], x, z: -640, h: r(330, 460), flip: R() < 0.5, near: true });
      } else {
        for (let x = -3000; x < END + 3000; x += r(760, 1120)) tree(x, r(2010, 2190), 2700);
        for (let x = -2800; x < END + 2800; x += r(1200, 1750)) tree(x, r(2330, 2510), 2550);
        for (let x = -3200; x < END + 3200; x += r(1150, 1650)) tree(x, r(2760, 3180), 2700);
        for (let x = -2800; x < END + 2800; x += r(560, 900)) { const big = R() < 0.32; D.push({ k: 'm', i: big ? 2 : R() * 2 | 0, x, z: big ? r(2120, 2260) : r(2030, 2160), y: 0 }); if (R() < 0.68) D.push({ k: 'm', i: 4 + (R() * 3 | 0), x: x + r(-140, 170), z: r(1985, 2120), y: 0, glow: 1 }); }
        for (let x = -2800; x < END + 2800; x += r(300, 560)) D.push({ k: 'p', i: R() * A.plants.length | 0, x, z: r(1970, 2320), h: r(190, 340), flip: R() < 0.5 });
        for (let x = -1500; x < END + 1800; x += r(1300, 2300)) { D.push({ k: 'm', i: 3, x: x + r(-200, 200), z: r(60, 210), y: 0 }); D.push({ k: 'p', i: R() * A.plants.length | 0, x: x + r(120, 300), z: r(80, 220), h: r(140, 210), flip: R() < 0.5 }); }
        for (let x = -1500; x < END + 1800; x += r(1500, 2400)) D.push({ k: 'p', i: [0, 1, 6][R() * 3 | 0], x, z: -640, h: r(330, 460), flip: R() < 0.5, near: true });
      }
      D.sort((a, b) => b.z - a.z);
      this.motes = Array.from({ length: 46 }, () => [r(-1, 1), r(-0.5, 0.9), r(0.3, 1), r(0, 6.28)]);
    }
    /** Wiwit / baleni saka ngarep. */
    start() {
      if (this.wide) this.zlim = [Z0, WZ1];
      Object.assign(this, { on: true, foes: [], cur: null, wave: -1, lock: null, more: [], marks: [], leaves: [], gusts: [], slashes: [], pots: 6, exp: 0, crd: 0, kills: 0, over: 0, wipe: 0, ask: null, sc: { x: 500, z: 1 }, T: 0, tmr: 0, rum: null, cl: 0, cz: 0 });
      for (const h of this.party) { h.cds = {}; h.skill = null; this.me = h; this.reset(); Object.assign(this, { tgt: null, enemy: null, e: blank(), dir: 1, vx: 0, walk: 0, gait: h.i * 0.31, queue: [], wait: h.i * 9, hp: h.d.hp, max: h.d.hp, dead: 0, calm: 0, blend: 0, x: -430 }); }
      this.me = this.lead; this.line(0); this.ui.reset?.(); this.say('Stage 1-1', 'Lumora Fields');
    }
    /** Baris ngadeg neng X. */
    line(X) { const bo = this.wide && WAVES[this.wave]?.boss; for (const h of this.party) { h.ox = X + h.d.at[0] - h.dir * h.x; h.z = bo ? (h.cls === 'warrior' ? 320 : h.cls === 'ranger' ? 480 : 640) : clamp(this.zBase + h.d.at[1], this.hz0 + 20, this.zlim[1] - 20); h.stay = h.x; } }
    /** Langsung menyang sub-stage n (1..5). */
    jump(n) { this.start(); const i = WAVES.findIndex((w) => w.sub === n); this.wave = i - 1; if (this.wide && WAVES[i].boss) this.zlim[1] = WBOSSZ; const x = WAVES[i].x - 1300; this.line(x); this.sc.x = x + 300; this.ui.sync?.(); this.say(n === 5 ? 'Stage 1-5' : `Stage 1-${n}`, n === 5 ? 'Behemoth Lair' : 'Culprit ' + T[SUBS[n - 1].culprit].name); }
    say(a, b = '') { this.ui.say?.(a, b); }
    get home() { return this.on && this.stay != null ? (this.mv && this.f < this.mv.len ? this.stay : this.x) : super.home; } // neng stage jagone mandheg neng panggonane, ora bali menyang omah
    get wx() { return this.ox + this.dir * this.x; }
    fx2w(x) { return this.ox + this.dir * x; }
    /** Jurus gaman + reaksi sing ora gumantung mungsuh (stage ngatur mungsuhe dhewe). */
    get set() {
      const s = super.set; if (!this.on) return s; let q = this.sets.get(s); if (q) return q;
      const m = s.moves, late = (n, len, o = {}) => ({ ...m[n], enemyHits: undefined, hit: [], len: len || m[n].len - 24, keys: m[n].keys.filter((k) => k[0] > 24).map(([f, p, e]) => [f - 24, p, e]), gap: null, stop: 0, cancel: 14, zoom: 1, ...o });
      q = { guard: s.guard, moves: { ...m, sHurt: late('hurt'), sFall: late('fall', 0, { cancel: 999, thud: m.fall.thud.map((f) => f - 24), knock: m.fall.knock.map((v, i) => i === 2 ? v : v - 24) }), sGuard: { ...m.guard, enemyHits: undefined, hit: [], cancel: m.guard.evade ? 50 : 30, zoom: 1 } } };
      this.sets.set(s, q); return q;
    }

    /* ---------- pigura lokal ---------- */
    shift(d) { // geser kabeh koordinat lokal tanpa mindhah apa-apa neng donya
      if (!d) return; for (const k of ['x', 'x0', 'x1', 'stay', 'enemyFrom']) this[k] -= d; for (const f of this.foes) f.e.x -= d; if (!this.tgt) this.e.x -= d;
      for (const c of this.chain || []) { c.x -= d; c.px -= d; } for (const q of this.fx) { q.x -= d; if (q.x1 != null) q.x1 -= d; } for (const t of this.trail) { t.a[0] -= d; t.b[0] -= d; } for (const g of this.ghosts) g.x -= d;
      this.ox += this.dir * d;
    }
    face(d) { if (d === this.dir || this.mv) return; const m = 2 * this.x, w = this.wx; this.dir = d; this.ox = w - d * this.x; for (const f of this.foes) { f.e.x = m - f.e.x; f.e.vx *= -1; } for (const q of this.fx) { q.x = m - q.x; if (q.vx) q.vx *= -1; if (q.x1 != null) q.x1 = m - q.x1; } this.trail = []; this.ghosts = []; this.blend = 6; }
    aimAt(f) { this.tgt = f; if (f) { this.e = f.e; this.enemy = f.en; } else { this.e = blank(); this.enemy = null; this.e.x = this.x + 560; } }
    with(f, fn) { const s = [this.e, this.enemy, this.cur]; this.e = f.e; this.enemy = f.en; this.cur = f; try { return fn(); } finally { [this.e, this.enemy, this.cur] = s; } }
    get who() { return this.cur || this.tgt; }
    get live() { return this.foes.filter((f) => !f.dead && !f.asleep); }
    dist(f) { return Math.abs(f.e.x - this.x) + Math.abs(f.z - this.z) * 1.6; }
    want(f) { return this.dist(f) + (f.e.x < this.x ? 260 : 0) + (this.lone || f.d.boss ? 0 : this.party.reduce((n, h) => n + (h !== this.me && !h.dead && h.tgt === f ? 420 : 0), 0)) - (f === this.tgt ? 160 : 0) + (f.culprit && this.kind !== 'gun' ? 150 : 0); } // bagi-bagi sasaran ben ora ngrubung siji thok
    acquire() { // sing dipilih: sing neng ngarep & cedhak dhisik
      const far = this.kind === 'gun' ? 1700 : 1150, L = this.foes.filter((f) => !f.dead && (!f.asleep || this.lone) && Math.abs(f.e.x - this.x) < far).sort((a, b) => this.want(a) - this.want(b)), f = L[0];
      if (f) { if (f.asleep) this.wake(f); this.face(f.e.x < this.x ? -this.dir : this.dir); } this.aimAt(f || null);
    }
    play(name) {
      if (!this.on || !this.canCancel()) return super.play(name);
      const mv = this.set.moves[name]; if (!mv) return; if (this.me.skill === name) { this.me.skill = null; this.me.cds[name] = this.T; }
      if (mv.gap != null && !(this.mv && this.tgt && !this.tgt.dead)) { const was = this.mv; this.mv = null; this.acquire(); this.mv = was; }
      if (!this.e.air && !this.e.down) this.shift(this.e.x - FOE);
      this.stay = this.x; this.walk = 0; super.play(name); this.stay = this.x0; if (mv.gap != null && !this.lone && this.tgt?.d.boss && this.kind !== 'gun') this.x1 += this.me.d.boss; if (mv.gap != null) this.x1 = clamp(this.x1, this.lx(this.dir > 0 ? this.lim[0] : this.lim[1]), this.lx(this.dir > 0 ? this.lim[1] : this.lim[0]));
    }
    lx(w) { return (w - this.ox) * this.dir; }
    get hs() { return (TALL[this.cls] || 220) / 220; }
    get lim() { if (!this.lock) return this.wide ? [-1800, END + 300] : [-250, END + 300]; if (this.wide) return WAVES[this.wave]?.boss ? [this.lock - 2400, this.lock + 2400] : [this.lock - 3000, this.lock + 1600]; return WAVES[this.wave]?.boss ? [this.lock - 1500, this.lock + 2600] : [this.lock - 1330, this.lock + 1330]; }
    force(name) { const k = name === 'sHurt' && this.me.skill; this.me.skill = null; this.mv = null; this.next = null; this.queue = []; this.play(name); if (k) this.next = this.me.skill = k; } // a pressed skill survives a hit: it comes out right after the flinch

    /* ---------- mungsuh ---------- */
    spawn(k, x, z, tag) {
      const d = T[k], cul = tag === 'culprit', f = { k, d, en: this.kinds[k], e: { ...blank(), x: this.lx(x) }, z: clamp(z, this.zlim[0], this.zlim[1]), size: d.size * (cul ? CUL[k].size : rnd(0.94, 1.06)), hp: d.hp * (cul ? CUL[k].hp : 1), atk: d.atk * (cul ? CUL[k].atk : 1), sig: 150, culprit: cul, armor: d.armor || cul, name: (cul ? 'Culprit ' : '') + d.name, st: 'hover', cd: rnd(50, 170), ph: Math.random() * 60 | 0, slot: rnd(-this.slotR, this.slotR), w: 0, fade: 1, asleep: cul, sum: 0 };
      const lv = 1 + HARD.up * Math.min(3, (WAVES[this.wave]?.sub || 1) - 1); f.hp *= d.boss ? HARD.boss : HARD.hp * lv * (cul ? 0.8 : 1); f.atk *= d.boss ? HARD.bossAtk : HARD.atk * lv * (cul ? 0.75 : 1); f.max = f.hp; f.X = x; f.reach = d.boss ? 1500 : 90 + (f.en.def.reach || 330) * f.size; this.foes.push(f); this.with(f, () => this.enemyPlay('spawn')); if (cul) f.lore = CUL[k]; return f;
    }
    wake(f) { f.asleep = false; f.cd = 70; if (this.ask === f) { this.ask = null; this.ui.ask?.(null); } this.lock ||= WAVES[this.wave].x; }
    /** Pilihan Culprit: 'fight' | 'skip'. */
    answer(v, hand) { const f = this.ask; if (!f) return; this.ask = null; this.ui.ask?.(null); if (hand) { this.auto = false; this.take(this.lead); } if (v === 'fight') { this.wake(f); this.say('CULPRIT!', hand ? 'You take control' : 'AUTO engages'); } else { f.skip = true; this.lock = null; this.more = []; this.say('AVOIDED', 'The Culprit stays asleep'); } this.ui.sync?.(); }
    enemyPlay(name) {
      const f = this.who; if (!this.on || !f) return super.enemyPlay(name);
      if (name === 'spawn' && f.dead) { f.gone = true; return; }
      if (f.armor && (name === 'hit' || name === 'launch') && !f.dead) { if (this.e.clip === 'atk' || this.marks.some((m) => m.f === f && m.claw) || this.T - (f.fl || -99) < 50) return; f.fl = this.T; name = 'hit'; }
      super.enemyPlay(name);
    }
    enemyTick() {
      const f = this.who; if (!this.on || !f) return super.enemyTick();
      this.iO = f.ph; super.enemyTick(); this.iO = 0; const p = f.e.pose;
      if (f.asleep) { p.sq = (p.sq || 1) * 0.93; p.chest = (p.chest || 0) + 7; p.head = (p.head || 0) + 9; }
      if (f.w > 0.02 && !f.e.clip && !f.en.def.act) { // mlaku: mlumpat-mlumpat / ngangkah manut jinise
        const d = f.d, a = (f.wp = (f.wp || 0) + d.w * f.w), h = Math.abs(S(a)), q = this.opt.step ? Math.floor(a / d.w / 3) * 3 * d.w : a;
        p.py = (p.py || 0) - Math.abs(S(q)) * d.hop * f.w; p.rot = (p.rot || 0) + S(q * (d.legs ? 1 : 2)) * 3.2 * f.w; if (!d.legs) { p.sq = (p.sq || 1) * (1 + (h - 0.45) * 0.09 * f.w); p.sx = (p.sx || 1) * (1 - (h - 0.45) * 0.06 * f.w); }
        else Object.assign(p, { fLx: C(q) * 52, fLy: -Math.max(0, S(q)) * 34, fRx: -C(q) * 52, fRy: -Math.max(0, -S(q)) * 34, l0: (p.l0 || 0) + S(q) * 16, r0: (p.r0 || 0) - S(q) * 16, chest: (p.chest || 0) - 7 });
      }
    }
    foeBody(f) { // fisika mungsuh sing dudu sasaran utama (sasaran utama diurus Rig.tick)
      this.with(f, () => {
        const e = f.e, fly = e.air || e.down === 1; e.x += e.vx; e.vx *= 0.86; e.y += e.vy; if (e.flash) e.flash--;
        if (e.y < (fly ? LIE : 0)) e.vy += e.air ? (e.spike ? 3 : this.airG()) : 1.5; else if (e.air) { if (e.vy > 0) this.boom(); } else { if (e.down === 1) { e.down = 2; e.pose.drop = (e.pose.drop || 0) + LIE; this.enemyPlay('down'); this.dust(e.x, 7, 0); } e.y = 0; e.vy = 0; }
        this.enemyTick();
      });
    }
    foeMind(f) {
      const e = f.e; if (f.dead) { if (e.down === 2 || (!e.air && !e.down && e.clip !== 'dead')) { f.fade -= f.fade < 1 || e.t > 26 ? 0.05 : 0; if (f.fade <= 0) f.gone = true; } f.w = 0; return; }
      if (f.asleep) return; const dx = e.x - this.x, side = dx >= 0 ? 1 : -1, ax = Math.abs(dx), dz = this.z - f.z; if (f.rush?.way) f.hold = [f.rush.way, this.T + 30]; if (!e.clip && !e.air) f.face = f.hold && this.T < f.hold[1] ? -f.hold[0] * this.dir : side; // bar nyruduk/mencolot ora langsung malik
      if (f.rush && this.drive(f)) return; if (f.culprit) { if (!this.dead && !this.ask && --f.sig <= 0 && !e.clip && !this.marks.some((m) => m.f === f)) this.signature(f); if (this.marks.some((m) => m.f === f)) { f.w = lerp(f.w, 0, 0.3); return; } }
      if (e.clip === 'atk' && e.t === EN.HIT && !f.d.boss) { if (ax < f.reach + 130 && Math.abs(dz) < 150 * Math.max(1, f.size)) this.harm(f.atk, f); }
      if (e.clip || e.air || e.down || this.dead) { f.w = lerp(f.w, 0, 0.3); if (f.d.boss) this.bossMind(f); return; }
      if (f.d.boss) return this.bossMind(f);
      f.cd--; const busy = this.foes.filter((q) => q !== f && !q.dead && (q.st === 'in' || q.e.clip === 'atk')).length; // paling akeh papat sing nyerang bareng
      if (f.st === 'hover' && f.cd <= 0 && busy < 4) f.st = 'in';
      const tx = this.x + side * (f.st === 'in' ? f.reach : f.reach + 330), tz = f.st === 'in' ? this.z : clamp(this.z + f.slot * 2, this.zlim[0], this.zlim[1]); let mx = tx - e.x, mz = tz - f.z; const l = Math.hypot(mx, mz);
      if (f.st === 'in' && l < 60) { f.st = 'hover'; f.cd = rnd(75, 170); f.w = 0; this.with(f, () => this.enemyPlay('atk')); return; }
      const v = l < 40 ? 0 : f.d.sp * (f.st === 'in' ? 1.5 : 1) * Math.min(1, l / 160) * (f.en.def.act ? f.step ?? 1 : 1); f.w = lerp(f.w, l < 40 ? 0 : 1, 0.2); if (!v) return; mx = mx / l * v; mz = mz / l * (this.wide ? v * 1.18 : v);
      for (const q of this.foes) if (q !== f && !q.dead) { const ex = e.x - q.e.x, ez = (f.z - q.z) * 1.5, r = Math.hypot(ex, ez) || 1, m = 200 * (f.size + q.size); if (r < m) { mx += ex / r * (1 - r / m) * 4; mz += ez / r * (1 - r / m) * 3; } } // aja numpuk
      e.x += mx; f.z = clamp(f.z + mz, this.zlim[0], this.zlim[1]);
    }
    /** Boss: utek & jurus-e neng rig-e dhewe (behemoth.js). */
    bossMind(f) { f.en.def.mind(this, f); }
    /** Serangan khas Culprit. leap = mencolot menyang tandha, oyot = tandha baris, sruduk = mlayu ngliwati sak jalur. */
    signature(f) {
      const z = this.z, z0 = this.zlim[0], X = this.wx, fx = this.fx2w(f.e.x), sd = X < fx ? -1 : 1, mk = (x, zz, r, t, o = {}) => { const m = { x: clamp(x, ...this.lim), z: clamp(zz, this.zlim[0], this.zlim[1]), r, t: -t, T: 70, f, ...o }; this.marks.push(m); return m; };
      f.sig = CUL[f.k].gap; f.st = 'hover'; f.cd = Math.max(f.cd, 130);
      if (f.k === 'puff' && (f.alt = !f.alt)) { mk(X, z, 280, 0, { leap: 1, T: 88, roar: 36, hop: 560 }); if (f.mad) { mk(X, z, 240, 92, { leap: 1, T: 46, track: 1, spin: 1, hop: 420 }); mk(X, z, 240, 142, { leap: 1, T: 46, track: 1, spin: 1, hop: 480 }); f.sig += 110; } }
      else if (f.k === 'hopper' && (f.alt = !f.alt)) { const n = f.mad ? 5 : 3; for (let i = 0; i < n; i++) mk(X, z, 250, 0, { T: 66 + i * 13 + (i === n - 1 ? 7 : 0), claw: 1, i, hide: i > 0, both: i === n - 1, dmg: i === n - 1 ? 0.8 : 0.4 }); f.rush = { x0: fx, x1: X - sd * 440, z0: f.z, z1: Math.max(z0, z - 40), t: -55, T: 11, claw: 1 }; }
      else if (f.k === 'hopper') { const st = Math.max(300, Math.min(clamp(Math.abs(X - fx) / 2, 500, 760), Math.abs(this.lim[sd > 0 ? 1 : 0] - fx) / 3)); for (let i = 0; i < 3; i++) mk(fx + sd * st * (i + 1), lerp(f.z, z, Math.min(1, (i + 1) / 2)), 240, 0, { leap: 1, T: 62 + i * 42, hop: 560 + i * 50, way: sd }); if (f.mad) mk(X, z, 270, 150, { leap: 1, T: 58, track: 1, hop: 760 }); f.sig += f.mad ? 110 : 40; } // telung tandha sak baris, dilumpati siji-siji
      else if (f.k === 'imp') { for (let i = 0; i < 4; i++) mk(fx + sd * (330 + i * 330), lerp(f.z, z, Math.min(1, (i + 1) / 2.5)), 190, i * 13, { root: 1, cue: !i }); }
      else if (f.k === 'boar' && (f.alt = !f.alt)) { // nyruduk sak jalur; ngamuk = mbalik maneh
        const run = (a, za, s, t0, wait) => { const b = clamp(X + s * 760, ...this.lim), n = Math.max(3, Math.ceil(Math.abs(b - a) / 300)); for (let i = 0; i <= n; i++) mk(lerp(a, b, i / n), z, 180, wait, { T: t0 + i * 7, quiet: 1 }); return { r: { x0: a, x1: b, z0: za, z1: z, t: -t0, t0, T: n * 7, way: s }, b, len: t0 + n * 7 }; };
        const a = run(fx, f.z, sd, 64, 0); f.rush = a.r; if (f.mad) { const w = a.len + 24, c = run(a.b, z, -sd, 40, w); f.again = { ...c.r, at: this.T + w }; f.sig += 120; } }
      else if (f.k === 'boar') { f.rush = { x0: fx, x1: X - sd * 330, z0: f.z, z1: Math.max(z0, z - 40), t: -34, t0: 34, T: clamp(Math.abs(X - fx) / 28, 14, 34) | 0, way: sd }; mk(X, z, 330, 0, { T: 34 + f.rush.T + 40, slam: 1, cue: false }); if (f.mad) for (const s of [-1, 1]) mk(X + s * 560, z, 230, 0, { T: 34 + f.rush.T + 52, quiet: 1 }); }
      else { const far = clamp(X + sd * 700, ...this.lim), n = Math.max(f.k === 'puff' ? 5 : 2, Math.ceil(Math.abs(far - fx) / 300)); f.rush = { x0: fx, x1: far, z0: f.z, z1: f.k === 'puff' ? Math.max(z0, z - 50) : z, t: -64, T: n * 7 }; for (let i = 0; i <= n; i++) mk(lerp(fx, far, i / n), z, 180, 0, { T: 64 + i * 7, quiet: 1 }); }
    }
    /** Awake Culprit melu mlaku pas mencolot / nyruduk. */
    drive(f) {
      const q = f.rush; if (!q) return false; q.t++; f.w = 0; if (q.t <= 0) { f.e.pose.sq = 0.92; f.e.pose.rot = S(q.t * 0.9) * 1.6; f.w = 0.5; if (q.t % 6 === 0) this.dust(f.e.x + 120, 3, 1); return true; }
      const k = clamp(q.t / q.T, 0, 1), s = q.hop ? k : k * k * (3 - 2 * k); f.e.x = this.lx(lerp(q.x0, q.x1, s)); f.z = lerp(q.z0, q.z1, q.hop ? s : Math.min(1, k * 3)); f.e.pose.py = q.hop ? -S(Math.PI * k) * q.hop : -Math.abs(S(q.t * 0.5)) * 30; f.e.pose.rot = q.hop ? lerp(14, -14, k) : -7; if (!q.hop && q.t % 2 === 0) this.dust(f.e.x, 3, 0); if (k >= 1) { f.rush = null; f.e.y = 0; } return true;
    }
    markTick() {
      for (const m of this.marks) { this.take(this.prey(m.f)); m.t++; if (m.track && m.t === 0) { m.x = clamp(this.wx, ...this.lim); m.z = this.z; } if (m.leap && m.t === m.T - 30 && !m.f.dead) m.f.rush = { x0: this.fx2w(m.f.e.x), way: m.way, x1: m.way ? clamp(m.x - m.way * 150, ...this.lim) : m.x + (this.fx2w(m.f.e.x) > m.x ? 1 : -1) * (m.f.en.def.gap || (m.f.en.def.act ? 250 : 90)), z0: m.f.z, z1: m.f.en.def.act ? Math.max(this.zlim[0], m.z - 50) : m.z, t: 0, T: 30, hop: m.hop || 620, spin: m.spin };
        if (m.t === m.T - EN.HIT && !m.leap && !m.quiet && !m.claw && m.cue !== false) this.with(m.f, () => { if (!m.f.dead && m.f.e.clip !== 'atk') this.enemyPlay('atk'); });
        if (m.t === m.T) { const X = this.lx(m.x); if (m.quiet || m.claw) this.shake = Math.max(this.shake, m.both ? 13 : 7); else { this.thud(X, 1.3); this.stop = 0; if (!m.f.d.boss) this.jolt(m.slam ? 60 : 38); } if (m.root) m.f.roots = [...(m.f.roots || []), { x: m.x, z: m.z, t: 0 }]; if (!m.claw && !(m.quiet && m.f.k !== 'hopper')) this.fx.push({ k: 'halo', x: X, y: -80, age: 0, life: 12, s: 420, c: [0.4, 1, 0.55] }); for (const h of this.party) { this.take(h); if (!h.dead && Math.hypot(this.wx - m.x, this.z - m.z) < m.r && !m.f.dead && !(m.quiet && this.T - (m.f['bump' + h.i] || -99) < 60) && (m.f['bump' + h.i] = this.T)) this.harm(m.f.atk * (m.dmg || 1), m.f, true); } } }
      this.marks = this.marks.filter((m) => m.t < m.T + 1 && !m.f.dead);
    }

    /** Mungsuh milih mangsa: sing cedhak, Warrior luwih narik kawigaten, sing wis dirubung diliwati. */
    prey(f) {
      let h = f.h; const L = this.up; if (!L.length) return h || this.lead; const calm = !f.mv && !f.rush && !f.e.clip && !this.marks.some((m) => m.f === f);
      if (h && !h.dead && !(calm && this.T > f.hT)) return h; const X = this.fx2w(f.e.x), cost = (q) => (Math.abs(q.ox + q.dir * q.x - X) + Math.abs(q.z - f.z) * 1.4 + 200) * (q.cls === 'warrior' ? 0.72 : 1) * (f.d.boss ? 1 : 1 + 0.35 * this.foes.filter((o) => o !== f && !o.dead && o.h === q).length);
      f.h = L.reduce((a, b) => cost(b) < cost(a) ? b : a); f.hT = this.T + rnd(200, 340); return f.h;
    }

    /* ---------- kena & ngenani ---------- */
    harm(n, f, big) {
      if (this.dead || this.over) return; const g = this.mv === this.set.moves.sGuard && this.f < 42, evade = g && this.mv.evade, at = this.screen(this.x, -560); n = Math.round(n * rnd(0.9, 1.1) * 0.62);
      if (evade) return this.ui.hit?.({ kind: 'block', evade: true, text: 'DODGE!', at });
      if (g) { n = Math.round(n * 0.12); this.spark(this.x + 130, -330, [0.35, 0.95, 1], 1); this.stop = 5; this.ui.hit?.({ kind: 'block', text: 'BLOCK!', at }); } else { this.spark(this.x + 40, -340, [1, 0.25, 0.3], 0.8); this.ui.hit?.({ kind: 'hurt', text: '-' + n, at }); this.flashT.armor = this.flashT.base = 6; this.shake = Math.max(this.shake, 8); }
      this.hp -= n; this.calm = 0;
      if (this.hp <= 0) { this.hp = 0; this.dead = DOWN; this.force('sFall'); if (this.up.length) this.say(this.me.nick + ' DOWN', 'Back on their feet soon'); else { this.marks = []; this.wipe = 1; this.say('PARTY DOWN', 'Restarting this area'); } this.ui.sync?.(); } else if (!g && (big || !this.mv)) this.force('sHurt');
    }
    /** Titik sing dibidik, ing ukurane jagoan dhewe: awak mungsuh, utawa inti dhadha Boss. Laras lan sinar padha-padha nganggo titik iki. m = pucuk laras; mundhake paling dhuwur 34 drajat, yen cedhak banget sing kena awak ngisore. */
    bead(f, m) {
      const e = f.e, zt = f.z, boss = !!f.d.boss, Xw = this.fx2w(e.x - (boss ? 0 : 60)) - (f.way || -1) * (f.d.off || 0), [nxT, nyT] = this.ground(Xw, zt), kT = this.K * this.proj(zt) * f.size;
      let tx = nxT, ty = nyT + 300 * kT * ASP;
      if (boss) {
        const J = EN.solve(f.en, e.pose, e.x, e.y, this.idle + (f.ph || 0)).J;
        if (J?.core) { const sB = this.dir * (f.face ?? 1) < 0 ? -1 : 1; tx = nxT + sB * (J.core[0] - e.x) * kT; ty = nyT - J.core[1] * kT * ASP; }
      }
      const [nxH, nyH] = this.ground(this.wx, this.z), kH = this.K * this.proj(this.z) * this.hs, sg = this.dir < 0 ? -1 : 1;
      const x = Math.max(m[0] + 160, this.x + (tx - nxH) / (kH * sg)), y = (nyH - ty) / (kH * ASP), dx = x - m[0];
      return [x, clamp(y, m[1] - dx * 0.675, m[1] + dx * 0.4)];
    }
    /** Laras ndangak utawa ndhingkluk menyang titik kuwi sadurunge nembak, lan tetep ing kono nganti sinare entek. */
    aimTick(mv, f) {
      const t = this.tgt; if (!this.wide || !t || t.dead) return super.aimTick(mv, f);
      const s = mv.fire.find((h) => h >= f), last = mv.fire[mv.fire.length - 1], hold = f <= last + 5 + (mv.beam ? 6 * mv.beam + (mv.travel || 4) : 0); let to = 0, k = 0.25;
      if (s != null && s - f <= 9) {
        const m = window.ArcadeRig.solve(this.poseAt(s), this.rootAt(s)), q = this.muzzle(m), b = this.barrel(m), p = this.bead(t, q), d = Math.atan2(p[1] - q[1], p[0] - q[0]) - b;
        to = clamp(this.aimD - Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI, -60, 60); k = 1 / Math.max(1, (s - f) * 0.6);
      } else if (hold) return;
      this.aimD = lerp(this.aimD, to, Math.min(1, k));
    }
    shoot(mv) {
      if (!this.wide) return super.shoot(mv);
      const f = this.tgt && !this.tgt.dead ? this.tgt : null, n0 = this.fx.length; super.shoot(mv); if (!f) return;
      for (let i = n0; i < this.fx.length; i++) {
        const q = this.fx[i]; if (q.k !== 'shot' && q.k !== 'beam') continue;
        [q.x1, q.y1] = this.bead(f, [q.x, q.y]);
        const dx = q.x1 - q.x, dy = q.y1 - q.y, d = Math.hypot(dx, dy); // engine's beam tip extends 6.3*s past x1; trim it so the visible tip stops on the body
        if (d > 1) { const ext = Math.min(d * 0.4, 6.3 * (q.s || 9)); q.x1 -= dx / d * ext; q.y1 -= dy / d * ext; }
      }
    }
    onHit(mv, f) {
      if (!this.on) return super.onHit(mv, f); const near = (q) => !q.dead && Math.abs(q.z - this.z) < (mv.impact ? 300 : 190) + (q.d.boss ? 260 : 0), t = this.tgt, reach = this.kind === 'gun' ? (mv.beam ? 1700 : 0) : mv.impact ? 760 : 620, V = this.foes.filter((q) => (q === t && !q.dead && (this.kind === 'gun' || Math.abs(q.e.x - this.x) < 900 + (q.d.boss ? 500 : 0))) || (q !== t && near(q) && q.e.x > this.x - 60 && q.e.x < this.x + reach));
      if (!V.length) return; const n = this.combo; for (const q of V) { this.combo = n; this.main = q === t; if (q.asleep) this.wake(q); const n0 = this.wide ? this.fx.length : 0; this.with(q, () => super.onHit(q.armor ? { ...mv, lift: false, slam: false, push: q.d.boss ? 0 : mv.push * 0.2 } : mv, f)); if (this.wide) for (let i = n0; i < this.fx.length; i++) { const x = this.fx[i]; x.z = q.z; if (!q.d.boss) x.owner = q; } }
      this.stop = Math.min(this.stop, 9); for (const q of V) if (!q.d.boss) q.frz = this.stop; // sing kena melu mandheg sakcleretan, liyane tetep obah
    }
    /** Dipanggil saka Rig.onHit liwat hooks. */
    wound({ base, big, at }) {
      const f = this.cur; if (!f || f.dead) return; const n = Math.round(base * rnd(0.92, 1.08) * (this.main ? 1 : 0.6) * (this.lone ? 1.1 : 1)); f.hp -= n; f.hurt = 60; this.ui.hit?.({ kind: 'dmg', big: big && this.main, text: Math.round(n * (this.power || 1)).toLocaleString('en'), at });
      if (f.hp > 0) return; f.hp = 0; f.dead = true; f.armor = false; this.kills++; const m = f.culprit ? 4 : 1; this.exp += f.d.exp * m; this.crd += f.d.crd * m;
      if (!this.e.air) { Object.assign(this.e, { down: 0, y: 0, vy: 0 }); this.enemyPlay('dead'); }
      if (f.culprit) this.say('CULPRIT DEFEATED', 'Rewards x4'); if (f.d.boss) { this.over = 1; this.marks = []; for (const q of this.foes) if (!q.dead) { q.hp = 0; q.dead = true; this.with(q, () => this.enemyPlay('dead')); } this.say('STAGE 1 CLEAR', 'Lumora Behemoth defeated'); }
      this.ui.sync?.();
    }

    /** Neng stage awak ora muter nganti lempengane ketok saka pinggir (tipis kaya kertas): luwih saka 40 derajat ditahan alon-alon, paling adoh 58. */
    hands(p) { p = super.hands(p); if (this.on && p.yaw > 40) p.yaw = 40 + 18 * (1 - Math.exp(-(p.yaw - 40) / 18)); return p; }
    /* ---------- mlaku ---------- */
    idlePose() {
      if (!this.on || this.walk < 0.04) { this.iO = this.me.i * 41; const p = super.idlePose(); this.iO = 0; return p; } const G = this.set.guard, k = this.walk, ph = this.opt.step ? Math.floor(this.gait * 14) / 14 : this.gait, gun = this.kind === 'gun', axe = this.kind === 'axe';
      const leg = (u) => { u = ((u % 1) + 1) % 1; if (u < 0.42) { const t = u / 0.42; return { x: lerp(150, -170, t), y: 0, a: t < 0.15 ? -14 * (1 - t / 0.15) : t > 0.6 ? (t - 0.6) * 95 : 0 }; } const t = (u - 0.42) / 0.58, s = t * t * (3 - 2 * t); return { x: lerp(-170, 150, s), y: S(Math.PI * Math.pow(t, 0.8)) * 128, a: lerp(46, -14, s) }; }; // napak -> njejak -> ngangkat -> njangkah
      const n = leg(ph), f = leg(ph + 0.5), up = Math.abs(S((ph - 0.21) * Math.PI * 2)), sw = C(ph * Math.PI * 2);
      const p = { ...G, hx: 12, hy: 74 - up * 20, ry: -up * 16, lean: 24, head: -13, yaw: 30 + sw * -13, hyaw: 32 + sw * 9, nx: n.x, ny: n.y, na: n.a, fx: f.x, fy: f.y, fa: f.a };
      if (gun) Object.assign(p, { nu: 4 + sw * 5, nf: 82 + sw * 4, w: 74 + up * 5 }); else if (axe) Object.assign(p, { nu: G.nu + sw * 5, w: G.w + sw * 4 }); else Object.assign(p, { nu: -34 - sw * 24, nf: -4 - sw * 26, w: -58 - sw * 12, fu: G.fu > 50 ? 16 + sw * 42 : G.fu, ff: G.fu > 50 ? 84 + sw * 30 : G.ff }); // tangan ngayun kosok balen karo sikil
      const q = {}; for (const a in G) q[a] = lerp(G[a], p[a], Math.min(1, k * 1.2)); return this.hands(q);
    }
    stride(mx, mz) {
      const wz = this.wide, bossOn = this.foes.some((q) => q.d.boss && !q.dead);
      if (!this.mv && (!wz || this.tgt || this.me !== this.lead)) for (const h of this.party) if (h !== this.me && !h.dead && !this.lone) {
        const a = this.wx - h.ox - h.dir * h.x, b = this.z - h.z, ax = Math.abs(a), az = Math.abs(b);
        if (wz) { const combat = !!this.tgt; if (combat ? ax < 780 && az < 1150 : ax < 560 && az < 300) { const signX = a ? Math.sign(a) : this.cls === 'technician' ? -1 : this.me.i > h.i ? -1 : 1; if (combat) { mx += signX * (ax < 480 ? 1.05 : 0.85); if (az < 560) mz += (b || h.i - this.i || 1) > 0 ? 0.6 : -0.6; } else mz += (b || h.i - this.i || 1) > 0 ? 0.75 : -0.75; } }
        else if (ax < (!bossOn && this.cls !== 'warrior' && h.cls === 'warrior' ? 560 : 580) && az < (!bossOn && this.cls !== 'warrior' && h.cls === 'warrior' ? 460 : 280)) {
          const signX = a ? Math.sign(a) : (this.cls === 'technician' ? -1 : this.me.i > h.i ? -1 : 1);
          mx += signX * (!bossOn && this.cls === 'technician' && h.cls === 'warrior' ? 1.05 : 0.75); mz += (b || h.i - this.i || 1) > 0 ? 0.55 : -0.55;
        }
      } // keep clear sideways party spacing (prevents Technician parking behind Warrior on left flanks)
      const l = Math.hypot(mx, mz), go = !this.mv && !this.dead && l > 0.12; const was = this.walk > 0.3; this.walk = lerp(this.walk, go ? Math.min(1, l) : 0, 0.22); if (go !== was && go) this.blend = 8; if (!go) { if (this.walk < 0.04) this.walk = 0; else if (!this.mv) this.blend = Math.max(this.blend, 4); return; }
      if (l > 1) { mx /= l; mz /= l; } if (Math.abs(mx) > 0.15) this.face(mx > 0 ? 1 : -1);
      let v = 16.5; if (wz && !this.lone && this.me !== this.lead && !this.tgt) { const ld = this.lead, dx = (ld.ox + ld.dir * ld.x) + (this.me.d.at[0] - ld.d.at[0]) * ld.dir - this.wx, dz = ld.z + (this.me.d.at[1] - ld.d.at[1]) - this.z; v *= clamp(1 + Math.hypot(dx, dz) / 650, 1, 2.1); }
      const w = clamp(this.wx + mx * v, ...this.lim); this.x = this.lx(w); this.z = clamp(this.z + mz * v * (wz ? 1.05 : 0.72), this.hz0, this.zlim[1]); this.stay = this.x;
      const g = this.gait; this.gait += Math.max(Math.abs(mx), 0.75 * Math.abs(mz)) * v * 0.42 / 320; if (Math.floor(g * 2) !== Math.floor(this.gait * 2)) this.dust(this.x - 60, 3, -1);
    }
    /** AUTO: marani, milih combo, nangkis, ngadoh saka tandha abang. */
    brain() {
      if (this.over || this.dead) return [0, 0]; if (this.ask) return this.lone ? [0, 0] : this.march();
      const gun = this.kind === 'gun', m = this.marks.find((q) => q.t > 12 && Math.hypot(this.wx - q.x, this.z - q.z) < q.r + 50);
      if (m) { const k = 'dg' + this.me.i; m[k] ??= Math.random() < 0.62; if (m[k] && !this.mv) { const a = this.wx - m.x || -1, b = this.z - m.z; return [Math.sign(a) || -1, Math.abs(b) > 40 ? Math.sign(b) * 0.6 : 0]; } }
      if (gun && this.wide) { // AUTO ora oleh suwe tanpa nembak: 2 detik tanpa tembakan = ngadhep mungsuh sing paling cedhak lan nembak, ing ngendi wae ngadege
        const h = this.me; h.dry = this.mv?.fire ? 0 : (h.dry || 0) + 1;
        if (h.dry > 120 && !this.mv) { const q = this.live.sort((a, b) => Math.abs(a.e.x - this.x) - Math.abs(b.e.x - this.x))[0], ax = q && Math.abs(q.e.x - this.x); if (q && ax < 1700) { h.dry = 0; this.aimAt(q); if (q.e.x < this.x) this.face(-this.dir); this.combine(1, ax); return [0, 0]; } }
      }
      if (gun && this.wide && !this.mv) { // Boss: juru bedhil ora ngadeg ing siji titik; sawise nembak pindhah papan, ngadoh utawa nyedhak
        const h = this.me, bo = this.foes.find((q) => q.d.boss && !q.dead && !q.asleep); if (bo && h.shot && !(h.rove > 0)) { h.shot = 0; if (Math.random() < 0.65) { const way = this.fx2w(bo.e.x) < this.wx ? 1 : -1; h.rove = 34 + Math.random() * 40 | 0; h.rx = clamp(this.fx2w(bo.e.x) + way * rnd(760, 1300), this.lim[0] + 60, this.lim[1] - 60); h.rz = rnd(this.hz0 + 20, this.zlim[1] - 20); } }
        if (bo && h.rove > 0) { h.rove--; const dx = h.rx - this.wx, dz = h.rz - this.z; if (Math.abs(dx) > 40 || Math.abs(dz) > 30) return [clamp(dx / 90, -1, 1) * this.dir, clamp(dz / 70, -1, 1)]; h.rove = 0; }
      } else if (gun && this.mv?.fire) this.me.shot = 1;
      if (this.mv || this.wait-- > 0) return [0, 0];
      const L = this.live.sort((a, b) => this.want(a) - this.want(b)), f = L[0]; if (!f && this.me !== this.lead) return this.march(); if (!f) return this.wave >= WAVES.length - 1 && this.lock ? [0, 0] : [1, clamp((this.zBase - this.z) / 200, -0.5, 0.5) * (this.foes.some((q) => q.skip && Math.abs(q.e.x - this.x) < 1500) ? 0 : 1) + (this.foes.some((q) => q.skip && Math.abs(q.e.x - this.x) < 1500) && this.z > this.hz0 - 70 ? -0.6 : 0)];
      const wz = this.wide, zGoal = wz ? clamp(f.z + this.lane(f), this.hz0 + 20, this.zlim[1] - 20) : f.z + this.lane(f);
      const dx = f.e.x - this.x, dz = zGoal - this.z, ax = Math.abs(dx), reach = f.d.boss ? (this.cls === 'ranger' ? 1480 : this.cls === 'technician' ? 1290 : 1120) : wz ? (this.cls === 'ranger' ? 1420 : this.cls === 'technician' ? 1080 : 680) : (this.cls === 'ranger' ? 1220 : this.cls === 'technician' ? 980 : 700), need = f.d.boss ? 420 : 100;
      const thr = this.foes.find((q) => q.e.clip === 'atk' && !q.d.boss && q.e.t < 14 && Math.abs(q.e.x - this.x) < q.reach + 200 && Math.abs(q.z - this.z) < (this.wide ? 260 : 170)); const sk = 'seen' + this.me.i; if (thr && !thr[sk]) { thr[sk] = 1; if (Math.random() < 0.4) { this.face(thr.e.x < this.x ? -this.dir : this.dir); this.play('sGuard'); return [0, 0]; } } else if (!thr) for (const q of this.foes) q[sk] = 0;
      const mate = !gun && !f.d.boss && this.party.find((h) => h.i < this.me.i && !h.dead && h.tgt === f && h.d.cls !== 'ranger' && (h.ox + h.dir * h.x < this.fx2w(f.e.x)) === this.wx < this.fx2w(f.e.x)); // kanca wis ngentekake sisih iki: mubeng, ngepung saka sisih liyane
      if (mate && ax < 900 && (this.me.fl = (this.me.fl || 0) + 1) < 70) return [Math.sign(dx) * this.dir, Math.abs(f.z - this.z) < (this.wide ? 300 : 190) ? (this.z >= f.z && this.z < this.zlim[1] - 20 ? 0.7 : -0.7) : 0]; if (!mate) this.me.fl = 0;
      const flee = -Math.sign(dx) * this.dir, stuck = wz && (flee < 0 ? this.wx < this.lim[0] + 30 : this.wx > this.lim[1] - 30); if (wz && ax < (this.me.fear || 0)) this.me.run = (this.me.run || 0) + 1; // mundur ana watese: mentok tembok utawa wis suwe = mandheg lan nyerang
      const back = stuck || this.me.run > 45 ? 0 : wz && !f.d.boss && this.cls !== 'warrior' ? reach - 360 : 260; this.me.fear = wz && !f.d.boss && this.cls !== 'warrior' ? reach - 360 : 260;
      if (ax > reach || Math.abs(dz) > need || ax < back) return [ax > reach ? Math.sign(dx) * this.dir : ax < back ? -Math.sign(dx) * this.dir * (wz ? 0.85 : 0.4) : 0, Math.abs(dz) > need * 0.6 ? clamp(dz / 120, -1, 1) : 0];
      // Technician picks an unobstructed visible spot BEFORE firing (never slides during attack animation)
      if (!f.d.boss && this.cls === 'technician') {
        const war = this.party.find((h) => h.cls === 'warrior' && !h.dead);
        if (war) {
          const wX = war.ox + war.dir * war.x, tX = this.wx, fX = this.fx2w(f.e.x);
          const sameX = Math.abs(tX - wX) < 420;
          const blocking = Math.abs(wX - tX) < 520 && Math.abs(war.z - this.z) < (this.wide ? 520 : 420) && ((tX < wX && wX < fX) || (fX < wX && wX < tX));
          if (sameX || blocking) {
            const awayX = (tX <= fX ? -1 : 1) * this.dir;
            const zGoal = clamp(war.z + 320, this.hz0 + 40, this.zlim[1] - 20);
            const zStep = Math.abs(zGoal - this.z) > 60 ? Math.sign(zGoal - this.z) * 0.85 : 0;
            return [awayX * 0.9, zStep];
          }
        }
      }
      if (wz) { this.me.run = 0; if (dx < 0 && !this.mv) this.face(-this.dir); }
      this.combine(L.filter((q) => Math.abs(q.e.x - this.x) < 1000 && Math.abs(q.z - this.z) < (this.wide ? 420 : 280)).length, ax); return [0, 0];
    }
    /** Jalur dhewe-dhewe yen ngroyok siji mungsuh (boss / Culprit), dadi awake ora tumpuk. */
    lane(f) { const boss = f.d.boss, n = this.party.some((h) => h !== this.me && !h.dead && h.tgt === f); if (this.wide) { if (boss) return this.cls === 'warrior' ? -380 : this.cls === 'ranger' ? -220 : -60; return n ? this.me.d.lane * 0.95 : this.cls === 'ranger' ? 60 : this.cls === 'technician' ? 340 : -110; } const o = boss ? -150 : 0; return o + (n || boss ? (this.me.d.lane - (boss ? 60 : 0)) * (boss ? 1.25 : 0.95) : (this.cls === 'ranger' ? 40 : this.cls === 'technician' ? 240 : -30)); }
    /** Mlaku baris ngetutake sing mimpin. */
    march() {
      const l = this.lead.dead ? this.up[0] : this.lead; if (!l || l === this.me) return [0, 0]; const a = this.me.d.at, b = l.d.at, X = l.ox + l.dir * l.x + (a[0] - b[0]) * l.dir, Z = clamp(l.z + (a[1] - b[1]), this.hz0 + 20, this.zlim[1] - 40), dx = X - this.wx, dz = Z - this.z;
      if (Math.abs(dx) < 70 && Math.abs(dz) < 50) { if (!this.mv && l.walk < 0.05) this.face(l.dir); return [0, 0]; } const mz = this.wide ? 1 : 0.8; return [clamp(dx / 160, -1, 1), clamp(dz / 150, -mz, mz)];
    }
    combine(n, ax = 600) {
      const gun = this.kind === 'gun', pick = (a) => a[Math.random() * a.length | 0], g = this.spc = (this.spc || 0) + 1, M = this.set.moves;
      const L = gun ? (ax < 480 ? [['back', 'side'], ['special']] : g % 4 === 0 ? [['heavy']] : [['light', 'side', 'diag'], ['medium', 'side', 'diag'], ['light', 'light', 'heavy']]) : n > 2 && g % 2 === 0 ? [['special'], ['side', 'back', 'diag', 'heavy']] : [['side', 'back', 'diag'], ['light', 'side', 'back', 'heavy'], ['medium', 'side', 'back', 'diag', 'heavy']];
      const q = pick(L).filter((k) => M[k]); this.play(q[0]); this.queue = q.slice(1); this.wait = 10 + Math.random() * 16 | 0;
    }
    /** Tombol manual: pencet serang bola-bali = combo nyambung. */
    press(name) {
      this.take(this.lead); if (this.dead || this.over) return false; const h = this.me;
      if (name !== 'attack') { if (name !== 'guard' && this.cool(name) > 0) return false; h.skill = name === 'guard' ? null : name; this.queue = []; this.play(name === 'guard' ? 'sGuard' : name); return true; } this.manual(); // skills and dodge work inside AUTO too, only attack / moving takes over
      const seq = this.kind === 'gun' ? ['light', 'side', 'medium', 'diag'] : ['light', 'side', 'back', 'medium', 'diag']; if (this.T - (this.cl || -999) > 80) this.ci = 0; this.cl = this.T; if (this.next) return; this.play(seq[this.ci++ % seq.length]);
    }
    /** Cooldown left of a skill of the led hero, 1 = just used, 0 = ready. */
    cool(name, h = this.lead) { const t = h.cds?.[name]; return t == null ? 0 : Math.max(0, 1 - (this.T - t) / SKILLS[name]); }
    left(name) { return Math.round(this.cool(name) * SKILLS[name]); }
    /** Potion: 45% HP for whoever is active now. */
    drink() { this.pots--; this.hp = Math.min(this.max, this.hp + this.max * 0.45); this.spark(this.x, -300, [0.35, 1, 0.5], 0.9); this.ui.sync?.(); }
    potion() { this.take(this.lead); if (this.dead || this.over || this.pots < 1 || this.hp >= this.max) return false; this.drink(); return true; }
    manual() { if (this.auto) { this.auto = false; this.queue = []; this.ui.sync?.(); } }

    /* ---------- siji frame ---------- */
    tick() {
      if (!this.on) return super.tick(); this.T++; this.quiet = true;
      if (this.wide) { // boss: batasi jero barisan alon-alon ben jagoan ora ndhelik neng mburi lengen boss
        const bossOn = WAVES[this.wave]?.boss || this.foes.some((f) => f.d.boss && !f.gone), zt = bossOn ? WBOSSZ : WZ1, d = zt - this.zlim[1];
        this.zlim[1] = clamp(this.zlim[1] + clamp(d, -8, 8), WBOSSZ, WZ1);
        if (this.zlim[1] < WZ1) for (const h of this.party) if (h.z > this.zlim[1]) h.z = Math.max(this.zlim[1], h.z - 8);
      }
      for (const h of this.party) { this.take(h); this.heroTick(); }
      // mungsuh: saben siji ngadhepi mangsane dhewe
      for (const f of [...this.foes]) {
        if (f.frz > 0) { f.frz--; continue; } this.take(this.prey(f)); const s = this.stop; this.foeBody(f); if (f.hurt) f.hurt--; this.foeMind(f); f.en.def.act?.(this, f); this.stop = s;
        if (this.lock && !f.asleep) f.e.x = this.lx(clamp(this.fx2w(f.e.x), this.lock - 1400, this.lock + 1400)); // ora oleh metu saka gelanggang
      }
      if (this.foes.some((f) => f.gone)) { this.foes = this.foes.filter((f) => !f.gone); for (const h of this.party) if (h.tgt?.gone) { this.take(h); this.aimAt(null); } }
      this.markTick(); this.take(this.lead.dead ? this.up[0] || this.lead : this.lead); this.flow(); this.leafTick();
      for (const h of this.party) if (!h.dead) { this.take(h); if (this.hp < this.max * 0.35 && this.pots > 0) this.drink(); if (this.calm > 150) this.hp = Math.min(this.max, this.hp + this.max * 0.0009); }
      this.quiet = false; this.take(this.lead); this.camera();
      if (this.wipe && ++this.wipe === 190) { const { exp, crd, kills } = this, s = WAVES[Math.max(0, this.wave)].sub; this.jump(s); Object.assign(this, { exp, crd, kills }); this.ui.sync?.(); return; }
      if (this.over && ++this.over === 170) this.ui.done?.();
    }
    /** Siji jagoan, siji frame. */
    heroTick() {
      const stop = this.stop > 0, S0 = this.set.moves.sFall; if (this.tgt && !this.foes.includes(this.tgt)) this.aimAt(null);
      if (this.dead) { // nglumah nganti wektune, terus tangi karo getih separo
        const lie = S0.knock[3] - 1; if (this.dead > 1) { if (!this.wipe || this.dead > 2) this.dead--; if (this.mv === S0 && this.f >= lie) { this.fx = this.fx.filter((q) => ++q.age < q.life); this.trail = []; this.ghosts = []; this.shake *= 0.86; this.cape(); return; } }
        if (this.dead === 1 && this.wipe) return; if (this.dead === 1 && (!this.mv || this.f >= lie)) { this.dead = 0; this.hp = this.max * 0.5; this.spark(this.x, -160, [0.35, 1, 0.5], 1.1); this.say(this.me.nick + ' REVIVED', ''); this.ui.sync?.(); }
      }
      if (!stop) {
        const [kx, kz] = this.stick, k = this.key, me = this.me === this.lead, ux = clamp((k.r ? 1 : 0) - (k.l ? 1 : 0) + kx, -1, 1), uz = clamp((k.u ? 1 : 0) - (k.d ? 1 : 0) + kz, -1, 1); if (me && (ux || uz) && this.auto) this.manual();
        const [mx, mz] = this.lone ? [ux, uz] : this.brain(); if (!this.mv && this.tgt?.dead) this.aimAt(null); this.stride(mx, mz);
        if (this.mv && this.mv.gap != null && this.tgt && !this.tgt.dead) { const tz = this.wide ? clamp(this.tgt.z + (this.lone ? (this.tgt.d.boss ? -150 : -14) : this.lane(this.tgt)), this.hz0, this.zlim[1]) : this.tgt.z + (this.lone ? (this.tgt.d.boss ? -150 : -14) : this.lane(this.tgt)), d = tz - this.z; if (Math.abs(d) < (this.wide ? 560 : 460)) this.z = clamp(this.z + d * 0.09, this.hz0, this.zlim[1]); } // nyerang: jalur dhewe nyelaras karo sasaran
        if (!this.mv && !this.e.air && !this.e.down) this.shift(this.e.x - FOE);
        if (this.queue.length && this.mv && !this.next && this.mv.gap != null && this.f >= this.mv.hit[0]) { if (this.tgt && !this.tgt.dead) this.play(this.queue.shift()); else this.queue = []; }
      }
      super.tick(); if (!stop) this.calm++;
    }
    /** Alur stage: gelombang, dalan ditutup nganti grombolane entek. */
    flow() {
      const w = WAVES[this.wave + 1]; if (this.lock && !this.over && !this.ask && this.more.length && this.live.length <= (WAVES[this.wave].culprit ? 1 : 3) && (this.tmr = (this.tmr || 0) + 1) > 40) { this.tmr = 0; for (const [k, x, z] of this.more.shift()) this.spawn(k, this.lock + x, z); this.say('REINFORCEMENTS!', 'More enemies incoming'); }
      if (this.lock && !this.over && !this.live.length && !this.ask && !this.more.length) { this.lock = null; if (this.wave < WAVES.length - 1) { const n = WAVES[this.wave + 1]; if (n.sub !== WAVES[this.wave].sub) { for (const h of this.party) { if (h.dead) h.dead = 1; else h.hp = Math.min(h.max, h.hp + h.max * 0.4); } this.pots = Math.min(6, this.pots + 2); this.say(`STAGE 1-${WAVES[this.wave].sub} CLEAR`, n.boss ? 'On to the Behemoth »' : `On to 1-${n.sub} »`); } else this.say('GO »', n.culprit ? 'Culprit ahead' : ''); } }
      if (this.over || !w || this.lock || this.ask || this.wx < w.x - 500) return; this.wave++; this.lock = w.x; this.more = [...(w.more || [])]; this.tmr = 0; this.foes = this.foes.filter((f) => !f.skip || Math.abs(f.e.x - this.x) < 2600);
      for (const [k, x, z, tag] of w.foes) this.spawn(k, w.x + x, z, tag); if (w.boss) this.say('LUMORA BEHEMOTH', 'Watch the red marks on the ground');
      if (w.culprit) { const f = this.foes[this.foes.length - 1], strong = this.party.reduce((a, h) => a + h.hp / h.max, 0) > 1.7 && this.pots > 0; f.tip = strong; this.ask = f; if (!this.auto) { this.ui.ask?.(f, strong, 0); } else { this.ui.ask?.(f, strong, this.policy); this.askT = 260; } }
      this.ui.sync?.();
    }
    askTick() { if (!this.ask || !this.auto) return; if (--this.askT <= 0) this.answer(this.policy === 'fight' || (this.policy === 'strong' && this.ask.tip) ? 'fight' : 'skip'); }

    /* ---------- kamera & proyeksi ---------- */
    camera() {
      if (!this.on) return super.camera(); if (this.quiet) return; const c = this.sc, mv = this.mv, act = mv && mv.gap != null, t = this.tgt && !this.tgt.dead ? this.fx2w(this.tgt.e.x) : null, boss = this.foes.find((f) => f.d.boss && !f.gone), cul = this.foes.some((f) => f.culprit && !f.skip && !f.dead);
      let x = this.wx + (t != null ? clamp(t - this.wx, -1100, 1100) * 0.42 : this.dir * 330), z = act ? 1 + (Math.max(mv.zoom, 0.97) - 1) * 0.7 : 1; if (boss) { z = (boss.wide ? 0.465 : 0.51) * (act ? 1.03 : 1); x = lerp(x, this.fx2w(boss.e.x) - (boss.way || -1) * 420, 0.8); } else if (cul) z *= 0.92; const dr = this.foes.find((f) => f.drama); if (dr && !boss) { x = lerp(x, this.fx2w(dr.e.x), 0.45); z *= 1 + 0.2 * dr.drama; } if (this.up.length) { // kabeh jagoan + mungsuh sing cedhak kudu katon
        const near = !boss && this.camNear || 0, X = this.up.map((h) => h.ox + h.dir * h.x), m = X.reduce((a, b) => a + b, 0) / X.length, F = boss ? [] : this.live.map((f) => this.fx2w(f.e.x)).filter((v) => near ? X.some((x) => Math.abs(v - x) < 800) : Math.abs(v - m) < 1500), a = Math.min(...X, ...F), b = Math.max(...X, ...F); if (!boss) { const w = near ? clamp(VIEW / ((b - a) * this.depths()[1] + 760), 0.8, Math.min(near, this.fitZ())) : clamp(VIEW / (b - a + 1080), 0.62, 1); z = Math.min(near ? z * near : z, w) * (dr ? 1.05 : 1); x = lerp((a + b) / 2, m, near ? 0 : 0.35) + (near && F.length ? 70 : 0) + (F.length || this.lock ? 0 : 260 * this.dir); if (dr) x = lerp(x, this.fx2w(dr.e.x), 0.35); } else x = lerp(m, this.fx2w(boss.e.x) - (boss.way || -1) * 420, 0.8);
      }
      if (this.lock && !boss) x = clamp(x, this.lock - 620, this.lock + 620);
      const phLand = window.innerWidth > window.innerHeight && window.innerHeight < 500; if (phLand) { const q = this.proj(this.z), K = 2 / VIEW * z; if (q > 0 && K > 0) x = this.wx + 0.22 / (q * K); } // HP landscape: hero ing 40% saka kiwa
      c.h = lerp(c.h ?? this.horBase, !boss && this.camNear && this.up.length ? this.nearH(c.z) : boss ? -0.86 + this.camh * 2 / VIEW * ASP * c.z : this.horBase, 0.05); // boss: kamera mudhun, dadi boss-e ketok njenggarang
      c.x = lerp(c.x, x, phLand ? 0.35 : act ? 0.075 : 0.055); c.z = lerp(c.z, z * (this.stop && act ? 1.025 : 1), this.stop ? 0.2 : 0.05); this.roll = 0;
      if (this.wide) { const tz = boss ? clamp((boss.z ?? 700) - 700, 0, this.zlim[1] - 700) : clamp((this.z - WFSTART) * WFOLLOW, 0, this.zlim[1] - 600); this.cz = lerp(this.cz, tz, 0.06); } else this.cz = 0;
    }
    /** Kamera cedhak: jero-cetheke (proj) kabeh jagoan lan mungsuh sing kudu katon. */
    depths() { let lo = 9, hi = 0; const put = (z) => { const p = this.proj(z); lo = Math.min(lo, p); hi = Math.max(hi, p); }; for (const h of this.up) put(h.z); for (const f of this.live) { const v = this.fx2w(f.e.x); if (this.up.some((h) => Math.abs(v - h.ox - h.dir * h.x) < 800)) put(f.z); } return [lo, hi]; }
    /** Zoom paling gedhe sing isih ngemot sikil paling ngarep lan sirah paling mburi. */
    fitZ() { const [lo, hi] = this.depths(), u = 2 / VIEW * ASP; return 1.78 / (this.camh * u * (hi - lo) + 720 * u * lo); }
    /** Dhuwure cakrawala: tlapak jagoan ing sangisore tengah layar, sing paling ngarep ora metu saka layar. */
    nearH(z) { const U = this.up, p = U.reduce((a, h) => a + this.proj(h.z), 0) / U.length, g = this.camh * 2 / VIEW * ASP * z; return Math.max(-0.62 + g * p, -0.86 + g * this.depths()[1]); }
    proj(z) { return this.wide ? FOCAL / Math.max(300, FOCAL + z - this.cz) : FOCAL / (FOCAL + z); }
    get K() { return 2 / VIEW * this.sc.z; }
    ground(X, z) { const q = this.proj(z), a = 2 / VIEW * ASP; return [(X - this.view0) * q * this.K, this.hor - this.camh * q * this.K / (2 / VIEW) * a]; } // titik lemah -> layar (-1..1)
    /** Kamera kanggo siji petarung: titik ax neng lemah tiba persis neng (X, z). m = 1 yen dikaca. */
    lens(ax, X, z, size, m) { const [nx, ny] = this.ground(X, z), k = this.cam.z = this.sc.z * this.proj(z) * size, u = 2 / VIEW * k; this.mir = m; this.cam.x = ax - nx * (m ? -1 : 1) / u; this.cam.y = ny / (u * ASP); return [nx, ny, u]; }
    screen(x, y) { if (!this.on) return super.screen(x, y); this.view0 = this.sc.x; this.hor = this.sc.h ?? this.horBase; const f = this.cur, z = f ? f.z : this.z, [nx, ny] = this.ground(this.fx2w(x), z), u = this.K * this.proj(this.wide ? z : this.z) * ASP * (f ? Math.max(0.6, Math.min(1.5, f.size)) : 1), w = this.cv.clientWidth; return [(nx + 1) / 2 * w, (1 - clamp(ny - y * u, -0.8, 0.8)) / 2 * w / ASP]; }

    /** Titik ndhuwur sirah jagoan neng layar (-1..1), kanggo label jenenge. */
    head(h) { const [nx, ny] = this.ground(h.ox + h.dir * (h.x + (h.pose.hx || 0) * 0.6), h.z), k = this.K * this.proj(h.z) * (TALL[h.cls] || 220) / 220; return [nx, ny + ((h.dead ? 330 : 715) - Math.min(0, h.pose.ry || 0)) * k * ASP]; }

    /* ---------- gambar ---------- */
    quad(x0, y0, x1, y1, uv, col) { const [a, b, c, d] = uv; this.tris([x0, y0, a, d, ...col, x1, y0, c, d, ...col, x0, y1, a, b, ...col, x1, y1, c, b, ...col], true); }
    bb(mode, tex, fog = 0) { const gl = this.gl, P = this.Q.bb, d = 1 - this.dark * 0.72; gl.useProgram(P.p); gl.uniform1i(P.u.mode, mode); gl.uniform1f(P.u.time, this.idle / 60); gl.uniform4f(P.u.fog, FOG[0] * d, FOG[1] * d, FOG[2] * d, fog); gl.uniform2f(P.u.calm, 0, 0); if (tex) gl.bindTexture(gl.TEXTURE_2D, this.texture(tex)); }
    /** Alas kalem; amount = 1 yen barange pas ing mburi sirah jagoan (kristal ijo lan godhong gedhe). */
    hush(P, base = 0, amount = 0) { const c = this.forest || NONE; this.gl.uniform2f(P.u.calm, c[0] && 1 - (1 - c[0] * (1 - this.dark * 0.8)) * (1 - base) * (1 - 0.55 * amount), c[1] && 1 - (1 - c[1]) * (1 - base) * (1 - 0.6 * amount)); }
    behind(nx) { if (!this.forest) return 0; let a = 0; for (const h of this.party) if (!h.dead) a = Math.max(a, 1 - clamp((Math.abs(nx - this.ground(h.ox + h.dir * h.x, h.z)[0]) - 0.09) / 0.16, 0, 1)); return a * a * (3 - 2 * a); }
    card(q) {
      const A = q.k === 't' ? this.atlas.trees[q.i] : this.atlas.plants[q.i], [nx, ny] = this.ground(q.x, q.z), k = this.K * this.proj(q.z), h = q.h * k * ASP, w = q.h * A.ar * k / 2; if (nx + w < -1.05 || nx - w > 1.05) return;
      const fz = this.wide ? q.z - this.cz : q.z, fog = this.wide ? clamp((q.z - 2380) / 850, 0, 0.62) : DEPTH2 ? clamp((fz - 670) / 1600, 0, fz > 900 ? 0.72 : 0.64) : clamp((fz - 800) / 2100, 0, 0.72), t = (this.wide ? (q.near ? 0.34 : 0.86 - 0.16 * clamp((q.z - 2400) / 800, 0, 1)) : (q.near ? 0.2 : fz > 1000 ? (DEPTH2 ? 0.70 : 0.88) : (DEPTH2 ? 0.76 : 0.8))) * (1 - this.dark * 0.72), [a, b, c, d] = A.uv, sink = h * (A.sink || 0.03); this.bb(0, q.k === 't' ? this.trees : this.plants, fog); this.hush(this.Q.bb, 0, q.k === 't' || q.near ? 0 : 0.6 * this.behind(nx)); const u = q.flip ? [c, b, a, d] : [a, b, c, d]; const tn = this._tint; tn[0] = t; tn[1] = t; tn[2] = t * (q.near ? 1.15 : this.wide ? 1.05 : DEPTH2 && fz > 900 ? 1.04 : 1); tn[3] = 1;
      if (q.k === 't') return this.quad(nx - w, ny - sink, nx + w, ny - sink + h, u, tn); // suket: pucuke goyang keno angin
      const s = S(this.idle * 0.035 + q.x * 0.01) * w * 0.05; this.tris([nx - w, ny - sink, u[0], u[3], ...tn, nx + w, ny - sink, u[2], u[3], ...tn, nx - w + s, ny - sink + h, u[0], u[1], ...tn, nx + w + s, ny - sink + h, u[2], u[1], ...tn], true);
    }
    blob(X, z, rx, a) { const [nx, ny] = this.ground(X, z), k = this.K * this.proj(z); this.cam.x = 0; this.cam.y = 0; this.cam.z = 1; this.mir = 0; const u = VIEW / 2; this.disc(nx * u, -ny * u / ASP, rx * k * u, rx * k * u * 0.27, [0.01, 0.03, 0.04], a * (1 - this.dark * 0.6)); }
    solid3(q) {
      const [nx, ny] = this.ground(q.x, q.z), k = this.K * this.proj(q.z); if (Math.abs(nx) > 1 + 420 * k) return; const gl = this.gl, P = this.Q.solid, m = this.meshes[q.i]; this.blob(q.x + 40, q.z - 20, q.glow ? 150 : ([260, 180, 360, 110][q.i] || 160), 0.7);
      gl.useProgram(P.p); gl.uniform4f(P.u.cam, this.view0, this.K, this.hor, 0); gl.uniform2f(P.u.kh, this.K * ASP, 0); gl.uniform3f(P.u.at, q.x, q.y || 0, q.z); gl.uniform1f(P.u.ch, this.camh); gl.uniform1f(P.u.cz, this.cz); gl.uniform3f(P.u.fog, ...FOG); gl.uniform1f(P.u.time, this.idle / 60); gl.uniform1f(P.u.dark, this.dark); gl.uniform1f(P.u.wide, this.wide ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, this.groundTex); const hid = q.glow ? this.behind(nx) : 0; if (q.spike) gl.uniform2f(P.u.calm, 0, 0); else this.hush(P, q.glow ? 0.3 : 0, hid);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.bindVertexArray(m.v); gl.drawArrays(gl.TRIANGLES, 0, m.n); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      if (q.glow) { this.bb(1); const r = 330 * k, a = (0.2 + 0.06 * S(this.idle * 0.04 + q.x)) * (this.forest ? 0.45 * (1 - hid) : 1); this.quad(nx - r, ny - r * 0.5, nx + r, ny + r * ASP + r * 0.6, [-1, -1, 1, 1], [0.2, 1, 0.5, a]); }
    }
    /** Siji petarung: bayangan tiba neng lemah, terus awake. Digambar mung neng kothake dhewe ben entheng. */
    actor(ax, X, z, size, m, wide, high, y, draw) {
      const [nx, ny, u] = this.lens(ax, X, z, size, m), gl = this.gl, W = this.W, H = this.H, x0 = nx - wide * u, x1 = nx + wide * u, y0 = ny - 150 * u * ASP, y1 = ny + high * u * ASP; if (x1 < -1 || x0 > 1) return;
      const box = [clamp(Math.floor((x0 + 1) / 2 * W), 0, W), clamp(Math.floor((y0 + 1) / 2 * H), 0, H), clamp(Math.ceil((x1 + 1) / 2 * W), 0, W), clamp(Math.ceil((y1 + 1) / 2 * H), 0, H)], sc = (i = 0) => { gl.enable(gl.SCISSOR_TEST); gl.scissor(box[0] + i, box[1] + i, Math.max(0, box[2] - box[0] - 2 * i), Math.max(0, box[3] - box[1] - 2 * i)); }; // i: garis tinta ora oleh maca njaban kothak (isih ana sisa petarung liyane)
      this.cast = (alpha, ink) => { if (!ink) return sc(8); gl.disable(gl.SCISSOR_TEST); const P = this.P.copy, a = box[0] / W * 2 - 1, b = box[1] / H * 2 - 1, c = box[2] / W * 2 - 1, d = box[3] / H * 2 - 1, at = (px, py) => { const h = py - ny; return [px + Math.max(-0.02, h) * 0.34, -(ny - h * 0.2), (px + 1) / 2, (py + 1) / 2, 1, 1, 1, 1]; };
        gl.useProgram(P.p); gl.uniform4f(P.u.cam, 0, 0, 1, 1); gl.uniform2f(P.u.rol, 1, 0); gl.uniform1f(P.u.sh, 0.42 * alpha * (1 - this.dark * 0.7)); gl.bindTexture(gl.TEXTURE_2D, this.fboTex); const fy = Math.max(b, ny - 0.01); this.tris([...at(a, fy), ...at(c, fy), ...at(a, d), ...at(c, d)], true); sc(8); };
      this.box = sc; sc(); draw(u); this.cast = null; gl.disable(gl.SCISSOR_TEST);
    }
    layer(draw, o) { if (this.on && this.cast) this.box(); super.layer(draw, o); }
    drawFoe(f, flip = 1, a = 1) {
      const mv = f.mv; if (flip === 1 && a === 1 && mv?.n === 'turn' && Math.abs(mv.t - 26) < 5) { this.drawFoe(f, 1, 0.9999); return this.drawFoe(f, -1, mv.t < 26 ? (mv.t - 21) / 10 : (31 - mv.t) / 10); } // malik: rai ngarep loro dilebur
      const e = f.e, fl = (f.face ?? 1) * flip, m = (this.dir * fl < 0) ? 1 : 0, jx = f.frz ? (f.frz % 2 ? 9 : -9) : 0, X = this.fx2w(e.x) - (f.way || -1) * (f.d.off || 0), t = clamp((e.pose.tum || 0) / 85, 0, 1); this.blob(X, f.z, (190 + 80 * t) * f.size * (1 + Math.min(0, e.y) / 1400), 0.75 * f.fade); let after = null;
      this.actor(e.x, X, f.z, f.size, m, f.en.def.solve ? 760 : 620, f.d.boss ? 700 : (f.en.def.high || 760) - e.y - Math.min(0, e.pose.py || 0) - Math.min(0, e.pose.drop || 0), 0, () => {
        const gl = this.gl, q = EN.solve(f.en, e.pose, e.x + jx, e.y, this.idle + f.ph), n = f.en.layers.length;
        this.layer(() => { const u = this.use(this.P.tex); gl.uniform4f(u.flash, 1, 1, 1, e.flash > 2 ? (f.d.boss ? 0.16 : f.culprit ? 0.45 : 0.8) : 0); for (const l of f.en.layers) { if (l.show && !l.show(e.pose)) continue; const T0 = l.skins?.[f.lid] || l.tex, s = l.shade || 1, g = l.grid || [14, 14]; if (n > 2) this.shadow(l.tex, q.maps[l.id], g[0], g[1], 0.45); this.mesh(T0, q.maps[l.id], g[0], g[1], [s, s, s, 1], false, l.lit ?? (n > 2 ? 0.6 : 0.3)); } }, { ink: f.d.boss ? 0.45 : 1, rim: f.d.boss ? [0.15, 0.21, 0.15] : f.culprit ? [0.75, 0.16, 0.12] : [0.42, 0.46, 0.34], alpha: (e.pose.al ?? 1) * f.fade * a });
        if (f.en.def.fx) after = q.J;
      });
      if (after && a > 0.5) f.en.def.fx(this, f, after, m, (e.pose.al ?? 1) * f.fade);
      if (!f.dead && !f.d.boss && (f.hurt || f.culprit) && !this.ui?.foeLabels) { const [nx, ny] = this.ground(X, f.z), k = this.K * this.proj(f.z) * f.size, y = ny + 610 * k * ASP - Math.min(0, e.y + (e.pose.py || 0) + Math.min(0, e.pose.drop || 0)) * k * ASP, w = 150 * k, h = 0.008; this.bb(4); this.quad(nx - w - 0.003, y - 0.005, nx + w + 0.003, y + h + 0.005, [0, 0, 1, 1], [0, 0, 0, 0.7]); this.quad(nx - w, y, nx - w + 2 * w * f.hp / f.max, y + h, [0, 0, 1, 1], f.culprit ? [1, 0.25, 0.2, 1] : [0.95, 0.72, 0.2, 1]); }
    }
    /** Screen-space anchor above a non-boss enemy for crisp DOM nameplate + HP bar. */
    foeHead(f) { const e = f.e, X = this.fx2w(e.x) - (f.way || -1) * (f.d.off || 0), [nx, ny] = this.ground(X, f.z), k = this.K * this.proj(f.z) * f.size; return [nx, ny + 635 * k * ASP - Math.min(0, e.y + (e.pose.py || 0) + Math.min(0, e.pose.drop || 0)) * k * ASP]; }
    drawHero() {
      const X = this.wx, g = this.gradeRgb || [1, 0.7, 0.2], m = this.dir < 0 ? 1 : 0, gl = this.gl, k = 1 + this.pose.ry / 700; this.blob(X + this.dir * this.pose.hx * 0.5, this.z, 230 * k * this.hs, 0.8);
      this.actor(this.x, X, this.z, this.hs, m, 980, 1050, 0, () => {
        for (const q of this.ghosts) this.layer(() => this.hero(q.p, q.x, null), { solid: [...g, 1], alpha: (1 - q.age / 14) * 0.42, ink: 0 });
        const glow = (a) => { if (!this.glow) return; const u = this.use(this.P.tex); gl.uniform4f(u.flash, 0, 0, 0, 0); gl.uniform1f(u.sh, 0); gl.uniform1f(u.lit, 0); gl.blendFunc(gl.ONE, gl.ONE); this.mesh(this.glow, window.ArcadeRig.solve(this.pose, this.x).weapon, 1, 1, [a, a, a, 1]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }, p = 0.75 + 0.25 * S(this.idle * 0.12);
        glow(0.8 * p); this.layer(() => this.hero(this.pose, this.x, this.chain), { rim: [0.5, 0.52, 0.46] }); glow(0.1 * p);
      });
    }
    /** Gempa: kabeh layar njondhil, ing boss kamerane adoh dadi kudu gedhe. p = ukuran neng donya. */
    jolt(p) { const o = this.rum, now = o && o.T <= this.T ? o.p * Math.exp(-(this.T - o.T) / 15) : 0; if (p * CALM > now) this.rum = { p: p * CALM, T: this.T }; }
    get quakeAt() { const o = this.rum; if (!o) return [0, 0]; const t = this.T - o.T, a = o.p * Math.exp(-t / 15); if (t < 0 || a < 0.8) { this.rum = null; return [0, 0]; } return [S(t * 1.75) * a * 0.75, C(t * 1.45) * a]; }
    render() {
      if (!this.on) return super.render(); if (!this.ready) return; const [qx, qy] = this.quakeAt, gl = this.gl, L0 = this.lead, dk = L0.dark, r = Math.max(...this.party.map((h) => h.shake * (h.stop ? 1.7 : 1))); L0.dark = Math.max(...this.party.map((h) => h.dark)); const d = 1 - this.dark * 0.72;
      this.view0 = this.sc.x + S(this.idle * 2.3) * r + qx; this.hor = (this.sc.h ?? this.horBase) + C(this.idle * 1.9) * r / VIEW * 2 + qy * this.sc.z / VIEW * 2 * ASP; gl.viewport(0, 0, this.W, this.H); gl.clearColor(...FOG, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // 1. langit alas: alon banget obahe, dikaca ben ora ketok sambungane
      { const h = 1.75, w = h * this.far.width / this.far.height / ASP * 1.12, p = this.view0 * 0.00006 + qx * 0.00022, i0 = Math.floor((p - 1) / (2 * w)); this.bb(0, this.far); this.hush(this.Q.bb); const sc = this._skyCol; sc[0] = (DEPTH2 ? 0.82 : 1) * d; sc[1] = (DEPTH2 ? 0.87 : 1) * d; sc[2] = (DEPTH2 ? 0.89 : 1) * d; sc[3] = 1; for (let i = i0; i < i0 + 4; i++) { const x = i * 2 * w - p; this.quad(x, 1.02 - h, x + 2 * w + 0.002, 1.02, i & 1 ? this._skyUvB : this._skyUvA, sc); } }
      // 2. lemah 3D
      { const P = this.Q.floor, u = P.u; gl.useProgram(P.p); gl.uniform4f(u.cam, this.view0, this.K, this.hor, this.camh * this.K * ASP); gl.uniform3f(u.fog, ...FOG); gl.uniform1f(u.time, this.idle / 60); gl.uniform1f(u.dark, this.dark); gl.uniform1f(u.farDim, DEPTH2 ? 1 : 0); gl.uniform1f(u.cz, this.cz); gl.uniform1f(u.wide, this.wide ? 1 : 0); this.hush(P); const a = this._mk; a.fill(0); let mi = 0; for (let m0 = 0; m0 < this.marks.length && mi < 12; m0++) { const mk = this.marks[m0]; if (mk.t > 0 && !mk.hide) { const o = mi * 4; a[o] = mk.x; a[o + 1] = mk.z; a[o + 2] = mk.r; a[o + 3] = clamp(mk.t / mk.T, 0, 1); mi++; } } gl.uniform4fv(u.mk, a); gl.bindTexture(gl.TEXTURE_2D, this.groundTex); const top = this.ground(0, this.cz + 2650)[1]; this.tris([-1, -1, -1, -1, 1, 1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 1, -1, top, -1, top, 1, 1, 1, 1, 1, top, 1, top, 1, 1, 1, 1], true);
        const e = d * (1 - (this.forest?.[0] || 0) * (1 - this.dark * 0.8)), fr = FOG[0] * e, fg = FOG[1] * e, fb = FOG[2] * e, ft = this._fogTris; this.bb(4);
        ft[0] = -1; ft[1] = top - 0.16; ft[2] = 0; ft[3] = 0; ft[4] = fr; ft[5] = fg; ft[6] = fb; ft[7] = 0; ft[8] = 1; ft[9] = top - 0.16; ft[10] = 0; ft[11] = 0; ft[12] = fr; ft[13] = fg; ft[14] = fb; ft[15] = 0; ft[16] = -1; ft[17] = top + 0.03; ft[18] = 0; ft[19] = 0; ft[20] = fr; ft[21] = fg; ft[22] = fb; ft[23] = 0.85; ft[24] = 1; ft[25] = top + 0.03; ft[26] = 0; ft[27] = 0; ft[28] = fr; ft[29] = fg; ft[30] = fb; ft[31] = 0.85; this.tris(ft, true);
        ft[1] = top + 0.03; ft[7] = 0.85; ft[9] = top + 0.03; ft[15] = 0.85; ft[17] = top + 0.4; ft[23] = 0; ft[25] = top + 0.4; ft[31] = 0; this.tris(ft, true); } // pedhut nutup sambungan lemah & langit
      // 3. kabeh barang diurutke saka sing paling adoh (reused render list to avoid per-frame GC)
      const L = this._renderList; L.length = 0;
      for (let fi = 0; fi < this.foes.length; fi++) { const f = this.foes[fi]; L.push({ z: f.z - (f.e.clip === 'atk' && !f.d.boss ? 30 : 0), f, h: null, r: null }); if (f.roots) for (let ri = 0; ri < f.roots.length; ri++) { const q = f.roots[ri]; L.push({ z: q.z, f: null, h: null, r: { i: 7, x: q.x, z: q.z, y: -330 * (1 - Math.min(1, q.t / 5)) - 330 * clamp((q.t - 28) / 16, 0, 1), spike: 1 } }); } }
      for (let hi = 0; hi < this.party.length; hi++) { const h = this.party[hi]; L.push({ z: h.z, f: null, h, r: null }); }
      L.sort((a, b) => b.z - a.z);
      let i = 0; const D = this.decor, reach = 2900;
      const until = (z) => { for (; i < D.length && D[i].z >= z; i++) { const q = D[i]; if (Math.abs(q.x - this.view0) > (reach + q.z * 1.4) / Math.min(1, this.sc.z) || (q.near && this.near === false)) continue; if (q.k === 'm') this.solid3(q); else { if (q.k === 't') this.blob(q.x, q.z, 420, 0.5); this.card(q); } } };
      for (const f of this.foes) if (f.roots) for (let ri = f.roots.length - 1; ri >= 0; ri--) if (++f.roots[ri].t > 44) f.roots.splice(ri, 1);
      let ray = false; for (let li = 0; li < L.length; li++) { const a = L[li]; until(a.z); if (!ray) { ray = true; this.rays(this.forest ? 0.3 : 0.5); } if (a.h) this.as(a.h, () => this.drawHero()); else if (a.r) this.solid3(a.r); else this.drawFoe(a.f); }
      for (const h of this.party) this.as(h, () => { const m0 = this.dir < 0 ? 1 : 0; this.lens(this.x, this.wx, this.z, this.hs, m0); if (h.__drawn3d !== this.T) this.drawTrail(this.gradeRgb || [1, 0.7, 0.2]); if (!this.wide) return this.drawFx(false); const orig = this.fx, zs = new Map(); let plain = null; for (const q of orig) { const k = q.owner || q.z; if (k == null) { (plain ||= []).push(q); continue; } let g = zs.get(k); if (!g) zs.set(k, g = []); g.push(q); } if (!zs.size) return this.drawFx(false); if (plain) { h.fx = plain; this.drawFx(false); } for (const [k, g] of zs) { h.fx = g; if (typeof k === 'object') { const e = k.e, X = this.fx2w(e.x) - (k.way || -1) * (k.d.off || 0), sy = (k.k === 'puff' ? 540 : k.k === 'imp' ? 600 : (k.en.def.high || 760)) / 680, mF = this.dir * (k.face ?? 1) < 0 ? 1 : 0; for (const q of g) { q._x = q.x; q._y = q.y; q.x = e.x + (q.x - e.x) * sy; q.y = q.y * sy; } this.lens(e.x, X, k.z, k.size, mF); this.drawFx(false); for (const q of g) { q.x = q._x; q.y = q._y; delete q._x; delete q._y; } } else { this.lens(this.x, this.wx, k, this.hs, m0); this.drawFx(false); } } h.fx = orig; this.lens(this.x, this.wx, this.z, this.hs, m0); }); this.mir = 0; this.drawLeaves();
      until(-1e9); this.rays(this.forest ? 0.16 : 0.32);
      const maxMotes = this.gfx === 'low' ? 10 : this.gfx === 'medium' ? 24 : this.motes.length;
      const mc = this._moteCol, muv = this._moteUv;
      this.bb(1); for (let mi = 0; mi < maxMotes; mi++) { const [x, y, s, p] = this.motes[mi], t = this.idle / 60, a = (0.5 + 0.5 * S(t * 1.3 + p * 3)) * 0.5 * s, px = ((((x + 1 - this.view0 * 0.0003 * s + S(t * 0.3 + p) * 0.05) % 2.2) + 2.2) % 2.2) - 1.1, py = y + S(t * 0.5 + p) * 0.05, q = 0.012 * s; mc[0] = p > 3 ? 1 : 0.35; mc[1] = p > 3 ? 0.85 : 1; mc[2] = p > 3 ? 0.45 : 0.6; mc[3] = a; this.quad(px - q, py - q * ASP, px + q, py + q * ASP, muv, mc); }
      this.bb(3); this.quad(-1, -1, 1, 1, [-1, -1, 1, 1], [0.01, 0.03, 0.04, 0.62 + this.dark * 0.2]); L0.dark = dk;
    }
    /** Godhong mabur & gelombang (gerengan utawa gebrugan). v(i) = [vx, vy, vz]. */
    leaf(X, z, y, n, v) { const cap = this.gfx === 'low' ? 18 : this.gfx === 'medium' ? 45 : 90; for (let i = 0; i < n && this.leaves.length < cap; i++) { const [vx, vy, vz] = v(i); this.leaves.push({ X, z, y, vx, vy, vz, r: Math.random() * 6.28, w: rnd(-0.3, 0.3), s: rnd(20, 40), t: 0, T: rnd(45, 85), g: Math.random() }); } }
    leafTick() {
      for (const q of this.leaves) { q.t++; q.X += q.vx; q.y += q.vy; q.z += q.vz; q.vx = q.vx * 0.95 + S(q.t * 0.15 + q.r) * 0.35; q.vz *= 0.94; q.vy = q.vy * 0.93 - 0.55; q.r += q.w; if (q.y < 6) { q.y = 6; q.vx *= 0.6; q.w *= 0.7; } }
      for (const q of this.gusts) q.t++; for (const q of this.slashes) q.t++; this.slashes = this.slashes.filter((q) => q.t < 13); this.leaves = this.leaves.filter((q) => q.t < q.T); this.gusts = this.gusts.filter((q) => q.t < 26);
    }
    drawLeaves() {
      const d = 1 - this.dark * 0.6, k1 = (z) => this.K * this.proj(z);
      if (this.gusts.length) { this.bb(4); for (const q of this.gusts) { if (q.t < 0) continue; const [nx, ny] = this.ground(q.X, q.z), k = k1(q.z), u = q.t / 26, a = (1 - u) ** 1.5 * 0.85, v = [], N = 30, r = (q.d ? 90 + 460 * u : 140 + 620 * Math.sqrt(u)) * q.s * k, th = Math.min(r * 0.45, (q.d ? 40 : 60) * (1 - u * 0.6) * q.s * k);
        for (let i = 0; i <= N; i++) { const g = q.d ? lerp(-0.72, 0.72, i / N) : i / N * 6.2832, e = q.d ? S(Math.PI * i / N) : 1, cx = nx + (q.d ? q.d * -60 * k * q.s : 0), cy = ny + q.y * k * ASP, sy = q.d ? 1 : 0.34, dx = C(g) * (q.d || 1), dy = S(g) * sy * ASP; v.push(cx + dx * r, cy + dy * r, 0, 0, 0.75, 1, 0.7, a * e, cx + dx * (r - th), cy + dy * (r - th), 0, 0, 0.35, 0.95, 0.45, 0); } this.tris(v, true); } }
      if (this.slashes.length) { this.bb(4); for (const q of this.slashes) { const [nx, ny] = this.ground(q.X, q.z), k = k1(q.z) * q.s, u = q.t / 13, on = clamp(q.t / 3, 0, 1), a = (1 - u) ** 1.3, N = 18; for (let j = 0; j < 3; j++) { const v = [], R = 330 - j * 46, off = (j - 1) * 40; // telung gurat cakar
        for (let i = 0; i <= N; i++) { const t = i / N * on, g = lerp(-1.15, 0.95, t), w = S(Math.PI * i / N) ** 0.8 * (26 - j * 4) * (1 - u * 0.7), P = (r) => [nx + q.d * (C(g) * r - 190 + off) * k, ny + (q.y - S(g) * r * (q.flip ? -1 : 1) * 0.92) * k / q.s * ASP * q.s]; const o = P(R + w), n = P(R - w); v.push(...o, 0, 0, 0.95, 1, 0.85, a, ...n, 0, 0, 0.2, 0.95, 0.45, a * 0.15); } this.tris(v, true); } } }
      if (!this.leaves.length) return; this.bb(0, this.leafTex ||= leafArt());
      const v = []; for (const q of this.leaves) { const [nx, ny] = this.ground(q.X, q.z), k = k1(q.z), s = q.s * k * Math.min(1, (q.T - q.t) / 14), c = C(q.r) * s, e = S(q.r) * s, f = 0.45 + 0.55 * Math.abs(S(q.t * 0.17 + q.g * 6)), cy = ny + q.y * k * ASP, col = [(0.75 + q.g * 0.5) * d, d, (0.7 + q.g * 0.2) * d, 1], P = (a, b, tu, tv) => [nx + a * c - b * f * e, cy + (a * e + b * f * c) * ASP, tu, tv, ...col], A = P(-1, -0.5, 0, 1), B = P(1, -0.5, 1, 1), D = P(-1, 0.5, 0, 0), E = P(1, 0.5, 1, 0); v.push(...A, ...B, ...D, ...B, ...E, ...D); } this.tris(v);
    }
    rays(a) { this.bb(2); a *= 1 - this.dark; const c = [1, 0.9, 0.62, a * 0.42], p = this.view0 * 0.00022; for (let i = 0; i < 4; i++) { const x = ((((i * 0.62 - p) % 2.5) + 2.5) % 2.5) - 1.5, w = 0.18 + (i % 3) * 0.09; this.tris([x, 1, 0, 0, ...c, x + w, 1, 1, 0, ...c, x + 0.75, -0.75, 0, 1, ...c, x + 0.75 + w * 1.7, -0.75, 1, 1, ...c], true); } }
  }
  for (const k of KEYS) Object.defineProperty(Stage.prototype, k, { get() { return this.me?.[k]; }, set(v) { (this.me ||= {})[k] = v; }, configurable: true });
  window.ArcadeStage = { PARTY, Stage, WAVES, SUBS, CUL, END, T };
})();
