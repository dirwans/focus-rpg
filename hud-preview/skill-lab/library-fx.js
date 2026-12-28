/* Effects made after the user's VFX library (D:\Game-Engine\VFX, "Free Slash VFX"), rebuilt for Three.js on the real path of the axe. What its shaders do, and what is kept here:
 *   Slash.shadergraph       a painted brush runs along the arc, noise bends it and eats it away, the colour is far brighter than white (needs bloom)
 *   "Slash Distortion"      a second sheet that bends the picture behind the cut
 *   Impact.shadergraph      spikes and a fire ring that are cut away by noise; the spikes are solid 3D shards here
 *   Smoke (Earth version)   thick dust that dissolves; here soft lit volumes, because the user wants 3D effects, not a cartoon look
 * The older effects in skill-fx.js stay as they are and still give small sparks, stones and cracks; `?fx=old` shows them alone. World metres, y up, z to the camera. */
import * as THREE from 'three'
import { UNIT, LOOK } from './skill-fx.js'
import { breakerFx } from './breaker-fx.js'
import { passiveFx } from './passive-fx.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), TAU = Math.PI * 2, { clamp, lerp, smoothstep } = THREE.MathUtils
/** deep = shadow side, main = body, hot = bright strands. */
const HUE = { axe: { deep: '#2a0a8c', main: '#7b2cff', hot: '#b9d6ff' }, blood: { deep: '#3a0003', main: '#d60409', hot: '#ff9c6e' }, iron: { deep: '#02222f', main: '#0a93ad', hot: '#d8fdff' }, gold: { deep: '#3d0f00', main: '#e65a00', hot: '#ffdc9a' } }
const COMMON = `precision highp float; uniform sampler2D noise; uniform vec3 deep, body, hot;
float cl(vec2 p){ return texture2D(noise,p).r; } float fi(vec2 p){ return texture2D(noise,p).g; } float si(vec2 p){ return texture2D(noise,p).b; }
vec3 ramp(float x){ return mix(mix(deep,body,smoothstep(.0,.45,x)),hot,smoothstep(.5,1.,x)); }`

