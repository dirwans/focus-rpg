/* Merges the many small meshes of a dressed hero into one mesh per material, so it needs far fewer draw calls. Off until a page asks for it.
 *   const merged = merge(M)      M = what mecha() returned; do this once per hero
 *   merged.flush()               while loading: build everything now
 *   merged.update()              once per drawn frame, after the last change to the pose and before render()
 *   merged.on = false            draw the original parts again (for comparing)
 *   merged.dispose()             undo everything
 * How it stays exact: every original part keeps its place in the scene, its geometry and its visible flag; it is only moved to a layer no camera draws. The merged meshes use the same material objects and
 * follow the parts themselves (one "bone" per part, read from part.matrixWorld at render time), so bones, hinges, fingers, shields and weapon handles keep moving on their own.
 * A part that appears is drawn as before until its merged copy is ready, a part that disappears is gone in the same frame. The rebuild is spread over frames (option ms). */
import * as THREE from 'three'
import { MeshoptSimplifier as LESS } from 'three/addons/libs/meshopt_simplifier.module.js'

export const ready = LESS.ready // await this before the first merge(); without it everything still works, only with more triangles
let able = false; ready.then(() => able = true)

const HIDDEN = 0, KEEP = 45 // layer mask of a merged part; frames a hidden part stays in the merged mesh, in case it comes back
const ZERO = new Float32Array(16), now = () => performance.now(), up = (n, k) => Math.ceil(n / k) * k

/** Parts use one bone, so the shader reads one matrix instead of four. The result is the same. */
let patched = false; function oneBone() {
  if (patched) return; patched = true; const C = THREE.ShaderChunk, old = C.skinbase_vertex, next = old.replace(/mat4 boneMatY[\s\S]*boneMatW = getBoneMatrix\( skinIndex\.w \);/, `mat4 boneMatY = boneMatX, boneMatZ = boneMatX, boneMatW = boneMatX;
	if ( skinWeight.x < 1.0 ) { boneMatY = getBoneMatrix( skinIndex.y ); boneMatZ = getBoneMatrix( skinIndex.z ); boneMatW = getBoneMatrix( skinIndex.w ); }`)
  if (next === old) return; C.skinbase_vertex = next
  // a part stretched in one direction (sword handle, shield arms) needs the normal of the stretched surface, as three.js does for a plain mesh
  C.skinnormal_vertex = C.skinnormal_vertex.replace('objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;', `if ( skinWeight.x < 1.0 ) objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	else { vec3 sx = skinMatrix[ 0 ].xyz, sy = skinMatrix[ 1 ].xyz, sz = skinMatrix[ 2 ].xyz; objectNormal = normalize( mat3( cross( sy, sz ), cross( sz, sx ), cross( sx, sy ) ) * objectNormal ); }`)
}

const usesUv = (m) => { for (const k in m) if (m[k]?.isTexture && k !== 'envMap') return true; return false }
const plain = (a) => a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized ? a.array : Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(i / a.itemSize | 0, i % a.itemSize))

/** Triangles start..start+count of a geometry with equal corners shared and empty triangles left out. */
function compact(geo, names, start, count) {
  const src = names.map((n) => plain(geo.attributes[n])), size = names.map((n) => geo.attributes[n].itemSize), bits = src.map((a) => new Uint32Array(a.buffer, a.byteOffset, a.length)), I = geo.index?.array, P = bits[names.indexOf('position')]
  let cap = 16; while (cap < count * 2) cap *= 2; const table = new Int32Array(cap).fill(-1), first = new Uint32Array(count), out = new Uint32Array(count); let n = 0
  const same = (a, b) => { for (let k = 0; k < bits.length; k++) { const s = size[k], B = bits[k]; for (let j = 0; j < s; j++) if (B[a * s + j] !== B[b * s + j]) return false } return true }
  for (let i = 0; i < count; i++) {
    const v = I ? I[start + i] : start + i; let h = 2166136261; for (let k = 0; k < bits.length; k++) { const s = size[k], B = bits[k]; for (let j = 0; j < s; j++) h = Math.imul(h ^ B[v * s + j], 16777619) ^ h >>> 15 }
    let q = (h ^ h >>> 13) & cap - 1; while (table[q] >= 0 && !same(first[table[q]], v)) q = q + 1 & cap - 1
    if (table[q] < 0) { table[q] = n; first[n++] = v } out[i] = table[q]
  }
  let w = 0; const eq = (a, b) => { a = first[a] * 3; b = first[b] * 3; return P[a] === P[b] && P[a + 1] === P[b + 1] && P[a + 2] === P[b + 2] }
  for (let i = 0; i + 2 < count; i += 3) { const a = out[i], b = out[i + 1], c = out[i + 2]; if (eq(a, b) || eq(b, c) || eq(a, c)) continue; out[w++] = a; out[w++] = b; out[w++] = c }
  return { n, index: out.slice(0, w), data: src.map((a, k) => { const s = size[k], o = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) o[i * s + j] = a[first[i] * s + j]; return o }) }
}

