import { hudSkin } from './hud-skin.js'
import { fieldSkills } from './field-skills.js'
/* ---------- the old game is the brain, this scene is the picture ----------
 * Fight, AUTO, waves and HUD: src/arcade-rig. Heroes, their combos, turns and weapon light: the very same bodies as in the field (city/combat-mecha.js).
 * Slashes, shots and ground hits: the field's own effect layer (city/combat-vol.js). Here they are only looked at through this camera, so nothing is loaded or animated twice.
 * The game state is read, never written (co-op compares that state). ?crowd=10 = test the zoom with ten players' places. */
const PXM = 228, UNIT = 680 / 1.93 // field px per metre of this scene; field px per metre of a hero
const LANE = 430, X3 = (X) => X / PXM, Z3 = (z) => 1.5 - (z - 60) / LANE
const TILE = 22, tiles = [], CROWD = Number(QP.get('crowd')) || 0, clean = (v, d) => (Number.isFinite(v) ? v : d)
renderer.autoClear = false
renderer.info.autoReset = false

/* the scenery of the prototype as one tile, repeated along the whole field */
await Promise.all([treeReady, groundReady, backdropReady])
const backdrop = scene.children.filter((o) => o.isMesh && o.material.uniforms?.uTint)
/* Trees and plants are flat pictures drawn over each other: all five tiles in one list, the furthest first, else the foot of a far tree floats in front of a near one. One draw call each instead of five. */
const flora = scene.children.filter((o) => o.isMesh && o.geometry.attributes.aBase)
for (const mesh of flora) {
  const g = mesh.geometry, A = g.attributes, order = []
  for (let i = -2; i <= 2; i++) for (let q = 0; q < g.index.count / 6; q++) order.push([A.aBase.array[q * 12 + 2], i, q])
  order.sort((a, b) => a[0] - b[0])
  for (const [name, at] of Object.entries(A)) {
    const n = at.itemSize * 4, out = new Float32Array(order.length * n)
    order.forEach(([, i, q], k) => { out.set(at.array.subarray(q * n, q * n + n), k * n); if (name === 'aBase') for (let v = 0; v < 4; v++) out[k * n + v * 3] += i * TILE })
    g.setAttribute(name, new THREE.BufferAttribute(out, at.itemSize))
  }
  g.setIndex(order.flatMap((_, k) => [0, 1, 2, 0, 2, 3].map((v) => k * 4 + v)))
}
{ // open sky behind the forest, for the far boss camera
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 70), new THREE.ShaderMaterial({ depthWrite: false, toneMapped: false, uniforms: { uFog: { value: FOG_DISPLAY.clone() } },
    vertexShader: 'varying float y; void main() { y = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uFog; varying float y; void main() { gl_FragColor = vec4(mix(uFog, uFog * vec3(0.42, 0.5, 0.47), smoothstep(1.0, 17.0, y)), 1.0); }' }))
  sky.position.set(0, 20, -13.9); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky); backdrop.push(sky)
}
const tileParts = scene.children.filter((o) => o.isMesh && o !== ground && !backdrop.includes(o) && !flora.includes(o) && o.position.x === 0 && o.geometry.attributes.position.count > 40)
for (let i = -2; i <= 2; i++) {
  const g = new THREE.Group()
  for (const part of tileParts) { const c = i ? part.clone() : part; c.frustumCulled = false; g.add(c) }
  g.userData.i = i; scene.add(g); tiles.push(g)
}
scene.add(keyLight.target)

