/* Celestra Sanctuary page: isometric camera, the hero of the Celestra Lab (imported, never copied), tap or stick to move. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { celestra } from '../../src/chars/celestra/celestra.js'
import { hair } from '../../src/chars/celestra/hair.js'
import { CLASSES } from '../../src/chars/celestra/poses.js'
import { gear, SLOTS } from '../../src/chars/celestra/gear/gear.js'
import { ARMS, armOf, wield } from '../celestra-lab/arms.js'
import { weapon } from '../celestra-lab/props.js'
import { makeSculpted } from '../../src/chars/mecha/weapons/sculpted.js'
import { armFor } from '../../src/chars/loadout.js'
import { buildWorld, sky } from './world.js'
import { buildProps, fadeTrees } from './props.js'
import { createGuide } from './guide.js'
import { createCrowd } from './crowd.js'

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search)
let cls = CLASSES.find((c) => c.id === Q.get('class')) || CLASSES.find((c) => c.id === 'Arcanist')
const SET = { Sentinel: 'sentinel1', Pathfinder: 'pathfinder1', Arcanist: 'arcanist1', Oracle: 'oracle1' } // everyone starts in set 1; the panel changes it live

const canvas = $('c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }) // alpha: the crowd photographs itself through it
R.setPixelRatio(Math.min(1.75, devicePixelRatio)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap
const S = new THREE.Scene(); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.3
const cam = new THREE.PerspectiveCamera(30, 1, 0.5, 300)
const sun = new THREE.DirectionalLight(0xffe6d2, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03
const rim = new THREE.DirectionalLight(0xb78cff, 1.3); rim.position.set(-6, 5, -8)
S.add(sun, sun.target, rim, new THREE.HemisphereLight(0x9fb4ff, 0x3a2450, 0.5))
const heaven = sky(S, R), world = buildWorld(S)

// ---------------------------------------------------------------- hero
let props, crowd, M, H, G, moving = 'Stand', ready = false
// ---------------------------------------------------------------- set and weapons, as in the Celestra Lab
const TIERS = ['1', '32', '42', '55'], BOWS = ['bow1', 'bow32', 'bow42', 'bow55'], made = {}, bows = {}, carried = []
let ARM, KINDS, LOOK, SETS_OF
let busy = false
const nameOf = (id) => !id ? 'None' : id === 'own' ? 'On' : BOWS.includes(id) ? 'Bow ' + id.slice(3) : armOf(id).name.replace(/^\w+ /, '')
const step = (list, now, d) => list[(list.indexOf(now) + d + list.length) % list.length], pick = (list) => list[Math.floor(Math.random() * list.length)]
const load1 = (set) => made[set] ||= gear(set, M).then((g) => (g.wear([]), g)) // made once, then a change is instant
const tuck = () => S.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.ink && o.material.type === 'MeshStandardMaterial') G.tuck(o) })
async function dress() {
  const G2 = await load1(LOOK.set)
  if (G && G !== G2) G.wear([])
  G = G2; G.wear(new Set(SLOTS)); tuck(); G.reset?.()
}
/** The other sets of the class load behind the player's back. */
async function preload() {
  const mine = cls
  for (const set of SETS_OF) { if (cls !== mine) return; await load1(set); if (!busy) G.wear(new Set(SLOTS)) }
}
async function arm() {
  for (const c of carried.splice(0)) c.drop()
  if (LOOK.weapon === 'own') carried.push(weapon(cls.weapon, M, S))
  if (BOWS.includes(LOOK.weapon)) { // the Lab's bow holds her hand; its wooden shape and string give way to the sculpted bow
    const held = weapon('bow', M, new THREE.Group()), bow = bows[LOOK.weapon] ||= await makeSculpted(LOOK.weapon, { from: new URL('../gen3d-test/weapons/try-real/', import.meta.url).href, line: false, glow: 1.15 })
    for (const c of held.group.children) c.visible = false
    bow.rotation.y = -Math.PI / 2; held.group.add(bow); carried.push({ drop: () => held.drop() })
  }
  for (const id of [LOOK.weapon, LOOK.shield]) if (ARM.includes(id)) carried.push(await wield(id, M))
}
function labels() {
  for (const b of $('look').querySelectorAll('[data-set]')) b.classList.toggle('on', b.dataset.set === LOOK.set)
  for (const k in KINDS) if ($('v-' + k)) $('v-' + k).textContent = nameOf(LOOK[k])
}
/** One change at a time. */
async function change(next, parts) {
  if (!ready || busy) return
  busy = true; Object.assign(LOOK, next); labels(); $('look').classList.add('busy')
  try { if (parts.includes('set')) await dress(); if (parts.includes('arm')) await arm(); localStorage.setItem('sanctuary-look-' + cls.id, JSON.stringify(LOOK)) } finally { busy = false; $('look').classList.remove('busy') }
}
/** The choices of the class on screen, as in the Celestra Lab. */
function controls() {
  ARM = ARMS[cls.id] || []; SETS_OF = TIERS.map((t) => cls.id.toLowerCase() + t)
  KINDS = { weapon: ['', ...ARM.filter((id) => armOf(id).kind !== 'shield')], shield: ['', ...ARM.filter((id) => armOf(id).kind === 'shield')] }
  if (cls.weapon === 'bow') KINDS.weapon = ['', ...BOWS]
  else if (!ARM.length && cls.weapon) KINDS.weapon = ['', 'own'] // the class's own, on or off
  LOOK = { set: SET[cls.id], ...armFor(cls.id, '1') }
  try { Object.assign(LOOK, JSON.parse(localStorage.getItem('sanctuary-look-' + cls.id))) } catch {}
  for (const k in KINDS) if (!KINDS[k].includes(LOOK[k])) LOOK[k] = ''
  $('look').replaceChildren()
  const sets = $('look').appendChild(document.createElement('div'))
  for (const [i, set] of SETS_OF.entries()) Object.assign(sets.appendChild(document.createElement('button')), { textContent: 'Set ' + TIERS[i], onclick: () => change({ set, ...armFor(cls.id, TIERS[i]) }, ['set', 'arm']) }).dataset.set = set
  for (const [key, title] of [['weapon', 'Weapon'], ['shield', 'Shield']]) {
    const list = KINDS[key]
    if (list.length < 2) continue
    const row = $('look').appendChild(document.createElement('div'))
    row.innerHTML = `<button aria-label="Previous ${title}">‹</button><span><small>${title}</small><b id="v-${key}"></b></span><button aria-label="Next ${title}">›</button>`
    row.querySelectorAll('button').forEach((b, i) => { b.onclick = () => change({ [key]: step(list, LOOK[key], i ? 1 : -1) }, ['arm']) })
  }
  Object.assign($('look').appendChild(document.createElement('button')), { className: 'dice', textContent: 'Random', onclick: () => change({ set: pick(SETS_OF), weapon: pick(KINDS.weapon.slice(KINDS.weapon.length > 1 ? 1 : 0)), shield: pick(KINDS.shield) }, ['set', 'arm']) })
  labels()
}
controls()

