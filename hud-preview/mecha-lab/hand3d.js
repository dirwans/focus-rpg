/* Tangan robot: telapak + 5 driji @ 3 ruas, ngganti tangan bawaan mecha (drijine kecilikan kanggo nggegem).
 * Kerangka: x nyamping, y = arah driji, z = sisih telapak. Meter. Tekukan nggegem diitung saka garis singgung gagang. */
import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { hull, ink } from './gear3d.js'

const PX = 0.001366, ART = { W: 816, H: 1472 }, V = (x, y, z) => new THREE.Vector3(x, y, z)
export const HOLD = { y: 0.076, z: 0.043, r: 0.021 } // titik tengah gagang ing telapak
const half = 0.0165, LEN = [0.072, 0.052, 0.042]
const FINGER = [[0.054, 0.110, 0.95], [0.018, 0.117, 1], [-0.018, 0.113, 0.97], [-0.053, 0.103, 0.84]] // telunjuk .. jenthik: [nyamping, bongkot, dawa]
const RELAX = [0.8, 0.95, 1.08, 1.2]

/** rows = [y, setengah amba, kandel punggung, kandel telapak] meter -> wesi segi akeh madhep munggah. */
function piece(rows, art, sect, mats) {
  const g = toCreasedNormals(hull(ART, { rows: rows.map((r) => r.map((v) => v / PX)), art, sect }).scale(PX, PX, PX).rotateX(Math.PI), 0.35), m = new THREE.Mesh(g, mats); m.castShadow = m.receiveShadow = true
  const p = g.clone(); p.deleteAttribute('uv'); p.deleteAttribute('normal'); p.clearGroups(); const w = mergeVertices(p, 1e-5); w.computeVertexNormals(); m.add(new THREE.Mesh(w, line)); return m
}
const line = ink.clone(); line.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * 0.0028;') }; line.customProgramCacheKey = () => 'thin-ink'
const DARK = new THREE.MeshStandardMaterial({ color: 0x3b3752, metalness: 0.65, roughness: 0.38 }), joint = new THREE.MeshStandardMaterial({ color: 0x15141f, metalness: 0.5, roughness: 0.5 })

/** Sudut telung ruas supaya nempel ing gagang. */
function wrap(k, s) { let y = k, z = 0, last = 0; return LEN.map((L) => { const a = HOLD.y - y, b = HOLD.z - z, d = Math.hypot(a, b), r = HOLD.r + half; let t = Math.atan2(b, a); if (t < last - 1) t += Math.PI * 2; t = Math.min(last + 1.95, Math.max(last, t - Math.asin(Math.min(1, r / d)))); y += Math.cos(t) * L * s; z += Math.sin(t) * L * s; const turn = t - last; last = t; return turn }) }

/** side: 1 = jempol ing +x, -1 = jempol ing -x. */
export function mechHand(side, mats) {
  const dark = DARK.clone(), root = new THREE.Group(), plates = [], art = [252, 1082, 1136, 0.9, 0.1], put = (to, m, glove) => { to.add(m); if (glove) plates.push(m); return m }
  put(root, piece([[-0.03, 0.044, 0.034, 0.024], [0.01, 0.06, 0.036, 0.022], [0.07, 0.07, 0.032, 0.018], [0.112, 0.068, 0.02, 0.012]], art, 'plate', [dark, dark]))
  put(root, piece([[-0.012, 0.03, 0.052, -0.022], [0.022, 0.056, 0.056, -0.022], [0.074, 0.062, 0.05, -0.02], [0.1, 0.05, 0.036, -0.018]], [252, 1090, 1132, 0.9, 0.1], 'plate', mats), true)
  const bone = (L, w, glove, tip) => { const g = new THREE.Group(); const hub = new THREE.Mesh(new THREE.CylinderGeometry(half * 0.92, half * 0.92, w * 1.9, 10).rotateZ(Math.PI / 2), joint); g.add(hub)
    put(g, piece([[0, w * 0.8, half * 0.8, half * 0.8], [L * 0.22, w, half, half * 0.9], [L * 0.8, w * 0.94, half * 0.95, half * 0.85], [L * (tip ? 1.06 : 0.98), w * (tip ? 0.55 : 0.8), half * (tip ? 0.45 : 0.75), half * 0.6]], art, 'plate', [dark, dark]))
put(g, piece([[L * 0.02, w * 0.86, half * 1.4, -half * 0.5], [L * 0.16, w * 1.06, half * 1.6, -half * 0.5], [L * 0.8, w * 1.02, half * 1.5, -half * 0.5], [L * (tip ? 1.16 : 0.95), w * (tip ? 0.3 : 0.88), half * (tip ? 0.7 : 1.25), -half * 0.4]], [252, 1096, 1130, 0.9, 0.1], 'plate', mats), true); return g }
  const fingers = FINGER.map(([x, k, s]) => { const J = []; let to = root; LEN.forEach((L, i) => { const g = bone(L * s, 0.0165 - i * 0.0012, i, i === 2); g.position.set(i ? 0 : x * side, i ? LEN[i - 1] * s : k, 0); to.add(g); J.push(g); to = g }); return { J, grip: wrap(k, s) } })
  // jempol: titik-titik sendhi kanggo mbukak, lan nggegem (nyilang ing ndhuwur driji)
  const P0 = V(0.05, 0.012, 0.014), OPEN = [P0, V(0.085, 0.044, 0.03), V(0.1, 0.086, 0.036), V(0.104, 0.122, 0.036)], GRIP = [P0, V(0.062, 0.022, 0.07), V(0.052, 0.058, 0.112), V(0.03, 0.094, 0.118)]
  const thumb = [0, 1, 2].map((i) => { const g = bone(GRIP[i].distanceTo(GRIP[i + 1]), i ? 0.0175 : 0.019, i, i === 2); root.add(g); return g }), S = V(side, 1, 1), M = new THREE.Matrix4()
  return { root, plates, core: dark, fingers,
    /** c = 0 mbukak .. 1 nggegem; tight = tanpa gagang, driji nutup rapet; each = saben driji (telunjuk..jenthik) saka klip: { turn: sudut telung ruas, fist: 0..1 sepira cedhake karo gegeman rapet } */
    set(c, tight, each) { fingers.forEach((f, i) => { const k = c >= 1 ? 1 : Math.min(1, c * RELAX[i]), G = tight ? [1.45, 1.65, 1] : f.grip; f.J.forEach((j, n) => { j.rotation.x = each ? THREE.MathUtils.lerp(each[i].turn[n], G[n], each[i].fist) : 0.06 + (G[n] - 0.06) * k }) })
      const t = Math.min(1, c * 0.9 + (c >= 1 ? 0.1 : 0)), Q = OPEN.map((o, i) => o.clone().lerp(GRIP[i], t).multiply(S)); if (tight) for (const i of [2, 3]) Q[i].z -= 0.014 * t
      thumb.forEach((g, i) => { const y = Q[i + 1].clone().sub(Q[i]).normalize(), z = V(0, HOLD.y, HOLD.z).sub(Q[i]).setX(0).lerp(V(-side, 0, 0.3), 1 - t); z.addScaledVector(y, -z.dot(y)).normalize(); g.position.copy(Q[i]); g.quaternion.setFromRotationMatrix(M.makeBasis(V(0, 0, 0).crossVectors(y, z), y, z)) }) } }
}
