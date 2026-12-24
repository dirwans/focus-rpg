/* KUTHA ARCTRON — mesin: jagoan mlaku bebas (klik / joystick / tombol), kamera ngetutake X lan Z, gedhong 3D.
 * Turunan Stage (stage.js). Wong-wonge (jagoan, NPC, warga) kabeh 3D lan digambar dening hud-preview/city/city-mecha.js; ing kene mung papan lan lakune. */
(function () {
  const { Rig } = window.ArcadeRig, { Stage } = window.ArcadeStage, M = window.ArcadeCityMap, B = window.ArcadeCityBuild, BASE = (window.ARCADE_BASE || '') + '/assets/';
  const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const CYCLE = 483, RUNLEN = window.ArcadeRig.RUNLEN; // adohe siji puteran langkah mlaku (rong langkah), cocog karo WALK neng engine.js
  const VIEW = 2900, ASP = 16 / 9, FOCAL = 2400, CAMS = { low: { h: 1750, zoom: 0.86, feet: -0.44 }, high: { h: 2750, zoom: 0.76, feet: -0.52 } }, DEEP = 1000, FOG = [0.135, 0.075, 0.06], FAR = 6500; // DEEP = adohe jagoan saka bidang ngarep, CAMS = dhuwure kamera, zoom, lan papan telapak neng layar
  const LX = M.X0 - 512, LZ = M.Z0 - 1536, LG = 64, LW = 220, LH = 128;
  const HUES = [[1, 0.42, 0.1], [0.1, 0.8, 0.95], [1, 0.14, 0.09], [1, 0.78, 0.5], [0.85, 0.35, 1], [0.25, 1, 0.5]], v3 = (a) => `vec3(${a.map((q) => q.toFixed(3)).join()})`;

  /* ---------- shader ---------- */
  const PASS = `#version 300 es
in vec2 p; in vec2 t; in vec4 c; out vec2 v; out vec4 k; void main(){ gl_Position=vec4(p,0.,1.); v=t; k=c; }`;
  const LIB = `float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
uniform sampler2D lm; vec3 lamp(vec2 w){ return texture(lm,(w-vec2(${LX}.,${LZ}.))/vec2(${LW * LG}.,${LH * LG}.)).rgb*2.; }
const vec3 FOG=${v3(FOG)}; float haze(float z){ return smoothstep(1500.,6000.,z)*.86; }`;
  /* Lemah: lempengan logam teles. Saben piksel diitung bali menyang titik donya, dadi perspektife pas karo gedhonge. */
  const FS_FLOOR = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D s, logo; uniform vec4 cam; uniform float cz, time; uniform vec4 mk; uniform vec4 pool[9]; uniform vec3 pcol[9]; out vec4 o; ${LIB}
float line(float d, float w, float a){ return smoothstep(w+a,w,abs(d)); }
void main(){ float q=(cam.z-v.y)/cam.w; if(q<.15) discard; float z=${FOCAL}./q-${FOCAL}.; vec2 w=vec2(v.x/(q*cam.y)+cam.x,z+cz); float aa=max(fwidth(w.x),1.)*1.2, az=max(fwidth(w.y),1.)*1.2;
 vec2 g=w/vec2(460.,300.); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=(fract(g)-.5)*vec2(460.,300.); float r=h(id);
 vec3 t=texture(s,(r<.5?w.xy:w.yx)/900.+r).rgb; float l=dot(t,vec3(.4,.4,.2)), far=smoothstep(3200.,900.,z);
 vec3 c=vec3(.135,.137,.152)*(.72+.5*r)*(.55+1.5*l);
 float sx=smoothstep(222.-aa,228.,abs(f.x)), sz=smoothstep(142.-az,148.,abs(f.y)), seam=max(sx,sz)*far; c*=1.-.78*seam; c+=vec3(.05,.052,.06)*(smoothstep(214.-aa,219.,abs(f.x))*(1.-sx)+smoothstep(134.-az,139.,abs(f.y))*(1.-sz))*far;
 vec2 b=abs(f)-vec2(202.,122.); c+=vec3(.07)*smoothstep(9.,5.,length(b))*far;
 float grime=n(w/310.)*.6+n(w/90.)*.4; c*=.62+.7*grime;
 vec3 L=lamp(w); for(int i=0;i<9;i++){ float e=length((w-pool[i].xy)*vec2(1.,1.1))/max(pool[i].z,1.); L+=pcol[i]*pool[i].w*(.9*smoothstep(1.,.72,e)+.6*max(0.,1.-e)); } vec3 up=lamp(w+vec2(0.,420.)); float wet=smoothstep(.5,.72,n(w/520.+3.)*.7+n(w/140.)*.3)*(1.-seam);
 vec2 d=w-vec2(${M.CORE.x}.,${M.CORE.z}.); float R=length(d*vec2(1.,1.)), glow=0.; vec3 gc=${v3(HUES[0])};
 if(R<1050.){ c=mix(c,vec3(.075,.075,.085)*(.6+.9*l),.75); float a=atan(d.y,d.x); glow+=line(R-980.,7.,aa*2.)+.7*line(R-930.,3.,aa*2.)*step(.35,fract(a*7.64))+.8*line(R-560.,5.,aa*2.); float tick=step(.86,fract(a*9.549))*smoothstep(770.,775.,R)*smoothstep(900.,895.,R); glow+=tick*.55; }
 float road=min(abs(abs(w.y-4180.)-300.),abs(abs(w.y-1900.)-300.)); float open=smoothstep(1010.,1080.,R); float dash=step(.12,fract(w.x/460.)); glow+=line(road,5.,az*1.6)*dash*open*.8;
 float ax=abs(abs(w.x-${M.CORE.x}.)-520.); glow+=line(ax,5.,aa*1.6)*step(.1,fract(w.y/300.))*open*.8;
 vec2 e=(w-vec2(${M.CORE.x}.,1250.))/vec2(760.,560.)+.5; if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){ float m=texture(logo,vec2(e.x,1.-e.y)).a; c=mix(c,vec3(.30,.085,.03)*(.5+l),m*.7); glow+=m*.13; }
 float hz=smoothstep(30.,20.,abs(w.y-4925.)); c=mix(c,mix(vec3(.02),vec3(.62,.30,.04),step(.5,fract((w.x+w.y)/90.)))*(.5+l),hz*.8);
 c*=.95+2.1*L+.5*up*wet; c+=up*up*wet*.16+L*.018; float sp=pow(max(0.,1.-abs(fract(g.y*.5+r)-.5)*2.),6.); c+=L*wet*sp*.05;
 c+=gc*glow*(.8+.2*sin(time*1.6-w.x*.004));
 if(mk.z>0.){ float y=length(w-mk.xy), a=mk.w; c+=vec3(1.,.62,.2)*(line(y-mk.z*(.45+.55*a),7.,aa*2.)*(1.-a)+.35*smoothstep(46.,0.,y)*(1.-a)); }
 c=mix(c,FOG,haze(z)); o=vec4(c,1.); }`;
  const VS_3D = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; uniform vec4 cam; uniform vec3 at, sc; uniform vec2 ro; uniform float cz, kh, ch; out vec3 P, W, N, K;
void main(){ vec3 a=p*sc, m=n*sc; a.xz=vec2(a.x*ro.x-a.z*ro.y,a.x*ro.y+a.z*ro.x); m.xz=vec2(m.x*ro.x-m.z*ro.y,m.x*ro.y+m.z*ro.x); vec3 w=a+at; float z=w.z-cz, q=(${FOCAL}.+z)/${FOCAL}.; gl_Position=vec4((w.x-cam.x)*cam.y,cam.z*q-(ch-w.y)*kh,((z+2300.)/5000.-1.)*q,q); P=p+at*.37; W=w; N=m; K=c; }`;
  const FS_3D = `#version 300 es
precision highp float; in vec3 P, W, N, K; uniform sampler2D s; uniform vec4 cam; uniform float cz, time, al, ch; out vec4 o; ${LIB}
const vec3 HU[6]=vec3[6](${HUES.map(v3).join()});
void main(){ if(W.y<-1.) discard; vec3 m=normalize(N), E=normalize(vec3(cam.x-W.x,ch-W.y,cz-${FOCAL}.-W.z)); float z=W.z-cz; vec3 c, hu=HU[int(K.y+.5)];
 if(K.x>.5&&K.x<1.5){ float p=.86+.14*sin(time*2.+W.x*.01+W.y*.006); vec3 q=abs(m); float g=.5+.5*sin(W.y*.021+(W.x+W.z)*.006-.9), t=dot(texture(s,(q.z>q.x?vec2(P.x,-P.y):vec2(P.z,-P.y))/420.).rgb,vec3(.34,.4,.26)), d=.5+.5*dot(m,normalize(vec3(-.55,.62,-.56))), fr=pow(1.-abs(dot(m,E)),2.);
  float seg=smoothstep(.0,.16,abs(fract((q.z>q.x?W.x:W.z)/58.)-.5))*smoothstep(.0,.10,abs(fract(W.y/74.)-.5)); vec3 deep=hu*hu*.16+hu*.05;
  c=mix(deep,hu*.82,smoothstep(.05,1.,g*.6+d*.4))*p*(.55+1.9*t)*(.55+.45*seg); c+=mix(hu,vec3(1.,.97,.92),.45)*(.30*g*g*g*seg+.30*fr); c*=.55+.5*K.z; o=vec4(mix(c,FOG,haze(z)*.45),1.)*al; return; }
 if(K.x>2.5){ float fr=pow(1.-abs(dot(m,E)),1.6), d=dot(m,normalize(vec3(-.5,.7,-.5))); c=mix(vec3(.02,.26,.34),vec3(.18,.85,.95),smoothstep(-.6,1.,d))*(1.05+.2*sin(time*2.4))+vec3(.5,1.,1.)*(fr*.7+pow(max(d,0.),14.)*.8); o=vec4(c,1.)*al; return; }
 vec3 b=abs(m); b=pow(b,vec3(3.)); b/=b.x+b.y+b.z; float S=K.x<.5?1150.:620.; vec3 t=texture(s,vec2(P.z,-P.y)/S).rgb*b.x+texture(s,P.xz/S).rgb*b.y+texture(s,vec2(P.x,-P.y)/S).rgb*b.z; float l=dot(t,vec3(.34,.4,.26));
 c=(K.x<.5?vec3(.27,.265,.285):vec3(.14,.14,.158))*(.34+2.5*l); float em=K.x<.5?smoothstep(.16,.42,t.r-t.b*1.25)*b.z:0.;
 float key=max(dot(m,normalize(vec3(-.55,.62,-.56))),0.), low=exp(-W.y/520.); vec3 L=lamp(W.xz+m.xz*150.+vec2(0.,-110.));
 vec3 A=mix(vec3(.20,.17,.19),vec3(.42,.36,.40),m.y*.5+.5); c*=A*1.7+vec3(1.10,.94,.84)*key*1.25+L*(.25+1.25*low)*(.55+.45*max(-m.z,0.));
 vec3 H=normalize(normalize(vec3(-.55,.62,-.56))+E); c+=(vec3(.85,.72,.62)*key+L*.35)*pow(max(dot(m,H),0.),24.)*.32*(.4+l*1.6); c+=vec3(.55,.20,.08)*pow(1.-max(dot(m,E),0.),3.)*.16;
 c*=mix(.5,1.,clamp(W.y/110.,0.,1.)); c+=t*vec3(1.35,.62,.25)*em*1.5;
 o=vec4(mix(c,FOG,haze(z)*(.75+.25*exp(-W.y/900.))),1.)*al; }`;
  /* mode 0 gambar, 1 cahya bunder, 2 asep, 3 pinggir layar peteng, 5 hologram, 6 gapura energi, 7 sorot munggah */
  const FS_CARD = `#version 300 es
precision highp float; in vec2 v; in vec4 k; uniform sampler2D s; uniform int mode; uniform float fog, time; out vec4 o; const vec3 FOG=${v3(FOG)};
void main(){ if(mode==0){ vec4 c=texture(s,v); c.rgb=mix(c.rgb*k.rgb,FOG*c.a,fog); o=c*k.a; return; }
 if(mode==5){ vec4 c=texture(s,v+vec2(.004*step(.985,sin(time*3.+v.y*24.)),0.)); float a=c.a*k.a*(.80+.20*sin(v.y*260.-time*7.))*(.93+.07*sin(time*17.)); o=vec4(c.rgb*k.rgb*a/max(c.a,.001)*c.a,a*.55); return; }
 float a=k.a; vec3 c=k.rgb; if(mode==1){ a*=pow(max(0.,1.-length(v)),2.2); o=vec4(c*a,0.); return; }
 if(mode==2){ a*=smoothstep(1.,.1,length(v)); o=vec4(c*a,a); return; }
 if(mode==6){ vec2 q=v*vec2(1.,1.4); float r=length(q), g=atan(q.y,q.x), w=sin(g*3.+r*9.-time*2.6)*.5+.5, y=sin(g*5.-r*14.+time*1.7)*.5+.5; a*=(.22+.5*w*y+.5*smoothstep(.5,0.,r))*smoothstep(1.,.86,max(abs(v.x),abs(v.y))); o=vec4(c*a+vec3(1.,.7,.5)*a*a*.4,a*.35); return; }
 if(mode==7){ a*=pow(1.-v.y,1.5)*smoothstep(1.,.0,abs(v.x)); o=vec4(c*a,0.); return; }
 a*=smoothstep(.55,1.5,length(v*vec2(.92,.86))); o=vec4(c*a,a); }`;

  const loadImg = async (src) => { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('image not found: ' + src)); im.src = src; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const css = (h, a = 1) => `rgba(${HUES[h].map((v) => Math.round(v * 255)).join()},${a})`;
  const ICON = { sword: 'M14.5 17.5L3 6M17.5 14.5L6 3M19 19v-4M19 19h-4', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', potion: 'M10 2v6.5L6 14c-1.1 2.2 0 4 2 4h8c2 0 3.1-1.8 2-4l-4-5.5V2', pick: 'M14.5 2L22 9.5M16.5 5.5L11 11M3 21l8-8', spark: 'M12 2l1.5 4.5L18 8l-4.5 1.5L12 14l-1.5-4.5L6 8l4.5-1.5L12 2zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z', hammer: 'M6 6l4 4M12 8l8 8-4 4-8-8 4-4z', box: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', scroll: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h6', coin: 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 7v10M9 9.5h4.5a1.8 1.8 0 010 3.6H9.5h5', castle: 'M3 21h18v-9l-9-7-9 7zM9.5 21v-5h5v5', gem: 'M6 3h12l4 6-10 12L2 9zM2 9h20M9 9l3 12 3-12', medal: 'M8 2l4 7 4-7M12 9a6 6 0 100 12 6 6 0 000-12z', mail: 'M3 5h18v14H3zM3 6l9 7 9-7' };
  /** Papan jeneng neon. */
  function sign(tag, hue, icon) {
    const [c, x] = canvas(640, 150); x.font = 'italic 800 62px Oxanium, "Segoe UI", sans-serif'; const pad = icon ? 104 : 36, w = Math.min(632, x.measureText(tag).width + pad + 44), k = Math.min(1, (632 - pad - 44) / x.measureText(tag).width), l = (640 - w) / 2;
    x.beginPath(); x.moveTo(l + 26, 12); x.lineTo(l + w, 12); x.lineTo(l + w, 112); x.lineTo(l + w - 26, 138); x.lineTo(l, 138); x.lineTo(l, 38); x.closePath(); x.fillStyle = 'rgba(9,8,11,.9)'; x.fill(); x.lineWidth = 5; x.strokeStyle = css(hue); x.shadowColor = css(hue); x.shadowBlur = 16; x.stroke();
    x.fillStyle = '#fff4ea'; x.shadowBlur = 20; x.textBaseline = 'middle'; x.save(); x.translate(l + pad, 78); x.scale(k, 1); x.fillText(tag, 0, 0); x.fillText(tag, 0, 0); x.restore();
    if (icon) { x.save(); x.translate(l + 28, 42); x.scale(2.8, 2.8); x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = css(hue); x.stroke(new Path2D(ICON[icon])); x.restore(); } return c;
  }
  /** Langit: kabut pabrik oranye lan siluet menara mesin, telung lapis. */
  function sky() {
    const R = M.seeded(9), [a, x] = canvas(1024, 512), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#08080d'); g.addColorStop(0.45, '#1c1013'); g.addColorStop(0.8, '#4a2013'); g.addColorStop(1, '#6b2f16'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 40; i++) { const y = 120 + R() * 380, r = 80 + R() * 190, X = R() * 1024, q = x.createRadialGradient(X, y, 0, X, y, r); q.addColorStop(0, `rgba(${R() < 0.5 ? '150,64,28' : '30,16,20'},.16)`); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 1024, 512); }
    const layer = (seed, tone, top, n, win) => { const Q = M.seeded(seed), [c, y] = canvas(2048, 512); for (let i = 0; i < n; i++) { const w = 50 + Q() * 120, h = top * (0.45 + Q() * 0.55), X = (i + Q() * 0.6) / n * 2048 - 40, k = w * (0.12 + Q() * 0.2); y.fillStyle = tone; y.beginPath(); y.moveTo(X, 512); y.lineTo(X, 512 - h * 0.7); y.lineTo(X + k, 512 - h * 0.82); y.lineTo(X + k, 512 - h); y.lineTo(X + w - k * 1.4, 512 - h); y.lineTo(X + w - k, 512 - h * 0.86); y.lineTo(X + w, 512 - h * 0.74); y.lineTo(X + w, 512); y.fill(); y.fillRect(X + w * 0.45, 512 - h - 40 * Q() - 12, 3, 60); if (Q() < 0.45) { y.beginPath(); y.moveTo(X + k, 512 - h); y.lineTo(X - 8, 512 - h - 50); y.lineTo(X + k + 14, 512 - h); y.fill(); }
        for (let j = 0; j < win; j++) { y.fillStyle = Q() < 0.82 ? `rgba(255,${120 + Q() * 70 | 0},50,${0.25 + Q() * 0.6})` : 'rgba(60,220,240,.7)'; y.fillRect(X + 6 + Q() * (w - 14), 512 - h * (0.05 + Q() * 0.65), 2 + Q() * 7, 2); } if (Q() < 0.5) { y.fillStyle = 'rgba(255,90,30,.55)'; y.fillRect(X + w * 0.2, 512 - h * 0.66, 2.5, h * 0.4); } } return c; };
    return [a, layer(5, '#2b1512', 330, 26, 16), layer(8, '#170d0f', 250, 20, 34)];
  }

  class City extends Stage {
    constructor(cv, ui = {}) {
      super(cv, ui); const gl = this.gl; this.mag = 1; this.look('low', true); this.near = null; this.way = []; this.goal = null; this.mark = [0, 0, 0, 1]; this.fps = 60;
      const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } if (vs === PASS) ['p', 't', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); gl.useProgram(p); const u = new Proxy({}, { get: (o, n) => o[n] ??= gl.getUniformLocation(p, n) }); gl.uniform1i(u.lm, 2); gl.uniform1i(u.logo, 3); return { p, u }; };
      this.Z = { floor: prog(PASS, FS_FLOOR), mesh: prog(VS_3D, FS_3D), card: prog(PASS, FS_CARD) };
    }
    /** Kamera: 'low' = biyasa, 'high' = luwih dhuwur. now = langsung, tanpa alus. */
    look(k, now) { const c = this.view3 = CAMS[k] || CAMS.low; this.zoom = c.zoom; if (now) { this.camh = c.h; this.feet = c.feet; } }
    async load() {
      const gl = this.gl, [panel, logo] = await Promise.all([loadImg(BASE + 'arctron/arctron_panel_bg.webp'), loadImg(BASE + 'arctron/arctron_logo_512.webp'), document.fonts?.load('800 62px Oxanium').catch(() => {})]);
      const t = this.panel = this.texture(panel), ext = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      const [small, lx] = canvas(512, 512); lx.drawImage(logo, 0, 0, 512, 512); this.logoTex = this.texture(small); this.lampTex = this.bakeLight(); this.sky = sky(); 
      const mesh = (a) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); return { v, n: a.length / 9 }; };
      const memo = {}, get = (k, f) => memo[k] ||= mesh(f()), D = this.things = [], add = (m, q, z = q.z, o = {}) => D.push({ m, x: q.x, z: q.z, key: z, w: 200, ...o });
      for (const q of M.OBJ) {
        if (q.k === 'hall') add(get('h' + q.i, () => B.hall(q.place, q.i + 1)), q, M.HALL + 40, { w: q.place.w + 120, place: q.place });
        else if (q.k === 'stall') add(get('s' + q.hue, () => B.stall(q.hue)), q, q.z, { w: 390, hide: 1, place: q.place });
        else if (q.k === 'post') add(get('p' + q.hue, () => B.post(q.hue)), q, q.z, { w: 180, hide: 1, place: q.place });
        else if (q.k === 'core') { add(get('core', B.core), q, q.z, { w: 480, hide: 1, core: 1 }); add(get('rings', B.rings), q, q.z - 1, { w: 300, hide: 1, spin: 0.006 }); }
        else if (q.k === 'arch') { add(get('archp', B.archp), { x: q.x, z: q.z + 520 }); add(get('archp', B.archp), { x: q.x, z: q.z - 520 }, q.z - 520, { hide: 1 }); add(get('archb', B.archb), { x: q.x, z: q.z + 520 }, q.z + 519); }
        else if (q.k === 'gap') add(get('g' + q.i, () => B.gap(q.i)), q, M.HALL + 260, { w: 340 }); else if (q.k === 'crates') add(get('c' + q.i, () => B.crates(q.i)), q, q.z, { sx: q.flip ? -1 : 1 });
        else if (q.k === 'wall') add(get('wall', B.wall), q, q.z + 340, { w: 420, sx: q.side }); else add(get(q.k, B[q.k]), q, q.k === 'vent' ? q.z + 120 : q.z, { w: 300 });
      }
      D.sort((a, b) => b.key - a.key); for (const p of M.PLACES) p.sign = sign(p.tag, p.hue, p.icon);
      this.ready = true; this.start(); await this.ui.wear?.(this); this.ui.ready?.(); await this.people(); this.ui.full?.(); // mlebu dhisik, NPC nyusul siji-siji
    }
    bakeLight() {
      const gl = this.gl, A = this.lmap = new Uint8Array(LW * LH * 4); for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const x = LX + i * LG, z = LZ + j * LG, c = [0.17, 0.13, 0.14]; for (const [lx, lz, r, h, a] of M.LIGHTS) { const d = Math.hypot(x - lx, (z - lz) * 1.1) / r; if (d < 1) { const k = a * (1 - d) ** 1.7; for (let q = 0; q < 3; q++) c[q] += h[q] * k; } } for (let q = 0; q < 3; q++) A[(j * LW + i) * 4 + q] = Math.min(255, c[q] * 127); A[(j * LW + i) * 4 + 3] = 255; }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LW, LH, 0, gl.RGBA, gl.UNSIGNED_BYTE, A); this.params(gl.LINEAR); return t;
    }
    lampAt(x, z) { const i = clamp(Math.round((x - LX) / LG), 0, LW - 1), j = clamp(Math.round((z - LZ) / LG), 0, LH - 1), o = (j * LW + i) * 4; return [0, 1, 2].map((q) => this.lmap[o + q] / 127); }



    /* ---------- wiwit & kendhali ---------- */
    start() {
      Object.assign(this, { on: true, auto: false, foes: [], cur: null, wave: -1, lock: null, more: [], marks: [], leaves: [], gusts: [], slashes: [], over: 0, wipe: 0, ask: null, T: 0, rum: null, puffs: [], vx: 0, vz: 0, stuck: 0 });
      this.me = this.lead; this.reset(); Object.assign(this, { tgt: null, enemy: null, dir: 1, walk: 0, gait: 0, queue: [], dead: 0, blend: 0, x: 0, ox: M.SPAWN.x, z: M.SPAWN.z, hp: 1, max: 1 }); this.stay = this.x; this.aimAt(null);
      this.sc = { x: M.SPAWN.x, z: this.zoom * this.mag }; this.cz = this.czAt(M.SPAWN.z); this.lens0();
      this.embers = Array.from({ length: 40 }, () => [rnd(-1.1, 1.1), rnd(-1, 1), rnd(0.4, 1), rnd(0, 6.28)]); this.ships = Array.from({ length: 5 }, (_, i) => ({ p: Math.random(), y: 0.42 + i * 0.1, v: rnd(0.0004, 0.0011) * (i % 2 ? 1 : -1), h: [0, 1, 3][i % 3] }));
    }
    get lim() { return [M.X0, M.X1]; }
    /** Mlaku menyang titik donya; place = dibukak yen wis tekan. */
    walkTo(x, z, place = null) { this.way = M.route(this.wx, this.z, x, z); this.goal = place; this.stuck = 0; const e = this.way[this.way.length - 1]; if (e) this.mark = [e[0], e[1], 95, 0]; else if (place) this.arrive(); }
    visit(p) { if (Math.hypot(this.wx - p.px, this.z - p.pz) < 130) { this.goal = p; return this.arrive(); } this.walkTo(p.px, p.pz, p); }
    arrive() { const p = this.goal; this.goal = null; this.way = []; if (p) { this.face(p.x + (p.type === 'stall' ? 0 : 1) >= this.wx ? 1 : -1); this.ui.arrive?.(p); } }
    halt() { this.way = []; this.goal = null; this.key = {}; this.stick = [0, 0]; }
    /** Titik layar (0..1 saka canvas) -> panggonan / lemah. */
    pick2(u, v) {
      const nx = u * 2 - 1, ny = 1 - v * 2; let hit = null, bz = 1e9;
      for (const p of M.PLACES) { const z = p.type === 'hall' ? M.HALL : p.z - (p.type === 'stall' ? 200 : 0), [x, y] = this.ground(p.x, z), k = this.K * this.proj(z), w = (p.type === 'hall' ? p.w : p.type === 'stall' ? 380 : 190) * k, h = (p.type === 'hall' ? p.h * 0.8 : 980) * k * ASP; if (Math.abs(nx - x) < w && ny > y - 0.01 && ny < y + h && z < bz && z > this.cz - 300) { bz = z; hit = p; } }
      const q = Math.max(0.3, (this.hor - ny) / (this.camh * this.K * ASP)), z = FOCAL / q - FOCAL + this.cz, x = nx / (q * this.K) + this.view0; if (hit && z < bz - 60 && z > M.Z0 && ny < this.ground(hit.x, bz)[1]) hit = null; return { place: hit, x: clamp(x, M.X0, M.X1), z: clamp(z, M.Z0, M.Z1) };
    }
    stride(mx, mz) {
      if (this.mv) return; this.fast = lerp(this.fast || 0, this.key.run || Math.hypot(...this.stick) > 0.95 ? 1 : 0, 0.18); this.pace = lerp(0.68, 1.48, this.fast); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } this.vx = lerp(this.vx, mx, 0.36); this.vz = lerp(this.vz, mz, 0.36); if (l < 0.05 && Math.hypot(this.vx, this.vz) < 0.06) this.vx = this.vz = 0;
      const V = 18 * (this.pace || 1), x0 = this.wx, z0 = this.z; let d = 0; if (this.vx || this.vz) { const [x, z] = M.push(x0 + this.vx * V, z0 + this.vz * V * 0.85); d = Math.hypot(x - x0, (z - z0) / 0.85); if (Math.abs(mx) > 0.22) this.face(mx > 0 ? 1 : -1); this.x = this.lx(x); this.stay = this.x; this.z = z; }
      const go = l > 0.1 && d > V * 0.12, was = this.walk > 0.3; this.walk = lerp(this.walk, go ? clamp(d / V + 0.15, 0, 1) : 0, 0.2); if (go && !was) this.blend = 8; if (!go) { if (this.walk < 0.04) this.walk = 0; else this.blend = Math.max(this.blend, 4); }
      const g = this.gait; this.gait += Math.min(V, d) * lerp(1 / CYCLE, 1 / RUNLEN, this.fast) / this.hs; if (go && Math.floor(g * 2) !== Math.floor(this.gait * 2)) for (let i = 0; i < 3; i++) this.puffs.push({ x: this.wx - this.dir * 40 + rnd(-30, 30), z: this.z - 5, y: 8, vx: rnd(-2, 2), vy: rnd(0.4, 1.4), s: rnd(16, 30), g: 1.4, t: 0, T: rnd(16, 28), a: 0.2, c: [0.42, 0.34, 0.31] });
      this.stuck = l > 0.1 && d < V * 0.15 ? this.stuck + 1 : 0;
    }
    steer() {
      const [kx, kz] = this.stick, k = this.key, ux = clamp((k.r ? 1 : 0) - (k.l ? 1 : 0) + kx, -1, 1), uz = clamp((k.u ? 1 : 0) - (k.d ? 1 : 0) + kz, -1, 1); if (ux || uz) { this.way = []; this.goal = null; return [ux, uz]; }
      while (this.way.length) { const [x, z] = this.way[0], a = x - this.wx, b = z - this.z, l = Math.hypot(a, b), last = this.way.length === 1; if (l < (last ? 16 : 40) || this.stuck > 25) { this.way.shift(); this.stuck = 0; if (!this.way.length) { if (this.goal) this.arrive(); return [0, 0]; } continue; } const s = last ? clamp(l / 130, 0.25, 1) : 1; return [a / l * s, b / l * s]; } return [0, 0];
    }
    tick() {
      if (!this.on) return; this.T++; this.me = this.lead; const [mx, mz] = this.steer(); this.stride(mx, mz); this.quiet = true; Rig.prototype.tick.call(this); this.quiet = false; this.fx = []; this.camera(); this.mark[3] = Math.min(1, this.mark[3] + 0.035);
      const p = M.near(this.wx, this.z); if (p !== this.near) { this.near = p; this.ui.near?.(p); }
      for (const q of this.crowd || []) this.wander(q);
      if (this.T % 9 === 0) for (const [x, z] of M.VENTS) if (Math.abs(x - this.sc.x) < 2600) this.puffs.push({ x: x + rnd(-40, 40), z, y: 20, vx: rnd(-0.6, 1), vy: rnd(3.2, 5), s: rnd(50, 90), g: 2.2, t: 0, T: rnd(70, 120), a: 0.13, c: [0.5, 0.36, 0.3] });
      for (const q of this.puffs) { q.t++; q.x += q.vx; q.y += q.vy; q.vy *= 0.985; } this.puffs = this.puffs.filter((q) => q.t < q.T); for (const s of this.ships) s.p = (s.p + s.v + 1) % 1;
    }
    wander(q) {
      if (q.wait > 0) { q.wait--; q.walk = 0; return; } if (!q.way.length) { const p = M.PLACES[Math.random() * M.PLACES.length | 0]; q.way = M.route(q.x, q.z, p.px + rnd(-220, 220), p.pz + rnd(-260, 0)); q.wait = 40; return; }
      const [x, z] = q.way[0], a = x - q.x, b = z - q.z, l = Math.hypot(a, b); if (l < 30) { q.way.shift(); if (!q.way.length) q.wait = rnd(150, 420); return; } const hx = this.wx - q.x, hz = this.z - q.z; if (Math.hypot(hx, hz) < 210 && hx * a + hz * b > 0) { q.walk = 0; if (++q.shy > 90) { q.way = []; q.shy = 0; } return; } q.shy = 0; // ngalah yen dicegat jagoan
      q.x += a / l * q.v; q.z += b / l * q.v * 0.85; q.walk = 1; q.yaw3 = Math.atan2(a, -b); q.gait = (q.gait + q.v / 560) % 1; // 560 = dawane siji puteran langkah 3D
    }

    /* ---------- kamera ---------- */
    czAt(z) { return clamp(z - DEEP / this.zoom * 0.86, -620, M.Z1 - 1500); }
    camera() {
      if (this.quiet) return; const c = this.sc, m = this.mag, n = this.near01, hw = VIEW / 2 / this.zoom / m / 0.72; c.z = lerp(c.z, this.zoom * m, 0.12); this.camh = lerp(this.camh, lerp(this.view3.h, 1500, n), 0.12); this.feet = lerp(this.feet, lerp(this.view3.feet, -0.66, n), 0.12); c.x = lerp(c.x, clamp(this.wx + this.vx * 420 / m, M.X0 - 420 + hw * 0.92, M.X1 + 420 - hw * 0.92), 0.06); this.cz = lerp(this.cz, this.czAt(this.z + this.vz * 220), 0.06); this.roll = 0; this.lens0();
    }
    lens0() { const n = this.nz = lerp(this.nz ?? this.near01, this.near01, 0.12); this.view0 = this.sc.x; this.hor = this.sc.h = this.feet + this.camh * lerp(FOCAL / (FOCAL + DEEP), this.proj(this.z), Math.min(1, n * 3)) * this.K * ASP; } // cedhak: horison nututi jagoan, ben ora metu layar neng pinggir kutha
    /** Zoom pemain: 1 = biasa, 3 = cedhak banget. */
    zoomTo(m) { return this.mag = clamp(m, 1, 3); }
    get near01() { return (this.mag - 1) / 2; }
    proj(z) { return FOCAL / Math.max(300, FOCAL + z - this.cz); }
    ground(X, z) { const q = this.proj(z); return [(X - this.view0) * q * this.K, this.hor - this.camh * q * this.K * ASP]; }

    /* ---------- gambar ---------- */
    card(mode, tex, fog = 0) { const gl = this.gl, P = this.Z.card; gl.useProgram(P.p); gl.uniform1i(P.u.mode, mode); gl.uniform1f(P.u.fog, fog); gl.uniform1f(P.u.time, this.T / 60); if (tex) gl.bindTexture(gl.TEXTURE_2D, tex); }
    haze(z) { const t = clamp((z - this.cz - 1500) / 4500, 0, 1); return t * t * (3 - 2 * t) * 0.86; }
    /** Apa barang neng (x, z) iki nutupi jagoan? */
    covers(x, z, w, deep = 1700) { return z < this.z - 40 && z > this.z - deep && Math.abs((this.wx - this.view0) * this.proj(this.z) - (x - this.view0) * this.proj(z)) < (w + 130) * this.proj(z); }
    mesh3(q) {
      const [nx] = this.ground(q.x, q.z), k = this.K * this.proj(q.z - 200); if (Math.abs(nx) > 1 + q.w * k || q.z < this.cz - 900) return; const gl = this.gl, P = this.Z.mesh, u = P.u;
      const al = q.al = lerp(q.al ?? 1, q.hide && this.covers(q.x, q.z, q.w, q.core || q.spin ? 3200 : 1700) ? 0.2 : 1, 0.14), thin = al < 0.98; // sing nutupi jagoan dadi tembus
      gl.useProgram(P.p); gl.uniform4f(u.cam, this.view0, this.K, this.hor, 0); gl.uniform1f(u.kh, this.K * ASP); gl.uniform1f(u.ch, this.camh); gl.uniform1f(u.cz, this.cz); gl.uniform1f(u.time, this.T / 60); gl.uniform1f(u.al, thin ? al : 1); gl.uniform3f(u.at, q.x, 0, q.z); gl.uniform3f(u.sc, q.sx || 1, 1, 1); const a = (q.spin || 0) * this.T; gl.uniform2f(u.ro, C(a), S(a)); gl.bindTexture(gl.TEXTURE_2D, this.panel);
      gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(q.m.v); if (thin) { gl.colorMask(false, false, false, false); gl.drawArrays(gl.TRIANGLES, 0, q.m.n); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); } else gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, q.m.n); gl.depthFunc(gl.LESS); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      if (q.place) this.board(q.place, q.al); if (q.core) { const [x, y] = this.ground(q.x, q.z), g = this.K * this.proj(q.z), b = 0.85 + 0.15 * S(this.T * 0.05); this.card(1); this.quad(x - 620 * g, y + 80 * g * ASP, x + 620 * g, y + 1320 * g * ASP, [-1, -1, 1, 1], [0.1, 0.62, 0.75, 0.42 * b * q.al]); this.card(7); this.quad(x - 90 * g, y + 1000 * g * ASP, x + 90 * g, y + 3600 * g * ASP, [-1, 1, 1, 0], [0.2, 0.75, 0.9, 0.5 * b * q.al * (q.beam = lerp(q.beam ?? 1, this.z > q.z && Math.abs(this.wx - q.x) < 420 ? 0.12 : 1, 0.1))]); }
    }
    lume(x, y, rx, ry, c, a) { this.card(1); this.quad(x - rx, y - ry * ASP, x + rx, y + ry * ASP, [-1, -1, 1, 1], [...c, a]); }
    /** Papan neon, hologram, lan gapura energi. */
    board(p, al) {
      const hall = p.type === 'hall', z = hall ? M.HALL - 30 : p.z - (p.type === 'stall' ? 210 : 0), [x, y] = this.ground(p.x, z), k = this.K * this.proj(z), f = this.haze(z) * 0.5, up = hall ? (p.kind === 'gate' ? p.h * 0.62 : Math.max(930, p.h * 0.58)) : p.type === 'stall' ? 850 : 690, w = (hall ? p.w * 0.5 : p.type === 'stall' ? 330 : 235) * k, h = w * 150 / 640, on = this.near === p || this.goal === p, c = HUES[p.hue];
      if (p.kind === 'gate') { this.card(6); this.quad(x - p.w * 0.5 * k, y, x + p.w * 0.5 * k, y + p.h * 0.46 * k * ASP, [-1, -1, 1, 1], [1, 0.2, 0.08, 0.95]); }
      const Y = y + up * k * ASP + (p.type === 'post' ? S(this.T * 0.03 + p.x) * 8 * k * ASP : 0); this.lume(x, Y, w * 1.35, h * 3.4, c, (on ? 0.5 : 0.26) * al); this.card(p.type === 'post' ? 5 : 0, this.texture(p.sign), f); const b = on ? 1.25 + 0.15 * S(this.T * 0.15) : 1; this.quad(x - w, Y - h * ASP, x + w, Y + h * ASP, [0, 0, 1, 1], [b, b, b, al]);
    }
    render() {
      if (!this.ready) return; this.me = this.lead; const gl = this.gl, fc = FOG; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.clearColor(...fc, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const [i, t] of [[2, this.lampTex], [3, this.logoTex]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); } gl.activeTexture(gl.TEXTURE0);
      const top = this.ground(0, this.cz + FAR)[1], one = [1, 1, 1, 1]; this.card(0, this.texture(this.sky[0])); this.quad(-1, top - 0.05, 1, 1, [0, 0, 1, 1], one);
      for (const [i, h, p] of [[1, 0.62, 0.00003], [2, 0.44, 0.00006]]) { const w = h * 4 / ASP * 1.25, o = this.view0 * p, i0 = Math.floor((o - 1) / (2 * w)); this.card(0, this.texture(this.sky[i])); for (let j = i0; j < i0 + 3; j++) { const x = j * 2 * w - o; this.quad(x, top - 0.02, x + 2 * w + 0.002, top + h, j & 1 ? [1, 0, 0, 1] : [0, 0, 1, 1], one); } }
      for (const s of this.ships) { const x = s.p * 2.6 - 1.3, d = Math.sign(s.v); this.lume(x, s.y, 0.012, 0.012, HUES[s.h], 0.9); this.lume(x - d * 0.035, s.y, 0.05, 0.004, HUES[s.h], 0.5); }
      { const P = this.Z.floor, u = P.u; gl.useProgram(P.p); gl.uniform4f(u.cam, this.view0, this.K, this.hor, this.camh * this.K * ASP); gl.uniform1f(u.cz, this.cz); gl.uniform1f(u.time, this.T / 60); this.pools?.(u); gl.uniform4f(u.mk, this.mark[0], this.mark[1], this.mark[3] < 1 ? this.mark[2] : 0, this.mark[3]); gl.bindTexture(gl.TEXTURE_2D, this.panel); this.tris([-1, -1, -1, -1, 1, 1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 1, -1, top, -1, top, 1, 1, 1, 1, 1, top, 1, top, 1, 1, 1, 1], true); }
      const L = [{ z: this.z, h: 1 }, ...(this.npcs || []).map((n) => ({ z: n.z, n })), ...(this.crowd || []).map((q) => ({ z: q.z, q }))].filter((a) => a.z > this.cz - 600).sort((a, b) => b.z - a.z); let i = 0; const D = this.things, until = (z) => { for (; i < D.length && D[i].key >= z; i++) this.mesh3(D[i]); };
      for (const a of L) { until(a.z); if (a.h) { this.off = [0, 0]; this.drawHero(); } else this.person(a.n || a.q); }
      until(-1e9);
      this.card(2); for (const q of this.puffs) { const [x, y] = this.ground(q.x, q.z), k = this.K * this.proj(q.z), t = q.t / q.T, r = q.s * (1 + t * q.g) * k; this.quad(x - r, y + (q.y * k - r) * ASP, x + r, y + (q.y * k + r) * ASP, [-1, -1, 1, 1], [...q.c, q.a * Math.min(1, t * 6) * (1 - t)]); }
      this.card(1); for (const [x, y, s, p] of this.embers) { const t = this.T / 60, X = ((((x + 1.1 - this.view0 * 0.00034 * s + S(t * 0.4 + p) * 0.05) % 2.2) + 2.2) % 2.2) - 1.1, Y = ((((y + 1 + t * 0.05 * s) % 2) + 2) % 2) - 1, q = 0.006 * s; this.quad(X - q, Y - q * ASP, X + q, Y + q * ASP, [-1, -1, 1, 1], [1, 0.5, 0.18, (0.4 + 0.4 * S(t * 2 + p * 3)) * s]); }
      this.card(3); this.quad(-1, -1, 1, 1, [-1, -1, 1, 1], [0.015, 0.01, 0.015, 0.5]);
    }
  }
  window.ArcadeCity = { City, MAP: M, ASP };
})();
