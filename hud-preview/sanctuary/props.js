/* The landmarks: free Sketchfab models (assets/CREDITS.md), turned to myth + sci-fi: stone cooled towards violet,
 * crystals and runes lit, and energy, rings and holograms added on top. */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { flow, holo, halo, magic, PL } from './world.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const load = (n) => loader.loadAsync(new URL(`assets/${n}.glb`, import.meta.url).href).then((g) => g.scene)

/** Change every material of a model once: cool the colour, and light the parts named in `glow`. */
function dress(model, tint, glow = {}, shadows = true) {
  const done = new Set()
  model.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = shadows; o.receiveShadow = true
    for (const m of [o.material].flat()) {
      if (done.has(m)) continue
      done.add(m); m.color.multiply(new THREE.Color(tint))
      const g = glow[m.name]
      if (g) { m.emissive = new THREE.Color(g[0]); m.emissiveIntensity = g[1]; m.emissiveMap = m.map }
    }
  })
  return model
}
/** Hundreds of small meshes to one per material (and plain floats, as the packed ones cannot be moved). */
function fuse(model) {
  const groups = new Map(), out = new THREE.Group(); model.updateMatrixWorld(true)
  model.traverse((o) => {
    if (!o.isMesh) return
    const g = new THREE.BufferGeometry()
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const a = o.geometry.attributes[name], n = o.geometry.attributes.position.count, f = new Float32Array(n * size)
      if (a) for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) f[i * size + k] = a.getComponent(i, k)
      g.setAttribute(name, new THREE.BufferAttribute(f, size))
    }
    g.setIndex(o.geometry.index ? o.geometry.index.clone() : [...Array(o.geometry.attributes.position.count).keys()]); g.applyMatrix4(o.matrixWorld)
    if (!groups.has(o.material)) groups.set(o.material, []); groups.get(o.material).push(g)
  })
  for (const [m, list] of groups) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh) }
  return out
}
const place = (S, model, [x, y, z], scale, turn = 0) => { const g = new THREE.Group(); g.add(model); g.position.set(x, y, z); g.scale.setScalar(scale); g.rotation.y = turn; S.add(g); return g }

/** A tree between the camera (south of the hero, above) and the hero turns thin. */
export function fadeTrees(trees, hero, dt) {
  for (const t of trees) {
    const hides = t.z > hero.z && t.z - hero.z < t.tall * 1.2 && Math.abs(t.x - hero.x) < t.reach + 0.5
    t.seen += ((hides ? 0.22 : 1) - t.seen) * Math.min(1, dt * 8)
    const thin = t.seen < 0.98
    if (t.disc) t.disc.visible = t.seen > 0.6
    for (const m of t.mine) { if (m.userData.thin !== thin) { m.userData.thin = thin; m.userData.was ??= [m.transparent, m.depthWrite, m.opacity]; m.transparent = thin || m.userData.was[0]; m.depthWrite = !thin && m.userData.was[1]; m.needsUpdate = true } m.opacity = m.userData.was[2] * (thin ? t.seen : 1) }
  }
}