/* ---------- enemies: each kind is loaded once, every enemy is a copy that is used again ---------- */
const [POSE, { clone: cloneRig }] = await Promise.all([import('../city/enemies3d-pose.js'), import('three/addons/utils/SkeletonUtils.js')])
CAM.lookY = 1.45 // aim at the chest, so a tall hero keeps its head
CAM.pitch = 15 * DEG // low, like a side-scrolling brawler (user chose this 2026-12-28): faces are seen, not backs
const KIND = { // motion module, model, turn from the camera in degrees (90 = pure side view; 45 with the low camera, user's choice), middle of the body
  puff: ['puffling-motion', 'puffling/puffling_rig.glb', 45, 240], hopper: ['hopper-motion', 'hopper/hopper_rig.glb', 45, 235], boar: ['leafboar-motion', 'boar/boar_rig.glb', 45, 262],
  imp: ['twigimp-motion', 'twig_imp/twig_imp.glb', 36, 235], boss: ['behemoth-motion', 'lumora_behemoth/lumora_behemoth.glb', 36, 190],
}
const kinds = {}, foes = new Map(), spare = {}
const loadKind = (k) => kinds[k] ||= (async () => {
  const [file, glb, turn, mid] = KIND[k]
  const [M, gltf] = await Promise.all([import(`../enemies-lab/${file}.js`), new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/enemies3d/' + glb)])
  return kinds[k] = Object.assign(Promise.resolve(), { ok: { M, base: gltf.scene, turn, mid, names: POSE.poseNames(M) } })
})().catch((e) => console.warn('enemy not loaded', k, e))
function newFoe(k) {
  const root = cloneRig(kinds[k].ok.base), flash = { value: 0 }, mats = new Map(), bones = []
  root.traverse((o) => {
    if (o.isBone) bones.push({ o, y: o.position.y, x: o.rotation.x, b0: o.position.toArray() })
    if (!o.isMesh) return
    o.frustumCulled = false; o.castShadow = o.receiveShadow = true
    const own = (m) => { if (!mats.has(m)) { const c = m.clone(); addFlash(c, flash); mats.set(m, c) } return mats.get(m) }
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material)
  })
  const g = () => new THREE.Group(), [holder, mover, facing, body, piv, inner, off, sq] = Array.from({ length: 8 }, g)
  holder.add(mover); mover.add(facing); facing.add(body); body.add(piv); piv.add(inner); inner.add(off); off.add(sq); sq.add(root); scene.add(holder)
  return { k, holder, actor: { mover, facing, body, piv, inner, off, sq }, mesh: { root, bones, flash, materials: [...mats.values()] }, shadow: addBlob(0, 0, k === 'boss' ? 5 : 1.3, k === 'boss' ? 3.4 : 0.9, 0.45) }
}
const OPEN = { puff: [60, 25], boar: [60, 10] } // widest jaw, extra head lift in degrees; the Hopper has no inside of a mouth, Twig Imp and Boss do not open theirs
const jawAt = new THREE.Vector3()
let step = 1 // game ticks since the last picture
let wallT = 0, movedAt = 0
function drawFoe(f) {
  let s = foes.get(f)
  if (!s) {
    if (!kinds[f.k]?.ok) return void loadKind(f.k)
    foes.set(f, s = (spare[f.k] ||= []).pop() || newFoe(f.k)); s.way = null; s.open = s.push = 0
  }
  if (!f.e?.pose || !f.en?.def) return
  const { M, turn, mid, names } = kinds[f.k].ok
  let right = st.dir * (f.face ?? 1) < 0
  const x = X3(st.fx2w(f.e.x) - (f.way || -1) * (f.d.off || 0)), z = Z3(f.z), up = Math.max(0, -f.e.y / PXM)
  if (f.k === 'boar' && !f.rush && (!f.e.clip || f.e.clip === 'atk')) { // the game only turns it while it is free, so a hero who passed it gets bitten at from behind; turn the picture to the nearest hero
    let near = null
    for (const h of slots.values()) if (!h.dead && (!near || Math.abs(h.x - x) < Math.abs(near.x - x))) near = h
    if (near && Math.abs(near.x - x) > 0.3) right = near.x > x
  }
  s.holder.position.set(x, terrainH(x, z) + up, z); s.holder.scale.setScalar(1.32 * (f.k === 'boss' ? 0.903 : 1) * (f.size / f.d.size))
  s.shadow.position.set(x, 0, z)
  const pose = POSE.fieldPose(f, M, names), al = (f.e.pose.al ?? 1) * f.fade
  const way = right ? 1 : -1; s.way = s.way == null ? way : s.way + clamp(way - s.way, -2 * step / 8, 2 * step / 8) // turning round takes 0.13 s and passes the camera, no flip
  const seen = f.k === 'boss' || f.k === 'imp' ? 0 : Math.atan2(camera.position.x - x, camera.position.z - z) // same angle to the eye at the edge of the picture as in the middle
  s.actor.facing.rotation.set(0, s.way * turn * DEG + seen, 0)
  if (f.k === 'puff') { pose.sq = 1 + (pose.sq - 1) * 0.5; pose.sx = 1 + (pose.sx - 1) * 0.5 } // in 3D the full squash of the drawing looks like growing and shrinking
  M.applyRoot(s.actor, pose, { axis: 'x', home: [0, 0, 0], forward: [right ? 1 : -1, 0, 0], travel: 0, mid: (f.en.def.mid || mid) * M.PX2M })
  M.poseBones(s.mesh, pose, f.en.def.k * M.PX2M)
  const wide = OPEN[f.k]
  if (wide) { // this camera looks down on the snout and hides the open mouth: open it wider, lift the head with it, close it slower
    const thrown = /^(hit|air|air2|launch|crash|down|dead)$/.test(f.e.clip) || f.dead // then the lab's own loose jaw and head are used as they are
    s.open = Math.max(thrown ? 0 : clamp(pose.jaw || pose.jw || 0, 0, 1), (s.open || 0) - (thrown ? 0.15 : 0.06) * step)
    const bone = s.bone ||= Object.fromEntries(s.mesh.bones.map((b) => [b.o.name, b.o]))
    bone.jaw.rotation.x = Math.max(bone.jaw.rotation.x, s.open * wide[0] * DEG); bone.head.rotation.x -= s.open * wide[1] * DEG
  }
  if (f.k === 'boar') { // the 3D Boar is longer than its drawing and bites 1.4 m forward: hold its snout in front of the hero, not inside (picture only, not the fight)
    let need = 0
    if (f.e.clip === 'atk') {
      s.holder.updateWorldMatrix(true, true)
      const jx = s.mesh.bones.find((b) => b.o.name === 'jaw').o.getWorldPosition(jawAt).x
      for (const h of slots.values()) if ((h.x - x) * way > 0 && Math.abs(h.z - z) < 1.3) need = Math.max(need, 1.9 - (h.x - jx) * way)
    }
    s.push = (s.push || 0) + (Math.min(need, 2.4) - (s.push || 0)) * Math.min(1, (need > (s.push || 0) ? 0.45 : 0.12) * step)
    s.holder.position.x = s.shadow.position.x = x - way * s.push
    s.holder.position.z = s.shadow.position.z = z + 0.35 * Math.min(1, s.push)
  }
  s.mesh.flash.value = f.e.flash > 2 ? (f.d.boss ? 0.16 : 0.6) : 0
  for (const m of s.mesh.materials) { const see = al < 0.999; if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true } m.opacity = al }
  s.holder.visible = al > 0.01; s.shadow.visible = al > 0.05
}

