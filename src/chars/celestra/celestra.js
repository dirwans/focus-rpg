/* Celestra body: soft skin on one skeleton, playing the motions of the Mecha Lab. Knows nothing about the page. */
import { passOf as swordPass } from './sentinel-combo.js'
import { passOf as staffPass } from './oracle-combo.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { POSE, solve } from './poses.js'
import { lean } from './muscle.js'
import { softArms } from './twist.js'
import { trunkGuard } from './guard.js'
import { neckFlow } from './neck.js'
import { steer } from './steer.js'
import { fingers, handle } from './fingers.js'
import { ASSET_BASE } from '../config.js'

const DATA = ASSET_BASE + 'celestra/', CLIPS = ASSET_BASE + 'arctron/mecha/mecha_base.glb'
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), strip = (n) => n.replace(/^mixamorig:?/, '')
/** Dark line around the figure: the mesh again, inside out, a little thicker and 12 mm further away, so folds of the skin stay clean. */
export const inkScale = { value: 1 }, inkList = [] // one width for all outlines (look.js)
export function outline(mesh, size, color = 0x14121a) {
  const tips = !!mesh.geometry.attributes.ink, m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
  inkList.push(m); m.onBeforeCompile = (s) => { s.uniforms.uInk = inkScale; s.vertexShader = 'uniform float uInk;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${size.toFixed(5)} * uInk${tips ? ' * ink' : ''};`); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * (mvPosition - vec4(0., 0., .012, 0.));'); if (tips) s.vertexShader = 'attribute float ink;\n' + s.vertexShader }
  m.customProgramCacheKey = () => 'ink' + size + tips
  const o = new THREE.SkinnedMesh(mesh.geometry, m); o.bind(mesh.skeleton, mesh.bindMatrix); o.frustumCulled = false; return o
}
/** Stand-in for fingers() on a body with its own finger bones: the middle, ring and little finger curl as the first one does. */
const copies = (follow, bones) => ({ extra: [], hands: {}, grip() {}, update() { for (const k in follow) if (follow[k]) bones[k].quaternion.copy(bones[follow[k]].quaternion) } })
/** other = another body on the same motion system (Bionex): { geo, bones: [{ name, parent, at }], materials, follow: { bone: source bone or null } }.
 * Its rest bones carry no rotation and stand in her rest pose; bones in follow are not part of the motions. */