export async function buildProps(S, time, moving) {
  const [temple, portal, gate, sakura, crystal, stall, obelisk] = await Promise.all(['temple', 'portal', 'gate', 'sakura', 'crystal', 'stall', 'obelisk'].map(load))

  // the temple: old elven ruins on their own rock, the bridge leading down to the plaza
  dress(temple, 0x9c92c4, { Bricks_and_Cliff: [0x2a1850, 0.35] })
  temple.traverse((o) => { if (o.isMesh && /glass|window/i.test(o.material.name)) { o.material.emissive.set(0x7a3cff); o.material.emissiveIntensity = 1.4 } })
  place(S, fuse(temple), [0, -0.85, -28], 1.7)
  { const door = new THREE.Mesh(new THREE.CircleGeometry(1.65, 40), flow(time, 0x5a10c0, 0x4ad8ff)); door.position.set(0, 4.2, -26.75); S.add(door)
    const g = halo(0x9a60ff, 5, 0.35); g.position.copy(door.position); S.add(g)
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ color: 0xc890ff, emissive: 0x9a40ff, emissiveIntensity: 1.2, flatShading: true })); heart.scale.set(0.45, 0.95, 0.45); S.add(heart)
    const rings = [[6.5, 0x8f55ff, 0.14], [3.8, 0x4fd8ff, -0.3]].map(([size, color, speed]) => { const m = magic(time, color, size, speed, 0.95); S.add(m); return m })
    moving.push((t) => { heart.position.set(0, 12.7 + Math.sin(t * 1.3) * 0.2, -28.3); heart.rotation.y = t * 0.8; rings[0].position.set(0, heart.position.y - 1.3, -28.3); rings[1].position.set(0, heart.position.y + 1.4, -28.3) }) }

  // the rune disc of the portal model becomes the plaza floor, its crystal altar the Rune Forge
  dress(portal, 0x8078c0, { Diamond: [0x2fd0ff, 1.1] })
  const disc = portal.getObjectByName('mesh_8') || portal.children.at(-1)
  portal.updateMatrixWorld(true)
  { const plate = disc.clone(); plate.matrix.copy(disc.matrixWorld).decompose(plate.position, plate.quaternion, plate.scale)
    plate.material = disc.material.clone(); plate.material.emissiveMap = plate.material.map; plate.material.emissive = new THREE.Color(0x223a66); plate.material.emissiveIntensity = 0.55; plate.castShadow = false
    const k = new THREE.Group(); k.add(plate)
    const b = new THREE.Box3().setFromObject(k), c = b.getCenter(new THREE.Vector3()), s = 10.2 * PL / (b.max.x - b.min.x)
    plate.position.x -= c.x; plate.position.z -= c.z; plate.position.y -= b.max.y
    place(S, k, [0, 0.035, 0], s) }
  { const altar = portal.clone(); const floor = altar.getObjectByName('mesh_8'); floor?.removeFromParent()
    const k = new THREE.Group(); k.add(altar); k.updateMatrixWorld(true)
    const b = new THREE.Box3().setFromObject(k), c = b.getCenter(new THREE.Vector3()), s = 3.2 / (b.max.x - b.min.x)
    altar.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); place(S, k, [-19, 0, 2], s * 1.2, Math.PI / 2)
    const g = halo(0x40d8ff, 3.5, 0.35); g.position.set(-19, 2, 2); S.add(g) }

  // war gate
  dress(gate, 0xa89ccc, { energyplasma: [0x6a30ff, 2] })
  const mouth = []
  gate.traverse((o) => { if (o.isMesh) mouth.push(o.material) })
  place(S, gate, [0, 0, 22], 1)
  { const d = new THREE.Mesh(new THREE.CircleGeometry(1.47, 40), flow(time, 0x0a3a8a, 0x8a3cff)); d.position.set(0, 3.85, 22); S.add(d); mouth.disc = d }

  // trees with a crystal in their roots
  const trees = [{ x: 0, z: 22, reach: 2.6, tall: 6, mine: mouth, disc: mouth.disc, seen: 1 }]
  dress(sakura, 0xd8c8f0, { Folliage: [0x5a2070, 0.5], Tronc__Crystal: [0x102848, 0.6] })
  for (const [x, z, s, a] of [[-15, -13, 4.6, 0], [14.7, -14, 5, 2], [-14.7, 18.2, 3.6, 4], [21.5, 9.5, 3.4, 1], [21, -1, 3, 3], [-22, -4, 3.2, 5], [-9, -22, 3, 1], [9.5, -21.5, 3.4, 4], [13, 19, 3.2, 2], [-7, 23, 2.6, 0]]) { const tree = sakura.clone(), mine = []
    tree.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mine.push(o.material) } })
    place(S, tree, [x, -0.1 * s, z], s, a); trees.push({ x, z, reach: s * 0.55, tall: s * 1.4, mine, seen: 1 }) }

  // crystal clusters
  dress(crystal, 0xb8a0ff, { Crystal_MAT: [0x7a40e0, 0.75] })
  for (const [x, z, s] of [[-19.8, -9, 1.7], [20.3, -7.7, 1.5], [-11.5, -18, 1.3], [13, 17, 1], [-10, 19.5, 0.9], [11, -11.5, 0.9], [-12, 9.5, 0.8], [19, 15, 1.2]]) { const c = crystal.clone(), mine = []; c.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mine.push(o.material) } }); place(S, c, [x, -0.05, z], s * 0.95, x); trees.push({ x, z, reach: s, tall: s * 2.6, mine, seen: 1 }); const g = halo(0x9a50ff, 3.6 * s, 0.35); g.position.set(x, 1.1 * s, z); S.add(g) }

  // market, with holographic screens of wares
  dress(stall, 0xb4a8d8)
  place(S, stall, [19, 1.55, 4.5], 2.4, -Math.PI / 2)
  for (const [dz, text, color] of [[-1.7, 'ᛗᚨᚱ', 0x6fe3ff], [1.7, 'ᛟᚱᛖ', 0xd070ff]]) { const p = holo(time, text, color, 0.42, 1.68); p.position.set(17.4, 2, 4.5 + dz * 1.2); p.rotation.y = -0.5; S.add(p) }

  // obelisks: the stone and its drifting runes, without the pool under it
  for (const n of ['mesh_20', 'mesh_21', 'mesh_22']) obelisk.getObjectByName(n)?.removeFromParent()
  dress(obelisk, 0xc8c0f0, { blinn1: [0x8a40ff, 1.6], lambert1: [0x2a1660, 0.8] })
  const stone = fuse(obelisk)
  for (const [i, a] of [0.72, 2.3, -2.3, -0.72].entries()) { const x = Math.sin(a) * 5.9 * PL, z = Math.cos(a) * 5.9 * PL, o = stone.clone(); place(S, o, [x, 1.75, z], 1, a)
    const mine = []; o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); mine.push(m.material) } }); trees.push({ x, z, reach: 0.7, tall: 3, mine, seen: 1 })
    const g = halo(0x9a50ff, 1.8, 0.45); S.add(g); moving.push((t) => { g.position.set(x, 3.35 + Math.sin(t * 1.6 + i * 2) * 0.12, z) }) }
  return { trees }
}
