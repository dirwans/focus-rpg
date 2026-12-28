/* Rigid skirt blades (Arcanist Set 55): each plate hangs on one joint at its top. It has weight and lags behind, and the legs push it out as a whole,
 * so it never bends, twists or tears. Same interface as cloth.js: panels[i].skeleton, update(dt, air), reset(). */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), H = 1 / 120
const solids = (rest) => ['Left', 'Right'].flatMap((s) => [
  { bone: s + 'UpLeg', a: rest[s + 'UpLeg'].clone().add(V(0, 0, 0.012)), b: rest[s + 'Leg'].clone().add(V(0, 0, 0.01)), ra: 0.095, rb: 0.074 },
  { bone: s + 'Leg', a: rest[s + 'Leg'].clone().add(V(0, 0, -0.012)), b: rest[s + 'Foot'].clone(), ra: 0.084, rb: 0.062 }])

/** list: [{ geo, side, leg: share of the thigh's swing that the plate goes with }] */
export function blades(M, list) {
  const { hero, bones, rest } = M, S = solids(rest).map((s) => ({ ...s, la: s.a.clone().sub(rest[s.bone]), lb: s.b.clone().sub(rest[s.bone]), a1: V(), b1: V(), q: Q() }))
  const panels = list.map((o) => {
    const at = o.geo.attributes.position, n = at.count, P = Array.from({ length: n }, (_, i) => V().fromBufferAttribute(at, i))
    const end = (y, sign) => { const L = P.filter((p) => sign * (p.y - y) < 0.05); return L.reduce((s, p) => s.add(p), V()).divideScalar(L.length) }
    const top = end(Math.max(...P.map((p) => p.y)), -1), tip = end(Math.min(...P.map((p) => p.y)), 1), L = top.distanceTo(tip), dir = tip.clone().sub(top).normalize()
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1
    o.geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); o.geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
    const bone = new THREE.Bone(); bone.name = 'blade'; bone.position.copy(top); hero.add(bone)
    return { ...o, bone, L, dir, local: top.clone().sub(rest.Hips), out: V(top.x, 0, top.z + 0.03).normalize(), tip: V(), was: V(), skeleton: new THREE.Skeleton([bone], [new THREE.Matrix4().makeTranslation(-top.x, -top.y, -top.z)]) }
  })
  const h1 = V(), hq = Q(), P = V(), aim = V(), u = V(), p = V(), e = V(), d = V(), out = V(), way = V(), lq = Q(), q = Q(), inv = Q()
  let fresh = true, left = 0
  function update(dt, { speed = 0, wind = 0.6 } = {}) {
    hero.updateMatrixWorld(true); bones.Hips.getWorldPosition(h1); bones.Hips.getWorldQuaternion(hq)
    for (const s of S) { s.a1.copy(s.la).applyMatrix4(bones[s.bone].matrixWorld); s.b1.copy(s.lb).applyMatrix4(bones[s.bone].matrixWorld); bones[s.bone].getWorldQuaternion(s.q) }
    left = Math.min(left + dt, 0.1); const n = Math.floor(left / H + 1e-6); left -= n * H; way.set(0, 0, 1).applyQuaternion(hero.quaternion)
    hero.getWorldQuaternion(inv).invert()
    for (const k of panels) {
      P.copy(k.local).applyQuaternion(hq).add(h1); lq.copy(hq).slerp(S[k.side > 0 ? 0 : 2].q, k.leg); aim.copy(k.dir).applyQuaternion(lq)
      if (fresh || k.tip.distanceTo(P) > k.L * 2.5) { k.tip.copy(P).addScaledVector(aim, k.L); k.was.copy(k.tip) }
      for (let step = 0; step < n; step++) {
        d.copy(k.tip).sub(k.was).multiplyScalar(1 - 7 * H); k.was.copy(k.tip); k.tip.add(d)
        e.copy(P).addScaledVector(aim, k.L).sub(k.tip).multiplyScalar(90); e.y -= 3; e.addScaledVector(way, -(speed * 1.6 + wind * 0.5)); k.tip.addScaledVector(e, H * H)
        u.copy(k.tip).sub(P).normalize()
        for (let it = 0; it < 2; it++) for (const f of [0.3, 0.5, 0.7, 0.9]) { // a leg in the way swings the whole plate out
          p.copy(P).addScaledVector(u, f * k.L)
          for (const s of S) { e.copy(s.b1).sub(s.a1); const t = THREE.MathUtils.clamp(d.copy(p).sub(s.a1).dot(e) / e.lengthSq(), 0, 1); d.addScaledVector(e, -t); const r = THREE.MathUtils.lerp(s.ra, s.rb, t) + 0.02, l = d.length(); if (l >= r) continue
            out.copy(k.out).applyQuaternion(hq); const side = d.dot(out) / (l || 1); if (side < 0.35) d.addScaledVector(out, (0.35 - side) * r); d.setLength(r)
            out.copy(s.a1).addScaledVector(e, t).add(d); u.copy(out).sub(P).normalize(); p.copy(P).addScaledVector(u, f * k.L) }
          if (p.y < 0.02) { p.y = 0.02; u.copy(p).sub(P).normalize() } }
        const off = u.angleTo(aim); if (off > 1.0) u.lerp(aim, 1 - 1.0 / off).normalize() // never flung up: a plate stops about 60 degrees from where it hangs
        if (u.y > -0.25) { u.y = -0.25; u.normalize() }
        k.tip.copy(P).addScaledVector(u, k.L)
      }
      u.copy(k.tip).sub(P).normalize(); q.setFromUnitVectors(d.copy(k.dir).applyQuaternion(hq), u).multiply(hq)
      k.bone.position.copy(P); hero.worldToLocal(k.bone.position); k.bone.quaternion.copy(q).premultiply(inv)
    }
    fresh = false
  }
  return { panels, update, reset() { fresh = true; left = 0 } }
}
