/* Enemies Workshop: preview and test page for the 3D enemies, laid out like the Mecha and Celestra workshops.
 * Everything it needs is in this folder; it only reads the finished GLB files and the 2D field sprites. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { ASSETS, ENEMIES } from './enemies.js'
import { addFlash } from './hit-flash.js'
import { FPS, U } from './field-motion.js'
import * as pufflingMotion from './puffling-motion.js'
import * as hopperMotion from './hopper-motion.js'
import * as leafboarMotion from './leafboar-motion.js'
import * as behemothMotion from './behemoth-motion.js'
import * as twigimpMotion from './twigimp-motion.js'

const DEG = Math.PI / 180, TEXTURE_LIMIT = 1024, HERO = 2.26
/* Enemies whose motion comes from the field instead of GLB clips (enemies.js fieldMotion). Each module in this
 * folder ports one creature's act() / solve() from src/arcade-rig/, so nothing is hand-copied into an animation. */
const FIELD_MOTION = { puffling: pufflingMotion, hopper: hopperMotion, boar: leafboarMotion, behemoth: behemothMotion, twig_imp: twigimpMotion }
let fx = null; const effects = new THREE.Group() // what an enemy does to the ground, if its module has effects()
let MOD = FIELD_MOTION.puffling, MOTIONS = [], MOTION = {}
const fieldMotions = (id) => { MOD = FIELD_MOTION[id] || MOD; MOTIONS = MOD.motionList().map((m) => [m.key, m]); MOTION = Object.fromEntries(MOTIONS); effects.clear(); fx = MOD.effects?.() || null; if (fx) effects.add(fx.group) }
fieldMotions('puffling')
/* Arcade-Tight values from field-camera-design.md / field-camera-test.html (branch field/unified-camera). */
const ARCADE = { fov: 36, pitch: 22 * DEG, lookY: 0.58, faceYaw: 34 * DEG, laneX: [-5.6, 4.8], laneZ: [-1.5, 1.6], anchorPhone: 0.40, anchorWide: 0.42, phone: 915 / 412 }
const VIEWS = { front: ['Front', 0], q: ['3/4', 40], side: ['Side', 90], qb: ['Back 3/4', 140], back: ['Back', 180] }
const DEFAULT_CLIPS = { idle: { label: 'Idle', loop: true } }
const clipsOf = (e) => e.clips || DEFAULT_CLIPS
const $ = (id) => document.getElementById(id)
const S = { id: 'behemoth', show: '3d', view: 'q', motion: 'idle', t: 0, spin: false, hold: false, loop: false, layers: true, all: null }
const cache = {}
let W = 1, H = 1 // size of the stage

/* ---------- scene ---------- */
const canvas = $('c')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
const ktx2 = new KTX2Loader().setTranscoderPath(new URL('../../public/basis/', import.meta.url).href).detectSupport(renderer)
const OPT_GLB = new URLSearchParams(location.search).has('opt') // ?opt loads the packed copies in enemies3d/opt/
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true
const scene = new THREE.Scene()
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 120)
const orbit = new OrbitControls(camera, canvas)
Object.assign(orbit, { enablePan: false, enableDamping: true, maxPolarAngle: 89 * DEG })
orbit.addEventListener('start', () => { if (S.view !== 'arcade') { S.view = 'free'; S.spin = false; paint() } })

