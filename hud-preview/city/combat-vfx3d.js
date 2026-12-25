/* EFEK TARUNG 3D — lapisan Three.js ing ndhuwur kanvas stage. Kabeh wujud 3D tenan: tebasan mlengkung, gelombang ing lemah, kubah, pecahan.
   Kamerane = rumus proj()/ground() ing stage.js, dadi X / Y / Z ing kene padha karo koordinat stage lan melu kamera, zoom lan boss.
   Kabeh digawe sepisan (kolam), ora ana sing digawe nalika tarung. Tekstur: Kenney Particle Pack (CC0). ?fx3d=0 = mati. */
import * as THREE from 'three'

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

export function vfx3d(st) {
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

  const wait = [] // efek nyusul: [wektu, fungsi]
  const later = (t, fn) => wait.push([t, fn])
  function hit(x, y, z, p, col, way) { // p = 1 biasa, 2 kuwat, 3 pamungkas
    flash(9 + p * 2, col, { x, y, z: z - 60, s: 200 + p * 110, init: (m) => { m.rotation.z = rnd(0, 6.28) } })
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
      if (!gun) { const [a, b] = TILT[key] || TILT.light, s = 470 + big * 85, one = (o = 0) => slash(17 + big * 3, col, { x: X + d * 130, y: 330, z: z - 40, s, init: (m) => { m.rotation.order = 'ZXY'; m.rotation.set(-a + o, d < 0 ? PI : 0, (b + o) * d) } }); one(); if (big > 1) later(4, () => one(0.28)); if (key === 'heavy') quake(X + d * 330, z, col) }
      if (t) { const boss = t.d.boss, hx = boss ? (gun ? this.fx2w(t.e.x) - (t.way || -1) * (t.d.off || 0) : X + d * 430) : this.fx2w(t.e.x), hy = boss ? (gun ? 620 : 330) : 170 * t.size - Math.min(0, t.e.y || 0); hit(hx + rnd(-30, 30), hy + rnd(-30, 40), t.z - 30, big, col, d); if (gun && big === 3) quake(hx, t.z, col, 0.8) }
    } catch (e) { console.warn('[fx3d]', e) }
    return r
  }

  let W = 0, H = 0, T = st.T, clean = true
  const draw0 = st.render
  st.render = function () {
    draw0.call(this); let dt = this.T - T; T = this.T; if (dt < 0 || dt > 30) { dt = 0; for (const m of live) m.visible = false; live.clear(); wait.length = 0; for (const b of B) b.on = false }
    for (let i = wait.length - 1; i >= 0; i--) if ((wait[i][0] -= dt) <= 0) { const f = wait[i][1]; wait.splice(i, 1); f() }
    for (const m of live) { m.age += dt; const k = m.age / m.life; if (k >= 1) { m.visible = false; live.delete(m); continue } m.material.uniforms.t.value = k; m.step(m, k) }
    let n = 0; for (const b of B) { if (!b.on) continue; if ((b.age += dt) > b.life) { b.on = false; continue } b.v.y -= 1.9 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 8) { b.p.y = 8; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6 } b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; const s = b.s * Math.min(1, (b.life - b.age) / 12); bits.setMatrixAt(n, M4.compose(b.p, Q.setFromEuler(b.r), V3.set(s * 0.55, s * 1.5, s * 0.55))); bits.setColorAt(n++, b.c) }
    bits.count = n; if (!n && !live.size) { if (!clean) { gl.clear(); clean = true } return } clean = false
    bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true
    const q = low() ? 0.5 : window.COMBAT3D?.gfx === 'medium' ? 0.7 : 0.85, w = Math.round(this.cv.clientWidth * Math.min(1.5, devicePixelRatio || 1) * q), h = Math.round(w * 9 / 16); if (w && (w !== W || h !== H)) { gl.setSize(W = w, H = h, false); cv.style.height = 'auto' }
    const asp = 16 / 9, K = this.K, c = F - (this.cz || 0), A = 1.16, Bz = -0.65
    cam.projectionMatrix.set(K, 0, 0, -this.view0 * K, 0, K * asp, this.hor / F, this.hor * c / F - this.camh * K * asp, 0, 0, A / F, A * c / F + Bz, 0, 0, 1 / F, c / F); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    gl.render(S, cam)
  }
  // Pemanasan: shader dikompilasi saiki, dudu nalika tebasan pisanan
  for (const a of pools) a[0].visible = true; bits.count = 1; gl.setSize(64, 36, false); gl.compile(S, cam); gl.render(S, cam); for (const a of pools) a[0].visible = false; bits.count = 0; gl.clear()
  return { hit, quake, get live() { return live.size }, gl }
}