/* ---------- telegraphs ---------- */
const rings = Array.from({ length: 10 }, () => makeTelegraph('circle'))
function drawMarks() {
  let i = 0
  for (const m of st.marks) if (i < rings.length && m.t > 0 && !m.hide) setCircle(rings[i++], X3(m.x), Z3(m.z), m.r / PXM, clamp(m.t / (m.T || 70), 0, 1), 0.95)
  for (; i < rings.length; i++) rings[i].group.visible = false
}

/* ---------- heroes ----------
 * Stage.drawHero of combat-mecha.js poses body, combo, turn and light, then paints a picture for the 2D field. It runs as it is; only the painting goes nowhere, and the same body is drawn here. */
const nowhere = new Proxy({}, { get: (o, k) => (k === 'drawingBufferWidth' ? 915 : k === 'drawingBufferHeight' ? 412 : k === Symbol.toPrimitive ? () => 0 : () => ({})) })
const FXL = 5, HC = new THREE.PerspectiveCamera(), slots = new Map(), m4 = new THREE.Matrix4()
HC.matrixAutoUpdate = HC.matrixWorldAutoUpdate = false
let mirrored = false
const setMat = renderer.state.setMaterial // a hero facing left is a mirror image, so front and back faces swap
renderer.state.setMaterial = (m, cw) => setMat(m, mirrored && m.depthTest && !renderer.getRenderTarget() ? !cw : cw)
function mute() { const R = window.COMBAT3D?.studio?.R; if (R && !R.muted) { R.muted = true; R.render = R.compile = R.setSize = () => {} } } // the 2D field's own picture of the heroes is not needed
function adopt(h) {
  const a = window.COMBAT3D.actors.get(h.i + ':' + h.cls)
  if (!a) return null
  a.S.environment = scene.environment
  for (const r of a.fxRoots) r.traverse((o) => { if (o.isLight) o.layers.enable(FXL); else o.layers.set(FXL) })
  for (const l of Object.values(a.lights)) l.layers.enable(FXL)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  floor.position.y = 0.03; floor.receiveShadow = true; floor.layers.set(FXL); floor.renderOrder = -1; a.S.add(floor)
  const w0 = a.P.weapon // the slash layer thinks in the old camera (17 degrees); give it the place of the blade as this camera sees it
  const T = Math.tan(CAM.pitch), C17 = Math.cos(17 * DEG), S17 = Math.sin(17 * DEG), lift = (v) => (v?.isVector3 ? v.clone().setY((v.y - v.z * (T - S17)) / C17) : v)
  a.P.weapon = () => { const w = w0(); if (!slashPhase) return w; const o = { ...w }; for (const k of ['a', 'b', 'muzzle', 'guard', 'dir']) o[k] = lift(w[k]); return o }
  const s = { a, floor, blob: addBlob(0, 0, 1.5, 0.95, 0.34), x: 0, y: 0, z: 0, s: 1 }
  slots.set(h, s)
  return s
}
let slashPhase = false
const drawHero = () => st.constructor.prototype.drawHero.call(st)
function poseHeroes() {
  const gl = st.gl, ground0 = st.ground
  st.gl = nowhere
  st.ground = (X, z) => [(X - st.view0) / 1450, z * 0.155 * st.proj(st.z) * st.K * 16 / 9] // depth of this lane, so the feet do not slide
  try { for (const h of st.party) st.as(h, drawHero) } finally { st.gl = gl; delete st.ground; if (st.ground !== ground0) st.ground = ground0 }
  for (const h of st.party) {
    const s = slots.get(h) || adopt(h)
    if (!s) continue
    st.as(h, () => { s.x = X3(st.wx); s.z = Z3(st.z); s.s = UNIT * (st.hs || 1) / PXM; s.dead = st.dead })
    s.y = terrainH(s.x, s.z)
    s.blob.position.set(s.x, 0, s.z)
  }
}
/* A pilot from the Celestra Sanctuary fights as Celestra: the mecha bodies stay (the fight is theirs) but are not shown. */
const CEL = QP.get('from') === 'sanctuary', CEL_LEAD = QP.get('cel')
if (CEL) { // the HUD is the field's: give its three heroes their Celestra names
  const NAMES = { Warrior: 'Sentinel', Ranger: 'Pathfinder', Technician: CEL_LEAD || 'Oracle' }
  const rename = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, v = n.nodeValue.replace(/\b(Warrior|Ranger|Technician)\b/g, (k) => NAMES[k]); if (v !== n.nodeValue) n.nodeValue = v } }
  setInterval(rename, 400)
}
/* and no gun or axe noises: bow, magic and sword instead (made here, nothing to download) */
if (CEL) window.sfxSwap = (n, v, pan, ctx, out) => {
  if (n === 'swingaxe') { window.ArcadeSfx.play('swing1', v, 1, pan); return true }
  if (n === 'chop') { window.ArcadeSfx.play('cut', v, 1, pan); return true }
  if (!/^(shot1|shot2|shotbig|ray|bullet|charge)$/.test(n)) return false
  const t = ctx.currentTime, p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); p.connect(out)
  const env = (node, peak, len, at = t) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak * v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len); node.connect(g); g.connect(p); node.start(at); node.stop(at + len + 0.02) }
  const tone = (type, from, to, peak, len, at = t) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len); env(o, peak, len, at) }
  const air = (from, to, peak, len, at = t) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (len + 0.05)), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const q = ctx.createBufferSource(), f = ctx.createBiquadFilter(); q.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len); q.connect(f); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak * v, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len); f.connect(g); g.connect(p); q.start(at); q.stop(at + len) }
  const bow = window.sfxWho !== 'technician', big = n === 'shotbig' || n === 'ray'
  if (n === 'charge') { if (bow) tone('sawtooth', 70, 140, 0.05, 0.3); else tone('sine', 300, 900, 0.14, 0.35) }
  else if (n === 'bullet') { if (bow) { tone('triangle', 190, 60, 0.35, 0.09); air(900, 300, 0.25, 0.07) } else { tone('sine', 700, 180, 0.2, 0.14); air(2400, 600, 0.12, 0.12) } }
  else if (bow) { tone('triangle', big ? 160 : 240, 70, big ? 0.55 : 0.4, big ? 0.3 : 0.16); tone('square', 520, 190, 0.05, 0.08); air(1200, big ? 6000 : 3600, big ? 0.5 : 0.3, big ? 0.45 : 0.2, t + 0.01) } // the string, then the arrow leaving
  else { tone('sine', big ? 520 : 880, big ? 130 : 440, 0.22, big ? 0.5 : 0.22); tone('sine', 1320, 660, 0.09, 0.2); air(3000, 900, 0.1, 0.2) } // a bolt of light
  return true
}
/* her body, sets and weapons take some seconds to load: say so instead of showing an empty field */
let celWait = null
function celLoading() {
  const all = slots.size && [...slots.values()].every((s) => s.cel?.ready)
  if (!celWait) { celWait = document.body.appendChild(document.createElement('div')); celWait.textContent = 'Summoning your heroes…'; celWait.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#0b0818;color:#e3c4ff;font:600 20px system-ui,sans-serif' }
  if (all || performance.now() > 60000) celWait.style.display = 'none'
}
function celPose(dt) {
  for (const [h, s] of slots) {
    if (!s.cel) { // the first pictures show nobody until the body is in
      s.cel = { ready: null }
      import(/* @vite-ignore */ new URL('/hud-preview/field-alt/field-celestra.js', location.href).href)
        .then((m) => m.body(h.cls, h === st.lead ? CEL_LEAD : null)).then((b) => { s.a.S.add(b.group); s.cel.ready = b }).catch((e) => console.error('[celestra]', e))
    }
    for (const o of s.a.S.children) if (!o.isLight && o !== s.floor && o !== s.cel.ready?.group) o.visible = false // (the mecha's muzzle flashes and beams too)
    if (s.cel.ready) st.as(h, () => s.cel.ready.step(s, st.mv, st.f || 0, dt))
  }
}
/** This camera, seen from inside one hero's own space. */
function heroView(s) {
  const e = camera.matrixWorld.elements, k = s.s, mir = s.a.mirror
  m4.copy(camera.matrixWorld); m4.elements[12] = (e[12] - s.x) / k; m4.elements[13] = (e[13] - s.y) / k; m4.elements[14] = (e[14] - s.z) / k
  if (mir) for (const i of [0, 4, 8, 12]) m4.elements[i] *= -1
  HC.position.setFromMatrixPosition(m4) // the skill effects face the camera by its position
  HC.matrixWorld.copy(m4); HC.matrixWorldInverse.copy(m4).invert()
  HC.fov = camera.fov; HC.aspect = camera.aspect; HC.near = camera.near / k; HC.far = camera.far / k; HC.updateProjectionMatrix()
  mirrored = mir
}

/* ---------- slashes, shots, ground hits: the scene of combat-vol.js through this camera ---------- */
const VC = new THREE.Camera(), FIELD = new THREE.Matrix4().set(1 / PXM, 0, 0, 0, 0, 1 / PXM, 0, 0.04, 0, 0, -1 / LANE, 1.5 + 60 / LANE, 0, 0, 0, 1)
VC.matrixAutoUpdate = VC.matrixWorldAutoUpdate = false
function hookSlashes() {
  const F = window.FX3D
  if (!F?.gl || F.hooked) return
  F.hooked = true; F.gl.domElement.style.display = 'none'; F.gl.setSize = F.gl.clear = () => {}
  window.COMBAT3D.onHero = null // real depth hides what is behind a body, no picture masks needed
  F.gl.render = (S) => { if (CEL) return; /* the Arctron shots, tracers and slashes: her own effects are the workshop's */ VC.projectionMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(FIELD); VC.projectionMatrixInverse.copy(VC.projectionMatrix).invert(); renderer.render(S, VC) }
}

/* ---------- camera: one player close, more players and a wider fight further away ---------- */
const view3 = { x: 0, z: 0, d: 0, yaw: 0, lead: 0, kick: 0, was: 0, vx: 0, vz: 0, vd: 0 }
/* a short zoom on whoever winds up an ultimate (the Warrior's Worldbreaker, the others' heavy move), then back to normal */
const zoom = { k: 0, x: 0, z: 0, who: null }
const winding = (h) => {
  if (h.cls === 'warrior') { const c = skills.kits.get(h); return !!(c?.cur?.ultimate && c.t < c.cur.leap) }
  let yes = false
  st.as(h, () => { const m = st.mv; yes = !!m && m === st.set.moves.heavy && st.f < (m.active?.[0] ?? m.hit?.[0] ?? 0) })
  return yes
}
function ultZoom(dt) {
  if (zoom.who && !winding(zoom.who)) zoom.who = null
  zoom.who ||= (winding(st.lead) ? st.lead : st.party.find((h) => !h.dead && winding(h))) || null
  const s = zoom.who && slots.get(zoom.who)
  if (s) { if (zoom.k < 0.02) { zoom.x = s.x; zoom.z = s.z } zoom.x += (s.x - zoom.x) * Math.min(1, dt * 8); zoom.z += (s.z - zoom.z) * Math.min(1, dt * 8) }
  zoom.k += ((s ? 1 : 0) - zoom.k) * (1 - Math.exp(-(s ? 7 : 3.5) * dt))
  return zoom.k
}
function aim(dt) {
  const big = st.foes.find((f) => f.d.boss && !f.gone), pts = [], me = slots.get(st.lead)
  if (!me) return
  for (const s of slots.values()) if (!s.dead && Math.abs(s.x - me.x) < 4.5) pts.push([s.x, s.z]) // like a brawler: the camera stays with the fight around the led hero, a straggler may leave the picture
  if (!pts.length) pts.push([me.x, me.z])
  for (let i = pts.length; i < CROWD; i++) pts.push([me.x + Math.sin(i * 2.4) * (2 + i * 0.75), clamp(me.z + Math.cos(i * 1.7) * 1.6, -2.9, 1.5)])
  const n = pts.length
  for (const f of st.foes) if (!f.dead && !f.asleep && !f.d.boss) { const x = X3(st.fx2w(f.e.x)); if (Math.abs(x - me.x) < 4) pts.push([x, Z3(f.z)]) }
  const run = dt ? clamp((me.x - view3.was) / dt, -6, 6) : 0; if (dt) view3.was = me.x
  view3.lead += (clamp(run * 0.55, -2.2, 2.2) - view3.lead) * (1 - Math.exp(-1.8 * dt)) // the camera looks ahead of a runner
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); let x0 = Math.min(...xs), x1 = Math.max(...xs)
  if (big) { const b = X3(st.fx2w(big.e.x) - (big.way || -1) * (big.d.off || 0)); x0 = Math.min(x0, b - 5); x1 = Math.max(x1, b + 5) }
  const T = 2 * Math.tan(CAM.fov * DEG / 2), wide = T * camera.aspect
  // the HUD covers the left and right edges, so the group gets the middle two thirds of the picture
  const need = Math.max((x1 - x0 + 2.4) / (wide * 0.66), (Math.max(...zs) - Math.min(...zs)) * Math.sin(CAM.pitch) / T / 0.5 + 4, 11 + (n - 1), big ? 30 : 0)
  const goal = clamp(need, 11, 38), fx = clamp((x0 + x1) / 2, me.x - goal * wide * 0.3, me.x + goal * wide * 0.3), fz = clamp((Math.min(...zs) + Math.max(...zs)) / 2 - 0.9, -2.4, 0)
  if (!view3.d) Object.assign(view3, { x: fx, z: fz, d: goal, was: me.x })
  // soft springs: the camera starts and stops gently, the way a person would move it
  const spring = (k, v, to, w) => { const q = Math.exp(-w * dt), o = view3[k] - to, j = (view3[v] + w * o) * dt; view3[k] = to + (o + j) * q; view3[v] = (view3[v] - w * j) * q }
  spring('x', 'vx', fx + view3.lead, 3.4); spring('z', 'vz', fz, 3); spring('d', 'vd', goal, goal > view3.d ? 2.8 : 1.1) // out quickly, back in slowly, so it never pumps
  // the old field shakes its picture while painting; that painting is skipped here, so the shake is made here from the same number
  const hit = Math.max(0, ...st.party.map((h) => clean(h.shake, 0) * (h.stop ? 1.7 : 1))), sh = Math.min(hit, 16) * 0.55 * view3.d / 16, q = [Math.sin(st.T * 2.3) * sh, Math.cos(st.T * 2.9) * sh * 0.7]
  view3.kick += (Math.min(hit / 14, 1) * 0.045 - view3.kick) * (1 - Math.exp(-(hit ? 16 : 5) * dt)) // a heavy hit pulls the camera in for a moment
  view3.yaw += (clamp(view3.vx * 1.5 + (me.x - view3.x) * 0.9, -7, 7) * DEG - view3.yaw) * (1 - Math.exp(-2.2 * dt)) // it turns towards the action, so near and far slide past each other
  const u = ultZoom(dt), far = view3.d * (1 - view3.kick), d = far + (Math.min(far, Math.max(9.5, far * 0.45)) - far) * u, flat = d * Math.cos(CAM.pitch)
  const cx = view3.x + (zoom.x - view3.x) * u, cz = view3.z + (zoom.z - view3.z) * u
  camera.position.set(cx - Math.sin(view3.yaw) * flat + q[0] / PXM, d * Math.sin(CAM.pitch) + q[1] / PXM, cz + Math.cos(view3.yaw) * flat)
  camera.lookAt(cx, CAM.lookY + (big ? 1.03 * (1 - u) : 0) + 0.45 * u, cz)
  camera.near = d * 0.36; camera.far = d * 4 + 30; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true)
  scene.fog.near = far * 1.12 - (far - d); scene.fog.far = far * 2.05 - (far - d)
  for (const m of floraMats) { m.uniforms.uFogNear.value = scene.fog.near; m.uniforms.uFogFar.value = scene.fog.far; m.uniforms.uTime.value = st.T / 60 }
  const at = Math.round(view3.x / TILE)
  for (const g of tiles) g.position.x = (at + g.userData.i) * TILE
  for (const m of flora) m.position.x = at * TILE
  ground.position.x = view3.x
  for (const b of backdrop) b.position.x = view3.x * 0.96
  keyLight.position.set(view3.x - 4.6, 8.5, 6.2); keyLight.target.position.set(view3.x, 0, 0)
}
let VW = 0, VH = 0, level = ''
function fitView() {
  const g = window.COMBAT3D?.gfx || 'high'
  if (g !== level) { level = g; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, { high: 2, medium: 1.5, low: 1 }[g])); keyLight.castShadow = g !== 'low'; VW = 0 }
  const w = view.clientWidth || innerWidth, h = view.clientHeight || innerHeight
  if (w === VW && h === VH) return
  VW = w; VH = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
}

