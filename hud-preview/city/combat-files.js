/* Isi field Lumora: diunduh meneng-meneng nalika pemain isih ing kutha, dadi Deploy langsung mlebu. */
import { optUrl, optReady } from '../../src/chars/mecha/opt-assets.js'

const aset = (u) => u.endsWith('/arctron/mecha/mecha_base.glb') ? optUrl((window.ARCADE_BASE || '') + '/assets/glb/core') : optUrl(u)
const LIST = `
arctron/arctron_logo.png
stage1/atlas.json
stage1/trees.webp
stage1/plants.webp
stage1/ground.webp
stage1/far.webp
stage1/behemoth.webp
stage1/hopper.webp
stage1/boar.webp
stage1/foes/puffling.webp
stage1/foes/twig_imp.webp
stage1/hopper.json
stage1/boar.json
stage1/behemoth.json
arctron/mecha/mecha_base.glb
arctron/mecha/warrior_front.webp
arctron/mecha/warrior_side.webp
arctron/mecha/warrior_back.webp
arctron/mecha/ranger_front.webp
arctron/mecha/ranger_side.webp
arctron/mecha/ranger_back.webp
arctron/mecha/technician_front.webp
arctron/mecha/technician_side.webp
arctron/mecha/technician_back.webp
arctron/mecha/sets/ranger32_front.webp
arctron/mecha/sets/ranger32_side.webp
arctron/mecha/sets/ranger32_back.webp
arctron/mecha/sets/technician32_front.webp
arctron/mecha/sets/technician32_side.webp
arctron/mecha/sets/technician32_back.webp
arctron/mecha/weapons/axe/axe42.json
arctron/mecha/weapons/axe/axe42.webp
arctron/mecha/weapons/rifle/gun42.webp
arctron/mecha/weapons/rifle/gun32.webp
arctron/mecha/weapons/clips/firing-rifle.json
vfx/combat3d_atlas.webp
vfx/axe_atlas.webp
vfx/fx_atlas.webp
arctron/rig/arctron_body_34.png
arctron/rig/arctron_body_collar34.png
arctron/rig/arctron_body_back34.png
arctron/rig/arctron_body_side.png
arctron/rig/arctron_body_armKU.png
arctron/rig/arctron_body_armPF.png
arctron/rig/arctron_body_armT.png
arctron/rig/arctron_body_armKF.png
arctron/rig/arctron_body_handA.png
arctron/rig/arctron_body_head34.png
arctron/rig/arctron_body_fist.png
arctron/rig/arctron_body_gripK.png
arctron/rig/arctron_body_handPF.png
arctron/rig/arctron_body_nearK.png
arctron/rig/arctron_body_farK.png
arctron/rig/arctron_body_gripB.png
arctron/def_warrior_armor_set_lv42/helmet.png
arctron/def_warrior_armor_set_lv42/armor.png
arctron/def_warrior_armor_set_lv42/pants.png
arctron/def_warrior_armor_set_lv42/gloves_l.png
arctron/def_warrior_armor_set_lv42/gloves_r.png
arctron/def_warrior_armor_set_lv42/boots_l.png
arctron/def_warrior_armor_set_lv42/boots_r.png
arctron/def_ranger_armor_set_lv32/helmet.png
arctron/def_ranger_armor_set_lv32/armor.png
arctron/def_ranger_armor_set_lv32/pants.png
arctron/def_ranger_armor_set_lv32/gloves_l.png
arctron/def_ranger_armor_set_lv32/gloves_r.png
arctron/def_ranger_armor_set_lv32/boots_l.png
arctron/def_ranger_armor_set_lv32/boots_r.png
arctron/def_technician_armor_set_lv32/helmet.png
arctron/def_technician_armor_set_lv32/armor.png
arctron/def_technician_armor_set_lv32/pants.png
arctron/def_technician_armor_set_lv32/gloves_l.png
arctron/def_technician_armor_set_lv32/gloves_r.png
arctron/def_technician_armor_set_lv32/boots_l.png
arctron/def_technician_armor_set_lv32/boots_r.png
arctron/facing/lv42_front.webp
arctron/facing/lv42_back.webp
weapons/defallfactionslv42axe.png
weapons/defallfactionslv42gun.png
weapons/defallfactionslv32gun.png
arcade-sfx/swing1.wav
arcade-sfx/swing2.wav
arcade-sfx/swingaxe.wav
arcade-sfx/cut.wav
arcade-sfx/cutbig.wav
arcade-sfx/chop.wav
arcade-sfx/axeground.wav
arcade-sfx/block.wav
arcade-sfx/hurt.wav
arcade-sfx/fall.wav
arcade-sfx/step.wav
arcade-sfx/dodge.wav
arcade-sfx/shot1.wav
arcade-sfx/shot2.wav
arcade-sfx/charge.wav
arcade-sfx/shotbig.wav
arcade-sfx/ray.wav
arcade-sfx/bullet.wav
arcade-sfx/puff.wav
arcade-sfx/puffhurt.wav
arcade-sfx/puffdie.wav
arcade-sfx/puffroar.wav
arcade-sfx/hop.wav
arcade-sfx/hophurt.wav
arcade-sfx/hopdie.wav
arcade-sfx/hoproar.wav
arcade-sfx/imp.wav
arcade-sfx/imphurt.wav
arcade-sfx/impdie.wav
arcade-sfx/improar.wav
arcade-sfx/boar.wav
arcade-sfx/boarhurt.wav
arcade-sfx/boardie.wav
arcade-sfx/boarroar.wav
arcade-sfx/behgroan.wav
arcade-sfx/behroar.wav
arcade-sfx/behdie.wav
arcade-sfx/behhurt.wav
arcade-sfx/whoosh.wav
arcade-sfx/behstep.wav
arcade-sfx/quake.wav
arcade-sfx/slam.wav
arcade-sfx/root.wav
arcade-sfx/crystal.wav
arcade-sfx/ultcharge.wav
arcade-sfx/beam.wav
`.trim().split('\n').map((f) => (window.ARCADE_BASE || '') + '/assets/' + f)
/* The 3D bodies (6,7 MB) are not loaded with ?foes3d=0 (2D enemies). */
if (new URLSearchParams(location.search).get('foes3d') !== '0') LIST.push(...['enemies3d/puffling/puffling_rig.glb',
  'enemies3d/hopper/hopper_rig.glb', 'enemies3d/boar/boar_rig.glb', 'enemies3d/twig_imp/twig_imp.glb',
  'enemies3d/lumora_behemoth/lumora_behemoth.glb'].map((f) => (window.ARCADE_BASE || '') + '/assets/' + f))
