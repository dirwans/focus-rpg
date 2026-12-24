/* Lava Blade (FBX Diaochan, 347 ewu segitiga) diwaca wae, ora diowahi -> data mentah kanggo make-lava-blade.py. node lava-read.mjs <folder sementara> */
import fs from 'fs'; import { fileURLToPath } from 'url'
globalThis.window = globalThis; globalThis.self = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) }
const root = fileURLToPath(new URL('../../../../', import.meta.url)), T = await import('three'), { FBXLoader } = await import('three/addons/loaders/FBXLoader.js')
const b = fs.readFileSync(root + 'godot-diaochan/assets/weapons/lava_blade/Meshy_AI_Lava_Blade_0908005310_texture.fbx'), o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); o.updateMatrixWorld(true)
const P = [], N = [], U = []; o.traverse((m) => { if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).clone().applyMatrix4(m.matrixWorld); console.log(m.name, g.attributes.position.count / 3, Object.keys(g.attributes), [].concat(m.material).map((k) => k.name + ':' + !!k.map)); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); U.push(g.attributes.uv.array) })
const out = (n, l) => fs.writeFileSync(process.argv[2] + '/' + n, Buffer.concat(l.map((a) => { const f = Float32Array.from(a); return Buffer.from(f.buffer) }))); out('p.f32', P); out('n.f32', N); out('t.f32', U)
// titik sing padha digabung, banjur jaring dientengake (meshoptimizer gawan three.js)
const { MeshoptSimplifier: X } = await import('three/addons/libs/meshopt_simplifier.module.js'); await X.ready
const pos = Float32Array.from(P[0]), key = new Map(), V = [], I = new Uint32Array(pos.length / 3); for (let i = 0; i < I.length; i++) { const k = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 2000)).join(); let j = key.get(k); if (j === undefined) { key.set(k, j = V.length / 3); V.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) } I[i] = j }
const W = Float32Array.from(V), want = +(process.argv[3] || 5000), [lo, err] = X.simplify(I, W, 3, want * 3, 1, ['Prune']); console.log('welded', W.length / 3, '->', lo.length / 3, 'triangles, error', (err * 100).toFixed(3) + '% of size')
fs.writeFileSync(process.argv[2] + '/lv.f32', Buffer.from(W.buffer)); fs.writeFileSync(process.argv[2] + '/li.u32', Buffer.from(Uint32Array.from(lo).buffer))