/* Two light sets: the workshop (same lights as the other workshops) and the field, for the arcade camera. */
const studio = new THREE.Group(), field = new THREE.Group(); scene.add(studio, field)
const light = (to, color, power, ...at) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...at); to.add(l); return l }
const key = light(studio, 0xfff1e0, 1.7, 4.4, 9, 7); light(studio, 0xb8a2ff, 1.6, -3, 2, -3); light(studio, 0x9ab4ff, 0.8, -3, 2.5, 2.5)
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -5, far: 26 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04
field.add(new THREE.HemisphereLight(0xcfe4ff, 0x2b2a20, 0.7))
for (const l of [[0xfff0d8, 2.6, -4.6, 8.5, 6.2], [0x63e8ff, 5.2, 4.8, 3.8, -6.6], [0x9af6ff, 1.7, 2, 3, -6.5], [0x7a9dff, 0.55, 4.5, 3.2, 4.8], [0xffb27a, 0.4, -1.5, 1.2, 6.5]]) light(field, ...l)
const DARK = new THREE.Color(0x1b2030), GREEN = new THREE.Color(0x5d766b), FOG = new THREE.Fog(0x5d766b, 22, 46)

const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
/* workshop floor */
const room = new THREE.Group(); scene.add(room)
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ color: 0x232a3c, roughness: 0.9, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = -2
const grid = new THREE.GridHelper(5, 20, 0x47536f, 0x2d364c); grid.material.depthWrite = false; grid.renderOrder = -1; room.add(floor, grid)
/* arcade ground, lane and hero-size marker */
const stage = new THREE.Group(); scene.add(stage)
{
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshBasicMaterial({ color: 0x35483f })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; stage.add(ground)
  const [x0, x1] = ARCADE.laneX, [z0, z1] = ARCADE.laneZ
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), flat(0xffdf9a, 0.13))
  strip.rotation.x = -Math.PI / 2; strip.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); stage.add(strip)
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(strip.geometry), new THREE.LineBasicMaterial({ color: 0xffdf9a }))
  edge.rotation.copy(strip.rotation); edge.position.copy(strip.position); stage.add(edge)
}
const heroMark = new THREE.Mesh(heroShape(), flat(0x0f1a15, 0.8)), heroBlob = blob(0.55); stage.add(heroMark, heroBlob)
scene.add(effects)
const pole = new THREE.Group(); scene.add(pole) // height pole, workshop only

/* model actor and card actor: mover (ground travel) > facing (turn) > body (drop) > piv (tumble pivot) > inner (rot) > off (px, py) > sq (squash) */
const actor = () => {
  const mover = new THREE.Group(), facing = new THREE.Group(), body = new THREE.Group(), piv = new THREE.Group(), inner = new THREE.Group(), off = new THREE.Group(), sq = new THREE.Group(), shadow = blob(1)
  mover.add(facing); facing.add(body); body.add(piv); piv.add(inner); inner.add(off); off.add(sq); scene.add(mover, shadow)
  return { mover, facing, body, piv, inner, off, sq, shadow }
}
const model = actor(), card = actor()

function blob(r) {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m
}
function heroShape() { // plain human outline, only a size marker
  const s = new THREE.Shape(), k = HERO / 2.26
  const pts = [[.12, 0], [.16, 1.02], [.3, 1.05], [.36, 1.1], [.4, 1.72], [.3, 1.86], [.1, 1.9]]
  s.moveTo(0.06 * k, 0); for (const [x, y] of pts) s.lineTo(x * k, y * k)
  s.absarc(0, 2.07 * k, 0.19 * k, -0.9, Math.PI + 0.9, false)
  for (const [x, y] of [...pts].reverse()) s.lineTo(-x * k, y * k)
  s.lineTo(-0.06 * k, 0); s.lineTo(0, 0.95 * k); s.closePath()
  return new THREE.ShapeGeometry(s, 20)
}