const hero = () => M.hero, pos = new THREE.Vector3(0, 0, 3.2), air = { speed: 0, wind: 0.5, soft: 1 }
async function load() {
  props = await buildProps(S, world.time, world.moving)
  crowd = createCrowd({ R, S, world, camera: cam, guide: () => guide, hero: () => pos }) // its posts must be there for the floor plan
  crowd.visit = (id) => travel(world.spots.find((s) => s.id === id))
  world.seal(R)   // collision from what is really there, before the hero stands in it
  guide = createGuide({ world, camera: cam, cam, pos, travel }); S.add(guide.trail)
  M = await celestra('female'); await M.face(cls.face); M.build(cls.build)
  H = hair(cls.hair, M, S, cls.color)
  G = await load1(LOOK.set); G.wear(new Set(SLOTS))
  S.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.ink && o.material.type === 'MeshStandardMaterial') G.tuck(o) })
  S.add(M.hero)
  for (const n of ['_Mx_Walk', '_Mx_Run', '_Stand']) M.bake(cls.id + n) // built while the body stands in the middle
  M.hero.position.copy(pos); H.reset?.(); G.reset?.(); M.play(cls.id + '_Stand'); await arm(); ready = true; preload()
  $('load').remove()
  await crowd.load() // the hero is in first; keepers and players follow one by one
}

