/* Bengkel, tab NPC Char: warga Arctron 3D, tata letake padha karo tab Mecha. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha } from '../../src/chars/mecha/mecha.js'
import { NPCS, register, finish, hands, clear } from './npcs.js'

const $ = (i) => document.getElementById(i), cv = $('c'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true })
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true
const S = new THREE.Scene(); S.background = new THREE.Color(0x1b2030); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.55
const MID = 0.92, cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50), orb = new OrbitControls(cam, cv); orb.enableDamping = true
const key = new THREE.DirectionalLight(0xfff1e0, 1.7); key.position.set(2.2, 4.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.6, bottom: -1 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02
const rim = new THREE.DirectionalLight(0xb8a2ff, 1.6); rim.position.set(-3, 2, -3); const cool = new THREE.DirectionalLight(0x9ab4ff, 0.8); cool.position.set(-3, 2.5, 2.5); S.add(key, rim, cool)
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ color: 0x232a3c, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor, new THREE.GridHelper(5, 20, 0x47536f, 0x2d364c))

const ids = register(), MOVES = [['Stand', 'Stand'], ['Guard', 'Idle_10'], ['Walk', 'Walking'], ['Run', 'Running']]
let ready = false, hold = false; const M = await mecha({ only: MOVES.map((m) => m[1]), bodies: ids, first: false, changed: () => ready && ui() }); S.add(M.hero); ids.forEach((id) => finish(M, id))
const btn = (box, t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; $(box).append(b); return b }, B = {}
for (const [t, n] of MOVES) B['m:' + n] = btn('clips', t, () => M.play(n))
function show(id) { M.setBody(id); hands(M); const n = NPCS.find((q) => q.id === id); $('name').textContent = n.name; $('design').src = n.ref; $('design').alt = n.name + ' design'; ui() }
for (const n of NPCS) { const b = B['b:' + n.id] = btn('npcs', n.name, () => show(n.id)); if (!n.def) { b.disabled = true; b.title = 'Not built in 3D yet' } }
for (const h of ['Auto', 'Open', 'Relaxed', 'Fist']) B['h:' + h] = btn('hands', h, () => { M.hand = h })
const VIEW = { Front: 0, '3/4': 40, Side: 90, 'Back 3/4': 140, Back: 180 }, look = (deg, h = 0.16) => { const a = deg * Math.PI / 180, r = 5.1; cam.position.set(Math.sin(a) * r, MID + r * h, Math.cos(a) * r); orb.target.set(0, MID, 0); orb.update() }
let spin = false; for (const n in VIEW) btn('views', n, () => { spin = false; look(VIEW[n]); ui() }); B.spin = btn('views', 'Turntable', () => { spin = !spin; ui() })
function ui() { for (const k in B) B[k].classList.toggle('on', k === 'spin' ? spin : k[0] === 'b' ? k.slice(2) === M.cls : k[0] === 'h' ? k.slice(2) === M.hand : k.slice(2) === M.now) }
function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (cv.width === Math.round(w * R.getPixelRatio()) && cv.height === Math.round(h * R.getPixelRatio()))) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
ready = true; show(ids[0]); M.play('Stand'); look(40); $('msg').textContent = 'Drag to turn, scroll to zoom'
let last = performance.now()
R.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; if (hold) return; size(); M.mix.update(dt * $('speed').value); M.pose(); clear(M); if (spin) { const p = cam.position.clone().sub(orb.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.7); cam.position.copy(orb.target).add(p) } orb.update(); R.render(S, cam) })

/** Kanggo tes: jejer akeh pose ing siji gambar. */
window.__npc = Object.assign(M, { R, S, cam, THREE, show,
  sheet(list, w = 300, h = 420, cols = 6) { M.hold = hold = true; const o = document.createElement('canvas'); o.width = w * cols; o.height = h * Math.ceil(list.length / cols); const x = o.getContext('2d'), pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix()
    list.forEach(([n, u, deg, hgt, zoom], i) => { M.snap(n, u); clear(M); look(deg, hgt); cam.zoom = zoom || 1; cam.updateProjectionMatrix(); R.render(S, cam); x.drawImage(cv, i % cols * w, Math.floor(i / cols) * h) }); cam.zoom = 1; R.setPixelRatio(pr); cv.width = 1; M.hold = hold = false; return o } })