/* ---------- loading ---------- */
async function loadSprite(e) {
  const img = await e.sprite(), map = new THREE.Texture(img)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true
  let w = e.height * img.width / img.height, h = e.height, bottom = 0
  if (e.fieldMotion) { const a = MOD.rig(img).art; w = a.width; h = a.height; bottom = a.bottom } // field metres per art pixel, origin on the ground line
  const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2 + bottom, 0)
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02, depthWrite: false, toneMapped: false, side: e.fieldMotion ? THREE.DoubleSide : THREE.FrontSide }) // mirrored card needs both sides
  return { mesh: new THREE.Mesh(geo, mat), width: w, height: e.height, flash: addFlash(mat) }
}
async function loadModel(e) {
  if (!e.glb) return { missing: true }
  const res = await fetch(ASSETS + (OPT_GLB ? e.glb.replace('enemies3d/', 'enemies3d/opt/') : e.glb)).catch(() => null)
  if (!res) return { problem: '3D model could not be loaded: no connection' }
  if (res.status === 404) return { missing: true }
  if (!res.ok) return { problem: `3D model could not be loaded: error ${res.status}` }
  const data = await res.arrayBuffer()
  if (new TextDecoder().decode(data.slice(0, 4)) !== 'glTF') return { missing: true } // some servers answer a missing file with a page
  try {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2).parseAsync(data, '')
    const root = gltf.scene, box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), flash = { value: 0 }, textures = new Set(), mats = new Set()
    let triangles = 0, draws = 0
    root.traverse((o) => {
      if (!o.isMesh) return
      const n = (o.geometry.index || o.geometry.attributes.position).count / 3
      triangles += n * (o.isInstancedMesh ? o.count : 1); draws += Array.isArray(o.material) ? o.geometry.groups.length : 1
      o.frustumCulled = false; o.castShadow = o.receiveShadow = true
      for (const m of [o.material].flat()) { addFlash(m, flash); mats.add(m); for (const v of Object.values(m)) if (v?.isTexture) textures.add(v) }
    })
    const bones = []
    root.traverse((o) => { if (o.isBone) bones.push({ o, y: o.position.y, x: o.rotation.x, b0: o.position.toArray() }) })
    const texture = Math.max(0, ...[...textures].map((t) => Math.max(t.image?.width || 0, t.image?.height || 0)))
    const mixer = new THREE.AnimationMixer(root), clips = {}
    for (const a of gltf.animations) clips[a.name.toLowerCase()] = a
    return { root, mixer, clips, flash, bones, materials: [...mats], triangles: Math.round(triangles), draws, texture, width: Math.max(size.x, size.z), height: size.y, floor: box.min.y }
  } catch (err) { console.error(err); return { problem: '3D model file is damaged' } }
}

/* ---------- choosing ---------- */
let turn = 0, now = null
async function choose(id) {
  const my = ++turn, e = ENEMIES[id]
  S.id = id; S.motion = 'idle'; S.t = 0; S.all = null; now = null
  if (e.fieldMotion) fieldMotions(e.fieldMotion)
  if (e.fieldMotion && !S.viewAsked && VIEWS[S.view]) S.view = 'front' // the field sprite is drawn from the side: compare it with the model's front (profile)
  model.sq.clear(); card.sq.clear(); $('refs').replaceChildren(); say(''); $('msg').textContent = 'Loading…'; paint()
  let got
  try { got = await (cache[id] ||= Promise.all([loadSprite(e), loadModel(e)])) } catch (err) { console.error(err); delete cache[id]; if (my === turn) say('The 2D sprite could not be loaded'); return }
  if (my !== turn) return
  const [sprite, mesh] = got
  now = { e, sprite, mesh, has: !!mesh.root }
  if (e.fieldMotion) now.rig = MOD.rig(sprite.mesh.material.map.image)
  card.sq.add(sprite.mesh); if (now.has) model.sq.add(mesh.root)
  if (!now.has) S.show = '2d'; else if (S.show === '2d' || (S.view === 'arcade' && e.arcade.noBoth)) S.show = '3d'
  say(now.has ? '' : mesh.problem || '3D model not made yet')
  buildPole(e.height); references(e, sprite); play('idle'); frame()
  if (fx) { effects.visible = true; effects.traverse((o) => { o.visible = true }); renderer.render(scene, camera) } // prepare the effects now, not in the middle of the first strike
}
function say(text) { $('state').textContent = text; $('state').hidden = !text }
function references(e, sprite) {
  const p = (t) => Object.assign(document.createElement('p'), { textContent: t }), box = document.createElement('div')
  box.className = 'sprite'; sprite.mesh.material.map.image.setAttribute?.('aria-label', `2D field sprite of ${e.name}`); box.append(sprite.mesh.material.map.image)
  $('refs').replaceChildren(p('2D sprite used in the field now'), box)
  for (const [text, src] of e.refs || []) { const a = Object.assign(document.createElement('a'), { href: src, target: '_blank', rel: 'noopener', title: 'Open the full picture' }), i = new Image(); i.src = src; i.alt = `${e.name}: ${text}`; a.append(i); $('refs').append(p(text), a) }
  if (!e.refs) $('refs').append(p('No design sheet yet.'))
}
function play(name) {
  const was = MOTION[S.motion]?.wide, wide = MOTION[name]?.wide
  S.all = null; S.motion = name; S.t = 0
  if (was !== wide && now?.e.fieldMotion) frame()
  const m = now?.mesh
  if (m?.root && !now.e.fieldMotion) {
    m.mixer.stopAllAction(); const clip = m.clips[name]
    if (clip) { const a = m.mixer.clipAction(clip); a.reset(); a.setLoop(clipsOf(now.e)[name].loop ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.play() }
  }
  paint()
}
function buildPole(h) {
  pole.clear()
  const bar = (w, y, t) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * h / 4, t * (t < h ? h / 4 : 1), 0.02 * h / 4), flat(0x8f9bb8)); m.position.y = y; pole.add(m) }
  bar(0.025, h / 2, h); for (let y = 0; y < h; y++) bar(0.18, y + 0.01, 0.02); bar(0.36, h, 0.03)
}