// ---------------------------------------------------------------- input: keys, stick, tap on the ground
const keys = new Set(), stick = { x: 0, z: 0, id: null, at: null }
let route = null, bound = null, stuck = 0, guide, zoom = 1, overview = false
/** Walk to a point or a place, around whatever stands between; a place opens on arrival. */
function travel(to) {
  if (!ready) return
  route = guide.path(pos.x, pos.z, to.x, to.z); bound = to.name ? to : null; stuck = 0; $('panel').hidden = true; $('places').hidden = true
  if (overview) $('view').click()
  const end = route?.at(-1); if (end) mark.position.set(end.x, 0.06, end.z)
}
const mark = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24), new THREE.MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, depthWrite: false, side: THREE.DoubleSide })); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.06; mark.visible = false; S.add(mark)
addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
const ray = new THREE.Raycaster(), pointers = new Map()
let pinch = 0, tap = null
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); tap = pointers.size === 1 ? [e.clientX, e.clientY, performance.now()] : null })
canvas.addEventListener('pointermove', (e) => { if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, [e.clientX, e.clientY]); if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = THREE.MathUtils.clamp(zoom * pinch / d, 0.55, 1.8); pinch = d } })
const up = (e) => { pointers.delete(e.pointerId); pinch = 0
  if (tap && e.type === 'pointerup' && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 12 && performance.now() - tap[2] < 400) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), cam); const hit = ray.intersectObject(world.ground)[0]; if (hit) travel({ x: hit.point.x, z: hit.point.z }) } tap = null }
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
canvas.addEventListener('wheel', (e) => { zoom = THREE.MathUtils.clamp(zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.55, 1.8) }, { passive: true })
const pad = $('stick'), knob = $('knob')
const drag = (e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), d = Math.max(1, Math.hypot(x, y)); stick.x = x / d; stick.z = y / d; knob.style.transform = `translate(${stick.x * 34}px,${stick.z * 34}px)` }
pad.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); route = null; drag(e) })
pad.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) drag(e) })
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, () => { stick.id = null; stick.x = stick.z = 0; knob.style.transform = '' })

// ---------------------------------------------------------------- places and buttons
let near = null
const INFO = { shop: 'Trade ores and shards for supplies.', forge: 'Upgrade weapons and armor.', quest: 'Take today\'s missions from the Oracle.', gate: 'Deploy to the field.' }
$('use').onclick = () => { if (!near) return; const who = crowd?.speak(near.id); $('title').textContent = near.name; $('who').textContent = who ? `${who.name} · ${who.role}` : ''; $('line').textContent = who ? `“${who.line}”` : ''; if (!who) $('face').hidden = true; $('text').textContent = near.id === 'gate' ? INFO.gate + ' Choose your Arctron mecha.' : INFO[near.id] + ' (Not connected yet in this demo.)'; $('deploy').hidden = near.id !== 'gate'; $('panel').hidden = false }
$('close').onclick = () => { $('panel').hidden = true }
$('view').onclick = () => { overview = !overview; $('view').textContent = overview ? 'Back to hero' : 'View the isle' }
$('where').onclick = () => { $('places').hidden = !$('places').hidden }
for (const s of world.spots) { const b = document.createElement('button'); b.innerHTML = `<b>${s.name}</b><span>${INFO[s.id]}</span>`; b.dataset.id = s.id; b.onclick = () => travel(s); $('places').append(b) }
/** Another class, on the spot: the same body gets her face, hair, set and weapons (as in the Lab, no reload). */
async function become(c) {
  if (!ready || busy || c === cls) return
  busy = true; $('look').classList.add('busy'); for (const q of $('classes').children) q.className = q.textContent === c.id ? 'on' : ''
  try {
    for (const w of carried.splice(0)) w.drop()
    G.wear([]); G = null; H.drop(); cls = c; controls()
    history.replaceState(null, '', '?class=' + c.id)
    await M.face(c.face); M.build(c.build)
    H = hair(c.hair, M, S, c.color); H.reset?.()
    await dress(); await arm()
    moving = 'Stand'; M.play(c.id + '_Stand')
  } finally { busy = false; $('look').classList.remove('busy') }
  preload()
}
for (const c of CLASSES) { const a = document.createElement('a'); a.textContent = c.id; a.href = '?class=' + c.id; a.onclick = (e) => { e.preventDefault(); become(c) }; if (c === cls) a.className = 'on'; $('classes').append(a) }

// ---------------------------------------------------------------- loop
const look = new THREE.Vector3(0, 0.9, 1), eye = new THREE.Vector3()
let shown = 1
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
addEventListener('resize', size); size()

