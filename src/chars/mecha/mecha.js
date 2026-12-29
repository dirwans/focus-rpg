/* Mecha 3D Arctron: awak, gear, tangan lan gerakane. Dienggo bareng bengkel (lab.js) lan kutha (city-mecha.js); ora ngerti layar utawa tombol. */
import { ART } from './art.js'
import { ASSET_BASE } from '../config.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { CORE, optUrl } from './opt-assets.js'
import { wear, SLOTS as WORN, ink } from './gear3d.js'
import { sword42 } from './weapons/sword42.js'
import { mechHand, HOLD } from './hand3d.js'
import set42 from './set42.js'
import { BODY } from './bare.js'
import { SETS } from './sets.js'
import { EYES } from './eyes.js'
import { bareOf, handsOf, rifleOf, shoulderOf, skinnable, solidOf } from './solid.js'
import { WEAPONS } from './weapons/library.js'

export { BODY, SETS, WORN }
let dust // titik ukuran, teka bareng tameng pisanan
const ROOM_SHIELD = { 1: 0.085, 32: 0.095, 42: 0.06, 55: 0.115 } // meter: tameng mundur saka lengen manut kandele bracer
export const SLOTS = [...WORN, 'weapon']
/** only = klip sing dienggo (kosong = kabeh), bodies = awak sing langsung digawe, first = Set 42 digawe saiki, changed = dipanggil saben ana sing ganti,
 * detail = versi gear ukiran: kosong = manut setelan grafis, '-far' = pemain liya sing adoh (bisa diganti: M.detail = '-far'). */
