/* The city as a floating dock: platform edge, cloud sea below the border, ships passing by,
 * and the city's own NPCs and walkers (PNG sheets already photographed at 43 degrees by the 2.5D city). */
import * as THREE from 'three'
import { carrier, freighter } from './sky-port.js'
import { mecha, WORN } from '../../src/chars/mecha/mecha.js'

export const EDGE = { x0: -38, x1: 38, z0: -33, z1: 25 }
export const WALK = { x0: EDGE.x0 + 0.9, x1: EDGE.x1 - 0.9, z0: EDGE.z0 + 0.9, z1: EDGE.z1 - 0.9 }

// stall column x, row z, set of wares colour; same order as the 2.5D city
const SHOPS = [
  ['potion', 'Potion Merchant', -31, -9, 5, '#66ff8c'], ['weapon', 'Weapon Master', -24, -9, 0, '#ff8a3d'], ['armor', 'Armor Master', -17, -9, 1, '#4de1ff'],
  ['warehouse', 'Warehouse Keeper', 17, -9, 1, '#4de1ff'], ['auction', 'Auction Manager', 24, -9, 3, '#ffd36a'], ['premium', 'Premium Shop', 31, -9, 4, '#c978ff'],
  ['mining', 'Mining Supplier', -31, 9, 3, '#ffd36a'], ['enchant', 'Enchantment Master', -24, 9, 0, '#ff8a3d'], ['craft', 'Craft Master', -17, 9, 2, '#ff5a46'],
  ['guild', 'Guild Manager', 17, 9, 0, '#ff8a3d'], ['quest', 'Quest Manager', 24, 9, 4, '#c978ff'], ['eminence', 'Eminence QM', 31, 9, 3, '#ffd36a'],
]
export const STALLS = SHOPS.map(([, , x, z, hue]) => ({ set: 'stall', x, z, yaw: 0, hue, cast: false }))

const SHEETS = '/assets/arctron/mecha/people/'
const BOX = { w: 2.7, h: 2.85, dn: 0.4 } // metres, as city-mecha.js photographs them
const loader = new THREE.TextureLoader()
const images = new Map()

/** Outline colours: who is who at a glance against the dark dock. */
export const RIM = { npc: '#e6c47c', player: '#86c3d6' }

/** A sheet with one hair-thin, soft rim drawn round every figure, once: enough to lift it off the floor, not a cartoon line. */
function rimmed(img, rows, color) {
  const w = img.width, h = img.height, px = Math.max(1, Math.round(h / rows / 260))
  const make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
  const flat = (fill) => { const [c, x] = make(); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = fill; x.fillRect(0, 0, w, h); return c }
  const [out, x] = make()
  const shape = flat(color)
  x.globalAlpha = 0.5
  for (let i = 0; i < 12; i++) x.drawImage(shape, Math.cos(i / 12 * 6.2832) * px, Math.sin(i / 12 * 6.2832) * px)
  x.globalAlpha = 1
  x.drawImage(img, 0, 0)
  return out
}
const sheet = (name, n, color) => {
  if (!images.has(name)) images.set(name, loader.loadAsync(SHEETS + name + '.webp').then((t) => new THREE.CanvasTexture(rimmed(t.image, n, color))))
  return images.get(name)
}

/** One flat figure: nd directions across (0 = facing camera .. nd-1 = back), n frames down. */
async function figure(scene, name, nd, n, color) {
  const tex = (await sheet(name, n, color)).clone()
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.05, toneMapped: false, color: 0xefe8ec }))
  s.center.set(0.5, BOX.dn / BOX.h)
  scene.add(s)
  const feet = new THREE.Vector3(), to = new THREE.Vector3()
  return {
    feet,
    /** yaw: 0 faces the camera, positive turns to screen right. */
    show(cam, yaw, frame) {
      const i = Math.round(Math.abs(yaw) / Math.PI * (nd - 1)), flip = yaw < 0 ? -1 : 1
      tex.repeat.set(flip / nd, 1 / n)
      tex.offset.set((flip < 0 ? i + 1 : i) / nd, 1 - (frame % n + 1) / n)
      // pulled toward the camera so the floor does not cut the feet; scaled so it looks the same size
      to.subVectors(cam.position, feet)
      const d = to.length(), k = (d - 1.1) / d
      s.position.copy(cam.position).addScaledVector(to, -k)
      s.scale.set(BOX.w * k, BOX.h * k, 1)
    },
  }
}

