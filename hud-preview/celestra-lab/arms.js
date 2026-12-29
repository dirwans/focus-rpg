/* The finished weapons of the Mecha Lab in the hands of Celestra. Nothing is copied: the models come live from mecha-lab/weapons/library.js, so a change there shows here too.
 * Here is only how they sit in her smaller hand. low, high = two points [x, y] in the middle of the part she holds, r = its thickness (radius), size = scale, room = [from x, how much]: the finger guard is bent out that far, only on her copy; all measured on the model in metres. */
import { STAFF as HELD } from '../../src/chars/celestra/poses.js'
import * as THREE from 'three'
import { WEAPONS } from '../../src/chars/mecha/weapons/library.js'
import { HOLD as MECHA } from '../../src/chars/mecha/hand3d.js'
import { HOLD, handle } from '../../src/chars/celestra/fingers.js'
import { outlineOf } from '../../src/chars/celestra/steer.js'
import { edgeOf } from '../../src/chars/celestra/sentinel-combo.js'
import { makeSculpted } from '../../src/chars/mecha/weapons/sculpted.js'

const S = 0.82, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const FIT = {
  sword1a: { low: [-0.014, -0.012], high: [-0.008, 0.108], r: 0.0125, size: 1, room: [0.004, 0.024] }, sword1b: { low: [0, -0.06], high: [0, 0.06], r: 0.0205 }, sword1c: { low: [0.018, -0.06], high: [-0.018, 0.06], r: 0.0205, size: 0.85 }, sword1d: { low: [-0.0065, -0.06], high: [0.0085, 0.06], r: 0.0192 },
  sword32: { low: [0, -0.06], high: [0, 0.06], r: 0.0188 }, sword42: { low: [0, -0.06], high: [0, 0.06], r: 0.022, size: 0.8 },
  sword55: { low: [-0.0075, -0.06], high: [0.0095, 0.06], r: 0.0222, size: 0.8 }, blood55: { low: [0, -0.12], high: [0, 0], r: 0.0215, size: 0.8 }, lava55: { low: [0, -0.12], high: [0, 0], r: 0.0215, size: 0.8 }, sword55a: { low: [-0.0005, -0.22], high: [0, -0.1], r: 0.0197, size: 0.78 }, sword55b: { low: [0, -0.06], high: [0, 0.06], r: 0.0228, size: 0.76 },
  axe32: { low: [0, -0.44], high: [0, -0.32], r: 0.019, size: 0.68 }, axe42: { low: [-0.005, -0.4], high: [-0.006, -0.28], r: 0.022, size: 0.66 }, axe55: { low: [0, -0.4], high: [0, -0.28], r: 0.0172, size: 0.68 },
}
const SHIELD = { size: 0.78, gap: 0.1 }, SMALLER = { shield42: 0.62 }
/** Places a shield can move to when the body is in the way: [toward the hand, away from the arm], smallest first. */
const TRY = [-0.08, -0.04, 0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3].flatMap((a) => [0, 0.03, 0.06, 0.09, 0.12, 0.16].map((b) => [a, b])), cost = ([a, b], [c, d]) => Math.hypot(a - c, (b - d) * 1.4)
/** Like gun.dodge of the Mecha Lab, but it already moves for a single point, quickly in and slowly back. */
function dodger(gun, hand, elbow) {
  const now = [0, 0], home = [0, 0]; let goal = home, calm = 0, first = true
  return (pts) => { const hits = (t) => { gun.aim(hand, elbow, ...t); return gun.inside(pts) }, pick = () => { let best = goal, least = 1e9; for (const t of [...TRY].sort((a, b) => cost(a, now) + cost(a, home) * 0.5 - cost(b, now) - cost(b, home) * 0.5)) { const n = hits(t); if (n < least) { least = n; best = t } if (!n) break } return best }
    if (hits(goal)) { goal = pick(); calm = 0 } else if (goal !== home) { calm = hits(home) ? 0 : calm + 1; if (calm > 40) goal = home }
    const k = first ? 1 : hits(now) ? 0.45 : 0.12; first = false; for (const i of [0, 1]) now[i] += (goal[i] - now[i]) * k; gun.aim(hand, elbow, ...now) }
}
/** What each class can carry; the first word of a name is its row on the page. */
// The Summoner's staffs are the finished models of gen3d-test (tip toward +y, 1.6 to 1.65 long): size = scale, grip = height of her hand on the model, r = thickness of the shaft there
const STAFF = { staff1a: { name: 'Staff 1A' }, staff1b: { name: 'Staff 1B' }, staff32: { name: 'Staff 32' }, staff42: { name: 'Staff 42' } }, ROD = { size: 0.86, grip: -0.2, r: 0.019 }
export const ARMS = { Sentinel: Object.keys(WEAPONS).filter((id) => FIT[id] || WEAPONS[id].kind === 'shield'), Oracle: Object.keys(STAFF) }
export const armOf = (id) => STAFF[id] ? { name: STAFF[id].name, kind: 'staff' } : { name: WEAPONS[id].name, kind: WEAPONS[id].kind }

