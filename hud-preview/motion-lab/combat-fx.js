/* Combat effects in 3D: slash trails, sparks, muzzle flash, bullets and beams, ground cracks with flying rock, charge, guard flash.
 * Driven by the same move data as the 2D fight (trail, hit, fire, charge, slam ...), but placed on the real 3D weapon.
 * World: x+ = toward the enemy, y+ = up, metres; time = fight frames (60 per second). Everything is drawn by code, no image files. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, MAX = 460, TRAIL = 9, CUT = 8, SEG = TRAIL * (CUT + 1) + 2
const HOT = [1, 0.62, 0.2], DUST = [0.42, 0.4, 0.42], WHITE = [1, 1, 1], WIND = [0.6, 0.72, 0.95]
/** Effect colour of a weapon. */
export const tint = (id = '') => /lava|launcher42/.test(id) ? [1, 0.45, 0.1] : /blood|launcher32/.test(id) ? [1, 0.16, 0.2] : /(sword|axe)55/.test(id) ? [1, 0.3, 0.16] : id === 'gun55' ? [0.75, 1, 0.3] : id === 'launcher55' ? [0.45, 0.4, 1] : /32/.test(id) && !/gun/.test(id) ? [1, 0.72, 0.25] : [0.3, 0.68, 1]
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'
/** Colours are written already multiplied by alpha: add = 1 glows, add = 0 covers. One blend mode for both. */
const material = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o })

