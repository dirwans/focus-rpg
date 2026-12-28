/* What the Lumora Behemoth does to the ground and the air, in 3D. The field code itself (src/arcade-rig/behemoth.js
 * cast, act, crash, burn) already works out every crack, rock, dust cloud, wave, root and crystal while the motion is
 * replayed; this file only draws those lists, so time, number and size are the field's own.
 *
 * Field to metres: X runs from the boss to the hero = the model's front (+Z), field depth z = the model's side (X),
 * y = up. `off` = how far in front of the boss's middle a strike lands. Walk, spawn and death lay X across the art,
 * which is the model's side (`across`). */
import * as THREE from 'three'
import { D, S, C, U, clamp, lerp, smooth } from './field-motion.js'
import { rootShape } from './twigimp-fx.js'

const MID = 430 // field depth of the lane's middle
const RAW = { // colours are the field's own screen colours
  vertexShader: 'attribute vec4 rgba; varying vec4 c; void main(){ c = rgba; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec4 c; void main(){ if (c.a < .004) discard; gl_FragColor = c; }',
}
const DOT = { // round soft spots that face the camera
  vertexShader: `attribute vec3 at; attribute vec2 size; attribute vec4 rgba; varying vec4 c; varying vec2 q;
    void main(){ c = rgba; q = position.xy * 2.; vec4 p = modelViewMatrix * vec4(at, 1.); p.xy += position.xy * size; gl_Position = projectionMatrix * p; }`,
  fragmentShader: 'varying vec4 c; varying vec2 q; void main(){ float d = 1. - length(q); if (d <= 0.) discard; gl_FragColor = vec4(c.rgb, c.a * d * (2. - d)); }',
}
const shaderMat = (src, add) => new THREE.ShaderMaterial({ ...src, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })

/** Triangles rebuilt every frame. */
function paper(add, order, max = 24000) {
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage), K = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position', P); g.setAttribute('rgba', K)
  const mesh = new THREE.Mesh(g, shaderMat(RAW, add)); mesh.frustumCulled = false; mesh.renderOrder = order; let n = 0
  return {
    mesh, start() { n = 0 },
    v(x, y, z, c, a) { if (n >= max) return; P.setXYZ(n, x, y, z); K.setXYZW(n, c[0], c[1], c[2], a); n++ },
    end() { n -= n % 3; g.setDrawRange(0, n); mesh.visible = n > 0; if (!n) return; P.clearUpdateRanges(); K.clearUpdateRanges(); P.addUpdateRange(0, n * 3); K.addUpdateRange(0, n * 4); P.needsUpdate = K.needsUpdate = true },
  }
}
function dots(add, order, max = 320) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
  const mk = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage), A = mk(3), Z = mk(2), K = mk(4)
  g.setAttribute('at', A); g.setAttribute('size', Z); g.setAttribute('rgba', K)
  const mesh = new THREE.Mesh(g, shaderMat(DOT, add)); mesh.frustumCulled = false; mesh.renderOrder = order; let n = 0
  return {
    mesh, start() { n = 0 },
    put(x, y, z, w, h, c, a) { if (n >= max || a < 0.004) return; A.setXYZ(n, x, y, z); Z.setXY(n, w, h); K.setXYZW(n, c[0], c[1], c[2], a); n++ },
    end() { g.instanceCount = n; mesh.visible = n > 0; A.needsUpdate = Z.needsUpdate = K.needsUpdate = true },
  }
}
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0)
function many(geo, mat, max) {
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.frustumCulled = false; let n = 0
  return {
    mesh, start() { n = 0 },
    put(x, y, z, q, sx, sy = sx, sz = sx, color) { if (n >= max) return; mesh.setMatrixAt(n, M4.compose(P3.set(x, y, z), q, S3.set(sx, sy, sz))); if (color) mesh.setColorAt(n, color); n++ },
    end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true },
  }
}

const GREEN = [0.25, 1, 0.55], PALE = [0.85, 1, 0.9], RED = [1, 0.25, 0.16]
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }

/** live() gives the field state that belongs to the frame on screen: { name, st, f, way }. */
export function makeBossFx(live, view) {
  const group = new THREE.Group(), rnd = seeded(911)
  const ground = paper(false, 1), light = paper(true, 3), cloud = dots(false, 4), glow = dots(true, 5)
  const rock = new THREE.IcosahedronGeometry(1, 0), rp = rock.attributes.position, seen = {}
  for (let i = 0; i < rp.count; i++) { const k = [rp.getX(i), rp.getY(i), rp.getZ(i)].map((v) => v.toFixed(2)).join(), s = seen[k] ||= 0.65 + rnd() * 0.45; rp.setXYZ(i, rp.getX(i) * s, rp.getY(i) * s * 0.85, rp.getZ(i) * s) }
  rock.computeVertexNormals()
  const rocks = many(rock, new THREE.MeshStandardMaterial({ color: 0x6e6054, roughness: 1, flatShading: true }), 260); rocks.mesh.castShadow = true
  const sparks = many(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xc8ffd6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 260)
  const leafGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0.25, 0.45, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0.25, -0.45], 3)); leafGeo.computeVertexNormals()
  const leaves = many(leafGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 100), LEAF = [0x8fae3c, 0x5d7a2a, 0xb9cf5a].map((c) => new THREE.Color(c))
  leaves.mesh.setColorAt(0, LEAF[0]) // with colours from the start, or the first leaf compiles a new shader in mid-strike
  const shardGeo = new THREE.ConeGeometry(0.32, 1.3, 5).translate(0, 0.65, 0).toNonIndexed(), tail = new THREE.ConeGeometry(0.32, 0.7, 5).rotateX(Math.PI).translate(0, -0.35, 0).toNonIndexed()
  const cryGeo = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) cryGeo.setAttribute(n, new THREE.Float32BufferAttribute([...shardGeo.attributes[n].array, ...tail.attributes[n].array], 3)); cryGeo.computeVertexNormals()
  const shards = many(cryGeo, new THREE.MeshStandardMaterial({ color: 0x7ff0c0, emissive: 0x1fae72, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true }), 24)
  const bark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
  const roots = Array.from({ length: 5 }, () => { // one tall root with two smaller ones, 1050 field px high
    const g = new THREE.Group(), H = 1050 * U
    g.userData.stems = [[1, 128, 0], [0.62, 92, -90], [0.46, 78, 120]].map(([h, r, x], i) => { const m = new THREE.Mesh(rootShape(rnd, H * h, r * U, 0.32, i * 2.3 + 0.4, 14, 0.12), bark); m.position.set(x * U, 0, 0); m.castShadow = true; g.add(m); return m })
    group.add(g); return g
  })
  group.add(ground.mesh, light.mesh, cloud.mesh, glow.mesh, rocks.mesh, sparks.mesh, leaves.mesh, shards.mesh)

  const spot = (p, x, z, r, c, a, y) => { const N = 20; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832; p.v(x, y, z, c, a); p.v(x + C(a0) * r, y, z + S(a0) * r, c, 0); p.v(x + C(a1) * r, y, z + S(a1) * r, c, 0) } }
  /** a band between two radii; dir(angle) -> offset of length 1 */
  const band = (p, o, dir, r0, r1, c0, a0, c1, a1, from, to, N, fadeEnds) => {
    const q = (i, r) => { const d = dir(lerp(from, to, i / N)); return [o.x + d[0] * r, o.y + d[1] * r, o.z + d[2] * r] }
    for (let i = 0; i < N; i++) { const e0 = fadeEnds ? S(Math.PI * i / N) : 1, e1 = fadeEnds ? S(Math.PI * (i + 1) / N) : 1, A = q(i, r0), B = q(i, r1), E = q(i + 1, r0), F = q(i + 1, r1); p.v(...A, c0, a0 * e0); p.v(...B, c1, a1 * e0); p.v(...E, c0, a0 * e1); p.v(...B, c1, a1 * e0); p.v(...F, c1, a1 * e1); p.v(...E, c0, a0 * e1) }
  }
  const FLAT = (a) => [C(a), 0, S(a)], FRONT = (a) => [C(a), S(a), 0], SCREENWISE = (a) => [-C(a) * C(view), S(a), C(a) * S(view)] // art left on the screen's plane
  const at = (mesh, name, to) => { const b = mesh.bones.find((x) => x.o.name === name); return group.worldToLocal(b.o.getWorldPosition(to || new THREE.Vector3())) }

  function show(name, frame, mesh) {
    const parts = [ground, light, cloud, glow, rocks, sparks, leaves, shards]; for (const p of parts) p.start()
    const L = live(), f = L?.f, st = L?.st
    for (const r of roots) r.visible = false
    if (L && L.name === name && mesh?.bones) {
      group.updateMatrixWorld(true)
      const across = ['walk', 'spawn', 'dead', 'idle'].includes(name), off = name === 'ult' ? 4.5 : 1.1, T = st.T, mv = f.mv, mt = mv?.t || 0
      const X = across ? (x) => x * U : (x, z) => (z - MID) * U, Z = across ? (x, z) => (MID - z) * U + 1.6 : (x) => -x * U + off
      // warning marks: they fill up until the strike
      for (const m of st.marks) { if (m.hide || m.t <= 0) continue; const k = clamp(m.t / m.T, 0, 1), x = X(m.x, m.z), z = Z(m.x, m.z), r = m.r * U, o = { x, y: 0.03, z }; band(ground, o, FLAT, r, r * 0.93, RED, 0.75 + 0.2 * S(T * 0.4), RED, 0.3, 0, 6.2832, 36); band(ground, o, FLAT, 0, r * k, RED, 0.1, RED, 0.38, 0, 6.2832, 30) }
      // cracks: a dark pit, a brown rim, and green heat that slowly dies
      const strip = (p, a, b, w0, w1, c, al, y) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; const A = [a[0] - nx * w0, y, a[1] - nz * w0], B = [a[0] + nx * w0, y, a[1] + nz * w0], E = [b[0] - nx * w1, y, b[1] - nz * w1], F = [b[0] + nx * w1, y, b[1] + nz * w1]; for (const q of [A, B, E, B, F, E]) p.v(...q, c, al) }
      for (const [layer, w, c] of [[0], [1, 46, [0.5, 0.4, 0.3]], [2, 27, [0.025, 0.02, 0.015]], [3, 15, [0.3, 1, 0.5]], [4, 6, [0.92, 1, 0.88]]]) for (const q of f.cr || []) {
        const a = clamp((170 - q.t) / 60, 0, 1), hot = q.cold ? 0 : Math.max(0, 1 - q.t / 75), on = Math.min(1, q.t / 4)
        if (!layer) { const p = q.L[0][1]; spot(ground, X(...p), Z(...p), 300 * U, [0.05, 0.035, 0.02], 0.55 * a * on, 0.02); continue }
        if (layer > 2 && !hot) continue
        for (const [p0, p1, w1 = 0.8, w0 = 1] of q.L) { const e = [lerp(p0[0], p1[0], on), lerp(p0[1], p1[1], on)]; strip(layer > 2 ? light : ground, [X(...p0), Z(...p0)], [X(...e), Z(...e)], w * w0 * U, w * w1 * U, c, layer === 1 ? 0.7 * a : layer === 2 ? 0.95 * a : layer === 3 ? hot : hot * hot, 0.03 + layer * 0.004) }
      }
      // dust, rocks, sparks
      for (const q of f.pf || []) { const m = q.t / q.T, R = q.s * (0.5 + m) * U * 2; cloud.put(X(q.X, q.z), Math.max(q.y * U, R * 0.18), Z(q.X, q.z), R, R * 0.8, q.big ? [0.55, 0.47, 0.36] : [0.46, 0.37, 0.26], (q.big ? 0.3 : 0.6) * (1 - m) * Math.min(1, q.t / 5)) }
      for (const q of f.db || []) {
        const a = Math.min(1, (q.T - q.t) / 12), x = X(q.X, q.z), y = q.y * U, z = Z(q.X, q.z)
        if (q.hot) { P3.set(across ? q.vx : q.vz, q.vy, across ? -q.vz : -q.vx).normalize(); QT.setFromUnitVectors(UPV, P3); const v = Math.hypot(q.vx, q.vy); sparks.put(x, y, z, QT, q.s * U * a, Math.min(110, v * 3) * U * 0.6 * a, q.s * U * a) }
        else rocks.put(x, y, z, QT.setFromEuler(EU.set(q.r, q.r * 0.7 + q.s, q.r * 0.4)), q.s * U * a)
      }
      for (const q of st.leaves || []) leaves.put(X(q.X, q.z), Math.max(0.04, q.y * U), Z(q.X, q.z), QT.setFromEuler(EU.set(q.t * 0.17 + q.g * 6, q.r, q.r * 0.6)), 2 * q.s * U * Math.min(1, (q.T - q.t) / 14), undefined, undefined, LEAF[q.g * 3 | 0])
      // waves: flat on the ground, out of the mouth for the roars, and beside the hand for the backhand
      for (const q of st.gusts) {
        if (q.t < 0) continue; const u = q.t / 26, a = (1 - u) ** 1.5 * 0.85, r = (q.d ? 90 + 460 * u : 140 + 620 * Math.sqrt(u)) * q.s * U, th = Math.min(r * 0.45, (q.d ? 40 : 60) * (1 - u * 0.6) * q.s * U), hi = [0.75, 1, 0.7], lo = [0.35, 0.95, 0.45]
        if (!q.d) band(light, { x: X(q.X, q.z), y: 0.06, z: Z(q.X, q.z) }, FLAT, r, r - th, hi, a, lo, 0, 0, 6.2832, 48)
        else if (q.y > 1000) { const o = at(mesh, 'head'); o.z += 1.5 + u * 5; band(light, o, FRONT, r * 0.7, (r - th) * 0.7, hi, a, lo, 0, 0, 6.2832, 48) }
        else { q.o ||= at(mesh, 'handR'); band(light, q.o, SCREENWISE, r, r - th, hi, a, lo, 0, -0.72, 0.72, 30, true) }
      }
      for (const q of st.slashes) { // three claw lines follow the backhand
        q.o ||= at(mesh, 'handR'); const k = q.s * U, u = q.t / 13, on = clamp(q.t / 3, 0, 1), a = (1 - u) ** 1.3
        for (let j = 0; j < 3; j++) { const R = (330 - j * 46) * k, back = (-190 + (j - 1) * 40) * k + 1.4, o = { x: q.o.x + C(view) * -back, y: q.o.y + 0.3, z: q.o.z + S(view) * back }, N = 18, w = (i) => S(Math.PI * i / N) ** 0.8 * (46 - j * 7) * (1 - u * 0.7) * k
          for (let i = 0; i < N; i++) { const g = (n) => -lerp(-1.15, 0.95, n / N * on), p = (n, r) => { const d = SCREENWISE(g(n)); return [o.x + d[0] * r, o.y + d[1] * r * 0.92, o.z + d[2] * r] }, A = p(i, R + w(i)), B = p(i, R - w(i)), E = p(i + 1, R + w(i + 1)), F = p(i + 1, R - w(i + 1)), c0 = [0.95, 1, 0.85], c1 = [0.2, 0.95, 0.45]; light.v(...A, c0, a); light.v(...B, c1, a * 0.15); light.v(...E, c0, a); light.v(...B, c1, a * 0.15); light.v(...F, c1, a * 0.15); light.v(...E, c0, a) } }
      }
      // giant roots of the rage: up in 7 frames, writhe, back down
      ;(f.sp || []).slice(0, roots.length).forEach((q, i) => {
        const g = roots[i], up = Math.min(1, q.t / 7) * clamp((70 - q.t) / 22, 0, 1), h = 1 - (1 - up) ** 2
        g.visible = h > 0.01; g.position.set(X(q.X, q.z), 0, Z(q.X, q.z)); g.scale.set(q.s, Math.max(0.01, q.s * h), q.s); g.rotation.y = q.d * 1.3 + i * 2
        g.userData.stems.forEach((m, k) => { m.rotation.set(S(q.t * 0.09 + k * 2) * 0.09, 0, C(q.t * 0.07 + k) * 0.09) })
        glow.put(g.position.x, 0.5, g.position.z, 600 * U, 260 * U * 1.6, [0.25, 1, 0.5], 0.7 * up)
      })
      // falling crystals, each in its own shaft of light
      for (const m of st.marks) if (m.cry && m.T - m.t < 24) { const n = m.T - m.t, x = X(m.x, m.z), z = Z(m.x, m.z), y = (n * 105 + 60) * U, h = 210 * m.s * U; shards.put(x, y + h * 0.55, z, QT.setFromEuler(EU.set(Math.PI, m.t * 0.1, m.a)), h); glow.put(x, y + 320 * U, z, 420 * U, 760 * U, [0.3, 1, 0.6], 0.55) }
      // rage: light in both hands, then the crystals gather between them
      if (mv?.n === 'rage' && mt > 56 && mt < 192) {
        const w = 0.85 + 0.15 * S(T * 0.13), a = at(mesh, 'handL'), b = at(mesh, 'handR')
        if (mt < 132) for (const h of [a, b]) glow.put(h.x, h.y - 0.6, h.z, 860 * U * 1.2, 860 * U * 1.2, GREEN, 0.45 * w * smooth((mt - 56) / 8) * smooth((132 - mt) / 12))
        if (mt > 150) { const k = smooth((mt - 150) / 24), c = a.add(b).multiplyScalar(0.5); c.y += 0.6; glow.put(c.x, c.y, c.z, 1400 * U * k, 1400 * U * k, GREEN, 0.6 * w); for (let i = 0; i < 7; i++) { const v = i * 0.9 + mt * 0.09, r = lerp(620, 260, k) * U; shards.put(c.x + C(v) * r, c.y + S(v * 1.7) * 0.25, c.z + S(v) * r, QT.setFromEuler(EU.set(S(v) * 0.5, v, 0)), 130 * U * k) } }
      }
      // beam: light is drawn into the core, then rays spit from where it hits
      if (mv?.n === 'ult') {
        const core = at(mesh, 'body'); core.y += 2; core.z += 3.7
        if (mt > 18 && mt < 108) for (let i = 0; i < 26; i++) { const q = (mt * 0.024 + i * 0.137) % 1, v = i * 2.4 + q * 1.3, d = 1500 * (1 - q) ** 1.5 * U, s = (46 + 60 * q) * U * 2; glow.put(core.x + C(v) * d, Math.max(0.2, core.y + S(v) * d * 0.75), core.z + (1 - q) * 1.5, s, s, i % 3 ? GREEN : PALE, 0.9 * S(q * Math.PI) * Math.min(1, (mt - 18) / 20)) }
        for (const l of f.lanes || []) { const k = (mt - l.at) / 40; if (k < -0.05 || k > 1.25) continue; const a = Math.min(1, (k + 0.05) * 9) * clamp((1.25 - k) * 5, 0, 1), z = Z(lerp(l.a, l.b, clamp(k, 0, 1)))
          for (let i = 0; i < 9; i++) { const p = i / 9 * Math.PI + 0.17 + S(T * 0.9 + i * 2.1) * 0.13, h = (190 + 170 * Math.abs(S(T * 0.73 + i * 1.7))) * U * a * 1.6, w = 30 * U; light.v(-w * S(p), 0.1 + w * C(p) * 0.4, z, [0.75, 1, 0.8], 0.8 * a); light.v(w * S(p), 0.1, z, [0.75, 1, 0.8], 0.8 * a); light.v(C(p) * h * 1.15, 0.1 + S(p) * h, z, GREEN, 0) } }
      }
    }
    for (const p of parts) p.end()
  }
  return { group, show }
}
