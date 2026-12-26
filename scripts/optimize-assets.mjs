/* Optimasi aset loading: GLB -> meshopt + WebP texture, gambar -> WebP di folder baru public/assets/opt/<hash>/.
 * Aset asli ora diowahi. Manifest ditulis neng hud-preview/mecha-lab/opt-assets.js.
 * Run: node scripts/optimize-assets.mjs */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, resample, quantize, meshopt, textureCompress } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB = join(ROOT, 'public/assets')
const OPT_DIR = join(PUB, 'opt')
const MANIFEST = join(ROOT, 'hud-preview/mecha-lab/opt-assets.js')
const HTML_CITY = join(ROOT, 'hud-preview/city/arctron-city.html')
const HTML_COMBAT = join(ROOT, 'hud-preview/city/arctron-combat.html')

await MeshoptEncoder.ready; await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

const OPT = {}
const stats = { glb: [], img: [], copies: [] }
const sha = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 8)
const kb = (n) => +(n / 1024).toFixed(1)

function writeOpt(rel, buf) {
  const hash = sha(buf), outRel = `opt/${hash}/${rel}`, out = join(PUB, outRel)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, buf)
  return outRel
}

async function optGlb(key, srcRel, outName, { keep = null, quality = 80 } = {}) {
  const src = join(PUB, srcRel)
  const doc = await io.read(src), root = doc.getRoot()
  if (keep) for (const a of root.listAnimations()) {
    if (keep.includes(a.getName())) continue
    for (const c of a.listChannels()) c.dispose()
    for (const s of a.listSamplers()) s.dispose()
    a.dispose()
  }
  await doc.transform(
    resample({ tolerance: 1e-4 }),
    prune(), dedup(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality }),
    quantize(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  )
  const buf = Buffer.from(await io.writeBinary(doc))
  const outRel = writeOpt(`glb/${outName}`, buf)
  for (const k of [].concat(key)) OPT[k] = outRel
  stats.glb.push({ key: [].concat(key).join(', '), src: srcRel, out: outRel, beforeKB: kb(statSync(src).size), afterKB: kb(buf.length), clips: root.listAnimations().map((a) => a.getName()) })
}

async function optImg(keys, srcRel, { quality = 80, aliases = [], maxW = 0 } = {}) {
  const src = join(PUB, srcRel)
  if (!existsSync(src)) { console.warn('skip missing', srcRel); return }
  let pipe = sharp(src)
  if (maxW) pipe = pipe.resize({ width: maxW, withoutEnlargement: true })
  const buf = await pipe.webp({ quality, alphaQuality: 90, effort: 4, smartSubsample: true }).toBuffer()
  const outRel = writeOpt(srcRel.replace(/\.(png|jpe?g)$/i, '.webp'), buf)
  for (const k of [].concat(keys, aliases)) OPT[k] = outRel
  stats.img.push({ key: [].concat(keys)[0], src: srcRel, out: outRel, beforeKB: kb(statSync(src).size), afterKB: kb(buf.length), quality })
}

/* ---------- 1. GLB ---------- */
rmSync(OPT_DIR, { recursive: true, force: true })
mkdirSync(OPT_DIR, { recursive: true })
await optGlb('glb/core', 'arctron/mecha/mecha_base.glb', 'mecha_core.glb', { keep: ['Attack', 'Walking', 'Running'], quality: 80 })
await optGlb(['glb/city', 'arctron/mecha/mecha_city.glb'], 'arctron/mecha/mecha_city.glb', 'mecha_city.glb', { quality: 80 })
await optGlb(['arctron/mecha/mecha_base.glb'], 'arctron/mecha/mecha_base.glb', 'mecha_full.glb', { quality: 82 })