const ready = {}, get = (id) => ready[id] ||= STAFF[id] ? makeSculpted(id, { from: new URL(/* @vite-ignore */ '/hud-preview/gen3d-test/weapons/try-real/', import.meta.url).href, line: false, glow: 1.15 }) : WEAPONS[id].make().then((o) => { const room = FIT[id]?.room; if (room) o.traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position, ss = THREE.MathUtils.smoothstep; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setX(i, x + room[1] * ss(x, room[0], room[0] + 0.01) * ss(y, -0.055, -0.015) * (1 - ss(y, 0.12, 0.2))) } P.needsUpdate = true; m.geometry.computeBoundingSphere() }); return o })
/** Puts one weapon into her hand and closes the fingers around it. */
export async function wield(id, M) {
  if (STAFF[id]) return staff(await get(id), id, M)
  const o = await get(id), { bones, rest, hands } = M, shield = WEAPONS[id].kind === 'shield', side = shield ? 'Left' : 'Right', g = new THREE.Group(), hand = bones[side + 'Hand']
  if (shield) {
    const scale = SMALLER[id] || SHIELD.size, hold = handle(rest, side, { ...HOLD.bow, r: MECHA.r * 0.9 * scale }), { f, p } = hold.F; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.clone().cross(p), f, p)); g.position.copy(hold.mid); g.scale.setScalar(scale); o.position.set(0, 0, 0); g.add(o); hand.add(g); o.gun.gap = SHIELD.gap; hands.grip(side, hold); const { skin } = M, pos = skin.geometry.attributes.position, si = skin.geometry.attributes.skinIndex, list = [], v = V(); for (let i = 0; i < pos.count; i += 17) if (!/Left(Hand|Fore|Finger|Thumb)/.test(skin.skeleton.bones[si.getX(i)].name)) list.push(i); const pts = new Float32Array(list.length * 3); const dodge = dodger(o.gun, hand, bones.LeftForeArm), plate = o.gun.plate, A = V(), B = V(), box = new THREE.Box3(); plate.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox) } })
    // a motion can send the point of the shield out along the forearm (EDGE in sentinel-combo.js, 0 to 1): for a bash with its edge
    const edge = (e) => { plate.parent.updateWorldMatrix(true, false); const d = plate.parent.worldToLocal(hand.getWorldPosition(A)).sub(plate.parent.worldToLocal(bones.LeftForeArm.getWorldPosition(B))).normalize(), turn = Math.atan2(d.x, -d.y) - plate.rotation.z; plate.rotation.z += Math.atan2(Math.sin(turn), Math.cos(turn)) * e; plate.position.x += d.x * 0.36 * e; plate.position.y += d.y * 0.36 * e }
    return { group: g, id, point() { plate.updateWorldMatrix(true, false); return plate.localToWorld(V(0, box.min.y, 0)) }, rim() { plate.updateWorldMatrix(true, false); return [plate.localToWorld(V(0, box.max.y * 0.7, 0)), plate.localToWorld(V(0, box.min.y, 0))] }, update(name, t) { M.hero.updateMatrixWorld(true); list.forEach((i, k) => { skin.getVertexPosition(i, v); skin.localToWorld(v).toArray(pts, k * 3) }); dodge(pts); const e = edgeOf(name, t); if (e > 0) edge(e) }, drop() { hands.grip(side, null); g.removeFromParent() } }
  }
  const { low, high, r, size = S } = FIT[id], hold = handle(rest, side, { ...HOLD.sword, r: r * size }), a = V(...low), b = V(...high), y = hold.dir, x = hold.F.f.clone().addScaledVector(y, -hold.F.f.dot(y)).normalize() // the edge looks away from the wrist
  const fit = new THREE.Group(); fit.quaternion.setFromUnitVectors(b.clone().sub(a).normalize(), V(0, 1, 0)); o.position.copy(a).add(b).multiplyScalar(-0.5); fit.add(o); g.add(fit); g.scale.setScalar(size); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); g.position.copy(hold.mid); hand.add(g); hands.grip(side, hold)

  M.hero.updateMatrixWorld(true); M.blade.set({ side, at: hold.mid, x, y, z: x.clone().cross(y), ...outlineOf(o, g) }); let had = ''
  const look = () => { const on = M.hero.children.filter((m) => m.isSkinnedMesh && m.visible && /^(boot|hips|chest|tiara)/.test(m.name)), key = on.map((m) => m.name).join(); if (key === had) return; had = key || 'none'; M.blade.body([M.skin, ...on]) } // armor put on or taken off
  look()
  g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(); let long = 0; o.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); long = Math.max(long, m.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)).max.y) }) // how far the blade reaches along the grip
  return { group: g, id, update: look, ends: () => { g.updateWorldMatrix(true, false); return [g.localToWorld(V(0, long * 0.35, 0)), g.localToWorld(V(0, long, 0))] }, drop() { M.blade.set(null); hands.grip(side, null); g.removeFromParent() } }
}

