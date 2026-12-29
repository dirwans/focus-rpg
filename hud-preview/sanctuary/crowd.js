/* NPCs and AI players of the Sanctuary. As in the Arctron city: each look is photographed once from 12 sides into a sheet
   and drawn as a flat card, so a full square stays light on a phone. Only the NPC in an open panel is live 3D.
   The bodies come from the Celestra Lab (imported, never copied). The NPC looks are stand-ins until their own designs are approved. */
import * as THREE from 'three'
import { celestra } from '../celestra-lab/celestra.js'
import { hair, HAIR_COLORS } from '../celestra-lab/hair.js'
import { CLASSES } from '../celestra-lab/poses.js'
import { gear, SLOTS } from '../celestra-lab/gear/gear.js'
import { keeper } from './npc3d.js'

const TAU = Math.PI * 2, DIRS = 12, CW = 160, CH = 240, PITCH = 43 * Math.PI / 180
const VIEW_W = 1.4, VIEW_H = 2.1, FOOT = 0.9 * Math.cos(PITCH) // metres a cell shows; the feet are this far under its middle
const colour = (n) => HAIR_COLORS.find((c) => c[0] === n)[1]
const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.random() * l.length | 0]

/** The keepers: one at each place, in the order of world.spots. Their bodies come from their own design sheets (npc3d.js). */
const KEEPERS = [
  { spot: 'shop', name: 'Liora', role: 'Aether Trader', at: [16.7, 2.8], say: ['Fresh shards from the outer rings.', 'Ores for supplies, traveller. Fair trade, always.'] },
  { spot: 'forge', name: 'Brannwen', role: 'Rune Smith', at: [-17, 3.9], say: ['Lay your blade on the anvil.', 'A rune only holds if the steel is honest.'] },
  { spot: 'quest', name: 'Seraphel', role: 'Voice of the Oracle', at: [2, -13.4], say: ['The stars have named your next task.', 'Listen. The void is restless today.'] },
  { spot: 'gate', name: 'Vaelith', role: 'Gate Warden', at: [2.7, 18.6], say: ['Beyond this gate there is no sanctuary.', 'Check your gear before you cross.'] },
]
/** Looks of the AI players: class, set, hair. Twelve players share six sheets. */
const LOOKS = [['Sentinel', 'sentinel55', 'windswept', 'Silver'], ['Arcanist', 'arcanist32', 'bob', 'Blue'], ['Pathfinder', 'pathfinder32', 'ponytail', 'Green'], ['Oracle', 'oracle32', 'long', 'Purple'], ['Pathfinder', 'pathfinder55', 'twin', 'Brown'], ['Sentinel', 'sentinel42', 'long', 'Gold']]
const NAMES = ['Elowen', 'Nimriel', 'Aerith', 'Sylvaen', 'Ithil', 'Faelyn', 'Luthien', 'Caelia', 'Mirael', 'Thessa', 'Ysolde', 'Arwyn']

