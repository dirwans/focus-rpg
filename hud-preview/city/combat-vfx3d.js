/* EFEK TARUNG 3D — lapisan Three.js ing ndhuwur kanvas stage. Kabeh wujud 3D tenan: tebasan mlengkung, gelombang ing lemah, kubah, pecahan.
   Kamerane = rumus proj()/ground() ing stage.js, dadi X / Y / Z ing kene padha karo koordinat stage lan melu kamera, zoom lan boss.
   Kabeh digawe sepisan (kolam), ora ana sing digawe nalika tarung. Tekstur: Kenney Particle Pack (CC0). ?fx3d=0 = mati. */
import * as THREE from 'three'
import { vol3d } from './combat-vol.js'

const F = 2400, R = Math.random, rnd = (a, b) => a + (b - a) * R(), PI = Math.PI
const TINT = { warrior: ['#5b2fe0', '#8fdcff'], ranger: ['#ff1f58', '#ff9ab4'], technician: ['#ff5a0a', '#ffd05a'] }
const NOISE = `float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`
const glow = (uniforms, vs, fs) => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, A: { value: new THREE.Color() }, B: { value: new THREE.Color() }, seed: { value: 0 }, ...uniforms }, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // alpha cilik = nambah cahya, alpha gedhe = nutupi
  vertexShader: vs, fragmentShader: `precision highp float; uniform float t, seed; uniform vec3 A, B; ${NOISE}\n${fs}` })
const VS = 'varying vec2 u; varying vec3 N, P; void main(){ u=uv; N=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*w; }'

