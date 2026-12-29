/* The light of the Arcanist Set 55, made in code so it moves: a turning halo behind the head, floating crystal blades behind the shoulders
 * and holographic rings round the forearms (design: gen3d-test/celestra-arcanist-55/art/flow-S55-B.png). */
import * as THREE from 'three'
import { ASSET_BASE } from '../../config.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const metal = () => new THREE.MeshStandardMaterial({ color: 0xaab3c4, roughness: 0.32, metalness: 0.85 })
const glow = (color, k) => new THREE.MeshStandardMaterial({ color: 0x3a2204, emissive: color, emissiveIntensity: k, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.9 })
const light = (map, opacity) => new THREE.MeshBasicMaterial({ color: 0xe07a0a, map, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })

/** A band of signs for a ring: ticks, small blocks and diamonds on a clear ground. */
function signs(seed) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 3
  let r = seed; const next = () => (r = (r * 16807) % 2147483647) / 2147483647
  x.fillRect(0, 4, 1024, 3); x.fillRect(0, 57, 1024, 3)
  for (let at = 8; at < 1016; at += 26) { const k = Math.floor(next() * 4)
    if (k === 0) x.fillRect(at, 18, 4, 28); else if (k === 1) { x.strokeRect(at, 22, 14, 20); x.fillRect(at + 5, 30, 5, 5) } else if (k === 2) { x.beginPath(); x.moveTo(at + 8, 18); x.lineTo(at + 16, 32); x.lineTo(at + 8, 46); x.lineTo(at, 32); x.closePath(); x.stroke() } else { x.fillRect(at, 22, 16, 4); x.fillRect(at, 38, 10, 4) } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
/** Flat ring in the XY plane; the picture runs round it. */
function band(r0, r1, map, opacity) {
  const g = new THREE.RingGeometry(r0, r1, 96, 1), at = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), j = i % 97; uv.setXY(i, j / 96, (Math.hypot(x, y) - r0) / (r1 - r0)) }
  return new THREE.Mesh(g, light(map, opacity))
}
/** A cut crystal that points along +x: six facets to a long tip and a short one. */
function gem(len, r) {
  const ring = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2, k = i % 2 ? 0.78 : 1; return V(len * (i % 2 ? 0.3 : 0.24), Math.cos(a) * r * k, Math.sin(a) * r * k) }), tip = V(len), tail = V(0), at = []
  for (let i = 0; i < 6; i++) { const a = ring[i], b = ring[(i + 1) % 6]; at.push(a, b, tip, b, a, tail) }
  const g = new THREE.BufferGeometry().setFromPoints(at); g.computeVertexNormals(); return g // no shared corners: every facet is flat
}
/** Amber crystal with depth: each facet has its own shade, the far wall shows through the near one, veins of light move inside. */
const cut = (side, len) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { time: { value: 0 }, beat: { value: 0 }, len: { value: len } },
  vertexShader: 'varying vec3 n, eye, at; void main() { at = position; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; eye = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform float time, beat, len; varying vec3 n, eye, at;
    void main() { vec3 m = normalize(n), e = normalize(eye); if (dot(m, e) < 0.) m = -m; vec3 sun = normalize(vec3(-.45, .7, .55)), sun2 = normalize(vec3(.7, -.2, .4));
      float face = dot(m, e), lit = max(dot(m, sun), 0.), rim = pow(1. - face, 2.5), glint = pow(max(dot(reflect(-sun, m), e), 0.), 30.) + .6 * pow(max(dot(reflect(-sun2, m), e), 0.), 60.);
      vec3 in_ = at / len - reflect(-e, m) * .22; float vein = pow(.5 + .5 * sin(in_.x * 17. + in_.y * 41. - time * 2.6), 5.) + .7 * pow(.5 + .5 * sin(in_.x * 29. - in_.z * 53. + time * 1.7), 9.);
      vec3 col = mix(vec3(.08, .012, .001), vec3(.55, .17, .006), lit * lit + .12 * face) + vec3(1., .52, .08) * vein * (.45 + beat) + vec3(1., .62, .18) * rim * .7 + vec3(1., .85, .55) * glint + vec3(.9, .42, .03) * beat * .6;
      gl_FragColor = vec4(col, clamp(.5 + rim * .35 + glint + vein * .25, 0., .96)); }` })
function crystal(len, wide) {
  const o = new THREE.Group(), turn = new THREE.Group(), g = gem(len, wide * 0.72), skins = [cut(THREE.BackSide, len), cut(THREE.FrontSide, len)]
  skins.forEach((m, i) => { const q = new THREE.Mesh(g, m); q.renderOrder = 4 + i * 2; turn.add(q) })
  const core = new THREE.Mesh(gem(len * 0.6, wide * 0.17), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.6, 0.08) })); core.position.x = len * 0.14; core.renderOrder = 5
  turn.add(core); o.add(turn); return { o, turn, core, skins }
}

/** A thick band of amber glass round the z axis: rounded, lit from one side, brighter at its edge, darker on the far inside, signs glowing in it. */
function glass(R, tall, map) {
  const half = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return new THREE.Vector2(R + Math.cos(a) * 0.006, Math.sin(a) * tall / 2) }), g = new THREE.LatheGeometry(half, 72); g.rotateX(Math.PI / 2)
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { signs: { value: map }, time: { value: 0 } },
    vertexShader: 'varying vec2 at; varying vec3 n, eye; void main() { at = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); eye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D signs; uniform float time; varying vec2 at; varying vec3 n, eye;
      void main() { vec3 m = normalize(n); float near = step(0., dot(m, eye)); m *= near * 2. - 1.;
        float lit = .5 + .5 * dot(m, normalize(vec3(-.4, .75, .5))), rim = pow(1. - max(dot(m, eye), 0.), 2.2), shine = pow(max(dot(reflect(-normalize(vec3(-.4, .75, .5)), m), eye), 0.), 40.);
        float sign = texture2D(signs, vec2(at.x * 2., at.y)).a, sweep = pow(.5 + .5 * sin(at.x * 6.2832 - time * 2.4), 6.);
        vec3 col = mix(vec3(.16, .035, .002), vec3(.62, .20, .012), lit * lit) + vec3(.55, .22, .03) * rim + vec3(.9, .5, .12) * sign * (.35 + .65 * sweep) + vec3(.9, .8, .6) * shine * near;
        gl_FragColor = vec4(col * mix(.45, 1., near), clamp(.42 + rim * .4 + sign * .35 + shine, 0., .95) * mix(.7, 1., near)); }` }))
}
/** The mechanical ring round each forearm: Meshy Community model by Ev3rM0r3 (CC0), lightened by tools/ring.mjs, its lights turned orange by tools/ringpaint.py. */
export async function loadRing() {
  const at = (f) => ASSET_BASE + 'celestra/gear/arcanist55-ring' + f, [J, bin, map, orm, normal, lights] = await Promise.all([fetch(at('.json')).then((r) => r.json()), fetch(at('.bin')).then((r) => r.arrayBuffer()), ...['-color', '-orm', '-normal', '-glow'].map((n) => new THREE.TextureLoader().loadAsync(at(n + '.webp')))])
  for (const t of [map, orm, normal, lights]) { t.flipY = false; t.anisotropy = 8 } map.colorSpace = lights.colorSpace = THREE.SRGBColorSpace
  const n = J.verts, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, 0, n * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bin, n * 12, n * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, n * 24, n * 2), 2)); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, n * 32, J.tris * 3), 1))
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: normal, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, color: 0x8a8d99, emissive: 0xffffff, emissiveMap: lights, emissiveIntensity: 1.3, side: THREE.DoubleSide }); mat.userData.metalwork = true; mat.envMapIntensity = 0.45
  return { geo, mat }
}