/* ---------- layout and camera ---------- */
const shownModel = () => now?.has && S.show !== '2d'
const shownCard = () => now && (!now.has || S.show !== '3d')
function spread() { // where model and card stand, measured sideways from the middle
  const a = shownModel() ? now.mesh.width : 0, b = shownCard() ? now.sprite.width : 0, gap = a && b ? (now.e.fieldMotion ? 1 : 0.5) : 0
  return { total: a + b + gap, model: a && b ? -(b + gap) / 2 : 0, card: a && b ? (a + gap) / 2 : 0 }
}
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(2, devicePixelRatio || 1)
  if (!w || !h || (w === W && h === H && renderer.getPixelRatio() === r)) return
  W = w; H = h; renderer.setPixelRatio(r); renderer.setSize(w, h, false); frame()
}
function frame() {
  const e = now?.e || ENEMIES[S.id], arcade = S.view === 'arcade'
  camera.aspect = W / H; camera.fov = arcade ? ARCADE.fov : 28
  orbit.enabled = !arcade; stage.visible = field.visible = arcade; room.visible = pole.visible = studio.visible = !arcade
  scene.background = arcade ? GREEN : DARK; scene.fog = arcade ? FOG : null; scene.environmentIntensity = arcade ? 0 : 0.4; renderer.toneMappingExposure = arcade ? 1.08 : 0.88 // workshop light set so that the 3D colours compare fairly with the 2D sprite
  if (arcade) {
    // a stage narrower than a phone screen still shows the full width of the phone picture, with more ground above and below
    const a = e.arcade, narrow = camera.aspect < ARCADE.phone, phone = narrow || (H < 500 && W > H), wide = Math.max(camera.aspect, ARCADE.phone), tan = Math.tan(ARCADE.fov * DEG / 2)
    const spanW = 2 * a.dist * tan * wide
    camera.fov = 2 * Math.atan(tan * wide / camera.aspect) / DEG
    const x = a.hero[0] - ((phone ? ARCADE.anchorPhone : ARCADE.anchorWide) - 0.5) * spanW, z = a.hero[1] - a.ahead
    camera.position.set(x, a.dist * Math.sin(ARCADE.pitch), z + a.dist * Math.cos(ARCADE.pitch)); camera.lookAt(x, ARCADE.lookY, z)
    heroMark.position.set(a.hero[0], 0, a.hero[1]); heroBlob.position.set(a.hero[0], 0.02, a.hero[1])
  } else {
    // field motion: extra room left of the pair for the attack lean and the leap travel, and above for the jump apex
    const h = e.height, field = !!e.fieldMotion, big = h > 3, fitH = field ? (big ? h * 1.15 : 1.9) : h, tx = field && !big ? -0.5 : 0, ty = field && !big ? 0.9 : h * 0.48
    const tan = Math.tan(camera.fov * DEG / 2), total = now ? spread().total : h * 1.5
    const d = Math.max(fitH / (2 * tan * 0.74), (total + (field && !big ? 1.6 : 0) + h * 0.35) / (2 * tan * camera.aspect * 0.94)) + total * 0.18
    room.scale.setScalar(Math.max((field && !big ? 2.4 : h) * 0.62, total / 2 + 0.6) / 2.2)
    orbit.minDistance = h * 0.6; orbit.maxDistance = d * 2
    const far = field && MOTION[S.motion]?.wide || 0 // an attack that runs along the ground: step back and look at its middle
    if (VIEWS[S.view]) { const p = 7 * DEG, y = VIEWS[S.view][1] * DEG; const x = tx - far * 0.42, D = d + far * 0.6 / (tan * camera.aspect); orbit.target.set(x, ty, 0); camera.position.set(x + Math.sin(y) * Math.cos(p) * D, ty + Math.sin(p) * D, Math.cos(y) * Math.cos(p) * D) }
    orbit.update()
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true)
}

