/* The list of enemies in the Enemies Lab. A later enemy needs one entry here and its GLB file.
 *
 *  name, height (m), estimate: true when the field prototype has no size for it
 *  triangles   limit for the 3D model
 *  glb         path under public/assets/, or null while the 3D model is not made
 *  sprite      how the current 2D field art is loaded (read only)
 *  refs        pictures in the Reference panel: [text, path relative to this folder]
 *  clips       animations inside the GLB; fieldMotion: name of the module here that plays the field's own 2D motion on the bones
 *  arcade      camera distance, look-ahead, hero place, enemy place, label: how far in front its size label stands
 *
 *  height: measured from the 2D field sprite against the hero in the field rig (src/arcade-rig).
 *  The hero rig stands 680 units = Warrior 220 cm. Enemy height on screen = rig units above its ground
 *  origin at size 1 x spawn size (T.size, or T.size x CUL.size for a Culprit), as a share of 680, then
 *  times this lab's hero (2.26 m): puffling 38%, hopper 41%, boar 61%, twig imp 69%, behemoth 418%. */

export const ASSETS = new URL('../../public/assets/', import.meta.url).href
export async function image(path) { const i = new Image(); i.src = ASSETS + path; await i.decode(); return i }

/* Puts the cut parts of a stage 1 sprite sheet back together. parts: [name, dx, dy, brightness], back to front. */
async function assemble(name, width, height, parts, { left = 0, scale = 1 } = {}) {
  const [img, atlas] = await Promise.all([image(`stage1/${name}.webp`), fetch(`${ASSETS}stage1/${name}.json`).then((r) => r.json())])
  const c = document.createElement('canvas'); c.width = width; c.height = height
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'
  for (const [k, dx = 0, dy = 0, light = 1] of parts) {
    const a = atlas[k]; x.filter = light < 1 ? `brightness(${light})` : 'none'
    x.drawImage(img, a.u, a.v, a.w, a.h, (a.x + dx) * scale - left, (a.y + dy) * scale, a.ww || a.w, a.hh || a.h)
  }
  return trim(c)
}
function trim(c) { // cut empty borders, so the feet stand on the ground
  const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data
  let l = w, t = h, r = 0, b = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = y }
  const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1
  o.getContext('2d').drawImage(c, -l, -t); return o
}
async function bossSprite() { // whole master canvas, as in the field; see the height note at the top of the file
  const [img, atlas] = await Promise.all([image('stage1/behemoth.webp'), fetch(ASSETS + 'stage1/behemoth.json').then((r) => r.json())])
  const c = document.createElement('canvas'); c.width = 2350; c.height = 1530
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'
  for (const k of ['BL', 'BR', 'FL', 'body', 'FR', 'armR', 'handR', 'padR', 'armL', 'handL', 'padL']) { const a = atlas[k]; x.drawImage(img, a.u, a.v, a.w, a.h, a.x - 300, a.y, a.ww, a.hh) }
  return c
}

const MOB = { dist: 10.6, ahead: 0, hero: [-2.2, 0.35], at: [0.55, 0.12], label: 0.1 }

export const ENEMIES = {
  behemoth: {
    name: 'Lumora Behemoth', height: 9.44, triangles: 15000, glb: 'enemies3d/lumora_behemoth/lumora_behemoth.glb', sprite: bossSprite,
    refs: [['Approved design', '../enemies3d-work/lumora_behemoth_sheet.jpg']],
    fieldMotion: 'behemoth',
    arcade: { dist: 13.4, ahead: 1.7, hero: [-2.3, 0.55], at: [2.5, -0.6], label: 2.3, noBoth: 'Two bosses do not fit in the arcade view' },
  },
  puffling: {
    name: 'Puffling', height: 0.87, triangles: 3000, glb: 'enemies3d/puffling/puffling_rig.glb', sprite: () => image('stage1/foes/puffling.webp'),
    refs: [['Approved design, fierce', '../enemies3d-work/puffling_sheet_v2.jpg'], ['First design, replaced by the fiercer one', '../enemies3d-work/puffling_sheet.jpg']],
    fieldMotion: 'puffling', arcade: MOB,
  },
  hopper: {
    name: 'Moss Hopper', height: 0.93, triangles: 3000, glb: 'enemies3d/hopper/hopper_rig.glb', refs: [['Views drawn from the field sprite, used for the 3D model', '../enemies3d-work/hopper/flow_1.jpg']],
    sprite: () => assemble('hopper', 900, 900, [['shin3', -84, -51, .5], ['fem3', -84, -51, .5], ['fem2', 32, 0, .46], ['shin2', -90, -52, .46], ['fem1', -93, -15, .62], ['shin1', -114, -46, .62], ['body'], ['shin3'], ['fem3'], ['fem2'], ['shin2'], ['fem1'], ['shin1'], ['mand']], { left: -100 }),
    fieldMotion: 'hopper', arcade: MOB,
  },
  twig_imp: { name: 'Twig Imp', height: 1.55, triangles: 3000, glb: 'enemies3d/twig_imp/twig_imp.glb', /* made from the user's own rigged Treant */ sprite: () => image('stage1/foes/twig_imp.webp'), fieldMotion: 'twig_imp', front: true, arcade: MOB },
  boar: {
    name: 'Leaf Boar', height: 1.37, triangles: 3000, glb: 'enemies3d/boar/boar_rig.glb', refs: [['Views drawn from the field sprite, used for the 3D model', '../enemies3d-work/boar/flow_1.jpg']],
    sprite: () => assemble('boar', 860, 740, [['hh', -45, -7, .5], ['ff', -110, -7, .56], ['body'], ['hh'], ['ff'], ['jaw'], ['head']], { scale: 2, left: -60 }),
    fieldMotion: 'boar', arcade: MOB,
  },
}
