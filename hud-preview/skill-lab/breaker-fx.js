/* Effects of Worldbreaker (Berserker, active skill 4). `kit` = the parts of library-fx.js this file builds on (its materials, pools and moments).
 * Everything that belongs to the ground and the shock wall is a function of the fight time since the hit, so the impact stop holds it and it always matches the moment a dummy is struck.
 *   gather(now, k, foot, axe)   power runs from the ground into the axe; now = frames since it began, k = 0-1, null = off
 *   crown of the axe: glowAxe(k, at, tail)   k = strength, tail = metres the glow is dragged behind the axe
 *   impact(p) at the hit, detonate(p) when the impact stop lets go, ruin(sec, close) every frame, embers(p), free(p) when the axe comes out
 * Solid things (slabs, boulders) are normal lit meshes in the scene of the lab: they throw and receive shadows. World metres, y up, z to the camera. */
import { UNIT } from './skill-fx.js'

export function breakerFx(kit) {
  const { THREE, old, look, V, rnd, TAU, PAINT, mat, tint, put, run, pic, puff, shard, streaks, ring, crown, burst, many, bends, grab, res, noiseT, warp, lens, flash, eye } = kit
  const { clamp, lerp, smoothstep } = THREE.MathUtils, UP = V(0, 1, 0), scene = old.S.parent, gold = PAINT.gold, LAVA = 'vec3(1.,.30,.035)'

  // ---------- the broken floor: slabs broken out around the axe. Each one tilts up around its inner edge as the shock passes under it, hops, settles and later sinks back
  const KEEP = 10, su = { T: { value: -1 }, shut: { value: 0 }, C: { value: V() }, keep: { value: Array.from({ length: KEEP }, () => V(99, 99, 0)) }, nz: { value: noiseT } }
  const slabG = new THREE.BufferGeometry()
  { const pos = [], cell = [], heat = [], ix = []; let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    // seeds denser near the axe; every piece = the area nearest to its seed, cut out with straight breaks
    const seeds = []; for (let n = 0; n < 4000 && seeds.length < 84; n++) { const r = 0.42 + 2.9 * rand() ** 0.8, a = rand() * TAU, p = [Math.cos(a) * r, Math.sin(a) * r]; if (seeds.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.17 + 0.17 * r)) seeds.push(p) }
    const all = [...seeds, [0, 0], ...Array.from({ length: 26 }, (_, i) => [Math.cos(i / 26 * TAU) * (3.55 + 0.3 * rand()), Math.sin(i / 26 * TAU) * (3.55 + 0.3 * rand())])]
    for (const c of seeds) { let poly = [[-5, -5], [5, -5], [5, 5], [-5, 5]]
      for (const q of all) { if (q === c) continue; const nx = q[0] - c[0], ny = q[1] - c[1], w = (q[0] ** 2 + q[1] ** 2 - c[0] ** 2 - c[1] ** 2) / 2, side = (p) => p[0] * nx + p[1] * ny - w, out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], r = poly[(i + 1) % poly.length], sp = side(p), sr = side(r); if (sp <= 0) out.push(p); if (sp * sr < 0) { const u = sp / (sp - sr); out.push([p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u]) } } poly = out }
      const n = poly.length, m = poly.reduce((s, v) => [s[0] + v[0] / n, s[1] + v[1] / n], [0, 0]), R = Math.hypot(...m), inner = Math.min(...poly.map((p) => (p[0] * m[0] + p[1] * m[1]) / R)), sd = rand(), thick = lerp(0.24, 0.1, R / 3.2) * (0.75 + 0.6 * rand()), at = (p, k) => [lerp(m[0], p[0], k), lerp(m[1], p[1], k)], dot = (x, y, z, h) => { pos.push(x, y, z); cell.push(m[0], m[1], inner, sd); heat.push(h); return pos.length / 3 - 1 }
      const ends = poly.map((p) => at(p, 0.955)), tops = ends.map(() => 0.014), top = ends.map(([x, z], i) => dot(x, tops[i], z, 0)), c0 = dot(m[0], 0.014, m[1], 0), rim = ends.map(([x, z], i) => dot(x, tops[i], z, 0.1)), base = poly.map((p) => { const [x, z] = at(p, 0.62 + 0.3 * rand()); return dot(x, 0.014 - thick * (0.7 + 0.5 * rand()), z, 1) })
      for (let q = 0; q < n; q++) { const w = (q + 1) % n; ix.push(c0, top[w], top[q], rim[q], rim[w], base[q], rim[w], base[w], base[q]) } }
    slabG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); slabG.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 4)); slabG.setAttribute('heat', new THREE.Float32BufferAttribute(heat, 1)); slabG.setIndex(ix); slabG.computeVertexNormals() }
  const MOVE = `attribute vec4 cell; attribute float heat; uniform float T,shut; uniform vec3 C; uniform vec3 keep[${KEEP}]; varying vec3 vO; varying float vH,vL;
    vec3 slab(vec3 p){ float r=length(cell.xy), s=cell.w, t=max(0.,T-cell.z/11.), calm=1.; vec2 at=C.xz+cell.xy, d=cell.xy/r; for(int i=0;i<${KEEP};i++) calm*=smoothstep(keep[i].z,keep[i].z+.22,distance(at,keep[i].xy));
      float back=smoothstep(.0,1.,clamp(shut*1.35-r*.11,0.,1.)), pop=(1.-exp(-t*20.))*(1.+.45*exp(-t*6.5)*cos(t*19.)), far=smoothstep(3.1,.5,r), side=mix(1.,.55,smoothstep(.25,.9,d.y)), amp=(.12+.60*far)*(.35+1.1*s)*side*calm*(1.-back);
      float a=amp*pop, hop=max(0.,(1.9+1.6*s)*t-6.6*t*t)*(.35+.65*far)*calm*.55, in_=dot(p.xz,d)-cell.z*.98, tw=(s-.5)*.7*pop*calm*(1.-back)*far; vec2 q=p.xz-cell.xy; float cs=cos(tw), sn=sin(tw); q=mat2(cs,sn,-sn,cs)*q+cell.xy; in_=dot(q,d)-cell.z*.98; vec2 o=q-d*in_;
      vec3 w; float y=p.y; w.xz=o+d*(in_*cos(a)-y*sin(a)); w.y=in_*sin(a)+y*cos(a)+hop-.03*pop*calm*(1.-back)-.4*step(t,0.)-.03*smoothstep(.85,1.,back); vO=p; vH=heat; vL=calm; return w; }`
  const NOISE = 'uniform sampler2D nz; float cz(vec2 p){ return texture2D(nz,p).r; } float fz(vec2 p){ return texture2D(nz,p).g; }'
  const slabM = new THREE.MeshStandardMaterial({ color: 0x363d52, roughness: 0.94, metalness: 0.02, flatShading: true, side: THREE.DoubleSide })
  slabM.onBeforeCompile = (s) => { Object.assign(s.uniforms, su); s.vertexShader = MOVE + '\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=slab(position);'); s.fragmentShader = `${NOISE} uniform float T,shut; varying vec3 vO; varying float vH,vL;\n` + s.fragmentShader.replace('#include <color_fragment>', 'float gr=cz(vO.xz*.55)*.6+cz(vO.xz*1.9+vO.y*2.)*.4; diffuseColor.rgb*=mix(.62+.62*gr,.30+.70*gr,step(.001,vH));').replace('#include <emissivemap_fragment>', `float hv=smoothstep(.12,1.,vH), fl=fz(vO.xz*.8+vec2(vO.y*2.,T*.05)); totalEmissiveRadiance+=${LAVA}*hv*(.35+1.5*fl)*(3.4*exp(-T*2.2)+1.1)*(1.-shut)*vL;`) }
  const slabD = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); slabD.onBeforeCompile = (s) => { Object.assign(s.uniforms, su); s.vertexShader = MOVE + '\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=slab(position);') }
  const slabs = new THREE.Mesh(slabG, slabM); slabs.customDepthMaterial = slabD; slabs.castShadow = slabs.receiveShadow = true; slabs.frustumCulled = false; slabs.visible = false; scene.add(slabs)
  // what glows in the gaps between the slabs; the noise is looked up below the floor along the line of sight, so the melt lies deeper than the slabs
  const melt = put(new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8).rotateX(-Math.PI / 2), mat({ T: su.T, shut: su.shut }, 'varying vec3 W; varying vec2 u; void main(){ u=position.xz; vec4 w=modelMatrix*vec4(position,1.); W=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    `uniform float T,shut; varying vec3 W; varying vec2 u; void main(){ float r=length(u); vec3 v=normalize(W-cameraPosition); vec2 q=u+v.xz/max(.18,-v.y)*.16; float n=cl(q*.34+T*.02), f=fi(q*.30-T*.03), here=smoothstep(r,r+.25,T*11.+.1)*smoothstep(3.1,2.2,r+(n-.5)*.9)*(1.-smoothstep(.35,1.,shut));
      float heat=clamp(f*.75+n*.45-.12-r*.13+.55*exp(-T*2.6)-.10*T-shut*.6,0.,1.); vec3 c=ramp(heat)*(.25+heat*heat*2.3); float a=here*(.55+.45*smoothstep(.1,.5,heat)); if(a<.003) discard; gl_FragColor=vec4(c*a,a); }`)), 1); tint(melt, look)

  // ---------- boulders: solid lit stones. First they float up while the power gathers, then they are thrown out by the slam
  const ROCKS = 54, rockG = new THREE.DodecahedronGeometry(1, 0), hotA = new THREE.InstancedBufferAttribute(new Float32Array(ROCKS), 1).setUsage(THREE.DynamicDrawUsage); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.24 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - x * 2.1); p.setXYZ(i, x * k, y * k * 0.8, z * k) } rockG.computeVertexNormals(); rockG.setAttribute('hotk', hotA) }
  const rockM = new THREE.MeshStandardMaterial({ color: 0x6a6b78, roughness: 0.92, metalness: 0.03, flatShading: true }); rockM.onBeforeCompile = (s) => { s.uniforms.nz = su.nz; s.vertexShader = 'attribute float hotk; varying vec3 vO; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vK=hotk;'); s.fragmentShader = `${NOISE} varying vec3 vO; varying float vK;\n` + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=.55+.8*cz(vO.xy*.23+vO.z*.17);').replace('#include <emissivemap_fragment>', `float ve=smoothstep(.50,.72,fz(vO.xy*.21+vO.z*.13)+.10*vK); totalEmissiveRadiance+=${LAVA}*ve*vK*3.2;`) }
  const rocks = new THREE.InstancedMesh(rockG, rockM, ROCKS); rocks.castShadow = true; // no shadows on the stones themselves: at this size they come out as stripes
  rocks.frustumCulled = false; rocks.visible = false; rocks.count = 0; rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(rocks)
  const stones = Array.from({ length: ROCKS }, () => ({ on: false, p: V(), v: V(), r: V(), w: V(), s: V() })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = V(); let si = 0
  const stone = (p, v, s, life, o) => Object.assign(stones[si++ % ROCKS], { on: true, age: 0, life, hot: 1, g: 9.8, float: 0, drop: false }, o, { p: p.clone(), v: v.clone(), r: V(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), s: V(s, s * rnd(0.65, 1), s * rnd(0.7, 1.15)) })

  // ---------- streams that run over the ground in a spiral, wind up around the hero and end in the axe
  const LINES = 32, gu = { F: { value: V() }, H: { value: V() }, now: { value: 0 } }, lineG = many(new THREE.CylinderGeometry(1, 1, 1, 7, 64, true).translate(0, 0.5, 0), LINES)
  const lines = put(new THREE.Mesh(lineG, mat(gu, `attribute vec4 a,b; uniform vec3 F,H; uniform float now; varying vec3 N,P; varying vec4 k;
      vec3 way(float u){ float g=1.-u, r=a.w*g*g+.34*smoothstep(0.,.25,g)*smoothstep(1.,.7,g)+.06*g, w=a.z+b.x*u*(1.+u); float y=.05+(H.y-.05)*pow(u,1.9)+.04*sin(u*21.+b.z*5.-now*.25)*g; vec3 m=mix(F,H,smoothstep(.45,1.,u)); return vec3(m.x+cos(w)*r,y,m.z+sin(w)*r); }
      void main(){ float u=uv.y, l=(now-a.x)/a.y, on=step(0.,l)*step(l,1.), head=1.08*smoothstep(0.,.62,l), tail=1.08*smoothstep(.34,1.,l); vec3 c=way(u), t=normalize(way(u+.01)-way(u-.01)), s=normalize(cross(t,vec3(.13,1.,.1))), o=cross(s,t); float gulp=pow(max(0.,sin((u*3.-now*.09+b.z)*6.283)),3.), r=b.y*(.6+.9*gulp)*smoothstep(-.005,.12,head-u)*smoothstep(-.005,.22,u-tail)*mix(1.,.4,u)*on;
        N=normalize(s*position.x+o*position.z); P=c+N*r; k=vec4(u,atan(position.x,position.z)/6.283,b.z,gulp); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    `uniform float now; varying vec3 N,P; varying vec4 k; void main(){ vec3 n=normalize(N), v=normalize(cameraPosition-P), L=normalize(vec3(-.35,.85,.45)); float li=clamp(dot(n,L),0.,1.), sp=pow(clamp(dot(n,normalize(v+L)),0.,1.),26.), rm=pow(1.-clamp(dot(n,v),0.,1.),2.2), f=fi(vec2(k.x*1.3-now*.025+k.z,k.y+k.x)), vein=smoothstep(.42,.75,f); float h=clamp(.22+.3*li+.42*vein+.3*k.w,0.,1.); vec3 c=ramp(h)*(.55+.7*li+vein)+hot*sp*1.4+body*rm*1.2; float al=.92; gl_FragColor=vec4(c*al,al); }`, { depthWrite: true, side: THREE.FrontSide })), 4); tint(lines, look)
  function lay() { for (let i = 0; i < LINES; i++) { const thick = i < 11; lineG.attributes.a.setXYZW(i, thick ? i * 4.8 : rnd(0, 56), rnd(30, 42), i / (thick ? 4.4 : 21) * TAU + rnd(-0.3, 0.3), rnd(1.5, 3)); lineG.attributes.b.setXYZW(i, rnd(1.8, 3), thick ? rnd(0.04, 0.066) : rnd(0.012, 0.028), rnd(0, 9), 0) } lineG.attributes.a.needsUpdate = lineG.attributes.b.needsUpdate = true }
  /** The glow around the axe head: hollow, so the axe stays visible; on the way down it is dragged out into a comet. */
  const hu = { k: { value: 0 }, tail: { value: V() } }, halo = put(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), mat(hu, `uniform vec3 tail; uniform float clock,k; varying vec3 N,P,O; varying float q; void main(){ vec3 n=normalize(position); float l=length(tail), b=l>.01?max(0.,dot(n,tail/l)):0.; q=b*min(1.,l); float w=sin(n.x*5.+clock*.31)*sin(n.y*6.-clock*.27)*sin(n.z*5.+clock*.22); vec3 p=n*(.40+.05*w+.05*k); p+=tail*b*b*(.8+.45*w); O=n; N=normalize(n-tail*b*.4); vec4 m=modelMatrix*vec4(p,1.); P=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }`,
    `uniform float clock,k; varying vec3 N,P,O; varying float q; void main(){ float nv=abs(dot(normalize(N),normalize(cameraPosition-P))), n=cl(vec2(atan(O.z,O.x)*.48,O.y*.35-q*.5+clock*.016)), f=fi(vec2(atan(O.z,O.x)*.32+n*.16,O.y*.30-q*.45+clock*.024)), soft=smoothstep(.02,.55,nv); // no rim: it fades out at its outline, so it is a flame and not a ball
      float a=clamp((smoothstep(.36,.80,f*.72+n*.42)*1.0+.06)*soft*k*smoothstep(1.02,.30,q+(n-.5)*.7),0.,1.), h=clamp(f*.62+n*.42-q*.50+.02,0.,1.); gl_FragColor=vec4(ramp(h)*(.8+h*h*1.5)*a,a*.22); }`)), 5); tint(halo, look)
  function glowAxe(k, at, tail) { halo.visible = k > 0.01; if (!halo.visible) return; hu.k.value = k; halo.position.copy(at); hu.tail.value.copy(tail) }

  let beat = -1
  /** Every frame while the power gathers. */
  function gather(now, k, foot, axe) {
    lines.visible = now != null && now >= 0; if (!lines.visible) { if (now == null) for (const s of stones) if (s.float) s.on = false; beat = -1; return }
    if (beat < 0) lay(); gu.F.value.copy(foot); gu.H.value.copy(axe); gu.now.value = now
    const n = Math.floor(now / 3); if (n === beat) return; beat = n
    if (now > 74) return
    if (n % 7 === 0) { ring(foot, 2.7 - k * 0.5, 0.35, 24, look); for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), r = rnd(1.4, 2.2); puff(V(foot.x + Math.cos(a) * r, 0.08, foot.z + Math.sin(a) * r), rnd(0.2, 0.34), rnd(26, 40), V(-Math.cos(a) * 0.05, 0.004, -Math.sin(a) * 0.05), { a: 0.45, drag: 0.98 }) } }
    if (n < 18) { const a = n * 2.4, r = rnd(0.75, 1.5); stone(V(foot.x + Math.cos(a) * r, 0.03, foot.z + Math.sin(a) * r), V(0, rnd(0.45, 0.95), 0), rnd(0.035, 0.085), 3, { float: 1, hot: 0.8, g: 0 }) }
    for (let i = 0; i < 2 + k * 3; i++) { const a = rnd(0, TAU), r = rnd(0.3, 0.9); pic(2, rnd(20, 34), V(foot.x + Math.cos(a) * r, rnd(0.05, 0.6), foot.z + Math.sin(a) * r), rnd(0.12, 0.28), rnd(0.025, 0.05), { v: V(-Math.sin(a) * 0.02, rnd(0.03, 0.075), Math.cos(a) * 0.02), drag: 0.99, g: 0, pow: 1.4 }) }
    if (k > 0.35) for (let i = 0; i < 2; i++) { const d = V(rnd(-1, 1), rnd(-0.8, 0.8), rnd(-1, 1)).normalize(), l = rnd(9, 14), r = rnd(0.5, 1); pic(2, l, axe.clone().addScaledVector(d, r), 0.2, 0.04, { v: d.multiplyScalar(-r / l), drag: 1, pow: 1 + k }) }
    if (Math.random() < k * 0.5) pic(3, 6, axe.clone().add(V(rnd(-0.2, 0.2), rnd(-0.3, 0.2), 0.1)), 0.35, 0.45, { r: rnd(0, 6), pow: 1.4 })
  }
  /** The jump: the floor under the feet gives way, the floating stones fall. */
  function jump(p) {
    for (const s of stones) if (s.float) Object.assign(s, { float: 0, g: 9.8, life: s.age + rnd(0.7, 1.1), v: V(rnd(-0.6, 0.6), 0.4, rnd(-0.6, 0.6)) })
    ring(p, 0.3, 1.7, 26, look); crown(p, 0.35, 1.1, 0.8, 22, look); burst(p.clone().setY(0.05), V(0.12, 1, 0), 0.42, 1.9, 24, look); old.crack(p.x * UNIT, -p.z * UNIT, 300, old.look, 120); flash.set(p.x, 0.2, p.z, 1.6)
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = rnd(0.07, 0.12); puff(V(p.x + Math.cos(a) * 0.3, 0.08, p.z + Math.sin(a) * 0.3), rnd(0.28, 0.48), rnd(34, 56), V(Math.cos(a) * v, rnd(0.006, 0.03), Math.sin(a) * v), { a: 0.75 }) }
    for (let i = 0; i < 7; i++) { const a = rnd(0, TAU); stone(V(p.x, 0.1, p.z), V(Math.cos(a) * rnd(0.8, 2), rnd(1.6, 3.2), Math.sin(a) * rnd(0.8, 2)), rnd(0.03, 0.07), rnd(0.8, 1.2)) } streaks(18, p.clone().setY(0.2), look, 0.12, 1.4)
  }
  /** Air torn along the falling hero. */
  function plunge(p) { for (let i = 0; i < 3; i++) pic(2, rnd(9, 15), p.clone().add(V(rnd(-0.6, 0.35), rnd(-0.2, 0.9), rnd(-0.45, 0.45))), rnd(0.35, 0.8), rnd(0.03, 0.06), { v: V(-0.02, rnd(0.03, 0.07), 0), g: 0, pow: 1.3 }) }

  // ---------- the shock wall: a standing body of torn energy, three shells deep, that runs out over the floor. Thinner toward the camera, so the hero stays readable
  const wu = { T: { value: 0 }, R: { value: 1 }, h: { value: 1 }, fade: { value: 1 }, seed: { value: 0 } }, wallG = new THREE.BufferGeometry()
  { const p = [], ix = [], NA = 120, NH = 12; for (let l = 0; l < 3; l++) for (let i = 0; i <= NA; i++) for (let j = 0; j <= NH; j++) { const o = p.length / 3; p.push(i / NA, j / NH, l / 2); if (i < NA && j < NH) ix.push(o, o + 1, o + NH + 1, o + 1, o + NH + 2, o + NH + 1) } wallG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wallG.setIndex(ix) }
  const WV = `uniform float T,R,h,seed; varying vec3 k,W,N; varying float side; void main(){ k=position; float a=position.x*6.28318, y=position.y, l=position.z, up=.62+.24*sin(a*3.+seed)+.14*sin(a*8.-seed*2.); float r=max(.05,R*(1.-.10*l)-.12*l+(.42*y*y-.16*sin(y*3.1))*(.5+.12*R)+.05*sin(a*17.+y*5.+T*30.)); vec3 d=vec3(cos(a),0.,sin(a)); vec3 p=d*r+vec3(0.,y*h*up*(1.-.28*l),0.); N=normalize(d-vec3(0.,.55*y,0.)); side=d.z; vec4 m=modelMatrix*vec4(p,1.); W=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }`
  const wall = put(new THREE.Mesh(wallG, mat(wu, WV, `uniform float T,R,fade,seed; varying vec3 k,W,N; varying float side; void main(){ float y=k.y, x=k.x*2.+k.z*.31, n=cl(vec2(x*2.,y*.42-T*1.7+seed)), f=fi(vec2(x*1.5+n*.07,y*.30-T*1.15+seed)), s=si(vec2(x*4.,y*.7-T*1.4)), nv=abs(dot(normalize(N),normalize(cameraPosition-W))), fr=pow(1.-nv,1.8);
      float m=n*.55+f*.62+s*.18, eat=y*.82+(1.-fade)*.75+k.z*.10, keep=smoothstep(eat-.10,eat+.20,m), foot=exp(-y*7.), a=keep*(.22+.55*f+.45*fr+foot*.35)*smoothstep(0.,.35,fade)*mix(1.,.24,smoothstep(.0,.7,side))*mix(1.,.6,k.z); a=clamp(a,0.,1.);
      float h=clamp(m*.90-y*.55+foot*.28+fr*.16-(1.-fade)*.3,0.,1.); gl_FragColor=vec4(ramp(h)*(.85+h*h*1.5)*a,a*mix(.8,.5,h)); }`)), 4); tint(wall, look)
  const haze = put(new THREE.Mesh(wallG, mat({ ...wu, grab: { value: grab }, res }, WV, `uniform sampler2D grab; uniform vec2 res; uniform float T,fade; varying vec3 k,W,N; varying float side; void main(){ if(k.z>.1) discard; float y=k.y; vec2 p=vec2(k.x*7.,y*.6-T*1.2); vec2 n=vec2(cl(p)-.5,cl(p.yx+.3)-.5)+vec2(0.,.35*sin(y*3.14)); float a=sin(y*3.14159)*fade; gl_FragColor=vec4(texture2D(grab,gl_FragCoord.xy/res+n*.055*a).rgb,1.)*smoothstep(0.,.35,a); }`)), 0); bends.push(haze)

  /** The blade meets the ground: light only. The rest waits for the end of the impact stop. */
  function impact(p) {
    const c = V(p.x, 0, p.z), q = c.clone().setY(0.3); su.C.value.copy(c); slabs.position.copy(c); melt.position.set(c.x, 0.008, c.z); wall.position.copy(c); haze.position.copy(c); wu.seed.value = rnd(0, 9); flash.set(c.x, 0.3, c.z, 1.1)
    pic(0, 17, q, 2.3, 2.3, { pow: 2, grow: 0.6, r: 0.25 }); pic(0, 11, q, 1.2, 1.2, { pow: 2, r: 0.8 }); pic(1, 20, q.clone().setY(1.3), 1.5, 3.4, { pow: 1.8 }); pic(1, 15, q, 0.8, 3.6, { pow: 1.6, r: Math.PI / 2 })
    lens.position.copy(q); lens.quaternion.setFromUnitVectors(UP, eye.clone().sub(q).normalize()); run(lens, 26, (k) => { lens.scale.setScalar(lerp(0.4, 4, 1 - (1 - k) ** 2)); lens.material.uniforms.t.value = k })
    streaks(34, q, look, 0.2, 1.3); for (let i = 0; i < 8; i++) pic(3, rnd(8, 14), V(c.x + rnd(-1, 1), rnd(0.1, 0.6), c.z + rnd(-0.8, 0.8)), 0.7, rnd(0.5, 0.95), { r: rnd(0, 6), pow: 1.6, wait: i * 1.5 })
  }
  /** The ground bursts. */
  function detonate(p, reach) {
    const c = V(p.x, 0, p.z), q = c.clone().setY(0.25); warp.position.set(c.x, 0.05, c.z); run(warp, 34, (k) => { warp.scale.setScalar(lerp(0.6, reach * 1.2, 1 - (1 - k) ** 1.6)); warp.material.uniforms.t.value = k })
    crown(c, 0.22, 0.95, 4.4, 36, look); burst(c, V(0.1, 1, 0), 1.25, 3.7, 32, look); old.later(3, () => crown(c, 0.5, 2.1, 1.5, 28, look)); old.later(5, () => burst(c, V(0.45, 1, -0.2), 0.8, 3.1, 28, look)); ring(c, 0.4, reach * 0.8, 40, look); old.later(6, () => ring(c, 0.3, reach * 0.5, 36, look))
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd(-0.15, 0.15), lean = rnd(0.4, 1.25), front = Math.sin(a) > 0.5; if (Math.cos(a) < -0.7) continue
      shard(V(c.x + Math.cos(a) * rnd(0.15, 0.8), 0.02, c.z + Math.sin(a) * rnd(0.15, 0.8)), V(Math.cos(a) * lean, 1, Math.sin(a) * lean), rnd(0.7, front ? 0.9 : 1.8), rnd(18, 32), 0.03, i % 4) }
    for (let i = 0; i < 40; i++) { const big = i < 12, a = big ? rnd(-2.2, 0.35) : rnd(0, TAU), v = rnd(big ? 2 : 1.4, 5.4); if (Math.cos(a) < -0.8 && i % 3) continue // the big ones fly away from the camera and the hero
      stone(V(c.x + Math.cos(a) * 0.35, 0.15, c.z + Math.sin(a) * 0.35), V(Math.cos(a) * v, rnd(2.6, big ? 5.6 : 7.4), Math.sin(a) * v * (Math.sin(a) > 0 ? 0.6 : 1)), big ? rnd(0.09, 0.17) : rnd(0.03, 0.08), rnd(1.5, 2.3)) }
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + rnd(-0.1, 0.1), v = rnd(0.13, 0.23); puff(V(c.x + Math.cos(a) * 0.9, 0.08, c.z + Math.sin(a) * 0.9), rnd(0.42, 0.75), rnd(46, 84), V(Math.cos(a) * v, rnd(0.005, 0.024), Math.sin(a) * v), { a: Math.sin(a) > 0.4 ? 0.5 : 0.85, drag: 0.94 }) }
    old.later(5, () => { for (let i = 0; i < 12; i++) puff(V(c.x + rnd(-0.4, 0.5), rnd(0.2, 0.8), c.z - rnd(0.3, 1.1)), rnd(0.45, 0.8), rnd(60, 100), V(rnd(-0.02, 0.03), rnd(0.035, 0.085), rnd(-0.03, 0)), { a: 0.5 }) })
    streaks(40, q, look, 0.24, 1.5); old.debris(30, c.x * UNIT, 24, -c.z * UNIT, 40, old.look, 0, 1.1); old.sparks(16, c.x * UNIT, 40, -c.z * UNIT, 42, old.look, 0, 1.2); for (let i = 0; i < 5; i++) embers(c)
  }
  /** Glowing flakes that rise from the cracks and stay in the air. */
  function embers(c, n = 6) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(0.2, 2.4); pic(2, rnd(60, 120), V(c.x + Math.cos(a) * r, rnd(0.05, 0.3), c.z + Math.sin(a) * r), rnd(0.03, 0.07), rnd(0.02, 0.035), { v: V(rnd(-0.008, 0.008), rnd(0.012, 0.034), rnd(-0.008, 0.008)), drag: 0.995, g: -0.00012, pow: 1.5 }) } }
  /** sec = fight time since the hit (null = no broken ground), close = 0-1 the ground sinks back, keep = [x, z, radius] of everything that stands on the floor. */
  function ruin(sec, close = 0, front = 10, reach = 6.5, keep) {
    const on = sec != null && sec > 0; slabs.visible = melt.visible = on && close < 1; const R = 0.35 + front * Math.max(0, sec || 0), k = clamp((R - 0.35) / (reach * 1.3), 0, 1); wall.visible = haze.visible = on && k < 1; if (!on) return
    su.T.value = sec; su.shut.value = close; if (keep) su.keep.value.forEach((v, i) => (keep[i] ? v.set(...keep[i]) : v.set(99, 99, 0))); wu.T.value = sec; wu.R.value = R; wu.h.value = 2.7 * smoothstep(k, -0.05, 0.22) * (1 - 0.35 * k); wu.fade.value = 1 - smoothstep(k, 0.45, 1)
  }
  /** The axe is torn out of the rock. */
  function free(p) {
    const q = p.clone().setY(0.3); burst(p.clone().setY(0.05), V(-0.35, 1, 0.25), 0.6, 1.6, 22, look); pic(0, 12, q, 1, 1, { pow: 1.6, grow: 0.5 }); streaks(22, q, look, 0.16, 1.3, V(-0.4, 0.5, 0.2)); for (let i = 0; i < 9; i++) shard(V(p.x, 0.05, p.z), V(rnd(-1, 0.4), 1, rnd(-0.6, 0.8)), rnd(0.3, 0.75), rnd(12, 20), 0.045, i % 3)
    for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(0.6, 2.2); stone(V(p.x, 0.12, p.z), V(Math.cos(a) * v - 0.5, rnd(1.8, 3.8), Math.sin(a) * v), rnd(0.03, 0.08), rnd(0.8, 1.1)) } for (let i = 0; i < 7; i++) { const a = rnd(0, TAU); puff(V(p.x, 0.15, p.z), rnd(0.3, 0.5), rnd(30, 50), V(Math.cos(a) * 0.05, rnd(0.02, 0.04), Math.sin(a) * 0.05), { a: 0.7 }) }
  }

  function step(sec) {
    let n = 0; for (const o of stones) { if (!o.on) continue; if ((o.age += sec) >= o.life) { o.on = false; continue }
      if (o.float) { o.v.multiplyScalar(0.985 ** (sec * 60)); o.p.addScaledVector(o.v, sec); o.r.addScaledVector(o.w, sec * 0.18) }
      else { o.v.y -= o.g * sec; o.p.addScaledVector(o.v, sec); o.r.addScaledVector(o.w, sec); const low = o.s.y * 0.7; if (o.p.y < low && o.v.y < 0) { o.p.y = low; o.v.y *= -0.32; o.v.x *= 0.62; o.v.z *= 0.62; o.w.multiplyScalar(0.5); if (o.v.y < 0.35) o.v.y = 0 } }
      const e = Math.min(1, o.age * 14) * Math.min(1, (o.life - o.age) * 4); rocks.setMatrixAt(n, M4.compose(o.p, Q.setFromEuler(E.set(o.r.x, o.r.y, o.r.z)), S3.copy(o.s).multiplyScalar(Math.max(0.001, e)))); hotA.setX(n++, o.hot * Math.exp(-o.age * (o.float ? 0 : 1.1))) }
    rocks.count = n; rocks.visible = n > 0; if (n) rocks.instanceMatrix.needsUpdate = hotA.needsUpdate = true
  }
  const wipe = () => { ruin(null); gather(null); glowAxe(0); for (const s of stones) s.on = false; rocks.visible = false }, alive = () => wall.visible || melt.visible || lines.visible || halo.visible
  return { solids: [slabs, rocks], step, wipe, alive, api: { gather, jump, plunge, glowAxe, impact, detonate, embers, ruin, free } }
}
