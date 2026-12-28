/* Arcanist Set 55, the skirt as drawn: one smooth see-through layer of amber light from under the belt, open at the front,
 * with eight straight armour plates laid on it. The plates are built here (straight edges, raised inlay, pointed tip) and
 * swing as rigid bodies (blades.js); the light layer is carried by the plates next to each of its points. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, CZ = -0.012
const lerp = THREE.MathUtils.lerp
/** Round the hips: 0 is the front, 90 the left side. */
const ring = (az, rx, rz, y) => V(Math.sin(az * RAD) * rx, y, CZ + Math.cos(az * RAD) * rz)
const WAIST = [0.158, 0.118, 1.1], HEM = [0.345, 0.29]
/** angle from the front, height of the point, share of the thigh's swing, width */
const PLATES = [[47, 0.55, 0.55, 1], [79, 0.45, 0.4, 1.08], [119, 0.47, 0.3, 1], [160, 0.41, 0.2, 0.92]]
/** half width along the plate, top to tip */
const SHAPE = [[0, 0.012], [0.09, 0.022], [0.17, 0.041], [0.5, 0.036], [0.55, 0.041], [0.8, 0.032], [0.91, 0.023], [1, 0.0008]]
const half = (s) => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < s) i++; const [a, b] = [SHAPE[i - 1], SHAPE[i]]; return lerp(a[1], b[1], THREE.MathUtils.clamp((s - a[0]) / (b[0] - a[0]), 0, 1)) }

/** One plate: a silver body, a navy inlay standing on it and a line of light down the middle. Material groups in that order. */
function plate(T, B, out, wide) {
  const d = B.clone().sub(T), L = d.length(); d.divideScalar(L)
  const n = out.clone().addScaledVector(d, -out.dot(d)).normalize(), t = d.clone().cross(n).normalize(), pos = [], groups = []
  const layer = (stations, width, low, high, slope) => { // slope: how far the top face stands in from the edge
    const mid = lerp(low, high, 0.35), inner = (s) => Math.max(0.0004, width(s) - slope)
    const at = pos.length / 3, P = (s, side, h) => T.clone().addScaledVector(d, s * L).addScaledVector(t, side * (h === high ? inner(s) : width(s)) * wide).addScaledVector(n, h)
    const quad = (a, b, c, e) => { for (const p of [a, b, c, a, c, e]) pos.push(p.x, p.y, p.z) }
    for (let i = 1; i < stations.length; i++) { const a = stations[i - 1], b = stations[i]
      quad(P(a, -1, high), P(b, -1, high), P(b, 1, high), P(a, 1, high)); quad(P(a, 1, low), P(b, 1, low), P(b, -1, low), P(a, -1, low))
      for (const side of [-1, 1]) { for (const [l, h] of [[low, mid], [mid, high]]) { const p = [P(a, side, l), P(b, side, l), P(b, side, h), P(a, side, h)]; if (side < 0) p.reverse(); quad(...p) } } }
    for (const [s, flip] of [[stations[0], 1], [stations.at(-1), -1]]) { const p = [P(s, -1, low), P(s, -1, high), P(s, 1, high), P(s, 1, low)]; if (flip < 0) p.reverse(); quad(...p) }
    groups.push([at, pos.length / 3 - at])
  }
  layer(SHAPE.map((p) => p[0]), half, -0.0035, 0.0045, 0.005)
  layer([0.1, 0.17, 0.5, 0.55, 0.8, 0.9], (s) => half(s) * 0.76, 0.0045, 0.0078, 0.003)
  layer([0.2, 0.5, 0.55, 0.72], () => 0.0036, 0.0078, 0.0112, 0.0008)
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); groups.forEach(([a, c], i) => geo.addGroup(a, c, i)); geo.computeVertexNormals(); return geo
}

export function plates() {
  const metal = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide })
  const mats = [metal(0x4a5263, 0.42, 0.6), metal(0x141c4a, 0.5, 0.45), new THREE.MeshStandardMaterial({ color: 0x3a2204, emissive: 0xd57800, emissiveIntensity: 0.6, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 })]; mats[1].userData.metalwork = true
  return [1, -1].flatMap((side) => PLATES.map(([az, y, leg, wide]) => { const T = ring(side * az, ...WAIST), B = ring(side * az, ...HEM, y), out = V(Math.sin(side * az * RAD) / HEM[0], 0.6 / HEM[0], Math.cos(az * RAD) / HEM[1]).normalize()
    return { side, leg, az: side * az, geo: plate(T, B, out, wide), mats } }))
}

