/* Pack GLB senjata/solid/props Arctron menyang public/assets/arctron/opt/ (file asli ora diowahi). Mung sing berubah sing di-pack maneh.
 * manifest.json = hash file asli; Mecha Lab nganggo iki nggo ngerti salinan opt isih cocog opo ora.
 * Butuh gltfpack native (github.com/zeux/meshoptimizer/releases) nang _downloads/gltfpack/bin/.  Run: node scripts/pack-arctron-glb.mjs */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(ROOT, 'public/assets/arctron'), OUT = join(SRC, 'opt')
const EXE = join(ROOT, '_downloads/gltfpack/bin/gltfpack.exe'), LIST = join(OUT, 'manifest.json')
if (!existsSync(EXE)) throw new Error('gltfpack ora ono: ' + EXE)
const old = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {}, next = {}
let packed = 0
for (const dir of ['mecha/weapons', 'mecha/solid', 'props']) {
  for (const f of readdirSync(join(SRC, dir), { recursive: true }).filter((n) => n.endsWith('.glb')).sort()) {
    const src = join(SRC, dir, f), rel = relative(SRC, src).replaceAll('\\', '/'), out = join(OUT, rel)
    const hash = createHash('sha1').update(readFileSync(src)).digest('hex')
    if (old[rel] !== hash || !existsSync(out)) {
      mkdirSync(dirname(out), { recursive: true })
      // -kv: texture dipasang soko kode, tanpa iki UV dibuang
      execFileSync(EXE, ['-i', src, '-o', out, '-cc', '-kn', '-km', '-ke', '-kv', '-vpf', '-vtf', ...(dir === 'mecha/solid' ? ['-vnf'] : [])])
      packed++
      console.log('packed', rel)
    }
    next[rel] = hash
  }
}
writeFileSync(LIST, JSON.stringify(next, null, 1))
console.log(`${packed} di-pack, ${Object.keys(next).length - packed} wis cocog`)
