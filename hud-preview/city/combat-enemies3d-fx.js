/* Stage 2 of the 3D field enemies: the solid things an enemy throws or grows, as real lit shapes. Rocks of a slam, the
 * giant roots and the crystals of the Behemoth, and the Twig Imp's Root burst, with the shapes approved in the Enemies
 * Workshop (behemoth-fx.js, twigimp-fx.js). Cracks, dust, sparks, beam, glows, waves, claw lines and leaves lie flat in
 * the field's own picture already and stay the field's.
 *
 * Only draws the lists the field works out (f.db, f.sp, f.roots, st.marks): time, number, place and size are the field's.
 * Nothing is written to them and Math.random() is never called, so co-op stays in step.
 *
 * World = field px: X right, y up, depth z away (three's -Z). The camera is stage.js ground() / proj() as a matrix. */
import * as THREE from 'three'
import { rootShape } from '../enemies-lab/twigimp-fx.js'

const U = 2.26 / 680, ASP = 16 / 9, S = Math.sin, C = Math.cos
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3()

function many(geo, mat, max) {
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.frustumCulled = false; let n = 0
  return {
    mesh, start() { n = 0 },
    put(X, y, z, rx, ry, rz, s) { if (n < max) mesh.setMatrixAt(n++, M4.compose(P3.set(X, y, -z), QT.setFromEuler(EU.set(rx, ry, rz)), S3.set(s, s, s))) },
    end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true },
  }
}

