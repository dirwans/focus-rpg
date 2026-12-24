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
/** rest = pose lengen saka klip nembak: titik wiwitan IK, ben puteran lengene tetep. chest = puteran asline Spine2. */
export function holder({ bones, hero, hands, rest, chest }) {
  const at = (n) => bones[n].getWorldPosition(V()), turn = (b, q) => { const w = b.parent.getWorldQuaternion(Q()); b.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); b.updateMatrixWorld(true) }
  const span = (d) => at(d + 'Arm').distanceTo(at(d + 'ForeArm')) + at(d + 'ForeArm').distanceTo(at(d + 'Hand')) - 0.006
  /** Tangan d tekan T; sikute mbukak nyang arah pole. */
  function reach(d, T, pole) { const S = at(d + 'Arm'), E = at(d + 'ForeArm'), W = at(d + 'Hand'), a = S.distanceTo(E), b = E.distanceTo(W), n = T.clone().sub(S), L = THREE.MathUtils.clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.004); n.normalize()
    const f = (a * a + L * L - b * b) / 2 / L, h = Math.sqrt(Math.max(0, a * a - f * f)), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), E2 = S.clone().addScaledVector(n, f).addScaledVector(p, h), T2 = S.clone().addScaledVector(n, L)
    turn(bones[d + 'Arm'], Q().setFromUnitVectors(E.sub(S).normalize(), E2.clone().sub(S).normalize())); const E3 = at(d + 'ForeArm'); turn(bones[d + 'ForeArm'], Q().setFromUnitVectors(at(d + 'Hand').sub(E3).normalize(), T2.sub(E3).normalize())) }
  return function hold(item, now) { const g = item.gun, P = (g.hip && HIP[now]) || POSE[now]; if (!P) return false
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
