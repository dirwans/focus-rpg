/* Bengkel mecha 3D: siji awak, gear dicanthelake ing balung. Kapisah saka kutha lan combat. */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, BODY, SETS, SLOTS, WORN } from './mecha.js'
import { WEAPONS } from './weapons/library.js'

const $ = (i) => document.getElementById(i), cv = $('c'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true })
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true
const S = new THREE.Scene(); S.background = new THREE.Color(0x1b2030); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.55
const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50), orb = new OrbitControls(cam, cv); orb.target.set(0, 1.02, 0); orb.enableDamping = true
const key = new THREE.DirectionalLight(0xfff1e0, 1.7); key.position.set(2.2, 4.5, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.6, bottom: -1 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02
const rim = new THREE.DirectionalLight(0xb8a2ff, 1.6); rim.position.set(-3, 2, -3); const cool = new THREE.DirectionalLight(0x9ab4ff, 0.8); cool.position.set(-3, 2.5, 2.5); S.add(key, rim, cool)
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ color: 0x232a3c, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor, new THREE.GridHelper(5, 20, 0x47536f, 0x2d364c))

let ready = false, cur = '42', hold = false; const M = await mecha({ changed: () => ready && ui() }), { hero, on, need, needBare, dress, play, setBody, clips, mix } = M; S.add(hero)
/** Sakabehe slot nganggo set iki. Slot siji-siji bisa diganti nganggo tombole dhewe, dadi set bisa dicampur. */
let want; async function putOn(id) { const c = M.cls; want = c + id; $('msg').textContent = 'Building set ' + id + '…'; await need(id, c); if (want !== c + id || M.cls !== c) return; cur = id; WORN.forEach((s) => on[s] = id); $('msg').textContent = 'Drag to turn, scroll to zoom'; dress() }
const btn = (box, t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; $(box).append(b); return b }, B = {}
for (const [t, n] of [['Stand', 'Stand'], ['Guard', 'Idle_10'], ['Walk', 'Walking'], ['Run', 'Running'], ['Slash', 'One Hand Sword Combo'], ['Shoot', 'Firing Rifle'], ['Shield walk', 'Sword And Shield Walk']]) B['m:' + n] = btn('clips', t, () => play(n))
for (const n of Object.keys(clips).sort()) $('more').add(new Option(n.replaceAll('_', ' '), n)); $('more').onchange = (e) => play(e.target.value)
for (const c in BODY) B['b:' + c] = btn('bodies', BODY[c].name, () => setBody(c))
for (const id in SETS.warrior) B['s:' + id] = btn('sets', 'Set ' + id, () => putOn(id))
for (const s of WORN) B['g:' + s] = btn('gear', s[0].toUpperCase() + s.slice(1), async () => { const c = M.cls, id = cur; await need(id, c); if (c !== M.cls) return; on[s] = on[s] === id ? false : id; dress() }); B.all = btn('gear', 'All on', () => putOn(cur)); btn('gear', 'All off', () => { SLOTS.forEach((s) => on[s] = false); on.shield = on.tower = false; dress() }); B['x:armgun'] = btn('gear', 'Arm gun', () => { M.armGun = !M.armGun })
B['w:'] = btn('weapons', 'None', () => M.wield(false)); const rows = {} // saben kategori sakbaris; pencet maneh = dicopot
for (const id in WEAPONS) { const { kind, name } = WEAPONS[id]; if (!rows[kind]) { const r = rows[kind] = document.createElement('div'), l = document.createElement('span'); r.id = 'kind-' + kind; r.className = 'kind'; l.textContent = kind[0].toUpperCase() + kind.slice(1); r.append(l); $('weapons').append(r) } B['w:' + id] = btn('kind-' + kind, kind === 'tower' ? 'Deploy' : name.replace(/^\w+ /, ''), () => { const s = ['shield', 'tower'].includes(kind) ? kind : 'weapon', now = on[s] === true ? 'sword42' : on[s]; if (now !== id) return M.wield(id); on[s] = false; dress() }) }
for (const h of ['Auto', 'Open', 'Relaxed', 'Fist']) B['h:' + h] = btn('hands', h, () => { M.hand = h })
const VIEW = { Front: 0, '3/4': 40, Side: 90, 'Back 3/4': 140, Back: 180 }, look = (deg, h = 0.16) => { const a = deg * Math.PI / 180, r = 5.1; cam.position.set(Math.sin(a) * r, 1.02 + r * h, Math.cos(a) * r); orb.target.set(0, 1.02, 0); orb.update() }
let spin = false; for (const n in VIEW) btn('views', n, () => { spin = false; look(VIEW[n]); ui() }); B.spin = btn('views', 'Turntable', () => { spin = !spin; ui() })
function ui() { if (ready) reference(); for (const k in B) B[k].classList.toggle('on', k === 'spin' ? spin : k === 'x:armgun' ? M.armGun && M.cls === 'technician' : k === 'all' ? false : k[0] === 'b' ? k.slice(2) === M.cls : k[0] === 's' && k[1] === ':' ? k.slice(2) === cur : k[0] === 'h' ? k.slice(2) === M.hand : k === 'w:' ? !on.weapon && !on.shield && !on.tower : k[0] === 'w' ? [on.weapon === true ? 'sword42' : on.weapon, on.shield, on.tower].includes(k.slice(2)) : k[0] === 'g' ? on[k.slice(2)] : k.slice(2) === M.now); if (M.now) $('more').value = M.now; for (const id in WEAPONS) B['w:' + id].hidden = !WEAPONS[id].classes.includes(M.cls); for (const k in rows) rows[k].hidden = !Object.values(WEAPONS).some((w) => w.kind === k && w.classes.includes(M.cls)); B['x:armgun'].hidden = M.cls !== 'technician'; for (const q of WORN) B['g:' + q].textContent = q[0].toUpperCase() + q.slice(1) + (on[q] ? ' ' + on[q] : '') }
function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (cv.width === Math.round(w * R.getPixelRatio()) && cv.height === Math.round(h * R.getPixelRatio()))) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
// Panel tengen: sketsa Flow background putih, manut kelas lan set sing dienggo. Lembar set Warrior: ngarep, sisih, mburi sajajar; [kiwa, amba] = papane saben tampilan (piksel saka 2688)
const VIEWS = { Front: [92, 860], Side: [1010, 620], Back: [1735, 860] }, PUB = '/public/assets/arctron/', PIECES = ['helmet', 'armor', 'pants', 'gloves', 'boots']
const BARE = { warrior: { Front: '/ref/arctron-base/front.png', Side: '/ref/arctron-base/side.png', Back: '/ref/arctron-base/back.png' }, ranger: { Front: PUB + 'arctron_ranger.png' }, technician: { Front: PUB + 'arctron_technician_front2.png', Back: PUB + 'arctron_technician_back.png' } }
let shown; function reference() {
  const c = M.cls, set = WORN.map((q) => on[q]).find(Boolean), k = c + (set || ''); if (k === shown) return; shown = k; const cap = c[0].toUpperCase() + c.slice(1), parts = !!set && c !== 'warrior'
  $('refname').textContent = cap + (set ? ' Set ' + set : ' bare body') + (parts ? ': gear pieces only, no full sketch yet' : ''); $('old').classList.toggle('parts', parts)
  const add = (name, src, part) => { const a = document.createElement('a'), i = new Image(); a.href = src; a.target = '_blank'; i.alt = `${cap} ${name}`; i.src = src; if (!parts && !set) i.onload = () => { if (i.naturalWidth === i.naturalHeight) i.style.objectFit = 'cover' }; if (part) { const n = i; n.onload = () => { const v = document.createElement('canvas'), z = n.naturalWidth / 2688; v.width = part[1] / 2; v.height = n.naturalHeight / z / 2; v.getContext('2d').drawImage(n, part[0] * z, 0, part[1] * z, n.naturalHeight, 0, 0, v.width, v.height); n.onload = null; n.src = v.toDataURL('image/jpeg', 0.92) } } a.append(name, i); return a }
  $('refs').replaceChildren(...(!set ? Object.entries(BARE[c]).map(([n, s]) => add(n, s)) : parts ? PIECES.map((n) => add(n[0].toUpperCase() + n.slice(1), `${PUB}def_${c}_armor_set_lv${set}/${n}.png`)) : Object.entries(VIEWS).map(([n, v]) => add(n, `/ref/arctron-facing/lv${set}-turnaround-2k.jpg`, v)))) }
