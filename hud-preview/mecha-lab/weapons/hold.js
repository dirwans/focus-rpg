/* Carane nyekel bedhil: tangan tengen ing gegeman, tangan kiwa nyangga ing ngisor laras (IK lengen rong ruas). */
import * as THREE from 'three'
import { HOLD } from '../hand3d.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4()
const basis = (x, y, z) => Q().setFromRotationMatrix(M4().makeBasis(x, y, z))
/* Saben gerakan: at = panggonan tangan tengen saka dhadha (x+ = kiwane mecha, z+ = ngarep), dir = arah laras. Klip liyane: bedhil mung ing tangan tengen. */
const LOW = { at: [-0.2, -0.3, 0.26], dir: [0.55, -0.42, 0.72] }
const NEAR = { at: [0, -0.2, 0.26], dir: [0.9, 0, 0.42] }
export const POSE = { Stand: LOW, Walking: LOW, Running: { at: [-0.17, -0.3, 0.25], dir: [0.8, 0.2, 0.55] }, Idle_10: { at: [-0.17, -0.12, 0.26], dir: [0.16, -0.08, 1] }, 'Firing Rifle': { at: null, dir: [0, 0, 1] } }
/* Launcher gedhe (hip): digawa lan ditembakake saka pinggang, ben ora nutupi rai */
const HIP = { Stand: { at: [-0.22, -0.46, 0.16], dir: [0.4, -0.12, 0.9] }, Walking: { at: [-0.22, -0.46, 0.16], dir: [0.4, -0.12, 0.9] }, Running: { at: [-0.2, -0.46, 0.18], dir: [0.55, 0.05, 0.8] }, Idle_10: { at: [-0.2, -0.42, 0.18], dir: [0.12, 0, 1] }, 'Firing Rifle': { at: [-0.22, -0.42, 0.16], dir: [0, 0, 1] } }
/* Axe, always two hands: at = right hand from the chest, dir = where the blade points. Slash goes through its row again and again: over the shoulder, down, back. */
const CARRY = { at: [-0.25, -0.16, 0.3], dir: [-0.5, 0.84, -0.2] }, LEFT = -0.36
const CHOP = [[0, CARRY.at, CARRY.dir], [0.3, [-0.2, 0.2, 0.26], [-0.45, 0.6, -0.66]], [0.45, [-0.08, 0.02, 0.44], [-0.1, 0.45, 0.89]], [0.58, [0, -0.28, 0.4], [0.35, -0.5, 0.79]], [0.7, [0, -0.28, 0.4], [0.35, -0.5, 0.79]], [1, CARRY.at, CARRY.dir]], CHOPS = 2
/* Bow: at = left hand from the chest, dir = where the arrow points, up = upper limb, pull = the right hand is on the string. Shoot draws, holds and lets go again and again. */
const SIDE = { at: [0.5, -0.42, 0.2], dir: [0.3, -0.5, 0.8], up: [0.12, 0.85, 0.5] }
const BOWS = { Stand: SIDE, Walking: SIDE, Running: { at: [0.5, -0.34, 0.24], dir: [0.3, -0.7, 0.65], up: [0.12, 0.65, 0.75] }, Idle_10: { at: [0.2, -0.12, 0.56], dir: [-0.05, -0.12, 1], up: [-0.3, 1, 0], pull: 0.05 }, 'Firing Rifle': { at: [0.14, 0.12, 0.72], dir: [0, 0, 1], up: [-0.12, 1, 0], pull: 0.3 } }, SHOTS = 1
/** rest = pose lengen saka klip nembak: titik wiwitan IK, ben puteran lengene tetep. chest = puteran asline Spine2. */
export function holder({ bones, hero, hands, rest, chest }) {
  const at = (n) => bones[n].getWorldPosition(V()), turn = (b, q) => { const w = b.parent.getWorldQuaternion(Q()); b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); b.updateMatrixWorld(true) }
  const span = (d) => at(d + 'Arm').distanceTo(at(d + 'ForeArm')) + at(d + 'ForeArm').distanceTo(at(d + 'Hand')) - 0.006
  /** Tangan d tekan T; sikute mbukak nyang arah pole. */
  function reach(d, T, pole) { const S = at(d + 'Arm'), E = at(d + 'ForeArm'), W = at(d + 'Hand'), a = S.distanceTo(E), b = E.distanceTo(W), n = T.clone().sub(S), L = THREE.MathUtils.clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.004); n.normalize()
    const f = (a * a + L * L - b * b) / 2 / L, h = Math.sqrt(Math.max(0, a * a - f * f)), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), E2 = S.clone().addScaledVector(n, f).addScaledVector(p, h), T2 = S.clone().addScaledVector(n, L)
    turn(bones[d + 'Arm'], Q().setFromUnitVectors(E.sub(S).normalize(), E2.clone().sub(S).normalize())); const E3 = at(d + 'ForeArm'); turn(bones[d + 'ForeArm'], Q().setFromUnitVectors(at(d + 'Hand').sub(E3).normalize(), T2.sub(E3).normalize())) }
  /** Hand d with its palm on T and its knuckle row (bone frame y) along the shaft: first the forearm turns, then the wrist. */
  function clasp(d, T, axis, pole, palm, row) { for (let n = 0; n < 4; n++) { reach(d, at(d + 'Hand').add(T).sub(palm()), pole); const ax = at(d + 'Hand').sub(at(d + 'ForeArm')).normalize(), flat = (v) => v.clone().addScaledVector(ax, -v.dot(ax)).normalize(), a = flat(row()), b = flat(axis); turn(bones[d + 'Hand'], Q().setFromAxisAngle(ax, Math.atan2(V().crossVectors(a, b).dot(ax), a.dot(b)))); turn(bones[d + 'Hand'], Q().setFromUnitVectors(row(), axis)) } reach(d, at(d + 'Hand').add(T).sub(palm()), pole) }
  /** Axe in both hands; u = place in the clip (0-1). */
  function axe(item, now, u) {
    for (const n in rest) bones[n].quaternion.copy(rest[n]); hero.updateMatrixWorld(true)
    let P = CARRY; if (/Slash|Combo|Attack|Sword/.test(now) && !/Walk/.test(now)) { const t = u * CHOPS % 1, i = CHOP.findIndex((c) => c[0] > t), [t0, a0, d0] = CHOP[i - 1], [t1, a1, d1] = CHOP[i], k = THREE.MathUtils.smoothstep(t, t0, t1), mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k); P = { at: mix(a0, a1), dir: mix(d0, d1) } }
    const s = hero.scale.x, body = bones.Spine2.getWorldQuaternion(Q()).multiply(chest.clone().invert()), w = (v) => V(...v).applyQuaternion(body), dir = w(P.dir).normalize(), T = at('Spine2').add(w(P.at).multiplyScalar(s)), grip = item.parent, root = hands.Left.root
    const row = () => { const x = V(1, 0, 0).applyQuaternion(root.getWorldQuaternion(Q())); return x.multiplyScalar(Math.sign(x.dot(at('LeftHandIndex1').sub(at('LeftHandPinky1')))) || 1) }, palm = () => root.localToWorld(V(0, HOLD.y, HOLD.z))
    // the left arm too short: the whole axe comes nearer to it
    for (let n = 0; n < 6; n++) {
      clasp('Right', T, dir, w([-0.8, -0.6, -0.2]), () => grip.getWorldPosition(V()), () => V(0, 1, 0).applyQuaternion(grip.getWorldQuaternion(Q())))
      const g = grip.getWorldPosition(V()), L = g.clone().addScaledVector(dir, LEFT * s); clasp('Left', L, dir, w([0.8, -0.6, 0]), palm, row)
      const miss = palm().sub(L); miss.addScaledVector(dir, -miss.dot(dir)); hold.gap = miss.length(); if (hold.gap < 0.006) break; T.copy(g).addScaledVector(miss, 1.15) }
    // the edge looks forward
    const x = V(1, 0, 0).applyQuaternion(grip.getWorldQuaternion(Q())), e = w([0, -0.2, 1]); e.addScaledVector(dir, -e.dot(dir)); item.quaternion.setFromAxisAngle(V(0, 1, 0), Math.atan2(V().crossVectors(x, e).dot(dir), x.dot(e)))
  }
  /** Bow in the left hand; bend of the string and the right hand follow. Returns true while the right hand is on the string. */
  function bow(item, now, u) {
    const g = item.gun, P = BOWS[now], rows = (d) => { const x = V(1, 0, 0).applyQuaternion(hands[d].root.getWorldQuaternion(Q())); return Math.sign(x.dot(at(d + 'HandIndex1').sub(at(d + 'HandPinky1')))) || 1 }, sl = rows('Left'); item.quaternion.copy(basis(V(0, 1, 0), V(sl, 0, 0), V(0, 0, -sl))); if (!P) { g.draw(0); return false }
    const shoot = now === 'Firing Rifle'; for (const n in rest) if (P.pull || /^Left/.test(n)) bones[n].quaternion.copy(rest[n]); hero.updateMatrixWorld(true)
    const yaw = hero.getWorldQuaternion(Q()), torso = bones.Spine2.getWorldQuaternion(Q()).multiply(chest.clone().invert()), body = yaw.clone().slerp(torso, shoot ? 0 : 0.6), s = hero.scale.x, w = (v) => V(...v).applyQuaternion(body), palm = (d) => hands[d].root.localToWorld(V(0, HOLD.y, HOLD.z))
    const X = w(P.dir).normalize(), Y = w(P.up); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = X.clone().cross(Y), T = at('Spine2').add(w(P.at).multiplyScalar(s))
    for (let n = 0; n < 4; n++) { reach('Left', at('LeftHand').add(T).sub(palm('Left')), w([0.8, -0.6, 0])); turn(bones.LeftHand, basis(X, Y, Z).multiply(g.frame.getWorldQuaternion(Q()).invert())) }
    if (!P.pull) { g.draw(0); return false }
    const t = u * SHOTS % 1, k = !shoot ? 1 : t < 0.45 ? THREE.MathUtils.smoothstep(t, 0.05, 0.45) : t < 0.72 ? 1 : 0, off = shoot && t >= 0.72 ? THREE.MathUtils.smoothstep(t, 0.72, 0.8) * (1 - THREE.MathUtils.smoothstep(t, 0.86, 1)) : 0; const nock = g.draw(P.pull * k, !(shoot && t >= 0.72 && t < 0.95)).clone()
    if (shoot && t >= 0.72) nock.x -= P.pull * (1 - THREE.MathUtils.smoothstep(t, 0.86, 1)) + 0.05 * off // the hand stays back after the shot, then comes for the next arrow
    hero.updateMatrixWorld(true); const N = g.frame.localToWorld(nock), sr = rows('Right'), y = X.clone().addScaledVector(Z, -0.35).normalize(), x = Y.clone().multiplyScalar(sr); x.addScaledVector(y, -x.dot(y)).normalize(); const face = basis(x, y, x.clone().cross(y)), tips = () => hands.Right.root.localToWorld(V(0, HOLD.y + 0.02, HOLD.z))
    for (let n = 0; n < 4; n++) { reach('Right', at('RightHand').add(N).sub(tips()), w([-0.9, 0.05, -0.3])); turn(bones.RightHand, face.clone().multiply(hands.Right.root.getWorldQuaternion(Q()).invert())) }
    hold.gap = tips().distanceTo(N); return true
  }
  hold.bow = (...a) => bow(...a)
  hold.axe = (...a) => { axe(...a); return hold.gap }; return hold
  function hold(item, now) { const g = item.gun, P = (g.hip && HIP[now]) || POSE[now]; if (!P) return false
    for (const n in rest) bones[n].quaternion.copy(rest[n]); hero.updateMatrixWorld(true)
    const yaw = hero.getWorldQuaternion(Q()), torso = bones.Spine2.getWorldQuaternion(Q()).multiply(chest.clone().invert()), body = yaw.clone().slerp(torso, now === 'Firing Rifle' ? 0 : 0.6), s = hero.scale.x, w = (v, q = body) => V(...v).applyQuaternion(q)
    // tangan kiwa: telapak munggah ing ngisor laras, driji miring ngarep. Yen kadohan: geser mundur, banjur bedhile dicedhakake lan luwih malang
    const root = hands.Left.root, k = root.getWorldScale(V()).x, max = span('Left'), S0 = at('LeftArm'); let T, face
    /** m = sepira cedhake bedhil (0-1), i = sepira mundure tangan kiwa (0-1). Bali: tekan apa ora. */
    const place = (m, i) => {
      if (P.at) reach('Right', at('Spine2').add(w(P.at.map((v, i) => v + (NEAR.at[i] - v) * m)).multiplyScalar(s)), w([-0.75, -0.6, -0.35]))
      // bedhil madhep dir, ndhuwure tetep ndhuwur
      const X = w(P.dir.map((v, i) => v + (NEAR.dir[i] - v) * m)).normalize(), Z = X.clone().cross(w([0, 1, 0])).normalize(), Y = Z.clone().cross(X); turn(bones.RightHand, basis(X, Y, Z).multiply(g.frame.getWorldQuaternion(Q()).invert()))
      const fy = X.clone().multiplyScalar(0.62).addScaledVector(Z, 0.78).normalize(), off = V(0, HOLD.y, HOLD.z).multiplyScalar(k).applyQuaternion(face = basis(fy.clone().cross(Y), fy, Y))
      T = g.frame.localToWorld(g.fore[0].clone().lerp(g.fore[1], i)).sub(off); return T.distanceTo(S0) < max }
    // golek nilai paling cilik sing tekan nganggo mbagi loro, dadi obahe alus antar frame
    const least = (f) => { if (f(0)) return; if (!f(1)) return; let a = 0, b = 1; for (let n = 0; n < 7; n++) { const c = (a + b) / 2; if (f(c)) b = c; else a = c } f(b) }
    if (place(0, 1) || !P.at) least((v) => place(0, v)); else least((v) => place(v, 1))
    reach('Left', T, w([0.6, -0.8, 0.1])); turn(bones.LeftHand, face.multiply(root.getWorldQuaternion(Q()).invert())); hold.gap = at('LeftHand').distanceTo(T); return true }
}