function move(dt) {
  let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x
  let z = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.z
  let push = Math.min(1, Math.hypot(x, z))
  if (push > 0.12) route = null
  else if (route?.length) {
    let d = Math.hypot(route[0].x - pos.x, route[0].z - pos.z)
    while (route.length > 1 && d < 0.25) { route.shift(); d = Math.hypot(route[0].x - pos.x, route[0].z - pos.z) }
    x = route[0].x - pos.x; z = route[0].z - pos.z
    if (route.length === 1 && d < 0.15) { route = null; push = 0; if (bound && near?.id === bound.id) $('use').click(); bound = null } else push = route.length === 1 && d < 1.2 ? 0.4 : 1
  }
  else push = 0
  const gait = push === 0 ? 'Stand' : push < 0.6 || keys.has('ShiftLeft') ? '_Mx_Walk' : '_Mx_Run', speed = gait === 'Stand' ? 0 : gait === '_Mx_Walk' ? 1.4 : 4.2
  if (speed) {
    const d = Math.hypot(x, z), step = route ? Math.min(speed * dt, d) : speed * dt, dx = x / d * step, dz = z / d * step, was = pos.clone()
    if (world.walk(pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz } else if (world.walk(pos.x + dx, pos.z)) pos.x += dx; else if (world.walk(pos.x, pos.z + dz)) pos.z += dz
    stuck = route && was.distanceTo(pos) < step * 0.3 ? stuck + dt : 0
    if (stuck > 0.5) { const end = route.at(-1); route = stuck > 2 ? null : guide.path(pos.x, pos.z, end.x, end.z) }
    const want = Math.atan2(x, z), a = hero().rotation.y; hero().rotation.y = a + Math.atan2(Math.sin(want - a), Math.cos(want - a)) * Math.min(1, dt * 12)
  }
  const next = gait === 'Stand' ? 'Stand' : gait
  if (next !== moving) { moving = next; M.play(cls.id + (next === 'Stand' ? '_Stand' : next)) }
  hero().position.copy(pos); mark.visible = !!route
}

let last = performance.now()
function frame(now, step) {
  const dt = step ?? Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now
  world.update(now / 1000)
  if (ready) {
    move(dt); fadeTrees(props.trees, pos, dt); M.update(dt); for (const c of carried) c.update?.(M.now, M.act.time); H.update(dt, air); G?.update?.(dt, air)
    const found = world.spots.find((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 1.6) || null
    if (found !== near) { near = found; $('use').hidden = !near; if (near) $('use').textContent = 'Enter ' + near.name; else $('panel').hidden = true }
  }
  // camera: fixed isometric angle that follows the hero; a narrow screen stands further back
  shown += ((overview ? 6.6 : zoom) - shown) * Math.min(1, dt * 4)
  const want = overview ? new THREE.Vector3(0, 0.5, -3) : new THREE.Vector3(pos.x, 0.9, pos.z - 0.6)
  look.lerp(want, Math.min(1, dt * 5))
  const far = 13.6 * shown * Math.max(1, 0.95 / cam.aspect), pitch = 43 * Math.PI / 180
  eye.set(look.x, look.y + Math.sin(pitch) * far, look.z + Math.cos(pitch) * far); cam.position.copy(eye); cam.lookAt(look); heaven.position.copy(eye)
  sun.position.set(look.x + 9, 18, look.z + 8); sun.target.position.set(look.x, 0, look.z)
  cam.updateMatrixWorld(); if (ready) guide.update(route, now / 1000, hero().rotation.y)
  crowd?.update(now / 1000, dt, !$('panel').hidden)
  R.render(S, cam)
}
R.setAnimationLoop((t) => frame(t))
load().catch((e) => { console.error(e); $('load').textContent = 'Could not load the hero: ' + e.message })

/** For tests: put the hero somewhere and run the clock without waiting for the screen. */
window.__sanctuary = { R, S, cam, world, pos, keys, get crowd() { return crowd }, get M() { return M }, get ready() { return ready }, teleport(x, z) { pos.set(x, 0, z); look.set(x, 0.9, z - 0.6); H?.reset?.() }, go(x, z) { travel({ x, z }) }, travel, get route() { return route }, get guide() { return guide }, run(sec) { let t = performance.now(); for (let i = 0; i < sec * 60; i++) { t += 1000 / 60; frame(t, 1 / 60) } }, overview(v) { overview = v; shown = v ? 6.6 : zoom } }
