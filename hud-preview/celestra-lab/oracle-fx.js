/* Effects of the Summoner's five taps: bolts that leave the tip of the staff and fly to a far stand-in enemy, a magic circle over the raised staff and the blast of the finisher.
 * Everything follows the time of the motion, so it repeats and slows down with it. Same face as sentinel-fx.js. */
import * as THREE from 'three'
import { SHOTS, BLAST, CIRCLE, SPIN, second, range } from '../../src/chars/celestra/oracle-combo.js'
import { burst, wave } from './trails.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp
const FAR = 3.6, FLY = { bolt: 0.2, arc: 0.24, small: 0.22, pierce: 0.13 }, SIZE = { bolt: 0.34, arc: 0.36, small: 0.24, pierce: 0.42 }

export function oracleFx(M, scene, staff) {
  const root = new THREE.Group(); root.visible = false; scene.add(root)
  const star = burst(), ring = wave()
  const glowMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
  const sprites = (n, map) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; root.add(s); return s })
  const balls = sprites(90, glowMap), flashes = sprites(12, star)
  const flat = () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ring, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); o.visible = false; o.frustumCulled = false; root.add(o); return o }
  const rings = [flat(), flat()], circles = [flat(), flat()], hits = [flat(), flat(), flat()]
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.46, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x8f6cff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); column.visible = false; root.add(column)
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a3b42, roughness: 0.7 }), enemy = new THREE.Group(); root.add(enemy)
  const part = (geo, x, y) => { const o = new THREE.Mesh(geo, skin); o.position.set(x, y, 0); o.castShadow = true; enemy.add(o) }
  part(new THREE.CapsuleGeometry(0.19, 0.5, 6, 14), 0, 1.21); part(new THREE.SphereGeometry(0.14, 16, 12), 0, 1.75); for (const x of [-0.11, 0.11]) part(new THREE.CapsuleGeometry(0.075, 0.68, 4, 10), x, 0.47)
  const from = new Map(); let was = -1, last = ''
  const mine = (name) => second(name, 0) !== null
  const tipAt = () => staff()?.tip() || M.bones.RightHand.getWorldPosition(V())
  return {
    rate: (name, t) => { const s = second(name, t); return s !== null && s >= BLAST && s < BLAST + 0.012 ? 0.15 : 1 },
    shake: (name, t) => { const s = second(name, t), out = V(); if (s === null) return out; const u = s - BLAST; if (u < 0 || u > 0.34) return out; const k = 0.045 * (1 - u / 0.34) ** 2; out.x = Math.sin(u * 120) * k * 0.5; out.y = Math.sin(u * 95 + 1) * k; return out },
    update(name, t) {
      root.visible = mine(name); const w = staff(); if (!root.visible) { w?.spin(0); last = ''; return }
      const s = second(name, t), start = range(name)[0]; if (name !== last || t < was - 0.001) from.clear(); last = name; was = t
      w?.spin(Math.PI * 2 * ss(s, SPIN[0], SPIN[1])); M.hero.updateMatrixWorld(true)
      for (const o of [...balls, ...flashes, ...rings, ...circles, ...hits, column]) o.visible = false
      let b = 0, f = 0, h = 0, flinch = 0, white = 0
      const ball = (p, size, color, k) => { const o = balls[b++]; if (!o) return; o.visible = true; o.position.copy(p); o.scale.setScalar(size); o.material.color.set(color).multiplyScalar(k) }
      const flash = (p, size, color, k, turn) => { const o = flashes[f++]; if (!o) return; o.visible = true; o.position.copy(p); o.scale.setScalar(size); o.material.color.set(color).multiplyScalar(k); o.material.rotation = turn }
      SHOTS.forEach(([at, kind, aside], i) => { const u = s - at; if (at < start || u < 0 || u > 0.7) return
        if (!from.has(i)) from.set(i, tipAt())
        const a = from.get(i), z = V(aside, 1.2 + (i % 3 - 1) * 0.08, FAR), T = FLY[kind], c = a.clone().lerp(z, 0.45); c.y += kind === 'arc' ? 1.0 : 0.02; c.x += aside * 0.6
        const way = (k) => a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(z, k * k)
        if (u < 0.1) flash(a, 0.5 * (1 - u / 0.1) + 0.2, 0xc9b4ff, 1 - u / 0.1, i)
        const long = kind === 'pierce' ? 14 : 9; for (let j = 0; j < long; j++) { const k = u / T - j * (kind === 'pierce' ? 0.06 : 0.045); if (k < 0 || k > 1) continue; ball(way(k), SIZE[kind] * (1 - j / long * 0.75), j ? 0x7f5cff : 0xf2ecff, 1 - j / long * 0.8) }
        const v = u - T; if (v >= 0 && v < 0.24) { flash(z, (kind === 'pierce' ? 1.3 : 0.8) * (0.5 + 0.5 * ss(v, 0, 0.05)), 0xb49aff, (1 - v / 0.24) ** 1.5, i * 1.7); const o = hits[h++ % 3]; o.visible = true; o.position.copy(z); o.scale.setScalar(0.1 + 0.5 * ss(v, 0, 0.2)); o.material.opacity = 0.7 * (1 - v / 0.24); o.material.color.set(0x9f7cff); if (v < 0.14) flinch = Math.max(flinch, Math.sin(Math.PI * v / 0.14)); if (v < 0.035) white = 0.05 }
      })
      // the circle over the raised staff, gathering light
      const open = ss(s, CIRCLE[0], CIRCLE[0] + 0.22) * (1 - ss(s, CIRCLE[1] - 0.18, CIRCLE[1]))
      if (open > 0.01) { const tip = tipAt(); circles.forEach((o, i) => { o.visible = true; o.position.copy(tip).add(V(0, 0.1 + i * 0.12, 0)); o.rotation.set(-Math.PI / 2, 0, (i ? -1 : 1) * s * 5); o.scale.setScalar((0.55 - i * 0.2) * open); o.material.opacity = open; o.material.color.set(i ? 0xd8c8ff : 0x8f6cff) }); ball(tip, 0.3 + 0.35 * ss(s, CIRCLE[0], BLAST), 0xd8c8ff, open); for (let j = 0; j < 8 && s < BLAST; j++) { const a = j * 0.785 + s * 7, d = 0.55 * (1 - ((s * 3 + j / 8) % 1)); ball(tip.clone().add(V(Math.cos(a) * d, Math.sin(a * 1.7) * d * 0.6, Math.sin(a) * d)), 0.07, 0xc9b4ff, open) } }
      // the blast, far away where the enemy stands
      const u = s - BLAST, z = V(0, 1.15, FAR)
      if (u >= 0 && u < 0.68) { const k = 1 - u / 0.68, e = 1 - (1 - clamp(u / 0.4, 0, 1)) ** 3
        flash(z, 1.2 + 2.6 * e, 0xd8c8ff, k ** 1.6, 0.4); flash(z, 0.8 + 1.8 * e, 0x8f6cff, k, 1.9); ball(z, 0.6 + 1.9 * e, 0x9f7cff, k ** 1.2)
        rings.forEach((o, i) => { o.visible = true; o.position.set(0, i ? 1.15 : 0.03, FAR); o.rotation.set(i ? 0 : -Math.PI / 2, 0, i * 1.3); o.scale.setScalar(0.2 + (i ? 1.2 : 1.9) * e); o.material.opacity = 0.95 * k ** 1.3; o.material.color.set(i ? 0xf0e8ff : 0x8f6cff) })
        column.visible = true; column.position.set(0, 1.6, FAR); column.scale.set(0.4 + e, 1, 0.4 + e); column.material.opacity = 0.42 * k ** 2
        for (let j = 0; j < 22; j++) { const a = j * 2.4, v = 1.3 + (j % 5) * 0.45; ball(z.clone().add(V(Math.cos(a) * v * e, (j % 7 - 2) * 0.28 * e - u * u * 1.6, Math.sin(a) * v * e * 0.6)), 0.1, 0xc9b4ff, k) }
        flinch = Math.max(flinch, Math.sin(Math.PI * clamp(u / 0.5, 0, 1)) * 1.6); if (u < 0.08) white = 0.12 }
      enemy.position.set(0, 0, FAR + 0.12 * flinch); enemy.rotation.x = 0.16 * flinch; skin.emissive.setScalar(white)
    },
  }
}