// her threat: the back circle, its crystals and the mechanical rings open only while she attacks or casts (at rest only the hologram on the bracers stays)
const ATTACK = /Bolt|Cast|Blast|Attack|Magic|Spell|Skill|Summon|Punch|Kick|Slash|Tap\d|Combo|Finisher|Taunt/i

export function fx(M, ring) {
  const { bones, rest, hero } = M
  // ---- halo
  const halo = new THREE.Group(), R = 0.235, inner = band(R * 0.7, R * 0.88, signs(11), 0.6), thin = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, 0.0045, 8, 96), glow(0xd57800, 0.7)), frame = new THREE.Group()
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(R, 0.013, 6, 24, Math.PI / 2 - 0.22), metal()); s.rotation.z = i * Math.PI / 2 + 0.11; s.scale.z = 0.6; s.castShadow = true; frame.add(s)
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.022), glow(0xd57800, 0.7)); stud.position.set(Math.cos(i * Math.PI / 2) * R, Math.sin(i * Math.PI / 2) * R, 0); stud.scale.set(0.7, 1.4, 0.6); stud.rotation.z = i * Math.PI / 2 - Math.PI / 2; frame.add(stud) }
  halo.add(inner, thin, frame)
  // ---- floating blades: [angle above level (deg), distance of the root, length, width]
  const wings = new THREE.Group(), flock = []
  for (const m of [1, -1]) [[38, 0.24, 0.3, 0.062], [15, 0.29, 0.27, 0.052], [-8, 0.27, 0.21, 0.044], [-30, 0.23, 0.16, 0.036]].forEach(([deg, far, len, wide], i) => {
    const c = crystal(len, wide), a = deg * Math.PI / 180, turn = m > 0 ? a : Math.PI - a; c.o.rotation.z = turn; wings.add(c.o); flock.push({ ...c, a: turn, far, at: V(m * Math.cos(a) * far, Math.sin(a) * far, -0.01 * i), i, m }) })
  // ---- rings round the forearms
  const arms = new THREE.Group(), rings = []
  for (const s of ['Left', 'Right']) { const along = rest[s + 'Hand'].clone().sub(rest[s + 'ForeArm']).normalize(), g = new THREE.Group(), a = glass(0.064, 0.034, signs(29)), b = new THREE.Mesh(ring.geo, ring.mat), tb = new THREE.Group(); b.scale.setScalar(0.125); b.castShadow = true; tb.rotation.set(-0.14, 0.08, 0); tb.add(b); g.add(a, tb); arms.add(g); rings.push({ s, g, a, b, along, lie: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), along) }) }
  const spine = V(), q = new THREE.Quaternion(), inv = new THREE.Quaternion(), p = V(), back = V(), from = V(), to = V()
  let time = 0
  let out = 0, spin = 0
  // the back pieces float on their own: they trail behind her on a soft spring and stay upright, whatever her chest does
  const float = V(), speed = V(), goal = V(), fwd = V(), yaw = new THREE.Quaternion(), aim = new THREE.Quaternion(), UP = V(0, 1, 0)
  let loose = false
  function hover(dt) {
    bones.Hips.getWorldQuaternion(q); fwd.set(0, 0, 1).applyQuaternion(q); aim.setFromAxisAngle(UP, Math.atan2(fwd.x, fwd.z)); goal.set(0, 0.2, -0.21).applyQuaternion(aim).add(spine)
    if (!loose || float.distanceTo(goal) > 1.2) { float.copy(goal); speed.set(0, 0, 0); yaw.copy(aim); loose = out > 0; return }
    for (let k = Math.ceil(dt * 120); k > 0; k--) { const h = dt / Math.ceil(dt * 120); speed.addScaledVector(fwd.copy(goal).sub(float), 38 * h).multiplyScalar(Math.exp(-7.5 * h)); float.addScaledVector(speed, h) }
    yaw.slerp(aim, 1 - Math.exp(-3 * dt)); loose = out > 0
  }
  function update(dt) {
    time += dt; out = THREE.MathUtils.clamp(out + (ATTACK.test(M.now) ? dt / 0.35 : -dt / 0.5), 0, 1); const e = out * out * (3 - 2 * out); spin += dt * (0.5 + 2.6 * e); hero.updateMatrixWorld(true); hero.getWorldQuaternion(inv).invert()
    bones.Spine2.getWorldPosition(spine); bones.Spine2.getWorldQuaternion(q)
    hover(dt)
    for (const [o, lift, deep] of [[halo, 0.09, -0.01], [wings, -0.08, 0]]) { o.scale.setScalar(Math.max(1e-4, e * (1 + 0.12 * Math.sin(Math.PI * e)))); for (const c of o.children) c.visible = out > 0; o.position.copy(back.set(0, lift, deep).applyQuaternion(yaw)).add(float); o.position.y += Math.sin(time * 1.4 + lift * 9) * 0.014; hero.worldToLocal(o.position); o.quaternion.copy(yaw).premultiply(inv) }
    inner.rotation.z = time * 0.35; frame.rotation.z = -time * 0.12; inner.material.opacity = 0.55 + 0.12 * Math.sin(time * 2.3)
    for (const f of flock) { const w = Math.sin(time * 1.9 - f.i * 0.9), d = THREE.MathUtils.clamp(out * 1.7 - f.i * 0.22, 0, 1), open = d * d * (3 - 2 * d), beat = Math.pow(0.5 + 0.5 * Math.sin(time * 3.1 - f.i * 1.1), 6)
      f.o.position.copy(f.at).multiplyScalar(0.35 + 0.65 * open + 0.09 * w); f.o.position.z = f.at.z + 0.03 * Math.cos(time * 1.9 - f.i * 0.9); f.o.rotation.z = f.a + f.m * (w * 0.09 + (1 - open) * 1.1); f.o.scale.setScalar(Math.max(1e-4, open))
      f.turn.rotation.x = f.m * (time * (1.1 + f.i * 0.25) + f.i); f.core.scale.setScalar(0.85 + 0.5 * beat); for (const m of f.skins) { m.uniforms.time.value = time + f.i * 1.3 + f.m; m.uniforms.beat.value = beat * 0.7 } }
    for (const r of rings) { bones[r.s + 'ForeArm'].getWorldPosition(from); bones[r.s + 'Hand'].getWorldPosition(to); p.copy(from).lerp(to, 0.8); r.g.position.copy(p); hero.worldToLocal(r.g.position)
      bones[r.s + 'ForeArm'].getWorldQuaternion(q); r.g.quaternion.copy(q).multiply(r.lie).premultiply(inv); r.a.rotation.z = time * 0.5; r.a.material.uniforms.time.value = time; r.b.rotation.z = -spin; r.b.visible = out > 0; r.b.scale.setScalar(0.125 * (0.52 + 0.48 * e)); ring.mat.emissiveIntensity = 1.3 + 0.3 * Math.sin(time * 2.3) + 2.4 * e * (1 - e) * 4 * 0.5 } // it flares while it opens or closes
  }
  update(0)
  return { parts: [['armor', halo], ['armor', wings], ['gloves', arms]], update }
}
