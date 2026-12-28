/* The four Celestra keepers: one low-poly model each, made by Tripo from their own design sheet (tools/tripo_npc.py).
   They have no bones, so they only stand, breathe, turn the head and nod. Floating rings and crystals are real three.js pieces. */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const HERE = new URL('assets/npc3d/tripo/', import.meta.url)
// tall = metres to the top of the model (Liora's includes her jar rack); neck = where the head starts, as a share of it
const BODY = { liora: { tall: 1.67, neck: 0.68 }, brannwen: { tall: 1.98, neck: 0.83 }, seraphel: { tall: 1.92, neck: 0.82 }, vaelith: { tall: 1.98, neck: 0.83 } }

export async function keeper(name) {
  const { tall, neck } = BODY[name]
  const gltf = await new GLTFLoader().loadAsync(new URL(name + '.glb', HERE).href)
  gltf.scene.rotation.y = -Math.PI / 2                                    // Tripo's models look down +x
  gltf.scene.updateMatrixWorld(true)
  const meshes = []
  gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o) })
  const uniforms = { uBreath: { value: 0 }, uNod: { value: 0 }, uTurn: { value: 0 }, uNeck: { value: tall * neck } }
  const parts = meshes.map((o) => {                                       // whole numbers in the file: plain floats before moving them
    const g = new THREE.BufferGeometry()
    for (const [key, a] of Object.entries(o.geometry.attributes)) {
      const data = new Float32Array(a.count * a.itemSize)
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) data[i * a.itemSize + c] = a.getComponent(i, c)
      g.setAttribute(key, new THREE.BufferAttribute(data, a.itemSize))
    }
    g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox()
    return { g, m: o.material }
  })
  const box = parts.reduce((b, p) => b.union(p.g.boundingBox), new THREE.Box3())
  const k = tall / (box.max.y - box.min.y), mid = box.getCenter(new THREE.Vector3())
  const hero = new THREE.Group()
  for (const { g, m } of parts) {
    g.translate(-mid.x, -box.min.y, -mid.z); g.scale(k, k, k)
    m.metalness = 0.08; m.metalnessMap = null; m.roughness = 0.65; m.roughnessMap = null   // no sky to mirror in the world
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = 'uniform float uBreath, uNod, uTurn, uNeck;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float head = smoothstep(uNeck - .03, uNeck + .07, position.y) * (1. - smoothstep(.2, .28, abs(position.x))) * smoothstep(-.2, -.13, position.z);
        float a = uTurn * head, b = uNod * head; vec3 q = transformed - vec3(0., uNeck, 0.);
        q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz; q.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.yz; transformed = q + vec3(0., uNeck, 0.);
        float chest = smoothstep(uNeck * .6, uNeck * .85, position.y) * (1. - head);
        transformed.z *= 1. + uBreath * .02 * chest; transformed.y += uBreath * .005 * smoothstep(uNeck * .5, uNeck, position.y);`)
    }
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; hero.add(mesh)
  }

  // floating pieces, alive: the Oracle's ring of runes, the Warden's shards
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false })
  const floats = []
  if (name === 'seraphel') {
    const ring = new THREE.Group(); ring.position.set(0, tall * .93, -0.14)
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#bff6ff'; x.font = '24px serif'; x.textAlign = 'center'; x.translate(128, 128)
    for (const [i, ch] of [...'ᚨᛉᛟᛞᛊᛚᛇᚱᛗᚦᛒᛈᛏᛖᚺᚾ'].entries()) { x.save(); x.rotate(i / 16 * Math.PI * 2); x.fillText(ch, 0, -96); x.restore() }
    const runes = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.add(runes)
    for (const r of [0.3, 0.215]) ring.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 64), glow(0x8fe9ff)))
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), glow(0xffe2a0)); gem.scale.y = 2; gem.position.set(Math.sin(a) * 0.33, Math.cos(a) * 0.33, 0); gem.rotation.z = -a; ring.add(gem) }
    hero.add(ring); floats.push((t) => { ring.rotation.z = t * 0.25; ring.position.y = tall * .93 + Math.sin(t * 1.3) * 0.012 })
  }
  if (name === 'vaelith') for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), glow(i % 2 ? 0x9a86ff : 0xd2c4ff)); s.scale.set(0.6, 1.6, 0.6); hero.add(s)
    floats.push((t) => { s.position.set(0.42 + (i % 3) * 0.08 + Math.sin(t * 0.9 + i) * 0.02, tall * .83 + (i % 2) * 0.13 + Math.sin(t * 1.4 + i * 1.7) * 0.03, -0.08 + (i - 3) * 0.04); s.rotation.set(0.3 * i, t * 0.8 + i, 0.5) })
  }

  let time = 0
  const update = (dt) => { time += dt; uniforms.uBreath.value = Math.sin(time * 1.75); for (const f of floats) f(time) }
  update(0)
  return { hero, update, tall, nod: (v) => { uniforms.uNod.value = v }, turn: (v) => { uniforms.uTurn.value = v } }
}