/** Fewer triangles for the shadow caster, which has no visible surface. error = how far it may move, in units of the geometry. (The black outline was tried too: it visibly changes.) */
function lighter(c, error) {
  if (!able || !error || c.index.length < 60) return c; const P = c.data[0], [index] = LESS.simplify(c.index, P, 3, 0, error, ['ErrorAbsolute']), to = new Int32Array(c.n).fill(-1), from = []
  for (let i = 0; i < index.length; i++) { const v = index[i]; if (to[v] < 0) { to[v] = from.length; from.push(v) } index[i] = to[v] }
  const o = new Float32Array(from.length * 3); from.forEach((v, i) => { for (let j = 0; j < 3; j++) o[i * 3 + j] = P[v * 3 + j] }); return { n: from.length, index, data: [o] }
}

/** Compact copies waiting to be put into a merged mesh. */
const id = (p) => [p.names, p.start, p.count, p.error || 0].join('|'), cache = new WeakMap(); function prepared(piece) { let c = cache.get(piece.geo); if (!c) cache.set(piece.geo, c = new Map()); const k = id(piece); if (!c.has(k)) c.set(k, lighter(compact(piece.geo, piece.names, piece.start, piece.count), piece.error)); return c.get(k) }

/** The parts of one hero as "bones": matrices are read when the frame is drawn; a part that is hidden or not merged yet shrinks to nothing. */
class Parts extends THREE.Skeleton {
  constructor() { super([], []); this.slots = []; this.free = []; this.room(128) }
  room(n) { this.bones = new Array(n).fill(null); this.boneInverses = []; this.boneMatrices = new Float32Array(n * 16); this.boneTexture?.dispose(); this.boneTexture = null }
  add(p) { p.i = this.free.pop() ?? this.slots.length; this.slots[p.i] = p; if (p.i >= this.bones.length) this.room(this.bones.length * 2) }
  drop(p) { this.slots[p.i] = null; this.free.push(p.i) }
  update() { const M = this.boneMatrices, S = this.slots; for (let i = 0; i < S.length; i++) { const p = S[i]; if (p && p.live && p.covered) M.set(p.mesh.matrixWorld.elements, i * 16); else M.set(ZERO, i * 16) } if (this.boneTexture) this.boneTexture.needsUpdate = true }
}