export function combatFx(scene) {
  const root = new THREE.Group(); scene.add(root)
  let seed = 1; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647 }

  // ---- sparks, glows, smoke, stars, beams: one draw call
  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3])
  const at = {}; for (const [k, n] of [['c', 3], ['ax', 3], ['col', 4], ['dat', 4]]) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(k, at[k]) }
  const dots = new THREE.Mesh(quad, material({
    vertexShader: `attribute vec3 c,ax;attribute vec4 col,dat;varying vec2 p;varying vec4 k,d;void main(){p=position.xy;k=col;d=dat;vec4 v=viewMatrix*vec4(c,1.);if(dot(ax,ax)<1e-7){float s=sin(d.w),q=cos(d.w);v.xy+=mat2(q,s,-s,q)*p*d.x;}else{vec3 a=(viewMatrix*vec4(ax,0.)).xyz,m=v.xyz+a*p.y;v.xyz=m+normalize(cross(a,m)+1e-6)*p.x*d.x;}gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 p;varying vec4 k,d;${NOISE}void main(){float r=length(p),a=0.,w=0.,L=1.;if(d.y<.5){float x=1.-abs(p.x);a=x*sqrt(x)*(1.-p.y*p.y);w=x*x*x*x;}else if(d.y<1.5){a=pow(max(0.,1.-r),2.2);w=a*a*.6;}else if(d.y<2.5){float f=n(p*2.2+d.w)*.6+n(p*5.1-d.w)*.28+n(p*11.+d.w)*.12;a=smoothstep(.95,.05,r+(f-.42)*.9);a*=a;vec2 g=vec2(n(p*2.2+d.w+vec2(.25,0.))-n(p*2.2+d.w-vec2(.25,0.)),n(p*2.2+d.w+vec2(0.,.25))-n(p*2.2+d.w-vec2(0.,.25)));vec3 N=normalize(vec3(p*1.1-g*1.3,.75));L=.34+.95*max(0.,dot(N,normalize(vec3(.35,.8,.45))));}else if(d.y<3.5){a=exp(-r*r*9.)+.35*exp(-r*r*2.6)*(1.-r);a*=step(r,1.);w=exp(-r*r*14.);}else{float x=abs(p.x),e=smoothstep(1.,.93,abs(p.y));float q=x+.16*(n(vec2(p.y*13.-d.w*.9,p.x*2.))-.5)+.08*(n(vec2(p.y*37.-d.w*1.7,p.x*5.))-.5);a=(exp(-q*q*7.)*.6+exp(-q*q*70.)*1.1)*e*(1.-x);w=exp(-q*q*60.);}
      a*=k.a;if(a<.004)discard;gl_FragColor=vec4(mix(k.rgb*L,vec3(1.),w*d.z)*min(a,1.6),min(a,1.)*(1.-d.z));}` })); dots.frustumCulled = false; dots.renderOrder = 5; root.add(dots)
  let live = []
  /** k: 0 spark, 1 glow, 2 lit smoke, 3 white-hot core, 4 beam. p, v = place and speed; s = size; ax = half length vector (beams). */
  const add = (o) => { if (live.length < MAX) live.push({ k: 0, v: V(), g: 0, drag: 0.92, age: 0, life: 12, s: 0.02, c: WHITE, a: 1, add: 1, r: rnd(0, 6.28), ...o }) }

  // ---- slash trail: a ribbon between the last blade positions
  const ribbon = new THREE.BufferGeometry(), rp = new THREE.BufferAttribute(new Float32Array(SEG * 6), 3).setUsage(THREE.DynamicDrawUsage), ru = new THREE.BufferAttribute(new Float32Array(SEG * 4), 2).setUsage(THREE.DynamicDrawUsage), ri = []
  for (let i = 0; i < SEG - 1; i++) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  ribbon.setAttribute('position', rp); ribbon.setAttribute('uv', ru); ribbon.setIndex(ri)
  const slash = new THREE.Mesh(ribbon, material({ uniforms: { col: { value: V(1, 1, 1) }, sd: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // hot air torn off the edge: thin bright rim, inside only wisps that break up as they cool
    fragmentShader: `varying vec2 q;uniform vec3 col;${NOISE}void main(){float u=q.x,v=q.y,c=1.-u,w=n(vec2(v*9.,u*5.))*.55+n(vec2(v*31.+u*4.,u*8.))*.3+n(vec2(v*80.,u*14.))*.15,wisp=smoothstep(.22+u*.42,.8,w)*pow(v,1.25)*pow(c,1.4),rim=exp(-pow((v-.955)*(15.-u*8.),2.))*pow(c,1.5)*(.35+.75*w),halo=smoothstep(.45,1.,v)*pow(c,3.)*.22,a=(wisp*1.05+rim*.95+halo*1.5)*smoothstep(1.,.99,v);vec3 k=mix(col*mix(.55,1.,c),vec3(1.),clamp(rim*c*1.1,0.,1.));gl_FragColor=vec4(k*a,a*.12);}` })); slash.frustumCulled = false; slash.renderOrder = 4; root.add(slash)
  let blade = [], last = null

  // ---- marks on the floor: shock rings and cracks
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), marks = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(flat, material({ uniforms: { t: { value: 0 }, kind: { value: 0 }, col: { value: V() }, sd: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float t,kind,sd;uniform vec3 col;${NOISE}
      float crack(float n0,float r,float a,float s){float j=(n(vec2(r*5.+s,floor(a)*7.3+s))-.5)*.55+(n(vec2(r*17.,floor(a)+s))-.5)*.16;float d=abs(fract(a)-.5+j)*r*6.283/n0,len=.45+.5*h(vec2(floor(a),s));return smoothstep(.020*(1.-r/len)+.003,.0,d)*step(r,len);}
      void main(){float r=length(p),a=atan(p.y,p.x)/6.2832+.5;if(kind<.5){float R=(1.-pow(1.-t,3.))*.86,w=.10+.16*t,q=n(p*5.+sd)*.6+n(p*13.-sd)*.4,x=(r-R-(q-.5)*.16)/w,b=exp(-x*x*(x>0.?5.:1.3))*(1.-t)*(1.-t)*smoothstep(.2,.75,q)*smoothstep(1.,.8,r);gl_FragColor=vec4(col*b*.55,b*.3);}
      else{float c=max(crack(9.,r,a*9.,sd),crack(17.,r,a*17.+.37,sd+4.)*step(.16,r)*.9),grow=smoothstep(0.,.08,t),out1=smoothstep(1.,.75,t),g=exp(-t*7.),b=c*step(r,grow)*out1,s=smoothstep(.55,.0,r)*.5*out1*grow*(.6+.4*n(p*9.+sd));vec3 l=col*b*g*2.6+vec3(1.)*b*g*g;gl_FragColor=vec4(l+col*exp(-r*5.)*g*.55,clamp(max(b*(1.-g*.8),s),0.,1.));}}` })); m.visible = false; m.position.y = 0.006 + i * 0.0012; m.renderOrder = 2; root.add(m); return m })
  const vol = () => !!window.COMBAT3D?.vol // city/combat-vol.js draws trails, shots, hits, rings and the shield; here stay the light on the hero, dust and small sparks
  const mark = (kind, x, z, size, life, col) => { if (vol()) return; const m = marks.find((q) => !q.visible) || marks.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)); Object.assign(m, { visible: true, age: 0, life }); m.position.x = x; m.position.z = z; m.scale.set(size, 1, size); const u = m.material.uniforms; u.kind.value = kind; u.col.value.set(...col); u.sd.value = rnd(0, 40); u.t.value = 0 }

  // ---- rock pieces
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a4c5c, roughness: 0.95, flatShading: true }), 40), M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(); rocks.castShadow = true; rocks.frustumCulled = false; rocks.count = 0; root.add(rocks); let stones = []
  // ---- fire and blast: real volumes, the shader walks through the cloud and burns it from white-hot to dark smoke
  const ball = new THREE.SphereGeometry(1, 20, 14), clouds = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(ball, material({ side: THREE.FrontSide, uniforms: { t: { value: 0 }, sd: { value: 0 }, jet: { value: 0 }, col: { value: V() }, eye: { value: V() }, sun: { value: V() } },
    vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 q;uniform float t,sd,jet;uniform vec3 col,eye,sun;
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float dens(vec3 p){vec3 o=vec3(sd,-t*1.6,sd*.7);float f=n3(p*2.4+o)*.55+n3(p*5.3+o*1.7)*.3+n3(p*11.+o*2.3)*.15,r=length(p);if(jet>.5){float x=p.x*.5+.5;r=length(p.yz)/(.16+.62*x*(1.25-x))+max(0.,x-.62)*1.3;}float grow=mix(.45,1.,1.-pow(1.-t,3.));return clamp((grow*.93-r+(f-.5)*1.25)*3.2,0.,1.)*smoothstep(1.,.86,length(p));}
      void main(){vec3 d=normalize(q-eye);float b=dot(q,d),e=-2.*b,ds=e/15.;if(e<=0.)discard;vec3 p=q+d*ds*h3(vec3(gl_FragCoord.xy,sd)),sum=vec3(0.);float T=1.;
        for(int i=0;i<15;i++){float k=dens(p);if(k>.01){float heat=clamp(k*1.25*(1.-t*1.25)+.25*(1.-t)-.12,0.,1.);float lit=clamp(k-dens(p+sun*.22),-.3,.6)+.45;vec3 fire=mix(col*vec3(.9,.45,.3),col,smoothstep(.15,.45,heat));fire=mix(fire,vec3(1.,.93,.8),smoothstep(.62,1.1,heat));vec3 smoke=vec3(.3,.29,.31)*lit;float a=1.-exp(-k*ds*mix(7.,1.5,sqrt(t)));sum+=T*a*(smoke*(1.-heat)+fire*heat*heat*1.9);T*=1.-a;if(T<.03)break;}p+=d*ds;}
        float f=smoothstep(1.,.42,t);gl_FragColor=vec4(sum*f,(1.-T)*f*(1.-.55*smoothstep(.45,0.,t)));}` })); m.visible = false; m.renderOrder = 3; root.add(m); return m })
  /** A burning cloud. size = half sizes; dir = a jet that shoots along dir (muzzle flash). */
  const blast = (p, size, life, c, dir = null, stick = null) => { const m = clouds.find((q) => !q.visible) || clouds.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)); Object.assign(m, { visible: true, age: 0, life, stick }); m.position.copy(p); m.scale.copy(size); if (dir) m.quaternion.setFromUnitVectors(V(1, 0, 0), dir); else m.quaternion.identity(); const u = m.material.uniforms; u.t.value = 0; u.sd.value = rnd(0, 60); u.jet.value = dir ? 1 : 0; u.col.value.set(...c) }
  // ---- guard flash: a curved plate of light in front of the weapon
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 20, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.16, Math.PI * 0.68), material({ uniforms: { t: { value: 0 }, col: { value: V() } }, vertexShader: 'varying vec2 q;varying float fr;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);fr=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader: `varying vec2 q;varying float fr;uniform float t;uniform vec3 col;float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}void main(){vec2 p=(q-.5)*vec2(13.,11.),s=vec2(1.,1.7320508),a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5,g=dot(a,a)<dot(b,b)?a:b;float r=length((q-.5)*2.),l=smoothstep(.40,.5,hex(g)),wave=exp(-pow((r-t*1.5)*5.,2.)),e=smoothstep(1.,.55,r),f=(1.-t)*(1.-t),k=(l*.32*(.3+wave)+.05+wave*.45+pow(fr,2.5)*.9)*e*f;gl_FragColor=vec4(mix(col,vec3(1.),wave*.5)*k,k*.1);}` })); dome.visible = false; dome.renderOrder = 4; root.add(dome)
  const lamp = new THREE.PointLight(0xffffff, 0, 7, 1.6); root.add(lamp); let glow = 0
  const light = (p, c, power) => { if (power < glow * 0.7) return; lamp.position.copy(p); lamp.color.setRGB(...c); glow = power }

  // ---- recipes
  const sparks = (p, n, c, { dir = V(), wide = 1, speed = 0.09, g = 0.0035, size = 0.016, life = 16 } = {}) => { for (let i = 0; i < n; i++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(wide).add(dir).normalize().multiplyScalar(speed * rnd(0.35, 1.25)); add({ p: p.clone(), v, g, life: life * rnd(0.6, 1.3), s: size * rnd(0.6, 1.5), c: i % 3 ? c : WHITE }) } }
  const dust = (x, z, n, dir = 0, size = 1) => { for (let i = 0; i < n; i++) add({ k: 2, p: V(x + rnd(-0.16, 0.16), 0.05, z + rnd(-0.16, 0.16)), v: V((dir || (i % 2 ? 1 : -1)) * rnd(0.008, 0.035), rnd(0.002, 0.014), rnd(-0.014, 0.014)), life: rnd(18, 34), s: rnd(0.07, 0.16) * size, grow: 1.6, c: DUST, a: 0.42, add: 0 }) }
  const burst = (p, c, s = 1) => { if (vol()) return light(p, c, 26 * s); blast(p, V(0.3, 0.3, 0.3).multiplyScalar(s), 8 + 9 * s, c); add({ k: 1, p: p.clone(), life: 9, s: 0.8 * s, c, a: 0.55 }); add({ k: 3, p: p.clone(), life: 5, s: 0.36 * s, c }); light(p, c, 26 * s) }
  /** The floor breaks: crack, two rings, rock and dust. */
  const quake = (x, z, c, s = 1) => { if (vol()) return light(V(x, 0.5, z), c, 22 * s); mark(1, x, z, 1.25 * s, 110, c); mark(0, x, z, 1.7 * s, 22, [1, 0.92, 0.8]); mark(0, x, z, 1.05 * s, 15, c); dust(x, z, Math.round(12 * s), 0, 1.3 * s); blast(V(x, 0.2 * s, z), V(0.62, 0.42, 0.62).multiplyScalar(s), 38, c); add({ k: 1, p: V(x, 0.15, z), life: 10, s: 1 * s, c, a: 0.5 }); light(V(x, 0.5, z), c, 22 * s)
    for (let i = 0; i < 13 * s && stones.length < 40; i++) { const a = rnd(0, 6.28), r = rnd(0.05, 0.45) * s, q = rnd(0.008, 0.03); stones.push({ p: V(x + Math.cos(a) * r, 0.03, z + Math.sin(a) * r), v: V(Math.cos(a) * q, rnd(0.035, 0.085) * Math.sqrt(s), Math.sin(a) * q), s: rnd(0.015, 0.055), r: V(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: V(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.3, 0.3)), age: 0, life: rnd(60, 95) }) }
    sparks(V(x, 0.08, z), Math.round(12 * s), c, { dir: V(0, 1.2, 0), speed: 0.08, life: 20 }) }

  let shots = [], aim = null // aim = where the last shot lands
  /** One shot from the muzzle to the target; beam = a standing ray. */
  const shoot = (mv, w, foe, c, final) => {
    const s = (mv.big || 1) * (mv.impact && !final ? 0.6 : 1), m = w.muzzle, d = w.dir, end = m.clone().addScaledVector(d, clamp((foe.x - 0.26 - m.x) / Math.max(0.25, d.x), 0.4, 6)); end.z = lerp(end.z, 0, 0.5); end.y = Math.max(0.05, end.y)
    if (vol()) { light(m, HOT, 13 * s); add({ p: w.port.clone(), v: V(-0.012, 0.045, 0.035), g: 0.005, drag: 0.98, life: 26, s: 0.012, c: [1, 0.8, 0.4], ax: V(0.018, 0, 0) }); return }
    blast(m.clone().addScaledVector(d, 0.2 * s), V(0.24, 0.13, 0.13).multiplyScalar(s), 9, HOT, d, 0.2 * s); add({ k: 1, p: m.clone(), life: 6, s: 0.34 * s, c: HOT, a: 0.6, stick: 0.03 }); add({ k: 3, p: m.clone(), life: 4, s: 0.13 * s, c: HOT, stick: 0.03 * s }); light(m, HOT, 13 * s)
    const beam = mv.beam && !(mv.ray && w.f <= mv.ray), T = mv.travel || 4; aim = end.clone(); shots.push({ a: m.clone(), b: end, age: 0, T, life: beam ? T + 8 * mv.beam : T + 1, beam, s, c }); sparks(m, Math.round(7 * s), HOT, { dir: d.clone().multiplyScalar(2.2), speed: 0.11, life: 9, size: 0.011 })
    for (let i = 0; i < 2 * s; i++) add({ k: 2, p: m.clone(), v: d.clone().multiplyScalar(0.012).add(V(0, rnd(0.002, 0.008), rnd(-0.006, 0.006))), life: 22, s: 0.06 * s, grow: 2, c: [0.6, 0.62, 0.7], a: 0.3, add: 0 })
    add({ p: w.port.clone(), v: V(-0.012, 0.045, 0.035), g: 0.005, drag: 0.98, life: 26, s: 0.012, c: [1, 0.8, 0.4], ax: V(0.018, 0, 0) }); if (s > 2) { mark(0, w.x, 0, 1.3, 18, [0.8, 0.78, 0.75]); dust(w.x, 0, 10, -1, 1.2) }
  }
  /** Contact point of a melee hit: where the blade meets the target. */
  const contact = (w, foe) => { const p = w.b.clone().lerp(w.a, 0.35), d = p.clone().sub(foe).setY(0); if (d.length() > 0.3) d.setLength(0.28); return V(foe.x + Math.min(d.x, -0.05), clamp(p.y, 0.45, 1.6), foe.z + Math.max(0.1, d.z)) }

  /** Events of fight frame f of move mv. w = weapon in the world (weaponAt), foe = target on the ground, id = weapon id. */
  function events(mv, f, w, foe, id) {
    axe = !!window.COMBAT3D?.axeTrail && /^axe/.test(id || ''); const c = tint(id), final = f === mv.hit[mv.hit.length - 1]; w.f = f
    if (mv.fire?.includes(f) && w.muzzle) shoot(mv, w, foe, c, f === mv.fire[mv.fire.length - 1])
    if (vol() && mv.charge && f >= mv.charge[0] && f <= mv.charge[1] && w.muzzle) light(w.muzzle, c, 3 + 12 * (f - mv.charge[0]) / (mv.charge[1] - mv.charge[0])); else if (mv.charge && f >= mv.charge[0] && f <= mv.charge[1] && w.muzzle) { const q = (f - mv.charge[0]) / (mv.charge[1] - mv.charge[0]); for (let i = 0; i < 2; i++) { const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).setLength(rnd(0.28, 0.55)); add({ p: w.muzzle.clone().add(d), v: d.multiplyScalar(-1 / 8), drag: 1, life: 8, s: 0.011 + 0.012 * q, c }) } if (f % 2 === 0) add({ k: 1, p: w.muzzle.clone(), life: 5, s: 0.12 + 0.36 * q, c, stick: 0.01 }); light(w.muzzle, c, 3 + 12 * q) }
    if (mv.gap != null && mv.hit.includes(f) && (mv.fire ? w.muzzle : w.b)) {
      const gun = !!mv.fire, s = (mv.impact ? 1.3 : 1) * (final ? 1 : 0.7) * (gun ? 0.75 * (mv.big || 1) ** 0.5 : 1), p = gun ? (aim || V(foe.x - 0.26, 1.1, 0.1)).clone() : contact(w, foe), dir = gun ? V(-0.7, 0.3, 0.2) : w.move.clone().setLength(0.9).add(V(0.2, 0.15, 0.25))
      if (gun && vol()) return; if (axe) light(p, c, 20 * s); else burst(p, gun ? HOT : c, s); sparks(p, Math.round((gun ? 20 : 34) * s), gun ? HOT : c, { dir, speed: 0.12 * s, size: 0.017 }); sparks(p, Math.round(8 * s), HOT, { dir, speed: 0.07, life: 24, size: 0.012 })
      if (mv.lift) for (let i = 0; i < 9; i++) add({ p: V(foe.x + rnd(-0.3, 0.3), rnd(0.1, 0.9), rnd(-0.2, 0.3)), v: V(0, rnd(0.06, 0.13), 0), life: rnd(9, 16), s: 0.012, c })
      if (final && mv.slam && !axe) quake(foe.x - 0.2, 0.1, c, 1.35); else if (final && mv.impact && !axe) { mark(0, foe.x, 0, 1.6, 20, c); dust(foe.x, 0, 8, 1, 1.2) }
    }
    if (mv.enemyHits === 'block' && !mv.evade && f === mv.hit[0] && !vol()) { dome.visible = true; dome.age = 0; dome.position.set(w.guard.x - 0.55, w.guard.y, w.guard.z); dome.material.uniforms.col.value.set(...c); const p = w.guard.clone().add(V(0.3, 0, 0.1)); burst(p, [1, 0.85, 0.5], 0.8); sparks(p, 24, HOT, { dir: V(-0.3, 0.5, 0.4), speed: 0.1 }); dust(w.x - 0.4, 0, 6, -1) }
    if (mv.enemyHits === 'hurt' && f === mv.hit[0]) { burst(w.chest.clone().add(V(0.2, 0, 0.2)), [1, 0.3, 0.15], 0.9); sparks(w.chest, 22, HOT, { dir: V(-1, 0.4, 0.4), speed: 0.1 }) }
    if (mv.thud) { const i = mv.thud.indexOf(f); if (i === 0) { mark(0, w.chest.x, 0, 1.3, 20, [0.85, 0.82, 0.78]); dust(w.chest.x, 0, 14, 0, 1.3); mark(1, w.chest.x, 0, 0.8, 90, [0.8, 0.5, 0.25]) } else if (i > 0) dust(w.chest.x, 0, 8) }
    if (mv.slide && f >= mv.slide[0] && f <= mv.slide[1]) { if (f % 2) dust(w.foot.x, w.foot.z, 1, w.vx < 0 ? 1 : -1); if (mv.sparks && f >= mv.sparks[0]) sparks(V(w.foot.x, 0.03, w.foot.z), 2, HOT, { dir: V(1.6, 0.6, 0), speed: 0.07, life: 10, size: 0.01 }) }
    if (mv.burst?.includes(f)) { dust(w.x, 0, 10, 1); mark(0, w.x, 0, 0.9, 15, [0.75, 0.8, 0.9]); for (let i = 0; i < 16; i++) add({ p: V(w.x + rnd(-0.4, 0.7), rnd(0.15, 1.7), rnd(-0.4, 0.5)), v: V(rnd(0.07, 0.13), 0, 0), life: rnd(9, 16), s: 0.007, c: WIND, a: 0.7, long: 3 }) }
    if (mv.ghost && f >= mv.ghost[0] && f <= mv.ghost[1] && Math.abs(w.vx) > 0.02) add({ p: V(w.x + rnd(-0.3, 0.3), rnd(0.2, 1.7), rnd(-0.3, 0.45)), v: V(-Math.sign(w.vx) * 0.05, 0, 0), life: 9, s: 0.007, c, long: 5 })
    if (f === mv.land) { dust(w.x, 0, 12, 0, 1.2); mark(0, w.x, 0, 0.9, 16, [0.7, 0.7, 0.75]) }
    if (f === 2 && mv.gap != null) dust(w.x - 0.35, 0.1, 5, -1)
  }

  /** Remember where the blade is; draw() lays a smooth curve through these places. */
  let axe = false // an axe in the field: city/combat-vfx3d.js draws its trail and the broken ground, here only the sparks stay
  function cut(w, thrust) { if (axe || vol()) { last = null; blade = [] } else { if (!last) for (const b of blade) b.end = true; blade.unshift({ a: w.b.clone().lerp(w.a, thrust ? 0.5 : 1), b: w.b.clone(), age: 0 }); last = w } if (w.move.length() > 0.12) for (let i = 0; i < 2; i++) add({ p: w.b.clone().lerp(w.a, rnd(0, 0.5)), v: w.move.clone().multiplyScalar(rnd(0.05, 0.22)).add(V(rnd(-0.01, 0.01), rnd(-0.004, 0.016), rnd(-0.01, 0.01))), g: 0.0022, life: rnd(10, 22), s: rnd(0.005, 0.011), c: w.tint }) }

  /** One step. dt = frames of effect time (less than 1 during a hitstop). */
  function tick(dt, w) {
    for (const q of live) { q.age += dt; if (q.stick != null && w?.muzzle) { q.p.copy(w.muzzle).addScaledVector(w.dir, q.stick); continue } q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(q.drag ** dt); q.v.y -= q.g * dt; if (q.g && q.p.y < 0.012) { q.p.y = 0.012; q.v.y *= -0.35 } } live = live.filter((q) => q.age < q.life)
    for (const s of stones) { s.age += dt; s.p.addScaledVector(s.v, dt); s.v.y -= 0.0042 * dt; s.r.addScaledVector(s.w, dt); if (s.p.y < s.s * 0.7) { s.p.y = s.s * 0.7; s.v.y *= -0.32; s.v.x *= 0.6; s.v.z *= 0.6; s.w.multiplyScalar(0.5) } } stones = stones.filter((s) => s.age < s.life)
    for (const m of marks) if (m.visible) { m.age += dt; m.material.uniforms.t.value = m.age / m.life; if (m.age >= m.life) m.visible = false }
    for (const s of shots) s.age += dt; shots = shots.filter((s) => s.age < s.life); for (const b of blade) b.age += dt; blade = blade.filter((b) => b.age < TRAIL)
    for (const m of clouds) if (m.visible) { m.age += dt; m.material.uniforms.t.value = Math.min(1, m.age / m.life); if (m.stick != null && w?.muzzle) { m.position.copy(w.muzzle).addScaledVector(w.dir, m.stick); m.quaternion.setFromUnitVectors(V(1, 0, 0), w.dir) } else m.position.y += 0.0025 * dt; if (m.age >= m.life) m.visible = false }
    if (dome.visible) { dome.age += dt; dome.material.uniforms.t.value = dome.age / 18; if (dome.age >= 18) dome.visible = false } glow *= 0.74 ** dt; if (glow < 0.05) glow = 0
  }
  /** Send everything to the graphics card. */
  function draw(c, cam) {
    if (cam) for (const m of clouds) if (m.visible) { m.updateMatrixWorld(true); const u = m.material.uniforms; m.worldToLocal(u.eye.value.copy(cam.position)); u.sun.value.set(0.35, 0.8, 0.45).normalize().applyQuaternion(m.quaternion.clone().invert()) }
    let n = 0; const put = (p, ax, s, k, col, a, ad, r) => { if (n >= MAX || a <= 0) return; at.c.setXYZ(n, p.x, p.y, p.z); at.ax.setXYZ(n, ax?.x || 0, ax?.y || 0, ax?.z || 0); at.col.setXYZW(n, col[0], col[1], col[2], a); at.dat.setXYZW(n, s, k, ad, r); n++ }, ax = V(), p = V(), d = V()
    for (const q of [...live].sort((a, b) => a.add - b.add)) { const t = q.age / q.life, fade = q.k === 2 ? (1 - t) * Math.min(1, t * 6 + 0.3) : 1 - t * t, s = q.s * (q.k === 0 ? 1 - t * 0.7 : 1 + (q.grow || 0) * t); if (q.k === 0) { ax.copy(q.ax || q.v); if (!q.ax) ax.multiplyScalar(1.5 * (q.long || 1)); if (ax.lengthSq() < 1e-6) ax.set(0.004, 0.002, 0) } put(q.p, q.k ? null : ax, s, q.k, q.c, q.a * fade, q.add, q.r) }
    for (const s of shots) { d.copy(s.b).sub(s.a); const t = Math.min(1, s.age / s.T); if (s.beam) { const f = s.age <= s.T ? 1 : 1 - (s.age - s.T) / (s.life - s.T); p.copy(s.a).addScaledVector(d, t / 2); put(p, ax.copy(d).multiplyScalar(t / 2), 0.055 * s.s * (0.35 + 0.65 * f) * (1 + 0.12 * Math.sin(s.age * 2.4)), 4, s.c, 1.3 * f, 1, s.age); put(s.b, null, 0.3 * s.s * f, 1, s.c, t >= 1 ? 0.9 : 0, 1, 0) } else { const l = d.length(), half = Math.min(0.24, l / 4); p.copy(s.a).addScaledVector(d, Math.min(t, 1 - half / l)); put(p, ax.copy(d).setLength(half), 0.03 * s.s, 4, s.c, 1.2, 1, 0); put(p, null, 0.13 * s.s, 1, s.c, 0.8, 1, 0) } }
    quad.instanceCount = n; dots.visible = n > 0; for (const k in at) at[k].needsUpdate = true
    let m = 0; for (let i = 0; i < blade.length - 1 && m < SEG - CUT; i++) { const B = blade[i], C = blade[i + 1]; if (B.end) continue; const A = blade[i - 1] && !blade[i - 1].end ? blade[i - 1] : B, E1 = blade[i + 2] && !C.end ? blade[i + 2] : C
      for (let h = 0; h <= CUT; h++) { const t = h / CUT, t2 = t * t, t3 = t2 * t, w = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2], u = clamp(lerp(B.age, C.age, t) / TRAIL, 0, 1); for (const [q, o] of [['a', 0], ['b', 1]]) { p.set(0, 0, 0); [A, B, C, E1].forEach((K, e) => p.addScaledVector(K[q], w[e])); rp.setXYZ(m * 2 + o, p.x, p.y, p.z); ru.setXY(m * 2 + o, u, o) } m++ } if (C.end) break }
    slash.visible = m > 2; if (slash.visible) { ribbon.setDrawRange(0, (m - 1) * 6); rp.needsUpdate = ru.needsUpdate = true; slash.material.uniforms.col.value.set(...c); slash.material.uniforms.sd.value = seed % 97 }
    rocks.count = stones.length; rocks.visible = stones.length > 0; stones.forEach((s, i) => { const k = s.s * Math.min(1, (s.life - s.age) / 14); rocks.setMatrixAt(i, M4.compose(s.p, Q.setFromEuler(E.set(s.r.x, s.r.y, s.r.z)), V(k, k * 0.8, k * 1.15))) }); rocks.instanceMatrix.needsUpdate = true; lamp.intensity = glow
  }
  const stopCut = () => { last = null }, clear = (n = 1) => { seed = n * 7919 + 1; live = []; stones = []; shots = []; aim = null; blade = []; last = null; glow = 0; dome.visible = false; for (const m of [...marks, ...clouds]) m.visible = false; draw(WHITE) }
  /** Draw every effect once while the page loads, so the first hit does not stutter. */
  const warm = (R, S, cam) => { const p = V(0, 1, 0); quake(0, 0, WHITE); burst(p, WHITE); dome.visible = true; for (let i = 0; i < 4; i++) blade.push({ a: V(0, i * 0.1, 0), b: V(0.2, i * 0.1, 0), age: i }); draw(WHITE, cam); R.render(S, cam); clear() }
  return { root, warm, events, tick, cut, stopCut, draw, clear, quake, get count() { return live.length } }
}