export function createCrowd({ R, S, world, camera, guide: getGuide, hero }) {
  // ------------------------------------------------------------ the studio
  const lights = (scene) => { const sun = new THREE.DirectionalLight(0xffe6d2, 2.1); sun.position.set(9, 18, 8); const rim = new THREE.DirectionalLight(0xb78cff, 1.3); rim.position.set(-6, 5, -8); scene.add(sun, rim, new THREE.HemisphereLight(0x9fb4ff, 0x3a2450, 0.5)); scene.environment = S.environment; scene.environmentIntensity = S.environmentIntensity; return scene }
  const shot = new THREE.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H / 2, -VIEW_H / 2, 0.1, 40)
  shot.position.set(0, 0.9 + Math.sin(PITCH) * 10, Math.cos(PITCH) * 10); shot.lookAt(0, 0.9, 0)

  async function rig(look) {
    const scene = lights(new THREE.Scene()), cls = CLASSES.find((c) => c.id === look.cls)
    const M = await celestra('female'); await M.face(cls.face); M.build(cls.build)
    const H = hair(look.hair, M, scene, colour(look.color))
    const G = await gear(look.set, M); G.wear(new Set(SLOTS))
    scene.add(M.hero)
    scene.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.ink && o.material.type === 'MeshStandardMaterial') G.tuck(o) })
    return { scene, M, H, G, cls, air: { speed: 0, wind: 0.5, soft: 1 } }
  }
  const step = (r, dt) => { r.M.update(dt); r.H.update(dt, r.air); r.G.update?.(dt, r.air) }
  /** A keeper in the studio, shaped like a player's body so the same camera can photograph both. */
  async function statue(name) {
    const scene = lights(new THREE.Scene()), k = await keeper(name.toLowerCase()); scene.add(k.hero)
    return { scene, k, cls: { id: 'Keeper' }, air: {}, H: { update() {} }, G: {}, M: { hero: k.hero, update: k.update, play() {}, bake: () => ({ duration: 3.6 }) } }
  }

  /** Draw what `cam` sees of `scene` into a part of a 2D canvas, through the page's own renderer (before the world is drawn over it). */
  const clear = new THREE.Color()
  function snap(scene, cam, ctx, x, y, w, h, ground) {
    const pr = R.getPixelRatio(), was = R.getClearAlpha(); R.getClearColor(clear)
    R.setClearColor(ground ?? 0x000000, ground === undefined ? 0 : 1); R.setViewport(0, 0, w / pr, h / pr); R.setScissor(0, 0, w / pr, h / pr); R.setScissorTest(true); R.render(scene, cam)
    ctx.clearRect(x, y, w, h); ctx.drawImage(R.domElement, 0, R.domElement.height - h, w, h, x, y, w, h)
    R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / pr, R.domElement.height / pr); R.setClearColor(clear, was)
  }

  /* The photographs are kept as PNG files in assets/npc/ (as the Arctron city keeps its people). Open the page with ?bake
     to photograph them again after a look or a body has changed. */
  const PNG = new URL('assets/npc/', import.meta.url), fresh = new URLSearchParams(location.search).has('bake'), baked = {}
  let meta = {}
  const card3 = (source, frames) => { const t = new THREE.Texture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return { frames, mat: new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.45, toneMapped: false, fog: false }) } }
  /** The saved PNG; if there is none yet, the body is brought to the studio and photographed. */
  async function picture(name, studio, motion, frames) {
    if (!fresh && meta[name]) try { const im = await new THREE.ImageLoader().loadAsync(new URL(name + '.webp', PNG).href) /* the .png of ?bake, converted to .webp: a tenth of the size */; return { ...card3(im, frames), cycle: meta[name].cycle } } catch (e) { console.warn('photographing again:', name, e) }
    const r = await studio(), sh = await sheet(r, motion, frames), cycle = r.M.bake(r.cls.id + motion).duration
    baked[name] = { canvas: sh.canvas, frames, cycle }
    return { ...sh, cycle }
  }

  /** One sheet: a row for every side, a column for every picture of the motion. Gives way between rows, so the game keeps moving. */
  const jobs = []
  const later = (fn) => new Promise((done) => jobs.push(() => done(fn())))
  async function sheet(r, motion, frames) {
    const c = document.createElement('canvas'); c.width = CW * frames; c.height = CH * DIRS; const x = c.getContext('2d')
    r.M.play(r.cls.id + motion, 0); const len = r.M.bake(r.cls.id + motion).duration, dt = len / frames
    for (let d = 0; d < DIRS; d++) await later(() => {
      r.M.hero.rotation.y = d / DIRS * TAU; step(r, 0); r.H.reset?.(); r.G.reset?.()
      for (let i = 0; i < frames; i++) step(r, dt) // one round first, so hair and cloth are already in motion
      for (let i = 0; i < frames; i++) { step(r, dt); snap(r.scene, shot, x, i * CW, d * CH, CW, CH) }
    })
    return { ...card3(c, frames), canvas: c }
  }

  // ------------------------------------------------------------ cards in the world
  const up = new THREE.Vector3(0, Math.cos(PITCH), -Math.sin(PITCH)), toward = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH))
  const shadowMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(8,4,20,.75)'); g.addColorStop(1, 'rgba(8,4,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }) })()
  const tags = document.getElementById('tags')
  function card(sh, tall, title, sub, kind) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(VIEW_W, VIEW_H), sh.mat); mesh.rotation.x = -PITCH; mesh.frustumCulled = false
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), shadowMat); shade.rotation.x = -Math.PI / 2; S.add(mesh, shade)
    const tag = document.createElement('div'); tag.className = 'tag ' + kind; tag.innerHTML = `<b>${title}</b><span>${sub}</span>`; tags.append(tag)
    const lift = 0.45, size = tall * 0.965 // it stands a little towards the camera so the floor does not cut its toes
    let shown = -1
    return { tag, height: tall * 1.82, show(x, z, yaw, frame) {
      const d = ((Math.round(yaw / TAU * DIRS) % DIRS) + DIRS) % DIRS, key = d * 100 + frame
      if (key !== shown) { shown = key; const uv = mesh.geometry.attributes.uv, u0 = frame / sh.frames, u1 = (frame + 1) / sh.frames, v1 = 1 - d / DIRS, v0 = v1 - 1 / DIRS; uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true }
      mesh.scale.setScalar(size); mesh.position.set(x, 0, z).addScaledVector(up, FOOT * tall).addScaledVector(toward, lift); shade.position.set(x, 0.05, z) } }
  }

  const keepers = [], bots = []
  /** Invisible posts where the keepers stand: put in before the floor plan is drawn, taken out after. */
  const posts = KEEPERS.map((k) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 10), new THREE.MeshBasicMaterial()); p.position.set(k.at[0], 0.9, k.at[1]); S.add(p); return p })

  async function load() {
    posts.forEach((p) => S.remove(p))
    meta = await fetch(new URL('meta.json', PNG)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    for (const k of KEEPERS) {
      const sh = await picture('keeper-' + k.name.toLowerCase(), () => (k.live ??= statue(k.name)), '_Stand', 4), c = card(sh, 1, k.name, k.role, 'npc')
      c.height = { Liora: 1.75, Brannwen: 2, Seraphel: 2.15, Vaelith: 2 }[k.name]
      c.tag.onclick = () => api.visit?.(k.spot)
      keepers.push({ ...k, c, yaw: 0, ph: rnd(0, 9) })
    }
    const sheets = []
    for (const [i, name] of NAMES.entries()) {
      const at = i % LOOKS.length, [cls, set, style, color] = LOOKS[at]
      if (!sheets[at]) {
        let r; const studio = () => (r ??= rig({ cls, set, hair: style, color }))
        sheets[at] = await picture(`player-${set}-walk`, studio, '_Mx_Walk', 10); sheets[at].stand = await picture(`player-${set}-stand`, studio, '_Stand', 4)
        if (r) drop(await r)
      }
      const sh = sheets[at], [x, z] = somewhere()
      const b = { x, z, sh, yaw: rnd(0, TAU), way: null, wait: rnd(0, 4), gait: Math.random(), ph: rnd(0, 9), v: rnd(1.3, 1.6), shy: 0 }
      b.walk = card(sh, rnd(0.95, 1.04), name, `${cls} · AI`, 'bot'); b.stand = card(sh.stand, 1, '', '', 'bot'); b.stand.tag.remove()
      bots.push(b)
    }
    api.ready = true
  }
  /** A studio body that is no longer needed gives its memory back. */
  function drop(r) { r.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose() } }) }

  /** A free spot to walk to: near a place, the plaza, or anywhere on the isle. */
  function somewhere() {
    for (let i = 0; i < 60; i++) {
      const s = Math.random() < 0.45 ? pick(world.spots) : null
      const x = s ? s.x + rnd(-3.5, 3.5) : rnd(-17, 17), z = s ? s.z + rnd(-3.5, 3.5) : rnd(-17, 17)
      if (world.walk(x, z)) return [x, z]
    }
    return [0, 4]
  }

  function wander(b, dt) {
    b.walking = false
    if (b.wait > 0) { b.wait -= dt; return }
    if (!b.way?.length) { const [x, z] = somewhere(); b.way = getGuide().path(b.x, b.z, x, z); if (!b.way?.length) b.wait = 2; return }
    const p = b.way[0], dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz)
    if (d < 0.2) { b.way.shift(); if (!b.way.length) b.wait = rnd(3, 9); return }
    const h = hero(), hx = h.x - b.x, hz = h.z - b.z
    if (Math.hypot(hx, hz) < 1 && hx * dx + hz * dz > 0) { if ((b.shy += dt) > 1.5) { b.way = null; b.shy = 0 } return } // gives way to the player
    b.shy = 0
    const go = Math.min(b.v * dt, d), nx = b.x + dx / d * go, nz = b.z + dz / d * go
    if (!world.walk(nx, nz)) { b.way = null; b.wait = 1; return }
    b.x = nx; b.z = nz; b.walking = true; b.yaw = Math.atan2(dx, dz); b.gait = (b.gait + go / (1.4 * b.sh.cycle)) % 1
  }

  // ------------------------------------------------------------ the live keeper in the panel
  const face = document.getElementById('face'), fx = face.getContext('2d'), close = new THREE.PerspectiveCamera(24, face.width / face.height, 0.1, 20)
  let talk = null, said = 0
  function speak(spot) {
    const k = keepers.find((q) => q.spot === spot); talk = k || null; face.hidden = !k
    if (!k) return null
    said = 0; fx.fillStyle = '#171233'; fx.fillRect(0, 0, face.width, face.height)
    const stand = () => { k.r.M.hero.rotation.y = 0.25 }
    if (k.r) stand()
    else (k.live ??= statue(k.name)).then((r) => { k.r = r; stand() }).catch((e) => console.error(e)) // the 3D body comes when she is first spoken to
    return { name: k.name, role: k.role, line: pick(k.say) }
  }

  const tagAt = new THREE.Vector3()
  function place(c, x, z, from, range) {
    tagAt.set(x, c.height + 0.18, z); const near = Math.hypot(x - from.x, z - from.z) < range; tagAt.project(camera)
    const on = near && Math.abs(tagAt.x) < 1 && Math.abs(tagAt.y) < 1
    c.tag.style.display = on ? '' : 'none'
    if (on) c.tag.style.transform = `translate(${(tagAt.x + 1) / 2 * innerWidth}px,${(1 - tagAt.y) / 2 * innerHeight}px) translate(-50%,-100%)`
  }

  const api = {
    load, speak, keepers, bots, baked, visit: null, ready: false,
    update(t, dt, panelOpen) {
      jobs.shift()?.() // at most one row of one sheet each picture
      const h = hero()
      for (const k of keepers) {
        const dx = h.x - k.at[0], dz = h.z - k.at[1], want = Math.hypot(dx, dz) < 6 ? Math.atan2(dx, dz) : 0
        k.yaw += Math.atan2(Math.sin(want - k.yaw), Math.cos(want - k.yaw)) * Math.min(1, dt * 4)
        k.c.show(k.at[0], k.at[1], k.yaw, ((t + k.ph) * 1.2 | 0) % 4); place(k.c, k.at[0], k.at[1], h, 9)
      }
      for (const b of bots) {
        wander(b, dt)
        const c = b.walking ? b.walk : b.stand, other = b.walking ? b.stand : b.walk
        c.show(b.x, b.z, b.yaw, b.walking ? (b.gait * 10 | 0) % 10 : ((t + b.ph) * 1.2 | 0) % 4)
        if (other.on !== false) { other.show(1e4, 1e4, 0, 0); other.on = false } c.on = true
        place(b.walk, b.x, b.z, h, 8)
      }
      if (talk?.r && panelOpen) {
        said += dt; const r = talk.r; step(r, dt)
        r.k.nod((said < 0.9 ? Math.sin(said / 0.9 * Math.PI) : 0) * 0.14 + Math.sin(t * 0.7) * 0.02); r.k.turn(Math.sin(t * 0.43) * 0.12)
        const eye = r.k.tall * 0.84; close.position.set(0, eye + 0.06, 2.7); close.lookAt(0, eye - 0.1, 0)
        snap(r.scene, close, fx, 0, 0, face.width, face.height, 0x171233)
      }
    },
  }
  return api
}
