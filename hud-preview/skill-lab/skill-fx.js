/* 3D effects of the skill lab. The band, coil, dot, rock, spike, crack and shield code is copied from ../city/combat-vol.js (the combat field's own effects, made from the user's
 * VFX look); here it is drawn inside the 3D scene of the lab, so hero and dummies really hide what is behind them. New here: the sweep sheet, the wave and the charge.
 * Inside `S` the units are those of the combat stage: X forward, Y up, Z away, 352 = 1 metre, time in 1/60 s. `at(v)` turns a point of the lab into them. */
import * as THREE from 'three'

export const UNIT = 680 / 1.93
const ATLAS = '/public/assets/vfx/fx_atlas.webp', R = Math.random, rnd = (a, b) => a + (b - a) * R(), PI = Math.PI, TAU = PI * 2
const { clamp, lerp, smoothstep } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const raw = (c) => new THREE.Color(c).convertLinearToSRGB() // the colour on screen is exactly the one written here
/** A = body of a band, B = its edges, L = light on the ground. `axe` is the colour of the axe in the combat field. */
export const LOOK = { axe: { A: raw('#7a36f2'), B: raw('#b4d8ff'), L: raw('#5a2cc0') }, blood: { A: raw('#d3081f'), B: raw('#ffb0a0'), L: raw('#a50a1c') }, iron: { A: raw('#0fa9c4'), B: raw('#d2fbff'), L: raw('#0a6f86') }, gold: { A: raw('#f08a08'), B: raw('#ffe9a8'), L: raw('#b05c04') } }
const SOIL = raw('#8d90a8'), DUST = raw('#8a8fae'), SOOT = raw('#4b4046'), ROCK = raw('#8a7d86'), STEEL = raw('#ffd9a0'), WHITE = raw('#ffffff')

const LIB = `uniform sampler2D map;
vec4 smp(vec2 o, vec2 p){ return texture2D(map, o+(.008+clamp(p,0.,1.)*.984)*vec2(.25,.5)); }
float mir(float x){ return abs(fract(x*.5)*2.-1.); }
float noi(vec2 p){ return smp(vec2(.5,0.), vec2(mir(p.x),mir(p.y))).r; }
float fib(vec2 p){ return smp(vec2(.5,.5), vec2(mir(p.x),mir(p.y))).r; }
float hold(float x, float w){ return exp(-x*x/(w*w)); }
// Pita: y 0..1 = awake, njaba = cahya. f = madhep kamera (1) / sisih njero (-1) / pas pinggir (0). c = isih urip pira.
vec4 band(vec3 A, vec3 B, float y, float s, float f, float c, float torn){
  float n=noi(vec2(s*.9,y*.8+s*.2)), h=fib(vec2(s*.55,y*.26)), edge=1.-abs(f), front=smoothstep(-.15,.25,f);
  float in_=smoothstep(-.03,.05,y)*smoothstep(1.03,.95,y), up=hold(y-.96,.06), lo=hold(y-.04,.045), o=max(max(-y,y-1.),0.);
  float eat=smoothstep(torn-.22,torn+.12,n*.65+h*.35), curl=.55+.6*hold(y-.66,.26);
  vec3 body=mix(A*.48, mix(A,B,.22)*curl, front)+B*(h*h*.34*front+edge*.22);
  float al=in_*(.30+.26*h+.22*edge+.08*front)*eat, rim=(up*(.65+.35*front)+lo*(.35+.4*edge))*(.6+.55*n)*mix(eat,1.,.35), halo=(exp(-o*5.5)*step(.0001,o)*.34+in_*.05)*eat;
  vec3 col=body*al*1.25+mix(B,vec3(1.),clamp(rim*c*.9,0.,1.))*rim*1.05+mix(A,B,.3)*halo; return vec4(col, clamp(al*.86+rim*.5,0.,1.))*c; }`
const mat = (uniforms, vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: `precision highp float; ${LIB}\n${fs}`, ...o })

