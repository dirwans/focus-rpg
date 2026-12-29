/* Oracle Set 55: a tall pointed arch gate behind her back, made in code (no model). Two engraved gold mouldings with openwork
 * between them, a pearl inlay and a violet light filament; thick faceted crystals with a core inside; spirit orbs in gold rings.
 * It floats after the chest, stays mostly upright and never goes into the floor. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion()
const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); m.userData.metalwork = true; return m }

/** engraving: a running scroll, as a normal map and a rougher groove */
function engraving() {
  const w = 256, h = 64, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.filter = 'blur(1px)'; x.strokeStyle = '#000'; x.lineCap = 'round'
  for (let i = -1; i < 3; i++) { const u = i * 128
    x.lineWidth = 5; x.beginPath(); x.moveTo(u, 32); x.bezierCurveTo(u + 30, 2, u + 62, 8, u + 64, 32); x.bezierCurveTo(u + 66, 56, u + 98, 62, u + 128, 32); x.stroke()
    x.lineWidth = 3.5; for (const [cx, cy, a] of [[34, 30, 0], [98, 34, Math.PI]]) { x.beginPath(); for (let k = 0; k <= 24; k++) { const t = a + k * 0.34, r = 14 - k * 0.48; x[k ? 'lineTo' : 'moveTo'](u + cx + Math.cos(t) * r, cy + Math.sin(t) * r) } x.stroke() } }
  x.lineWidth = 3; for (const y of [5, h - 5]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke() }
  const d = x.getImageData(0, 0, w, h).data, at = (i, j) => d[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255, nrm = new Uint8Array(w * h * 4), rough = new Uint8Array(w * h * 4)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = V((at(i - 1, j) - at(i + 1, j)) * 1.6, (at(i, j - 1) - at(i, j + 1)) * 1.6, 1).normalize(), k = (j * w + i) * 4
    nrm.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], k)
    const g = at(i, j); rough.set([255, (0.75 - 0.5 * g) * 255, 255, 255], k) }
  return [nrm, rough].map((data) => { const t = new THREE.DataTexture(data, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t })
}
/** the outline of a pointed arch of half width w: up the left leg, over the two arcs, down the right leg */
function outlineOf(w, foot, spring) {
  const r = 2 * w, apex = Math.acos(w / r), p = [new THREE.Vector2(-w, foot), new THREE.Vector2(-w, spring)]
  for (let i = 1; i <= 24; i++) { const a = Math.PI - apex * i / 24; p.push(new THREE.Vector2(w + Math.cos(a) * r, spring + Math.sin(a) * r)) }
  for (let i = 23; i >= 0; i--) { const a = apex * i / 24; p.push(new THREE.Vector2(-w + Math.cos(a) * r, spring + Math.sin(a) * r)) }
  p.push(new THREE.Vector2(w, foot)); return p
}
/** a moulding swept up and over the arch: profile = [across (outwards), depth] points round its cross section; each face keeps its own edge */
function moulding(w, foot, spring, profile) {
  const pos = [], uv = [], index = []
  profile.forEach(([u0, z0], s) => { const [u1, z1] = profile[(s + 1) % profile.length]
    ;[[u0, z0, s], [u1, z1, s + 1]].forEach(([u, z, v], row) => { let len = 0; const line = outlineOf(w + u, foot, spring)
      line.forEach((p, i) => { if (i) len += p.distanceTo(line[i - 1]); pos.push(p.x, p.y, z); uv.push(len * 9, v / profile.length * 3) })
      if (row) { const n = line.length, b = pos.length / 3 - 2 * n; for (let i = 0; i < n - 1; i++) index.push(b + i, b + n + i, b + i + 1, b + i + 1, b + n + i, b + n + i + 1) } }) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g
}
/** a thick six-sided crystal pointing along +y, its root at 0, cut into flat faces */
function crystal(len, wide, sides = 6) {
  const ring = (y, r, turn) => Array.from({ length: sides }, (_, i) => { const a = (i + turn) / sides * 2 * Math.PI, k = i % 2 ? 0.86 : 1; return V(Math.cos(a) * r * k, y, Math.sin(a) * r * k * 0.8) })
  const rows = [ring(len * 0.17, wide, 0), ring(len * 0.66, wide * 0.74, 0.5)], a = V(), b = V(0, len, 0), pos = [], tri = (...p) => p.forEach((q) => pos.push(q.x, q.y, q.z))
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; tri(a, rows[0][i], rows[0][j]); tri(rows[0][i], rows[1][i], rows[0][j]); tri(rows[0][j], rows[1][i], rows[1][j]); tri(rows[1][i], b, rows[1][j]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g
}
/** hologram crystal: flat faces lit one by one, glints, veins that slide inside as the view turns, bright rim; in the bloom pass only a little of it */
function glass(deep, bright, time, back) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: back ? THREE.BackSide : THREE.FrontSide,
    uniforms: { time, emit: { value: 0 }, deep: { value: new THREE.Color(deep) }, bright: { value: new THREE.Color(bright) }, back: { value: back ? 1 : 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float time, emit, back; uniform vec3 deep, bright; varying vec3 vN, vE, vP;
      void main(){ vec3 n = normalize(vN) * (back > 0.5 ? -1.0 : 1.0), v = normalize(vE), r = reflect(-v, n);
        vec3 l1 = normalize(vec3(0.5, 0.75, 0.45)), l2 = normalize(vec3(-0.75, -0.1, 0.55));
        float lit = max(dot(n, l1), 0.0) * 0.75 + max(dot(n, l2), 0.0) * 0.45;
        float glint = pow(max(dot(r, l1), 0.0), 30.0) + 0.7 * pow(max(dot(r, l2), 0.0), 18.0);
        float rim = pow(1.0 - abs(dot(n, v)), 2.2);
        vec3 q = vP + refract(-v, n, 0.66) * 0.05;
        float vein = pow(0.5 + 0.5 * sin(q.y * 75.0 + q.x * 190.0 + sin(q.z * 160.0) * 1.7 - time * 1.6), 5.0);
        float line = smoothstep(0.75, 1.0, sin(vP.y * 520.0 - time * 6.0));
        vec3 c = mix(deep, bright, clamp(lit * 0.7 + vein * 0.55, 0.0, 1.0)) + bright * (rim * 0.55 + line * 0.08) + vec3(glint);
        c *= back > 0.5 ? 0.6 : 1.0;
        float alpha = back > 0.5 ? 0.8 : clamp(0.5 + 0.32 * lit + 0.4 * rim + vein * 0.2 + glint, 0.0, 0.95);
        gl_FragColor = emit > 0.5 ? vec4(c * 0.2, alpha * 0.45) : vec4(c, alpha); }` })
  m.onBeforeRender = (r, scene) => { m.uniforms.emit.value = scene.background === null ? 1 : 0; m.uniformsNeedUpdate = true }
  return m
}

export function gate55(set, M, put) {
  if (set !== 'oracle55') return null
  const { bones, hero } = M, time = { value: 0 }, [bump, grain] = engraving()
  const gold = mat({ color: 0xd2aa58, roughness: 1, metalness: 1, normalMap: bump, roughnessMap: grain, side: THREE.DoubleSide })
  const trim = mat({ color: 0xe0bc6c, roughness: 0.22, metalness: 1 }), pearl = mat({ color: 0xece7de, roughness: 0.38, metalness: 0.1, normalMap: bump, side: THREE.DoubleSide })
  const light = mat({ color: 0x3a1878, emissive: new THREE.Color(0.3, 0.1, 0.85), emissiveIntensity: 1.1, roughness: 0.25, metalness: 0 })
  const heart = mat({ color: 0x7fe8ff, emissive: new THREE.Color(0.1, 0.55, 0.8), emissiveIntensity: 1, roughness: 0.2, metalness: 0, flatShading: true })
  const violet = [glass(0x1c0a52, 0xa678ff, time, true), glass(0x2a0f70, 0xc7a2ff, time, false)], cyan = [glass(0x06336b, 0x5fdcff, time, true), glass(0x0a4a86, 0x9aecff, time, false)]
  const root = new THREE.Group()
  const add = (to, g, m, x = 0, y = 0, z = 0, turn = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = turn; o.castShadow = !m.isShaderMaterial; to.add(o); return o }
  /** crystal with depth: far faces, a lit core, near faces */
  const stone = (to, g, pair, x = 0, y = 0, z = 0, core = true) => { const s = new THREE.Group(); s.position.set(x, y, z); to.add(s)
    add(s, g, pair[0]).renderOrder = 1; add(s, g, pair[1]).renderOrder = 3
    if (core) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), k = add(s, g.clone().translate(-c.x, -c.y, -c.z).scale(0.34, 0.6, 0.34), pair === cyan ? heart : light, c.x, c.y, c.z); k.castShadow = false }
    return s }
  /** a set stone: gold bezel round a faceted gem, seen from both sides */
  const jewel = (x, y, size) => { for (const z of [-1, 1]) { const g = new THREE.Group(); g.position.set(x, y, z * 0.02); g.scale.z = z; root.add(g)
    add(g, new THREE.TorusGeometry(size, size * 0.26, 8, 4).scale(0.72, 1.15, 1), trim)
    stone(g, crystal(size * 2, size * 0.66, 4).translate(0, -size, 0), violet, 0, 0, size * 0.2, false) } }
  const foot = -0.5, spring = 0.2, W = 0.265
  // the outer moulding, stepped with a raised spine; the slim inner one; pearl and light between them
  const step = (a, d) => [[-a, 0], [-a * 0.86, d * 0.55], [-a * 0.55, d * 0.55], [-a * 0.34, d], [0, d * 1.18], [a * 0.34, d], [a * 0.55, d * 0.55], [a * 0.86, d * 0.55], [a, 0], [a * 0.86, -d * 0.55], [a * 0.55, -d * 0.55], [a * 0.34, -d], [0, -d * 1.18], [-a * 0.34, -d], [-a * 0.55, -d * 0.55], [-a * 0.86, -d * 0.55]]
  add(root, moulding(W - 0.018, foot, spring, step(0.019, 0.022)), gold)
  add(root, moulding(W - 0.092, foot, spring, step(0.009, 0.014)), gold)
  add(root, moulding(W - 0.048, foot, spring, [[-0.008, 0], [-0.005, 0.009], [0.005, 0.009], [0.008, 0], [0.005, -0.009], [-0.005, -0.009]]), pearl)
  for (const w of [W - 0.066, W - 0.033]) add(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outlineOf(w, foot, spring).map((p) => V(p.x, p.y, 0)), false, 'centripetal'), 160, 0.0035, 8), light)
  // openwork: little bridges and studs across the gap
  const mid = outlineOf(W - 0.058, foot, spring), path = new THREE.CurvePath()
  for (let i = 1; i < mid.length; i++) path.add(new THREE.LineCurve3(V(mid[i - 1].x, mid[i - 1].y), V(mid[i].x, mid[i].y)))
  for (let i = 1; i < 22; i++) { const p = path.getPointAt(i / 22), t = path.getTangentAt(i / 22), turn = Math.atan2(t.y, t.x) + Math.PI / 2
    add(root, new THREE.CylinderGeometry(0.0045, 0.0045, 0.07, 8), trim, p.x, p.y, 0, turn - Math.PI / 2)
    for (const z of [-0.012, 0.012]) add(root, new THREE.OctahedronGeometry(0.01, 0).scale(1, 1, 0.8), trim, p.x, p.y, z, turn) }
  for (const side of [-1, 1]) {
    const x = side * (W - 0.055)
    for (const [y, r, h] of [[foot + 0.004, 0.06, 0.016], [foot - 0.014, 0.048, 0.02], [foot - 0.036, 0.028, 0.026]]) add(root, new THREE.CylinderGeometry(r, r * 0.72, h, 8).scale(1, 1, 0.62), trim, x, y, 0)
    stone(root, crystal(0.11, 0.026).rotateZ(Math.PI), violet, x, foot - 0.045, 0)
    jewel(side * (W - 0.018), spring, 0.026); jewel(side * (W - 0.018), foot + 0.2, 0.018)
  }
  const apex = spring + Math.sqrt(3) * W
  stone(root, crystal(0.16, 0.034), violet, 0, apex - 0.015, 0); jewel(0, apex - 0.035, 0.028)
  for (const side of [-1, 1]) add(root, new THREE.TorusGeometry(0.046, 0.007, 8, 20, Math.PI * 0.9), trim, side * 0.03, apex - 0.005, 0, side > 0 ? -1.2 : 1.45)
  // crystal feathers: [height on the frame, angle above level, length, width]
  const feathers = []
  for (const side of [-1, 1]) [[0.36, 56, 0.36, 0.044], [0.22, 30, 0.33, 0.04], [0.08, 6, 0.27, 0.034]].forEach(([y, deg, len, wide], i) => {
    const g = new THREE.Group(); root.add(g)
    stone(g, crystal(len, wide), i === 1 ? violet : cyan, 0, 0.035, 0)
    for (const s of [-1, 1]) stone(g, crystal(len * 0.34, wide * 0.42, 4), violet, s * wide * 0.8, 0.045, 0, false).rotation.z = -s * 0.42
    add(g, new THREE.CylinderGeometry(wide * 0.95, wide * 0.55, 0.035, 6).scale(1, 1, 0.8), trim, 0, 0.04, 0)
    add(g, new THREE.TorusGeometry(wide * 0.9, 0.006, 8, 18), trim, 0, 0.06, 0).rotation.x = Math.PI / 2
    add(g, new THREE.OctahedronGeometry(1, 0).scale(0.018, 0.03, 0.018), trim, 0, 0.005, 0)
    const x = side * (y > spring ? Math.max(0.1, Math.cos(Math.asin((y - spring) / (2 * W))) * 2 * W - W) : W)
    feathers.push({ g, side, x: x + side * 0.02, y, turn: -side * (90 - deg) * Math.PI / 180, seed: i * 1.9 + side })
  })
  // spirit orbs: a cut stone with a heart, two gold rings turning round it, shards falling behind
  const orbs = [[-0.34, 0.6, 0], [0.34, 0.6, 2.1], [0, apex + 0.21, 4.2]].map(([x, y, seed]) => {
    const g = new THREE.Group(); root.add(g)
    const ball = new THREE.IcosahedronGeometry(0.038, 0); stone(g, ball, cyan, 0, 0, 0, false); add(g, new THREE.IcosahedronGeometry(0.017, 1), heart)
    const rings = [0.052, 0.06].map((r, i) => { const o = add(g, new THREE.TorusGeometry(r, 0.0035, 8, 32), trim); o.rotation.set(1.2 + i * 0.7, i * 0.9, 0); return o })
    for (let i = 0; i < 3; i++) stone(g, crystal(0.04 - i * 0.008, 0.01 - i * 0.002, 4).rotateZ(Math.PI), cyan, (i - 1) * 0.016, -0.055 - (i % 2) * 0.022, 0, false)
    return { g, rings, x, y, seed }
  })
  put('armor', root)
  const at = V(), want = V(), q = Q(), up = Q(), inv = Q(), f = V()
  let fresh = true
  function update(dt) {
    time.value += dt; const t = time.value
    hero.updateMatrixWorld(true); bones.Spine2.getWorldPosition(want); hero.worldToLocal(want)
    bones.Spine2.getWorldQuaternion(q); q.premultiply(hero.getWorldQuaternion(inv).invert())
    f.set(0, 0, 1).applyQuaternion(q); up.setFromAxisAngle(V(0, 1, 0), Math.atan2(f.x, f.z)); up.slerp(q, 0.4) // turns with her, leans less than half as much
    want.add(f.set(0, 0.02, -0.25).applyQuaternion(up)); want.y = Math.max(want.y, -foot + 0.14) // the foot stays above the floor
    if (fresh || at.distanceToSquared(want) > 1) { at.copy(want); root.quaternion.copy(up); fresh = false }
    else { const k = 1 - Math.exp(-dt * 9); at.lerp(want, k); root.quaternion.slerp(up, k) }
    root.position.copy(at); root.position.y += Math.sin(t * 1.5) * 0.012
    for (const k of feathers) { const s = Math.sin(t * 1.8 + k.seed); k.g.position.set(k.x + k.side * s * 0.012, k.y + Math.sin(t * 1.3 + k.seed) * 0.01, -0.01); k.g.rotation.set(0, Math.sin(t * 0.9 + k.seed) * 0.45, k.turn + k.side * s * 0.05) }
    for (const k of orbs) { k.g.position.set(k.x + Math.sin(t * 1.1 + k.seed) * 0.025, k.y + Math.sin(t * 1.9 + k.seed) * 0.03, 0.01); k.g.rotation.y = t * 0.8 + k.seed; k.rings.forEach((o, i) => { o.rotation.x += dt * (i ? -1.1 : 1.4) }) }
    light.emissiveIntensity = 0.95 + 0.3 * Math.sin(t * 2.6)
  }
  update(0); fresh = true
  return { update, reset() { fresh = true } }
}