/* ---------- floating labels ---------- */
const tags = {}, v = new THREE.Vector3()
function tag(k, text, x, y, z, on) {
  const el = tags[k] ||= $('tags').appendChild(Object.assign(document.createElement('div'), { className: 'tag' }))
  el.hidden = !on; if (!on) return
  if (el.textContent !== text) el.textContent = text
  v.set(x, y, z).project(camera)
  const w = el.offsetWidth, px = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, (v.x * .5 + .5) * W))
  el.style.transform = `translate(${px - w / 2}px, ${Math.max(6, Math.min(H - 56, (-v.y * .5 + .5) * H))}px)`
}

/* ---------- loop ---------- */
const right = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), box = new THREE.Box3(); let last = performance.now()
function place(a, side, yaw, home, height) { // enemies that move by their GLB clips: rest pose on the ground, no root pose
  a.facing.rotation.set(0, yaw, 0); a.body.position.set(0, 0, 0); a.body.rotation.set(0, 0, 0); a.body.scale.set(1, 1, 1)
  a.piv.position.set(0, 0, 0); a.piv.rotation.set(0, 0, 0); a.inner.position.set(0, 0, 0); a.inner.rotation.set(0, 0, 0); a.off.position.set(0, 0, 0); a.off.rotation.set(0, 0, 0); a.sq.position.set(0, 0, 0); a.sq.scale.set(1, 1, 1)
  a.mover.position.set(home[0], home[1], home[2])
  a.shadow.position.set(home[0], 0.02, home[2]); a.shadow.scale.setScalar(side * (1 - Math.min(0.5, height)))
}
/* pose.fl: lift the actor so the lowest point of its bounding box sits on the ground (y >= 0) */
function toGround(a, obj) { a.mover.updateMatrixWorld(true); box.setFromObject(obj, true); if (box.min.y < 0) { a.body.position.y -= box.min.y; a.mover.updateMatrixWorld(true) } }
/* Local field pose -> the bones the enemy's rig module baked (see FIELD_MOTION above). */
function fade(mats, cardMat, al) { // pose.al: renderer alpha in the field
  cardMat.opacity = al
  for (const m of mats) { const see = al < 0.999; if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true } m.opacity = al }
}
/* Field motion clock: returns the field frame for this tick. Switches to idle (or the next Play-all motion, or restarts with Loop). */
function fieldTime(dt, name) {
  const spec = MOTION[name]
  S.t += dt
  let f = S.t * FPS
  if (name === 'dead') { // holds on its last frame (108), no auto spawn
    if (f >= spec.len) { S.all = null; if (S.loop) { S.t = 0; f = 0 } }
    return f
  }
  const allowed = S.all !== null ? (MOD.PLAY_ALL[S.all][1] ?? spec.len) : spec.len
  if (f >= allowed) {
    if (S.all !== null) {
      if (S.all + 1 < MOD.PLAY_ALL.length) { const was = MOTION[S.motion]?.wide; S.all++; S.motion = MOD.PLAY_ALL[S.all][0]; S.t = 0; if (MOTION[S.motion]?.wide !== was) frame(); paint() }
      else play('idle')
    } else if (S.loop) S.t = 0
    else play('idle')
    f = S.t * FPS
  }
  return f
}
function step(dt) {
  const arcade = S.view === 'arcade'
  if (!arcade) {
    if (S.spin) camera.position.sub(orbit.target).applyAxisAngle(UP, dt * 0.7).add(orbit.target)
    orbit.update()
  }
  dt *= +$('speed').value
  model.mover.visible = !!shownModel(); model.shadow.visible = model.mover.visible; card.mover.visible = card.shadow.visible = !!shownCard()
  if (now) {
    const { e, mesh, sprite } = now, p = spread()
    right.set(1, 0, 0).applyQuaternion(camera.quaternion); right.y = 0; right.normalize()
    const [ax, az] = e.arcade.at
    // arcade: the enemy stands right of the hero and turns 3/4 to the camera, the charge runs along the lane
    const home = (side) => arcade ? [ax + (side ? side - Math.min(p.model, 0) : 0), 0, az] : [right.x * side, 0, right.z * side]
    if (e.fieldMotion) {
      const f = fieldTime(dt, S.motion)
      const pose = MOD.evaluate(S.motion, f, { layers: S.layers }), travel = pose.x * U, mid = now.rig.midM
      // the model looks like the field sprite: profile in the workshop (yaw -90°), the arcade 3/4 pose in the arcade camera
      const yaw = arcade ? -(Math.PI / 2 - ARCADE.faceYaw) : -Math.PI / (e.height > 3 || e.front ? 5 : 2) // boss and `front` art are front views
      model.facing.rotation.set(0, yaw, 0)
      MOD.applyRoot(model, pose, { axis: 'x', home: home(p.model), forward: arcade ? [Math.sin(yaw), 0, Math.cos(yaw)] : [-1, 0, 0], travel, mid })
      MOD.applyRoot(card, pose, { axis: 'z', home: home(p.card), forward: [-right.x, 0, -right.z], travel, mid })
      if (mesh.bones?.length) MOD.poseBones(mesh, pose, now.rig.k * MOD.PX2M)
      if (arcade) card.facing.quaternion.copy(camera.quaternion) // screen-aligned, as in the field prototype
      else card.facing.rotation.set(0, Math.atan2(camera.position.x - orbit.target.x, camera.position.z - orbit.target.z), 0)
      effects.visible = !!fx && !!shownModel()
      if (effects.visible) { effects.position.fromArray(home(p.model)); effects.rotation.y = fx.turned ? yaw : arcade ? yaw + Math.PI / 2 : Math.atan2(-right.z, right.x); fx.show(S.motion, f, mesh) }
      if (pose.fl) { toGround(model, mesh.root); toGround(card, sprite.mesh) }
      fade(mesh.materials || [], sprite.mesh.material, pose.al)
      sprite.flash.value = 0; if (mesh.flash) mesh.flash.value = 0
      for (const a of [model, card]) { a.shadow.position.set(a.mover.position.x, 0.02, a.mover.position.z); a.shadow.scale.setScalar(1 - Math.min(0.5, Math.max(0, -pose.py) * MOD.PX2M / e.height)) }
      if (pose.x3) model.shadow.position.addScaledVector(right, -pose.x3)
    } else {
      S.t += dt
      const spec = clipsOf(e)[S.motion], length = mesh.clips?.[S.motion]?.duration ?? Infinity
      if (!spec.loop && S.t >= length) play('idle')
      if (mesh.mixer) mesh.mixer.update(dt)
      sprite.flash.value = 0; if (mesh.flash) mesh.flash.value = 0
      place(model, (mesh.width || 1) * 0.55, arcade ? -(Math.PI / 2 - ARCADE.faceYaw) : 0, home(p.model), 0)
      place(card, sprite.width * 0.46, 0, home(p.card), 0)
      if (arcade) card.facing.quaternion.copy(camera.quaternion) // screen-aligned, as in the field prototype
      else card.facing.rotation.set(0, Math.atan2(camera.position.x - orbit.target.x, camera.position.z - orbit.target.z), 0)
    }
    heroMark.quaternion.copy(camera.quaternion)
    const edge = -(p.total / 2 + e.height * 0.08); pole.position.set(right.x * edge, 0, right.z * edge); pole.rotation.y = Math.atan2(-right.z, right.x)
    const both = shownModel() && shownCard() && !arcade, tall = now.has ? mesh.height : e.height
    tag('pole', `${e.height} m${e.estimate ? ' (estimate)' : ''}`, pole.position.x, e.height * 1.07, pole.position.z, !arcade)
    tag('hero', `Hero ${HERO} m`, e.arcade.hero[0], -0.12, e.arcade.hero[1], arcade)
    tag('model', '3D model', model.mover.position.x, -0.12, model.mover.position.z, both)
    tag('card', '2D field sprite', card.mover.position.x, -0.12, card.mover.position.z, both)
    tag('size', `${tall.toFixed(2)} m, ${Math.round(tall / HERO * 100)}% of the hero${e.estimate ? ' (est.)' : ''}`, ax, -0.12, az + e.arcade.label, arcade)
  } else for (const el of Object.values(tags)) el.hidden = true
}
renderer.setAnimationLoop((time) => { const dt = Math.min((time - last) / 1000, 0.05); last = time; if (S.hold) return; size(); step(dt); renderer.render(scene, camera) })

