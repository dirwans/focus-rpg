/* Pack shell + aset inti (sing jarang ganti) menyang APK (android/app/src/main/assets/core).
 * Aset konten liyane diundhuh saka server lewat manifest hash (public/assets/opt-manifest.json).
 * Jalan sawise `vite build` lan `npx cap sync android`: node scripts/pack-apk-core.mjs */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CORE as CORE_MAP } from '../hud-preview/mecha-lab/opt-assets.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB = join(ROOT, 'public/assets')
const DIST = join(ROOT, 'dist')
const CORE_DIR = join(ROOT, 'android/app/src/main/assets/core')

rmSync(CORE_DIR, { recursive: true, force: true })
mkdirSync(join(CORE_DIR, 'assets'), { recursive: true })

let files = 0, bytes = 0
const add = (src, rel) => {
  if (!existsSync(src)) throw new Error('missing file: ' + rel)
  const dst = join(CORE_DIR, rel)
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
add(join(DIST, 'hud-preview/field-alt/field-game.html'), 'field-game.html')
addDir(join(DIST, 'assets'), 'assets')

/* 2. Aset inti (jarang ganti): GLB mecha, logo/UI, hero lv42, rig, kit kutha */
const coreFiles = new Set(Object.values(CORE_MAP))
for (const rel of [...coreFiles].sort()) add(join(PUB, rel), 'assets/' + rel)
/* 3. File inti sing ora lewat pipeline optimasi (asli, path asli) */
for (const rel of ['arctron/arctron_logo_512.webp', 'arctron/city/kit.bin', 'arctron/facing/lv42_back_hand.webp']) add(join(PUB, rel), 'assets/' + rel)

console.log(`APK core: ${files} files, ${(bytes / 1048576).toFixed(1)} MB -> ${CORE_DIR.replace(ROOT + '/', '')}`)