/** The rim that closes the hem of the hip guards, one on each side: [angle, radius, height], measured by the tools' fit.py. */
const HEMLINE = [[40, 0.139, 1.094], [50, 0.152, 1.0765], [60, 0.169, 1.063], [70, 0.194, 1.0536], [80, 0.214, 1.0483], [90, 0.216, 1.0471], [100, 0.194, 1.0499], [110, 0.178, 1.0569], [120, 0.165, 1.0679], [130, 0.147, 1.083], [140, 0.127, 1.1022]]
export function rims() {
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a6375, roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide }), N = 60
  const under = new THREE.MeshStandardMaterial({ color: 0x141c4a, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide })
  const skinned = (pos, ix, mat) => { let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); if (mat !== under) geo = geo.toNonIndexed(); geo.computeVertexNormals(); const n = geo.attributes.position.count
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4)); return { geo, mat } }
  return [1, -1].flatMap((side) => { const path = new THREE.CatmullRomCurve3(HEMLINE.map(([az, r, y]) => V(side * Math.sin(az * RAD) * r, y, CZ + Math.cos(az * RAD) * r))), P = path.getPoints(N), pos = [], ix = []
    P.forEach((p, i) => { const f = Math.min(1, Math.sin(i / N * Math.PI) * 2.2), o = V(p.x, 0, p.z - CZ).normalize(); for (const [r, h] of [[-0.005, 0.006], [0.001, 0.0075], [0.0045, 0.003], [0.0045, -0.003], [0.001, -0.0075], [-0.005, -0.006]]) { const q = p.clone().addScaledVector(o, r * f); q.y += h * f; pos.push(q.x, q.y, q.z) } })
    for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; ix.push(a, a + 6, b, b, a + 6, b + 6) }
    // a navy plate under the guard, from the rim up to the waist, closes the openings of the sculpted one
    const sheet = [], quads = []; P.forEach((p, i) => { const o = V(p.x, 0, p.z - CZ), l = o.length(), end = THREE.MathUtils.smoothstep(Math.abs(i / N - 0.5), 0.27, 0.42); o.divideScalar(l); const r1 = 1 / Math.hypot(o.x / 0.152, o.z / 0.118); for (let k = 0; k < 9; k++) { const f = (k / 8) ** 1.6, rr = lerp(Math.min(r1, l - 0.004), l - 0.004, (1 - f) ** lerp(5, 0.7, end)); sheet.push(o.x * rr, lerp(p.y, lerp(1.13, 1.112, end), f), CZ + o.z * rr) } })
    for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const a = i * 9 + k; quads.push(a, a + 9, a + 1, a + 1, a + 9, a + 10) }
    return [skinned(pos, ix, mat), skinned(sheet, quads, under)] })
}

/** The light layer. It lies just inside the plates, from the left front over the back to the right front. */
export function holoSkirt(hero, list, panels) {
  const C = 97, R = 22, A0 = 42, A1 = 318, items = list.map((o, i) => ({ az: (o.az + 360) % 360, len: ring(o.az, ...WAIST).distanceTo(ring(o.az, ...HEM, PLATES.find((p) => p[0] === Math.abs(o.az))[1])), y: PLATES.find((p) => p[0] === Math.abs(o.az))[1], k: panels[i] })).sort((a, b) => a.az - b.az)
  const pos = new Float32Array(C * R * 3), uv = [], ix = [], cols = []
  for (let c = 0; c < C; c++) { const az = lerp(A0, A1, c / (C - 1)); let j = 1; while (j < items.length - 1 && items[j].az < az) j++
    const a = items[j - 1], b = items[j], w = THREE.MathUtils.clamp((az - a.az) / (b.az - a.az), 0, 1), y = lerp(a.y, b.y, w) + 0.05 + 0.025 * Math.sin(w * Math.PI)
    const top = ring(az, WAIST[0] - 0.008, WAIST[1] - 0.008, WAIST[2]), bottom = ring(az, HEM[0] - 0.012, HEM[1] - 0.012, lerp(a.y, b.y, w)), end = (WAIST[2] - y) / (WAIST[2] - bottom.y)
    cols.push({ a, b, w, p: Array.from({ length: R }, (_, r) => top.clone().lerp(bottom, r / (R - 1) * end)) }) }
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) uv.push(c / (C - 1), r / (R - 1))
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const k = r * C + c; ix.push(k, k + C, k + 1, k + 1, k + C, k + C + 1) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix)
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float time; varying vec2 at;
      void main() {
        float threads = smoothstep(.80, .96, abs(fract(at.x * 60.) - .5) * 2.), rows = smoothstep(.86, .98, abs(fract(at.y * 11. - time * .22) - .5) * 2.);
        float flow = .5 + .5 * sin(at.y * 9. - time * 1.8 + sin(at.x * 23.) * 1.2), hem = smoothstep(.965, .985, at.y), edge = 1. - smoothstep(.0, .012, min(at.x, 1. - at.x));
        vec3 col = mix(vec3(.50, .15, .008), vec3(.78, .30, .03), max(max(hem, edge) * .8, threads * .35 + rows * .3 + flow * .15));
        float alpha = mix(.62, .2, smoothstep(.05, .95, at.y)) + threads * .07 + rows * .07 + flow * .05 + hem * .25 + edge * .2;
        gl_FragColor = vec4(col, clamp(alpha, 0., .92)); }` })
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3
  const pa = V(), pb = V(), m = new THREE.Matrix4()
  function update(time) {
    mat.uniforms.time.value = time; const moved = new Map(items.map((i) => { i.k.bone.updateMatrixWorld(true); return [i, m.copy(hero.matrixWorld).invert().multiply(i.k.bone.matrixWorld).multiply(i.k.skeleton.boneInverses[0]).clone()] }))
    for (let c = 0; c < C; c++) { const col = cols[c]; for (let r = 0; r < R; r++) { pa.copy(col.p[r]).applyMatrix4(moved.get(col.a)); pb.copy(col.p[r]).applyMatrix4(moved.get(col.b)); pa.lerp(pb, col.w); pa.toArray(pos, (r * C + c) * 3) } }
    geo.attributes.position.needsUpdate = true
  }
  return { mesh, update }
}