/** options: shadow = how many metres the simplified shadow caster may differ from the original (0 = keep every triangle), ms = time per frame for rebuilding, also = more things to merge that hang outside the hero (functions giving an object or nothing). */
export function merge(M, { ms = 3, also = [], shadow: soft = 0.0005 } = {}) {
  oneBone(); const { hero } = M, root = new THREE.Group(), parts = new Map(), buckets = new Map(), bones = new Parts(); root.name = 'merged'; const free = (o, seen) => { seen &&= o.visible; if (o.isMesh && !seen) o.geometry.dispose(); for (const c of o.children) free(c, seen) }; free(hero, true); hero.add(root) // hidden gear that was drawn before leaves the graphics memory
  let stamp = 0, on = true, moved = true, keep = KEEP; const stats = { frames: 0, ms: 0, worst: 0 }

  /** What a mesh is made of, or null when it has to stay as it is. */
  function pieces(m) {
    const g = m.geometry, mats = [m.material].flat(), A = g.attributes, all = g.index ? g.index.count : A.position?.count
    if (!all || !A.normal || A.tangent || m.isSkinnedMesh || m.isInstancedMesh || m.isBatchedMesh || m.morphTargetInfluences?.length || m.customDepthMaterial || g.drawRange.start || g.drawRange.count !== Infinity || Object.values(g.morphAttributes).length) return null
    const groups = Array.isArray(m.material) ? g.groups.map((q) => ({ start: q.start, count: Math.min(q.count, all - q.start), mat: mats[q.materialIndex] })).filter((q) => q.mat && q.count > 0) : [{ start: 0, count: all, mat: mats[0] }], out = [], unit = Math.cbrt(Math.abs(m.matrixWorld.determinant())) || 1, near = (e) => 2 ** (Math.round(Math.log2(e / unit) * 2) / 2)
    for (const { start, count, mat } of groups) {
      if (mat.transparent || !mat.visible || mat.wireframe || mat.alphaTest || (mat.vertexColors && !A.color)) return null
      const names = ['position', 'normal', ...(A.uv && usesUv(mat) ? ['uv'] : []), ...(mat.vertexColors ? ['color'] : [])], shape = names.map((n) => n + A[n].itemSize)
      out.push({ key: [mat.uuid, shape, +m.receiveShadow, m.renderOrder].join(), geo: g, names, start, count, mat })
      if (m.castShadow) out.push({ key: 'shadow' + (mat.shadowSide ?? mat.side) + (mat.shadowSide === null ? '' : 's'), geo: g, names: ['position'], start, count, mat, shadow: true, error: soft && near(soft) })
    }
    return out
  }
  const mark = (m) => { const g = m.geometry, a = g.attributes; return (a.position?.version || 0) + (a.normal?.version || 0) + (a.uv?.version || 0) + (a.color?.version || 0) + (g.index?.version || 0) }
  const show = (p, yes) => { if (p.away === !yes) return; p.away = !yes; p.mesh.layers.mask = yes ? p.mask : HIDDEN; if (!yes) p.mesh.geometry.dispose() } // dispose = free its graphics memory; three.js loads it again when it is ever drawn
  function forget(p) { show(p, true); p.geo.dispose(); p.dead = true; p.covered = false; p.live = false; parts.delete(p.mesh); job = null; if (p.list && !held(p)) bones.drop(p); moved = true }
  function visit(m) {
    let p = parts.get(m); if (p && (p.geo !== m.geometry || p.mat !== m.material || p.ver !== mark(m) || p.cast !== m.castShadow)) { forget(p); p = null }
    if (!p) { p = { mesh: m, geo: m.geometry, mat: m.material, ver: mark(m), cast: m.castShadow, mask: m.layers.mask, away: false, live: false, covered: false, list: pieces(m) }; parts.set(m, p); if (p.list) bones.add(p); moved = true }
    if (p.list) { const loose = m.matrixWorld.determinant() * hero.matrixWorld.determinant() < 0; if (loose !== p.loose) { p.loose = loose; moved = true } }
    if (!p.live) { p.live = true; moved = true } p.stamp = stamp; if (p.list && !p.loose) p.seen = stamp
  }
  const walk = (o) => { if (!o.visible || o === root) return; if (o.isMesh && !o.isSkinnedMesh) visit(o); for (const c of o.children) walk(c) }
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }, inside = (o) => { for (let q = o; q; q = q.parent) if (q === hero) return true; return false }

  const good = (p) => p.live && p.list && !p.loose
  function sort() { // which parts belong in which merged mesh
    for (const b of buckets.values()) b.want = false
    for (const p of parts.values()) if (good(p)) for (const q of p.list) { let b = buckets.get(q.key); if (!b) buckets.set(q.key, b = { key: q.key, names: q.names, size: q.names.map((n) => q.geo.attributes[n].itemSize), mat: q.mat, shadow: q.shadow, has: new Set(), span: new Map(), mesh: null }); if (!b.has.has(p)) b.want = true }
    for (const p of parts.values()) if (p.list) { p.covered = good(p) && p.list.every((q) => buckets.get(q.key).has.has(p)); show(p, !(p.covered && on)) }
    for (const b of buckets.values()) { b.alive = false; for (const p of b.has) if (p.covered && p.live) { b.alive = true; break } if (b.mesh) b.mesh.visible = b.alive }
    moved = false
  }
  const held = (p) => { for (const b of buckets.values()) if (b.has.has(p)) return true; return false }
  /** One merged mesh, in small steps (yield = a good moment to stop for this frame). List order = order of the parts in the scene, so equal depths resolve the same way every time. Parts that stay are copied from the mesh that is there. */
  function* build(b) {
    const list = [], old = b.mesh?.geometry, span = new Map(); for (const p of parts.values()) if (good(p) || (p.list && !p.loose && !p.dead && b.has.has(p) && stamp - p.seen < keep)) p.list.forEach((q, k) => { if (q.key === b.key) list.push([p, q, p.i + '/' + k]) })
    const from = new Map(); for (const [p, q, k] of list) if (!b.has.has(p)) { from.set(k, prepared(q)); yield }
    const { names, size, mat, shadow } = b; let n = 0, t = 0; for (const e of list) { const s = from.get(e[2]) || b.span.get(e[2]); span.set(e[2], { v: n, n: s.n, i: t, t: s.t ?? s.index.length }); n += s.n; t += s.t ?? s.index.length }
    const g = new THREE.BufferGeometry(), index = n > 65535 ? new Uint32Array(t) : new Uint16Array(t), who = new Uint16Array(n * 2), weight = new Uint8Array(n * 4), data = size.map((s) => new Float32Array(n * s)); yield
    for (const [p, , k] of list) {
      const to = span.get(k), c = from.get(k), was = c ? null : b.span.get(k), I = c ? c.index : old.index.array.subarray(was.i, was.i + was.t), add = to.v - (c ? 0 : was.v)
      size.forEach((s, a) => data[a].set(c ? c.data[a] : old.attributes[names[a]].array.subarray(was.v * s, (was.v + was.n) * s), to.v * s)); for (let i = 0; i < I.length; i++) index[to.i + i] = I[i] + add; for (let i = to.v; i < to.v + to.n; i++) { who[i * 2] = p.i; weight[i * 4] = 255 } yield
    }
    // from here on in one go: the new mesh takes the place of the old one
    const had = b.has; b.has = new Set(list.map(([p]) => p)); b.span = span; for (const p of had) if (p.dead && !held(p)) bones.drop(p); for (const [, q] of list) cache.get(q.geo)?.delete(id(q))
    old?.dispose(); if (!list.length) { b.mesh?.removeFromParent(); if (shadow) b.mesh?.material.dispose(); buckets.delete(b.key); return }
    names.forEach((name, a) => g.setAttribute(name, new THREE.BufferAttribute(data[a], size[a])))
    g.setIndex(new THREE.BufferAttribute(index, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(who, 2)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true)); b.tris = t / 3; b.verts = n
    if (b.mesh) b.mesh.geometry = g; else {
      const m = b.mesh = new THREE.SkinnedMesh(g, shadow ? new THREE.MeshBasicMaterial({ side: mat.side, shadowSide: mat.shadowSide }) : mat); m.bind(bones, new THREE.Matrix4()); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4); m.renderOrder = shadow ? 0 : +b.key.split(',').at(-1); m.castShadow = !!shadow; m.receiveShadow = !shadow && b.key.split(',').at(-2) === '1'
      if (shadow) { m.onBeforeRender = () => g0(m, 1, -1); m.onAfterRender = () => g0(m, 0, Infinity) } // only the shadow is wanted: three.js skips a draw with a negative count
      root.add(m)
    }
  }
  const g0 = (m, start, count) => { m.geometry.drawRange.start = start; m.geometry.drawRange.count = count }
  let job = null // the mesh being built; dropped when a part changes meanwhile
  function work(until) {
    const t0 = now(); let any = false
    while (true) {
      if (!job) { const b = [...buckets.values()].find((b) => b.want || (b.has.size && [...b.has].some((p) => p.dead || p.loose || (!p.live && stamp - p.seen >= keep)))); if (!b) break; job = build(b) }
      any = true; if (job.next().done) { job = null; sort() } if (now() > until) break
    }
    if (any) { const t = now() - t0; stats.ms += t; stats.worst = Math.max(stats.worst, t); stats.frames++ } return !any
  }
  function look() {
    stamp++; walk(hero); for (const f of also) { const o = f(); if (o && !inside(o) && shown(o)) walk(o) } for (const k of ['shield', 'weapon']) { const o = M.guns?.[M.on?.[k]]; if (o?.isObject3D && o.parent && !inside(o) && shown(o)) walk(o) }
    for (const p of parts.values()) if (p.stamp !== stamp) { if (p.live) { p.live = false; moved = true } if (!p.dead && stamp - p.stamp > KEEP * 4) forget(p) }
    if (moved) sort()
  }
  const api = {
    root, stats, bones,
    update() { if (!on) return; look(); work(now() + ms) },
    /** Everything at once, for loading screens. */
    flush() { if (!on) return 0; const t = now(); keep = 0; look(); work(Infinity); keep = KEEP; return now() - t },
    get ready() { return ![...buckets.values()].some((b) => b.want) },
    get on() { return on }, set on(v) { on = v; root.visible = v; for (const p of parts.values()) if (p.list) show(p, !(p.covered && v)) },
    /** Numbers for testing. */
    info() { let verts = 0, tris = 0, shadowTris = 0, bytes = 0, calls = 0, shadowCalls = 0; for (const b of buckets.values()) if (b.mesh?.visible) { if (b.shadow) { verts += b.verts; shadowTris += b.tris; shadowCalls++ } else { verts += b.verts; tris += b.tris; calls++ } for (const a of [...Object.values(b.mesh.geometry.attributes), b.mesh.geometry.index]) bytes += a.array.byteLength } const left = [...parts.values()].filter((p) => p.live && !p.covered); return { calls, shadowCalls, verts, tris, shadowTris, bytes, parts: [...parts.values()].filter((p) => p.covered).length, left: left.map((p) => p.mesh) } },
    dispose() { for (const p of parts.values()) show(p, true); for (const b of buckets.values()) { b.mesh?.geometry.dispose(); if (b.shadow) b.mesh?.material.dispose() } bones.dispose(); root.removeFromParent(); parts.clear(); buckets.clear() },
  }
  return api
}
