/* Loads public/assets/arctron/city/kit.bin + kit-c*.webp + kit-n*.webp into Three.js meshes (metres).
 * Reuses the exact binary layout & SETS recipes from src/arcade-rig/city-kit.js (read-only). */
import * as THREE from 'three'

export const UNIT = 309 // exact city-map.js conversion requested: 309 units = 1 m
const BASE = '/assets/arctron/city/'
const C = Math.cos, S = Math.sin, Q = Math.PI / 2

/** Loads kit.bin and per-layer albedo/normal textures, returns { items, materials, build(name, opts) }. */
export async function loadCityKit(baseUrl = BASE) {
  const get = async (f) => {
    const r = await fetch(baseUrl + f)
    if (!r.ok) throw new Error(`${f} HTTP ${r.status}`)
    return r
  }
  const raw = await new Response((await get('kit.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const hdrLen = new DataView(raw).getUint32(0, true)
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hdrLen)))
  const D = 4 + hdrLen
  const items = {}
  for (const [k, q] of Object.entries(meta.items)) {
    const g = (T, o, c) => new T(raw, D + o, c)
    const v = q.v
    items[k] = {
      size: q.size,
      i: g(Uint16Array, q.x, q.i),
      p: g(Int16Array, q.p, v * 3),
      n: g(Int8Array, q.n, v * 3),
      t: g(Uint16Array, q.t, v * 2),
      l: g(Uint8Array, q.l, v),
      uv: q.uv,
      v,
    }
  }

  const loader = new THREE.TextureLoader()
  const loadTex = (url, srgb) => new Promise((res, rej) => {
    loader.load(url, (tex) => {
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      tex.flipY = false
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      res(tex)
    }, undefined, rej)
  })

  const layers = meta.layers
  const albedoTex = await Promise.all(Array.from({ length: layers }, (_, i) => loadTex(`${baseUrl}kit-c${i}.webp`, true)))
  const normalTex = await Promise.all(Array.from({ length: layers }, (_, i) => loadTex(`${baseUrl}kit-n${i}.webp`, false)))

  const materials = Array.from({ length: layers }, (_, i) => new THREE.MeshStandardMaterial({
    map: albedoTex[i],
    normalMap: normalTex[i],
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.72,
    metalness: 0.35,
    side: THREE.FrontSide,
  }))

  // Same SETS compositions as src/arcade-rig/city-kit.js, converted to Three.js metres (+Z = toward camera)
  const makePile = () => {
    const buckets = Array.from({ length: layers }, () => ({ pos: [], nor: [], uv: [] }))
    const api = {
      add(k, x, y, z, s = 1, ry = 0) {
        const q = items[k]
        if (!q) throw new Error('Missing kit item: ' + k)
        const [a, b, c] = Array.isArray(s) ? s : [s, s, s]
        const o = C(ry), e = S(ry), V = q.v
        // Note: test original triangle winding vs flipped winding after Z -> -Z mirror.
        const idx = q.i
        for (let t = 0; t < idx.length; t += 3) {
          const tri = [idx[t], idx[t + 1], idx[t + 2]]
          const layer = q.l[tri[0]]
          const buck = buckets[layer]
          for (const i of tri) {
            const X = (q.p[i] / 4) * a
            const Y = (q.p[i + V] / 4) * b
            const Z = (q.p[i + V * 2] / 4) * c
            const l = q.n[i] / a
            const m = q.n[i + V] / b
            const n = q.n[i + V * 2] / c
            const h = Math.hypot(l, m, n) || 1
            const wx = x + X * o - Z * e
            const wy = y + Y
            const wz = z + X * e + Z * o
            const nx = (l * o - n * e) / h
            const ny = m / h
            const nz = (l * e + n * o) / h
            buck.pos.push(wx / UNIT, wy / UNIT, -wz / UNIT)
            buck.nor.push(nx, ny, -nz)
            buck.uv.push(q.uv[0] + (q.t[i] / 65535) * q.uv[1], q.uv[0] + (q.t[i + V] / 65535) * q.uv[1])
          }
        }
        return api
      },
      toGroup({ tint = null, castShadow = false, receiveShadow = true, side = THREE.FrontSide } = {}) {
        const group = new THREE.Group()
        buckets.forEach((buck, layer) => {
          if (!buck.pos.length) return
          const geo = new THREE.BufferGeometry()
          geo.setAttribute('position', new THREE.Float32BufferAttribute(buck.pos, 3))
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(buck.nor, 3))
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(buck.uv, 2))
          const mat = (tint || side !== THREE.FrontSide) ? materials[layer].clone() : materials[layer]
          if (tint) mat.color.setRGB(...tint)
          if (side !== THREE.FrontSide) mat.side = side
          const mesh = new THREE.Mesh(geo, mat)
          mesh.castShadow = castShadow
          mesh.receiveShadow = receiveShadow
          mesh.userData.layer = layer
          group.add(mesh)
        })
        return group
      },
    }
    return api
  }

  const slab = (p, r) => {
    for (const x of [-0.5, 0.5]) for (const z of [290, 860]) p.add('floor', x * r, 700, z, [r / 814, 1, 0.7])
    return p
  }

  const SETS = {
    stall: (p) => p.add('cell', 0, 0, 40, [1.12, 1.22, 0.56]).add('pod', -120, 806, 60, [0.72, 0.62, 0.58]).add('corner', 262, 806, 70, [0.42, 0.5, 0.5], Q * 2).add('ac', 255, 1136, 60, 0.62, -Q).add('pod', -190, 1279, 90, [0.46, 0.4, 0.42], Q).add('sky', 30, 1279, 60, 0.5).add('acs', -385, 330, 60, 0.6, Q).add('ladder', 400, 0, -60, [0.8, 1.06, 0.8], Q).add('post', -372, 0, -196, [0.5, 1.12, 0.5]).add('post', 372, 0, -196, [0.5, 1.12, 0.5]).add('beam', 0, 790, -200, [0.6, 0.6, 0.93], Q),
    deck: (p) => p.add('deck', 0, 0, 0, [0.84, 1, 0.6]).add('pod', -250, 330, 60, 0.62).add('pod', -230, 800, 70, [0.5, 0.46, 0.5], Q).add('corner', 190, 330, 90, 0.56, Q).add('ac', 200, 700, 80, 0.8, Q * 2.2),
    stair: (p) => p.add('stair', 0, 0, 0, [0.34, 0.63, 0.4]),
    dock: (p) => { for (const s of [-1, 1]) p.add('post', s * 345, 0, 60, [1.1, 1.05, 1.1]).add('post', s * 345, 0, 700, [1.1, 1.05, 1.1]).add('ac', s * 330, 790, 40, 0.34, s > 0 ? -Q : Q); return p.add('beam', 0, 720, 60, [1.1, 0.9, 0.94], Q).add('deck', 0, 690, 420, [0.68, 0.86, 0.8]).add('pod', -170, 975, 460, 0.56, 0).add('corner', 225, 975, 470, 0.46, Q).add('ladder', -372, 0, 30, [0.8, 1.3, 0.8], 0) },
    bay: (p) => { for (const s of [-1, 1]) p.add('post', s * 455, 0, 40, [1.1, 0.96, 1.1]).add('post', s * 335, 0, 40, [0.9, 0.96, 0.9]); return slab(p, 500).add('beam', 0, 632, 30, [1.1, 0.9, 1.16], Q).add('ladder', 396, 0, 30, [0.7, 0.92, 0.7]).add('acs', -396, 420, 60, 0.28) },
    fill: (p) => { for (const s of [-1, 1]) p.add('post', s * 372, 0, 40, [1.1, 0.96, 1.1]); return slab(p, 400).add('beam', 0, 632, 30, [1.1, 0.9, 0.93], Q).add('pod', -178, 0, 330, [0.4, 0.8, 0.56]).add('corner', 178, 0, 330, [0.46, 0.46, 0.6]).add('pod', 178, 304, 340, [0.4, 0.4, 0.56]) },
    hq: (p) => { SETS.bay(p); for (const s of [-1, 1]) p.add('post', s * 560, 0, 60, [1.2, 1.78, 1.2]).add('pod', s * 330, 726, 760, [0.62, 0.62, 0.7]); return p.add('window', 0, 726, 330, [0.86, 0.84, 1]).add('floor', 0, 1230, 560, [1.42, 1.2, 0.96]).add('ac', -330, 1262, 560, 0.62, Q).add('sky', 60, 1262, 520, 0.8).add('acs', 330, 1262, 460, 0.6) },
    stack: (p) => p.add('pod', -160, 730, 460, 0.74).add('corner', 330, 730, 420, 0.62, Q).add('pod', -90, 1294, 470, [0.62, 0.56, 0.6], Q).add('acs', 330, 1140, 400, 0.72).add('corner', -120, 1721, 470, 0.42, Q).add('ladder', -330, 730, 150, [0.8, 0.74, 0.8]).add('sky', 330, 1340, 420, 0.7),
    stackS: (p) => p.add('pod', -60, 730, 470, [0.62, 0.6, 0.62]).add('corner', 300, 730, 430, 0.44, Q * 2).add('ac', -120, 1188, 460, 0.6, -Q).add('acs', 120, 1188, 470, 0.5),
    side: (p) => p.add('stair', 0, 0, 0, [0.13, 0.9, 0.4], Q),
    pad: (p) => { for (const x of [-250, 250]) for (const z of [-235, 235]) p.add('floor', x, 158, z, [0.6, 1, 0.57]); for (const s of [-1, 1]) p.add('beam', 0, 78, s * 420, [1, 1, 1.12], Q).add('post', s * 440, 0, -400, [1, 0.22, 1]).add('post', s * 440, 0, 400, [1, 0.22, 1]); return p.add('post', 0, 0, -400, [1, 0.22, 1]) },
    ship: (p) => p.add('ship', 0, 0, 0, 1.05),
    tower: (p) => { p.add('floor', 0, 0, 0, [0.66, 1.4, 0.66]); for (const x of [-1, 1]) for (const z of [-1, 1]) p.add('post', x * 165, 30, z * 165, [0.8, 0.8, 0.8]).add('post', x * 165, 610, z * 165, [0.7, 0.8, 0.7]); for (const y of [400, 830]) for (const s of [-1, 1]) p.add('beam', 0, y, s * 165, [0.55, 0.55, 0.4], Q).add('beam', s * 165, y, 0, [0.55, 0.55, 0.4]); return p.add('pod', 0, 42, 20, [0.3, 0.42, 0.34]).add('ladder', 40, 30, 120, [0.9, 1.52, 0.9]).add('floor', 0, 1180, 0, [0.72, 1.2, 0.72]).add('cross', 0, 1212, 0, [0.56, 0.52, 0.56]).add('floor', 0, 1552, 0, [0.62, 1, 0.62]).add('sky', 60, 1580, 40, 0.5).add('acs', -130, 1580, 60, 0.42).add('acs', 330, 700, 20, 0.5, Q) },
    term: (p) => p.add('term', 0, 0, 0, 1.3, -0.42),
    cargo: (p) => p.add('pod', -20, 0, 0, 0.36).add('pod', 0, 275, 10, [0.26, 0.22, 0.26], 0.5),
    fence: (p) => p.add('wall', 0, 0, 0, [0.34, 1.3, 0.8]).add('acs', 0, 780, 10, 0.62),
  }

  return {
    meta,
    items,
    materials,
    makePile,
    SETS,
    build(name, opts = {}) {
      const p = makePile()
      SETS[name](p)
      return p.toGroup(opts)
    },
  }
}
