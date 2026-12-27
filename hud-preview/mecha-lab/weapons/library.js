/* Library senjata: sapa sing oleh nganggo apa. Wujude digawe pisanan dienggo. Tambah senjata anyar cukup ing kene. */
/** Folder gambar lan mesh saben kategori: public/assets/arctron/mecha/weapons/<folder>/<id> */
export const folder = (id) => id.replace(/\d.*$/, '').replace('gun', 'rifle')
/** Sculpted weapons show on every page now, the field, city and live app included; the backups folder keeps the old ones (same rule as SHOP in solid.js). */
const SCULPTED = ['axe32', 'axe42', 'axe55', 'sword1a', 'sword1b', 'sword1c', 'sword1d', 'sword32', 'gun1', 'gun32', 'gun42', 'gun55', 'launcher32', 'launcher42', 'launcher55', 'shield1', 'shield32', 'shield42'], SHOP = !/\/hud-preview\/backups\//.test(globalThis.location?.pathname || '')
const real = (id) => SHOP && SCULPTED.includes(id), sculpted = (id) => import('./sculpted.js').then((m) => m.makeSculpted(id))
const gun = (lv, name) => ({ name, level: lv, kind: 'rifle', classes: ['ranger', 'technician'], make: () => real('gun' + lv) ? sculpted('gun' + lv) : import('./guns.js').then((m) => m.makeGun('gun' + lv)) })
// launcher: ing RF kabeh Accretia bisa, spesialise Gunner/Striker (jalur Ranger)
const launcher = (lv) => ({ name: 'Launcher ' + lv, level: lv, kind: 'launcher', classes: ['ranger'], make: () => real('launcher' + lv) ? sculpted('launcher' + lv) : import('./guns.js').then((m) => m.makeGun('launcher' + lv)) })
// pedhang lan kapak: khusus Warrior
const blade = (id, name, lv, kind) => ({ name, level: lv, kind, classes: ['warrior'], make: () => real(id) ? sculpted(id) : import('./blades.js').then((m) => m.makeBlade(id)) })
// tameng: tangan kiwa Warrior, bisa bareng pedhang utawa kapak. Tower: ngadeg ing sandhinge Technician
const shield = (lv) => ({ name: 'Shield ' + lv, level: lv, kind: 'shield', classes: ['warrior'], make: () => import('./shields.js').then((m) => m.makeShield('shield' + lv, real('shield' + lv))) })
// Lava Blade: model Diaochan sing dientengake. Blood = werna Set 55
const lava = (id, name) => ({ name, level: 55, kind: 'sword', classes: ['warrior'], make: () => import('./lava.js').then((m) => m.makeLava(id)) })
export const WEAPONS = {
  sword1a: blade('sword1a', 'Sword 1A', 1, 'sword'), sword1b: blade('sword1b', 'Sword 1B', 1, 'sword'), sword1c: blade('sword1c', 'Sword 1C', 1, 'sword'), sword1d: blade('sword1d', 'Sword 1D', 1, 'sword'), sword32: blade('sword32', 'Sword 32', 32, 'sword'),
  sword42: { name: 'Sword 42', level: 42, kind: 'sword', classes: ['warrior'] },
  sword55: blade('sword55', 'Sword 55', 55, 'sword'), blood55: lava('blood55', 'Sword Blood 55'), lava55: lava('lava55', 'Sword Lava 55'), axe32: blade('axe32', 'Axe 32', 32, 'axe'), axe42: blade('axe42', 'Axe 42', 42, 'axe'), axe55: blade('axe55', 'Axe 55', 55, 'axe'),
  gun1: gun(1, 'Rifle 1'), gun32: gun(32, 'Rifle 32'), gun42: gun(42, 'Rifle 42'), gun55: gun(55, 'Rifle 55'),
  launcher32: launcher(32), launcher42: launcher(42), launcher55: launcher(55),
  shield1: shield(1), shield10: shield(10), shield32: shield(32), shield42: shield(42), shield55: shield(55),
  tower: { name: 'Arctron Tower', level: 1, kind: 'tower', classes: ['technician'], make: () => import('./tower.js').then((m) => m.makeTower()) },
}
export const weaponsOf = (cls) => Object.keys(WEAPONS).filter((id) => WEAPONS[id].classes.includes(cls))
