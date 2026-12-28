"""Builds field-game.html and field-game.js: the scenery of field-3d.html + field-game.driver.js. Run: python -I hud-preview/field-alt/field-game.build.py"""
import json
import re
from pathlib import Path
here = Path(__file__).resolve().parent
page = (here / 'field-3d.html').read_text(encoding='utf-8').replace('\r\n', '\n')
i = page.index('<script type="module">\nimport * as THREE') + len('<script type="module">\n')
code = page[i:page.index('/* ---------- billboard entities ---------- */')].replace('/public/assets/', '/assets/')
def rep(a, b):
    global code
    assert a in code, a[:70]
    code = code.replace(a, b)
rep("const view = $('#view')", """const view = document.createElement('div')
view.id = 'view3d'
view.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:#3f4a37'
document.querySelector('#game canvas').after(view)""")
# the old game starts first and loads on by itself; the scene is built meanwhile, as soon as the stage exists
rep("const QP = new URLSearchParams(location.search)", """const QP = new URLSearchParams(location.search)
QP.set('foes3d', '0')
{ let saved = null; try { saved = localStorage.getItem('focus-rpg-gfx') } catch { /* private mode */ } if (!QP.has('gfx') && !saved && matchMedia('(pointer: coarse)').matches) QP.set('gfx', 'medium') } // a phone starts on Medium
if (!QP.has('class') && !QP.has('coop')) QP.set('direct', '1')
history.replaceState(null, '', location.pathname + '?' + QP)
document.body.classList.add('boot3d')
let st = null, picture = null
const takeOver = (fn) => { picture = fn }
const stageUp = new Promise((ok) => { let game; Object.defineProperty(window, 'STAGE', { configurable: true, get: () => game, set(v) {
  game = v; st = v.st
  const old = st.render; let asked = false // one picture of the old field makes it fetch the heroes; more would only cost time
  st.render = function () { if (picture?.()) return; if (!asked && this.ready && window.FX3D) { asked = true; old.call(this) } }
  ok()
} }) })
// The 2D bodies of heroes and enemies are never seen here: a plain sheet of the same size stands in for each picture, nothing is downloaded.
const FLAT2D = QP.get('flat') === '0' ? {} : __FLAT2D__ // ?flat=0 loads the real pictures, to compare
{
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) {
    const key = String(v).replace(location.origin, '').replace(/^.*\\/(assets|ref)\\/(opt\\/\\w+\\/)?/, '').replace(/\\.(png|webp)$/, ''), size = FLAT2D[key]
    src.set.call(this, size ? `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${size[0]}' height='${size[1]}'><rect width='100%25' height='100%25' fill='%23777'/></svg>` : v)
  } })
}
// The 2D armour and body are cut out of those pictures pixel by pixel: about 2 s of work for nothing. Only the weapon stays (its length is used).
if (QP.get('flat') !== '0') {
  const own = (name, change) => { let v; Object.defineProperty(window, name, { configurable: true, get: () => v, set(x) { v = change(x) } }) }
  own('ArcadeGear', (G) => { const parts = G.parts; return Object.assign(G, { body: async () => ({ always: [] }), parts: async (slot, id) => (slot === 'weapon' && id !== 'none' ? parts.call(G, slot, id) : []) }) })
  own('ArcadeFacing', (F) => Object.assign(F, { load: async () => {}, warm: async () => {}, loaded: () => false }))
}
const gameReady = import('../city/arctron-combat.js')
await stageUp""")
code = re.sub(r"(?m)^import \* as \w+M from '../enemies-lab/[^']+'\n", '', code) # loaded by the driver, after the field scripts
code = re.sub(r"(?m)^import .* from '../mecha-lab/[^']+'\n", '', code)
# a long field: the ground changes only across its depth, and nothing big stands in the lane
rep("function terrainH(x, z) {", "function terrainH(_x, z) {\n  const x = 0")
rep("return lane * (1 - bankK * 0.8)", "return lane * 0.25 * (1 - bankK * 0.8)")
rep("const outZ = Math.max(z - 1.45, -1.35 - z, 0)", "const outZ = Math.max(z - 6, -3.1 - z, 0)")
rep("const geo = new THREE.PlaneGeometry(46, 32, 144, 104)", "const geo = new THREE.PlaneGeometry(150, 56, 60, 112)")
rep("x: -12.0, z: -0.6,", "x: -12.0, z: -6.6,")
rep("x: 11.6, z: -0.2,", "x: 11.6, z: -6.4,")
rep("addRoots(11.6, -0.2,", "addRoots(11.6, -6.4,")
rep("[7.4, 1.2, 0.7], [-7.4, 1.9, 0.48]", "[7.4, -4.4, 0.7], [-7.4, 3.2, 0.48]")
rep("gl_FragColor = vec4(col, c.a);", "gl_FragColor = vec4(col, c.a * (1.0 - uTop * smoothstep(0.66, 0.96, vLocal.y)));") # the pictures end in a flat cut: the crown goes into the mist
rep("      uniform float uFogAmt;\n      varying vec2 vUv;", "      uniform float uFogAmt;\n      uniform float uTop;\n      varying vec2 vUv;")
rep("      uTime: { value: 1.3 },", "      uTime: { value: 1.3 },\n      uTop: { value: img.height > 1000 ? 1 : 0 },")
rep("float a = smoothstep(0.0, 0.16, vUv.y);", "float a = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.6, 0.98, vUv.y));")
rep("vec4 baseV = viewMatrix * vec4(aBase, 1.0);", "vec4 baseV = viewMatrix * modelMatrix * vec4(aBase, 1.0);")
code = re.sub(r"'(/assets/stage1/[^']+)'", r"window.optAsset('\1')", code) # the same small files as the field, loaded once
from PIL import Image
public, sizes = here.parent.parent / 'public/assets', {}
def flat(folder, names, prefix):
    for f in sorted(folder.glob(names)):
        if f.suffix in ('.png', '.webp'):
            with Image.open(f) as im: sizes.setdefault(prefix + f.relative_to(folder).with_suffix('').as_posix(), im.size)