/* ---------- controls ---------- */
function group(id, items, on) { // items: [key, label, reason why it is off]
  const el = $(id), had = el.contains(document.activeElement) ? document.activeElement.dataset.k : null
  el.replaceChildren(...items.map(([k, label, off]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = label; b.disabled = !!off; if (off) b.title = off; const is = on.includes(k); b.classList.toggle('on', is); b.setAttribute('aria-pressed', String(is)); return b }))
  if (had) el.querySelector(`[data-k="${had}"]`)?.focus()
}
function paint() {
  const e = ENEMIES[S.id], arcade = S.view === 'arcade', field = !!e.fieldMotion, no = now && !now.has ? '3D model not made yet' : now ? '' : 'Loading'
  group('enemies', Object.entries(ENEMIES).map(([k, x]) => [k, x.name]), [S.id])
  group('motions', field ? MOTIONS.map(([k, x]) => [k, x.label, now ? '' : 'Loading']) : Object.entries(clipsOf(e)).map(([k, x]) => [k, x.label, no || (now.mesh.clips[k] ? '' : `The model has no "${k}" clip`)]), field ? (now ? [S.motion] : []) : no ? [] : [S.motion])
  $('playh').hidden = !field
  group('playback', field ? [['all', 'Play all'], ['loop', 'Loop'], ['layers', 'Field layers']] : [], field ? [S.all !== null && 'all', S.loop && 'loop', S.layers && 'layers'].filter(Boolean) : [])
  group('shows', [['3d', '3D model', no], ['2d', '2D sprite', now ? '' : 'Loading'], ['both', 'Both', no || (arcade && e.arcade.noBoth) || '']], now ? [S.show] : [])
  group('views', [...Object.entries(VIEWS).map(([k, x]) => [k, x[0]]), ['spin', 'Turntable'], ['arcade', 'Arcade cam']], S.spin ? ['spin'] : [S.view])
  if (now) $('msg').textContent = field ? (arcade ? 'Camera and light of the field' : 'Drag to turn, scroll to zoom') : no ? 'Motion test on the 2D sprite' : arcade ? 'Camera and light of the field' : 'Drag to turn, scroll to zoom'
  const m = now?.mesh, row = (k, t, bad) => `<dt>${k}</dt><dd class="${bad === undefined ? '' : bad ? 'bad' : 'ok'}">${t}</dd>`, n = (x) => x.toLocaleString('en-US')
  $('nums').innerHTML = now?.has
    ? row('Triangles', `${n(m.triangles)} / ${n(e.triangles)}`, m.triangles > e.triangles) + row('Texture', m.texture ? `${m.texture} / ${TEXTURE_LIMIT}` : 'none', m.texture > TEXTURE_LIMIT) + row('Draw calls', m.draws) + row('Height', `${m.height.toFixed(2)} / ${e.height} m`, Math.abs(m.height / e.height - 1) > 0.05 || Math.abs(m.floor) > 0.05)
    : row('Triangle limit', n(e.triangles)) + row('Texture limit', TEXTURE_LIMIT) + row('Height', `${e.height} m${e.estimate ? ' (est.)' : ''}`)
}
const click = (id, fn) => $(id).addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && !b.disabled) fn(b.dataset.k) })
click('enemies', (k) => { if (k !== S.id) { S.viewAsked = true; choose(k) } })
click('shows', (k) => { S.show = k; frame(); paint() })
click('motions', play)
click('playback', (k) => {
  if (k === 'all') { S.loop = false; S.all = 0; S.motion = MOD.PLAY_ALL[0][0]; S.t = 0; paint() }
  else if (k === 'loop') { S.loop = !S.loop; paint() }
  else if (k === 'layers') { S.layers = !S.layers; paint() }
})
click('views', (k) => {
  if (k === 'spin') { S.spin = !S.spin; if (S.view === 'arcade') { S.view = 'q'; frame() } S.view = 'free'; return paint() }
  S.spin = false; S.view = k; if (k === 'arcade' && S.show === 'both' && ENEMIES[S.id].arcade.noBoth) S.show = '3d'
  frame(); paint()
})
$('full').onclick = () => { $('full').textContent = document.body.classList.toggle('full') ? 'Show panels' : 'Full view' }

