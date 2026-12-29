/* See-through cloth on a set: the back panels (one drawing, mirrored) and the front cloth, each one a loose panel that moves as cloth (cloth.js).
 * Lit like the rest of the set: the vines are the same polished gold as the engraving of the armor, the thin cloth is bright and even. Nothing runs or flickers over it. */
import * as THREE from 'three'
import { ASSET_BASE } from '../../config.js'

const GEAR = ASSET_BASE + 'celestra/gear/', { lerp } = THREE.MathUtils
/** Per set: picture and outline of the panels; both are made by celestra-pathfinder-55/tools/panels.py. */
const LIST = { pathfinder55: 'pathfinder55-holo' }
/** -> [{ mesh, panel }]: panel goes to cloth(), then the mesh is bound to the skeleton that comes back. */
export async function holo(set) {
  const o = LIST[set]; if (!o) return []
  const [map, J] = await Promise.all([new THREE.TextureLoader().loadAsync(GEAR + o + '.webp'), fetch(GEAR + o + '.json').then((r) => r.json())]); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, transparent: true, side: THREE.DoubleSide, depthWrite: false }); mat.userData.metalwork = true // look.js: the gold mirrors the studio
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
    float gold = smoothstep(.0, .12, diffuseColor.r - diffuseColor.b), tone = clamp(diffuseColor.r / .45, .35, 1.15);
    diffuseColor.rgb = mix(vec3(.05, .29, .31) * (.55 + 1.3 * diffuseColor.g), vec3(.62, .32, .075) * tone, gold);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.75, .33, gold);\n#define metalness (gold * .5)')
    .replace('#include <emissivemap_fragment>', '#undef metalness\nfloat slant = 1. - abs(dot(normal, normalize(vViewPosition))); diffuseColor.a = min(1., diffuseColor.a * mix(.62 + 1.1 * slant * slant, 1., gold)); // thin cloth: clear from the front, dense where a fold turns away\ntotalEmissiveRadiance += mix(diffuseColor.rgb * .10, diffuseColor.rgb * .10, gold);')
    .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = min(gl_FragColor.rgb, diffuseColor.rgb * mix(1.05, 1.45, gold)); // the studio lamps must not blow the folds out to white\n#include <tonemapping_fragment>') }
  mat.customProgramCacheKey = () => 'holo'
  const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.8, side: THREE.DoubleSide })
  return J.panels.flatMap((f, k) => (f.single ? [0] : [1, -1]).map((m) => { const NX = f.xz[0].length - 1, N = f.rows.length, at = [], uv = [], ix = []
    f.rows.forEach(([y, a, b], r) => { for (let c = 0; c <= NX; c++) { const x = lerp(a, b, c / NX); at.push((m || 1) * f.xz[r][c][0], y, f.xz[r][c][1]); uv.push((k + (x - f.left) / J.cell) / J.panels.length, (J.top - y) / J.tall) } })
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < NX; c++) { const a = r * (NX + 1) + c, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals()
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = `holo${k}${m > 0 ? 'L' : m ? 'R' : ''}`; mesh.frustumCulled = false; mesh.renderOrder = 6 + k; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = shade // only the gold throws a shadow, the thin cloth lets the light through mesh.onBeforeRender = (r, scene) => { mat.colorWrite = !!scene.background }
    // look.js draws the lights once more without background for its bloom: the cloth stays out of that, or it would shine like a lamp
    return { mesh, panel: { ...f.net, geo, side: m } } }))
}