export function makeFieldFx({ R, env, envI, lights }) {
  const scene = new THREE.Scene(), cam = new THREE.Camera(), rnd = seeded(911)
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false
  scene.environment = env; scene.environmentIntensity = envI
  for (const [c, p, x, y, z] of lights) { const l = new THREE.DirectionalLight(c, p); l.position.set(x, y, z); scene.add(l) }
  const boss = new THREE.Group(), imp = new THREE.Group(); scene.add(boss, imp)

  /* ---------- the workshop's shapes; all a shade deeper, as the field's light is stronger ---------- */
  const rock = new THREE.IcosahedronGeometry(1, 0), rp = rock.attributes.position, seen = {}
  for (let i = 0; i < rp.count; i++) { const k = [rp.getX(i), rp.getY(i), rp.getZ(i)].map((v) => v.toFixed(2)).join(), s = seen[k] ||= 0.65 + rnd() * 0.45; rp.setXYZ(i, rp.getX(i) * s, rp.getY(i) * s * 0.85, rp.getZ(i) * s) }
  rock.computeVertexNormals()
  const rocks = many(rock, new THREE.MeshStandardMaterial({ color: 0x57432f, roughness: 1, flatShading: true }), 260)
  const top = new THREE.ConeGeometry(0.32, 1.3, 5).translate(0, 0.65, 0).toNonIndexed(), tail = new THREE.ConeGeometry(0.32, 0.7, 5).rotateX(Math.PI).translate(0, -0.35, 0).toNonIndexed()
  const cry = new THREE.BufferGeometry(); cry.setAttribute('position', new THREE.Float32BufferAttribute([...top.attributes.position.array, ...tail.attributes.position.array], 3)); cry.computeVertexNormals()
  const shards = many(cry, new THREE.MeshStandardMaterial({ color: 0x3fc890, emissive: 0x12804e, emissiveIntensity: 0.8, roughness: 0.3, flatShading: true }), 24)
  const bark = new THREE.MeshStandardMaterial({ color: 0xa89a86, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
  const roots = Array.from({ length: 5 }, () => { // one tall root with two smaller ones, 1050 field px high
    const g = new THREE.Group(), H = 1050 * U
    g.userData.stems = [[1, 128, 0], [0.62, 92, -90], [0.46, 78, 120]].map(([h, r, x], i) => { const m = new THREE.Mesh(rootShape(rnd, H * h, r * U, 0.32, i * 2.3 + 0.4, 14, 0.12), bark); m.position.x = x * U; g.add(m); return m })
    boss.add(g); return g
  })
  boss.add(rocks.mesh, shards.mesh)
  const rndI = seeded(2027), stems = [] // Root burst: one tall root and five leaning ones, 330 field px high
  for (let k = 0; k < 6; k++) {
    const way = k / 6 * 6.28 + rndI() * 0.7, big = k === 0, m = new THREE.Mesh(rootShape(rndI, 330 * U * (big ? 1 : 0.5 + rndI() * 0.3), big ? 0.12 : 0.075, big ? 0.12 : 0.55, way), bark)
    m.position.set(big ? 0 : C(way) * 0.14, 0, big ? 0 : S(way) * 0.14); stems.push({ m, late: big ? 0 : rndI() * 3, sway: rndI() * 6 }); imp.add(m)
  }
  scene.traverse((o) => { o.frustumCulled = false })

  /* ---------- the field's camera ---------- */
  const lens = (st) => { const w0 = 1 / st.proj(400), s = (1 / st.proj(1400) - w0) / 1000; return { s, near: (w0 - 400 * s) / s } } // 1 / proj(z) is a straight line
  /** the part [xl, xr] x [yb, yt] of the screen fills the picture */
  function aim(st, b) {
    const { s, near } = lens(st), K = st.K, sx = 2 / (b.xr - b.xl), sy = 2 / (b.yt - b.yb), mx = (b.xr + b.xl) / 2, my = (b.yt + b.yb) / 2, n = 250, f = 9000
    cam.matrixWorld.makeTranslation(st.view0, st.camh, near); cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    // w = -v.z * s; x = v.x K; y = v.y K ASP + hor w; then the part of the screen
    cam.projectionMatrix.set(K * sx, 0, mx * sx * s, 0, 0, K * ASP * sy, -(st.hor - my) * sy * s, 0, 0, 0, -(f + n) / (f - n) * s, -2 * f * n / (f - n) * s, 0, 0, -s, 0)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  /** grows a screen box around a ball of field px */
  const grow = (st, b, X, y, z, r) => { const [gx, gy] = st.ground(X, z), k = st.K * st.proj(z), h = gy + y * k * ASP; b.xl = Math.min(b.xl, gx - r * k); b.xr = Math.max(b.xr, gx + r * k); b.yb = Math.min(b.yb, h - r * k * ASP); b.yt = Math.max(b.yt, h + r * k * ASP) }
  const fresh = () => ({ xl: 9, xr: -9, yb: 9, yt: -9 })
  const onScreen = (b) => { b.xl = Math.max(b.xl, -1.02); b.xr = Math.min(b.xr, 1.02); b.yb = Math.max(b.yb, -1.02); b.yt = Math.min(b.yt, 1.02); return b.xr - b.xl > 0.004 && b.yt - b.yb > 0.004 }
  const up7 = (q) => Math.min(1, q.t / 7) * clamp((70 - q.t) / 22, 0, 1)

  /** The piece of the screen the Behemoth's solids need; null when there is nothing to see. */
  function bossBox(st, f) {
    const b = fresh(); let any = false
    for (const q of f.db || []) if (!q.hot) { any = true; grow(st, b, q.X, q.y, q.z, q.s * 1.3 + 12) }
    for (const q of f.sp || []) { any = true; const h = 1050 * q.s; for (const y of [0, h]) grow(st, b, q.X, y, q.z, 600 * q.s) }
    for (const m of st.marks) if (m.f === f && m.cry && m.T - m.t < 24) { any = true; grow(st, b, m.x, (m.T - m.t) * 105 + 210, m.z, 330 * m.s) }
    const t = f.mv?.n === 'rage' ? f.mv.t : 0, ring = t > 150 && t < 192
    if (ring) { any = true; const X = st.fx2w(f.e.x) - (f.way || -1) * (f.d.off || 0); grow(st, b, X, 1600, f.z, 1100); b.yt = 1.02 } // wherever the claws meet
    return any && onScreen(b) ? { b, ring } : null
  }
  /** `hands` = the point between the claws in field px while the crystals gather, or null. */
  function poseBoss(st, f, hands) {
    rocks.start(); shards.start()
    for (const q of f.db || []) if (!q.hot) rocks.put(q.X, q.y, q.z, q.r, q.r * 0.7 + q.s, q.r * 0.4, q.s * Math.min(1, (q.T - q.t) / 12))
    roots.forEach((g, i) => {
      const q = f.sp?.[i], h = q ? 1 - (1 - up7(q)) ** 2 : 0; g.visible = h > 0.01; if (!g.visible) return
      g.position.set(q.X, 0, -q.z); g.scale.set(q.s / U, Math.max(0.01, q.s * h) / U, q.s / U); g.rotation.y = q.d * 1.3 + i * 2
      g.userData.stems.forEach((m, k) => m.rotation.set(S(q.t * 0.09 + k * 2) * 0.09, 0, C(q.t * 0.07 + k) * 0.09))
    })
    for (const m of st.marks) if (m.f === f && m.cry && m.T - m.t < 24) { const h = 210 * m.s; shards.put(m.x, (m.T - m.t) * 105 + 210 + h * 0.3, m.z, Math.PI, m.t * 0.1, m.a, h) }
    if (hands) { const t = f.mv.t, k = smooth((t - 150) / 24); for (let i = 0; i < 7; i++) { const v = i * 0.9 + t * 0.09, r = lerp(620, 260, k); shards.put(hands[0] + C(v) * r, hands[1] + S(v * 1.7) * 75, f.z + S(v) * r * 0.6, S(v) * 0.5, v, 0, 130 * k) } }
    rocks.end(); shards.end()
  }
  function rootBox(st, q) { const b = fresh(); for (const y of [0, 330]) grow(st, b, q.x, y, q.z, 260); return onScreen(b) ? b : null }
  function poseRoot(q) {
    imp.position.set(q.x, 0, -q.z); imp.scale.setScalar(1 / U)
    for (const { m, late, sway } of stems) {
      const a = q.t - late, up = clamp(a / 5, 0, 1), over = a > 5 ? Math.exp(-(a - 5) / 5) * 0.16 * C((a - 5) * 0.8) : 0, down = clamp((q.t - 28) / 16, 0, 1)
      m.visible = a > 0 && q.t < 44; m.scale.set(0.7 + 0.3 * up, Math.max(0.01, (up + over) * (1 - down * down)), 0.7 + 0.3 * up)
      m.rotation.set(S(q.t * 0.17 + sway) * 0.05, 0, C(q.t * 0.14 + sway) * 0.05) // it writhes while it stands
    }
  }
  const draw = (st, b, which) => { boss.visible = which === 'boss'; imp.visible = which === 'imp'; aim(st, b); scene.updateMatrixWorld(true); R.render(scene, cam) }
  /** compile everything once, before the first strike */
  function warm(st) {
    rocks.start(); shards.start(); rocks.put(0, 0, 0, 0, 0, 0, 1); shards.put(0, 0, 0, 0, 0, 0, 1); rocks.end(); shards.end()
    for (const g of roots) g.visible = true
    for (const w of ['boss', 'imp']) draw(st, { xl: -1, xr: 1, yb: -1, yt: 1 }, w)
  }
  /** What is left for the field's own fx(): the same enemy without the solids drawn here. */
  function flat(f) {
    const p = Object.create(f), hot = (f.db || []).filter((q) => q.hot), mv = f.mv
    Object.defineProperties(p, { db: { value: hot }, sp: { value: null } })
    if (mv?.n === 'rage' && mv.t > 150 && mv.t < 192) Object.defineProperty(p, 'mv', { value: { ...mv, t: 140 } }) // its gathering crystals and their light are drawn here
    return p
  }
  /** The lights that belong to the solids, as behemoth.js draws them. */
  function glows(st, f, hands) {
    const uv = [-1, -1, 1, 1], w = 0.85 + 0.15 * S(st.idle * 0.13), at = (X, z, l, r, lo, hi, c) => { const [x, y] = st.ground(X, z), k = st.K * st.proj(z); st.quad(x - l * k, y + lo * k * ASP, x + r * k, y + hi * k * ASP, uv, c) }
    st.bb(1)
    if (hands) { const k = 700 * smooth((f.mv.t - 150) / 24); at(hands[0], f.z, k, k, hands[1] - k, hands[1] + k, [0.25, 1, 0.55, 0.6 * w]) }
    for (const q of f.sp || []) at(q.X, q.z, 300 * q.s, 300 * q.s, -90 * q.s, 170 * q.s, [0.25, 1, 0.5, 0.7 * up7(q)])
    for (const m of st.marks) if (m.f === f && m.cry && m.T - m.t < 24) { const y = (m.T - m.t) * 105; at(m.x, m.z, 210, 210, y - 60, y + 700, [0.3, 1, 0.6, 0.55]) }
  }
  return { bossBox, poseBoss, rootBox, poseRoot, draw, warm, flat, glows }
}