export function skillFx(scene) {
  const S = new THREE.Group(); S.scale.set(1 / UNIT, 1 / UNIT, -1 / UNIT); scene.add(S)
  const map = new THREE.TextureLoader().load(ATLAS); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter
  const low = () => false, share = () => 1, live = [], wait = [], later = (t, fn) => wait.push([t, fn])
  const add = (m, order) => { m.frustumCulled = false; m.renderOrder = order; S.add(m); return m }
  const at = (v) => V(v.x * UNIT, v.y * UNIT, -v.z * UNIT)

  // ---------- gelang lan spiral: siji pita mubeng sumbu P -> P + D * L. Dienggo ing awak, sorot, kena, lan lemah
  const HG = (() => { const n = 72, p = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) p.push(i / n, j, 0); for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g })()
  const coils = Array.from({ length: 16 }, () => { const m = add(new THREE.Mesh(HG, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, P: { value: V() }, D: { value: V() }, N: { value: V() }, M: { value: V() }, g: { value: new THREE.Vector4() }, q: { value: new THREE.Vector4() }, fx: { value: new THREE.Vector4() } },
    `uniform vec3 P,D,N,M; uniform vec4 g,q,fx; varying vec4 k; void main(){ // g: dawa, r0, r1, puteran | q: fase, amba, buka, tutup | fx: urip, suwek, ring?, mburi peteng
      float u=position.x, y=position.y*2.1-.55, a=u*g.w*6.28318+q.x, r=mix(g.y,g.z,u), w0=smoothstep(q.w,q.w+.18,u)*smoothstep(q.z,q.z-.18,u), w=q.y*mix(w0,1.,fx.z); vec3 p=P+D*(g.x*u+(y-.5)*w)+(N*cos(a)+M*sin(a))*r; if(p.y<3.) p.y=3.;
      k=vec4(y,u*g.w*1.4+q.x*.3,-sin(a),mix(smoothstep(0.,.25,w0),1.,fx.z)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_Position.z-=.008*gl_Position.w; }`,
    'uniform vec3 A,B; uniform vec4 fx; varying vec4 k; void main(){ float f=k.z; gl_FragColor=band(A,B,k.x,k.y,f,fx.x*k.w*mix(fx.w,1.,smoothstep(-.3,.3,f)),fx.y); }')), 4); m.visible = false; return m })
  /** o: p, d = titik lan arah sumbu; L, r0, r1, turns, w; ring = gelang wutuh; flat = ing lemah; h = ngetutake hero; grow(k) = owahan saben gambar. */
  const coil = (life, look, o) => { const m = coils.find((c) => !c.visible) || coils.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)), U = m.material.uniforms; m.visible = true; m.age = m.dt = 0; m.life = life; m.o = o; U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b)
    U.P.value.copy(o.p); const d = U.D.value.copy(o.d).normalize(); if (Math.abs(d.y) > 0.8 && !o.free) { U.N.value.set(1, 0, 0); U.M.value.set(0, 0, o.flat ? 1 : 0.6) } else { U.N.value.set(-d.y, d.x, 0); U.M.value.set(d.x * 0.42, d.y * 0.42 - 0.34, 0.6) }
    U.q.value.x = o.ph ?? rnd(0, TAU); if (!live.includes(m)) live.push(m); m.step = stepCoil; stepCoil(m, 0); return m }
  const stepCoil = (m, k) => { const o = m.o, U = m.material.uniforms, e = 1 - (1 - k) ** 3, wide = o.spread ? e : 1; if (o.h) U.P.value.set(o.h.X ?? o.p.x, o.p.y, o.h.Z ?? o.p.z)
    U.g.value.set((o.L || 0) * (o.rise ? e : 1), lerp(o.r0 * (o.from ?? 1), o.r0, wide), lerp(o.r1 * (o.from ?? 1), o.r1, wide), o.turns || 1); U.q.value.x += (o.spin ?? 0.12) * m.dt; U.q.value.y = o.w * (o.ring ? 1 - 0.55 * k : 1); U.q.value.z = o.ring ? 2 : Math.min(1.2, k * 2.6 + 0.15) + 0.001; U.q.value.w = o.ring ? -1 : Math.max(-0.2, (k - 0.45) * 2.2)
    U.fx.value.set((o.a ?? 1) * Math.min(1, k * 8 + 0.4) * (1 - smoothstep(k, 0.55, 1)), k * 0.75 - 0.05, o.ring ? 1 : 0, low() && o.h ? 0.15 : 0.6) }

  // ---------- butiran: siji gambar kanggo kabeh. 0 bledug, 1 geni, 2 cetusan, 3 cahya, 4 bintang kilat, 5 cahya ing lemah
  const MAX = 230, quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3])
  const AT = ['a', 'b', 'c', 'e'].map((n) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(n, x); return x })
  const dots = add(new THREE.Mesh(quad, mat({ map: { value: map } }, `attribute vec4 a,b,c,e; varying vec2 p; varying vec4 C,E; varying vec3 q; void main(){ // a: panggonan, ukuran | b: arah / puteran, jinis | c: werna, padhang | e: werna 2, wektu
      p=position.xy; C=c; E=e; float y=b.w; q=vec3(y,b.z,b.x); vec3 w=a.xyz; if(y>1.5&&y<2.5){ vec3 d=b.xyz; w+=d*p.y+normalize(vec3(-d.y,d.x,0.)+1e-5)*p.x*a.w; q.z=0.; } else if(y>4.5) w+=vec3(p.x*a.w,0.,p.y*a.w*.9); else { float s=sin(b.x), o=cos(b.x); w.xy+=mat2(o,s,-s,o)*p*a.w*(y>3.5?1.:1.); } gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.); gl_Position.z-=.004*gl_Position.w; }`,
    `varying vec2 p; varying vec4 C,E; varying vec3 q; float den(vec2 x){ return smp(vec2(.75,0.),x*.5+.5).r; }
    void main(){ float y=q.x, t=E.w, r=length(p); if(y<1.5){ // bledug lan geni: padhang ing kiwa ndhuwur, peteng ing ngisor
        float s=sin(q.z), o=cos(q.z); vec2 L=vec2(-.62*o+.78*s,.62*s+.78*o)*.16; float n=noi(p*.55+q.y+t*.2), d=den(p), d2=den(p+L), e=smoothstep(1.,.45,r), bulk=e*(d*.95+n*.55), a=smoothstep(t*.8+.10,t*.8+.42,bulk)*smoothstep(1.,.65,t)*smoothstep(-.02,.12,t+y);
        float lit=clamp(.52+(d-d2)*2.6+dot(p,normalize(L))*.42+(n-.5)*.3,0.,1.15); vec3 c=mix(C.rgb*.36,C.rgb*1.12,lit)+E.rgb*(1.-lit)*.35*(1.-t);
        if(y>.5){ float heat=clamp(bulk*1.9-t*1.9+.12,0.,1.); vec3 f=mix(C.rgb*.55,C.rgb,smoothstep(.05,.35,heat)); f=mix(f,E.rgb,smoothstep(.35,.62,heat)); f=mix(f,vec3(1.,.97,.88),smoothstep(.7,.98,heat)); c=mix(vec3(.17,.14,.15)*(.5+lit),f*1.15,smoothstep(.02,.22,heat)); gl_FragColor=vec4(c*a,a*mix(.8,.62,heat))*C.a; return; }
        a*=.8*C.a; gl_FragColor=vec4(c*a,a); }
      else if(y<2.5){ float x=1.-abs(p.x), l=1.-p.y*p.y, a=x*x*l*C.a*(1.-t*t); gl_FragColor=vec4(mix(C.rgb,vec3(1.),x*x*(1.-t)*smoothstep(-.6,1.,p.y))*a*1.6,a*.35); }
      else if(y<3.5){ float a=(exp(-r*r*5.)*.7+exp(-r*r*22.)*.6)*smoothstep(1.,.7,r)*C.a*(1.-t); gl_FragColor=vec4(mix(C.rgb,vec3(1.),exp(-r*r*26.))*a,a*.18); }
      else if(y<4.5){ vec2 g=abs(p); float f=(1.-t)*(1.-t), h=exp(-g.x*34.)*exp(-g.y*2.6)+exp(-g.y*34.)*exp(-g.x*2.6); vec2 z=abs(mat2(.7071,.7071,-.7071,.7071)*p); h+=(exp(-z.x*46.)*exp(-z.y*6.)+exp(-z.y*46.)*exp(-z.x*6.))*.6; float core=exp(-r*r*70.)*1.5+exp(-r*r*12.)*.45, a=(h+core)*smoothstep(1.,.75,r)*f*C.a; gl_FragColor=vec4(mix(C.rgb,vec3(1.),clamp(core+h*.5,0.,1.))*a,a*.3); }
      else { float a=exp(-r*r*3.6)*smoothstep(1.,.6,r)*(1.-t)*C.a; gl_FragColor=vec4(C.rgb*a*(.65+.5*noi(p*1.4+q.y)),0.); } }`)), 7)
  const B = Array.from({ length: MAX }, () => ({ on: false, y: 0, x: 0, Y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, gr: 0, g: 0, dr: 1, age: 0, life: 1, r: 0, sd: 0, a: 1, c: WHITE, e: WHITE, len: 1 })); let bi = 0
  const dot = (y, life, c, e, x, Y, z, s, o) => { const b = B[bi++ % MAX]; b.on = true; b.y = y; b.life = life; b.age = 0; b.c = c; b.e = e; b.x = x; b.Y = Y; b.z = z; b.s = s; b.vx = b.vy = b.vz = b.g = b.gr = 0; b.dr = 0.9; b.a = 1; b.r = rnd(0, TAU); b.sd = rnd(0, 40); b.len = 1; b.sp = 0; if (o) for (const k in o) b[k] = o[k]; return b }
  const many = (n) => Math.max(1, Math.round(n * share()))
  const sparks = (n, x, y, z, pow, look, wx = 0, wy = 0.4, o) => { for (let i = many(n); i--;) { const a = rnd(0, TAU), v = rnd(0.3, 1) * pow; dot(2, rnd(11, 22), i % 3 ? look.B : STEEL, WHITE, x, y, z, rnd(4, 8.5), { vx: Math.cos(a) * v + wx * pow * 0.8, vy: Math.sin(a) * v + wy * pow * 0.7, vz: rnd(-0.5, 0.5) * v, g: 1.3, dr: 0.93, len: rnd(1.4, 2.4), a: 1.1, ...o }) } }
  const embers = (n, x, y, z, s, look) => { for (let i = many(n); i--;) dot(2, rnd(26, 52), i % 2 ? look.B : look.A, WHITE, x + rnd(-90, 90) * s, y + rnd(-40, 60) * s, z + rnd(-40, 40), rnd(3, 5.5), { vx: rnd(-5, 5), vy: rnd(5, 15), g: -0.12, dr: 0.965, len: 1.1, sp: rnd(0.5, 1.6) }) }
  const smoke = (n, x, y, z, s, look, way = 0, c = SOIL) => { for (let i = many(n); i--;) { const side = way || (i % 2 ? 1 : -1); dot(0, rnd(26, 46), c, look.A, x + rnd(-50, 50) * s, y + rnd(-10, 30) * s, z + rnd(-30, 30), rnd(60, 115) * s, { vx: side * rnd(3, 17) * s, vy: rnd(1.5, 9) * s, gr: 1.1, dr: 0.9, a: 0.82, sp: 0 }) } }
  const fire = (n, x, y, z, s, look, vx = 0, vy = 3, t = 1) => { for (let i = many(n); i--;) dot(1, rnd(14, 28) * t, look.A, look.B, x + rnd(-45, 45) * s, y + rnd(-35, 35) * s, z + rnd(-25, 25), rnd(75, 130) * s, { vx: vx + rnd(-7, 7) * s, vy: vy + rnd(-3, 7) * s, gr: 0.75, dr: 0.88 }) }
  const star = (life, look, x, y, z, s) => dot(4, life, look.B, WHITE, x, y, z, s, { r: rnd(-0.35, 0.35), a: 1.15 }), glow = (life, look, x, y, z, s, a = 0.8) => dot(3, life, look.A, WHITE, x, y, z, s, { a }), pool = (life, look, x, z, s, a = 0.55) => dot(5, life, look.L, WHITE, x, 4, z, s, { a })

  // ---------- watu lan pucukan: wujud 3D tenan, padhang peteng, kesorot cahya pukulan
  const light = { value: V() }, tone = { value: V() }, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V3 = V(), V4 = V(), facet = (g) => { const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); return h }
  const solid = (geo, n, fs, o, order) => { const m = add(new THREE.InstancedMesh(facet(geo), mat({ map: { value: map }, lp: light, lc: tone }, 'varying vec3 N,C,W; varying float h; void main(){ mat4 m=instanceMatrix; N=normalize(mat3(m)*(normal/vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz)))); C=instanceColor; h=position.y; vec4 w=m*vec4(position,1.); W=w.xyz; gl_Position=projectionMatrix*modelViewMatrix*w; }', `uniform vec3 lp,lc; varying vec3 N,C,W; varying float h; void main(){ vec3 n=normalize(N), d=lp-W; float sun=max(0.,dot(n,normalize(vec3(-.5,.75,-.45)))), g=max(0.,dot(n,normalize(d))*.6+.4)*exp(-dot(d,d)/90000.); ${fs} }`, o), n), order); m.setColorAt(0, new THREE.Color()); m.count = 0; return m }
  const rocks = solid(new THREE.DodecahedronGeometry(1, 0), 60, 'vec3 c=C*(.26+.95*sun)+lc*g*1.1; gl_FragColor=vec4(c,1.);', { depthWrite: true }, 2)
  const spikes = solid(new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0.5, 0), 14, 'float f=1.-abs(n.z), tip=smoothstep(.1,1.,h); vec3 c=mix(C*.42,C*1.1,sun*.8+.15)+vec3(.62,.86,1.)*(pow(f,2.2)*.8+tip*.7)+lc*g*(1.-h)*.9; float a=mix(.9,.6,tip)*smoothstep(-.02,.1,h); gl_FragColor=vec4(c*a,a*.9);', {}, 3)
  const stones = Array.from({ length: 60 }, () => ({ on: false, p: V(), v: V(), r: V(), w: V(), s: V(), age: 0, life: 1, c: new THREE.Color() })); let si = 0
  const debris = (n, x, y, z, pow, look, way = 0, s = 1) => { for (let i = many(n); i--;) { const o = stones[si++ % 60], a = rnd(0, TAU), v = rnd(0.3, 1) * pow, k = rnd(5, 19) * s; o.on = true; o.age = 0; o.life = rnd(34, 58); o.p.set(x + rnd(-40, 40), Math.max(12, y), z + rnd(-30, 30)); o.v.set(Math.cos(a) * v * 0.8 + way * pow * 0.5, rnd(0.35, 1.2) * pow, Math.sin(a) * v * 0.5); o.r.set(a, a * 3, a * 2); o.w.set(rnd(-0.35, 0.35), rnd(-0.3, 0.3), rnd(-0.35, 0.35)); o.s.set(k, k * rnd(0.6, 0.9), k * rnd(0.7, 1.1)); o.c.copy(ROCK).multiplyScalar(rnd(0.75, 1.1)) } }
  const teeth = Array.from({ length: 14 }, () => ({ on: false, x: 0, z: 0, h: 0, w: 0, a: 0, age: 0, life: 1, ry: 0, c: new THREE.Color() })); let ti = 0
  const erupt = (n, x, z, s, look) => { n = low() ? Math.ceil(n * 0.55) : n; for (let i = 0; i < n; i++) { const o = teeth[ti++ % 14], q = n > 1 ? i / (n - 1) * 2 - 1 : 0; o.on = true; o.age = -Math.abs(q) * 3; o.life = rnd(20, 28); o.x = x + q * 250 * s + rnd(-18, 18); o.z = z + rnd(-60, 70) * s; o.h = (500 - Math.abs(q) * 300) * s * rnd(0.75, 1.15); o.w = o.h * rnd(0.085, 0.125) + 8; o.a = -q * 0.62 + rnd(-0.1, 0.1); o.ry = rnd(0, 6); o.c.copy(look.A).lerp(look.B, 0.3) } }

  // ---------- retakan
  const FLOOR = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), cracks = Array.from({ length: 3 }, () => { const m = add(new THREE.Mesh(FLOOR, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, t: { value: 0 } }, 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `uniform vec3 A,B; uniform float t; varying vec2 u; void main(){ vec2 p=u*2.-1.; float r=length(p); vec2 q=vec2(.003,.005), k=vec2(.494,.99); float w=texture2D(map,q+u*k).r, w2=texture2D(map,q+(u+vec2(-.007,.011))*k).r, n=noi(u*2.), grow=smoothstep(r-.1,r+.03,t*11.), o=smoothstep(1.,.72,t), g=exp(-t*7.), c=smoothstep(.15,.6,w)*grow*o, lip=smoothstep(.2,.6,w2)*(1.-smoothstep(.1,.4,w))*grow*o, pit=smoothstep(.55,.0,r+(n-.5)*.4)*grow*o;
    vec3 l=mix(A,mix(B,vec3(1.),g*.6),smoothstep(.3,.95,w))*c*g*2.1+A*pit*g*.75+vec3(.62,.53,.45)*lip*.38; gl_FragColor=vec4(l,clamp(c*(1.-g*.7)*.9+pit*.38+lip*.2,0.,1.)); }`)), 0); m.visible = false; return m }); let ci = 0
  const crack = (x, z, s, look, life = 120) => { const m = cracks[ci++ % 3], U = m.material.uniforms; m.visible = true; m.age = 0; m.life = life; m.position.set(x, 2, z); m.scale.set(s, 1, s); m.rotation.y = rnd(0, TAU); U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b); if (!live.includes(m)) live.push(m); m.step = (q, k) => { U.t.value = k } }

  // ---------- the sweep: one sheet along the real path of the axe head, with twisting ribbons on its rim. Built once per cut, the shader opens and closes it
  const SHEET = `uniform vec3 A,B; uniform float now,life,seed,gain; varying vec4 k; varying vec3 q; void main(){ float u=(now-k.x)/life, y=k.y, s=k.z+seed; if(u<0.||u>1.) discard; float c=1.-u;
      if(q.y<.5){ vec4 b=band(A,B,y,s,q.x,smoothstep(1.,.35,u)*k.w,u*1.05-.1); gl_FragColor=b*gain; return; }
      float n=noi(vec2(s*.8,y*.9)), h=fib(vec2(s*.42,y*1.3+n*.12)), n2=noi(vec2(s*2.1+.4,y*2.3)), wave=1.-(.4+n)*.10*(.2+u), o=y-wave, torn=smoothstep(u*1.25-.28,u*1.25+.05,h*.5+n*.3+y*.3), low=smoothstep(0.,.2+u*.4,y-(1.-h)*(.2+.5*u)), in_=torn*low*smoothstep(.02,-.05,o)*smoothstep(1.,.6,u);
      float bow=y*1.25-.62, nz=sqrt(max(0.,1.-bow*bow)), lit=clamp(.30+.75*dot(normalize(vec3(bow,(n2-.5)*.9,nz)),normalize(vec3(-.55,.35,.62))),0.,1.3), rim=hold(o+.03,.042)*(.55+.55*n)*c, in2=hold(y-.42-.1*n,.05)*.35*c, halo=exp(-max(o,0.)*13.)*step(0.,o)*smoothstep(1.3,1.1,y)*c*c;
      vec3 col=mix(A*.34,mix(A,B,.28)*1.08,lit*.75+h*.25); col=mix(col,B,clamp(h*h*c*.5+in2,0.,1.)); float al=in_*(.30+.36*h+.18*lit), r=rim*torn*(1.-smoothstep(.75,1.,u));
      vec3 o_=col*al*1.2+mix(B,vec3(1.),clamp(r*c*1.1,0.,1.))*r*1.1+B*smoothstep(.16,0.,u)*in_*.35+mix(A,B,.3)*halo*torn*.5; gl_FragColor=vec4(o_,clamp(al*.9+r*.45,0.,1.))*k.w*gain; }`
  const sheets = Array.from({ length: 3 }, () => { const m = add(new THREE.Mesh(new THREE.BufferGeometry(), mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, now: { value: 0 }, life: { value: 20 }, seed: { value: 0 }, gain: { value: 1 } }, 'attribute vec4 d; attribute vec3 e; varying vec4 k; varying vec3 q; void main(){ k=d; q=e; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', SHEET)), 5); m.visible = false; return m })
  /** pts: [{ t (1/60 s), o: inner point, p: outer point, k: strength 0-1 }] in metres along the cut; `now` of the clip drives it, so hitstop holds it too. */
  function buildSheet(slot, pts, look, life) {
    const pos = [], d = [], e = [], ix = [], P = pts.map((p) => ({ ...p, o: at(p.o), p: at(p.p) })); let s = 0; const arc = P.map((p, i) => (s += i ? p.p.distanceTo(P[i - 1].p) / 700 : 0)), N = P.length, seed = rnd(0, TAU)
    const strip = (fn) => { const base = pos.length / 3; for (let i = 0; i < N; i++) for (const y of fn.y) { const r = fn.at(i, y); pos.push(r.p.x, Math.max(r.p.y, 4), r.p.z); d.push(P[i].t, y, arc[i] * (fn.s || 1) + (fn.off || 0), P[i].k * r.k); e.push(r.f, fn.kind, 0) }
      const w = fn.y.length; for (let i = 0; i < N - 1; i++) for (let j = 0; j < w - 1; j++) { const a = base + i * w + j; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) } }
    const out = P.map((p) => p.p.clone().sub(p.o)), len = out.map((v) => v.length()), dir = out.map((v) => v.clone().normalize()), end = (i) => smoothstep(arc[i], 0, 0.5) * (1 - 0.6 * smoothstep(arc[i], s - 0.35, s))
    strip({ kind: 1, y: [0, 0.35, 0.7, 1, 1.3], at: (i, y) => { const thin = 1 - end(i), q = lerp(0.12 + 0.75 * thin, 1, y); return { p: P[i].o.clone().addScaledVector(dir[i], len[i] * q).add(V(0, -26 * Math.sin(y * PI), 0)), k: 1, f: 1 } } }) // slightly hollow, so it is not a flat disc
    for (let n = 0; n < 3; n++) strip({ kind: 0, s: 1.3, off: n * 2.7, y: [-0.55, 1.55], at: (i, y) => { const th = arc[i] * 2.4 + n * 2.1 + seed, w = (n ? 0.036 : 0.06) * len[i] * end(i) + 1, r = 0.085 * len[i] * Math.min(1, arc[i]), c = Math.cos(th), z = Math.sin(th), face = c, m = P[i].o.clone().addScaledVector(dir[i], len[i] * 0.95 + r * c).add(V(0, r * z * 1.3, 0)); return { p: m.addScaledVector(dir[i], -z * w * (y * 2 - 1)).add(V(0, c * w * (y * 2 - 1), 0)), k: n ? 0.85 : 1, f: clamp(face * 1.4, -1, 1) } } })
    const m = sheets[slot], g = m.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 3)); g.setIndex(ix)
    const U = m.material.uniforms; U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b); U.life.value = life; U.seed.value = R() * 9; m.end = P.at(-1).t + life; m.from = P[0].t }
  const sheet = (slot, now) => { const m = sheets[slot]; m.visible = now != null && now > m.from && now < m.end; if (m.visible) m.material.uniforms.now.value = now }

  // ---------- the wave: a standing crescent that leaves the axe and runs outward over the ground
  const WG = (() => { const n = 64, r = 4, p = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= r; j++) p.push(i / n, j / r, 0); for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j; ix.push(a, a + 1, a + r + 1, a + 1, a + r + 2, a + r + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g })()
  const waves = Array.from({ length: 3 }, () => { const m = add(new THREE.Mesh(WG, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, C: { value: V() }, g: { value: new THREE.Vector4() }, fx: { value: new THREE.Vector4() } },
    `uniform vec3 C; uniform vec4 g,fx; varying vec4 k; void main(){ // g: radius, height, from, to (radians) | fx: strength, torn, seed
      float u=position.x, y=position.y*2.1-.55, a=mix(g.z,g.w,u), w=smoothstep(0.,.3,u)*smoothstep(1.,.7,u), r=g.x-(y-.5)*(y-.5)*g.y*1.1*w; vec3 p=C+vec3(cos(a)*r,(y-.45)*g.y*w,sin(a)*r); if(p.y<3.) p.y=3.; k=vec4(y,u*3.5+fx.z,-sin(a),w); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    'uniform vec3 A,B; uniform vec4 fx; varying vec4 k; void main(){ gl_FragColor=band(A,B,k.x,k.y,k.z,fx.x*k.w,fx.y); }')), 5); m.visible = false; return m }); let wi = 0
  /** c in metres; r0 -> r1 and height h in metres; from / to = angles in degrees, 0 = enemy, 90 = camera. */
  function wave(c, look, { r0, r1, h, from, to, life = 18, a = 1 }) { const m = waves[wi++ % 3], U = m.material.uniforms, D = -PI / 180; m.visible = true; m.age = 0; m.life = life; U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b); U.C.value.copy(at(c)); const seed = R() * 9
    m.step = (_, k) => { const e = 1 - (1 - k) ** 2.2; U.g.value.set(lerp(r0, r1, e) * UNIT, h * UNIT * (0.7 + 0.5 * e), from * D, to * D); U.fx.value.set(a * (1 - smoothstep(k, 0.45, 1)), k * 0.8 - 0.05, seed, 0) }; m.step(m, 0); if (!live.includes(m)) live.push(m) }
  /** Sparks that fly into the axe head while the skill loads; k = 0-1. */
  function charge(p, look, k) { const c = at(p); for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), b = rnd(-1, 1), r = rnd(110, 240), v = V(Math.cos(a) * r, b * r * 0.8, Math.sin(a) * r), l = rnd(9, 14); dot(2, l, look.B, WHITE, c.x + v.x, c.y + v.y, c.z + v.z, rnd(3, 5.5), { vx: -v.x / l, vy: -v.y / l, vz: -v.z / l, dr: 1, len: 1.7 }) } glow(5, look, c.x, c.y, c.z, 45 + 95 * k, 0.55) }
  /** The blade catches the light: a cross flash, a thin ring and needles of light. */
  function cling(p, look) { const c = at(p); star(17, look, c.x, c.y, c.z - 40, 330); star(10, look, c.x, c.y, c.z - 42, 190); glow(16, look, c.x, c.y, c.z - 30, 190, 0.9); coil(15, look, { p: c, d: V(0.25, 0.1, -1), free: true, ring: true, r0: 210, r1: 210, from: 0.1, spread: true, w: 16, a: 0.9 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = rnd(14, 30); dot(2, rnd(10, 18), i % 2 ? look.B : WHITE, WHITE, c.x, c.y, c.z - 30, rnd(3, 6), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: 0.9, len: 2.2, a: 1.2 }) } }
  /** Dust under the feet when the hero jumps. */
  function takeoff(p, look) { const c = at(p); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(0, rnd(24, 38), DUST, look.A, c.x + Math.cos(a) * 60, 80, c.z + Math.sin(a) * 60, rnd(70, 110), { vx: Math.cos(a) * rnd(9, 17), vy: rnd(1, 4), vz: Math.sin(a) * rnd(9, 17), gr: 0.9, dr: 0.89, a: 0.4 }) } debris(6, c.x, 16, c.z, 15, look); coil(16, look, { p: V(c.x, 8, c.z), d: V(0, 1, 0), flat: true, ring: true, r0: 300, r1: 300, from: 0.15, spread: true, w: 34, a: 0.7 }) }
  /** The chop into the ground: the slam of the combat field, a second and a third ring that run out to `reach` metres, a wall of dust, and long sparks. */
  function boom(p, look, reach) {
    const c = at(p), r = reach * UNIT; slam(c.x, c.z, look, 1.1, 9); glow(12, look, c.x, 90, c.z - 40, 620, 1); star(16, look, c.x, 70, c.z - 70, 620); pool(34, look, c.x, c.z, r * 1.1, 0.8)
    const ring = (life, k, w, a) => coil(life, look, { p: V(c.x, 10, c.z), d: V(0, 1, 0), flat: true, ring: true, r0: r * k, r1: r * k, from: 0.06, spread: true, w, a })
    ring(30, 1.12, 120, 1); later(4, () => ring(30, 0.95, 70, 0.8)); later(9, () => ring(28, 0.8, 40, 0.6))
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, v = rnd(26, 38); dot(0, rnd(30, 50), DUST, look.A, c.x + Math.cos(a) * 90, 105, c.z + Math.sin(a) * 90, rnd(100, 160), { vx: Math.cos(a) * v, vy: rnd(0, 6), vz: Math.sin(a) * v, gr: 1, dr: 0.92, a: 0.42 }) }
    for (let i = 0; i < 42; i++) { const a = rnd(0, TAU), v = rnd(18, 52), u = rnd(16, 46); dot(2, rnd(18, 38), i % 3 ? look.B : STEEL, WHITE, c.x, 40, c.z, rnd(4, 8), { vx: Math.cos(a) * v, vy: u, vz: Math.sin(a) * v, g: 1.5, dr: 0.95, len: rnd(1.3, 2.2), a: 1.3 }) }
    embers(20, c.x, 60, c.z, 2.4, look); later(6, () => debris(12, c.x, 24, c.z, 34, look, 0, 1.2))
  }
  /** Dust torn off the ground along the cut. */
  function gust(p, way, look, s = 1) { const c = at(p), w = V(way.x, 0, -way.z).normalize(); for (let i = 0; i < 2; i++) dot(0, rnd(24, 44), DUST, look.A, c.x + rnd(-40, 40), rnd(95, 125) * s, c.z + rnd(-40, 40), rnd(90, 135) * s, { vx: w.x * rnd(5, 17), vy: rnd(1, 6), vz: w.z * rnd(5, 17), gr: 0.85, dr: 0.9, a: 0.3 }); if (R() < 0.6) debris(1, c.x, 14, c.z, 13 * s, look, w.x * 0.8, 0.6); pool(12, look, c.x, c.z, 210 * s, 0.35) }

  /** Kena: inti putih, gelang jero ngadhep arah pukulan, cetusan, bledug utawa geni. p = 1 biasa, 2 kuwat, 3 pamungkas */
  function hit(x, y, z, p, l, way, gun) {
    const zz = z - 40; star(8 + p * 2, l, x, y, zz - 20, 120 + p * 75); glow(9 + p * 2, l, x, y, zz, 120 + p * 50, 0.6); pool(13 + p * 3, l, x, z, 210 + p * 90)
    sparks(13 + p * 5, x, y, zz, 22 + p * 5, l, way * (gun ? -0.45 : 0.6))
    coil(12 + p * 3, l, { p: V(x - way * 20, y, zz), d: V(way, 0.12, 0), ring: true, r0: 105 + p * 38, r1: 105 + p * 38, from: 0.45, spread: true, w: 24 + p * 8, a: 1 })
    if (l.fire) { fire(2 + p, x, y, zz, 0.78 + p * 0.2, l, way * 2); smoke(p, x, y + 30, zz + 20, 0.6 + p * 0.15, l, 0, SOOT); embers(3 + p * 3, x, y, zz, 0.6 + p * 0.3, l) } else smoke(2 + p, x + way * 30, Math.max(14, y * 0.35), zz, 0.6 + p * 0.14, l, way)
    debris(1 + p * 3, x, 16, z, 13 + p * 5, l, way * 0.5, 0.7)
    light.value.set(x, y, zz - 60); tone.value.set(l.A.r, l.A.g, l.A.b)
  }
  /** Pukulan pamungkas ing lemah: retakan, gelombang ngadeg, watu, bledug. */
  function slam(x, z, l, s, teethN = 0) {
    crack(x, z, 500 * s, l); pool(26, l, x, z, 640 * s, 0.8); star(10, l, x, 60, z - 60, 330 * s)
    coil(22, l, { p: V(x, 6, z), d: V(0, 1, 0), flat: true, ring: true, r0: 470 * s, r1: 470 * s, from: 0.12, spread: true, w: 62 * s, a: 0.85 }); later(3, () => coil(20, l, { p: V(x, 6, z), d: V(0, 1, 0), flat: true, ring: true, r0: 270 * s, r1: 270 * s, from: 0.15, spread: true, w: 100 * s, a: 0.7 }))
    if (teethN) erupt(teethN, x, z - 10, s, l); debris(20 * s, x, 24, z, 30 * s, l); smoke((l.fire ? 5 : 8) * s, x, 26, z - 10, 1.2 * s, l); sparks(12, x, 40, z - 40, 28 * s, l, 0, 1.1)
    if (l.fire) { fire(4 * s, x, 70, z - 20, 1.25 * s, l, 0, 7); smoke(2, x, 130, z + 20, 1.35 * s, l, 0, SOOT); embers(14, x, 80, z - 30, 1.7 * s, l) } else if (teethN) later(5, () => smoke(4, x, 20, z - 70, 1.35 * s, l))
    light.value.set(x, 60, z - 40); tone.value.set(l.A.r * 1.3, l.A.g * 1.3, l.A.b * 1.3)
  }

  /** dt in seconds of real time. */
  function step(sec) {
    const dt = sec * 60; for (let i = wait.length - 1; i >= 0; i--) if ((wait[i][0] -= dt) <= 0) { const f = wait[i][1]; wait.splice(i, 1); f() }
    for (let i = live.length - 1; i >= 0; i--) { const m = live[i]; m.dt = dt; m.age += dt; const k = m.age / m.life; if (k >= 1) { m.visible = false; live.splice(i, 1) } else m.step(m, k) }
    tone.value.multiplyScalar(0.9 ** dt)
    // butiran, urut saka mburi menyang ngarep
    let n = 0; const [a, b, c, e] = AT.map((x) => x.array); for (const o of B) if (o.on) { if ((o.age += dt) >= o.life) { o.on = false; continue } const q = o.dr ** dt; o.vx *= q; o.vy = o.vy * q - o.g * dt; o.vz *= q; o.x += o.vx * dt + (o.sp ? Math.sin(o.age * 0.25 + o.sd) * o.sp * dt : 0); o.Y += o.vy * dt; o.z += o.vz * dt; if (o.y === 2 && o.Y < 6) { o.Y = 6; o.vy *= -0.4 } }
    for (const y of ORDER) for (const o of B) { if (!o.on || o.y !== y) continue; const i = n++ * 4, k = o.age / o.life; a[i] = o.x; a[i + 1] = o.Y; a[i + 2] = o.z; a[i + 3] = o.s * (o.gr ? 0.45 + o.gr * (1 - (1 - k) ** 3) : y === 4 ? 0.75 + 0.35 * k : y === 2 ? 1 - 0.5 * k : 1); if (y === 2) { b[i] = o.vx * o.len; b[i + 1] = o.vy * o.len; b[i + 2] = o.vz * o.len } else { b[i] = o.r + (y < 2 ? k * 0.5 * Math.sign(o.vx || 1) : 0); b[i + 1] = 0; b[i + 2] = o.sd } b[i + 3] = y; c[i] = o.c.r; c[i + 1] = o.c.g; c[i + 2] = o.c.b; c[i + 3] = o.a; e[i] = o.e.r; e[i + 1] = o.e.g; e[i + 2] = o.e.b; e[i + 3] = k }
    quad.instanceCount = n; dots.visible = n > 0; if (n) for (const x of AT) { x.clearUpdateRanges(); x.addUpdateRange(0, n * 4); x.needsUpdate = true }
    let r = 0; for (const o of stones) { if (!o.on) continue; if ((o.age += dt) > o.life) { o.on = false; continue } o.v.y -= 1.7 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < o.s.y * 0.6) { o.p.y = o.s.y * 0.6; o.v.y *= -0.34; o.v.x *= 0.6; o.v.z *= 0.6; o.w.multiplyScalar(0.6) } o.r.addScaledVector(o.w, dt); const k = Math.min(1, (o.life - o.age) / 10); rocks.setMatrixAt(r, M4.compose(o.p, Q.setFromEuler(EU.set(o.r.x, o.r.y, o.r.z)), V3.copy(o.s).multiplyScalar(k))); rocks.setColorAt(r++, o.c) } rocks.count = r; rocks.visible = r > 0; if (r) rocks.instanceMatrix.needsUpdate = rocks.instanceColor.needsUpdate = true
    let p = 0; for (const o of teeth) { if (!o.on) continue; if ((o.age += dt) > o.life) { o.on = false; continue } if (o.age < 0) continue; const k = o.age / o.life, g = k < 0.16 ? 1 - (1 - k / 0.16) ** 3 : 1 - smoothstep(k, 0.55, 1); spikes.setMatrixAt(p, M4.compose(V3.set(o.x, -4, o.z), Q.setFromEuler(EU.set(0, o.ry, o.a, 'ZYX')), V4.set(o.w, o.h * g + 1, o.w))); spikes.setColorAt(p++, o.c) } spikes.count = p; spikes.visible = p > 0; if (p) spikes.instanceMatrix.needsUpdate = spikes.instanceColor.needsUpdate = true
  }
  const ORDER = [5, 0, 1, 3, 2, 4]
  const wipe = () => { for (const m of [...live, ...sheets]) m.visible = false; live.length = 0; wait.length = 0; for (const l of [B, stones, teeth]) for (const o of l) o.on = false }
  /** Compiles every shader now, so the first cut does not stutter. */
  const warm = (gl, cam) => { const all = [...sheets, waves[0], coils[0], dots, rocks, spikes, cracks[0]], was = all.map((m) => m.visible); for (const m of all) m.visible = true; quad.instanceCount = 0; gl.compile(scene, cam); all.forEach((m, i) => (m.visible = was[i])) }
  return { S, at, step, wipe, cling, takeoff, boom, warm, hit, slam, crack, coil, wave, charge, gust, buildSheet, sheet, sparks, embers, smoke, star, glow, pool, debris, erupt, later }
}