/* PNG lan WAV ing dhuwur duwe salinan cilik (WebP persis padha, MP3) saka tools/pack-field.py. gear.js maca daftar iki. */
window.ARCADE_WEBP = new Set(LIST.filter((f) => f.endsWith('.png')))
const low = () => { try { return (new URLSearchParams(location.search).get('gfx') || localStorage.getItem('focus-rpg-gfx')) === 'low' ? '-low' : '' } catch { return '' } }
const solidSet = (id) => ['.geo', '.webp', '-normal.webp', '-orm.webp'].map((e) => (window.ARCADE_BASE || '') + '/assets/arctron/mecha/solid/' + id + low() + e)
const sculptedWeapon = (dir, id) => ['.glb', '-color.webp', '-glow.webp', '-normal.webp', '-orm.webp'].map((e) => (window.ARCADE_BASE || '') + '/assets/arctron/mecha/weapons/' + dir + '/' + id + e)
const SOLID = (new URLSearchParams(location.search).get('solid') === '0' ? [] : ['warrior0', 'warrior42', 'ranger0', 'ranger32', 'technician32']).flatMap(solidSet)
const DEFAULT3D = [...sculptedWeapon('axe', 'axe42'), ...sculptedWeapon('rifle', 'gun42'), ...sculptedWeapon('rifle', 'gun32')]
let files = null
export const filesReady = optReady.then(() => (files = [...LIST.map((f) => aset(f.replace(/\.png$/, '.webp').replace(/\.wav$/, '.mp3'))), ...SOLID.map(optUrl), ...DEFAULT3D.map(optUrl)]))
export const getFiles = () => filesReady.then(() => files)

let going = null
export const preloadField = () => going ||= (async () => {
  const todo = [...await getFiles()], get = (u) => fetch(u, { priority: 'low' }).then((r) => r.blob()).catch(() => {})
  try { // kode tarung: jeneng berkase ana hash-e, dadi diwaca saka kaca tarunge
    const html = await (await fetch('./field-game.html')).text(), main = html.match(/src="([^"]+\.js)"/)?.[1]
    if (main && !main.includes('hud-preview')) { const js = await (await fetch(main)).text(); todo.unshift(...new Set([...js.matchAll(/["'`](?:\.\/|\/?(?:demo-)?assets\/)([\w.-]+\.js)["'`]/g)].map((m) => main.replace(/[^/]+$/, m[1])))) }
  } catch { /* tanpa iki mung luwih suwe sithik */ }
  await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await get(todo.shift()) }))
})()
