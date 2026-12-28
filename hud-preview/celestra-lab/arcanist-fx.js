/* The Arcanist's rings (stand-ins until the gear exists) and their effects: they sit on her forearms, fly to a far stand-in enemy and come home; for the finisher all six make a halo over her and go at once.
 * Everything follows the time of the motion. Same face as oracle-fx.js. */
import * as THREE from 'three'
import { SHOTS, HALO, RELEASE, BLAST, HOME, second, range } from './arcanist-combo.js'
import { burst, wave } from './trails.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, Z = V(0, 0, 1)
const FAR = 3.6, FLY = { straight: 0.2, arc: 0.28, fan: 0.24, pierce: 0.16 }, BACK = 0.3

export function arcanistFx(M, scene) {
  const rings = new THREE.Group(), root = new THREE.Group(); rings.visible = root.visible = false; scene.add(rings, root)
  const star = burst(), ringMap = wave()
  const glowMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
  const geo = new THREE.TorusGeometry(1, 0.13, 10, 40), mat = new THREE.MeshStandardMaterial({ color: 0xe8c27a, metalness: 0.7, roughness: 0.3, emissive: 0xb06a18, emissiveIntensity: 0.9 })
  const six = []; for (const side of ['R', 'L']) for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; rings.add(o); six.push({ o, side, i }) }
  const sprites = (n, map) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; root.add(s); return s })
  const balls = sprites(110, glowMap), flashes = sprites(14, star)
  const flat = () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ringMap, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); o.visible = false; o.frustumCulled = false; root.add(o); return o }
  const waves = [flat(), flat()], hits = [flat(), flat(), flat(), flat()]
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.46, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); column.visible = false; root.add(column)
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a3b42, roughness: 0.7 }), enemy = new THREE.Group(); root.add(enemy)
  const part = (g, x, y) => { const o = new THREE.Mesh(g, skin); o.position.set(x, y, 0); o.castShadow = true; enemy.add(o) }
  part(new THREE.CapsuleGeometry(0.19, 0.5, 6, 14), 0, 1.21); part(new THREE.SphereGeometry(0.14, 16, 12), 0, 1.75); for (const x of [-0.11, 0.11]) part(new THREE.CapsuleGeometry(0.075, 0.68, 4, 10), x, 0.47)
  const from = new Map(); let was = -1, last = ''
  // where a ring sits: round the forearm, from near the elbow to the wrist
  const home = (r) => { const s = r.side === 'R' ? 'Right' : 'Left', a = M.bones[s + 'ForeArm'].getWorldPosition(V()), b = M.bones[s + 'Hand'].getWorldPosition(V()), d = b.clone().sub(a).normalize(); return { p: a.lerp(b, 0.42 + r.i * 0.24), q: new THREE.Quaternion().setFromUnitVectors(Z, d), s: 0.05 - r.i * 0.004 } }
  return {
    rate: (name, t) => { const s = second(name, t); return s !== null && s >= BLAST && s < BLAST + 0.012 ? 0.15 : 1 },
    shake: (name, t) => { const s = second(name, t), out = V(); if (s === null) return out; const u = s - BLAST; if (u < 0 || u > 0.34) return out; const k = 0.045 * (1 - u / 0.34) ** 2; out.x = Math.sin(u * 120) * k * 0.5; out.y = Math.sin(u * 95 + 1) * k; return out },
    update(name, t) {
      rings.visible = name.startsWith('Arcanist_'); root.visible = second(name, 0) !== null; if (!rings.visible) { last = ''; return }
      M.hero.updateMatrixWorld(true)
      const s = second(name, t); if (name !== last || (s !== null && t < was - 0.001)) from.clear(); last = name; was = t
      for (const o of [...balls, ...flashes, ...waves, ...hits, column]) o.visible = false
      let b = 0, f = 0, h = 0, flinch = 0, white = 0
      const ball = (p, size, color, k) => { const o = balls[b++]; if (!o) return; o.visible = true; o.position.copy(p); o.scale.setScalar(size); o.material.color.set(color).multiplyScalar(k) }
      const flash = (p, size, color, k, turn) => { const o = flashes[f++]; if (!o) return; o.visible = true; o.position.copy(p); o.scale.setScalar(size); o.material.color.set(color).multiplyScalar(k); o.material.rotation = turn }
      const centre = M.bones.Head.getWorldPosition(V()).add(V(0, 0.62, 0.42))
      six.forEach((r, n) => { const at = home(r); let p = at.p, q = at.q, size = at.s
        if (s !== null) {
          SHOTS.forEach(([go, side, i, way, aside], k) => { const u = s - go, T = FLY[way]; if (side !== r.side || i !== r.i || go < range(name)[0] || u < 0 || u > T + 0.06 + BACK) return
            if (!from.has(k)) from.set(k, at.p.clone())
            const a = from.get(k), z = V(aside, 1.22, FAR), c = a.clone().lerp(z, 0.45); c.x += way === 'arc' ? (side === 'L' ? 1.3 : -1.3) : aside * 0.5; c.y += way === 'arc' ? 0.6 : 0.02
            const path = (x) => a.clone().multiplyScalar((1 - x) ** 2).addScaledVector(c, 2 * x * (1 - x)).addScaledVector(z, x * x)
            const out = clamp(u / T, 0, 1), back = ss(u, T + 0.06, T + 0.06 + BACK)
            p = back > 0 ? z.clone().lerp(at.p, back) : path(out); if (back > 0) p.y += Math.sin(Math.PI * back) * 0.35
            const open = ss(u, 0, 0.08) * (1 - ss(back, 0.7, 1)); size = at.s + (0.13 - at.s) * open; q = at.q.clone().slerp(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.sin(u * 22) * 0.35), open)
            if (u < T) for (let j = 1; j < 7; j++) { const x = u / T - j * 0.05; if (x > 0) ball(path(x), 0.2 * (1 - j / 8), 0xffb347, 0.8 * (1 - j / 7)) }
            const v = u - T; if (v >= 0 && v < 0.24) { flash(z, 0.9 * (0.5 + 0.5 * ss(v, 0, 0.05)), 0xffd089, (1 - v / 0.24) ** 1.5, k * 1.7); const o = hits[h++ % 4]; o.visible = true; o.position.copy(z); o.scale.setScalar(0.1 + 0.45 * ss(v, 0, 0.2)); o.material.opacity = 0.7 * (1 - v / 0.24); o.material.color.set(0xffb347); if (v < 0.14) flinch = Math.max(flinch, Math.sin(Math.PI * v / 0.14)); if (v < 0.035) white = 0.05 }
          })
          // the halo, the throw and the way home
          const up = ss(s, HALO[0], HALO[1]), go = ss(s, RELEASE, BLAST), back = ss(s, HOME[0], HOME[1])
          if (up > 0 && back < 1) { const a = n / 6 * Math.PI * 2 + s * 4.5, halo = centre.clone().add(V(Math.cos(a) * 0.42, Math.sin(a) * 0.3, 0)), aim = V(Math.cos(a) * 0.3, 1.25 + Math.sin(a) * 0.3, FAR)
            p = at.p.clone().lerp(halo, up).lerp(aim, go).lerp(at.p, back)
            const wide = Math.sin(Math.PI * up) * (1 - go); p.z += 0.75 * wide; p.x += (r.side === 'L' ? 0.45 : -0.45) * wide // up to the halo round the front, not through her
            if (back > 0) p.y += Math.sin(Math.PI * back) * 0.4
            const open = up * (1 - ss(back, 0.6, 1)); size = at.s + (0.11 + 0.05 * go - at.s) * open; q = at.q.clone().slerp(new THREE.Quaternion(), open); ball(p, 0.3 * open, 0xffc878, 0.5 * open) }
        }
        r.o.position.copy(p); r.o.quaternion.copy(q); r.o.scale.setScalar(size) })
      if (s === null) return
      const gather = ss(s, HALO[1] - 0.2, RELEASE) * (s < RELEASE ? 1 : 0); if (gather > 0) ball(centre, 0.25 + 0.5 * gather, 0xfff0d0, gather * 0.9)
      const u = s - BLAST, z = V(0, 1.2, FAR)
      if (u >= 0 && u < 0.68) { const k = 1 - u / 0.68, e = 1 - (1 - clamp(u / 0.4, 0, 1)) ** 3
        flash(z, 1.2 + 2.6 * e, 0xfff0d0, k ** 1.6, 0.4); flash(z, 0.8 + 1.8 * e, 0xffb347, k, 1.9); ball(z, 0.6 + 1.9 * e, 0xffa23c, k ** 1.2)
        waves.forEach((o, i) => { o.visible = true; o.position.set(0, i ? 1.2 : 0.03, FAR); o.rotation.set(i ? 0 : -Math.PI / 2, 0, i * 1.3); o.scale.setScalar(0.2 + (i ? 1.2 : 1.9) * e); o.material.opacity = 0.95 * k ** 1.3; o.material.color.set(i ? 0xfff0d0 : 0xffa23c) })
        column.visible = true; column.position.set(0, 1.6, FAR); column.scale.set(0.4 + e, 1, 0.4 + e); column.material.opacity = 0.35 * k ** 2
        for (let j = 0; j < 22; j++) { const a = j * 2.4, v = 1.3 + (j % 5) * 0.45; ball(z.clone().add(V(Math.cos(a) * v * e, (j % 7 - 2) * 0.28 * e - u * u * 1.6, Math.sin(a) * v * e * 0.6)), 0.1, 0xffd089, k) }
        flinch = Math.max(flinch, Math.sin(Math.PI * clamp(u / 0.5, 0, 1)) * 1.6); if (u < 0.08) white = 0.12 }
      enemy.position.set(0, 0, FAR + 0.12 * flinch); enemy.rotation.x = 0.16 * flinch; skin.emissive.setScalar(white)
    },
  }
}