export async function celestra(which = 'female', other = null) {
  const [mx, info, bin, g] = await Promise.all([fetch(DATA + 'clips.json').then((r) => r.json()), other ? { bones: other.bones } : fetch(DATA + `body-${which}.json`).then((r) => r.json()), other ? null : fetch(DATA + `body-${which}.bin`).then((r) => r.arrayBuffer()), new GLTFLoader().loadAsync(CLIPS)])
  let n, geo
  if (other) { geo = other.geo; n = geo.attributes.position.count }
  else {
  n = info.verts; geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, 0, n * 3), 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, n * 16, n * 4), 4)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, n * 12, n * 4), 4, true))
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, n * 20, n * 4), 4, true)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, n * 24, info.tris * 3), 1))
  // shape fixes for legs opened sideways: [left place, left normal, right place, right normal]
  { const f = await fetch(DATA + `body-${which}-fix.bin`).then((r) => r.arrayBuffer()), part = (i) => new THREE.BufferAttribute(new Float32Array(f, i * n * 12, n * 3), 3); 
    const joint = Object.fromEntries(info.bones.map((b) => [b.name, new THREE.Vector3(...b.at)])), [grow, bend] = lean(geo, info.bones, joint) // third shape: lean muscle
    geo.morphAttributes.position = [part(0), part(2), new THREE.BufferAttribute(grow, 3)]; geo.morphAttributes.normal = [part(1), part(3), new THREE.BufferAttribute(bend, 3)]; geo.morphTargetsRelative = true }
  let at = 0; info.groups.forEach((c, i) => { geo.addGroup(at, c, i); at += c })
  }
  const rest = {}, bones = {}, up = {}; for (const b of info.bones) { rest[b.name] = new THREE.Vector3(...b.at); bones[b.name] = Object.assign(new THREE.Bone(), { name: b.name }); up[b.name] = b.parent }
  const hero = new THREE.Group(); for (const k in bones) { const p = up[k]; (p ? bones[p] : hero).add(bones[k]); bones[k].position.copy(rest[k]); if (p) bones[k].position.sub(rest[p]) }
  const guard = trunkGuard(geo, info.bones, bones, rest), soft = softArms(geo, info.bones, bones, rest), blade = steer(bones, rest), hands = other ? copies(other.follow, bones) : fingers(geo, info.bones, soft.extra.length, bones, rest), place = hero.updateMatrixWorld; hero.updateMatrixWorld = function (f) { blade.undo(); place.call(this, f); guard.update(); blade.update(); soft.update(); hands.update(); place.call(this, f) }
  hero.updateMatrixWorld(true)
  let skin, face = async () => {}
  if (other) { skin = new THREE.SkinnedMesh(geo, other.materials); skin.bind(new THREE.Skeleton([...info.bones.map((b) => bones[b.name]), ...soft.extra])); skin.castShadow = true; skin.receiveShadow = true; skin.frustumCulled = false; hero.add(skin) }
  else {
  const faces = {}
  const mat = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })
  const SKIN = '#debdb1', p = geo.attributes.position, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = p.getZ(i) > 0 ? (p.getX(i) + 0.09) / 0.18 : p.getX(i) > 0 ? 2 : -1; uv[i * 2 + 1] = p.getZ(i) > 0 ? (p.getY(i) - 1.65) / 0.18 : 1.5 } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const flesh = mat(0xf6dccd, 0.62); face = async (id) => { faces[id] ??= new THREE.TextureLoader().loadAsync(DATA + `face-${id}.png`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }); flesh.map = await faces[id] }; await face(which); const light = mat(0x9fd8ff, 0.4); light.emissive.set(0x4aa8ff); light.emissiveIntensity = 0.9
  skin = new THREE.SkinnedMesh(geo, [flesh, mat(0x23252d, 0.8), mat(0xc3cad6, 0.42), mat(0x4a4f63, 0.7), light]); skin.bind(new THREE.Skeleton([...info.bones.map((b) => bones[b.name]), ...soft.extra, ...hands.extra])); skin.castShadow = true; skin.receiveShadow = true; skin.frustumCulled = false
  // no drawn line on the head where the ear grows out of it, or the two look like separate pieces
  const near = (v, a, b, f) => THREE.MathUtils.smoothstep(v, a - f, a) * (1 - THREE.MathUtils.smoothstep(v, b, b + f)), ink = new Float32Array(n); for (let i = 0; i < n; i++) ink[i] = 1 - near(Math.abs(p.getX(i)), 0.05, 0.2, 0.01) * near(p.getY(i), 1.722, 1.80, 0.012) * near(p.getZ(i), -0.075, 0.05, 0.015) - near(Math.abs(p.getX(i)), -1, 0.13, 0.02) * near(p.getY(i), 1.475, 1.62, 0.012) * near(p.getZ(i), -0.02, 1, 0.01); for (const k of ['Left', 'Right']) { const c = rest[k + 'Arm'].clone().lerp(rest[k + 'ForeArm'], 0.16); for (let i = 0; i < n; i++) ink[i] *= THREE.MathUtils.smoothstep(Math.hypot(p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z), 0.1, 0.15) } geo.setAttribute('ink', new THREE.BufferAttribute(ink, 1))
  const edge = outline(skin, 0.0016); hero.add(skin, edge); skin.morphTargetInfluences = edge.morphTargetInfluences = [0, 0, 0]
  const dir = new THREE.Vector3(), open = () => ['Left', 'Right'].forEach((s, i) => { dir.set(0, -1, 0).applyQuaternion(bones[s + 'UpLeg'].quaternion); skin.morphTargetInfluences[i] = THREE.MathUtils.smoothstep(Math.asin(THREE.MathUtils.clamp(dir.x * (i ? -1 : 1), -1, 1)), 0.3, 1.5) }); skin.onBeforeRender = edge.onBeforeRender = open
  // elf ears, melted into the head by tools/ear.py: one skin, no seam
  { const [ei, eb] = await Promise.all([fetch(DATA + `ears-${which}.json`).then((r) => r.json()), fetch(DATA + `ears-${which}.bin`).then((r) => r.arrayBuffer())]), m = ei.verts, nn = new Int8Array(eb, m * 12, m * 4), eg = new THREE.BufferGeometry(), col = new Float32Array(m * 3), si = new Uint8Array(m * 4).fill(info.bones.findIndex((b) => b.name === 'Head')), sw = new Uint8Array(m * 4), pale = new THREE.Color(SKIN), deep = new THREE.Color(0xb9665c), tone = new THREE.Color()
    for (let i = 0; i < m; i++) { tone.lerpColors(pale, deep, nn[i * 4 + 3] / 127).toArray(col, i * 3); sw[i * 4] = 255 }
    eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(eb, 0, m * 3), 3)); eg.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); eg.setAttribute('color', new THREE.BufferAttribute(col, 3)); eg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); eg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); eg.setIndex(new THREE.BufferAttribute(new Uint16Array(eb, m * 16, ei.tris * 3), 1))
    const ears = new THREE.SkinnedMesh(eg, Object.assign(mat(0xf6dccd, 0.62), { vertexColors: true })); ears.bind(skin.skeleton, skin.bindMatrix); ears.castShadow = true; ears.receiveShadow = true; ears.frustumCulled = false; hero.add(ears, outline(ears, 0.0012)) }
  }
  // ---- motions: the turn of every bone away from its rest pose is copied, so both skeletons may have other sizes
  let src; g.scene.traverse((o) => { if (o.isSkinnedMesh) src = o }); src.skeleton.pose(); g.scene.updateMatrixWorld(true)
  const from = Object.fromEntries(src.skeleton.bones.map((b) => [strip(b.name), b])), P0 = {}, R0 = {}, fix = {}, keys = Object.keys(bones).filter((k) => !(other && k in other.follow))
  const half = { LeftHip: 'LeftUpLeg', RightHip: 'RightUpLeg' }, own = keys.filter((k) => !half[k]) // the in-between hip bones have no motion of their own
  for (const k of own) { P0[k] = from[k].getWorldPosition(V()); R0[k] = from[k].getWorldQuaternion(Q()).invert(); fix[k] = Q() }
  for (const s of ['Left', 'Right']) { for (const [a, b] of [['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['UpLeg', 'Leg'], ['Leg', 'Foot']]) fix[s + a].setFromUnitVectors(rest[s + b].clone().sub(rest[s + a]).normalize(), P0[s + b].clone().sub(P0[s + a]).normalize()); for (const k of keys) if (k.startsWith(s + 'Hand')) fix[k].copy(fix[s + 'ForeArm']) }
  const mixS = new THREE.AnimationMixer(g.scene), mix = new THREE.AnimationMixer(hero), source = Object.fromEntries(g.animations.map((a) => [a.name, a])), baked = {}, scale = (rest.Hips.y - rest.LeftFoot.y) / (P0.Hips.y - P0.LeftFoot.y)
  const soles = ['Left', 'Right'].flatMap((s) => [[s + 'Foot', 0, 0.045], [s + 'ToeBase', 0, -0.09]].map(([b, x, z]) => [b, new THREE.Vector3(x, -rest[b].y, -z)])), low = [...soles, ['Hips', new THREE.Vector3(0, 0, -0.1)], ['Head', new THREE.Vector3(0, 0.1, -0.1)], ['LeftHand', V()], ['RightHand', V()]]
  const lowest = () => { hero.updateMatrixWorld(true); return Math.min(...low.map(([b, p]) => bones[b].localToWorld(p.clone()).y)) - hero.position.y }
  // own motions, written as turns in the world: down into a split, hold, and up again. k: 0 standing, 1 on the floor
  const turn = (x, y, z) => Q().setFromEuler(new THREE.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180, 'XYZ')), ease = (k, a = 0, b = 1) => THREE.MathUtils.smoothstep(k, a, b)
  const SPLIT = {
    Side_Split: (k, D) => { for (const [s, m] of [['Left', 1], ['Right', -1]]) { const leg = turn(-48 * ease(k, 0.35, 1), 0, 0).multiply(turn(0, 0, m * 88.6 * k)); D[s + 'UpLeg'] = leg; D[s + 'Leg'] = leg; D[s + 'Foot'] = D[s + 'ToeBase'] = Q().slerpQuaternions(turn(0, m * 25 * k, 0), turn(18, 0, 0).multiply(leg), ease(k, 0.35, 0.9))
      D[s + 'Arm'] = turn(0, 0, m * (-12 + 78 * ease(k))); D[s + 'ForeArm'] = turn(-10 + 4 * k, 0, m * (-8 + 76 * ease(k))); D[s + 'Hand'] = turn(0, 0, m * (-6 + 66 * ease(k))) } D.Hips = turn(9 * k, 0, 0); D.Spine2 = turn(2 * k, 0, 0); D.Head = turn(0, 0, 0) },
    Front_Split: (k, D) => { D.LeftUpLeg = D.LeftLeg = turn(-91 * k, 0, 0); D.LeftFoot = D.LeftToeBase = turn(-91 * k + 42 * ease(k, 0.5, 1), 0, 0); D.RightUpLeg = turn(87 * k, 0, 0); D.RightLeg = turn(91 * k, 0, 0); D.RightFoot = turn(91 * k + 62 * ease(k, 0.15, 0.9), 0, 0); D.RightToeBase = turn(91 * k + 62 * ease(k, 0.55, 1), 0, 0)
      for (const [s, m] of [['Left', 1], ['Right', -1]]) { D[s + 'Arm'] = turn(-8 * k, 0, m * (-12 + 82 * ease(k))); D[s + 'ForeArm'] = turn(-10, 0, m * (-8 + 82 * ease(k))); D[s + 'Hand'] = turn(0, 0, m * (-6 + 70 * ease(k))) } D.Hips = turn(14 * k, 0, 0); D.Spine2 = turn(-3 * k, 0, 0); D.Head = turn(0, 0, 0) } }
  // points that may touch the floor in a split: under the crotch, along both thighs and shins, heels and toes
  const rests = [['Hips', new THREE.Vector3(0, 0.935 - rest.Hips.y, 0)], ...['Left', 'Right'].flatMap((s) => { const m = s === 'Left' ? 1 : -1; return [[s + 'UpLeg', -0.25, 0.082, 0.085], [s + 'Leg', 0, 0.045, 0.05], [s + 'Leg', -0.4, 0.035, 0.04]].flatMap(([b, y, x, z]) => [[-m * x, 0], [0, z], [0, -z]].map(([dx, dz]) => [b, new THREE.Vector3(dx, y, dz)])) }), ...soles]
  const feet = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']
  // the turn of the body is spread evenly over spine and neck, and the collar bones move a little less, so nothing wrings
  const spread = (D) => { for (const k in half) D[k] = Q().slerpQuaternions(D.Hips, D[half[k]], 0.5); D.Spine.slerpQuaternions(D.Hips, D.Spine2, 0.3); D.Spine1.slerpQuaternions(D.Hips, D.Spine2, 0.66); D.Neck.slerpQuaternions(D.Spine2, D.Head, 0.5); for (const s of ['Left', 'Right']) girdle(D, s) }
  // an arm that is lifted or thrown forward takes its shoulder along, a fifth of the way; the arm itself keeps its direction
  const girdle = (D, s) => { const back = D.Spine2.clone().invert(), a0 = rest[s + 'ForeArm'].clone().sub(rest[s + 'Arm']).normalize(), a = a0.clone().applyQuaternion(D[s + 'Arm']).applyQuaternion(back), own = Q().slerp(back.multiply(D[s + 'Shoulder']), 0.6); D[s + 'Shoulder'].copy(D.Spine2).multiply(Q().slerp(Q().setFromUnitVectors(a0, a), 0.2)).multiply(own) }
  function bake(name) {
    if (baked[name]) return baked[name]
    const LOOP = /^(Walking|Running|Walk_Fight|Sword And Shield (Walk|Strafe))/.test(name) || !!mx.clips[name]?.loop, out = Object.fromEntries(keys.map((k) => [k, []])), ground = [], hip = [], T = []; let len
    if (name === 'Stand') { len = 4; for (let i = 0; i <= 8; i++) { T.push(i / 2); const b = Math.sin(i / 8 * Math.PI * 2); for (const k of keys) { const s = k[0] === 'L' ? 1 : -1, e = /(Left|Right)Arm$/.test(k) ? [0, 0, s * (-0.24 - b * 0.012)] : /ForeArm$/.test(k) ? [-0.16, 0, s * 0.05] : k === 'Spine1' ? [b * 0.012, 0, 0] : k === 'Head' ? [-b * 0.01, b * 0.02, 0] : /HandIndex/.test(k) ? [0, 0, s * -0.12] : [0, 0, 0]; out[k].push(...Q().setFromEuler(new THREE.Euler(...e)).toArray()) } hip.push(...rest.Hips.toArray()) } }
    else if (SPLIT[name]) { len = 5.6; const N = 112; for (let i = 0; i <= N; i++) { const t = i / N * len, k = Math.min(ease(t, 0.3, 2.1), 1 - ease(t, 3.8, 5.4)), D = {}; T.push(t); SPLIT[name](k, D); D.Spine = Q().slerpQuaternions(D.Hips, D.Spine2, 0.3); D.Spine1 = Q().slerpQuaternions(D.Hips, D.Spine2, 0.66); D.Neck = Q().slerpQuaternions(D.Spine2, D.Head, 0.5)
      for (const s of ['Left', 'Right']) { D[s + 'Hip'] = Q().slerpQuaternions(D.Hips, D[s + 'UpLeg'], 0.5); D[s + 'Shoulder'] = Q().slerpQuaternions(D.Spine2, D[s + 'Arm'], 0.12) }
      for (const n of keys) if (!D[n]) D[n] = D[n.replace(/Hand.+/, 'Hand')]
      for (const n of keys) { const q = (up[n] ? D[up[n]].clone().invert().multiply(D[n]) : D[n]).toArray(); out[n].push(...q); bones[n].quaternion.fromArray(q) }
      bones.Hips.position.copy(rest.Hips); hero.updateMatrixWorld(true); hip.push(0, 0, 0); const e = hip.length - 3, y = Math.min(...rests.map(([b, p]) => bones[b].localToWorld(p.clone()).y)) - hero.position.y; hip[e] = rest.Hips.x; hip[e + 1] = rest.Hips.y - y + (name === 'Side_Split' ? 0.026 : -0.004) * ease(k, 0.6, 0.95); hip[e + 2] = rest.Hips.z } }
    else if (POSE[name]) { len = POSE[name].len; const N = Math.round(len * 40); for (let i = 0; i <= N; i++) { const D = {}, t = i / N * len, at = solve(POSE[name].at(t, rest), rest, D); T.push(t); hip.push(...at.toArray())
      D.Spine = Q().slerpQuaternions(D.Hips, D.Spine2, 0.3); D.Spine1 = Q().slerpQuaternions(D.Hips, D.Spine2, 0.66); D.Neck = Q().slerpQuaternions(D.Spine2, D.Head, 0.5); for (const k in half) D[k] = Q().slerpQuaternions(D.Hips, D[half[k]], 0.5)
      for (const k of keys) out[k].push(...(up[k] ? D[up[k]].clone().invert().multiply(D[k]) : D[k]).toArray()) } }
    else if (mx.clips[name]) { len = mixamo(name, out, ground, hip, T); if (LOOP) { const N = T.length - 1, e = N * 3, dx = hip[e] - hip[0], dz = hip[e + 2] - hip[2]; for (let i = 0; i <= N; i++) { hip[i * 3] -= dx * i / N; hip[i * 3 + 2] -= dz * i / N } } }
    else { const c = source[name], a = mixS.clipAction(c); mixS.stopAllAction(); a.reset().play(); len = c.duration; const N = Math.max(2, Math.round(len * 30)), D = {}
      for (let i = 0; i <= N; i++) { a.time = Math.min(len * i / N, len - 1e-4); mixS.update(0); g.scene.updateMatrixWorld(true); T.push(len * i / N)
        for (const k of own) D[k] = from[k].getWorldQuaternion(Q()).multiply(R0[k]).multiply(fix[k]); 
        ground.push(Math.min(...feet.map((k) => from[k].getWorldPosition(V()).y - P0[k].y)) * scale)
        spread(D)
        for (const k of keys) out[k].push(...(up[k] ? D[up[k]].clone().invert().multiply(D[k]) : D[k]).toArray()); hip.push(...from.Hips.getWorldPosition(V()).sub(P0.Hips).multiplyScalar(scale).add(rest.Hips).toArray()) }
      if (LOOP) { const e = hip.length - 3, dx = hip[e] - hip[0], dz = hip[e + 2] - hip[2]; for (let i = 0; i <= N; i++) { hip[i * 3] -= dx * i / N; hip[i * 3 + 2] -= dz * i / N } } mixS.stopAllAction() }
    // the legs have other lengths than the source: lift or lower the body per frame so the lower foot is as high as it was there
    if (ground.length) { const off = ground.map((y, i) => { keys.forEach((k) => bones[k].quaternion.fromArray(out[k], i * 4)); bones.Hips.position.fromArray(hip, i * 3); hero.updateMatrixWorld(true); return y - Math.min(...feet.map((k) => bones[k].getWorldPosition(V()).y - hero.position.y - rest[k].y)) }); off.forEach((_, i) => { let a = 0, n = 0; for (let j = -2; j <= 2; j++) if (off[i + j] !== undefined) { a += off[i + j]; n++ } hip[i * 3 + 1] += a / n }) }
    const tr = keys.map((k) => new THREE.QuaternionKeyframeTrack(k + '.quaternion', T, out[k])), hp = new THREE.VectorKeyframeTrack('Hips.position', T, hip); tr.push(hp)
    const clip = new THREE.AnimationClip(name, len, tr); if (name !== 'Stand') { for (const k of keys) for (let i = 4; i < out[k].length; i += 4) { const o = out[k]; if (o[i] * o[i - 4] + o[i + 1] * o[i - 3] + o[i + 2] * o[i - 2] + o[i + 3] * o[i - 1] < 0) for (let j = 0; j < 4; j++) o[i + j] *= -1 } }
    // feet on the floor: the usual low point of the motion touches it; the few moments that dip lower are lifted softly, without raising the rest
    if (!SPLIT[name] && !POSE[name]) { const at = T.map((_, i) => { keys.forEach((k) => bones[k].quaternion.fromArray(out[k], i * 4)); bones.Hips.position.fromArray(hip, i * 3); return lowest() }), base = [...at].sort((a, b) => a - b)[Math.floor(at.length * 0.15)], dip = at.map((y) => Math.max(0, base - y))
    const top = dip.map((_, i) => Math.max(...dip.slice(Math.max(0, i - 3), i + 4))), lift = top.map((_, i) => { const w = top.slice(Math.max(0, i - 3), i + 4); return w.reduce((a, b) => a + b, 0) / w.length }); for (let i = 0; i < T.length; i++) hp.values[i * 3 + 1] += lift[i] - base }
    return baked[name] = clip
  }
  // Mixamo motions, prepared by tools/clips.mjs. CARRY: where the blade should rather point, so that it does not cross the face; the wrist gives at most 0.7 rad for it
  const CARRY = { Sentinel_Mx_Run: V().set(-0.5, -0.1, 0.86).normalize() }, tipDir = handle(rest, 'Right', 'sword').dir
  function mixamo(name, out, ground, hip, T) { const c = mx.clips[name], b = atob(c.q), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const q = new Int16Array(u.buffer), leg = rest.Hips.y - rest.LeftFoot.y, at = (n) => new THREE.Vector3(...c.rest[n]), w = {}, D = {}, K = mx.bones.length
    for (const k of mx.bones) w[k] = Q(); for (const s of ['Left', 'Right']) { for (const [a, b] of [['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['UpLeg', 'Leg'], ['Leg', 'Foot']]) w[s + a].setFromUnitVectors(rest[s + b].clone().sub(rest[s + a]).normalize(), at(s + b).sub(at(s + a)).normalize()); for (const k of mx.bones) if (k.startsWith(s + 'Hand')) w[k].copy(w[s + 'ForeArm']) }
    for (let i = 0; i < c.n; i++) { T.push(i / (c.fps || 30)); mx.bones.forEach((k, j) => { D[k] = Q().fromArray(q, (i * K + j) * 4).normalize().multiply(w[k]) }); spread(D); if (CARRY[name]) { const b = tipDir.clone().applyQuaternion(D.RightHand), a = b.angleTo(CARRY[name]), g = Q().slerp(Q().setFromUnitVectors(b, CARRY[name]), Math.min(1, 0.7 / a)); for (const k in D) if (k.startsWith('RightHand')) D[k].premultiply(g) } { const p = swordPass(name, T.at(-1)) || staffPass(name, T.at(-1)); if (p) { const b = tipDir.clone().applyQuaternion(D.RightHand), to = V().set(...p.dir).normalize(), g = Q().slerp(Q().setFromUnitVectors(b, to), p.w * Math.min(1, p.most / Math.max(0.01, b.angleTo(to)))); for (const k in D) if (k.startsWith('RightHand')) D[k].premultiply(g) } } for (const k of keys) out[k].push(...(up[k] ? D[up[k]].clone().invert().multiply(D[k]) : D[k]).toArray()); ground.push(c.low[i] * leg); for (let j = 0; j < 3; j++) hip.push(c.hip[i * 3 + j] * leg + rest.Hips.getComponent(j)) }
    return c.len }
  const flow = neckFlow(bones, rest, () => now), update = (dt) => { flow.undo(); mix.update(dt); flow.update(dt) }
  let act, now; function play(name, fade = 0.25) { const old = act, a = act = mix.clipAction(bake(name)); now = name; if (old === a) return; a.reset().play(); if (old) a.crossFadeFrom(old, fade); return a }
  // a motion made of numbers has changed: build it again, at the same place in time
  const rebake = (n) => { if (!baked[n]) return; const at = now === n && act ? act.time : null; mix.stopAllAction(); mix.uncacheClip(baked[n]); delete baked[n]; const back = now; act = null; now = undefined; play(back, 0); if (at !== null) act.time = at % baked[back].duration }
  return { rebake, hands, blade, guard, flow, update, hero, bones, rest, skin, face, build: (v = 0) => { if (skin.morphTargetInfluences) skin.morphTargetInfluences[2] = v }, play, bake, mix, names: ['Stand', ...Object.keys(POSE), ...Object.keys(SPLIT), ...Object.keys(mx.clips), ...Object.keys(source).sort()], get now() { return now }, get act() { return act }, snap(name, u) { flow.reset(); mix.stopAllAction(); act = null; play(name, 0); act.time = bake(name).duration * u; mix.update(0); hero.updateMatrixWorld(true) } }
}