flat(here.parent.parent / 'ref/World-Map/Lumora', '*', 'World-Map/Lumora/')
flat(public / 'stage1/foes', '*', 'stage1/foes/')
for n in ('behemoth', 'hopper', 'boar'): flat(public / 'stage1', n + '.webp', 'stage1/')
for d in ('facing', 'rig', 'mecha/sets'): flat(public / 'arctron' / d, '*', 'arctron/' + d + '/')
flat(public / 'arctron/mecha', '*_*.webp', 'arctron/mecha/')
for d in sorted((public / 'arctron').glob('def_*_armor_set_*')): flat(d, '*', 'arctron/' + d.name + '/')
for k in [k for k in sizes if 'mecha/' in k]:
    if 'technician' in k: del sizes[k] # some of the Technician's plates are still made from these pictures
    else: sizes[k] = (8, 8) # Warrior and Ranger are fully sculpted: the sheet is opened but no plate uses it
code = code.replace('__FLAT2D__', json.dumps(sizes, separators=(',', ':')))
a, b = page.index('function addBlob('), page.index('const shadowGeo')
helpers = page[b:page.index('})()', b) + 4] + '\n' + page[a:page.index('\n}\n', a) + 3]
if 'shadowGeo =' in code: helpers = helpers[helpers.index('function addBlob('):]
driver = (here / 'field-game.driver.js').read_text(encoding='utf-8')
(here / 'field-game.js').write_text('/* Generated by field-game.build.py. Edit field-game.driver.js or field-3d.html. */\n' + code + '\n' + helpers + driver, encoding='utf-8')
html = (here.parent / 'city/arctron-combat.html').read_text(encoding='utf-8').replace('src="./arctron-combat.js"', 'src="./field-game.js"')
html = re.sub(r'<title>[^<]*</title>', '<title>Lumora Fields</title><style>.boot3d #play, .boot3d #watch { pointer-events: none; opacity: .45 } #game .st #view3d canvas { left: 0 !important; top: 0 !important; width: 100% !important; height: 100% !important }</style>', html)
# everything the first picture needs is asked for at once, while the code is still starting
first = json.loads((here / 'field-game.first.json').read_text(encoding='utf-8'))
html = html.replace('<title>', '<script>for (const u of ' + json.dumps(first) + ") fetch(u, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {})</script><title>", 1)
# the Celestra Lab's modules are served as they are (field-celestra.js): they find three.js here
html = html.replace('<head>', '<head><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>', 1)
(here / 'field-game.html').write_text(html, encoding='utf-8')
print('ok')