/* ---------- places on the screen for the HUD ---------- */
const _p = new THREE.Vector3(), project = (x, y, z) => { _p.set(x, y, z).project(camera); return [_p.x, _p.y] }
const hud = {
  head(h) { const s = slots.get(h); return s ? project(s.x, s.dead ? 1.4 : 3.3, s.z) : [9, 9] },
  foeHead(f) { return project(X3(st.fx2w(f.e.x)), f.d.boss ? 9 : 2, Z3(f.z)) },
  screen(x, y) { const f = this.cur, [nx, ny] = project(X3(this.fx2w(x)), clamp(-y / PXM * 0.45, 0.4, 3), Z3(f ? f.z : this.z)); return [(nx + 1) / 2 * VW, (1 - ny) / 2 * VH + (VH < 500 ? 55 : 0)] },
}

const skills = fieldSkills({ st, slots, layer: FXL, PXM, laneZ: Z3 }) // the Berserker skills of the skill lab on the Warrior

const dressHud = hudSkin({ st, skills }) // skill icons and frames

/* ---------- one picture ---------- */
let on = false, lastT = -1
function draw() {
  slashPhase = false
  const ticks = lastT < 0 ? 1 : clamp(st.T - lastT, 0, 8); lastT = st.T; step = ticks
  fitView()
  st.camera(); st.view0 = st.sc.x; st.hor = st.sc.h ?? st.horBase
  poseHeroes()
  skills.frame(ticks)
  // her motions run on the clock, not the fight's ticks: a hit-stop must not freeze them
  const wall = performance.now(); if (ticks) movedAt = wall
  if (CEL) celLoading()
  if (CEL) celPose(wall - movedAt > 250 ? 0 : Math.min(0.05, (wall - wallT) / 1000))
  wallT = wall
  dressHud()
  const alive = new Set(st.foes)
  for (const [f, s] of foes) if (!alive.has(f)) { s.holder.visible = s.shadow.visible = false; spare[s.k] ||= []; spare[s.k].push(s); foes.delete(f) }
  for (const f of st.foes) drawFoe(f)
  drawMarks()
  aim(ticks / 60)
  camera.position.y += skills.rise; camera.updateMatrixWorld()
  renderer.info.reset(); renderer.clear()
  for (const s of slots.values()) { heroView(s); HC.layers.set(0); renderer.render(s.a.S, HC) }
  mirrored = false
  renderer.render(scene, camera)
  renderer.shadowMap.autoUpdate = false // the shadows of the first pass are still right
  for (const [h, s] of slots) { heroView(s); HC.layers.set(FXL); if (!CEL) skills.paint(h, renderer, s.a.S, HC) }
  renderer.shadowMap.autoUpdate = true; mirrored = false
  slashPhase = true // combat-vol.js draws right after this
}

/* ---------- start: heroes, enemies and scenery load at the same time ---------- */
takeOver(() => { mute(); if (on) draw(); return on })
renderer.debug.checkShaderErrors = QP.has('debug')
await Promise.all([gameReady, loadKind('puff').then(() => { (spare.puff ||= []).push(newFoe('puff')); return renderer.compileAsync(scene, camera) })]) // the graphics chip prepares the scene while the heroes load
await Promise.all([...window.COMBAT3D.actors.values()].map((a) => renderer.compileAsync(a.S, HC)))
const T0 = performance.now(); mute(); hookSlashes()
Object.assign(st, hud)
on = true; draw(); const T1 = performance.now(); draw()
document.body.classList.remove('boot3d')
window.__GAME3D__ = { zoom, skills, st, slots, foes, scene, camera, renderer, view3, startMs: [T0, T1, performance.now()].map(Math.round), readyAt: Math.round(performance.now()) }
for (const k of ['hopper', 'boar', 'imp', 'boss']) { await loadKind(k); (spare[k] ||= []).push(newFoe(k)); spare[k][0].holder.visible = spare[k][0].shadow.visible = false }
