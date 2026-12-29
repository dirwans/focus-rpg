/* Effects of the Pathfinder's five taps: arrows of light, trails of the spin and the salto, hits on a stand-in enemy, the small blast and the throw of the finisher, short freezes and shakes.
 * Everything follows the time of the motion, so it repeats and slows down with it. */
import * as THREE from 'three'
import { LOOK_AT } from '../../src/chars/celestra/poses.js'
import { START, SHOTS } from './pathfinder-combo.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp
const SPEED = 34, STOP = [0.03, 0.03, 0.04, 0.06, 0.12]
/** Which taps a motion plays: [tap 0..4, second it starts]. */
const PLAN = { Pathfinder_Finisher: [[4, 0]], Pathfinder_Combo: START.map((t, i) => [i, t]), ...Object.fromEntries([0, 1, 2, 3].map((i) => ['Pathfinder_Tap' + (i + 1), [[i, 0]]])) }

export function finisherFx(M, scene) {
  const root = new THREE.Group(); root.visible = false; scene.add(root)
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const mesh = (geo, mat, into = root) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; into.add(o); return o }
  const core = glow(0xeaffff), halo = glow(0x35d6ff, 0.45)
  const arrowOf = () => { const a = new THREE.Group(); root.add(a); for (const [r, m] of [[0.011, core], [0.038, halo]]) { mesh(new THREE.CylinderGeometry(r, r * 0.3, 0.95, 8), m, a).position.y = 0.48; mesh(new THREE.ConeGeometry(r * 3.2, 0.22, 8), m, a).position.y = 1.05 } return a }
  const orb = mesh(new THREE.SphereGeometry(1, 20, 14), glow(0x6fe4ff, 0.6))
  const enemy = new THREE.Group(), body = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0x8a3b42, roughness: 0.7 }); root.add(enemy); enemy.add(body)
  mesh(new THREE.CapsuleGeometry(0.19, 0.5, 6, 14), skin, body).position.y = 0.28; mesh(new THREE.SphereGeometry(0.14, 16, 12), skin, body).position.y = 0.82
  for (const x of [-0.11, 0.11]) mesh(new THREE.CapsuleGeometry(0.075, 0.68, 4, 10), skin, body).position.set(x, -0.46, 0)
  for (const x of [-0.27, 0.27]) { const a = mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 10), skin, body); a.position.set(x, 0.3, 0); a.rotation.z = x * 0.6 }
  body.traverse((o) => { o.castShadow = true })
  const flash = mesh(new THREE.SphereGeometry(1, 24, 16), glow(0xbff6ff)), ring = mesh(new THREE.RingGeometry(0.82, 1, 48), glow(0x5fdcff)); ring.rotation.x = -Math.PI / 2
  const shards = Array.from({ length: 26 }, (_, i) => { const o = mesh(new THREE.ConeGeometry(0.035, 0.3, 4), glow(i % 3 ? 0x6fe4ff : 0xffffff)), y = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996, r = Math.sqrt(1 - y * y); o.userData.dir = V(Math.cos(a) * r, y * 0.8 + 0.2, Math.sin(a) * r).normalize(); o.userData.speed = 2.6 + (i * 7 % 5) * 0.5; return o })
  const spark = Array.from({ length: 4 }, () => mesh(new THREE.OctahedronGeometry(1, 0), glow(0xcffaff)))
  const swirl = [0, 1, 2].map((i) => mesh(new THREE.TorusGeometry(0.75 + i * 0.18, 0.012, 6, 48, Math.PI * 1.2), glow(0x6fe4ff, 0.7)))
  const salto = mesh(new THREE.TorusGeometry(0.95, 0.025, 6, 48, Math.PI * 1.3), glow(0x8fe9ff, 0.7))
  const list = SHOTS.flatMap((s, tap) => s.map(([t, turn, size]) => ({ tap, t, turn, size, arrow: arrowOf(), from: V(), dir: V(), got: false }))), target = V(...LOOK_AT), hips = () => M.bones.Hips.getWorldPosition(V())
  let was = -1, last = ''
  const plan = (name) => PLAN[name], when = (name) => { const out = []; for (const [tap, at] of plan(name) || []) for (const s of list) if (s.tap === tap) out.push({ s, rel: at + s.t }); return out }
  const hitAt = (o) => o.rel + (o.s.got ? o.s.from.distanceTo(target) / SPEED : 0.12)
  return {
    /** How fast the motion may run now: slow while the big arrow is charged, almost still for a moment at a blow. */
    rate: (name, t) => { if (!plan(name)) return 1; for (const [tap, at] of plan(name)) if (tap === 4 && t > at + 0.34 && t < at + 0.48) return 0.45; for (const o of when(name)) { const u = t - hitAt(o), hold = STOP[o.s.tap]; if (u >= 0 && u < hold * 0.15) return 0.15 } return 1 },
    /** Offset of the camera. */
    shake: (name, t) => { const out = V(); for (const o of when(name)) { const u = t - hitAt(o), big = o.s.tap === 4, T = big ? 0.3 : 0.1; if (u < 0 || u > T) continue; const k = (big ? 0.08 : o.s.tap === 3 ? 0.03 : 0.012) * (1 - u / T) ** 2; out.x += Math.sin(u * 170) * k; out.y += Math.sin(u * 131 + 1) * k } return out },
    update(name, t) { root.visible = !!plan(name); if (!root.visible) return; M.hero.updateMatrixWorld(true); if (name !== last || t < was - 0.001) for (const s of list) s.got = false; last = name; was = t
      for (const s of list) s.arrow.visible = false; for (const o of [orb, flash, ring, salto, ...shards, ...spark, ...swirl]) o.visible = false
      const enemyAt = V(target.x, 0.93, target.z); let flinch = 0, white = 0, thrown = 0, nSpark = 0
      for (const [tap, at] of plan(name)) { const u = t - at
        if (tap === 2 && u > 0.02 && u < 0.4) swirl.forEach((o, i) => { o.visible = true; o.position.copy(hips()); o.position.y += -0.35 + i * 0.35; o.rotation.set(-Math.PI / 2 + 0.12 * (i - 1), 0, u * 24 + i * 2); o.material.opacity = 0.75 * (1 - ss(u, 0.22, 0.4)) })
        if (tap === 3 && u > 0.1 && u < 0.6) { salto.visible = true; salto.position.copy(hips()); salto.rotation.set(0, Math.PI / 2, u * 17); salto.material.opacity = 0.7 * (1 - ss(u, 0.45, 0.6)) }
        if (tap === 4 && u > 0.2 && u < 0.5) { const c = ss(u, 0.2, 0.48), nock = M.bones.RightHand.getWorldPosition(V()), grip = M.bones.LeftHand.getWorldPosition(V()), dir = grip.clone().sub(nock).normalize(), a = list.find((s) => s.tap === 4).arrow; a.visible = true; a.quaternion.setFromUnitVectors(UP, dir); a.position.copy(nock); a.scale.set(0.6 + 1.6 * c, 0.9 + 0.3 * c, 0.6 + 1.6 * c); orb.visible = true; orb.position.copy(grip).addScaledVector(dir, 0.14); orb.scale.setScalar((0.03 + 0.11 * c) * (1 + 0.15 * Math.sin(u * 90))) } }
      for (const o of when(name)) { const s = o.s, u = t - o.rel; if (u < 0) continue
        if (!s.got) { s.from.copy(M.bones.RightHand.getWorldPosition(V())); s.dir.copy(target).sub(s.from).normalize().applyAxisAngle(UP, THREE.MathUtils.degToRad(s.turn)); s.got = true }
        const far = s.from.distanceTo(target), head = u * SPEED, long = 0.9 + 0.35 * s.size
        if (head < far) { s.arrow.visible = true; s.arrow.quaternion.setFromUnitVectors(UP, s.dir); s.arrow.position.copy(s.from).addScaledVector(s.dir, Math.max(0, head - long)); s.arrow.scale.set(s.size, long * Math.min(1, head / long + 0.3), s.size); continue }
        const v = t - hitAt(o)
        if (s.tap === 4) { thrown = Math.max(thrown, v); if (v < 0.2) { flash.visible = true; flash.position.copy(target); flash.scale.setScalar(0.18 + 0.55 * ss(v, 0, 0.14)); flash.material.opacity = 1 - v / 0.2 } if (v < 0.35) { ring.visible = true; ring.position.set(target.x, 0.02, target.z); ring.scale.setScalar(0.2 + 0.85 * ss(v, 0, 0.35)); ring.material.opacity = 0.9 * (1 - v / 0.35) }
          for (const d of shards) if (v < 0.34) { d.visible = true; d.position.copy(target).addScaledVector(d.userData.dir, d.userData.speed * 1.5 * v * (1 - v)); d.position.y -= 3 * v * v; d.quaternion.setFromUnitVectors(UP, d.userData.dir); d.material.opacity = 1 - v / 0.34; d.scale.setScalar(1 - v * 1.6) } continue }
        if (v < 0.2) flinch = Math.max(flinch, Math.sin(Math.PI * v / 0.2) * (0.5 + 0.5 * s.size)); if (v < 0.05) white = 0.3
        if (v < 0.11 && nSpark < spark.length) { const d = spark[nSpark++]; d.visible = true; d.position.copy(target).addScaledVector(s.dir, -0.2); d.position.x += s.turn * 0.008; d.scale.setScalar((0.07 + v * 1.6) * s.size); d.material.opacity = 1 - v / 0.11; d.rotation.set(v * 20, v * 30, 0) } }
      // the enemy: flinches at the small arrows, is thrown by the finisher
      const k = clamp((thrown - 0.02) / 0.48, 0, 1), away = V(target.x - hips().x, 0, target.z - hips().z).normalize(), fly = 1 - (1 - k) ** 1.6
      enemy.position.copy(enemyAt).addScaledVector(away, 0.09 * flinch + 2 * fly); enemy.position.y = 0.93 * (1 - ss(k, 0.45, 1)) + 0.2 * ss(k, 0.45, 1) + 0.55 * Math.sin(Math.PI * k) * (1 - k * 0.3); enemy.rotation.y = Math.atan2(away.x, away.z); body.rotation.x = Math.PI / 2 * ss(k, 0, 0.85) + 0.16 * flinch; skin.emissive.setScalar(thrown > 0 && thrown < 0.07 ? 0.35 : white) },
  }
}