/** Tebasan: pita mlengkung sing kandel ing tengah lan nduwe jero, dudu gambar rata. */
function crescent(arc = 3.7, seg = 56) {
  const p = [], uv = [], ix = [], W = 6
  for (let i = 0; i <= seg; i++) { const k = i / seg, a = (k - 0.5) * arc, w = Math.sin(k * PI) ** 0.7; for (let j = 0; j <= W; j++) { const v = j / W, r = 1 - 0.6 * w * (1 - v); p.push(Math.cos(a) * r, Math.sin(a) * r, Math.sin(v * PI) * 0.17 * w); uv.push(k, v) } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + W + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g
}

/** Efek saiki = combat-vol.js. ?fx=old = lapisan lawas ing file iki (lan ?axefx=0 = kapak sing luwih lawas maneh). */
export const vfx3d = (st) => new URLSearchParams(location.search).get('fx') === 'old' ? classic3d(st) : vol3d(st)

function classic3d(st) {
  const cv = document.createElement('canvas'); cv.className = 'fx3d'; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;margin:0;pointer-events:none'; st.cv.after(cv)
  const gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.setClearColor(0, 0)
  const S = new THREE.Scene(), cam = new THREE.Camera(); cam.matrixAutoUpdate = false; S.matrixWorldAutoUpdate = true
  const atlas = new THREE.TextureLoader().load((window.ARCADE_BASE || '') + '/assets/vfx/combat3d_atlas.webp')
  const low = () => window.COMBAT3D?.gfx === 'low', pools = [], live = new Set()

  const pool = (n, geo, make, order, step) => { const a = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, make()); m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.step = step; S.add(m); return m }); let i = 0; pools.push(a)
    return (life, col, o) => { const m = a[i++ % n]; Object.assign(m, { age: 0, life, o }); m.visible = true; const U = m.material.uniforms; U.t.value = 0; U.seed.value = R() * 50; U.A.value.set(col[0]); U.B.value.set(col[1]); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.position.set(o.x, o.y || 0, o.z); o.init?.(m); live.add(m); step(m, 0); return m } }
  const out = (k) => 1 - (1 - k) ** 3

  const slash = pool(8, crescent(), () => glow({}, VS, `varying vec2 u; varying vec3 N, P; void main(){
    float head=t*1.9, k=u.x, tail=smoothstep(head-1.05,head-.12,k)*(1.-smoothstep(head-.02,head,k)), n=n2(vec2(k*9.-t*7.,u.y*3.+seed))*.6+n2(vec2(k*26.-t*12.,u.y*7.+seed))*.4;
    float edge=smoothstep(.0,.5,u.y)*(1.-smoothstep(.93,1.,u.y)), a=tail*edge*smoothstep(t*1.3-.62,t*1.3-.3,n+.18*u.y); float core=smoothstep(.62,.93,u.y)*tail;
    float sh=.62+.38*step(.12,dot(normalize(N),normalize(vec3(-.4,.7,-.6)))); vec3 c=mix(A*.9,B,smoothstep(.3,.75,u.y))*sh; c=mix(c,vec3(1.),core*.9); a=clamp(a*1.6,0.,1.); gl_FragColor=vec4(c*a*1.35,a*.85); }`), 5,
  (m, k) => { m.scale.setScalar(m.o.s * (0.86 + 0.2 * out(k))) })

  const ring = pool(10, new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), () => glow({}, VS, `varying vec2 u; varying vec3 N, P; void main(){
    vec2 p=u*2.-1.; float r=length(p), a=atan(p.y,p.x), e=1.-pow(1.-t,3.), n=n2(vec2(a*4.+seed,r*5.-t*3.)), d=r-e*.86-n*.09; float w=mix(.2,.05,t);
    float b=smoothstep(w,0.,abs(d)), in_=smoothstep(e*.86,0.,r)*.0+smoothstep(-.45,0.,d)*step(d,0.)*(.35+.5*n); float al=(b+in_*.55)*(1.-t)*(1.-t*.4)*step(r,1.);
    vec3 c=mix(A,B,b); c=mix(c,vec3(1.),smoothstep(.6,1.,b)*(1.-t)); gl_FragColor=vec4(c*al*1.3,al*.3); }`), 1, (m) => { m.scale.set(m.o.s, 1, m.o.s) })

  const dome = pool(5, new THREE.SphereGeometry(1, 32, 16, 0, PI * 2, 0, PI / 2), () => glow({}, VS, `varying vec2 u; varying vec3 N, P; void main(){
    float f=pow(1.-abs(normalize(N).z),2.2), n=n2(vec2(u.x*22.+seed,u.y*9.-t*4.)); float a=(f*.95+step(.72,n)*.35*(1.-t))*smoothstep(1.,.35,t+n*.28); vec3 c=mix(A,B,f); c=mix(c,vec3(1.),smoothstep(.75,1.,f)*(1.-t)); gl_FragColor=vec4(c*a,a*.22); }`), 2,
  (m, k) => { const s = m.o.s * (0.25 + 0.75 * out(k)); m.scale.set(s, s * 0.82, s) })

  // Pusat bledhosan: bal geni padhet, rong tingkat padhang-peteng, pecah nganggo derau
  const blast = pool(8, new THREE.IcosahedronGeometry(1, 4), () => glow({}, `uniform float t, seed; varying vec2 u; varying vec3 N, P; ${NOISE} void main(){ u=uv; vec3 q=position*2.6+seed; float d=n2(q.xy+q.z*.7)+.5*n2(q.yz*2.1-t*2.); vec3 p=position*(.72+.5*d); N=normalize(mat3(modelMatrix)*normal); P=q+d; gl_Position=projectionMatrix*modelMatrix*vec4(p,1.); }`,
    `varying vec2 u; varying vec3 N, P; void main(){ float n=n2(P.xy*1.7+t*1.5)*.6+n2(P.yz*3.7-t)*.4, l=dot(normalize(N),normalize(vec3(-.45,.75,-.5))); if(n<t*1.45-.2) discard; float hot=1.-smoothstep(.0,.5,t);
    vec3 c=mix(A*.55,A,step(-.05,l)); c=mix(c,B,step(.42,l+hot*.55)); c=mix(c,vec3(1.),step(.78,l*.6+hot*.75)); c=mix(c,vec3(1.),step(n,t*1.45-.12)*.85); gl_FragColor=vec4(c,.94); }`), 4,
  (m, k) => { m.scale.setScalar(m.o.s * (0.35 + 0.65 * out(k))); m.rotation.y += 0.03 })
  for (const m of pools.at(-1)) { m.material.side = THREE.FrontSide; m.material.side = THREE.DoubleSide; m.material.depthTest = m.material.depthWrite = true }

  // Gambar Kenney: retakan geni ing lemah + kilat adhep kamera
  const pic = (cell) => () => glow({ map: { value: atlas }, cell: { value: new THREE.Vector2(cell % 4 / 4, cell < 4 ? 0.5 : 0) } }, VS, `uniform sampler2D map; uniform vec2 cell; varying vec2 u; varying vec3 N, P; void main(){ float v=texture2D(map,cell+u*vec2(.25,.5)).r, f=t<.12?t/.12:1.-(t-.12)/.88, a=v*f; vec3 c=mix(A,B,v*f); c=mix(c,vec3(1.),smoothstep(.55,1.,v*f)); gl_FragColor=vec4(c*a*1.4,a*.25); }`)
  const scorch = pool(5, new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), pic(0), 0, (m) => m.scale.set(m.o.s, 1, m.o.s))
  const flash = pool(8, new THREE.PlaneGeometry(2, 2), pic(2), 6, (m, k) => m.scale.setScalar(m.o.s * (0.7 + 0.5 * out(k))))

  // Pecahan: siji InstancedMesh, padhang-peteng rong tingkat
  const MAX = 150, bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: 'varying vec3 N, C; void main(){ mat4 m=modelMatrix*instanceMatrix; N=normalize(mat3(m)*normal); C=instanceColor; gl_Position=projectionMatrix*m*vec4(position,1.); }',
    fragmentShader: 'varying vec3 N, C; void main(){ float l=dot(normalize(N),normalize(vec3(-.4,.75,-.5))); vec3 c=C*(l>.05?1.:.45); if(l>.72) c=mix(c,vec3(1.),.75); gl_FragColor=vec4(c,1.); }' }), MAX)
  bits.setColorAt(0, new THREE.Color()); bits.frustumCulled = false; bits.renderOrder = 3; bits.count = 0; S.add(bits)
  const B = Array.from({ length: MAX }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), c: new THREE.Color() })); let bi = 0
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3()
  const shards = (n, x, y, z, pow, col, way = 0) => { if (low()) n = n * 0.4 | 0; for (let i = 0; i < n; i++) { const b = B[bi++ % MAX], a = rnd(0, 6.28), v = rnd(0.35, 1) * pow; b.on = true; b.age = 0; b.life = rnd(24, 46); b.s = rnd(7, 19) * (0.7 + pow / 60); b.p.set(x, Math.max(10, y), z); b.v.set(Math.cos(a) * v + way * pow * 0.6, rnd(0.25, 1.15) * pow, Math.sin(a) * v * 0.7); b.r.set(a, a * 2, 0); b.w.set(rnd(-0.4, 0.4), rnd(-0.4, 0.4), 0); b.c.set(col[R() < 0.5 ? 0 : 1]) } }

  // ---------- KAPAK: pita sing ngetutake sirah kapak tenanan, lan lemah sing pecah. Tekstur: axe_atlas.webp (saka paket "Free Slash VFX")
  const axeMap = new THREE.TextureLoader().load((window.ARCADE_BASE || '') + '/assets/vfx/axe_atlas.webp'); axeMap.generateMipmaps = false; axeMap.minFilter = THREE.LinearFilter
  const CELL = `uniform sampler2D map; float cell(vec2 o, vec2 p){ return texture2D(map, o+(.006+clamp(p,0.,1.)*.988)*vec2(.25,.5)).r; } float tile(vec2 p){ return cell(vec2(.5,0.), abs(fract(p*.5)*2.-1.)); }` // tile = derau sing ora ana sambungane
  const raw = (c) => c.map((x) => new THREE.Color(x).convertLinearToSRGB()), VIOLET = raw(['#7a3cf0', '#9be2ff']) // werna apa anane neng layar (three.js nglinierake dhisik)
  const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), sink = (y) => (y > 0 ? y : y * 0.35) // sangisore lemah: dipipihake
  const axe = axeTrail()
  function axeTrail() {
    const LIFE = 15, KEEP = 26, CUT = 7, MAXV = KEEP * CUT + 2, pos = new Float32Array(MAXV * 6), dat = new Float32Array(MAXV * 8), ix = []; for (let i = 0; i < MAXV - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), aD = new THREE.BufferAttribute(dat, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', aP); g.setAttribute('d', aD); g.setIndex(ix)
    const mat = glow({ map: { value: axeMap } }, 'attribute vec4 d; varying vec4 k; void main(){ k=d; gl_Position=projectionMatrix*modelMatrix*vec4(position,1.); }', `${CELL} varying vec4 k; void main(){
      float u=k.x, y=k.y*1.16, v=min(y,1.), s=k.z, c=1.-u, n=tile(vec2(s*1.1,v*.9+seed))*.6+tile(vec2(s*2.7+.3,v*2.1-seed))*.4, wire=tile(vec2(s*.42+seed*.3,v*2.6+seed)), thin=tile(vec2(s*.7-seed,v*6.5)), paint=cell(vec2(.5,.5),vec2(u*.9,v));
      float strand=smoothstep(.2,.8,wire*.72+thin*.28), torn=smoothstep(u*1.3-.30,u*1.3+.02,strand*.55+n*.3+v*.3), wave=1.-(.5+n)*.10*(.25+u), low=smoothstep(0.,.16+u*.4,v-(1.-strand)*(.26+.5*u)), body=torn*smoothstep(wave+.03,wave-.05,y)*low*smoothstep(1.,.65,u);
      float d=y-wave+.05, rim=exp(-d*d*(d>0.?260.:150.))*c*(.55+.45*n), halo=exp(-max(d,0.)*20.)*step(0.,d)*smoothstep(1.16,1.06,y)*c*c, hot=paint*strand*c, head=smoothstep(.14,.0,u);
      vec3 q=mix(A*.5,A*1.15,strand*.65+paint*.4); q=mix(q,B,clamp(rim*.95+hot*hot*.8,0.,1.)); q=mix(q,vec3(1.),clamp(rim*c*.8+head*hot*.6,0.,1.));
      float a=clamp(body*(.26+.34*strand+.4*paint*c)+rim*torn*.95,0.,1.)*k.w; vec3 g=mix(A,B,.35)*halo*torn*.55*k.w; gl_FragColor=vec4(q*a*(1.1+.4*head)+g,a*.6); }`)
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; S.add(m)
    const P = Array.from({ length: KEEP }, () => ({ age: 0, gx: 0, gy: 0, an: 0, r0: 0, r1: 0, z: 0, k: 0, s: 0, end: true })); let n = 0, on = false, arc = 0; const tip = { x: 0, y: 0, z: 0, vx: 0, vy: 0 }
    /** Titik anyar: g = tangan, a -> b = gagang tekan pucuk sirah kapak, kabeh koordinat stage. */
    const put = (gx, gy, bx, by, z, k) => { if (on && n > 1 && Math.hypot(bx - tip.x, by - tip.y) < 34) { P[0].age = 0; return } // hitstop: kapake mung geter, aja numpuk titik
      const o = P[(n = Math.min(KEEP, n + 1)) - 1]; for (let i = n - 1; i > 0; i--) P[i] = P[i - 1]; P[0] = o; let an = Math.atan2(by - gy, bx - gx); const L = Math.hypot(bx - gx, by - gy), q = P[1]
      if (on && n > 1) { an += Math.round((q.an - an) / (PI * 2)) * PI * 2; arc += Math.abs(an - q.an) + Math.hypot(gx - q.gx, gy - q.gy) / 500 } else { arc = 0; mat.uniforms.seed.value = R() * 9 }
      o.age = 0; o.gx = gx; o.gy = gy; o.an = an; o.r0 = L * 0.42; o.r1 = L * 1.2; o.z = z; o.k = k; o.s = arc; o.end = !on; on = true; tip.vx = bx - tip.x; tip.vy = by - tip.y; tip.x = bx; tip.y = by; tip.z = z }
    const KS = ['gx', 'gy', 'r0', 'r1', 'an'], E = Object.fromEntries(KS.map((k) => [k, new Float32Array(KEEP)])), at = {}, line = (i, j, k) => { const e = E[k]; return curve(e[i && !P[i - 1].end ? i - 1 : i], e[i], e[i + 1], e[j], at.t) }
    const ease = () => { for (const k of KS) { const e = E[k]; for (let i = 0; i < n; i++) e[i] = P[i][k]; for (let p = k === 'an' ? 1 : 5; p--;) { let was = e[0]; for (let i = 1; i < n - 1; i++) { const me = e[i]; if (!P[i].end && !P[i - 1].end) e[i] = (was + 2 * me + e[i + 1]) / 4; was = me } } } } // dalane tangan lan dawane dialusi: ora ana pojokan patah
    const step = (dt) => { for (let i = 0; i < n; i++) P[i].age += dt; while (n && P[n - 1].age > LIFE) n--; let v = 0, fine = low() ? 3 : CUT; ease(); const lift = n ? Math.min(1, P[0].age / 5) : 0, S0 = n ? P[0].s : 0, up = THREE.MathUtils.smoothstep
      for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1]; if (a.end) { if (v) break; continue } const j2 = i + 2 < n && !b.end ? i + 2 : i + 1
        for (let h = 0; h < fine + (i === n - 2 || b.end ? 1 : 0); h++) { const t = h / fine, u = Math.min(1, (a.age + (b.age - a.age) * t) / LIFE), an = (at.t = t, line(i, j2, 'an')), gx = line(i, j2, 'gx'), gy = line(i, j2, 'gy'), r1 = line(i, j2, 'r1') * (1 + u * 0.05), r0 = line(i, j2, 'r0'), q = a.s + (b.s - a.s) * t, thin = Math.max(1 - up(q, 0, 1.1), lift * (1 - up(S0 - q, 0, 0.7)), 0.7 * u * u), in_ = r0 + (r1 - r0) * thin, c = Math.cos(an), s = Math.sin(an), k = (a.k + (b.k - a.k) * t) * up(q, 0, 0.35) * (0.3 + 0.7 * up(S0 - q, 0, 0.28)), j = v * 6, d = v * 8
          pos[j] = gx + c * in_; pos[j + 1] = sink(gy + s * in_); pos[j + 2] = pos[j + 5] = a.z; pos[j + 3] = gx + c * r1; pos[j + 4] = sink(gy + s * r1); dat[d] = dat[d + 4] = u; dat[d + 1] = 0; dat[d + 5] = 1; dat[d + 2] = dat[d + 6] = q; dat[d + 3] = dat[d + 7] = k; v++ } }
      m.visible = v > 1; if (v > 1) { g.setDrawRange(0, (v - 1) * 6); aP.needsUpdate = aD.needsUpdate = true } return v > 1 }
    return { put, step, tip, mesh: m, stop: () => { on = false }, clear: () => { n = 0; on = false; m.visible = false }, color: (c) => { mat.uniforms.A.value.set(c[0]); mat.uniforms.B.value.set(c[1]) } }
  }
  const FLAT = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), CARD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), axeGlow = (fs) => () => glow({ map: { value: axeMap } }, VS, `${CELL} varying vec2 u; varying vec3 N, P; void main(){ ${fs} }`)
  // Lemah pecah: retakan peteng sing tetep, cahya ing njerone mung sedhela
  const crack = pool(4, FLAT, axeGlow(`vec2 p=u*2.-1.; float r=length(p), w=texture2D(map,vec2(.003+u.x*.494,.005+u.y*.99)).r, n=tile(u*2.+seed), grow=smoothstep(r-.12,r+.02,t*9.), out_=smoothstep(1.,.7,t), g=exp(-t*8.), c=smoothstep(.12,.5,w)*grow*out_*smoothstep(1.,.8,r), pit=smoothstep(.62,.0,r+(n-.5)*.35)*grow*out_;
    vec3 l=mix(A,B,smoothstep(.3,.9,w))*c*g*2.2+vec3(1.)*c*g*g*1.1+A*pit*g*.9; gl_FragColor=vec4(l,clamp(c*(1.-g*.7)*.92+pit*.42,0.,1.)); `), 0, (m) => m.scale.set(m.o.s, 1, m.o.s))
  // Pucukan: landhep, metu cepet, banjur mlebu maneh lan ambyar
  const spike = pool(12, CARD, axeGlow(`float v=cell(vec2(.75,.5),u), n=tile(u*1.6+seed), a=smoothstep(.1,.32,v)*smoothstep(t*1.5-.55,t*1.5-.3,n+u.y*-.25+.25); vec3 c=mix(A*.7,B,smoothstep(.1,.75,v*(1.-u.y*.4)+.25*(1.-t))); c=mix(c,vec3(1.),smoothstep(.55,1.,v)*(1.-t)); a*=1.-t*t; gl_FragColor=vec4(c*a*1.1,a*.8);`), 5,
  (m, k) => { const g = k < 0.18 ? 0.35 + 0.65 * out(k / 0.18) : 1 + (k - 0.18) * 0.12; m.scale.set(m.o.s * m.o.w * (0.8 + 0.2 * g), m.o.s * g, 1); m.rotation.z = m.o.a })
  // Bledug: kebul lemah, coklat keabu-abuan karo pinggir ungu
  const puff = pool(24, new THREE.PlaneGeometry(2, 2), axeGlow(`float q=cell(vec2(.75,0.),u), n=tile(u*1.1+seed+t*.2), r=length(u*2.-1.), e=smoothstep(1.,.25,r+(n-.5)*.7), a=e*smoothstep(t*1.05-.35,t*1.05+.15,q*.5+n*.5)*(1.-t*t)*min(1.,t*12.+.35); vec3 c=mix(B,A,smoothstep(.3,.75,q*.4+n*.5+.22*u.y)); gl_FragColor=vec4(c*a*.78,a*.78);`), 4,
  (m, k) => { const o = m.o; m.position.set(o.x + o.vx * out(k), (o.y || 0) + o.vy * out(k), o.z); m.scale.setScalar(o.s * (0.4 + 0.8 * out(k))); m.rotation.z = o.a + k * o.a * 0.3 })
  const DIM = raw(['#2c1670', '#6f58d8']), SOIL = raw(['#b39c84', '#6a5a72']), ROCK = raw(['#8d8294', '#5a4f66'])
  const kick = (x, y, z, n, s, way) => { if (low()) n = Math.ceil(n * 0.45); for (let i = 0; i < n; i++) { const side = way || (i % 2 ? 1 : -1); puff(rnd(30, 52), SOIL, { x: x + rnd(-60, 60) * s, y, z: z + rnd(-50, 30), vx: side * rnd(80, 380) * s, vy: rnd(20, 210) * s, s: rnd(120, 230) * s, a: rnd(-2, 2) }) } }
  const burstUp = (x, z, n, s, col, wide = 1) => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) * 2 - 1 : 0; spike(20 + Math.abs(q) * 6, col, { x: x + q * 250 * s * wide, y: 0, z: z + rnd(-70, 50) * (n > 1 ? 1 : 0), s: (640 - Math.abs(q) ** 0.7 * 400) * s * rnd(0.8, 1.15), w: rnd(0.55, 0.8), a: -q * 0.6 }) } }
  /** Lemah pecah dening kapak: s = gedhene. */
  function breakGround(x, z, col, s) {
    crack(120, col, { x, y: 2, z, s: 560 * s, init: (m) => { m.rotation.y = rnd(0, 6.28) } }); ring(18, DIM, { x, y: 5, z, s: 760 * s })
    burstUp(x, z - 20, low() ? 3 : 6, s, col); kick(x, 40, z - 40, 13, 1.2 * s, 0); shards(34 * s, x, 26, z, 40 * s, ROCK); shards(8 * s, x, 26, z, 46 * s, col)
    if (!low()) later(4, () => { burstUp(x, z + 60, 3, 0.62 * s, col, 1.7); kick(x, 20, z - 90, 5, 1.5 * s, 0) })
  }
  /** Kapak kena: sabetan abot ing sirah kapake dhewe, dudu ing panggonan ajeg. */
  function chop(key, last, col, d, z) {
    const e = axe.tip, up = e.vy > 20
    if (key === 'heavy' || (key === 'special' && last)) return breakGround(e.x + d * 60, z, col, key === 'heavy' ? 1 : 0.72)
    if (up) { kick(e.x, 20, z - 40, 4, 0.8, d); shards(6, e.x, 20, z, 26, ROCK, d * 0.4) } else if (e.y < 260 || key === 'diag') { burstUp(e.x, z - 20, low() ? 1 : 2, 0.42, col); kick(e.x, 16, z - 40, 4, 0.75, d); shards(6, e.x, 16, z, 22, ROCK, d * 0.3) } else shards(5, e.x, e.y, z, 24, ROCK, d)
  }
  const NEW = new URLSearchParams(location.search).get('axefx') !== '0' // ?axefx=0 = efek kapak sing lawas
  const isAxe = (h) => NEW && /^axe/.test(actor(h)?.weaponId || '') , actor = (h) => window.COMBAT3D?.actors?.get(h.i + ':' + h.cls)
  if (window.COMBAT3D) window.COMBAT3D.axeTrail = NEW // combat-fx.js: pita lan lemah pecah kapak wis digambar neng kene
  const UNIT = 680 / 1.93, CT = Math.cos(17 * PI / 180), ST = Math.sin(17 * PI / 180)
  /** Maca panggonan kapak saben gambar; mung nalika ngayun. */
  function follow(st) {
    const h = st.party.find((q) => q.cls === 'warrior'); if (!h || !isAxe(h)) return axe.stop()
    st.as(h, () => {
      const mv = st.mv, f = st.f; if (!mv?.trail || f < mv.trail[0] - 1 || f > mv.trail[1] + 1 || st.dead) return axe.stop()
      const a = actor(h), w = a.P.weapon(); if (!w.b) return; const k = UNIT * (st.hs || 1), sx = a.mirror ? -1 : 1, X = (v) => st.wx + sx * v.x * k, Y = (v) => (v.y * CT - v.z * ST) * k, gx = w.a.x - (w.b.x - w.a.x) * 0.48, gy = w.a.y - (w.b.y - w.a.y) * 0.48, gz = w.a.z - (w.b.z - w.a.z) * 0.48
      const wind = THREE.MathUtils.smoothstep(f, mv.trail[0] - 1, Math.max(mv.trail[0] + 1, mv.hit[0])) // alon ing wiwitan, atos ing pungkasan
      axe.color(VIOLET); axe.put(X({ x: gx }), Y({ y: gy, z: gz }), X(w.b), Y(w.b), st.z - 20, (0.35 + 0.65 * wind) * (w.b.z < -0.25 ? 0.55 : 1))
    })
  }

  const wait = [] // efek nyusul: [wektu, fungsi]
  const later = (t, fn) => wait.push([t, fn])
  function hit(x, y, z, p, col, way, ax) { // p = 1 biasa, 2 kuwat, 3 pamungkas; ax = kapak: kilat, bledug lan watu, tanpa bal lan ring
    flash(9 + p * 2, col, { x, y, z: z - 60, s: 200 + p * 110, init: (m) => { m.rotation.z = rnd(0, 6.28) } })
    if (ax) { kick(x, y * 0.5, z - 20, 2 + p, 0.55 + p * 0.12, way); return shards(4 + p * 4, x, y, z, 16 + p * 7, p > 1 ? ROCK : col, way) }
    blast(13 + p * 3, col, { x, y, z, s: 58 + p * 34 }); shards(7 + p * 8, x, y, z, 15 + p * 7, col, way)
    ring(18 + p * 5, col, { x, y: 6, z, s: 210 + p * 170 })
  }
  function quake(x, z, col, s = 1) {
    ring(34, col, { x, y: 5, z, s: 1150 * s }); later(5, () => ring(30, col, { x, y: 5, z, s: 800 * s })); scorch(75, col, { x, y: 3, z, s: 520 * s, init: (m) => { m.rotation.y = rnd(0, 6.28) } })
    dome(26, col, { x, y: 0, z, s: 560 * s }); shards(38, x, 20, z, 40 * s, col)
    if (!low()) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.4; later(3 + i, () => blast(20, col, { x: x + Math.cos(a) * 330 * s, y: 40, z: z + Math.sin(a) * 260 * s, s: rnd(48, 82) * s })) }
  }

  const TILT = { light: [0.2, 0.5], side: [1.25, 0.1], medium: [0.35, -0.7], back: [1.15, -0.25], diag: [0.45, 0.85], special: [1.42, 0], heavy: [0.12, 0.35] } // [rebah, miring]
  const at0 = st.onHit
  st.onHit = function (mv, f) {
    const t = this.tgt && !this.tgt.dead ? this.tgt : null, gun = this.kind === 'gun', d = this.dir < 0 ? -1 : 1, col = TINT[this.cls] || TINT.warrior, X = this.wx, z = this.z, key = Object.keys(this.set.moves).find((k) => this.set.moves[k] === mv) || 'light', big = key === 'heavy' ? 3 : mv.impact || mv.slam || key === 'special' ? 2 : 1
    const r = at0.call(this, mv, f)
    try {
      if (!gun && isAxe(this.me)) { const last = f === mv.hit[mv.hit.length - 1]; later(0, () => chop(key, last, VIOLET, d, z)) } // dienteni nganti kapake wis digambar, dadi panggonane pas
      else if (!gun) { const [a, b] = TILT[key] || TILT.light, s = 470 + big * 85, one = (o = 0) => slash(17 + big * 3, col, { x: X + d * 130, y: 330, z: z - 40, s, init: (m) => { m.rotation.order = 'ZXY'; m.rotation.set(-a + o, d < 0 ? PI : 0, (b + o) * d) } }); one(); if (big > 1) later(4, () => one(0.28)); if (key === 'heavy') quake(X + d * 330, z, col) }
      if (t) { const boss = t.d.boss, hx = boss ? (gun ? this.fx2w(t.e.x) - (t.way || -1) * (t.d.off || 0) : X + d * 430) : this.fx2w(t.e.x), hy = boss ? (gun ? 620 : 330) : 170 * t.size - Math.min(0, t.e.y || 0); hit(hx + rnd(-30, 30), hy + rnd(-30, 40), t.z - 30, big, col, d, !gun && isAxe(this.me)); if (gun && big === 3) quake(hx, t.z, col, 0.8) }
    } catch (e) { console.warn('[fx3d]', e) }
    return r
  }

  let W = 0, H = 0, T = st.T, clean = true
  const draw0 = st.render
  st.render = function () {
    if (low()) for (const h of this.party) if (isAxe(h)) this.as(h, () => { if (this.mv) actor(h).seen = this.mv.name + ':' + (this.f || 0) }) // Low: gambar tebasan rata saka combat-mecha.js ora numpuki pita kapak
    draw0.call(this); let dt = this.T - T; T = this.T; if (dt < 0 || dt > 30) { dt = 0; axe.clear(); for (const m of live) m.visible = false; live.clear(); wait.length = 0; for (const b of B) b.on = false }
    if (dt) follow(this)
    for (let i = wait.length - 1; i >= 0; i--) if ((wait[i][0] -= dt) <= 0) { const f = wait[i][1]; wait.splice(i, 1); f() }
    for (const m of live) { m.age += dt; const k = m.age / m.life; if (k >= 1) { m.visible = false; live.delete(m); continue } m.material.uniforms.t.value = k; m.step(m, k) }
    const cutting = axe.step(this.stop > 0 ? dt * 0.3 : dt)
    let n = 0; for (const b of B) { if (!b.on) continue; if ((b.age += dt) > b.life) { b.on = false; continue } b.v.y -= 1.9 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 8) { b.p.y = 8; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6 } b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; const s = b.s * Math.min(1, (b.life - b.age) / 12); bits.setMatrixAt(n, M4.compose(b.p, Q.setFromEuler(b.r), V3.set(s * 0.55, s * 1.5, s * 0.55))); bits.setColorAt(n++, b.c) }
    bits.count = n; if (!n && !live.size && !cutting) { if (!clean) { gl.clear(); clean = true } return } clean = false
    bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true
    const q = low() ? 0.5 : window.COMBAT3D?.gfx === 'medium' ? 0.7 : 0.85, w = Math.round(this.cv.clientWidth * Math.min(1.5, devicePixelRatio || 1) * q), h = Math.round(w * 9 / 16); if (w && (w !== W || h !== H)) { gl.setSize(W = w, H = h, false); cv.style.height = 'auto' }
    const asp = 16 / 9, K = this.K, c = F - (this.cz || 0), A = 1.16, Bz = -0.65
    cam.projectionMatrix.set(K, 0, 0, -this.view0 * K, 0, K * asp, this.hor / F, this.hor * c / F - this.camh * K * asp, 0, 0, A / F, A * c / F + Bz, 0, 0, 1 / F, c / F); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    gl.render(S, cam)
  }
  // Pemanasan: shader dikompilasi saiki, dudu nalika tebasan pisanan
  for (const a of pools) a[0].visible = true; axe.mesh.visible = true; bits.count = 1; gl.setSize(64, 36, false); gl.compile(S, cam); gl.render(S, cam); for (const a of pools) a[0].visible = false; axe.mesh.visible = false; bits.count = 0; gl.clear()
  return { hit, quake, breakGround, axe, get live() { return live.size }, gl }
}
