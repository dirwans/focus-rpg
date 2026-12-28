/* Lean muscle of a female warrior: how far the skin rises or sinks (metres) at a place of the rest pose. Lines and tone, hardly any extra size. */
const g = (v, m, s) => Math.exp(-(((v - m) / s) ** 2)), ss = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const limb = (x, y, z, a, b) => { const d = [b.x - a.x, b.y - a.y, b.z - a.z], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = ((x - a.x) * d[0] + (y - a.y) * d[1] + (z - a.z) * d[2]) / l, u = [x - a.x - d[0] * t, y - a.y - d[1] * t, z - a.z - d[2] * t], r = Math.hypot(...u) || 1e-6; return [t, (u[0] - d[0] / d[1] * u[1] * 0) / r, u[2] / r, r] }
/** w: how much of the point follows [torso, upper arm, forearm, thigh, shin]. */
export function muscle(x, y, z, w, rest) {
  x = Math.abs(x); let h = 0
  if (w[0] > 0) { const front = ss(z, 0.035, 0.075), back = ss(-z, 0.0, 0.03), belly = ss(y, 1.185, 1.21) * (1 - ss(y, 1.318, 1.345)), row = 1 - ss(x, 0.036, 0.052)
    h += w[0] * front * belly * (0.0016 * g(x, 0.027, 0.018) - 0.0026 * g(x, 0, 0.010) - 0.0026 * g(x, 0.058, 0.013) - row * 0.0017 * (g(y, 1.232, 0.010) + g(y, 1.278, 0.010) + g(y, 1.322, 0.010)) + 0.0014 * g(x, 0.082, 0.014))
    h += w[0] * back * ss(y, 1.17, 1.2) * (0.003 * g(x, 0.032, 0.018) - 0.0036 * g(x, 0, 0.012)) * (1 - ss(y, 1.5, 1.56)) - w[0] * 0.0025 * g(y, 1.245, 0.045) * ss(x, 0.06, 0.1)
    h += w[0] * 0.0022 * ss(-z, 0.02, 0.06) * g(x, 0.095, 0.03) * g(y, 1.5, 0.05) }
  if (w[1] > 0) { const [t, , f] = limb(x, y, z, rest.LeftArm, rest.LeftForeArm); h += w[1] * (0.0048 * g(t, 0.12, 0.2) - 0.0022 * g(t, 0.42, 0.07) * (1 - Math.abs(f) * 0.5) + 0.0042 * g(t, 0.6, 0.17) * ss(f, 0.2, 0.9) + 0.0036 * g(t, 0.5, 0.2) * ss(-f, 0.2, 0.9) - 0.0022 * g(f, 0, 0.28) * g(t, 0.62, 0.2)) }
  if (w[2] > 0) { const [t, , f] = limb(x, y, z, rest.LeftForeArm, rest.LeftHand); h += w[2] * (0.0032 * g(t, 0.22, 0.17) - 0.0012 * g(f, 0.1, 0.25) * g(t, 0.3, 0.2)) }
  if (w[3] > 0) { const [t, o, f] = limb(x, y, z, rest.LeftUpLeg, rest.LeftLeg), on = ss(t, 0.24, 0.36); h += w[3] * on * (0.0035 * g(t, 0.52, 0.22) * ss(o, 0.2, 0.9) + 0.003 * g(t, 0.5, 0.2) * ss(f, 0.5, 1) + 0.0048 * g(t, 0.84, 0.07) * g(o, -0.55, 0.35) * ss(f, 0.2, 0.7) + 0.0036 * g(t, 0.79, 0.08) * g(o, 0.62, 0.3) * ss(f, 0.2, 0.7) - 0.003 * g(o, 0.45, 0.17) * ss(f, 0.2, 0.6) * g(t, 0.6, 0.2) - 0.0022 * g(o, -0.35, 0.17) * ss(f, 0.2, 0.6) * g(t, 0.62, 0.16) - 0.0026 * g(f, -0.15, 0.2) * ss(o, 0.3, 0.8) * g(t, 0.6, 0.24) + 0.0026 * g(t, 0.6, 0.2) * ss(-f, 0.5, 1)) }
  if (w[4] > 0) { const [t, o, f] = limb(x, y, z, rest.LeftLeg, rest.LeftFoot); h += w[4] * (0.0045 * g(t, 0.25, 0.12) * ss(-f, 0.2, 0.8) * (0.6 + 0.4 * ss(Math.abs(o), 0.1, 0.5)) - 0.003 * g(t, 0.45, 0.06) * ss(-f, 0.3, 0.8) - 0.002 * g(f, 0.1, 0.2) * g(t, 0.3, 0.16)) }
  return h
}
/** Shape and normals for a morph target. */
export function lean(geo, bones, rest) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), part = bones.map(({ name }) => ({ Hips: 0, Spine: 0, Spine1: 0, Spine2: 0, Shoulder: 1, Arm: 1, ForeArm: 2, Hip: 3, UpLeg: 3, Leg: 4 })[name.replace(/^(Left|Right)/, '')] ?? -1), e = 0.0015
  for (let i = 0; i < n; i++) { const w = [0, 0, 0, 0, 0]; for (let j = 0; j < 4; j++) { const k = part[I.getComponent(i, j)]; if (k >= 0) w[k] += W.getComponent(i, j) } if (!w.some((v) => v > 0)) continue
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = muscle(x, y, z, w, rest), a = [N.getX(i), N.getY(i), N.getZ(i)], d = [(muscle(x + e, y, z, w, rest) - muscle(x - e, y, z, w, rest)) / e / 2, (muscle(x, y + e, z, w, rest) - muscle(x, y - e, z, w, rest)) / e / 2, (muscle(x, y, z + e, w, rest) - muscle(x, y, z - e, w, rest)) / e / 2], q = d[0] * a[0] + d[1] * a[1] + d[2] * a[2]
    for (let j = 0; j < 3; j++) { pos[i * 3 + j] = a[j] * h; nor[i * 3 + j] = -(d[j] - q * a[j]) * 1.5 } }
  return [pos, nor]
}
