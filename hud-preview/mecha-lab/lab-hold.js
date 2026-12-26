/* The rifle hold of the Mecha Lab for the field: chest, shoulders, arms and hands are taken from the lab's own poses (mecha.js + weapons/hold.js): 'Firing Rifle' for standing and shooting, 'Walking' for walking and running, so they are the same in both places.
 * The field keeps deciding where the barrel points; when it stands or shoots the chest turns along so that the barrel stays there. Not used in the middle of turning round, lying, or aiming steeply: then the pose of combat-pose.js stays.
 * const lab = labHold(M, outer); lab.grab() after every change of gear; lab.put(still, ticks, walk) after every pose, still and walk = 0-1. */
import * as THREE from 'three'

const ARMS = ['LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'], Q = () => new THREE.Quaternion(), { smoothstep, clamp } = THREE.MathUtils
export function labHold(M, outer) {
  const { bones, hero } = M, UP = new THREE.Vector3(0, 1, 0), world = (o) => o.getWorldQuaternion(Q()), axis = (q, x, y) => new THREE.Vector3(x, y, 0).applyQuaternion(q), info = { w: 0 }
  const rifle = () => { const g = M.guns[M.on.weapon]?.gun; return g && !g.melee && g.fore && !g.hip ? g : null }, setWorld = (b, q) => { b.quaternion.copy(world(b.parent).invert().multiply(q)); b.updateMatrixWorld(true) }
  let pose = null
  function grab() {
    pose = null; const g = rifle(); if (!g) return
    const was = [outer.position.clone(), outer.quaternion.clone(), hero.position.clone(), hero.quaternion.clone()], clip = M.now
    outer.position.set(0, 0, 0); outer.quaternion.identity(); hero.quaternion.identity();
    const take = (name) => { M.snap(name, 0.1); outer.updateMatrixWorld(true); return { arms: Object.fromEntries(ARMS.map((n) => [n, bones[n].quaternion.clone()])), chest: world(g.frame).invert().multiply(world(bones.Spine2)) } }
    pose = take('Firing Rifle'); pose.move = take('Walking').arms
    M.mix.stopAllAction(); M.play(clip); M.mix.stopAllAction(); outer.position.copy(was[0]); outer.quaternion.copy(was[1]); hero.position.copy(was[2]); hero.quaternion.copy(was[3]); outer.updateMatrixWorld(true)
  }
  function put(still, ticks = 1, walk = 0) {
    const g = pose && rifle(); if (!g) { info.w = 0; return }
    const gun = world(g.frame), dir = axis(gun, 1, 0), up = axis(world(bones.Spine2), 0, 1).dot(UP), to = still * (1 - smoothstep(Math.abs(dir.y), 0.45, 0.72)) * smoothstep(up, 0.55, 0.8) * smoothstep(axis(gun, 0, 1).y, 0.4, 0.7)
    info.w += clamp(to - info.w, -0.2 * ticks, 0.14 * ticks); const w = info.w * info.w * (3 - 2 * info.w)
    if (walk > 0.001 && up > 0.5) { for (const n of ARMS) bones[n].quaternion.slerp(pose.move[n], walk); bones.Spine2.updateMatrixWorld(true) }
    if (w < 0.001) return
    const head = world(bones.Head); setWorld(bones.Spine2, world(bones.Spine2).slerp(gun.clone().multiply(pose.chest), w))
    for (const n of ARMS) bones[n].quaternion.slerp(pose.arms[n], w)
    bones.Spine2.updateMatrixWorld(true); setWorld(bones.Head, head)
  }
  return { grab, put, info }
}