/* ---------- 2. Gambar field (daftar combat-files.js) ---------- */
const cf = readFileSync(join(ROOT, 'hud-preview/city/combat-files.js'), 'utf8')
const LIST = cf.match(/const LIST = `([\s\S]*?)`/)[1].trim().split('\n').map((s) => s.trim()).filter(Boolean)
const MAXW_BY = [[/^stage1\/trees\.webp$/, 1920], [/^stage1\/plants\.webp$/, 1920], [/^stage1\/behemoth\.webp$/, 1600]]
const Q_BY = [
  [/^stage1\/trees\.webp$/, 76], [/^stage1\/plants\.webp$/, 74], [/^stage1\/ground\.webp$/, 78], [/^stage1\/far\.webp$/, 80],
  [/^stage1\/behemoth\.webp$/, 78], [/^stage1\/(boar|hopper)\.webp$/, 80], [/^stage1\/foes\//, 86],
  [/^arctron\/facing\//, 78], [/^arctron\/rig\//, 82], [/^arctron\/mecha\/sets\//, 80], [/^arctron\/mecha\/(warrior|ranger|technician)_/, 80],
  [/^arctron\/mecha\/weapons\//, 82], [/^arctron\/def_/, 83], [/^weapons\//, 82], [/^arctron\/arctron_logo\.webp$/, 78],
]
const seenSrc = new Set()
for (const raw of LIST) {
  if (!/\.(png|webp)$/i.test(raw)) continue
  const webpRel = raw.replace(/\.png$/i, '.webp')
  if (seenSrc.has(webpRel)) continue
  seenSrc.add(webpRel)
  // sumber: salinan webp sing wis ana (piksel padha), iso uga png asline
  const srcRel = existsSync(join(PUB, webpRel)) ? webpRel : raw
  const quality = (Q_BY.find(([re]) => re.test(webpRel)) || [null, 82])[1]
  const aliases = raw !== srcRel ? [raw] : (webpRel !== raw ? [raw] : [])
  const maxW = (MAXW_BY.find(([re]) => re.test(webpRel)) || [null, 0])[1]
  await optImg(webpRel, srcRel, { quality, aliases, maxW })
}
/* solid ranger32 iku properti engine solid.js (lagi digarap sesi liya) -> ora disentuh */
/* helmet.png: preload + gear3d set42 */
await optImg(['arctron/def_warrior_armor_set_lv42/helmet.png', 'arctron/def_warrior_armor_set_lv42/helmet.webp'], 'arctron/def_warrior_armor_set_lv42/helmet.png', { quality: 84 })

/* ---------- 3. Gambar kutha ---------- */
await optImg(['arctron/arctron_panel_bg.webp'], 'arctron/arctron_panel_bg.webp', { quality: 78 })
for (let i = 0; i < 6; i++) {
  await optImg([`arctron/city/kit-c${i}.webp`], `arctron/city/kit-c${i}.webp`, { quality: 80 })
  await optImg([`arctron/city/kit-n${i}.webp`], `arctron/city/kit-n${i}.webp`, { quality: 82 })
}
/* Warga kutha (lembar potret NPC) + ruangan toko */
for (const [dir, q] of [['arctron/mecha/people', 84], ['arctron/mecha/rooms', 80]]) {
  for (const f of readdirSync(join(PUB, dir)).filter((n) => /\.webp$/i.test(n)).sort()) await optImg([`${dir}/${f}`], `${dir}/${f}`, { quality: q })
}
/* arctron_logo_512 (favicon/ikon) lan kit.bin ora diowahi: ukurane cilik / biner */

/* ---------- 4. Isi field non-gambar (JSON, MP3) ikut di-hash ben cache versi bisa immutable ---------- */
const copyOpt = (rel) => {
  if (OPT[rel]) return
  const src = join(PUB, rel)
  if (!existsSync(src)) return
  OPT[rel] = writeOpt(rel, readFileSync(src))
  stats.copies.push(rel)
}
for (const raw of LIST) {
  const rel = raw.replace(/\.png$/i, '.webp').replace(/\.wav$/i, '.mp3')
  if (/\.(json|mp3)$/i.test(rel)) copyOpt(rel)
}
copyOpt('arctron/mecha/weapons/clips/firing-rifle.json')
for (const f of readdirSync(join(PUB, 'arcade-sfx')).filter((n) => /\.mp3$/i.test(n)).sort()) copyOpt('arcade-sfx/' + f)

/* ---------- 5. Manifest: CORE (dibundel nang APK) vs remote (server, manifest + hash) ---------- */
const CORE_RE = [
  /^glb\/(core|city)$/, /^arctron\/mecha\/mecha_city\.glb$/,
  /^arctron\/arctron_logo(\.png|\.webp)$/, /^arctron\/arctron_panel_bg\.webp$/,
  /^arctron\/facing\/lv42_(front|back)\.webp$/,
  /^arctron\/def_warrior_armor_set_lv42\//,
  /^arctron\/rig\//,
  /^arctron\/city\/kit-[cn][0-5]\.webp$/,
]
const isCore = (k) => CORE_RE.some((re) => re.test(k))
const keys = Object.keys(OPT).sort()
const CORE = Object.fromEntries(keys.filter(isCore).map((k) => [k, OPT[k]]))
const REMOTE = Object.fromEntries(keys.filter((k) => !CORE[k]).map((k) => [k, OPT[k]]))
const manifest = { version: sha(Buffer.from(JSON.stringify(REMOTE))).slice(0, 10), assets: REMOTE }
writeFileSync(join(PUB, 'opt-manifest.json'), JSON.stringify(manifest))

const mod = `/* GENERATED dening scripts/optimize-assets.mjs — aja diowahi nganggo tangan. */
export const OPT = ${JSON.stringify(Object.fromEntries(keys.map((k) => [k, OPT[k]])), null, 2)}

/** Aset sing dibundel nang APK (ora butuh jaringan; path hash-e ana ing assets/opt). */
export const CORE = ${JSON.stringify(CORE, null, 2)}

export const MANIFEST_URL = '/assets/opt-manifest.json'
const LS_KEY = 'focus-rpg-opt-manifest-v1'
const hasWindow = typeof window !== 'undefined'

function readCache() {
  try {
    const raw = hasWindow ? window.localStorage.getItem(LS_KEY) : null
    const j = raw ? JSON.parse(raw) : null
    return j && j.assets && typeof j.assets === 'object' ? j.assets : {}
  } catch { return {} }
}
let remote = readCache()

function refreshManifest() {
  if (!hasWindow || typeof fetch !== 'function') return Promise.resolve()
  const base = window.ARCADE_BASE || ''
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null
  return fetch(base + MANIFEST_URL, { cache: 'no-cache', headers: { Accept: 'application/json' }, signal: ctrl?.signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j || !j.assets || typeof j.assets !== 'object') return
      remote = j.assets
      try { window.localStorage.setItem(LS_KEY, JSON.stringify({ version: j.version || '', assets: j.assets })) } catch { /* storage sempit */ }
    })
    .catch(() => {})
    .finally(() => { if (timer) clearTimeout(timer) })
}

/** Ngenteni manifest anyar (paling suwe 1,5 dtk); yen gagal, cache lokal utawa path asli dipakai. */
const wait = hasWindow ? new Promise((r) => setTimeout(r, 1500)) : Promise.resolve()
export const optReady = Promise.race([refreshManifest(), wait])

/** URL aset asli -> path hash (CORE dhisik, banjur manifest remote, yen ora ana tetep path asli). */
export function optUrl(url) {
  if (!url) return url
  const i = url.indexOf('/assets/')
  if (i < 0) return url
  const key = url.slice(i + 8).split(/[?#]/)[0]
  const o = CORE[key] || remote[key]
  return o ? url.slice(0, i + 8) + o : url
}
if (hasWindow) window.optAsset = optUrl
`
writeFileSync(MANIFEST, mod)

/* preload link href ing HTML kutha/tarung (data-opt="<key>") */
for (const file of [HTML_CITY, HTML_COMBAT]) {
  let html = readFileSync(file, 'utf8')
  html = html.replace(/<link\b[^>]*\bdata-opt="([^"]+)"[^>]*>/g, (tag, key) => {
    const o = OPT[key]
    return o ? tag.replace(/\bhref="[^"]*"/, `href="/assets/${o}"`) : tag
  })
  writeFileSync(file, html)
}

const sum = (a, k) => a.reduce((s, x) => s + x[k], 0)
console.log('GLB:')
for (const g of stats.glb) console.log(` ${g.key.padEnd(34)} ${String(g.beforeKB).padStart(7)}KB -> ${String(g.afterKB).padStart(6)}KB  [${g.clips.length} clips]`)
console.log(`Gambar: ${stats.img.length} file ${kb(sum(stats.img, 'beforeKB') * 1024)}KB -> ${kb(sum(stats.img, 'afterKB') * 1024)}KB`)
console.log(`Manifest: ${keys.length} keys (${Object.keys(CORE).length} core, ${Object.keys(REMOTE).length} remote, ${stats.copies.length} salinan JSON/MP3) -> ${relative(ROOT, MANIFEST)}`)
console.log('Remote manifest ->', relative(ROOT, join(PUB, 'opt-manifest.json')), `${(statSync(join(PUB, 'opt-manifest.json')).size / 1024).toFixed(1)}KB version=${manifest.version}`)
