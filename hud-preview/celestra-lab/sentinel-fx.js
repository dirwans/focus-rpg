/* Effects of the Sentinel's five taps: crescents behind the blade, golden light behind the shield, needles at a hit, broken ground and waves of the finisher, a stand-in enemy that is driven back hit by hit, short freezes and shakes.
 * Everything follows the time of the motion, so it repeats and slows down with it. Same face as finisher-fx.js. */
import * as THREE from 'three'
import { IMPACT, LIGHT, AEGIS, second, range, glow } from '../../src/chars/celestra/sentinel-combo.js'
import { trail, burst, wave, cracks } from './trails.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp
const STOP = [[0.03], [0.035], [0.07], [0.05], [0.09, 0.1]], AHEAD = [1.0, 0.85, 1.0, 0.9, 1.0] // hitstop; how far in front of her the enemy stands at each blow

export function sentinelFx(M, scene, held) {
  const root = new THREE.Group(); root.visible = false; scene.add(root)
  const mesh = (geo, mat, into = root) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; into.add(o); return o }
  // the floor of the page is small; the chase needs a longer one
  const lane = new THREE.GridHelper(12, 48, 0x47536f, 0x2d364c); lane.material.transparent = true; lane.material.opacity = 0.5; lane.position.y = -0.002; root.add(lane)
  const blade = trail({ colors: [0xf2fcff, 0x6fc4ff, 0x1c4fa8], life: 0.21 }), aegis = trail({ colors: [0xfff2cf, 0xffb347, 0x9a3c10], life: 0.15, power: 0.8 }); root.add(blade.mesh, aegis.mesh)
  const enemy = new THREE.Group(), body = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0x8a3b42, roughness: 0.7 }); root.add(enemy); enemy.add(body)
  mesh(new THREE.CapsuleGeometry(0.19, 0.5, 6, 14), skin, body).position.y = 0.28; mesh(new THREE.SphereGeometry(0.14, 16, 12), skin, body).position.y = 0.82
  for (const x of [-0.11, 0.11]) mesh(new THREE.CapsuleGeometry(0.075, 0.68, 4, 10), skin, body).position.set(x, -0.46, 0)
  for (const x of [-0.27, 0.27]) { const a = mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 10), skin, body); a.position.set(x, 0.3, 0); a.rotation.z = x * 0.6 }
  body.traverse((o) => { o.castShadow = true })
  const star = burst(), stars = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); root.add(s); return s })
  const flat = (map, blending, y) => { const o = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, transparent: true, blending, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.y = y; return o }
  const ring = wave(), rings = [0, 1].map((i) => { const o = flat(ring, THREE.AdditiveBlending, 0.03 + i * 0.012); o.material.color.set(i ? 0x9fd8ff : 0xffc878); return o }), dark = flat(cracks(false), THREE.NormalBlending, 0.008), ember = flat(cracks(true), THREE.AdditiveBlending, 0.012)
  const push = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ring, color: 0xffc878, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })) // the wave of the shield bash stands upright
  // sparks fly off in arcs, long along their way
  const S = 60, sparkGeo = new THREE.BufferGeometry(), sp = new Float32Array(S * 6), sc = new Float32Array(S * 6); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3)); const sparks = new THREE.LineSegments(sparkGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; root.add(sparks)
  const r = (i) => { const v = Math.sin(i * 12.9898 + 78.2) * 43758.5; return v - Math.floor(v) }
  const stones = Array.from({ length: 22 }, (_, i) => mesh(new THREE.DodecahedronGeometry(0.018 + 0.04 * r(i) ** 2), new THREE.MeshStandardMaterial({ color: 0x4a5064, roughness: 0.95, flatShading: true }))), dust = [0, 1, 2, 3, 4, 5].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, color: 0x8d95ab })); s.material.map = puff(); s.material.rotation = i * 1.3; root.add(s); return s })
  function puff() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 18; i++) { const px = 64 + (r(i) - 0.5) * 60, py = 64 + (r(i + 40) - 0.5) * 60, g = x.createRadialGradient(px, py, 0, px, py, 30); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128) } return new THREE.CanvasTexture(c) }
  let was = -1, last = ''; const at = new Map()
  const mine = (name) => second(name, 0) !== null, seen = {}
  // the blows of a motion: when, and where the enemy stands then (read from the way of her hips)
  const blows = (name) => !mine(name) ? [] : seen[name] ||= (() => { const [a, b] = range(name), way = M.bake(name).tracks.find((k) => k.name === 'Hips.position').createInterpolant(); return IMPACT.flatMap((l, tap) => l.map((t, k) => ({ tap, k, t: t - a, id: tap * 2 + k }))).filter((h) => h.t >= 0 && h.t < b - a).map((h) => ({ ...h, z: way.evaluate(h.t)[2] + AHEAD[h.tap] })) })()
  return {
    rate: (name, t) => { for (const b of blows(name)) { const u = t - b.t, hold = STOP[b.tap][b.k]; if (u >= 0 && u < hold * 0.12) return 0.12 } return 1 },
    shake: (name, t) => { const out = V(); for (const b of blows(name)) { const u = t - b.t, big = b.tap === 4, T = big ? 0.32 : 0.12; if (u < 0 || u > T) continue; const k = (big ? 0.05 : b.tap === 2 ? 0.028 : 0.009) * (1 - u / T) ** 2; out.x += Math.sin(u * 120) * k * 0.5; out.y += Math.sin(u * 95 + 1) * k } return out },
    /** How far the view has to move along so that she stays in the picture. */
    follow: (name) => mine(name) ? M.bones.Hips.getWorldPosition(V()).z : 0,
    update(name, t) { root.visible = !!mine(name); if (!root.visible) { last = ''; blade.clear(); aegis.clear(); return } M.hero.updateMatrixWorld(true); if (name !== last || t < was - 0.001) { blade.clear(); aegis.clear(); at.clear() } last = name; was = t
      lane.position.z = Math.round(M.bones.Hips.getWorldPosition(V()).z * 4) / 4
      blade.update(held.sword(), t, glow(LIGHT, second(name, t))); aegis.update(held.rim(), t, glow(AEGIS, second(name, t)))
      for (const o of [dark, ember, push, ...rings, ...stars, ...stones, ...dust]) o.visible = false
      // the enemy stands where the next blow will land and is driven on by each one
      const list = blows(name); let z = list[0].z, flinch = 0, white = 0, fly = 0, n = 0, star1 = 0
      list.forEach((b, i) => { const u = t - b.t; if (u < 0) return; const next = list[i + 1], to = next ? next.z : z + 1.5; z += (to - z) * ss(u, 0.02, next ? Math.max(0.1, Math.min(0.28, next.t - b.t - 0.02)) : 0.45)
        const slam = b.tap === 4, bash = b.tap === 2, big = bash || slam
        if (u < 0.2) flinch = Math.max(flinch, Math.sin(Math.PI * u / 0.2) * [0.5, 0.6, 1, 0.8, 1][b.tap]); if (u < 0.04) white = 0.04; if (slam && b.k) fly = u
        if (!at.has(b.id)) at.set(b.id, bash ? held.point() || V(0, 1.15, b.z) : slam ? (b.k ? held.sword()?.[1].clone().setY(0.05) : held.point()?.setY(0.05)) || V(0, 0.05, b.z - 0.4) : V(0, [1.12, 1.35, 0, 1.2][b.tap], b.z - 0.17))
        const p = at.get(b.id)
        if (u < 0.16 && star1 < 3) { const s = stars[star1++]; s.visible = true; s.position.copy(p); s.scale.setScalar((big ? 1.5 : 0.85) * (0.55 + 0.45 * ss(u, 0, 0.05))); s.material.rotation = b.id * 1.7; s.material.color.set(bash || (slam && !b.k) ? 0xffd089 : 0xa9dcff).multiplyScalar((1 - u / 0.16) ** 1.5 * 0.9) }
        const T = big ? 0.42 : 0.24, many = big ? 26 : 12; if (u < T) for (let k = 0; k < many && n < S; k++, n++) { const q = k + b.id * 31, a = r(q) * 6.283, up = slam ? 0.5 + r(q + 7) : (r(q + 7) - 0.35) * 1.3, v = (big ? 4.6 : 3.2) * (0.35 + 0.65 * r(q + 3)), d = V(Math.cos(a) * 0.8, up, Math.sin(a) * 0.8 + (slam ? 0 : 0.6)).normalize(), f = (w) => p.clone().addScaledVector(d, v * w * (1 - w * 0.9)).add(V(0, -3.2 * w * w, 0)); const h = f(u), l = f(Math.max(0, u - 0.03)); if (h.y < 0.01) h.y = l.y = 0.01; h.toArray(sp, n * 6); l.toArray(sp, n * 6 + 3); const c = (1 - u / T) * (0.4 + 0.6 * r(q + 11)), C = bash || (slam && !b.k) ? [1, 0.72, 0.35] : [0.62, 0.88, 1]; sc.set([...C.map((x) => x * c), ...C.map((x) => x * c * 0.1)], n * 6) }
        if (bash && u < 0.3) { push.visible = true; push.position.copy(p).add(V(0, 0, 0.1 + u * 1.4)); push.scale.setScalar(0.12 + 0.62 * (1 - (1 - u / 0.3) ** 2.4)); push.material.opacity = 0.75 * (1 - u / 0.3) ** 1.4 }
        if (slam) { const e = 1 - (1 - clamp(u / 0.55, 0, 1)) ** 3, w = rings[b.k]; if (u < 0.55) { w.visible = true; w.position.x = p.x; w.position.z = p.z; w.scale.setScalar(0.15 + (b.k ? 2.5 : 1.5) * e); w.material.opacity = 0.85 * (1 - u / 0.55) ** 1.3 }
          if (!b.k) { dark.visible = ember.visible = true; for (const o of [dark, ember]) { o.position.x = p.x; o.position.z = p.z } const second = t - list.at(-1).t, grow = 0.75 * (1 - (1 - clamp(u / 0.1, 0, 1)) ** 3) + 0.55 * ss(second, 0, 0.09); dark.scale.setScalar(Math.max(0.01, grow)); ember.scale.copy(dark.scale); ember.material.opacity = 0.9 * (1 - ss(second, 0.02, 0.5)); dark.material.opacity = 0.85 }
          stones.forEach((s, k) => { if ((k % 2) !== b.k && k > 5) return; const w = u - r(k + 5) * 0.03; if (w < 0 || w > 0.75) return; const a = r(k + 9) * 6.283, v = 0.6 + 1.7 * r(k + 13); s.visible = true; s.position.set(p.x + Math.cos(a) * (0.1 + v * w), Math.max(0.015, (1.6 + 1.9 * r(k + 17)) * w - 4.9 * w * w), p.z + Math.sin(a) * (0.1 + v * w)); s.rotation.set(w * 11 + k, w * 7, 0); s.scale.setScalar(1 - ss(w, 0.5, 0.75)) })
          dust.forEach((s, k) => { if (k % 2 !== b.k || u > 0.7) return; const a = k * 1.05 + b.k, e = 1 - (1 - u / 0.7) ** 3; s.visible = true; s.position.set(p.x + Math.cos(a) * 0.8 * e, 0.1 + 0.22 * e, p.z + Math.sin(a) * 0.8 * e); s.scale.setScalar(0.4 + 1.1 * e); s.material.opacity = 0.42 * (1 - u / 0.7) }) } })
      sparkGeo.setDrawRange(0, n * 2); sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true
      const k = clamp(fly / 0.5, 0, 1)
      enemy.position.set(0, 0.93 * (1 - ss(k, 0.45, 1)) + 0.2 * ss(k, 0.45, 1) + 0.6 * Math.sin(Math.PI * k) * (1 - k * 0.3), z + 0.1 * flinch); enemy.rotation.y = Math.PI; body.rotation.x = -(Math.PI / 2 * ss(k, 0, 0.85) + 0.2 * flinch); skin.emissive.setScalar(white) },
  }
}
