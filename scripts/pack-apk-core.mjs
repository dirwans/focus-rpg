/* Pack aset inti menyang APK (android/app/src/main/assets/core) ben WebView ora perlu ngundhuh saka server saben bukak.
 * Jalan sawise `vite build` lan `npx cap sync android`: node scripts/pack-apk-core.mjs */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { OPT } from '../hud-preview/mecha-lab/opt-assets.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB = join(ROOT, 'public/assets')
const DIST = join(ROOT, 'dist')
const CORE = join(ROOT, 'android/app/src/main/assets/core')

rmSync(CORE, { recursive: true, force: true })
mkdirSync(join(CORE, 'assets'), { recursive: true })

let files = 0, bytes = 0
const add = (src, rel) => {
  if (!existsSync(src)) throw new Error('missing file: ' + rel)
  const dst = join(CORE, rel)
  mkdirSync(dirname(dst), { recursive: true })
  cpSync(src, dst)
  files++; bytes += statSync(dst).size
}
const addDir = (srcDir, relDir) => {
  if (!existsSync(srcDir)) return
  for (const e of readdirSync(srcDir, { withFileTypes: true })) {
    const rel = relDir ? relDir + '/' + e.name : e.name
    if (e.isDirectory()) addDir(join(srcDir, e.name), rel)
    else add(join(srcDir, e.name), rel)
  }
}

/* 1. Kaca lan bundle Vite (JS/CSS) */
add(join(DIST, 'hud-preview/city/arctron-city.html'), 'arctron-city.html')
add(join(DIST, 'hud-preview/city/arctron-combat.html'), 'arctron-combat.html')
addDir(join(DIST, 'assets'), 'assets')

/* 2. Kabeh aset optimasi (GLB meshopt, gambar WebP, NPC, ruangan) */
addDir(join(PUB, 'opt'), 'assets/opt')
// mecha_full (35 klip) mung kanggo mecha-lab, ora tau dimuat kutha/tarung: aja mlebu APK
{
  const full = OPT['arctron/mecha/mecha_base.glb']
  if (full && full !== OPT['glb/core']) {
    const p = join(CORE, 'assets', full)
    if (existsSync(p)) { files--; bytes -= statSync(p).size; rmSync(p) }
  }
}

/* 3. Sisa file field sing ora mlebu pipeline optimasi (JSON, MP3, solid) */
const cf = readFileSync(join(ROOT, 'hud-preview/city/combat-files.js'), 'utf8')
const LIST = cf.match(/const LIST = `([\s\S]*?)`/)[1].trim().split('\n').map((s) => s.trim()).filter(Boolean)
const missing = []
for (const raw of LIST) {
  const rel = raw.replace(/\.png$/, '.webp').replace(/\.wav$/, '.mp3')
  if (OPT[rel]) continue // wis ana ing opt
  const src = join(PUB, rel)
  if (existsSync(src)) add(src, 'assets/' + rel)
  else if (!/\.json$/.test(rel)) missing.push(rel)
}
for (const f of readdirSync(join(PUB, 'arcade-sfx')).filter((n) => n.endsWith('.mp3'))) add(join(PUB, 'arcade-sfx', f), 'assets/arcade-sfx/' + f)
for (const f of readdirSync(join(PUB, 'arctron/mecha/solid')).filter((n) => /^ranger32.*\.(geo|webp)$/.test(n))) add(join(PUB, 'arctron/mecha/solid', f), 'assets/arctron/mecha/solid/' + f)
for (const rel of ['arctron/arctron_logo_512.webp', 'arctron/city/kit.bin', 'arctron/facing/lv42_back_hand.webp']) add(join(PUB, rel), 'assets/' + rel)

console.log(`APK core: ${files} files, ${(bytes / 1048576).toFixed(1)} MB -> ${CORE.replace(ROOT + '/', '')}`)
if (missing.length) console.log('not bundled (fallback network):', missing.join(', '))