function cloudCanvas(w, h, n, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')
  let seed = 11
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  paint(x, (y0, y1, rgb, a, size) => {
    for (let i = 0; i < n; i++) {
      const px = rnd() * w, py = y0 + rnd() * (y1 - y0), r = size * (0.35 + rnd())
      for (const wrap of [-w, 0, w]) {
        x.save(); x.translate(px + wrap, py); x.scale(2.6, 1)
        const g = x.createRadialGradient(0, 0, 0, 0, 0, r)
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`)
        x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore()
      }
    }
  })
  return c
}

/** Sunset all round, and below the horizon a sea of clouds: that is what the camera sees past the border. */
function skyTexture() {
  const c = cloudCanvas(2048, 1024, 260, (x, puffs) => {
    const g = x.createLinearGradient(0, 0, 0, 1024)
    for (const [t, col] of [[0, '#141230'], [0.36, '#4a2550'], [0.5, '#e8823c'], [0.6, '#7c3448'], [0.7, '#3f2350'], [0.84, '#221b42'], [1, '#0e0d22']]) g.addColorStop(t, col)
    x.fillStyle = g; x.fillRect(0, 0, 2048, 1024)
    puffs(430, 540, '255,170,90', 0.45, 18)
    puffs(560, 680, '245,130,80', 0.55, 20)
    puffs(640, 800, '200,85,105', 0.5, 22)
    puffs(720, 900, '110,70,140', 0.55, 26)
    puffs(600, 860, '20,14,40', 0.5, 20) // dark gaps, so the clouds have shape
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.mapping = THREE.EquirectangularReflectionMapping
  return t
}

function platformEdge(scene) {
  const w = EDGE.x1 - EDGE.x0, d = EDGE.z1 - EDGE.z0, cz = (EDGE.z0 + EDGE.z1) / 2
  const side = new THREE.MeshStandardMaterial({ color: 0x1d1f29, roughness: 0.8, metalness: 0.4 })
  const lit = new THREE.MeshBasicMaterial({ color: 0xff7a28 })
  const box = (sx, sy, sz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); scene.add(b) }
  box(w, 3, d, 0, -1.52, cz, side)
  for (const z of [EDGE.z0, EDGE.z1]) {
    box(w, 0.1, 0.16, 0, 0.05, z, lit); box(w, 0.07, 0.07, 0, 1, z, side); box(w, 0.12, 0.1, 0, -1.5, z, lit)
    for (let x = EDGE.x0; x <= EDGE.x1; x += 4) box(0.14, 1, 0.14, x, 0.5, z, side)
  }
  for (const x of [EDGE.x0, EDGE.x1]) {
    box(0.16, 0.1, d, x, 0.05, cz, lit); box(0.07, 0.07, d, x, 1, cz, side); box(0.1, 0.12, d, x, -1.5, cz, lit)
    for (let z = EDGE.z0 + 4; z < EDGE.z1; z += 4) box(0.14, 1, 0.14, x, 0.5, z, side)
  }
}

/** Thin armour is one-sided: draw it from both sides so no piece turns to paper or vanishes while walking.
 *  (No rim shell on the 3D models: it showed through those thin pieces as white patches.) */
export function solidArmour(hero) {
  hero.traverse((o) => {
    if (!o.isMesh) return
    for (const m of [].concat(o.material)) if (m.side === THREE.FrontSide) { m.side = THREE.DoubleSide; m.needsUpdate = true }
  })
}

export function createSkyIsle({ scene, kit, camera, signsEl, hero, walkTo, glowTex }) {
  scene.background = skyTexture()
  scene.fog = new THREE.Fog(0x4a2740, 60, 210)
  platformEdge(scene)

  // drifting cloud sheet far under the dock
  const sheetTex = new THREE.CanvasTexture(cloudCanvas(1024, 1024, 90, (x, puffs) => puffs(0, 1024, '236,150,130', 0.42, 44)))
  sheetTex.colorSpace = THREE.SRGBColorSpace
  sheetTex.wrapS = sheetTex.wrapT = THREE.RepeatWrapping
  sheetTex.repeat.set(3, 3)
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: sheetTex, transparent: true, depthWrite: false, fog: false }))
  clouds.rotation.x = -Math.PI / 2
  clouds.position.y = -30
  scene.add(clouds)

  // giant ships of the outer port, hanging in the haze below the border
  const big = [carrier(), freighter()].map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t })
  const giants = [[0, -20, -20, -62, 40], [1, 24, -23, -58, 34], [1, -62, -22, -8, 30], [0, 62, -20, 4, 34], [0, 10, -24, 48, 36]].map(([k, x, y, z, w], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: big[k], fog: false, depthWrite: false, opacity: 0.92 }))
    s.position.set(x, y, z); s.scale.set(w, w * 400 / 1024, 1); scene.add(s)
    return { s, x, y, ph: i * 1.7 }
  })

  // small dropships flying past, three on each border: each runs 96 m and comes round again
  const flyers = []
  for (let i = 0; i < 12; i++) {
    const side = i % 4, k = Math.floor(i / 4), off = 4.5 + k * 3.5, y = [0.2, -2.5, -5][k], v = (3.2 + k * 0.9) * (side < 2 ? 1 : -1) * (k === 1 ? -1 : 1)
    const m = kit.build('ship', { castShadow: false, receiveShadow: false, tint: [1.5, 1.35, 1.3] })
    m.scale.setScalar(1.15 - k * 0.12)
    const along = side % 2 === 0 // 0 north, 2 south run along x; 1 east, 3 west along z
    m.rotation.y = Math.atan2(along ? v : 0, along ? 0 : v)
    const jet = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa95a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
    jet.position.set(0, 0.4, -1.7); jet.scale.set(2.4, 1.9, 1); m.add(jet)
    scene.add(m)
    const edge = [EDGE.z0 - off, EDGE.x1 + off, EDGE.z1 + off, EDGE.x0 - off][side]
    flyers.push({ m, along, edge, y, v, start: k * 33 + side * 11 })
  }

  // soft contact shadow, so nobody floats
  const blobMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false })
  const blobGeo = new THREE.PlaneGeometry(1.7, 1.25).rotateX(-Math.PI / 2)
  const blob = () => { const b = new THREE.Mesh(blobGeo, blobMat); b.renderOrder = 1; return b }

  // shopkeepers
  const npcs = [], walkers = []
  for (const [id, name, x, z, , color] of SHOPS) {
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'sign'; b.hidden = true
    b.style.setProperty('--c', color)
    b.innerHTML = `<b>${name}</b>`
    b.onclick = () => walkTo(x, z + 3.2)
    signsEl.append(b)
    figure(scene, `npc-${id}_stand`, 9, 2, RIM.npc).then((f) => { f.feet.set(x, 0, z + 1.9); const sh = blob(); sh.position.set(x, 0.03, z + 1.9); scene.add(sh); npcs.push({ f, b, x, z: z + 1.9, yaw: 0 }) }).catch((e) => console.error('NPC ' + id, e))
  }

  // other pilots strolling: round the plaza and along the two shop lanes
  const ring = (r) => Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * 6.283) * r, Math.sin(i / 12 * 6.283) * r])
  const routes = [ring(8.2), ring(5.4).reverse(), [[-34, -3], [-14, -3], [-14, 3], [-34, 3]], [[34, 3], [14, 3], [14, -3], [34, -3]], [[-34, 16], [34, 16], [34, 20], [-34, 20]]]
  // real models from the Mecha Lab, one after another so the city is usable meanwhile
  const LOOKS = [['warrior', '32'], ['ranger', '32'], ['technician', '32'], ['warrior', '1']]
  ;(async () => {
    for (let i = 0; i < LOOKS.length; i++) {
      const [cls, set] = LOOKS[i], path = routes[i % routes.length], at = (i * 5) % path.length
      try {
        const M = await mecha({ only: ['Stand', 'Walking'], bodies: [cls], first: false })
        await M.need(set, cls)
        M.setBody(cls)
        for (const w of WORN) M.on[w] = set
        M.on.weapon = false
        M.dress()
        M.hero.traverse((o) => { if (o.isMesh && o.material?.side !== THREE.BackSide) { o.castShadow = true; o.receiveShadow = true } })
        solidArmour(M.hero)
        M.hero.position.set(path[at][0], 0, path[at][1])
        M.play('Walking')
        M.mix.update(i * 0.37) // not all in step
        const shadow = blob(); scene.add(M.hero, shadow)
        walkers.push({ M, shadow, path, to: (at + 1) % path.length, v: 1.3 + (i % 3) * 0.2, yaw: 0 })
      } catch (e) { console.error('walker ' + cls + set, e) }
    }
  })()

  let t = 0
  const p = new THREE.Vector3()
  function update(dt) {
    t += dt
    sheetTex.offset.set(t * 0.004, t * 0.0015)
    for (const g of giants) g.s.position.set(g.x + Math.sin(t * 0.06 + g.ph) * 3, g.y + Math.sin(t * 0.4 + g.ph) * 0.35, g.s.position.z)
    for (const s of flyers) {
      const u = (((s.start + t * s.v) % 96) + 96) % 96 - 48
      s.m.position.set(s.along ? u : s.edge, s.y + Math.sin(t * 0.9 + s.start) * 0.3, s.along ? s.edge : u - 4)
    }
    const me = hero()
    for (const w of walkers) {
      const at = w.M.hero.position, [tx, tz] = w.path[w.to], dx = tx - at.x, dz = tz - at.z, d = Math.hypot(dx, dz)
      if (d < 0.25) w.to = (w.to + 1) % w.path.length
      else {
        at.x += dx / d * w.v * dt; at.z += dz / d * w.v * dt
        const want = Math.atan2(dx, dz)
        w.yaw += Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * Math.min(1, dt * 8)
        w.M.hero.rotation.y = w.yaw
      }
      w.shadow.position.set(at.x, 0.03, at.z)
      // far off screen: walk on, but do not animate or draw
      w.M.hero.visible = Math.hypot(at.x - me.x, at.z - me.z) < 30 || camera.position.y > 30
      if (!w.M.hero.visible) continue
      if (w.M.act) w.M.act.timeScale = w.v / 1.8
      w.M.mix.update(dt); w.M.pose()
    }
    const h = hero()
    for (const n of npcs) {
      const dx = h.x - n.x, dz = h.z - n.z, d = Math.hypot(dx, dz)
      const goal = d < 4 ? THREE.MathUtils.clamp(Math.atan2(dx, dz), -2.2, 2.2) : 0
      n.yaw += (goal - n.yaw) * Math.min(1, dt * 6)
      n.f.show(camera, n.yaw, Math.floor(t * 1.2 + n.x) & 1)
      p.set(n.x, 2.9, n.z).project(camera)
      n.b.hidden = d > 22 || p.z > 1 || Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.92
      if (!n.b.hidden) n.b.style.transform = `translate(-50%,-50%) translate(${(p.x + 1) / 2 * innerWidth}px,${(1 - p.y) / 2 * innerHeight}px)`
    }
  }

  return { update, npcs, walkers, flyers }
}