const q = new URLSearchParams(location.search) // ?enemy=puffling&view=arcade&full opens that view
if (VIEWS[q.get('view')] || q.get('view') === 'arcade') { S.view = q.get('view'); S.viewAsked = true }
if (q.has('full')) $('full').click()
size(); choose(ENEMIES[q.get('enemy')] ? q.get('enemy') : 'behemoth')

/** For tests: show one exact moment of a motion and keep it. */
window.__lab = { S, snap(name, t) { S.hold = false; play(name); S.hold = true; size(); const s = $('speed'), was = s.value; s.value = 1; step(t); s.value = was; renderer.render(scene, camera) }, go() { S.hold = false }, pose(name, f) { return MOD.evaluate(name, f, { layers: S.layers }) }, bones() { return Object.fromEntries((now?.mesh.bones || []).map((b) => [b.o.name, [+(b.o.rotation.x / DEG).toFixed(2), +(b.o.position.y - b.y).toFixed(4), +(b.o.position.z - b.b0[2]).toFixed(4)]])) }, rest() { for (const b of now?.mesh.bones || []) { b.o.rotation.x = b.x; b.o.position.set(...b.b0) } renderer.render(scene, camera) }, skinned() { let m = null; now?.mesh.root.traverse((o) => { if (o.isSkinnedMesh) m = o }); return m }, get ready() { return !!now } }
