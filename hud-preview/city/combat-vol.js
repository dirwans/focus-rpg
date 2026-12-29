/* EFEK TARUNG VOLUME — gayane ngetutake Saintia Diaochan: pita tembus kanthi rong pinggir padhang sing mlintir lan mubeng ing ngarep lan mburi awak,
   sorot kaya tabung, inti putih panas, bledug lan watu sing nduwe sisih padhang lan sisih peteng.
   Koordinat = stage.js (X maju, Y munggah, Z adoh). Kabeh kolam digawe sepisan nalika dimuat; ora ana sing digawe nalika tarung.
   Lapisan lawas isih ana ing combat-vfx3d.js: ?fx=old. Tekstur: fx_atlas.webp (derau gawean dhewe + Kenney CC0, tools/make-fx-atlas.py). */
import * as THREE from 'three'
import { optUrl } from '../../src/chars/mecha/opt-assets.js'

const ATLAS = optUrl('/assets/vfx/fx_atlas.webp') // axe_atlas.webp susunane padha, bisa diijolke
const F = 2400, R = Math.random, rnd = (a, b) => a + (b - a) * R(), PI = Math.PI, TAU = PI * 2, UNIT = 680 / 1.93, CT = Math.cos(17 * PI / 180), ST = Math.sin(17 * PI / 180), BOX = { w: 4.8, up: 3.1, dn: 0.7 }
const { clamp, lerp, smoothstep } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const raw = (c) => new THREE.Color(c).convertLinearToSRGB() // werna metu ing layar persis kaya sing ditulis
/** Werna saben gaman: A = awak pita, B = pinggir, L = cahya ing lemah. fire = geni lan kebul (Technician). */
const LOOK = {
  sword: { A: raw('#3f5cff'), B: raw('#a6ebff'), L: raw('#2b48c8') }, axe: { A: raw('#7a36f2'), B: raw('#b4d8ff'), L: raw('#5a2cc0') },
  ranger: { A: raw('#ff1f58'), B: raw('#ffa3bd'), L: raw('#c41644') }, technician: { A: raw('#ff5208'), B: raw('#ffcf62'), L: raw('#c8480c'), fire: true },
}
const SOIL = raw('#a8937c'), SOOT = raw('#4b4046'), ROCK = raw('#8a7d86'), STEEL = raw('#ffd9a0'), WHITE = raw('#ffffff')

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

