/* What the Twig Imp does to the ground: dust and torn leaves where the pounce lands, and its Culprit attack from
 * stage.js signature(): four roots in a line, 330 field px apart, 13 frames after each other, 70 frames after the mark
 * shows. markTick() and the draw list give the life of a root: up in 5 frames, held to 28, back down by 44.
 * Everything is a plain function of the field frame, so any moment can be shown again. */
import * as THREE from 'three'
import { U, clamp, smooth } from './field-motion.js'

export const ROOT = { n: 4, first: 330 * U, gap: 330 * U, r: 190 * U, T: 70, each: 13, life: 44, h: 330 * U }
export const burst = (i) => ROOT.T + i * ROOT.each

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const mat = (color, o) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, ...o })
function soft(inner, outer) { // round, soft-edged picture
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

/** One bent, tapering, thorny root: rings of 5 corners along a curve, moss on its upper side. */
export function rootShape(rnd, len, thick, lean, way, rows = 7, mossy = 0.42) {
  const P = [], C = [], I = [], bark = new THREE.Color(0x4a3020), dark = new THREE.Color(0x24150d), moss = new THREE.Color(0x6f8a2c), c = new THREE.Color()
  const at = (t) => new THREE.Vector3(Math.cos(way) * lean * t * t * len, t * len, Math.sin(way) * lean * t * t * len).add(new THREE.Vector3(Math.sin(t * 7 + way) * 0.06, 0, Math.cos(t * 6 + way) * 0.06).multiplyScalar(len * t))
  const ring = (o, r, t) => { const s = P.length / 3; for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * Math.PI, q = r * (0.8 + rnd() * 0.4); P.push(o.x + Math.cos(a) * q, o.y, o.z + Math.sin(a) * q); c.copy(k % 2 ? bark : dark); if (rnd() < mossy * (1 - t)) c.lerp(moss, 0.8); C.push(c.r, c.g, c.b) } return s }
  const join = (a, b) => { for (let k = 0; k < 5; k++) { const n = (k + 1) % 5; I.push(a + k, b + k, a + n, a + n, b + k, b + n) } }
  let was = null
  for (let i = 0; i <= rows; i++) { const t = i / rows, s = ring(at(t), thick * (1 - t) ** 0.8 + 0.004, t); if (was !== null) join(was, s); was = s }
  for (let i = 0; i < 5; i++) { // thorns
    const t = 0.25 + i * 0.14, o = at(t), a = rnd() * 6.28, d = new THREE.Vector3(Math.cos(a), 0.7, Math.sin(a)).multiplyScalar(thick * 2.1 * (1.1 - t)), s = P.length / 3, w = thick * 0.3
    for (const [x, y, z] of [[o.x, o.y - w, o.z], [o.x + w, o.y + w, o.z], [o.x, o.y + w, o.z + w], [o.x + d.x, o.y + d.y, o.z + d.z]]) { P.push(x, y, z); C.push(bark.r, bark.g, bark.b) }
    I.push(s, s + 1, s + 3, s + 1, s + 2, s + 3, s + 2, s, s + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I)
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat
}

export function makeFx() {
  const group = new THREE.Group(), rnd = seeded(2027)
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
  const puffMap = soft('rgba(122,100,70,.5)', 'rgba(122,100,70,0)'), glowMap = soft('rgba(90,220,110,.8)', 'rgba(20,120,50,0)')
  const leafGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0, 0.02, 0.022, 0.05, 0, 0, -0.05, 0, 0, 0.05, 0, 0, 0, 0.02, -0.022], 3))
  const sets = []
  const cloud = (dust, leaves, reach) => { // a burst of dust and leaves; show(q) with q = frames since it began
    const g = new THREE.Group(), bits = []
    for (let i = 0; i < dust + leaves; i++) {
      const leaf = i >= dust, a = rnd() * 6.28, v = 0.4 + rnd() * 0.6
      const o = leaf ? new THREE.Mesh(leafGeo, mat(rnd() < 0.5 ? 0x8fae3c : 0x5d7a2a, { side: THREE.DoubleSide })) : new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false }))
      g.add(o); bits.push({ o, leaf, x: Math.cos(a) * v * reach, z: Math.sin(a) * v * reach * 0.6, up: leaf ? 0.05 + rnd() * 0.035 : 0.15 + rnd() * 0.2, spin: rnd() * 6 })
    }
    group.add(g)
    return { g, show(q) {
      g.visible = q >= 0 && q < 42; if (!g.visible) return
      for (const b of bits) {
        const life = b.leaf ? 42 : 26, u = clamp(q / life, 0, 1), out = 1 - (1 - u) ** 3
        b.o.material.opacity = b.leaf ? 1 - smooth((u - 0.7) / 0.3) : (1 - u) * 0.9
        if (b.leaf) { b.o.position.set(b.x * out, Math.max(0.02, b.up * q - 0.0021 * q * q), b.z * out); b.o.rotation.set(b.spin + q * 0.21, b.spin * 2 + q * 0.16, q * 0.1) }
        else { b.o.position.set(b.x * out, 0.08 + b.up * out, b.z * out); b.o.scale.setScalar(0.16 + 0.32 * out) }
      }
    } }
  }
  const land = cloud(9, 7, 0.75)
  for (let i = 0; i < ROOT.n; i++) {
    const g = new THREE.Group(), stems = [], ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40), mat(0x7dffa0)), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mat(0x35c266))
    ring.rotation.x = disc.rotation.x = -Math.PI / 2; ring.position.y = 0.025; disc.position.y = 0.02
    for (let k = 0; k < 6; k++) {
      const way = k / 6 * 6.28 + rnd() * 0.7, big = k === 0
      const s = new THREE.Mesh(rootShape(rnd, ROOT.h * (big ? 1 : 0.5 + rnd() * 0.3), big ? 0.12 : 0.075, big ? 0.12 : 0.55, way), wood)
      s.position.set(big ? 0 : Math.cos(way) * 0.14, 0, big ? 0 : Math.sin(way) * 0.14); s.castShadow = true; stems.push({ s, late: big ? 0 : rnd() * 3, sway: rnd() * 6 }); g.add(s)
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.35
    const dirt = cloud(8, 8, 0.8); g.add(ring, disc, glow, dirt.g); g.position.x = -(ROOT.first + i * ROOT.gap); group.add(g)
    sets.push({ g, stems, ring, disc, glow, dirt })
  }
  /** name, field frame f, `strike` = frame the pounce lands (or null) */
  const show = (name, f, strike) => {
    land.show(strike == null ? -1 : f - strike.f); if (strike) land.g.position.x = strike.x
    sets.forEach((s, i) => {
      s.g.visible = name === 'roots'; if (!s.g.visible) return
      const q = f - burst(i), t = f - i * ROOT.each // t = the mark's own count, stage.js marks
      const seen = t > 0 && q < 0, k = clamp(t / ROOT.T, 0, 1)
      s.ring.visible = s.disc.visible = seen
      s.ring.scale.setScalar(ROOT.r); s.ring.material.opacity = 0.55 + 0.35 * Math.sin(t * 0.45); s.disc.scale.setScalar(ROOT.r * k); s.disc.material.opacity = 0.16 + 0.3 * k
      s.glow.visible = q >= 0 && q < 12; s.glow.material.opacity = 1 - q / 12; s.glow.scale.setScalar(0.8 + q * 0.12)
      s.dirt.show(q)
      for (const { s: o, late, sway } of s.stems) {
        const a = q - late, up = clamp(a / 5, 0, 1), over = a > 5 ? Math.exp(-(a - 5) / 5) * 0.16 * Math.cos((a - 5) * 0.8) : 0, down = clamp((q - 28) / 16, 0, 1)
        o.visible = a > 0 && q < ROOT.life; if (!o.visible) continue
        o.scale.set(0.7 + 0.3 * up, Math.max(0.01, (up + over) * (1 - down * down)), 0.7 + 0.3 * up)
        o.rotation.set(Math.sin(q * 0.17 + sway) * 0.05, 0, Math.cos(q * 0.14 + sway) * 0.05) // it writhes while it stands
      }
    })
  }
  return { group, show }
}
