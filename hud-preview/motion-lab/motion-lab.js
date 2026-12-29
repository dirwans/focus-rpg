/* Motion workshop: the 3D mecha performs the moves of the fight, next to the 2D rig that leads it. Only for motion; bodies and gear are made in mecha-lab. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, SETS, WORN } from '../../src/chars/mecha/mecha.js'
import { WEAPONS, weaponsOf } from '../../src/chars/mecha/weapons/library.js'
import { combatPose, TUNE } from './combat-pose.js'
import { combatFx, tint } from './combat-fx.js'

const $ = (i) => document.getElementById(i), cv = $('c'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true })
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true
const S = new THREE.Scene(); S.background = new THREE.Color(0x1b2030); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.55
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60), orb = new OrbitControls(cam, cv); orb.enableDamping = true
const key = new THREE.DirectionalLight(0xfff1e0, 1.8), rim = new THREE.DirectionalLight(0xb8a2ff, 1.6), cool = new THREE.DirectionalLight(0x9ab4ff, 0.8); key.position.set(2.2, 5, 4); rim.position.set(-3, 2, -3); cool.position.set(-3, 2.5, 2.5)
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; S.add(key, rim, cool)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x232a3c, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; const grid = new THREE.GridHelper(14, 56, 0x47536f, 0x2d364c); grid.position.y = 0.002; S.add(floor, grid)
const post = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 6, 20), new THREE.MeshStandardMaterial({ color: 0x8a4a44, roughness: 0.8 })); post.castShadow = true; S.add(post)

const { Rig, HOME } = window.ArcadeRig, rig = new Rig($('cv'), { move: (n, m) => { if (m && !m.home) mark(m) } }); rig.opt.flash = false; rig.cls = 'warrior'
const M = await mecha({ bodies: ['warrior', 'ranger', 'technician'] }), P = combatPose(M); S.add(P.outer); const FX = combatFx(S); for (const s of WORN) M.on[s] = '42'
const CLS = { warrior: 'Warrior', ranger: 'Ranger', technician: 'Technician' }, ONLY2D = { ranger: 'rg32', technician: 'tc32' } // the 2D rig has one set for these two
/** The same weapon in the 2D rig; launchers have no 2D art, a rifle stands in. */
const TWIN = (id) => ({ sword1a: 'sword1', sword1b: 'sword2', sword1c: 'sword3', sword1d: 'sword4', blood55: 'sword55', lava55: 'sword55', none: 'none' })[id] || id.replace('launcher', 'gun'), SH = { shield1: 's1', shield10: 's1', shield32: 's2', shield42: 's2', shield55: 's3' }
const MOVES = ['light', 'side', 'back', 'medium', 'diag', 'special', 'heavy', 'guard', 'hurt', 'fall']
let arm = 'axe42', cls = 'warrior', cur = 'light', play = true, loop = 'move', speed = 1, turn = 0, B = {}
/** Buttons that load a class, weapon, shield or set wait for each other: while one loads, the rest are off. */
const LOADS = /^(cls|arm|shield|set):/
async function busy(f) { const lock = (v) => { for (const k in B) if (LOADS.test(k)) B[k].disabled = v; $('msg').textContent = v ? 'Loading…' : 'Drag to turn, scroll to zoom' }; lock(true); try { await f() } catch (e) { console.error(e); lock(false); $('msg').textContent = 'Could not load: ' + e.message; return } lock(false) }
const btn = (box, k, t, f) => { const b = B[k] = document.createElement('button'); b.textContent = t; b.onclick = LOADS.test(k) ? () => busy(f) : f; $(box).append(b); return b }
const ui = () => { for (const k in B) { const [a, v] = k.split(':'); B[k].classList.toggle('on', { arm: v === arm, cls: v === cls, shield: v === (M.on.shield || 'none'), move: loop === 'move' && v === cur, loop: v === loop, speed: +v === speed, set: v === M.on.armor, view: v === view, show: v === '2d' ? !$('old').hidden : v === 'fx' ? wantFx : wantPost }[a]) } $('play').textContent = play ? 'Pause' : 'Play'; for (const n of MOVES) B['move:' + n].textContent = rig.set.moves[n].name }
function mark(m) { $('scrub').max = m.len; $('keys').replaceChildren(...[...m.keys.map((q) => [q[0], '']), ...(m.gap == null ? [] : m.hit.map((f) => [f, 'hit']))].map(([f, c]) => { const i = document.createElement('i'); i.className = c; i.style.left = f / m.len * 100 + '%'; return i })) }