export function vol3d(st) {
  const cv = document.createElement('canvas'); cv.className = 'fx3d'; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;margin:0;pointer-events:none'; st.cv.after(cv)
  const gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.setClearColor(0, 0)
  const S = new THREE.Scene(), cam = new THREE.Camera(); cam.matrixAutoUpdate = false
  const map = new THREE.TextureLoader().load((window.ARCADE_BASE || '') + ATLAS); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter
  const C3 = window.COMBAT3D, gfx = () => C3?.gfx || 'high', low = () => gfx() === 'low', share = () => (low() ? 0.4 : gfx() === 'medium' ? 0.7 : 1)
  if (C3) C3.vol = true // combat-fx.js: pita, sorot, bal lan ring lawas ora digambar; cahya ing awak tetep
  const actor = (h) => C3?.actors?.get(h.i + ':' + h.cls), isAxe = (h) => /^axe/.test(actor(h)?.weaponId || h.equip?.weapon || ''), lookOf = (h) => LOOK[h.cls === 'warrior' ? (isAxe(h) ? 'axe' : 'sword') : h.cls] || LOOK.sword
  const add = (m, order) => { m.frustumCulled = false; m.renderOrder = order; S.add(m); return m }, live = []

  // ---------- topeng awak: gambar hero dadi alangan, dadi pita ing mburine ketutup tenanan (High lan Medium)
  const masks = new Map(), PLANE = new THREE.PlaneGeometry(1, 1), maskOf = (key) => { let m = masks.get(key); if (!m) { const t = new THREE.Texture(); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; m = add(new THREE.Mesh(PLANE, mat({ map: { value: t } }, 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelMatrix*vec4(position,1.); }', 'varying vec2 u; void main(){ if(texture2D(map,u).a<.5) discard; gl_FragColor=vec4(0.); }', { colorWrite: false, depthWrite: true, transparent: false, blending: THREE.NoBlending })), -9); m.visible = false; m.tex = t; m.want = 0; masks.set(key, m) } return m }
  if (C3) C3.onHero = (ctx, canvas) => { const m = maskOf(ctx.key); if (!m.want || low()) return; if (m.w !== canvas.width || m.h !== canvas.height) { m.tex.dispose(); m.w = canvas.width; m.h = canvas.height } m.tex.image = canvas; m.tex.needsUpdate = true; m.fresh = true }

  // ---------- pita gaman: ngetutake dalane bilah tenanan
  const LIFE = { sword: 11, axe: 14 }, KEEP = 22, CUT = 8, MAXV = KEEP * CUT + 2, STRIPS = 4
  const trails = Array.from({ length: 2 }, () => trail()) // paling akeh loro Warrior
  function trail() {
    const g = new THREE.BufferGeometry(), N = MAXV * 2 * STRIPS, pos = new Float32Array(N * 3), d = new Float32Array(N * 4), e = new Float32Array(N * 3), ix = new Uint16Array((MAXV - 1) * 6 * STRIPS)
    const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b }, aP = at('position', pos, 3), aD = at('d', d, 4), aE = at('e', e, 3); g.setIndex(new THREE.BufferAttribute(ix, 1).setUsage(THREE.DynamicDrawUsage))
    const m = add(new THREE.Mesh(g, mat({ map: { value: map }, A: { value: raw('#fff') }, B: { value: raw('#fff') }, seed: { value: 0 } }, 'attribute vec4 d; attribute vec3 e; varying vec4 k; varying vec2 q; void main(){ k=d; q=e.yz; gl_Position=projectionMatrix*vec4(position,1.); gl_Position.z+=(e.x-60.)*.00027*gl_Position.w; }',
      `uniform vec3 A,B; uniform float seed; varying vec4 k; varying vec2 q; void main(){ float u=k.x, y=k.y, s=k.z+seed, c=1.-u; if(q.y<.5){ vec4 b=band(A,B,y,s,q.x,smoothstep(1.,.35,u)*k.w,u*1.05-.1); float head=smoothstep(.18,0.,u)*k.w; b.rgb+=vec3(1.)*head*smoothstep(-.03,.05,y)*smoothstep(1.03,.95,y)*.28; gl_FragColor=b; return; }
      // awak sabetan kapak: lembaran amba sing mlengkung, padhang ing pucuk, suwek ing buntut
      float n=noi(vec2(s*.8,y*.9)), h=fib(vec2(s*.42,y*1.3+n*.12)), n2=noi(vec2(s*2.1+.4,y*2.3)), wave=1.-(.4+n)*.10*(.2+u), o=y-wave, torn=smoothstep(u*1.25-.28,u*1.25+.05,h*.5+n*.3+y*.3), low=smoothstep(0.,.2+u*.4,y-(1.-h)*(.2+.5*u)), in_=torn*low*smoothstep(.02,-.05,o)*smoothstep(1.,.6,u);
      float bow=y*1.25-.62, nz=sqrt(max(0.,1.-bow*bow)), lit=clamp(.30+.75*dot(normalize(vec3(bow,(n2-.5)*.9,nz)),normalize(vec3(-.55,.35,.62))),0.,1.3), rim=hold(o+.03,.042)*(.55+.55*n)*c, in2=hold(y-.42-.1*n,.05)*.35*c, halo=exp(-max(o,0.)*13.)*step(0.,o)*smoothstep(1.3,1.1,y)*c*c;
      vec3 col=mix(A*.34,mix(A,B,.28)*1.08,lit*.75+h*.25); col=mix(col,B,clamp(h*h*c*.5+in2,0.,1.)); float al=in_*(.30+.36*h+.18*lit), r=rim*torn*(1.-smoothstep(.75,1.,u));
      vec3 o_=col*al*1.2+mix(B,vec3(1.),clamp(r*c*1.1,0.,1.))*r*1.1+B*smoothstep(.16,0.,u)*in_*.35+mix(A,B,.3)*halo*torn*.5; gl_FragColor=vec4(o_,clamp(al*.9+r*.45,0.,1.))*k.w; }`)), 5); m.visible = false
    const P = Array.from({ length: KEEP }, () => ({ age: 0, gx: 0, gy: 0, an: 0, r0: 0, r1: 0, dz: 0, k: 0, s: 0, end: true })), KS = ['gx', 'gy', 'r0', 'r1', 'dz', 'an'], E = Object.fromEntries(KS.map((k) => [k, new Float32Array(KEEP)]))
    const q = { n: 0, on: false, axe: false, mesh: m, tip: V(), vy: 0, h: null, z: 0, life: 9 }
    q.put = (gx, gy, bx, by, dz, k) => { if (q.on && q.n > 1 && Math.hypot(bx - q.tip.x, by - q.tip.y) < 34) { P[0].age = 0; return } // hitstop: gamane mung geter
      const o = P[(q.n = Math.min(KEEP, q.n + 1)) - 1]; for (let i = q.n - 1; i > 0; i--) P[i] = P[i - 1]; P[0] = o; let an = Math.atan2(by - gy, bx - gx), s = 0; const b = P[1], L = Math.hypot(bx - gx, by - gy)
      if (q.on && q.n > 1) { an += Math.round((b.an - an) / TAU) * TAU; s = b.s + Math.abs(an - b.an) + Math.hypot(gx - b.gx, gy - b.gy) / 500 } else { m.material.uniforms.seed.value = R() * 9; q.seed = rnd(0, TAU) }
      Object.assign(o, { age: 0, gx, gy, an, dz, k, s, r0: L * 0.4, r1: L, end: !q.on }); q.on = true; q.vy = by - q.tip.y; q.tip.set(bx, by, dz) }
    const cr = (e, i, j, t) => { const a = e[i && !P[i - 1].end ? i - 1 : i], b = e[i], c = e[i + 1], d = e[j]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) }, up = smoothstep
    let v = 0, it = 0, first = 0
    const emit = (x, y, dz, wx, wy, wz, y0, y1, u, s, k, f, kind) => { // siji irisan: titik tengah + separo amba, dijembarake kanggo cahyane
      for (let j = 0; j < 2; j++) { const yy = j ? y1 : y0, o = v * 2 + j, w = yy * 2 - 1, Y = y + wy * w; pos[o * 3] = x + wx * w; pos[o * 3 + 1] = Y > 0 ? Y : Y * 0.35; pos[o * 3 + 2] = q.z; d[o * 4] = u; d[o * 4 + 1] = yy; d[o * 4 + 2] = s; d[o * 4 + 3] = k; e[o * 3] = dz + wz * w; e[o * 3 + 1] = f; e[o * 3 + 2] = kind }
      if (v > first) { const a = v * 2 - 2; ix[it++] = a; ix[it++] = a + 1; ix[it++] = a + 2; ix[it++] = a + 1; ix[it++] = a + 3; ix[it++] = a + 2 } v++ }
    q.step = (dt) => { let n = q.n; for (let i = 0; i < n; i++) P[i].age += dt; while (n && P[n - 1].age > q.life) n--; q.n = n; if (n < 2) { m.visible = false; return false }
      for (const k of KS) { const e = E[k]; for (let i = 0; i < n; i++) e[i] = P[i][k]; for (let p = k === 'an' ? 1 : 5; p--;) { let was = e[0]; for (let i = 1; i < n - 1; i++) { const me = e[i]; if (!P[i].end && !P[i - 1].end) e[i] = (was + 2 * me + e[i + 1]) / 4; was = me } } }
      v = it = 0; const fine = low() ? 4 : CUT, S0 = P[0].s, lift = Math.min(1, P[0].age / 5), ex = q.axe
      const strips = low() ? 2 : 3 // 0 = lembaran sabetan, 1.. = pita sing mubeng ing pinggire
      for (let sN = 0; sN < strips; sN++) { first = v; for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1]; if (a.end) { if (v > first) break; continue } const j = i + 2 < n && !b.end ? i + 2 : i + 1, lastOne = i === n - 2 || b.end
        for (let h = 0; h < fine + (lastOne ? 1 : 0); h++) { const t = h / fine, u = Math.min(1, (a.age + (b.age - a.age) * t) / q.life), an = cr(E.an, i, j, t), gx = cr(E.gx, i, j, t), gy = cr(E.gy, i, j, t), r1 = cr(E.r1, i, j, t), r0 = cr(E.r0, i, j, t), dz = cr(E.dz, i, j, t), s = a.s + (b.s - a.s) * t, back = S0 - s, ca = Math.cos(an), sa = Math.sin(an)
          const ends = up(s, 0, 0.5) * lerp(1, up(back, 0, 0.5), lift), k = (a.k + (b.k - a.k) * t) * up(s, 0, 0.3)
          if (sN === 0) { const thin = Math.max(1 - up(s, 0, 1.1), lift * (1 - up(back, 0, 0.7)), 0.7 * u * u), R1 = r1 * 1.04, in0 = ex ? r0 : r1 * 0.66, lo = in0 + (R1 - in0) * thin, mid = (lo + R1) / 2, w = (R1 - lo) / 2; emit(gx + ca * mid, gy + sa * mid, dz, ca * w, sa * w, 0, 0, 1.3, u, s, k * (0.3 + 0.7 * up(back, 0, 0.28)) * (ex ? 1 : 0.95), 1, 1); continue }
          // pita sing mlintir: ambane muter saka arah bilah menyang arah jero
          const main = !ex && sN === 1, th = main ? 0.2 + back * 1.3 : (ex ? 2.5 : 3) * s + sN * 2.4 + q.seed, off = main ? 0 : (ex ? 0.12 : 0.085) * r1 * Math.min(1, back * 1.4), w = ((main ? 0.062 : ex ? 0.05 : 0.03) * ends * (1 - 0.35 * u)) * r1 + 1
          const co = Math.cos(th), si = Math.sin(th), rc = (main ? r1 - w * 0.6 : r1 * 0.94) + off * co, zc = off * si, face = main ? co : -si, open = 0.42 + 0.58 * Math.abs(face) ** 1.5 // jero Z ing layar katon mudhun ST; amba ora tau nganti nyilang
          emit(gx + ca * rc, gy + sa * rc - ST * zc, dz - zc, ca * w * open, sa * w * open, -w * (main ? si : co), -0.55, 1.55, u, s * 1.3 + sN, k * (main ? 1 : 0.85) * Math.min(1, ends * 1.4), clamp(face * 1.4, -1, 1), 0) } if (lastOne) break } }
      m.visible = it > 0; if (it) { g.setDrawRange(0, it); aP.needsUpdate = aD.needsUpdate = aE.needsUpdate = true; g.index.needsUpdate = true } return it > 0 }
    q.clear = () => { q.n = 0; q.on = false; m.visible = false }
    return q
  }

  // ---------- gelang lan spiral: siji pita mubeng sumbu P -> P + D * L. Dienggo ing awak, sorot, kena, lan lemah
  const HG = (() => { const n = 72, p = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) p.push(i / n, j, 0); for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g })()
  const coils = Array.from({ length: 16 }, () => { const m = add(new THREE.Mesh(HG, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, P: { value: V() }, D: { value: V() }, N: { value: V() }, M: { value: V() }, g: { value: new THREE.Vector4() }, q: { value: new THREE.Vector4() }, fx: { value: new THREE.Vector4() } },
    `uniform vec3 P,D,N,M; uniform vec4 g,q,fx; varying vec4 k; void main(){ // g: dawa, r0, r1, puteran | q: fase, amba, buka, tutup | fx: urip, suwek, ring?, mburi peteng
      float u=position.x, y=position.y*2.1-.55, a=u*g.w*6.28318+q.x, r=mix(g.y,g.z,u), w0=smoothstep(q.w,q.w+.18,u)*smoothstep(q.z,q.z-.18,u), w=q.y*mix(w0,1.,fx.z); vec3 p=P+D*(g.x*u+(y-.5)*w)+(N*cos(a)+M*sin(a))*r; if(p.y<3.) p.y=3.;
      k=vec4(y,u*g.w*1.4+q.x*.3,-sin(a),mix(smoothstep(0.,.25,w0),1.,fx.z)); gl_Position=projectionMatrix*vec4(p,1.); gl_Position.z-=.008*gl_Position.w; }`,
    'uniform vec3 A,B; uniform vec4 fx; varying vec4 k; void main(){ float f=k.z; gl_FragColor=band(A,B,k.x,k.y,f,fx.x*k.w*mix(fx.w,1.,smoothstep(-.3,.3,f)),fx.y); }')), 4); m.visible = false; return m })
  /** o: p, d = titik lan arah sumbu; L, r0, r1, turns, w; ring = gelang wutuh; flat = ing lemah; h = ngetutake hero; grow(k) = owahan saben gambar. */
  const coil = (life, look, o) => { const m = coils.find((c) => !c.visible) || coils.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)), U = m.material.uniforms; m.visible = true; m.age = m.dt = 0; m.life = life; m.o = o; U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b)
    U.P.value.copy(o.p); const d = U.D.value.copy(o.d).normalize(); if (Math.abs(d.y) > 0.8 && !o.free) { U.N.value.set(1, 0, 0); U.M.value.set(0, 0, o.flat ? 1 : 0.6) } else { U.N.value.set(-d.y, d.x, 0); U.M.value.set(d.x * 0.42, d.y * 0.42 - 0.34, 0.6) }
    U.q.value.x = o.ph ?? rnd(0, TAU); if (!live.includes(m)) live.push(m); m.step = stepCoil; stepCoil(m, 0); return m }
  const stepCoil = (m, k) => { const o = m.o, U = m.material.uniforms, e = 1 - (1 - k) ** 3, wide = o.spread ? e : 1; if (o.h) U.P.value.set(o.h.X ?? o.p.x, o.p.y, o.h.Z ?? o.p.z)
    U.g.value.set((o.L || 0) * (o.rise ? e : 1), lerp(o.r0 * (o.from ?? 1), o.r0, wide), lerp(o.r1 * (o.from ?? 1), o.r1, wide), o.turns || 1); U.q.value.x += (o.spin ?? 0.12) * m.dt; U.q.value.y = o.w * (o.ring ? 1 - 0.55 * k : 1); U.q.value.z = o.ring ? 2 : Math.min(1.2, k * 2.6 + 0.15) + 0.001; U.q.value.w = o.ring ? -1 : Math.max(-0.2, (k - 0.45) * 2.2)
    U.fx.value.set((o.a ?? 1) * Math.min(1, k * 8 + 0.4) * (1 - smoothstep(k, 0.55, 1)), k * 0.75 - 0.05, o.ring ? 1 : 0, low() && o.h ? 0.15 : 0.6) }

  // ---------- sorot lan peluru: tabung cahya, kulite muter
  const beams = Array.from({ length: 8 }, () => { const m = add(new THREE.Mesh(PLANE, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, P: { value: V() }, Q: { value: V() }, g: { value: new THREE.Vector4() } },
    `uniform vec3 P,Q; uniform vec4 g; varying vec3 k; void main(){ vec4 a=projectionMatrix*vec4(P,1.), b=projectionMatrix*vec4(Q,1.); vec2 A2=a.xy/a.w*vec2(1.7778,1.), B2=b.xy/b.w*vec2(1.7778,1.), d=B2-A2; float L=max(length(d),1e-4); d/=L; float w=g.x*projectionMatrix[1][1]/mix(a.w,b.w,.5); // amba ing layar
      float x=position.x*2., v=position.y+.5, ext=w*1.2; vec2 p=mix(A2-d*ext,B2+d*ext,v)+vec2(-d.y,d.x)*x*w; k=vec3(x,(v*(L+2.*ext)-ext)/w,L/w); gl_Position=vec4(p/vec2(1.7778,1.),mix(a.z/a.w,b.z/b.w,v)-.02,1.); }`,
    `uniform vec3 A,B; uniform vec4 g; varying vec3 k; void main(){ // g: amba, urip, geni?, wektu
      float l=k.y, fire=g.z, past=max(max(l-k.z,-l),0.), x=length(vec2(k.x,past))*(k.x<0.?-1.:1.), tail=mix(1.,clamp(l/max(k.z,.01),0.,1.),.25), cap=1., r=mix(.42,.30,fire)*mix(.35,1.,tail)*mix(1.,smoothstep(k.z+.3,k.z-1.4,l)*.75+.25,fire); float n=noi(vec2(l*.16-g.w*.09,x*.6+.3)); r*=1.+fire*(n-.45)*.9;
      float q=clamp(x/r,-1.,1.), nz=sqrt(1.-q*q), th=asin(q); float skin=fib(vec2(l*.10-g.w*.10,th*.42+l*.05+g.w*.03)), in_=smoothstep(1.,.86,abs(x)/r), fres=pow(1.-nz,1.6), core=exp(-x*x/(r*r)*mix(9.,5.,fire))*mix(1.,.55+.8*n,fire), lit=.6+.5*(q*-.5+nz*.6);
      vec3 c=mix(A*.7,mix(A,B,.45),skin)*lit; float al=in_*(.40+.4*skin+.3*fres)*mix(1.,.62,fire); vec3 o=c*al+mix(B,vec3(1.),.35)*fres*in_*(.75-.35*fire)+mix(B,vec3(1.),smoothstep(.25,.8,core))*core*1.15+mix(A,B,.25)*exp(-max(abs(x)-r,0.)*5.5)*(1.-in_)*.42*smoothstep(1.,.6,abs(x)); gl_FragColor=vec4(o,clamp(al*.8+core*.5,0.,1.))*cap*g.y; }`)), 6); m.visible = false; return m })
  /** Peluru (bolt) utawa sorot saka a menyang b. */
  const shot = (look, a, b, w, travel, hold) => { const m = beams.find((c) => !c.visible) || beams.reduce((p, q) => (p.age / p.life > q.age / q.life ? p : q)), U = m.material.uniforms; m.visible = true; m.age = 0; m.life = travel + hold; m.o = { a: a.clone(), b: b.clone(), w, travel, hold, look }; U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b); if (!live.includes(m)) live.push(m); m.step = stepShot; stepShot(m, 0); return m }
  const stepShot = (m) => { const o = m.o, U = m.material.uniforms, t = Math.min(1, (m.age + 0.6) / o.travel), beam = o.hold > 3, out = clamp((m.age - o.travel) / o.hold, 0, 1), L = o.a.distanceTo(o.b); U.Q.value.lerpVectors(o.a, o.b, t); U.P.value.lerpVectors(o.a, o.b, beam ? 0 : Math.max(0, t - Math.min(0.5, (look(o).fire ? 300 : 420) / L)))
    U.g.value.set(o.w * (beam ? (1 - out) ** 0.7 * (1 + 0.08 * Math.sin(m.age * 2.6)) + 0.05 : 1), beam ? 1 - out * out : 1 - out, look(o).fire ? 1 : 0, m.age) }, look = (o) => o.look

  // ---------- butiran: siji gambar kanggo kabeh. 0 bledug, 1 geni, 2 cetusan, 3 cahya, 4 bintang kilat, 5 cahya ing lemah
  const MAX = 230, quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3])
  const AT = ['a', 'b', 'c', 'e'].map((n) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(n, x); return x })
  const dots = add(new THREE.Mesh(quad, mat({ map: { value: map } }, `attribute vec4 a,b,c,e; varying vec2 p; varying vec4 C,E; varying vec3 q; void main(){ // a: panggonan, ukuran | b: arah / puteran, jinis | c: werna, padhang | e: werna 2, wektu
      p=position.xy; C=c; E=e; float y=b.w; q=vec3(y,b.z,b.x); vec3 w=a.xyz; if(y>1.5&&y<2.5){ vec3 d=b.xyz; w+=d*p.y+normalize(vec3(-d.y,d.x,0.)+1e-5)*p.x*a.w; q.z=0.; } else if(y>4.5) w+=vec3(p.x*a.w,0.,p.y*a.w*.9); else { float s=sin(b.x), o=cos(b.x); w.xy+=mat2(o,s,-s,o)*p*a.w*(y>3.5?1.:1.); } gl_Position=projectionMatrix*vec4(w,1.); gl_Position.z-=.004*gl_Position.w; }`,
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
  const solid = (geo, n, fs, o, order) => { const m = add(new THREE.InstancedMesh(facet(geo), mat({ map: { value: map }, lp: light, lc: tone }, 'varying vec3 N,C,W; varying float h; void main(){ mat4 m=instanceMatrix; N=normalize(mat3(m)*(normal/vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz)))); C=instanceColor; h=position.y; vec4 w=m*vec4(position,1.); W=w.xyz; gl_Position=projectionMatrix*w; }', `uniform vec3 lp,lc; varying vec3 N,C,W; varying float h; void main(){ vec3 n=normalize(N), d=lp-W; float sun=max(0.,dot(n,normalize(vec3(-.5,.75,-.45)))), g=max(0.,dot(n,normalize(d))*.6+.4)*exp(-dot(d,d)/90000.); ${fs} }`, o), n), order); m.setColorAt(0, new THREE.Color()); m.count = 0; return m }
  const rocks = solid(new THREE.DodecahedronGeometry(1, 0), 60, 'vec3 c=C*(.26+.95*sun)+lc*g*1.1; gl_FragColor=vec4(c,1.);', { depthWrite: true }, 2)
  const spikes = solid(new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0.5, 0), 14, 'float f=1.-abs(n.z), tip=smoothstep(.1,1.,h); vec3 c=mix(C*.42,C*1.1,sun*.8+.15)+vec3(.62,.86,1.)*(pow(f,2.2)*.8+tip*.7)+lc*g*(1.-h)*.9; float a=mix(.9,.6,tip)*smoothstep(-.02,.1,h); gl_FragColor=vec4(c*a,a*.9);', {}, 3)
  const stones = Array.from({ length: 60 }, () => ({ on: false, p: V(), v: V(), r: V(), w: V(), s: V(), age: 0, life: 1, c: new THREE.Color() })); let si = 0
  const debris = (n, x, y, z, pow, look, way = 0, s = 1) => { for (let i = many(n); i--;) { const o = stones[si++ % 60], a = rnd(0, TAU), v = rnd(0.3, 1) * pow, k = rnd(5, 19) * s; o.on = true; o.age = 0; o.life = rnd(34, 58); o.p.set(x + rnd(-40, 40), Math.max(12, y), z + rnd(-30, 30)); o.v.set(Math.cos(a) * v * 0.8 + way * pow * 0.5, rnd(0.35, 1.2) * pow, Math.sin(a) * v * 0.5); o.r.set(a, a * 3, a * 2); o.w.set(rnd(-0.35, 0.35), rnd(-0.3, 0.3), rnd(-0.35, 0.35)); o.s.set(k, k * rnd(0.6, 0.9), k * rnd(0.7, 1.1)); o.c.copy(ROCK).multiplyScalar(rnd(0.75, 1.1)) } }
  const teeth = Array.from({ length: 14 }, () => ({ on: false, x: 0, z: 0, h: 0, w: 0, a: 0, age: 0, life: 1, ry: 0, c: new THREE.Color() })); let ti = 0
  const erupt = (n, x, z, s, look) => { n = low() ? Math.ceil(n * 0.55) : n; for (let i = 0; i < n; i++) { const o = teeth[ti++ % 14], q = n > 1 ? i / (n - 1) * 2 - 1 : 0; o.on = true; o.age = -Math.abs(q) * 3; o.life = rnd(20, 28); o.x = x + q * 250 * s + rnd(-18, 18); o.z = z + rnd(-60, 70) * s; o.h = (500 - Math.abs(q) * 300) * s * rnd(0.75, 1.15); o.w = o.h * rnd(0.085, 0.125) + 8; o.a = -q * 0.62 + rnd(-0.1, 0.1); o.ry = rnd(0, 6); o.c.copy(look.A).lerp(look.B, 0.3) } }

  // ---------- retakan
  const FLOOR = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), cracks = Array.from({ length: 3 }, () => { const m = add(new THREE.Mesh(FLOOR, mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, t: { value: 0 } }, 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelMatrix*vec4(position,1.); }',
    `uniform vec3 A,B; uniform float t; varying vec2 u; void main(){ vec2 p=u*2.-1.; float r=length(p); vec2 q=vec2(.003,.005), k=vec2(.494,.99); float w=texture2D(map,q+u*k).r, w2=texture2D(map,q+(u+vec2(-.007,.011))*k).r, n=noi(u*2.), grow=smoothstep(r-.1,r+.03,t*11.), o=smoothstep(1.,.72,t), g=exp(-t*7.), c=smoothstep(.15,.6,w)*grow*o, lip=smoothstep(.2,.6,w2)*(1.-smoothstep(.1,.4,w))*grow*o, pit=smoothstep(.55,.0,r+(n-.5)*.4)*grow*o;
    vec3 l=mix(A,mix(B,vec3(1.),g*.6),smoothstep(.3,.95,w))*c*g*2.1+A*pit*g*.75+vec3(.62,.53,.45)*lip*.38; gl_FragColor=vec4(l,clamp(c*(1.-g*.7)*.9+pit*.38+lip*.2,0.,1.)); }`)), 0); m.visible = false; return m }); let ci = 0
  const crack = (x, z, s, look, life = 120) => { const m = cracks[ci++ % 3], U = m.material.uniforms; m.visible = true; m.age = 0; m.life = life; m.position.set(x, 2, z); m.scale.set(s, 1, s); m.rotation.y = rnd(0, TAU); U.A.value.set(look.A.r, look.A.g, look.A.b); U.B.value.set(look.B.r, look.B.g, look.B.b); if (!live.includes(m)) live.push(m); m.step = (q, k) => { U.t.value = k } }

  // ---------- tameng: kubah mlengkung ing ngarep awak, pinggire padhang, gelombang saka titik kena
  const shield = add(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, PI * 0.5, PI, 0.12 * PI, 0.72 * PI), mat({ map: { value: map }, A: { value: V() }, B: { value: V() }, t: { value: 0 }, a: { value: 1 }, sx: { value: 1 } }, 'uniform float sx; varying vec3 N; varying vec2 u; void main(){ u=uv; vec3 p=position; p.x=abs(p.x)*sx; N=normalize(vec3(p.x,p.y,p.z)); vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*w; gl_Position.z-=.01*gl_Position.w; }',
    `uniform vec3 A,B; uniform float t,a,sx; varying vec3 N; varying vec2 u; float hex(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.8660254)),p.x); }
    void main(){ vec3 n=normalize(N); float fr=pow(1.-abs(n.z),1.7), far=step(0.,n.z); vec2 p=(u-.5)*vec2(22.,15.), s=vec2(1.,1.7320508), g=mod(p,s)-s*.5, h=mod(p-s*.5,s)-s*.5; if(dot(h,h)<dot(g,g)) g=h; float r=distance(n,normalize(vec3(sx,.05,-.35))), line=smoothstep(.40,.5,hex(g)), wave=hold(r-t*2.2,.16), e=smoothstep(0.,.16,u.y)*smoothstep(1.,.84,u.y)*smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x), f=(1.-t)*(1.-t*.4), hot=exp(-r*r*16.)*(1.-t);
      float q=(fr*.95+line*(.3+wave*1.1)+wave*.45+.13)*mix(1.,.35,far); vec3 c=mix(A,B,clamp(fr+wave*.7,0.,1.)); c=mix(c,vec3(1.),clamp(hot+wave*line*.5,0.,1.)); gl_FragColor=vec4(c*(q+hot),q*.42)*e*f*a; }`)), 5); shield.visible = false
  function block(h, strong) { const l = h.cls === 'warrior' ? LOOK.sword : lookOf(h), X = h.X ?? st.wx, z = h.Z ?? st.z, d = h.D ?? 1, U = shield.material.uniforms, U2 = 330; U.A.value.set(l.A.r, l.A.g, l.A.b); U.B.value.set(l.B.r, l.B.g, l.B.b); U.sx.value = d; U.a.value = strong ? 1.5 : 1; shield.position.set(X + d * 40, 370, z); shield.scale.set(U2, 350, 250); shield.visible = true; shield.age = 0; shield.life = strong ? 24 : 20; if (!live.includes(shield)) live.push(shield); shield.step = (m, k) => { U.t.value = k; m.scale.setScalar(1).set(U2 * (0.92 + 0.1 * k), 350 * (0.94 + 0.08 * k), 250) }
    if (strong) { const x = X + d * 350; coil(16, l, { p: V(x, 400, z - 60), d: V(d, 0, 0), ring: true, r0: 210, r1: 210, from: 0.25, spread: true, w: 34 }); star(9, l, x, 400, z - 90, 230); sparks(14, x, 400, z - 90, 22, l, d * 0.5); smoke(4, X - d * 60, 14, z - 20, 0.7, l, -d); pool(16, l, x, z, 330) } }

  // ---------- resep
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
  const wait = [], later = (t, fn) => wait.push([t, fn])
  const keyOf = (s, mv) => { const m = s.set.moves; for (const k in m) if (m[k] === mv) return k; return 'light' }
  /** Titik sasaran saiki, koordinat stage. */
  const foeAt = (s, out, gun) => { const t = s.tgt && !s.tgt.dead ? s.tgt : null, d = s.dir < 0 ? -1 : 1; if (!t) return null; const boss = t.d.boss; return out.set(boss ? (gun ? s.fx2w(t.e.x) - (t.way || -1) * (t.d.off || 0) : s.wx + d * 430) : s.fx2w(t.e.x), boss ? (gun ? 620 : 330) : 170 * t.size - Math.min(0, t.e.y || 0), t.z) }

  /** Saben gambar: ngetutake gaman lan moncong saben hero. */
  const T1 = V(), T2 = V()
  function follow() {
    let tn = 0
    for (const h of st.party) { const a = actor(h); st.as(h, () => {
      h.X = st.wx; h.Z = st.z; h.D = st.dir < 0 ? -1 : 1; const mv = st.mv, f = st.f || 0, was = h.fm === mv && f >= h.ff ? h.ff : -1, at = (n) => n != null && was < n && f >= n, l = lookOf(h); h.fm = mv; h.ff = f; const tr = h.cls === 'warrior' ? trails[tn++ % 2] : null
      if (!a || st.dead || !mv) { if (tr) tr.on = false; return } const key = keyOf(st, mv), k = UNIT * (st.hs || 1), sx = a.mirror ? -1 : 1, w = a.P.weapon(), X = (v) => st.wx + sx * v.x * k, Y = (v) => (v.y * CT - v.z * ST) * k
      if (mv.gap != null && (key === 'heavy' || key === 'special') && at(mv.fire ? (mv.charge ? mv.charge[0] : 1) : 2)) for (let i = 0; i < (low() ? 1 : 2); i++) coil(key === 'heavy' ? 30 : 22, l, { h, p: V(st.wx, 30, st.z), d: V(0, 1, 0), L: 560, r0: 270, r1: 170, turns: 1.35, w: i ? 22 : 42, ph: i * PI + (h.D < 0 ? PI : 0), spin: 0.1 * h.D, a: i ? 0.6 : 0.8, rise: false }) // pita mubeng awak
      if (key === 'sGuard' && !mv.evade && at(2)) block(h, false)
      if (tr) { tr.h = h; tr.axe = isAxe(h); tr.life = tr.axe ? LIFE.axe : LIFE.sword; tr.z = st.z; const U = tr.mesh.material.uniforms; U.A.value.copy(l.A); U.B.value.copy(l.B)
        if (!w.b || !mv.trail || f < mv.trail[0] - 1 || f > mv.trail[1] + 1) { tr.on = false; return }
        const q = 0.48; T1.set(w.a.x - (w.b.x - w.a.x) * q, w.a.y - (w.b.y - w.a.y) * q, w.a.z - (w.b.z - w.a.z) * q); tr.put(X(T1), Y(T1), X(w.b), Y(w.b), -w.b.z * k, (tr.axe ? 0.4 : 0.55) + (tr.axe ? 0.6 : 0.45) * smoothstep(f, mv.trail[0] - 1, Math.max(mv.trail[0] + 1, mv.hit[0]))); return }
      if (!mv.fire || !w.muzzle) return; const m = T1.set(X(w.muzzle), Y(w.muzzle), st.z), s = mv.big || 1, D = T2.set(sx * w.dir.x, w.dir.y * CT - w.dir.z * ST, 0).normalize().clone()
      if (mv.charge && f >= mv.charge[0] && f <= mv.charge[1] && was !== f) { const c = (f - mv.charge[0]) / (mv.charge[1] - mv.charge[0]); if (Math.floor(f) % 2 === 0) { glow(5, l, m.x, m.y, m.z - 20, 50 + 110 * c, 0.7); const q = rnd(0, TAU), r = rnd(120, 230); dot(2, 9, l.B, WHITE, m.x + Math.cos(q) * r, m.y + Math.sin(q) * r, m.z, 4, { vx: -Math.cos(q) * r / 9, vy: -Math.sin(q) * r / 9, dr: 1, len: 1.6 }); if (l.fire && Math.floor(f) % 4 === 0) fire(1, m.x, m.y, m.z, 0.3 + 0.35 * c, l, 0, 2) } if (at(mv.charge[0] + 7) || at(mv.charge[0] + 14)) coil(13, l, { p: m.clone(), d: D, ring: true, r0: 30, r1: 30, from: 5, spread: true, w: 24, spin: 0.3 }) }
      for (const n of mv.fire) if (at(n)) { const b = foeAt(st, V(), true) || m.clone().addScaledVector(D, 1700); const big = s > 2, beam = mv.beam && n > (mv.ray || 0), wd = (l.fire ? 62 : 44) * (beam ? 1.25 : 1) * s ** 0.75, L = b.distanceTo(m), dir = b.clone().sub(m).normalize(); h.shot = b.clone()
        shot(l, m, b, wd, mv.travel || 4, beam ? 8 * mv.beam : 2)
        star(big ? 10 : 6, l, m.x + D.x * 20, m.y + D.y * 20, m.z - 20, 110 * s); glow(7, l, m.x, m.y, m.z - 10, 105 * s ** 0.7, 0.7); pool(9, l, m.x + D.x * 90, st.z, 230 * s ** 0.6, 0.4); sparks(5 * s, m.x, m.y, m.z, 15 * s ** 0.5, l, D.x * 1.6, D.y * 1.6 + 0.1)
        coil(9 + 3 * s, l, { p: m.clone().addScaledVector(D, 26), d: D, ring: true, r0: 46 * s ** 0.8, r1: 46 * s ** 0.8, from: 0.3, spread: true, w: 18 * s ** 0.6 })
        if (l.fire) { fire(2 * s, m.x + D.x * 40, m.y + D.y * 40, m.z, 0.45 * s ** 0.6, l, D.x * 16, D.y * 16, 0.6); smoke(1.5 * s, m.x, m.y + 10, m.z + 10, 0.45 * s ** 0.5, l, -h.D, SOOT); for (let i = 1; i < (beam ? 5 : 3); i++) { const q = i / (beam ? 5 : 3); later(q * (mv.travel || 4) + 1, () => { smoke(1, lerp(m0.x, b.x, q), lerp(m0.y, b.y, q), lerp(m0.z, b.z, q), 0.75, l, 0, SOOT); embers(1.4, lerp(m0.x, b.x, q), lerp(m0.y, b.y, q), m0.z, 0.4, l) }) } const m0 = m.clone() } else smoke(1, m.x, m.y, m.z + 10, 0.32, l, -h.D)
        if (beam && !low()) { const life = (mv.travel || 4) + 7 * mv.beam; if (!l.fire || big) for (let i = 0; i < (big ? 2 : 1); i++) coil(life + 3, l, { p: m.clone(), d: dir, L, r0: wd * 0.62, r1: wd * (big ? 0.95 : 0.75), turns: L / (big ? 420 : 300), w: big ? 34 : 17, ph: i * PI, spin: -0.35, a: 0.85 }) ; if (big) for (let i = 1; i < 4; i++) later(i * 1.5, () => coil(14, l, { p: m1.clone().addScaledVector(dir, L * i * 0.24), d: dir, ring: true, r0: wd * (1.5 - i * 0.18), r1: wd * (1.5 - i * 0.18), from: 0.4, spread: true, w: 26 })); const m1 = m.clone() }
        light.value.copy(m); tone.value.set(l.A.r, l.A.g, l.A.b) } }) }
  }

  const at0 = st.onHit
  st.onHit = function (mv, f) {
    const h = this.me, gun = this.kind === 'gun', d = this.dir < 0 ? -1 : 1, z = this.z, key = keyOf(this, mv), last = f === mv.hit[mv.hit.length - 1], big = key === 'heavy' ? 3 : mv.impact || mv.slam || key === 'special' ? 2 : 1, l = lookOf(h), t = foeAt(this, V(), gun), X = this.wx
    const r = at0.call(this, mv, f)
    try {
      if (t) hit(t.x + rnd(-25, 25), t.y + rnd(-20, 35), t.z, big, l, d, gun); else if (gun && h.shot) hit(h.shot.x, h.shot.y, h.shot.z, 1, l, d, true)
      if (gun) { if (key === 'heavy') { const q = t || h.shot; if (q && q.y < 400) slam(q.x, q.z, l, 0.8); else if (q) later(3, () => { hit(q.x + d * 40, q.y + 60, q.z, 3, l, d, true); smoke(4, q.x, q.y, q.z - 30, 1.2, l, 0, SOOT) }) /* Boss: ing awake, dudu ing lemah */ } } else later(0, () => { const tr = trails.find((q) => q.h === h) || trails[0], x = tr.tip.x || X + d * 380, y = tr.tip.y // ngenteni nganti gamane wis digambar, dadi panggonane pas
        pool(12, l, x, z, 300, 0.4)
        if (key === 'heavy' || (key === 'special' && last)) { const s = key === 'heavy' ? 1 : 0.74; if (tr.axe) slam(x + d * 60, z, l, s, 8); else { slam(x + d * 40, z, l, s * 0.78); for (let i = 0; i < 2; i++) coil(18, l, { p: V(x + d * 40, 10, z), d: V(0, 1, 0), L: 360 * s, r0: 150 * s, r1: 40, turns: 1.5, w: i ? 18 : 34, ph: i * PI, spin: 0.3 }) } return }
        if (!tr.axe) return; if (y < 260 || key === 'diag') { erupt(3, x + d * 20, z - 20, 0.4, l); debris(5, x, 16, z, 17, l, d * 0.4, 0.8); smoke(3, x, 16, z - 30, 0.6, l, d) } else debris(3, x, y, z, 14, l, d, 0.6) })
    } catch (e) { console.warn('[vol3d]', e) }
    return r
  }
  if (st.ui?.hit || st.ui) { const u0 = st.ui.hit; st.ui.hit = function (q, ...a) { const r = u0?.call(this, q, ...a); if (q?.kind === 'block' && !q.evade) try { block(st.me, true) } catch (e) { console.warn('[vol3d]', e) } return r } }

  let W = 0, H = 0, T = st.T, clean = true
  const wipe = () => { for (const m of live) m.visible = false; live.length = 0; wait.length = 0; for (const t of trails) t.clear(); for (const l of [B, stones, teeth]) for (const o of l) o.on = false }
  // Kilat, lintang, ring lan sinar gepeng saka engine.js ora digambar; cetusan, bledug lan cahya ijo (waras) tetep
  const FLAT = { star: 1, ring: 1, beam: 1, shot: 1, halo: 1 }, unflat = (l) => { let n = 0; for (const q of l) if ((!FLAT[q.k] && !(q.k === 'dart' && q.c[0] > 0.8 && q.c[2] > q.c[1])) || (q.k === 'halo' && q.c[1] > q.c[0] && q.c[1] >= q.c[2] * 1.5)) l[n++] = q; l.length = n }
  const draw0 = st.render
  st.render = function () {
    for (const h of this.party) this.as(h, () => { if (this.fx?.length) unflat(this.fx); const a = low() && actor(h); if (a && this.mv) a.seen = this.mv.name + ':' + (this.f || 0) }) // Low: gambar rata saka combat-mecha.js ora numpuki efek iki
    draw0.call(this); let dt = this.T - T; T = this.T; if (dt < 0 || dt > 30) { dt = 0; wipe() }
    if (!low()) for (const h of this.party) maskOf(h.i + ':' + h.cls) // cepak sadurunge tarung
    if (dt) follow()
    for (let i = wait.length - 1; i >= 0; i--) if ((wait[i][0] -= dt) <= 0) { const f = wait[i][1]; wait.splice(i, 1); f() }
    for (let i = live.length - 1; i >= 0; i--) { const m = live[i]; m.dt = dt; m.age += dt; const k = m.age / m.life; if (k >= 1) { m.visible = false; live.splice(i, 1) } else m.step(m, k) }
    const slow = this.stop > 0 ? dt * 0.3 : dt; let any = live.length; for (const t of trails) any += t.step(slow) ? 1 : 0; tone.value.multiplyScalar(0.9 ** dt)
    for (const [key, m] of masks) { const h = this.party.find((q) => q.i + ':' + q.cls === key), on = !!h && !low() && (live.some((c) => c.o?.h === h) || trails.some((t) => t.h === h && (t.on || t.mesh.visible))); m.want = on; m.visible = on && !!m.fresh; if (!on) m.fresh = false; if (m.visible) { const k = UNIT * (h.hs || 1), a = actor(h); m.position.set(h.X, (BOX.up - BOX.dn) / 2 * k, h.Z); m.scale.set(BOX.w * k * (a?.mirror ? -1 : 1), (BOX.up + BOX.dn) * k, 1) } }
    // butiran, urut saka mburi menyang ngarep
    let n = 0; const [a, b, c, e] = AT.map((x) => x.array); for (const o of B) if (o.on) { if ((o.age += dt) >= o.life) { o.on = false; continue } const q = o.dr ** dt; o.vx *= q; o.vy = o.vy * q - o.g * dt; o.vz *= q; o.x += o.vx * dt + (o.sp ? Math.sin(o.age * 0.25 + o.sd) * o.sp * dt : 0); o.Y += o.vy * dt; o.z += o.vz * dt; if (o.y === 2 && o.Y < 6) { o.Y = 6; o.vy *= -0.4 } }
    for (const y of ORDER) for (const o of B) { if (!o.on || o.y !== y) continue; const i = n++ * 4, k = o.age / o.life; a[i] = o.x; a[i + 1] = o.Y; a[i + 2] = o.z; a[i + 3] = o.s * (o.gr ? 0.45 + o.gr * (1 - (1 - k) ** 3) : y === 4 ? 0.75 + 0.35 * k : y === 2 ? 1 - 0.5 * k : 1); if (y === 2) { b[i] = o.vx * o.len; b[i + 1] = o.vy * o.len; b[i + 2] = o.vz * o.len } else { b[i] = o.r + (y < 2 ? k * 0.5 * Math.sign(o.vx || 1) : 0); b[i + 1] = 0; b[i + 2] = o.sd } b[i + 3] = y; c[i] = o.c.r; c[i + 1] = o.c.g; c[i + 2] = o.c.b; c[i + 3] = o.a; e[i] = o.e.r; e[i + 1] = o.e.g; e[i + 2] = o.e.b; e[i + 3] = k }
    quad.instanceCount = n; dots.visible = n > 0; if (n) for (const x of AT) { x.clearUpdateRanges(); x.addUpdateRange(0, n * 4); x.needsUpdate = true }
    let r = 0; for (const o of stones) { if (!o.on) continue; if ((o.age += dt) > o.life) { o.on = false; continue } o.v.y -= 1.7 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < o.s.y * 0.6) { o.p.y = o.s.y * 0.6; o.v.y *= -0.34; o.v.x *= 0.6; o.v.z *= 0.6; o.w.multiplyScalar(0.6) } o.r.addScaledVector(o.w, dt); const k = Math.min(1, (o.life - o.age) / 10); rocks.setMatrixAt(r, M4.compose(o.p, Q.setFromEuler(EU.set(o.r.x, o.r.y, o.r.z)), V3.copy(o.s).multiplyScalar(k))); rocks.setColorAt(r++, o.c) } rocks.count = r; rocks.visible = r > 0; if (r) rocks.instanceMatrix.needsUpdate = rocks.instanceColor.needsUpdate = true
    let p = 0; for (const o of teeth) { if (!o.on) continue; if ((o.age += dt) > o.life) { o.on = false; continue } if (o.age < 0) continue; const k = o.age / o.life, g = k < 0.16 ? 1 - (1 - k / 0.16) ** 3 : 1 - smoothstep(k, 0.55, 1); spikes.setMatrixAt(p, M4.compose(V3.set(o.x, -4, o.z), Q.setFromEuler(EU.set(0, o.ry, o.a, 'ZYX')), V4.set(o.w, o.h * g + 1, o.w))); spikes.setColorAt(p++, o.c) } spikes.count = p; spikes.visible = p > 0; if (p) spikes.instanceMatrix.needsUpdate = spikes.instanceColor.needsUpdate = true
    if (!any && !n && !r && !p) { if (!clean) { gl.clear(); clean = true } return } clean = false; view(this); gl.render(S, cam)
  }
  const ORDER = [5, 0, 1, 3, 2, 4]
  /** Kamera = rumus proj() / ground() ing stage.js. */
  const view = (s) => { const q = low() ? 0.5 : gfx() === 'medium' ? 0.7 : 0.85, w = Math.round(s.cv.clientWidth * Math.min(1.5, devicePixelRatio || 1) * q), h = Math.round(w * 9 / 16); if (w && (w !== W || h !== H)) { gl.setSize(W = w, H = h, false); cv.style.height = 'auto' }
    const asp = 16 / 9, K = s.K, c = F - (s.cz || 0), A = 1.16, Bz = -0.65; cam.projectionMatrix.set(K, 0, 0, -s.view0 * K, 0, K * asp, s.hor / F, s.hor * c / F - s.camh * K * asp, 0, 0, A / F, A * c / F + Bz, 0, 0, 1 / F, c / F); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert() }
  // Pemanasan: kabeh shader dikompilasi saiki, dudu nalika tebasan pisanan
  const warm = [trails[0].mesh, trails[1].mesh, coils[0], beams[0], dots, rocks, spikes, cracks[0], shield]; quad.instanceCount = 1; rocks.count = spikes.count = 1; maskOf('warm'); for (const m of [...warm, masks.get('warm')]) m.visible = true; gl.setSize(64, 36, false); gl.compile(S, cam); gl.render(S, cam); for (const m of [...warm, masks.get('warm')]) m.visible = false; rocks.count = spikes.count = quad.instanceCount = 0; S.remove(masks.get('warm')); masks.delete('warm'); gl.clear()
  return { hit, slam, block, gl, trails, get live() { return live.length + B.reduce((n, o) => n + (o.on ? 1 : 0), 0) }, wipe }
}