function staff(o, id, M) {
  const { bones, rest, hands } = M, pose = (on) => { if (HELD.held === on) return; HELD.held = on; for (const n of ['Oracle_Stand', 'Oracle_Cast']) M.rebake(n) }; pose(true)
  const g = new THREE.Group(), turn = new THREE.Group(), side = 'Right', hold = handle(rest, side, { ...HOLD.sword, r: ROD.r }), y = hold.dir, x = hold.F.f.clone().addScaledVector(y, -hold.F.f.dot(y)).normalize()
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); g.position.copy(hold.mid); o.position.set(0, -ROD.grip, 0); turn.add(o); g.add(turn); g.scale.setScalar(ROD.size); bones[side + 'Hand'].add(g); hands.grip(side, hold)
  g.updateWorldMatrix(true, true); const long = new THREE.Box3().setFromObject(o).applyMatrix4(g.matrixWorld.clone().invert()).max.y
  // tip(): where the light leaves it; spin(a): one twirl in her fingers, around the line she looks along
  const q = new THREE.Quaternion(), Z = V(0, 0, 1)
  return { group: g, id, update() {}, tip: () => { turn.updateWorldMatrix(true, false); return turn.localToWorld(V(0, long - 0.1, 0)) }, spin(a) { g.updateWorldMatrix(true, false); g.getWorldQuaternion(q); turn.quaternion.setFromAxisAngle(Z.set(0, 0, 1).applyQuaternion(q.invert()).normalize(), a) }, drop() { pose(false); hands.grip(side, null); g.removeFromParent() } }
}