async function weapon(id) { arm = id = { axe: 'axe42', sword: 'sword42' }[id] || id; await Promise.all([rig.setGear('weapon', TWIN(id)), M.wield(id)]); rig.flashT = {}; go(cur); ui() }
async function shield(id) { if (id === 'none') { M.on.shield = false; M.dress() } else await M.wield(id); await rig.setGear('shield', SH[id] || 'none'); rig.flashT = {}; go(cur); ui() }
async function wear(id) { await M.need(id, cls); for (const s of WORN) M.on[s] = id; M.dress(); await dress2d(ONLY2D[cls] || 'lv' + id); rig.flashT = {} }
async function hero(c) { cls = c; await shield('none'); await rig.setGear('weapon', 'none'); rig.cls = c; M.setBody(c); await wear(c === 'warrior' ? '42' : '32'); rows(); await weapon({ warrior: 'axe42', ranger: 'gun42', technician: 'gun32' }[c]) }
/** Buttons that depend on the class. */
function rows() {
  for (const k in B) if (/^(arm|shield|set):/.test(k)) { B[k].remove(); delete B[k] }
  for (const id of weaponsOf(cls)) if (!['shield', 'tower'].includes(WEAPONS[id].kind)) btn('arms', 'arm:' + id, WEAPONS[id].name, () => weapon(id))
  const S = weaponsOf(cls).filter((id) => WEAPONS[id].kind === 'shield'); $('shieldrow').hidden = !S.length; if (S.length) for (const id of ['none', ...S]) btn('shields', 'shield:' + id, id === 'none' ? 'None' : WEAPONS[id].name, () => shield(id))
  for (const id in SETS[cls]) btn('sets', 'set:' + id, 'Set ' + id, async () => { await wear(id); show(); ui() })
}
function go(n) { FX.clear(); old = null; cur = n; loop = 'move'; rig.reset(); rig.play(n); play = true; ui() }
let wantFx = true, old = null, seen = null, air = false
/** Move the 3D hero and the post to root x and enemy place of the 2D fight. */
function place(x) { const k = P.info.k; P.outer.position.x += (x - HOME) * k - 0.9; post.position.set((rig.e.x - HOME) * k - 0.9, 0.85 - Math.min(0, rig.e.y) * k, 0); post.rotation.z = rig.e.air || rig.e.down ? -1.2 : 0 }
/** Effects of the fight frames [move, frame] that just passed; the last one matches the pose on screen. */
function effects(list, dt) {
  const w = P.weapon(); w.tint = tint(arm); const mv = list.length ? list[list.length - 1][0] : null, f = mv ? list[list.length - 1][1] : 0; w.vx = old ? w.x - old.x : 0; w.move = w.b && old?.b ? w.b.clone().sub(old.b) : new THREE.Vector3(1, 0, 0); if (w.move.lengthSq() < 1e-6) w.move.set(1, 0, 0)
  if (mv) { if (w.b && mv.trail && f > mv.trail[0] - 1 && f <= mv.trail[1] + 1) FX.cut(w, mv.thrust); else FX.stopCut() }
  for (const [m, g] of list) FX.events(m, g, w, post.position, arm); FX.tick(dt, w); if (w.b || w.muzzle) old = w
}
/** Straight to frame f of a move; the frames just before it are replayed for smooth joints and effects. */
function seek(n, f) { cur = n; play = false; rig.freeze(n, f); const e = { x: rig.e.x }; FX.clear(f + 1); old = null; if (rig.mv) { const from = Math.max(0, f - 18); for (let g = from; g <= f; g++) { P.apply(rig.poseAt(g), 0, g === from ? 0 : 1); place(rig.rootAt(g)); rig.e.x = e.x; effects([[rig.mv, g]], 1) } } show(1e-3); rig.render(); ui() }
function show(frames = 0) { P.apply(rig.pose, 0, frames); place(rig.x); if (rig.mv && !rig.mv.home) { $('scrub').value = rig.f; $('at').textContent = `Frame ${rig.f} / ${rig.mv.len}` } }
function step() { if (!rig.mv) { if (loop === 'combo') { const L = ['light', 'side', 'back', 'medium', 'diag', 'special', 'heavy']; rig.play(cur = L[turn++ % L.length]) } else if (loop === 'move' && rig.idle % 30 === 29) { rig.e.down || rig.e.air || rig.play(cur) } } rig.tick(); const id = rig.mv && rig.f + rig.mv.name, now = id && id !== seen ? [rig.mv, rig.f] : null; seen = id; if (air && !rig.e.air && rig.e.down) FX.quake(post.position.x, 0, tint(arm), 0.8); air = !!rig.e.air; return now }

