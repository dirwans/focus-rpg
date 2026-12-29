/** GLB loader for the gear of the Mecha Lab. On the lab page and the 3D field preview the packed copies in arctron/opt/ are used (?orig = originals); every other page (old field, city, app) keeps the originals.
 * A copy is used only while it still matches its original (hash in opt/manifest.json), so a changed or new GLB shows at once. Pack again: node scripts/pack-arctron-glb.mjs */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ART } from './art.js'

const PACKED = typeof location !== 'undefined' && ['/mecha-lab/charArctron-lab.html', '/field-alt/field-3d.html'].some((page) => location.pathname.endsWith(page)) && !new URLSearchParams(location.search).has('orig')
const list = PACKED ? fetch(ART + 'opt/manifest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})) : null
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

export async function loadGlb(url) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  if (!PACKED || !url.startsWith(ART + 'mecha/')) return loader.loadAsync(url)
  const rel = url.slice(ART.length), want = (await list)[rel]
  if (want) try {
    const source = await (await fetch(url)).arrayBuffer() // the lab is local, reading the original as well costs nothing
    if (hex(await crypto.subtle.digest('SHA-1', source)) === want) return await loader.loadAsync(ART + 'opt/' + rel)
  } catch (err) { console.warn(err) }
  console.warn(`${rel}: no matching packed copy, original loaded (node scripts/pack-arctron-glb.mjs)`)
  return loader.loadAsync(url)
}