export async function mecha({ only = null, use = null, bodies = Object.keys(BODY), first = true, detail, changed = () => {} } = {}) {
  const strip = (n) => n.replace(/^mixamorig:?/, ''), SLOT_OF = (b) => /^(Head|Neck)/.test(b) ? 'helmet' : /ForeArm|Hand/.test(b) ? 'gloves' : /^Spine|Shoulder|Arm/.test(b) ? 'armor' : /^Hips|UpLeg/.test(b) ? 'pants' : 'boots'
  const HIDE = (b) => /^(Head|HeadTop_End)$|^Spine|Foot|Toe|Leg$|ForeArm|Shoulder|Arm$/.test(b) // tangan bawaan ora tau digambar, diganti hand3d.js; sing iki ketutup wutuh dening gear, ora perlu digambar
  const city = only?.every((n) => /^(Stand|Walking|Running)$/.test(n)), core = use && !city && CORE['glb/core'], gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder)
  const src = core ? ASSET_BASE + core : optUrl(ART + (city ? 'mecha/mecha_city.glb' : 'mecha/mecha_base.glb'))
  const g = await gltf.loadAsync(src), hero = new THREE.Group(); hero.position.y = 1; hero.add(g.scene)
  let skin; g.scene.traverse((o) => { if (o.isSkinnedMesh) skin = o }); skin.castShadow = true; skin.frustumCulled = false; skin.skeleton.pose(); g.scene.updateMatrixWorld(true)
  const bones = Object.fromEntries(skin.skeleton.bones.map((b) => [strip(b.name), b]))
  // Balungan saben class dipasake karo gambare: dawane lengen lan sikil, ambane pundhak lan pinggul. wide = sendhi lengen pas zirah dienggo
  g.scene.updateMatrixWorld(true); const toHero = hero.matrixWorld.clone().invert(), PX = 0.001366, open = {}, raw = {}, sk = {}; for (const n in bones) { open[n] = bones[n].quaternion.clone(); raw[n] = bones[n].position.clone() }
  const wpos = (n) => bones[n].getWorldPosition(new THREE.Vector3())
  for (const c in BODY) for (const wide of c === 'warrior' ? [0, ...Object.keys(SETS[c])] : [0]) { const { at: p, U } = BODY[c], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * U * PX; for (const n in bones) bones[n].position.copy(raw[n]); hero.updateMatrixWorld(true); const ny = wpos('Neck').y
    for (const [d, sx] of [['Left', 1], ['Right', -1]]) { for (const [n, q] of [['Arm', p.S], ['UpLeg', p.H]]) { const b = bones[d + n], w = wpos(d + n); w.x = sx * (n === 'Arm' && wide ? shoulderOf(c, wide, SETS[c][wide].shoulder) * 0.2 : (p.C - q[0]) * U * PX); w.y = ny - (q[1] - p.N) * U * PX; b.position.copy(b.parent.worldToLocal(w)); hero.updateMatrixWorld(true) }
      for (const [n, a, b] of [['ForeArm', p.S, p.E], ['Hand', p.E, p.W], ['Leg', p.H, p.K], ['Foot', p.K, p.A]]) { const o = bones[d + n]; o.position.multiplyScalar(len(a, b) / wpos(d + n).distanceTo(o.parent.getWorldPosition(new THREE.Vector3()))); hero.updateMatrixWorld(true) } }
    const o = sk[c + wide] = { bind: {}, home: {}, foot: (1387 - p.A[1]) * U * PX }; for (const n in bones) { o.bind[n] = toHero.clone().multiply(bones[n].matrixWorld); o.home[n] = bones[n].position.clone() } }
  let cls = 'warrior'; const bind = sk.warrior42.bind, homes = () => sk[skel(cls, on.armor)].home, skel = (c, id) => c + (c === 'warrior' && id || 0)
  const rig = { bones, bind, hands: () => hands, joint: (n) => new THREE.Vector3().setFromMatrixPosition(bind[n]),
    pitch: (n) => { const o = n.replace('UpLeg', 'Leg'), a = bones[n].getWorldPosition(new THREE.Vector3()), b = bones[o].getWorldPosition(new THREE.Vector3()), q = bones.Hips.getWorldQuaternion(new THREE.Quaternion()).multiply(HQ).invert(), d = b.sub(a).applyQuaternion(q); return Math.atan2(d.z, -d.y) },
    aim: (n) => { const a = bones[n].getWorldPosition(new THREE.Vector3()), b = bones[n.replace('UpLeg', 'Leg')].getWorldPosition(new THREE.Vector3()), q = bones.Hips.getWorldQuaternion(new THREE.Quaternion()).multiply(HQ).invert(); return b.sub(a).applyQuaternion(q).normalize() } }
  const HQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(bind.Hips)).invert()
  
  // werna awak melu gear sing dienggo, lan bagean sing ketutup didhelikake
  const G = skin.geometry, idx = G.index.array.slice(), J = G.attributes.skinIndex, W = G.attributes.skinWeight, names = skin.skeleton.bones.map((b) => strip(b.name)), top = Array.from({ length: J.count }, (_, i) => { let b = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, b)) b = k; return names[J.getComponent(i, b)] })
  G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(J.count * 3).fill(1), 3)); skin.material.vertexColors = true; skin.material.metalness = 0.6; skin.material.roughness = 0.45; skin.material.needsUpdate = true
  const line = new THREE.SkinnedMesh(G, ink); line.bind(skin.skeleton, skin.bindMatrix); line.frustumCulled = false; skin.parent.add(line)
  const on = Object.fromEntries(SLOTS.map((s) => [s, s === 'weapon' || '42'])), gears = {}, bare = {}; 
  /** Set digawe pisanan dienggo, banjur disimpen. */
  const need = (id, c = cls) => gears[c + id] ||= wear({ ...rig, bind: sk[skel(c, id)].bind, joint: (n) => new THREE.Vector3().setFromMatrixPosition(sk[skel(c, id)].bind[n]), footK: sk.warrior42.foot / PX / 118 }, 'lv' + (SETS[c][id].art || id), { ...SETS[c][id], eyes: EYES[c]?.[SETS[c][id].art || id], solid: solidOf(c, id), detail: () => detail }).then((w) => gears[c + id] = w)
  const needBare = (c) => bare[c] ||= wear({ ...rig, bind: sk[c + 0].bind, joint: (n) => new THREE.Vector3().setFromMatrixPosition(sk[c + 0].bind[n]) }, c, { ...bareOf(c, BODY[c]), detail: () => detail }).then((w) => bare[c] = w)
  let armGun = false // bedhil lengen Technician: kapisah saka awak lan sarung tangan
  function dress() {
    const c = G.attributes.color; top.forEach((b, i) => on[SLOT_OF(b)] ? c.setXYZ(i, ...(/Hand/.test(b) ? [3.4, 2.9, 4.6] : set42.tint)) : c.setXYZ(i, 1, 1, 1)); c.needsUpdate = true
    const keep = []; for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (!t.some((v) => /Hand/.test(top[v])) && cls === 'warrior' && !solidOf('warrior', '42') && t.every((v) => on[SLOT_OF(top[v])] === '42') && !t.every((v) => HIDE(top[v]))) keep.push(...t) } G.setIndex(keep)
    grip.visible = !!on.weapon; sword.visible = on.weapon === true || on.weapon === 'sword42' && !guns.sword42?.gun; for (const id in guns) if (guns[id].gun) guns[id].visible = on.weapon === id || on.shield === id || on.tower === id; for (const id in gears) if (gears[id].slots) for (const s of WORN) for (const o of gears[id].slots[s]) o.visible = cls + on[s] === id; for (const c in bare) if (bare[c].slots) for (const s of WORN) for (const o of bare[c].slots[s]) o.visible = c === cls && !on[s]; for (const c in bare) for (const o of bare[c].slots?.armgun || []) o.visible = c === cls && armGun; for (const d in hands) hands[d].core.color.set(on.gloves ? 0x3b3752 : BODY[cls].hand); hero.scale.setScalar(BODY[cls].height); for (const d in hands) for (const m of hands[d].plates) { m.visible = !!on.gloves; if (on.gloves) m.material = gears[cls + on.gloves].mats } for (const d in hands) hands[d].wear(handsOf(cls, on.gloves)); changed()
  }
  
  const mix = new THREE.AnimationMixer(g.scene), clips = Object.fromEntries(g.animations.map((a) => [a.name, a])); let hold2, shot; const guns = {}
  // klip nembak (Mixamo Firing Rifle) mung kanggo bengkel; kutha ora perlu ngundhuh
  // the light load (city, creation screen) fetches it the first time a weapon is taken in hand
  const prepare = async () => { const c = await (await fetch(optUrl(ART + 'mecha/weapons/clips/firing-rifle.json'))).json(), node = (n) => bones[n].name; clips['Firing Rifle'] = new THREE.AnimationClip('Firing Rifle', c.duration, [...Object.entries(c.q).map(([n, v]) => new THREE.QuaternionKeyframeTrack(node(n) + '.quaternion', c.times, v)), new THREE.VectorKeyframeTrack(node('Hips') + '.position', c.times, c.hips)])
    const q = (n) => new THREE.Quaternion().fromArray(c.q[n]), faced = hero.rotation.y; hero.rotation.y = 0; for (const n in bones) bones[n].quaternion.copy(open[n]); hero.updateMatrixWorld(true); const chest = bones.Spine2.getWorldQuaternion(new THREE.Quaternion()), rest = Object.fromEntries(['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'].map((n) => [n, q(n)]))
    hold2 = async () => { const H = await import('./weapons/hold.js'); shot = H.POSE['Firing Rifle']; return H.holder({ bones, hero, hands, rest, chest }) }; hero.rotation.y = faced }
  if (!only) await prepare()
  /** Nyekel senjata saka library (weapons/library.js); false = tangan kosong. Tameng mlebu on.shield, tower mlebu on.tower, dadi ora nggusur senjata tangan tengen. */
  /** Titik pundhak, lengen lan bracer kiwa sing cedhak tameng, ing kerangka donya. */
  const specks = new WeakMap(); let near = new Float32Array(9e4); function shoulder(shield) {
    let n = 0; hero.updateMatrixWorld(true); const c = shield.getWorldPosition(new THREE.Vector3())
    const own = handsOf(cls, false) && bare[cls]?.slots; for (const h of [...(on.armor ? gears[cls + on.armor]?.slots : own)?.armor || [], ...(on.gloves ? gears[cls + on.gloves]?.slots : own)?.gloves || []]) if (!/^Right/.test(strip(h.parent.name)) && h.children[0].visible) { const m = h.children[0]; let p = specks.get(m); if (!p) specks.set(m, p = dust(m)); const e = m.matrixWorld.elements
      for (let i = 0; i < p.length && n < 9e4 - 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if ((X - c.x) ** 2 + (Y - c.y) ** 2 + (Z - c.z) ** 2 < 0.8) { near[n++] = X; near[n++] = Y; near[n++] = Z } } }
    return near.subarray(0, n)
  }
  let hold1; async function wield(id) { const c = cls; if (id && !WEAPONS[id].classes.includes(c)) return; if (id && WEAPONS[id].make && !guns[id]?.gun) { if (!hold2) await prepare(); hold1 ||= await hold2(); if (WEAPONS[id].kind === 'shield') dust ||= (await import('./weapons/shields.js')).dust; const o = await (guns[id] ||= WEAPONS[id].make()); if (!o.parent) { guns[id] = o; if (o.gun.tower) { o.position.set(1.25, 0, -0.25); hero.parent.add(o) } else { if (o.gun.bow) o.position.set(0, HOLD.y, HOLD.z); (o.gun.shield || o.gun.bow ? hands.Left.root : grip).add(o) } } } if (cls !== c) return; const slot = { shield: 'shield', tower: 'tower' }[WEAPONS[id]?.kind] || 'weapon'; on[slot] = id; if (!id) on.shield = on.tower = false; dress() }
  let act, now, hold = false, hand = 'Auto', palm = 1
  // jupuk pose driji nggegem saka klip mlayu, dienggo ing klip sing tangane mbukak
  const fist = {}; for (const t of clips.Running.tracks) { const n = strip(t.name.split('.')[0]); if (/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(n) && t.name.endsWith('quaternion')) fist[n] = new THREE.Quaternion().fromArray(t.values) }
  // Ngadeg santai (ora ana klip asline): pose baku, lengen mudhun manut gambar, ambegan alon
  { const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), p = BODY.warrior.at, rest = (sway) => { for (const n in bones) { bones[n].quaternion.copy(open[n]); bones[n].position.copy(sk.warrior0.home[n]) }
      for (const [d, s] of [['Left', 1], ['Right', -1]]) for (const [n, ch, a, b, z] of [['Arm', 'ForeArm', p.S, p.E, 0.04], ['ForeArm', 'Hand', p.E, p.W, -0.22 - sway * 0.03], ['UpLeg', 'Leg', p.H, p.K, 0], ['Leg', 'Foot', p.K, p.A, 0.02]]) { hero.updateMatrixWorld(true); const w = (x) => bones[d + x].getWorldPosition(V()), foot = n === 'Leg' && bones[d + 'Foot'].getWorldQuaternion(Q()), leg = /Leg/.test(n), t = V().set(s * (a[0] - b[0]) * (leg ? 0.45 : 0.8), a[1] - b[1], 0).normalize(); t.z = -z; t.normalize(); const q = Q().setFromUnitVectors(w(ch).sub(w(n)).normalize(), t), W = bones[d + n].parent.getWorldQuaternion(Q())
        bones[d + n].quaternion.premultiply(W.clone().invert().multiply(q).multiply(W)); if (foot) { hero.updateMatrixWorld(true); bones[d + 'Foot'].quaternion.copy(bones[d + 'Leg'].getWorldQuaternion(Q()).invert().multiply(new THREE.Quaternion().setFromAxisAngle(V().set(0, 1, 0), 0)).multiply(footUp[d])) } }
      for (const [n, k] of [['Spine', 0.012], ['Spine2', 0.02], ['Head', -0.02]]) bones[n].quaternion.multiply(Q().setFromAxisAngle(V().set(1, 0, 0), -k * sway)) }
    for (const n in bones) bones[n].quaternion.copy(open[n]); hero.updateMatrixWorld(true); const footUp = { Left: bones.LeftFoot.getWorldQuaternion(Q()), Right: bones.RightFoot.getWorldQuaternion(Q()) }, tr = [], key = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => -Math.cos(i / 4 * Math.PI)).map((s) => { rest(s); return Object.fromEntries(Object.keys(bones).map((n) => [n, bones[n].quaternion.toArray()])) })
    for (const n in bones) tr.push(new THREE.QuaternionKeyframeTrack(bones[n].name + '.quaternion', key.map((_, i) => i * 0.475), key.flatMap((k) => k[n])))
    tr.push(new THREE.VectorKeyframeTrack(bones.Hips.name + '.position', [0, 3.8], [...raw.Hips.toArray(), ...raw.Hips.toArray()])); clips.Stand = new THREE.AnimationClip('Stand', 3.8, tr) }
  const drift = {}; for (const n in clips) { const t = clips[n].tracks.find((q) => /Hips\.position$/.test(q.name)); if (t) { const v = t.values, e = v.length - 3; drift[n] = [v[e] - v[0], v[e + 2] - v[2], v[0], v[2]] } }
  // saben klip: dhuwure telapak paling ngisor dicocogake karo jogan
  const lifts = {}, soleAt = {}; let lift
  for (const c in BODY) { const { bind: B, home: H0, foot } = sk[c + 0]; soleAt[c] = ['Left', 'Right'].flatMap((d) => [['Foot', 0.05, -0.08], ['Foot', -0.05, -0.08], ['ToeBase', 0, 0.1]].map(([b, x, z]) => { const p = new THREE.Vector3().setFromMatrixPosition(B[d + b]); p.x += x; p.z += z; p.y = new THREE.Vector3().setFromMatrixPosition(B[d + 'Foot']).y - foot; return [d + b, p.applyMatrix4(B[d + b].clone().invert())] })); lifts[c] = {}
    for (const n of only || use || Object.keys(clips)) { const a = mix.clipAction(clips[n]); a.play(); let lo = 9; for (let i = 0; i < 16; i++) { a.time = clips[n].duration * i / 16; mix.update(0); for (const b in bones) if (b !== 'Hips') bones[b].position.copy(H0[b]); hero.updateMatrixWorld(true); lo = Math.min(lo, sole(c)) } lifts[c][n] = -lo; a.stop() } }
  function sole(c = cls) { const v = new THREE.Vector3(); return Math.min(...soleAt[c].map(([b, p]) => v.copy(p).applyMatrix4(bones[b].matrixWorld).y)) }
  // tangan robot dipasang ing balung Hand; pedhang ing njero gegeman tengen
  const hands = {}, grip = new THREE.Group(), sword = sword42()
  { for (const n in bones) { bones[n].quaternion.copy(open[n]); bones[n].position.copy(sk.warrior0.home[n]) } g.scene.updateMatrixWorld(true); for (const d of ['Left', 'Right']) { const H = bones[d + 'Hand'], at = (n) => H.worldToLocal(bones[d + 'Hand' + n].getWorldPosition(new THREE.Vector3())), A = at('Index1').sub(at('Pinky1')), Y = at('Middle1').normalize(); A.addScaledVector(Y, -A.dot(Y)).normalize()
    const flat = at('Middle3'); const keep = ['Middle1', 'Middle2'].map((n) => bones[d + 'Hand' + n].quaternion.clone()); ['Middle1', 'Middle2'].forEach((n) => bones[d + 'Hand' + n].quaternion.copy(fist[d + 'Hand' + n])); g.scene.updateMatrixWorld(true)
    const Z = at('Middle3').sub(flat); ['Middle1', 'Middle2'].forEach((n, i) => bones[d + 'Hand' + n].quaternion.copy(keep[i])); g.scene.updateMatrixWorld(true); Z.addScaledVector(Y, -Z.dot(Y)).addScaledVector(A, -Z.dot(A)).normalize()
    const X = new THREE.Vector3().crossVectors(Y, Z), side = Math.sign(X.dot(A)), h = hands[d] = mechHand(side, []); h.unit = 1 / H.getWorldScale(new THREE.Vector3()).x; h.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); H.add(h.root); skinnable(h)
    if (d === 'Right') { const x = new THREE.Vector3(0, 1, 0), y = new THREE.Vector3(side, 0, 0); grip.position.set(0, HOLD.y, HOLD.z); grip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); grip.add(sword); h.root.add(grip) } } }
  await Promise.all(bodies.map(needBare)); if (first) await need('42') // after the hands: a sculpted set (or bare body) hangs its own hands on them
  let ground = 0
  const POSED = /^(Stand|Walking|Running|Idle_10|Firing Rifle)$/, ROOM = /^(Walking|Running)$/, LOOP = /^(Walking|Running|Sword And Shield Walk)$/
  function play(n) { const a = mix.clipAction(clips[n]); if (act === a) return; a.reset().play(); if (act) act.crossFadeTo(a, 0.2); act = a; now = n; changed() }
  // klip iki digawe tanpa pedhang: arah bilahe ditata, dadi ora malang ing ngarep sikil utawa rai. Muter nurut lengen dhisik, turahane nekuk pergelangan (max 0.6 rad)
  const AIM = { Idle_10: new THREE.Vector3(-0.3, 0.6, 0.75).normalize(), Walking: new THREE.Vector3(-0.3, -0.42, 0.85).normalize(), Running: new THREE.Vector3(-0.8, 0.3, 0.5).normalize() }; let bend = 0
  function carry() { bend = 0; if (!AIM[now]) return; const t = AIM[now].clone().applyQuaternion(hero.quaternion); hero.updateMatrixWorld(true); const H = bones.RightHand, V = () => new THREE.Vector3(), Y = V().set(0, 1, 0).applyQuaternion(grip.getWorldQuaternion(new THREE.Quaternion())), ax = H.getWorldPosition(V()).sub(bones.RightForeArm.getWorldPosition(V())).normalize(), flat = (v) => v.clone().addScaledVector(ax, -v.dot(ax)).normalize()
    const a = flat(Y), b = flat(t), tw = new THREE.Quaternion().setFromAxisAngle(ax, Math.atan2(V().crossVectors(a, b).dot(ax), a.dot(b))), Y2 = Y.clone().applyQuaternion(tw), full = new THREE.Quaternion().setFromUnitVectors(Y2, t), ang = Y2.angleTo(t); bend = Math.min(0.6, ang)
    const q = new THREE.Quaternion().slerp(full, ang ? bend / ang : 0).multiply(tw), w = H.parent.getWorldQuaternion(new THREE.Quaternion()); H.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)) }
  /** Driji asli klip diukur ing kerangka tangan robot: sudut tekukan saben ruas, dadi telunjuk sing nudhing tetep nudhing. */
  function fingerOf(d, f) { const b = [1, 2, 3, 4].map((n) => bones[d + 'Hand' + f + n]), q = hands[d].root.getWorldQuaternion(new THREE.Quaternion()).invert(), p = b.map((o) => o.getWorldPosition(new THREE.Vector3())); let last = 0
    const turn = [0, 1, 2].map((n) => { const v = p[n + 1].clone().sub(p[n]).applyQuaternion(q); let t = Math.atan2(v.z, v.y); if (t < last - Math.PI) t += Math.PI * 2; const r = THREE.MathUtils.clamp(t - last, -0.15, 1.9); last += r; return r })
    const curl = [1, 2].reduce((s, n) => { const o = d + 'Hand' + f + n; return s + Math.min(1, open[o].angleTo(bones[o].quaternion) / open[o].angleTo(fist[o])) / 2 }, 0); return { turn, curl, fist: THREE.MathUtils.smoothstep(curl, 0.8, 0.96) } }
  function pose() {
    const d = drift[now], HM = homes(); lift = lifts[cls]; for (const n in bones) if (n !== 'Hips') bones[n].position.copy(HM[n])
    if (d && LOOP.test(now)) { const k = act.time / clips[now].duration; bones.Hips.position.x -= d[0] * k; bones.Hips.position.z -= d[1] * k }
    // driji: 0 = mbukak, 1 = nggegem. Auto = manut klip, mlaku santai; tangan sing nyekel pedhang mesthi nggegem
    const auto = { Auto: /^(Stand|Walking|Hit_)/.test(now) ? 0.42 : -1, Open: 0, Relaxed: 0.42, Fist: 1 }[hand]
    const gl = on.gloves || handsOf(cls, on.gloves), item = guns[on.weapon]?.gun && guns[on.weapon], gun = item && !item.gun.melee && item, shield = guns[on.shield]?.gun && guns[on.shield], bow = item?.gun.bow && item, long = item?.gun.long && !shield && !Object.hasOwn(hero, 'updateMatrixWorld'); /* long = axe in two hands; not while the fight solver (combat-pose.js) asks, it has its own two-handed stance */ for (const d in hands) { const two = gun && POSED.test(now) || long, held = on.weapon && d === (bow ? 'Left' : 'Right') || bow && /^(Idle_10|Firing Rifle)$/.test(now) || two || shield && d === 'Left'; let c = held ? (two && d === 'Left' ? 0.8 : bow && d === 'Right' ? 0.75 : 1) : auto, each; if (c < 0) { each = ['Index', 'Middle', 'Ring', 'Pinky'].map((f) => fingerOf(d, f)); c = (each[1].curl + each[2].curl) / 2; if (c > 0.93) c = 1 } hands[d].set(c, !held, each); if (d === 'Left' && shield) shield.scale.setScalar(1 / (palm * (gl ? 0.86 : BODY[cls].palm))); if (item && d === (bow ? 'Left' : 'Right')) item.scale.setScalar(1 / (palm * (gl ? (cls === 'warrior' ? 0.86 : 0.76) : BODY[cls].palm))); const k = palm * (gl ? (cls === 'warrior' ? 0.86 : 0.76) : BODY[cls].palm); hands[d].root.scale.setScalar(hands[d].unit * k); if (d === 'Right') { sword.scale.setScalar(1 / k); sword.haft.scale.set(k, 1, k) } }
    // armor kandel: lengen rada dibukak ben sarung tangan ora nyenggol tameng pupu
    if (on.gloves && on.pants && ROOM.test(now)) for (const [n, k] of [['LeftArm', 1], ['RightArm', -1]]) { hero.updateMatrixWorld(true); const w = bones[n].parent.getWorldQuaternion(new THREE.Quaternion()); bones[n].quaternion.premultiply(w.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1).applyQuaternion(hero.quaternion), k * 0.12)).multiply(w)) }
    if (gun) { if (shot) shot.at = rifleOf(cls, on); hold1(gun, now) } else if (long) item.gun.gap = hold1.axe(item, now, act.time / clips[now].duration); else if (bow) hold1.bow(item, now, act.time / clips[now].duration); else if (on.weapon) carry(); const up = shield && shield.parent === hands.Left.root; for (const h of gears[cls + on.gloves]?.slots?.gloves || []) if (h.userData.spike && /^Left/.test(strip(h.parent.name))) for (const m of h.children) m.visible = !up // duri bracer kiwa dicopot nalika nggawa tameng
    if (shield) { shield.gun.gap = 0.125 + (ROOM_SHIELD[on.gloves] || 0); if (up && (on.armor || on.gloves)) shield.gun.dodge(bones.LeftHand, bones.LeftForeArm, shoulder(shield), hold); else shield.gun.aim(bones.LeftHand, bones.LeftForeArm) }
    ground += (lift[now] - ground) * (hold ? 1 : 0.15); hero.position.y = (1 + ground) * hero.scale.y; hero.updateMatrixWorld(true); for (const id of new Set(WORN.map((s) => on[s]))) if (id) gears[cls + id]?.update?.(); bare[cls]?.update?.(); hero.updateMatrixWorld(true)
  }
  const setBody = (c) => { cls = c; SLOTS.forEach((s) => on[s] = false); on.shield = on.tower = false; dress() }
  /** Buwang set utawa awak polos sing wis ora dienggo (kanggo motret warga kutha). */
  const drop = (id, c) => { const box = id ? gears : bare, k = id ? c + id : c, w = box[k]; if (!w?.slots) return; delete box[k]; for (const l of Object.values(w.slots)) for (const o of l) { o.removeFromParent(); o.traverse((m) => m.geometry?.dispose()) } for (const m of w.mats) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose() } }
  return { hero, drop, bones, sk, rig, on, gears, bare, clips, lifts, grip, sword, hands, mix, sole, need, needBare, wield, guns, dress, play, pose, setBody,
    get detail() { return detail }, set detail(v) { detail = v }, get cls() { return cls }, set cls(c) { cls = c }, get now() { return now }, get act() { return act }, get hand() { return hand }, set hand(h) { hand = h; changed() }, set palm(v) { palm = +v }, get armGun() { return armGun }, set armGun(v) { armGun = v; dress() },
    set hold(v) { hold = v }, /** Klip langsung ing detik t, tanpa campuran. */ snap(n, u) { mix.stopAllAction(); act = null; play(n); act.time = clips[n].duration * u; mix.update(0); pose() } }
}