for (const c in CLS) btn('classes', 'cls:' + c, CLS[c], () => hero(c))
rows()
for (const n of MOVES) btn('moves', 'move:' + n, n, () => go(n))
btn('mode', 'loop:move', 'Repeat move', () => { loop = 'move'; ui() }); btn('mode', 'loop:combo', 'All moves', () => { loop = 'combo'; play = true; ui() }); btn('mode', 'loop:guard', 'Guard only', () => { loop = 'guard'; rig.reset(); play = true; ui() })
for (const v of [1, 0.5, 0.2]) btn('speed', 'speed:' + v, v + 'x', () => { speed = v; ui() })
const VIEW = { Battle: [0, 0.1], Enemy: [90, 0.12], 'Front 3/4': [45, 0.16], Back: [-90, 0.12], Top: [0, 1.6] }; let view = 'Battle', wantPost = true; const look = (n) => { view = n; post.visible = wantPost && n !== 'Enemy' && n !== 'Front 3/4'; const [a, h] = VIEW[n], r = 9.5, t = a * Math.PI / 180; orb.target.set(-0.3, 1.05, 0); cam.position.set(-0.3 + Math.sin(t) * r, 1.05 + r * h, Math.cos(t) * r); orb.update(); ui() }
for (const n in VIEW) btn('views', 'view:' + n, n, () => look(n))
btn('show', 'show:2d', 'Current 2D', () => { $('old').hidden = !$('old').hidden; ui() }); btn('show', 'show:fx', 'Effects', () => { wantFx = !wantFx; ui() }); btn('show', 'show:post', 'Target post', () => { wantPost = !wantPost; look(view) })
$('play').onclick = () => { play = !play; ui() }; $('scrub').oninput = (e) => seek(cur, +e.target.value); $('prev').onclick = () => seek(cur, Math.max(0, +$('scrub').value - 1)); $('next').onclick = () => seek(cur, Math.min(+$('scrub').max, +$('scrub').value + 1))
const dress2d = (id) => Promise.all(['helmet', 'armor', 'pants', 'gloves', 'boots'].map((s) => rig.setGear(s, id)))

await Promise.all([rig.setBg('/public/assets/arctron/arctron_panel_bg.png'), rig.setEnemy(Object.keys(window.ArcadeEnemies.ENEMIES)[0]), dress2d('lv42')]); await weapon(arm); look('Battle'); FX.warm(R, S, cam); $('msg').textContent = 'Drag to turn, scroll to zoom'
function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (cv.width === Math.round(w * R.getPixelRatio()) && cv.height === Math.round(h * R.getPixelRatio()))) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
/** Draw one picture: effects, dark moment before a big move, camera shake. */
const SUN = key.intensity, BACK = S.background.clone()
function picture(shake) {
  FX.root.visible = wantFx; if (wantFx) FX.draw(tint(arm), cam); const d = wantFx ? rig.dark || 0 : 0; S.environmentIntensity = 0.55 * (1 - 0.6 * d); key.intensity = SUN * (1 - 0.65 * d); S.background.copy(BACK).multiplyScalar(1 - 0.6 * d)
  const j = shake && wantFx && play ? Math.min(0.07, (rig.shake || 0) * 0.0035) : 0, x = (Math.random() - 0.5) * j, y = (Math.random() - 0.5) * j; cam.position.x += x; cam.position.y += y; R.render(S, cam); cam.position.x -= x; cam.position.y -= y
}
let last = 0, acc = 0, hold = false
R.setAnimationLoop((t) => { const dt = Math.min(80, t - last); last = t; if (hold || document.hidden) return; size(); if (play) { acc += dt * speed; let n = 0, slow = 0; const now = []; while (acc >= 1000 / 60) { acc -= 1000 / 60; const q = step(); if (q) now.push(q); slow += rig.stop > 0 ? 0.35 : 1; n++ } if (n) { show(n); effects(now, slow); if (!$('old').hidden) rig.render() } } orb.update(); picture(true) })
/** For tests: many poses in one picture, [move, frame, view]. */
window.__motion = { M, P, FX, rig, TUNE, weapon, shield, wear, hero, seek, THREE, S, cam, set hold(v) { hold = v },
  sheet(list, w = 380, h = 330, cols = 4) { hold = true; const o = document.createElement('canvas'); o.width = w * cols; o.height = h * Math.ceil(list.length / cols); const x = o.getContext('2d'), pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); x.font = '13px sans-serif'; x.fillStyle = '#fff'
    list.forEach(([n, f, v = 'Battle', r2], i) => { seek(n, f); look(v); const X = P.outer.position.x; cam.position.x += X * 1; orb.target.x += X; cam.lookAt(orb.target); cam.zoom = window.Z || 1.45; cam.updateProjectionMatrix(); const a = i % cols * w, b = Math.floor(i / cols) * h; if (r2) { rig.render(); const c = $('cv'), q = c.height / h * 0.78; x.drawImage(c, c.width * 0.08, c.height * 0.1, w * q, h * q, a, b, w, h) } else { picture(); x.drawImage(cv, a, b) } x.fillText(`${n} ${f} ${v}${r2 ? ' 2D' : ''} w${P.info.wrist | 0} g${P.info.gap.toFixed(2)}`, a + 6, b + 16) }); cam.zoom = 1; R.setPixelRatio(pr); cv.width = 1; look('Battle'); hold = false; return o } }
window.READY = true