export function libraryFx(old) {
  const G = new THREE.Group(); G.scale.set(UNIT, UNIT, -UNIT); old.S.add(G) // back to plain metres
  const T = (n, wrap) => { const t = new THREE.TextureLoader().load(`lib/${n}.png`); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t }
  const slashT = T('slash'), noiseT = T('noise', true), floorT = T('floor'), sprT = T('sprites'), grab = new THREE.FramebufferTexture(4, 4), res = { value: new THREE.Vector2(4, 4) }, clock = { value: 0 }
  const paint = (l) => { const h = HUE[l] || HUE.axe; return { deep: new THREE.Color(h.deep).convertLinearToSRGB(), body: new THREE.Color(h.main).convertLinearToSRGB(), hot: new THREE.Color(h.hot).convertLinearToSRGB() } }, PAINT = { axe: paint('axe'), blood: paint('blood'), iron: paint('iron'), gold: paint('gold') }
  const kind = (look) => look.A.g > look.A.r ? 'iron' : look.A.r > 0.7 && look.A.b < 0.4 ? (look.A.g > 0.3 ? 'gold' : 'blood') : 'axe'
  const mat = (u, vs, fs, o) => new THREE.ShaderMaterial({ uniforms: { noise: { value: noiseT }, deep: { value: V() }, body: { value: V() }, hot: { value: V() }, clock, ...u }, vertexShader: vs, fragmentShader: COMMON + fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o })
  const tint = (m, look) => { const c = PAINT[kind(look)], u = m.material.uniforms; for (const k of ['deep', 'body', 'hot']) u[k].value.set(c[k].r, c[k].g, c[k].b) }
  const put = (m, order) => { m.frustumCulled = false; m.renderOrder = order; m.visible = false; G.add(m); return m }, bends = [], fades = []
  /** Runs step(k) with k 0-1 over `life` frames. */
  const run = (m, life, step) => { m.visible = true; const f = { m, life, age: 0, step }; const i = fades.findIndex((q) => q.m === m); if (i >= 0) fades.splice(i, 1); fades.push(f); step(0) }

  // ---------- the slash: two brushed sheets (one flat, one cupped) and a bending sheet on the path of the axe
  const VS = 'attribute vec4 d; varying vec4 k; varying vec3 W; void main(){ k=d; W=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }' // d: time, along 0-1, across 0-1, strength
  const SLASH = `uniform sampler2D slash; uniform float now,life,head,tail,seed,gain; varying vec4 k; varying vec3 W; void main(){
    float age=(now-k.x)/life, x=(head-k.y)/tail, v=k.z; if(x<-.02||x>1.15||age<-.05) discard; age=clamp(age,0.,1.);
    float n=cl(vec2(k.y*1.3+seed-now*.006,v*.55+seed)), f=fi(vec2(k.y*.55-now*.012+seed,v*.75+n*.12)), s=si(vec2(k.y*1.5+seed,v*.9-now*.01));
    float bend=(n-.5)*(.10+.42*x), vv=clamp(v+bend*(1.-.35*v),0.,1.); vec2 q=vec2(clamp(x*.92+.035+(f-.5)*.10*x,0.,1.),vv); float b=texture2D(slash,q).r, b2=texture2D(slash,vec2(clamp(x*.8+.05,0.,1.),clamp(vv*.8+.18,0.,1.))).r;
    float m=b*.8+b2*.25*f+s*.18*(1.-x), eat=x*.52+age*.62, keep=smoothstep(eat-.10,eat+.10,m*.72+n*.42+f*.12), rimd=abs(v-.95+(n-.5)*.10*(.3+x)), rim=exp(-rimd*rimd*900.)*(1.-x)*(1.-age);
    float inner=smoothstep(.0,.42,v+(f-.5)*.3), front=exp(-max(x,0.)*13.)*smoothstep(-.02,.02,x), a=keep*inner*smoothstep(1.,.90,v)*k.w*smoothstep(1.,.75,age);
    vec3 g=normalize(cross(dFdx(W),dFdy(W))); g*=sign(dot(g,cameraPosition-W)); vec3 bump=vec3(cl(vec2(k.y*1.3+seed-now*.006+.03,v*.55+seed))-n,0.,f-fi(vec2(k.y*.55-now*.012+seed,v*.75+n*.12+.03)))*2.2; vec3 nn=normalize(g+bump); float face=abs(dot(nn,normalize(cameraPosition-W))), lit=clamp(dot(nn,normalize(vec3(-.4,.8,.45))),0.,1.); float grain=(.62+.62*f*b+.25*s)*(.62+.55*lit), heat=clamp((m*.80-x*.40-age*.36)*grain+front*.30,0.,1.); vec3 c=ramp(heat)*(.85+pow(heat,3.)*1.9)+hot*(front*1.1*v*v+rim*2.4); a=clamp(a*(.34+.42*m+.42*pow(1.-face,1.5))+rim*k.w*.8*keep,0.,1.)*gain*smoothstep(.0,.16,W.y); gl_FragColor=vec4(c*a,a*mix(.92,.45,heat)); }`
  const BEND = `uniform sampler2D grab; uniform vec2 res; uniform float now,life,head,tail,seed; varying vec4 k; varying vec3 W; void main(){ float x=(head-k.y)/tail, age=clamp((now-k.x)/life,0.,1.); if(x<0.||x>1.) discard; vec2 p=vec2(k.y*1.1-now*.02+seed,k.z*.8); vec2 n=vec2(si(p)-si(p+vec2(.02,0.)),si(p)-si(p+vec2(0.,.02)))+(vec2(cl(p*.7),cl(p.yx*.7+.3))-.5)*.35;
    float a=smoothstep(0.,.3,k.z)*smoothstep(1.,.8,k.z)*smoothstep(1.,.4,x)*(1.-age)*k.w; gl_FragColor=vec4(texture2D(grab,gl_FragCoord.xy/res+n*.075*a).rgb,1.)*smoothstep(0.,.25,a); }`
  const own = () => ({ slash: { value: slashT }, grab: { value: grab }, res, now: { value: 0 }, life: { value: 1 }, head: { value: 0 }, tail: { value: 1 }, seed: { value: 0 }, gain: { value: 1 } })
  const cuts = Array.from({ length: 3 }, () => { const u = own(), g = [0, 1, 2].map(() => new THREE.BufferGeometry()), bend = put(new THREE.Mesh(g[0], mat(u, VS, BEND)), 1); bends.push(bend); return { u, g, bend, main: put(new THREE.Mesh(g[0], mat(u, VS, SLASH)), 5), cup: put(new THREE.Mesh(g[1], mat({ ...u, seed: { value: 0 }, gain: { value: 0.6 } }, VS, SLASH)), 4), low: put(new THREE.Mesh(g[2], mat({ ...u, seed: { value: 0 }, gain: { value: 0.7 } }, VS, SLASH)), 4), pts: null } })
  function buildSheet(slot, pts, look, life) {
    tint(pics, look); tint(smoke, look); tint(sm, look)
    const c = cuts[slot], n = pts.length, M = 10, arc = [0]; for (let i = 1; i < n; i++) arc.push(arc[i - 1] + pts[i].p.distanceTo(pts[i - 1].p)); const L = arc[n - 1] || 1; c.pts = pts; c.arc = arc.map((a) => a / L); c.t0 = pts[0].t; c.t1 = pts[n - 1].t; c.life = life
    for (let layer = 0; layer < 3; layer++) { const pos = [], d = [], ix = []
      for (let i = 0; i < n; i++) { const { o, p, k, t } = pts[i], way = p.clone().sub(o), len = way.length(), tan = pts[Math.min(n - 1, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p), up = way.clone().cross(tan).normalize(); if (up.lengthSq() < 0.1) up.set(0, 1, 0); if (up.y < 0) up.negate()
        for (let j = 0; j <= M; j++) { const v = j / M, r = layer ? lerp(0.3, 1.04, v) : lerp(0.12, 1.12, v), body = Math.sin(Math.pow(v, 0.8) * Math.PI) * len, lift = layer === 1 ? 0.17 * body + 0.10 * v * len : layer === 2 ? -0.17 * body : 0.02 * body, q = o.clone().addScaledVector(way, r).addScaledVector(up, lift * k); pos.push(q.x, Math.max(0.02, q.y), q.z); d.push(t, c.arc[i], v, smoothstep(c.arc[i], 0, 0.12) * (0.45 + 0.55 * k)) } }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; ix.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1) }
      const g = c.g[layer]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4)); g.setIndex(ix) }
    tint(c.main, look); tint(c.cup, look); tint(c.low, look); c.low.material.uniforms.seed.value = Math.random() * 7; c.u.seed.value = Math.random() * 7; c.cup.material.uniforms.seed.value = Math.random() * 7; c.u.life.value = life; c.u.tail.value = 0.85
  }
  function sheet(slot, now) {
    const c = cuts[slot], on = now != null && c.pts && now > c.t0 && now < c.t1 + c.life; c.main.visible = c.cup.visible = c.low.visible = c.bend.visible = !!on; if (!on) return; const { pts, arc } = c; let h
    if (now >= c.t1) { const k = (now - c.t1) / c.life; h = 1 + 0.75 * (1 - (1 - k) ** 2) } else { let i = 1; while (pts[i].t < now) i++; h = lerp(arc[i - 1], arc[i], (now - pts[i - 1].t) / (pts[i].t - pts[i - 1].t)) } // the brush flows on after the axe has stopped
    c.u.now.value = now; c.u.head.value = h }

  // ---------- pictures: 0 star, 1 flare, 2 streak that flies, 3 lightning, 4-7 spikes that stand on the ground
  const MAX = 150, qg = new THREE.InstancedBufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); qg.setIndex([0, 1, 2, 0, 2, 3]); const AT = ['a', 'b', 'c'].map((n) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); qg.setAttribute(n, x); return x })
  const pics = put(new THREE.Mesh(qg, mat({ spr: { value: sprT } }, `attribute vec4 a,b,c; varying vec2 p; varying vec4 C; void main(){ // a: place, width | b: way or turn, height | c: picture, age, power, seed
      p=position.xy; C=c; vec4 w=viewMatrix*vec4(a.xyz,1.); if(c.x>1.5&&c.x<2.5){ vec2 d=(viewMatrix*vec4(b.xyz,0.)).xy; d=normalize(d+1e-5); w.xy+=d*p.x*a.w+vec2(-d.y,d.x)*p.y*b.w; } else { vec2 q=vec2(p.x*a.w,(c.x>3.5?p.y+1.:p.y)*b.w); float s=sin(b.x),o=cos(b.x); w.xy+=mat2(o,s,-s,o)*q; } w.z+=.25; gl_Position=projectionMatrix*w; }`,
    `uniform sampler2D spr; varying vec2 p; varying vec4 C; void main(){ vec2 u=(p*.5+.5)*.985+.0075; float i=C.x<3.5?C.x:C.x-4.; float m=texture2D(spr,vec2((i+u.x)*.25,(C.x<3.5?.5:0.)+u.y*.5)).r, n=cl(p*.32+C.w), t=C.y, keep=smoothstep(t*1.15-.16,t*1.15+.06,n*.75+m*.35);
      if(C.x<.5) m=m*1.15+exp(-dot(p,p)*26.)*.6; float a=clamp(m*1.5,0.,1.)*keep*(1.-t*t), h=clamp(m*1.2-t*.6+.12,0.,1.); if(C.x>3.5) h=clamp(m*1.05+p.y*.22-t*.8+.1,0.,1.); vec3 c=ramp(h)*(1.+h*h*2.6*C.z); gl_FragColor=vec4(c*a,a*(C.x>3.5?.85:.25))*min(1.,C.z); }`)), 7)
  const bits = Array.from({ length: MAX }, () => ({ on: false })); let bi = 0; pics.visible = true
  const pic = (type, life, p, w, h, o) => { const b = bits[bi++ % MAX]; Object.assign(b, { on: true, type, life, age: 0, p: p.clone(), w, h, v: V(), g: 0, drag: 0.92, r: 0, pow: 1, grow: 0, seed: rnd(0, 9), wait: 0, k: 'axe' }, o); return b }
  const streaks = (n, p, look, pow, up = 0.4, dir) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(0.35, 1) * pow, d = V(Math.cos(a), rnd(-0.3, 1) * up + 0.08, Math.sin(a)); if (dir) d.addScaledVector(dir, 1.1); pic(2, rnd(12, 26), p, rnd(0.16, 0.4), rnd(0.05, 0.11), { v: d.multiplyScalar(v), g: 0.0035, pow: 1.4 }) } }

  // ---------- smoke: soft volumes. Each puff looks up how much smoke lies between it and the light, so it has a lit side, a dark side and depth
  const PUFFS = 60, pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', qg.attributes.position); pg.setIndex(qg.index); const PA = ['a', 'b'].map((n) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, x); return x })
  const smoke = put(new THREE.Mesh(pg, mat({ fire: { value: new THREE.Vector4(0, 0, 0, 0) } }, `attribute vec4 a,b; varying vec2 p; varying vec3 W; varying vec4 t; void main(){ // a: place, size | b: age, seed, turn, strength
      p=position.xy; t=b; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); W=a.xyz+(r*p.x+u*p.y)*a.w; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
    `uniform vec4 fire; varying vec2 p; varying vec3 W; varying vec4 t; mat2 rot; float D(vec2 q){ float r=dot(q,q); vec2 z=rot*q; float n=cl(z*.21+t.y)*.6+cl(z*.52+t.y*1.7+t.x*.10)*.28+cl(z*1.2+t.y*.6-t.x*.14)*.16; return smoothstep(0.,.8,(1.-r)*1.15+(n-.5)*2.1-t.x*.75-.18)*smoothstep(1.,.7,r); }
    void main(){ float s=sin(t.z),o=cos(t.z); rot=mat2(o,s,-s,o); float d=D(p); if(d<.004) discard; vec2 L=vec2(-.50,.86); float th=D(p+L*.13)+D(p+L*.28)+D(p+L*.48)*1.2, sun=exp(-th*.95), z=sqrt(max(0.,1.-dot(p,p))), nl=clamp(dot(vec3(p,z),vec3(-.45,.72,.53)),0.,1.);
      vec3 c=mix(vec3(.13,.12,.20),vec3(.80,.79,.92),sun*.62+nl*.34); float f=length(W-fire.xyz); c+=(body*.9+hot*.15)*fire.w*exp(-f*1.9)*(.35+.65*exp(-d*1.2)); float a=d*.80*t.w*smoothstep(1.,.45,t.x)*smoothstep(0.,.10,t.x)*smoothstep(-.02,.22,W.y); gl_FragColor=vec4(c*a,a); }`), 3)); smoke.visible = true
  const puffs = Array.from({ length: PUFFS }, () => ({ on: false })); let pi = 0; const eye = V(0, 1, 9)
  const puff = (p, s, life, v, o) => Object.assign(puffs[pi++ % PUFFS], { on: true, p: p.clone(), s, life, v, age: 0, seed: rnd(0, 9), r: rnd(0, 6), sp: rnd(-0.012, 0.012), a: 1, drag: 0.92 }, o)

  // ---------- shards of energy: solid 3D splinters with a bright rim
  const SH = 40, shardG = new THREE.ConeGeometry(1, 1, 7, 6).translate(0, 0.5, 0), sm = put(new THREE.InstancedMesh(shardG, mat({}, 'attribute vec2 k; varying vec3 N,P; varying vec3 q; void main(){ mat4 m=viewMatrix*instanceMatrix; vec3 p=position; p.xz*=.55+.9*(1.-p.y)*p.y*2.; vec4 w=m*vec4(p,1.); P=w.xyz; N=normalize(mat3(m)*(normal/vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz)))); q=vec3(position.y,k); gl_Position=projectionMatrix*w; }',
    'varying vec3 N,P; varying vec3 q; void main(){ vec3 n=normalize(N); float f=1.-abs(dot(n,normalize(-P))), t=q.y, c=cl(vec2(q.x*.35+q.z,atan(n.x,n.z)*.16+q.z)), keep=smoothstep(t*1.2-.18,t*1.2+.04,c*.8+.12), h=clamp(pow(f,1.6)*.8+(1.-q.x)*.35-t*.45+(c-.5)*.5,0.,1.), a=keep*(.22+.75*pow(f,1.3)+.35*(1.-q.x))*(1.-t*t)*smoothstep(1.,.8,q.x); a=min(a,1.); gl_FragColor=vec4(ramp(h)*(.7+h*h*2.6)*a,a*.6); }'), SH), 6)
  const sk = new THREE.InstancedBufferAttribute(new Float32Array(SH * 2), 2).setUsage(THREE.DynamicDrawUsage); shardG.setAttribute('k', sk); const shards = Array.from({ length: SH }, () => ({ on: false })), UP = V(0, 1, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = V(); let hi = 0
  const shard = (p, way, len, life, speed, wait = 0) => Object.assign(shards[hi++ % SH], { on: true, p: p.clone(), d: way.normalize().clone(), len, life, age: 0, v: speed, wait, seed: rnd(0, 9) })
  // ---------- on the ground: fire ring, glowing cracks, bending ring, and a crown of energy that stands on the ring
  const FL = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), FV = 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
  const rings = Array.from({ length: 3 }, () => put(new THREE.Mesh(FL, mat({ pic: { value: floorT }, t: { value: 0 }, seed: { value: 0 }, turn: { value: 0 } }, FV, `uniform sampler2D pic; uniform float t,seed,turn; varying vec2 u; void main(){ float r=length(u); if(r>1.) discard; float s=sin(turn),o=cos(turn); vec2 q=mat2(o,s,-s,o)*u; float w=(cl(q*.6+seed)-.5)*.10; float m=texture2D(pic,q*(1.+w)*.5+.5).r, n=cl(q*.9+seed), f=fi(q*.4+seed), keep=smoothstep(t*1.2-.2,t*1.2+.05,n*.8+f*.25), h=clamp(m*(.55+f*.55)-t*.55,0.,1.), a=m*keep*(1.-t*t)*smoothstep(1.,.85,r); a*=.62; gl_FragColor=vec4(ramp(h)*(.7+h*h*1.3)*a,a*.35); }`)), 1))
  const glowCrack = put(new THREE.Mesh(FL, mat({ pic: { value: floorT }, t: { value: 0 } }, FV, `uniform sampler2D pic; uniform float t; varying vec2 u; void main(){ float r=length(u), m=texture2D(pic,u*.5+.5).g, b=texture2D(pic,u*.62+.5).b, grow=smoothstep(r-.08,r+.05,t*16.), g=exp(-t*4.2), pulse=.7+.6*cl(u*.5+vec2(t*2.,0.)), a=smoothstep(.12,.6,m)*grow; vec3 c=ramp(clamp(g*1.25*(1.1-r),0.,1.))*(a*g*3.2*pulse)+body*b*grow*g*.55; gl_FragColor=vec4(c,a*.75*smoothstep(1.,.7,t)); }`)), 1)
  const warp = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2), mat({ grab: { value: grab }, res, t: { value: 0 } }, `varying vec2 u; varying vec4 A,C; void main(){ u=uv*2.-1.; A=projectionMatrix*modelViewMatrix*vec4(position,1.); C=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.); gl_Position=A; }`, `uniform sampler2D grab; uniform vec2 res; uniform float t; varying vec2 u; varying vec4 A,C; void main(){ float r=length(u); if(r>1.) discard; vec2 d=normalize(A.xy/A.w-C.xy/C.w+1e-4); float w=sin(smoothstep(.62,1.,r)*3.14159)*(1.-t); gl_FragColor=vec4(texture2D(grab,gl_FragCoord.xy/res-d*w*.045).rgb*(1.+.18*w),1.)*smoothstep(0.,.12,w); }`)), 0); bends.push(warp)
  const crowns = Array.from({ length: 2 }, () => put(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1, 1, 96, 8, true).translate(0, 0.5, 0), mat({ t: { value: 0 }, seed: { value: 0 } }, 'varying vec2 u; varying vec3 N; void main(){ u=uv; N=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `uniform float t,seed; varying vec2 u; varying vec3 N; void main(){ float x=u.x, y=u.y, n=cl(vec2(x*3.,y*.35-t*.9+seed)), f=fi(vec2(x*2.+n*.06,y*.22-t*.6+seed)), s=si(vec2(x*4.,y*.5-t*.7)), tall=.25+.75*cl(vec2(x*2.,seed)); float m=n*.75+f*.45+s*.2, eat=y/(tall+.25)*.85+t*.6, keep=smoothstep(eat-.06,eat+.16,m), foot=exp(-y*9.), h=clamp(m*1.05-y*.9-t*.5+foot*.5,0.,1.), a=keep*(1.-t*t)*mix(.8,1.,foot); gl_FragColor=vec4(ramp(h)*(1.1+h*h*2.6)*a,a*.5); }`)), 4))
  // a cone of torn energy that bursts out of the far side of a target (the shader of the crown, lying down)
  const bursts = Array.from({ length: 2 }, () => { const m = put(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.22, 1, 64, 10, true).translate(0, 0.5, 0), mat({ t: { value: 0 }, seed: { value: 0 } }, crowns[0].material.vertexShader, '')), 4); m.material.fragmentShader = crowns[0].material.fragmentShader; return m })
  const lens = put(new THREE.Mesh(warp.geometry, warp.material), 0); bends.push(lens)
  let ri = 0, ci = 0, ui = 0
  const burst = (p, way, r, h, life, look) => { const m = bursts[ui++ % 2], u = m.material.uniforms; tint(m, look); m.position.copy(p); m.quaternion.setFromUnitVectors(V(0, 1, 0), way.clone().normalize()); u.seed.value = rnd(0, 9); run(m, life, (k) => { const e = 1 - (1 - k) ** 3; m.scale.set(r * (0.3 + 0.7 * e), h * (0.25 + 0.75 * e), r * (0.3 + 0.7 * e)); u.t.value = k }) }

  // ---------- the drain: solid round streams of energy on curved paths in space. They twist around the line from the wound to the chest, swell in gulps that run toward the hero, and thin out at both ends
  // a: first frame, life, phase, width of the swirl | b: turns, thickness, seed, kind (0 = wound to chest, 1 = around the hero)
  const PATH = `uniform vec3 W,H,F; uniform float now; vec3 path(float u, vec4 a, vec4 b){ float w=a.z+b.x*6.28318*u;
      if(b.w>.5){ w+=now*.10; float r=a.w*(1.-.30*u)+.05*sin(u*9.+b.z); return F+vec3(cos(w)*r,.10+1.95*u,sin(w)*r); }
      vec3 d=H-W; float L=max(length(d),.01); vec3 t=d/L, n=normalize(cross(t,vec3(0.,1.,.001))), m=cross(n,t); w-=now*.055; float e=sin(3.14159*pow(u,.72)), wob=.05*sin(u*13.+b.z*3.-now*.2)*e; vec3 p=mix(W,H,u)+(n*cos(w)+m*sin(w))*(a.w*e+wob); p.y=max(p.y,.08); return p; }`
  const STREAMS = 30, BEADS = 44, tubeG = new THREE.CylinderGeometry(1, 1, 1, 9, 72, true).translate(0, 0.5, 0), flow = { W: { value: V() }, H: { value: V() }, F: { value: V() }, now: { value: 0 } }
  const many = (geo, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]); g.instanceCount = n; for (const k of ['a', 'b']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); return g }
  const streamG = many(tubeG, STREAMS), LIT = `vec3 n=normalize(N), v=normalize(cameraPosition-Q); float nv=clamp(dot(n,v),0.,1.), li=clamp(dot(n,normalize(vec3(-.35,.85,.45))),0.,1.), sp=pow(clamp(dot(n,normalize(v+normalize(vec3(-.35,.85,.45)))),0.,1.),26.), rm=pow(1.-nv,2.2);`
  const stream3 = put(new THREE.Mesh(streamG, mat(flow, PATH + `attribute vec4 a,b; varying vec3 N,Q; varying vec4 k; void main(){ float u=uv.y, l=(now-a.x)/a.y, head=1.06*smoothstep(0.,1.,clamp(l/.30,0.,1.)), tail=1.06*smoothstep(0.,1.,clamp((l-.52)/.48,0.,1.)), on=step(0.,l)*step(l,1.);
      vec3 c=path(u,a,b), t=normalize(path(u+.012,a,b)-path(u-.012,a,b)), s=normalize(cross(t,vec3(.13,.05,1.))), o=cross(s,t); float gulp=pow(max(0.,sin((u*2.4-now*.075+b.z)*6.28318)),3.), r=b.y*(.62+1.15*gulp)*smoothstep(-.005,.14,head-u)*smoothstep(-.005,.20,u-tail)*mix(1.,.45,u)*on;
      N=normalize(s*position.x+o*position.z); Q=c+N*r; k=vec4(u,atan(position.x,position.z)/6.28318,b.z,gulp); gl_Position=projectionMatrix*viewMatrix*vec4(Q,1.); }`,
    `uniform float now; varying vec3 N,Q; varying vec4 k; void main(){ ${LIT} float f=fi(vec2(k.x*1.1-now*.022+k.z,k.y+k.x*.8)), c=cl(vec2(k.x*2.3-now*.035+k.z,k.y*2.)); float vein=smoothstep(.52,.80,f*.62+c*.5), h=clamp(.16+.30*li+.42*vein+.22*k.w,0.,1.); vec3 col=ramp(h)*(.45+.75*li+vein*1.1)+hot*sp*1.5+body*rm*1.25; float al=clamp(.80+.2*vein-(1.-c)*.25*(1.-vein),0.,1.); gl_FragColor=vec4(col*al,al); }`, { depthWrite: true, side: THREE.FrontSide })), 4)
  const beadG = many(new THREE.IcosahedronGeometry(1, 2), BEADS), bead3 = put(new THREE.Mesh(beadG, mat(flow, PATH + `attribute vec4 a,b; varying vec3 N,Q; varying float heat; void main(){ float l=(now-a.x)/a.y, on=step(0.,l)*step(l,1.), u=pow(clamp(l,0.,1.),1.5); vec3 c=path(u,a,b), t=normalize(path(u+.012,a,b)-path(u-.012,a,b)), s=normalize(cross(t,vec3(.13,.05,1.))), o=cross(s,t); float r=b.y*on*sin(3.14159*clamp(l*1.05,0.,1.)); heat=l; vec3 q=position; q.xz*=1.-.35*q.y; N=normalize(s*q.x+o*q.z+t*q.y*.45); Q=c+(s*q.x+o*q.z+t*q.y*2.6)*r; gl_Position=projectionMatrix*viewMatrix*vec4(Q,1.); }`,
    `varying vec3 N,Q; varying float heat; void main(){ ${LIT} vec3 col=ramp(.30+.35*li+.25*heat)*(.6+.8*li)+hot*sp*2.+body*rm*1.4; gl_FragColor=vec4(col,1.); }`, { depthWrite: true, side: THREE.FrontSide })), 4)
  /** New strands for one drain: `n` thick ones, the rest thin; the last 8 wind around the hero when the HP arrives (frame `at`). */
  function strands(look, at) {
    tint(stream3, look); tint(bead3, look); const set = (g, i, a, b) => { g.attributes.a.setXYZW(i, ...a); g.attributes.b.setXYZW(i, ...b) }
    for (let i = 0; i < STREAMS; i++) { if (i >= STREAMS - 8) { const j = i - STREAMS + 8; set(streamG, i, [at - 6 + j * 1.6, rnd(30, 40), j / 8 * TAU, rnd(0.55, 0.72)], [rnd(0.7, 1.2), rnd(0.022, 0.042), rnd(0, 9), 1]); continue }
      const thick = i < 8, j = thick ? i / 8 : i / 14; set(streamG, i, [thick ? i * 1.7 : rnd(0, 18), thick ? rnd(46, 54) : rnd(30, 42), j * TAU + rnd(-0.3, 0.3), thick ? rnd(0.13, 0.27) : rnd(0.1, 0.4)], [rnd(0.4, 0.75), thick ? rnd(0.05, 0.075) : rnd(0.012, 0.024), rnd(0, 9), 0]) }
    for (let i = 0; i < BEADS; i++) set(beadG, i, [rnd(0, 36), rnd(16, 26), rnd(0, TAU), rnd(0.1, 0.45)], [rnd(0.4, 0.8), rnd(0.01, 0.026), rnd(0, 9), 0])
    for (const g of [streamG, beadG]) g.attributes.a.needsUpdate = g.attributes.b.needsUpdate = true
  }
  /** now = frames since the energy began to run (null = none), from the wound to the chest. */
  function stream(now, from, to) { const on = now != null && now >= 0; stream3.visible = bead3.visible = on; if (!on) return; flow.now.value = now; flow.W.value.copy(from); flow.H.value.copy(to); flow.F.value.set(to.x, 0, to.z) }
  const ring = (p, r0, r1, life, look, seedTurn = rnd(0, 6)) => { const m = rings[ri++ % 3], u = m.material.uniforms; tint(m, look); m.position.set(p.x, 0.03 + 0.01 * (ri % 3), p.z); u.seed.value = rnd(0, 9); run(m, life, (k) => { const e = 1 - (1 - k) ** 3; m.scale.setScalar(lerp(r0, r1, e) * 1.42); u.t.value = k; u.turn.value = seedTurn - k * 1.1 }) }
  const crown = (p, r0, r1, h, life, look) => { const m = crowns[ci++ % 2], u = m.material.uniforms; tint(m, look); m.position.set(p.x, 0.01, p.z); m.rotation.y = rnd(0, 6); u.seed.value = rnd(0, 9); run(m, life, (k) => { const e = 1 - (1 - k) ** 2.6, r = lerp(r0, r1, e); m.scale.set(r, h * (0.35 + 0.65 * Math.sin(Math.min(1, k * 1.7) * Math.PI / 2)), r); u.t.value = k }) }

  // ---------- the moments of a skill
  const flat = (v) => V(v.x, 0, v.z).normalize()
  function cling(p, look) { pic(0, 15, p, 0.62, 0.62, { pow: 1.5, grow: 0.5, r: 0.2 }); pic(0, 9, p, 0.34, 0.34, { pow: 1.6, r: 0.75 }); pic(1, 17, p, 0.5, 1.15, { pow: 1.6, r: -0.25 }); pic(1, 15, p, 0.34, 0.85, { pow: 1.5, r: Math.PI / 2 - 0.25 }); streaks(14, p, look, 0.085, 0.8) }
  function charge(p, look, k) { for (let i = 0; i < 2; i++) { const d = V(rnd(-1, 1), rnd(-0.8, 0.8), rnd(-1, 1)).normalize(), r = rnd(0.35, 0.7), l = rnd(9, 14); pic(2, l, p.clone().addScaledVector(d, r), 0.16, 0.035, { v: d.multiplyScalar(-r / l), drag: 1, pow: 0.8 + k }) } if (Math.random() < 0.35 * k + 0.1) pic(3, 5, p, 0.3, 0.32, { r: rnd(0, 6), pow: 1.2 }) }
  function gust(p, way, look) { const w = flat(way), q = V(p.x, rnd(0.10, 0.2), p.z); if (Math.random() < 0.5) puff(q, rnd(0.22, 0.4), rnd(26, 42), w.clone().multiplyScalar(rnd(0.03, 0.075)).setY(rnd(0.003, 0.012)), { a: 0.5 }); if (Math.random() < 0.7) pic(2, rnd(12, 20), p.clone().add(V(rnd(-0.2, 0.2), rnd(-0.2, 0.2), rnd(-0.2, 0.2))), rnd(0.2, 0.42), rnd(0.04, 0.08), { v: w.multiplyScalar(rnd(0.05, 0.12)).setY(rnd(-0.01, 0.025)), pow: 1.3 }); if (Math.random() < 0.3) old.debris(1, p.x * UNIT, 14, -p.z * UNIT, 13, look, 0, 0.6) }
  function wave() {} // the thin standing arcs of the old look are not used here
  function takeoff(p, look) { ring(p, 0.2, 0.95, 20, look); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd(-0.2, 0.2); puff(V(p.x + Math.cos(a) * 0.2, 0.1, p.z + Math.sin(a) * 0.2), rnd(0.25, 0.42), rnd(30, 48), V(Math.cos(a), 0.12, Math.sin(a)).multiplyScalar(rnd(0.03, 0.055)), { a: 0.7 }) } old.debris(6, p.x * UNIT, 16, -p.z * UNIT, 15, look) }
  /** Called with stage units like the older `hit`. */
  function hit(x, y, z, power, look, way = 1) { const p = V(x / UNIT, y / UNIT, -z / UNIT + 0.25), s = 0.75 + power * 0.25; pic(0, 11, p, 0.42 * s, 0.42 * s, { pow: 1.6, grow: 0.7, r: rnd(0, 1) }); pic(1, 10, p, 0.3 * s, 0.75 * s, { pow: 1.5, r: rnd(-0.9, 0.9) }); for (let i = 0; i < 5; i++) shard(p, V(rnd(-1, 1) + way * 0.5, rnd(-0.6, 1), rnd(-0.5, 1)), rnd(0.18, 0.34) * s, rnd(9, 15), 0.06); streaks(8 + power * 3, p, look, 0.12, 0.6, V(way * 0.5, 0, 0)); if (power > 2) pic(3, 7, p, 0.4, 0.5, { r: rnd(0, 6), pow: 1.4 }) }
  for (const m of [pics, sm]) tint(m, { A: { r: 0.4, b: 1 } }); const flash = smoke.material.uniforms.fire.value
  function boom(p, look, reach) {
    const c = V(p.x, 0, p.z), q = c.clone().setY(0.25); flash.set(c.x, 0.2, c.z, 2.6); tint(smoke, look); tint(glowCrack, look); old.crack(c.x * UNIT, -c.z * UNIT, 620, look, 130)
    glowCrack.position.set(c.x, 0.035, c.z); glowCrack.rotation.y = rnd(0, 6); run(glowCrack, 80, (k) => { glowCrack.scale.setScalar(1.9); glowCrack.material.uniforms.t.value = k })
    warp.position.set(c.x, 0.05, c.z); run(warp, 24, (k) => { warp.scale.setScalar(lerp(0.4, reach * 1.35, 1 - (1 - k) ** 2)); warp.material.uniforms.t.value = k })
    ring(c, 0.3, reach, 30, look); old.later(3, () => ring(c, 0.3, reach * 0.62, 26, look)); crown(c, 0.35, reach * 0.95, 1.15, 28, look); crown(c, 0.15, reach * 0.34, 2.6, 24, look)
    pic(0, 13, q, 1.5, 1.5, { pow: 1.6, grow: 0.5, r: 0.3 }); pic(1, 16, q.clone().setY(0.9), 1.1, 2.1, { pow: 1.6 }); pic(1, 13, q, 0.6, 2.3, { pow: 1.4, r: Math.PI / 2 })
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(-0.2, 0.2), r = rnd(0.1, 0.5), lean = rnd(0.35, 0.95); shard(V(c.x + Math.cos(a) * r, 0.02, c.z + Math.sin(a) * r), V(Math.cos(a) * lean, 1, Math.sin(a) * lean), rnd(0.45, 1.05), rnd(16, 27), 0.012, i % 3) }
    for (let i = 0; i < 6; i++) pic(3, rnd(6, 11), V(c.x + rnd(-0.9, 0.9), rnd(0.1, 0.5), c.z + rnd(-0.7, 0.7)), 0.55, rnd(0.4, 0.75), { r: rnd(0, 6), pow: 1.5, wait: i * 2.5 })
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + rnd(-0.12, 0.12), v = rnd(0.10, 0.165); puff(V(c.x + Math.cos(a) * 0.75, 0.07, c.z + Math.sin(a) * 0.75), rnd(0.34, 0.6), rnd(34, 62), V(Math.cos(a) * v, rnd(0.004, 0.02), Math.sin(a) * v), { a: 0.85 }) }
    old.later(4, () => { for (let i = 0; i < 9; i++) puff(V(c.x + rnd(-0.35, 0.35), rnd(0.15, 0.5), c.z + rnd(-0.35, 0.35)), rnd(0.35, 0.6), rnd(40, 70), V(rnd(-0.02, 0.02), rnd(0.03, 0.07), rnd(-0.02, 0.02)), { a: 0.8 }) })
    streaks(30, q, look, 0.17, 1.2); old.debris(26, c.x * UNIT, 24, -c.z * UNIT, 34, look, 0, 1.25); old.sparks(14, c.x * UNIT, 40, -c.z * UNIT, 34, look, 0, 1.1)
  }

  /** Blood Reaver lands: the axe goes into the target, energy bursts out of its back, the floor cracks. */
  function reave(p, look) {
    const g = V(p.x, 0, p.z), q = p.clone().add(V(-0.05, 0, 0.3)); strands(look, 51); flash.set(p.x, 0.6, p.z, 2.2); tint(glowCrack, look); old.crack(g.x * UNIT, -g.z * UNIT, 400, look, 110)
    glowCrack.position.set(g.x, 0.035, g.z); glowCrack.rotation.y = rnd(0, 6); run(glowCrack, 70, (k) => { glowCrack.scale.setScalar(1.25); glowCrack.material.uniforms.t.value = k })
    lens.position.copy(q); lens.quaternion.setFromUnitVectors(UP, eye.clone().sub(q).normalize()); run(lens, 20, (k) => { lens.scale.setScalar(lerp(0.3, 2.3, 1 - (1 - k) ** 2)); lens.material.uniforms.t.value = k })
    burst(p, V(1, 0.12, 0), 0.85, 1.7, 26, look); old.later(2, () => burst(p, V(1, 0.5, 0.1), 0.5, 2.1, 22, look)); ring(g, 0.2, 1.5, 28, look); crown(g, 0.3, 1.05, 0.7, 22, look)
    pic(0, 14, q, 1.35, 1.35, { pow: 1.7, grow: 0.5, r: 0.3 }); pic(0, 9, q, 0.75, 0.75, { pow: 1.7, r: 0.9 }); pic(1, 16, q, 0.8, 2.0, { pow: 1.7, r: -0.35 }); pic(1, 12, q, 0.5, 1.6, { pow: 1.5, r: Math.PI / 2 - 0.35 })
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, s = rnd(0.25, 0.8), back = i % 3 === 0 ? -0.55 : 1; shard(p, V(back, Math.sin(a) * s + 0.15, Math.cos(a) * s), rnd(0.4, 0.95), rnd(14, 25), 0.03, i % 3) }
    for (let i = 0; i < 5; i++) pic(3, rnd(6, 10), p.clone().add(V(rnd(-0.4, 0.6), rnd(-0.5, 0.5), rnd(0, 0.4))), 0.5, rnd(0.4, 0.7), { r: rnd(0, 6), pow: 1.5, wait: i * 2 })
    streaks(34, q, look, 0.19, 0.9, V(0.6, 0, 0)); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, v = rnd(0.06, 0.11); puff(V(g.x + Math.cos(a) * 0.4, 0.07, g.z + Math.sin(a) * 0.4), rnd(0.28, 0.48), rnd(32, 54), V(Math.cos(a) * v, rnd(0.004, 0.016), Math.sin(a) * v), { a: 0.75 }) }
    old.debris(16, p.x * UNIT, p.y * UNIT, -p.z * UNIT, 30, look, 0.5, 0.9); old.sparks(18, p.x * UNIT, p.y * UNIT, -p.z * UNIT, 38, look, 0.5, 1)
  }
  /** The axe is torn out of the wound. */
  function tear(p, look) {
    const q = p.clone().add(V(0, 0, 0.25)); burst(p, V(-1, 0.75, 0.55), 0.5, 1.15, 20, look); pic(0, 11, q, 0.8, 0.8, { pow: 1.6, grow: 0.5 }); pic(1, 12, q, 0.45, 1.3, { pow: 1.6, r: 0.8 })
    for (let i = 0; i < 9; i++) shard(p, V(rnd(-1.1, -0.2), rnd(0, 1), rnd(0, 1)), rnd(0.25, 0.6), rnd(12, 19), 0.05, i % 3); streaks(20, q, look, 0.14, 1, V(-0.5, 0.4, 0.4)); old.debris(7, p.x * UNIT, p.y * UNIT, -p.z * UNIT, 20, look, -0.4, 0.8)
  }
  /** The energy is in the body: a pulse from the chest and a standing swirl around the hero (g = the ground under the hero, c = chest). */
  function arrive(g, c, look) {
    const q = c.clone().add(V(0.1, 0, 0.35)); flash.set(c.x, 0.5, c.z, 3); ring(g, 0.3, 1.3, 26, look)
    lens.position.copy(c); lens.quaternion.setFromUnitVectors(UP, eye.clone().sub(c).normalize()); run(lens, 26, (k) => { lens.scale.setScalar(lerp(0.3, 1.3, 1 - (1 - k) ** 2)); lens.material.uniforms.t.value = k })
    pic(0, 16, q, 0.85, 0.85, { pow: 1.6, grow: 0.7, r: 0.2 }); pic(1, 18, q, 0.5, 1.5, { pow: 1.4 })
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; shard(V(g.x + Math.cos(a) * 0.5, 0.02, g.z + Math.sin(a) * 0.5), V(Math.cos(a) * 0.35 - Math.sin(a) * 0.4, 1, Math.sin(a) * 0.35 + Math.cos(a) * 0.4), rnd(0.5, 1.1), rnd(18, 28), 0.025, i % 4) }
    for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(0.4, 0.8); pic(2, rnd(20, 38), V(g.x + Math.cos(a) * r, rnd(0.1, 0.9), g.z + Math.sin(a) * r), rnd(0.12, 0.3), rnd(0.03, 0.06), { v: V(-Math.sin(a) * 0.02, rnd(0.03, 0.07), Math.cos(a) * 0.02), drag: 0.98, g: 0, pow: 1.4 }) }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = rnd(0.04, 0.07); puff(V(g.x + Math.cos(a) * 0.4, 0.08, g.z + Math.sin(a) * 0.4), rnd(0.25, 0.4), rnd(30, 46), V(Math.cos(a) * v, rnd(0.008, 0.035), Math.sin(a) * v), { a: 0.7 }) }
  }

  // ---------- the guard: a curved body of energy in front of the hero. Four shells inside each other, so it has thickness when seen from the side; a blow dents it for real and a wave runs over it
  const HITS = 4, SHELLS = 4, wallG = new THREE.BufferGeometry(), wu = { O: { value: V() }, S: { value: V(0.98, 1.12, 1.02) }, turn: { value: 0 }, now: { value: 0 }, grow: { value: 0 }, out: { value: 0 }, H: { value: Array.from({ length: HITS }, () => new THREE.Vector4(1, 0, 0, 999)) }, P: { value: Array(HITS).fill(0) } }
  { const p = [], d = [], ix = [], NA = 60, NE = 40; for (let l = 0; l < SHELLS; l++) for (let i = 0; i <= NA; i++) for (let j = 0; j <= NE; j++) { const a = lerp(-74, 74, i / NA) * TAU / 360, e = lerp(-60, 74, j / NE) * TAU / 360, o = p.length / 3; p.push(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); d.push(i / NA, j / NE, l / (SHELLS - 1)); if (i < NA && j < NE) ix.push(o, o + 1, o + NE + 1, o + 1, o + NE + 2, o + NE + 1) } wallG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wallG.setAttribute('d', new THREE.Float32BufferAttribute(d, 3)); wallG.setIndex(ix) }
  const WAVE = `uniform vec4 H[${HITS}]; uniform float P[${HITS}]; float ripple(vec3 p){ float s=0.; for(int i=0;i<${HITS};i++){ float d=distance(p,H[i].xyz)+1e-4, t=H[i].w, q=(d-t*.050)*13.; s+=P[i]*exp(-q*q)*exp(-t*.042); } return s; } float dent(vec3 p){ float s=0.; for(int i=0;i<${HITS};i++){ float d=distance(p,H[i].xyz); s+=P[i]*exp(-d*d*8.)*exp(-H[i].w*.13); } return s; }`
  const wall = put(new THREE.Mesh(wallG, mat(wu, WAVE + `attribute vec3 d; uniform vec3 O,S; uniform float turn,out_; varying vec3 k,D,N,Q; uniform float grow; void main(){ k=d; D=position; float w=ripple(position), q=dent(position); vec3 p=position*(.90+.10*d.z+w*.10-q*.15+out_*(.55+.25*d.z)); float s=sin(turn),o=cos(turn); mat3 R=mat3(o,0.,s,0.,1.,0.,-s,0.,o); Q=O+R*(p*S); Q.y=max(Q.y,.02); N=normalize(R*(position/S)); gl_Position=projectionMatrix*viewMatrix*vec4(Q,1.); }`,
    WAVE + `uniform float now,grow,out_; varying vec3 k,D,N,Q; void main(){ vec3 v=normalize(cameraPosition-Q); float nv=abs(dot(normalize(N),v)), fr=pow(1.-nv,2.4), a=k.x*2.-1., e=k.y, l=k.z;
      float c=cl(vec2(k.x*.9+l*.23-now*.0018,e*.75-now*.0035+l*.41)), f=fi(vec2(k.x*1.15+l*.37+c*.10,e*.8-now*.0052)), s=si(vec2(k.x*1.6-l*.3,e*1.3-now*.008));
      float w=ripple(D), q=dent(D), vein=smoothstep(.50,.82,f*.62+c*.48), form=smoothstep(0.,.20,grow*1.55-e-c*.35), lead=exp(-pow((grow*1.55-e-c*.35-.1)*7.,2.))*step(grow,.999), gone=smoothstep(out_*1.3-.22,out_*1.3+.04,c*.75+f*.3), side=smoothstep(1.,.62,abs(a)+(c-.5)*.35)*smoothstep(0.,.10,e)*smoothstep(1.,.74,e+(f-.5)*.25);
      float body_=.035+.13*vein+.50*fr*(.25+.95*c)+.07*s*vein, torn=smoothstep(.30,.72,f*.6+c*.5), hit_=min(1.1,w)*(.05+.21*torn)+min(1.,q)*.05*torn, x=(body_+hit_+lead*.45)*form*gone*side*(1.-out_*out_); x=x/(1.+.55*x);
      float heat=clamp(.18+.42*vein+.38*fr*c+hit_*1.1+lead*.4,0.,.86); vec3 col=ramp(heat)*(.75+heat*heat*1.7); x=clamp(x,0.,1.); gl_FragColor=vec4(col*x,x*.42); }`)), 4)
  wall.material.uniforms.out_ = wu.out; let hitAt = 0
  const older = (now) => { for (const h of wu.H.value) h.w += Math.max(0, now - wu.now.value); wu.now.value = now }
  /** Every frame: `grow` 0-1 builds the shield from the ground up, `out` 0-1 lets it fly off and dissolve, `o` = its middle, `turn` = radians toward the camera. null = no shield. */
  function shield(now, o, grow, out, turn = 0) { wall.visible = now != null && grow > 0 && out < 1; if (!wall.visible) return; older(now); wu.O.value.copy(o); wu.grow.value = grow; wu.out.value = out; wu.turn.value = turn }
  /** A new guard: colours, no old ripples, strands empty. */
  function brace(look) { for (const m of [wall, stream3, bead3, pics, smoke, sm]) tint(m, look); wu.now.value = 0; for (const h of wu.H.value) h.w = 999; for (const g of [streamG, beadG]) { g.attributes.a.array.fill(-9999); g.attributes.a.needsUpdate = true } fed = 0 }
  let fed = 0; const lane = (g, i, a, b) => { g.attributes.a.setXYZW(i, ...a); g.attributes.b.setXYZW(i, ...b); g.attributes.a.needsUpdate = g.attributes.b.needsUpdate = true }
  /** Blocked force runs along the shaft into the armour: a few solid strands from the contact to the chest, starting at frame `now`. */
  function feed(now, strong) { const n = strong ? 6 : 4; for (let i = 0; i < n; i++) { const j = fed++ % 22; lane(streamG, j, [now + 2 + i * 1.5, rnd(24, 32), i / n * TAU + rnd(-0.3, 0.3), rnd(0.07, 0.16)], [rnd(0.4, 0.8), rnd(0.022, 0.038) * (strong ? 1.35 : 1), rnd(0, 9), 0]) } for (let i = 0; i < n * 2; i++) lane(beadG, (fed * 2 + i) % BEADS, [now + rnd(0, 14), rnd(14, 22), rnd(0, TAU), rnd(0.06, 0.2)], [rnd(0.4, 0.8), rnd(0.008, 0.018), rnd(0, 9), 0]) }
  /** The energy of the whole guard winds around the hero. */
  function wind(now) { for (let j = 0; j < 8; j++) lane(streamG, STREAMS - 8 + j, [now + j * 1.2, rnd(28, 38), j / 8 * TAU, rnd(0.55, 0.72)], [rnd(0.7, 1.2), rnd(0.02, 0.036), rnd(0, 9), 1]) }
  /** The front foot stamps down. */
  function stamp(p, look) { tint(glowCrack, look); ring(p, 0.15, 0.85, 22, look); glowCrack.position.set(p.x, 0.035, p.z); glowCrack.rotation.y = rnd(0, 6); run(glowCrack, 46, (k) => { glowCrack.scale.setScalar(0.62); glowCrack.material.uniforms.t.value = k }); old.crack(p.x * UNIT, -p.z * UNIT, 190, look, 90)
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, v = rnd(0.035, 0.065); puff(V(p.x + Math.cos(a) * 0.18, 0.07, p.z + Math.sin(a) * 0.18), rnd(0.2, 0.36), rnd(26, 42), V(Math.cos(a) * v, rnd(0.004, 0.014), Math.sin(a) * v), { a: 0.7 }) } old.debris(8, p.x * UNIT, 14, -p.z * UNIT, 17, look, 0, 0.7) }
  /** A hammer lands on the shaft at `p`; `way` points to the attacker. */
  function parry(p, way, look, strong, now) { older(now)
    const s = strong ? 1.45 : 1, h = p.clone().sub(wu.O.value), t = -wu.turn.value, x = h.x * Math.cos(t) + h.z * Math.sin(t), z = h.z * Math.cos(t) - h.x * Math.sin(t), w = way.clone().normalize(), q = p.clone().addScaledVector(w, 0.05).add(V(0, 0, 0.16))
    h.set(Math.max(0.2, x), h.y, z).divide(wu.S.value).addScaledVector(V(w.x * Math.cos(t) + w.z * Math.sin(t), w.y, w.z * Math.cos(t) - w.x * Math.sin(t)), 0.8).normalize(); const i = hitAt++ % HITS; wu.H.value[i].set(h.x, h.y, h.z, 0); wu.P.value[i] = strong ? 1.5 : 1; flash.set(p.x, p.y, p.z, 1.2)
    pic(0, 10, q, 0.55 * s, 0.55 * s, { pow: 1.6, grow: 0.6, r: rnd(0, 1) }); pic(0, 7, q, 0.3 * s, 0.3 * s, { pow: 1.6, r: rnd(0, 1) }); pic(1, 11, q, 0.32 * s, 0.95 * s, { pow: 1.5, r: rnd(-0.5, 0.5) }); if (strong) pic(3, 8, q, 0.55, 0.7, { r: rnd(0, 6), pow: 1.5 })
    burst(p, w, 0.36 * s, 0.42 * s, 15, look); const u = V(0, 1, 0).cross(w).normalize(), o = w.clone().cross(u); for (let j = 0, n = strong ? 13 : 8; j < n; j++) { const a = j / n * TAU + rnd(-0.2, 0.2); shard(p, w.clone().multiplyScalar(rnd(0.25, 0.7)).addScaledVector(u, Math.cos(a)).addScaledVector(o, Math.sin(a)), rnd(0.18, 0.38) * s, rnd(10, 17), 0.045, j % 2) }
    streaks(strong ? 24 : 13, q, look, 0.13 * s, 0.7, w.clone().multiplyScalar(0.6)); old.sparks(strong ? 16 : 9, p.x * UNIT, p.y * UNIT, -p.z * UNIT, strong ? 34 : 26, look, 0.6, 1); old.debris(strong ? 7 : 3, p.x * UNIT, p.y * UNIT, -p.z * UNIT, 18, look, 0.5, 0.5)
    if (strong) { const c = V(p.x, 1.1, p.z + 0.2); lens.position.copy(c); lens.quaternion.setFromUnitVectors(UP, eye.clone().sub(c).normalize()); run(lens, 18, (k) => { lens.scale.setScalar(lerp(0.3, 1.7, 1 - (1 - k) ** 2)); lens.material.uniforms.t.value = k }) }
  }
  /** The guard ends: the shield flies off to the enemy side, a low wall of energy runs over the floor. g = the ground under the hero. */
  function release(g, look) {
    const c = V(g.x + 0.75, 1.1, g.z); ring(g, 0.4, 2.1, 28, look); crown(g, 0.6, 1.75, 0.55, 22, look); burst(c, V(1, 0.05, 0), 0.95, 0.9, 20, look); flash.set(g.x, 0.5, g.z, 2); warp.position.set(g.x, 0.05, g.z); run(warp, 22, (k) => { warp.scale.setScalar(lerp(0.5, 2.7, 1 - (1 - k) ** 2)); warp.material.uniforms.t.value = k })
    for (let i = 0; i < 16; i++) { const a = lerp(-1.15, 1.15, i / 15), y = rnd(0.35, 1.7); shard(V(g.x + Math.cos(a) * 0.95, y, g.z + Math.sin(a) * 0.95), V(Math.cos(a), (y - 1) * 0.5, Math.sin(a)), rnd(0.3, 0.7), rnd(14, 24), 0.075, i % 3) }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = rnd(0.07, 0.12); puff(V(g.x + Math.cos(a) * 0.6, 0.07, g.z + Math.sin(a) * 0.6), rnd(0.26, 0.44), rnd(30, 50), V(Math.cos(a) * v, rnd(0.004, 0.016), Math.sin(a) * v), { a: 0.7 }) } streaks(20, c, look, 0.16, 0.8, V(0.8, 0, 0))
  }

  // ---------- Worldbreaker has its own file
  const breaker = breakerFx({ THREE, old: { ...old, look: LOOK.gold }, look: LOOK.gold, V, rnd, TAU, PAINT, mat, tint, put, run, pic, puff, shard, streaks, ring, crown, burst, many, bends, grab, res, noiseT, warp, lens, flash, eye })

  // ---------- so have the passives
  const passive = passiveFx({ THREE, V, rnd, TAU, mat, put, many })

  // ---------- time
  function step(sec) {
    old.step(sec); breaker.step(sec); const dt = sec * 60; clock.value += dt; flash.w *= 0.9 ** dt; for (let i = fades.length; i--;) { const f = fades[i]; f.age += dt; if (f.age >= f.life) { f.m.visible = false; fades.splice(i, 1) } else f.step(f.age / f.life) }
    let n = 0; const [a, b, c] = AT.map((x) => x.array); for (const o of bits) { if (!o.on) continue; if (o.wait > 0) { o.wait -= dt; continue } if ((o.age += dt) >= o.life) { o.on = false; continue } const k = o.age / o.life, e = 1 - (1 - Math.min(1, o.age / 5)) ** 3, i = n++ * 4, s = lerp(1 - o.grow, 1, e); o.v.multiplyScalar(o.drag ** dt); o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); if (o.type === 2 && o.p.y < 0.03) { o.p.y = 0.03; o.v.y *= -0.4 }
      a[i] = o.p.x; a[i + 1] = o.p.y; a[i + 2] = o.p.z; a[i + 3] = o.w * s; if (o.type === 2) { b[i] = o.v.x; b[i + 1] = o.v.y; b[i + 2] = o.v.z } else b[i] = o.r; b[i + 3] = o.h * s * (o.type === 1 ? 1 - k * 0.5 : 1); c[i] = o.type; c[i + 1] = k; c[i + 2] = o.pow; c[i + 3] = o.seed }
    qg.instanceCount = n; for (const x of AT) x.needsUpdate = n > 0
    let h = 0; for (const o of shards) { if (!o.on) continue; if (o.wait > 0) { o.wait -= dt; continue } if ((o.age += dt) >= o.life) { o.on = false; continue } const k = o.age / o.life, e = 1 - (1 - Math.min(1, o.age / 5)) ** 3; o.p.addScaledVector(o.d, o.v * dt * (1 - k)); const l = o.len * (0.25 + 0.75 * e); sm.setMatrixAt(h, M4.compose(o.p, Q4.setFromUnitVectors(UP, o.d), S3.set(o.len * 0.12 * (1 - k * 0.6), l, o.len * 0.12 * (1 - k * 0.6)))); sk.setXY(h++, k, o.seed) } sm.count = h; sm.visible = h > 0; if (h) sm.instanceMatrix.needsUpdate = sk.needsUpdate = true
    let m = 0; const [pa, pb] = PA.map((x) => x.array); puffs.sort((x, y) => (y.on ? y.p.distanceToSquared(eye) : 0) - (x.on ? x.p.distanceToSquared(eye) : 0)); for (const o of puffs) { if (!o.on) continue; if ((o.age += dt) >= o.life) { o.on = false; continue } const k = o.age / o.life, i = m++ * 4; o.v.multiplyScalar(o.drag ** dt); o.p.addScaledVector(o.v, dt); pa[i] = o.p.x; pa[i + 1] = o.p.y; pa[i + 2] = o.p.z; pa[i + 3] = o.s * (0.5 + 1.0 * (1 - (1 - k) ** 2.4)); pb[i] = k; pb[i + 1] = o.seed; pb[i + 2] = o.r += o.sp * dt; pb[i + 3] = o.a }
    pg.instanceCount = m; for (const x of PA) x.needsUpdate = m > 0; smoke.visible = m > 0; pics.visible = n > 0
  }
  const wipe = () => { old.wipe(); breaker.wipe(); passive.wipe(); stream(null); shield(null); for (const f of fades) f.m.visible = false; fades.length = 0; for (const l of [bits, puffs, shards]) for (const o of l) o.on = false; for (const c of cuts) c.main.visible = c.cup.visible = c.low.visible = c.bend.visible = false }

  // ---------- drawing: scene first, then the effects over a copy of it (for the bending), then a soft glow made from the effects only, so the hero keeps his colours
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false; const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), QV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', full = (u, fs, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: QV, fragmentShader: 'precision highp float; varying vec2 u; ' + fs, depthTest: false, depthWrite: false, ...o })
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), A = rt(), B = rt(), C = rt(), E = rt(), tex = { value: null }, dir = { value: new THREE.Vector2() }
  const blur = full({ tex, dir, cut: { value: 0 } }, 'uniform sampler2D tex; uniform vec2 dir; uniform float cut; vec3 g(vec2 p){ vec3 c=min(texture2D(tex,p).rgb,vec3(5.)); return cut>0.?c*smoothstep(cut,cut+.5,max(c.r,max(c.g,c.b))):c; } void main(){ vec3 c=g(u)*.2; c+=(g(u+dir)+g(u-dir))*.17+(g(u+dir*2.)+g(u-dir*2.))*.12+(g(u+dir*3.)+g(u-dir*3.))*.07+(g(u+dir*4.)+g(u-dir*4.))*.04; gl_FragColor=vec4(c,1.); }')
  const over = full({ a: { value: B.texture }, b: { value: E.texture } }, 'uniform sampler2D a,b; void main(){ gl_FragColor=vec4(texture2D(a,u).rgb*.42+texture2D(b,u).rgb*.5,0.); }', { transparent: true, blending: THREE.AdditiveBlending })
  const size = new THREE.Vector2(), clear = new THREE.Color()
  const alive = () => fades.length || pics.visible || smoke.visible || sm.visible || stream3.visible || wall.visible || breaker.alive() || passive.alive() || cuts.some((c) => c.main.visible)
  /** `only.passive` = draw the effects of the passives alone. The others keep running, they are just not drawn. */
  const only = { passive: false }
  function render(R, scene, cam) {
    if (!only.passive) return paintAll(R, scene, cam)
    const off = breaker.solids.filter((m) => m.visible); old.S.traverse((m) => { if (m.isMesh && m.visible && !m.userData.passive) off.push(m) }); for (const m of off) m.visible = false; paintAll(R, scene, cam); for (const m of off) m.visible = true
  }
  function paintAll(R, scene, cam) {
    eye.copy(cam.position); const show = old.S.visible; if (!show || !alive()) { R.render(scene, cam); return } R.getDrawingBufferSize(size); if (size.x !== grab.image.width || size.y !== grab.image.height) { grab.dispose(); grab.image.width = size.x; grab.image.height = size.y; grab.needsUpdate = true; res.value.copy(size); const w = Math.max(8, size.x >> 2), h = Math.max(8, size.y >> 2); A.setSize(w, h); B.setSize(w, h); C.setSize(w >> 1, h >> 1); E.setSize(w >> 1, h >> 1) }
    old.S.visible = false; R.render(scene, cam); old.S.visible = true; R.copyFramebufferToTexture(grab)
    const ac = R.autoClear, al = R.getClearAlpha(); R.getClearColor(clear); R.autoClear = false; R.render(old.S, cam)
    const was = bends.map((m) => m.visible); for (const m of bends) m.visible = false; const sv = smoke.visible; smoke.visible = false; R.setClearColor(0, 0); R.setRenderTarget(A); R.clear(true, false, false); R.render(old.S, cam); bends.forEach((m, i) => (m.visible = was[i])); smoke.visible = sv
    const pass = (from, to, x, y, cut) => { tri.material = blur; tex.value = from.texture; dir.value.set(x / from.width, y / from.height); blur.uniforms.cut.value = cut || 0; R.setRenderTarget(to); R.render(tri, flatCam) }
    pass(A, B, 1.1, 0, 0.75); pass(B, A, 0, 1.1); pass(A, C, 1.5, 0); pass(C, E, 0, 1.5); pass(E, C, 2, 0); pass(C, E, 0, 2); pass(A, B, 1, 0)
    R.setRenderTarget(null); tri.material = over; R.render(tri, flatCam); R.setClearColor(clear, al); R.autoClear = ac
  }
  /** Draws every effect once, on the screen and into the glow (each needs its own program), so the first use of a skill does not stop the picture. `scene` = the lab. */
  const warm = (R, cam, scene) => {
    old.warm(R, cam); const l = []; old.S.traverse((m) => { if (m.isMesh) l.push([m, m.visible, m.count, m.geometry, m.geometry.instanceCount]) }); for (const m of breaker.solids) l.push([m, m.visible, m.count, m.geometry, m.geometry.instanceCount]); const empty = new THREE.PlaneGeometry(0.01, 0.01)
    for (const [m] of l) { m.visible = true; if (m.isInstancedMesh) m.count = 1; else if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = 1; if (!m.geometry.attributes.position) m.geometry = empty }
    render(R, scene, cam); for (const [m, v, n, g, k] of l) { m.visible = v; if (m.isInstancedMesh) m.count = n; m.geometry = g; if (g.isInstancedBufferGeometry) g.instanceCount = k } }
  return { ...old, ...breaker.api, ...passive.api, only, shield, brace, feed, wind, stamp, parry, release, stream, reave, tear, arrive, buildSheet, sheet, cling, charge, gust, wave, takeoff, hit, boom, step, wipe, render, warm }
}