ready = true; $('palm').oninput = (e) => M.palm = e.target.value; dress(); play('Walking'); look(40); reference(); $('msg').textContent = 'Drag to turn, scroll to zoom'
let last = performance.now()
R.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; if (hold) return; size(); mix.update(dt * $('speed').value); M.pose(); if (on.tower) M.guns.tower?.gun?.update(t / 1000); if (spin) { const p = cam.position.clone().sub(orb.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.7); cam.position.copy(orb.target).add(p) } orb.update(); R.render(S, cam) })

/** Kanggo tes: jejer akeh pose ing siji gambar. */
window.__lab = Object.assign(M, { orb, renderer: R, THREE, putOn, R, S, cam,
  sheet(list, w = 300, h = 420, cols = 6) { M.hold = hold = true; const o = document.createElement('canvas'); o.width = w * cols; o.height = h * Math.ceil(list.length / cols); const x = o.getContext('2d'), pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix()
    list.forEach(([n, u, deg, hgt, zoom], i) => { M.snap(n, u); look(deg, hgt); cam.zoom = zoom || 1; cam.updateProjectionMatrix(); R.render(S, cam); x.drawImage(cv, i % cols * w, Math.floor(i / cols) * h) }); cam.zoom = 1; R.setPixelRatio(pr); cv.width = 1; M.hold = hold = false; return o } })
