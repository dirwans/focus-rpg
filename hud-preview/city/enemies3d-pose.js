// hud-preview/city/enemies3d-pose.js
const U = 2.26 / 680 // meter per piksel field
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }
const ONE = new Set(['al', 'sq', 'sx'])
const ARMS = new Set(['lx', 'ly', 'lh', 'lk', 'lz', 'rx', 'ry', 'rh', 'rk', 'rz']) // boss: kosong = posisi istirahat, bukan 0

/** Nama pose yang dibaca satu modul. Panggil sekali saat memuat, bukan tiap frame. */
export function poseNames(M) {
  const names = new Set()
  for (const m of M.motionList()) for (const f of [0, 5, 20]) for (const n in M.evaluate(m.key, f)) names.add(n)
  return [...names]
}

/** Pose field -> pose untuk poseBones. Hasilnya objek baru; f tidak disentuh. */
export function fieldPose(f, M, names) {
  const p = {}, src = f.e.pose, clip = f.e.clip
  for (const n of names) if (!(f.k === 'boss' && ARMS.has(n))) p[n] = ONE.has(n) ? 1 : 0
  Object.assign(p, src)
  if (f.k === 'puff') p.hi = clamp(p.hi, -46, 46)
  if (f.k === 'imp' && clip === 'atk' && M.pounce) M.pounce(p, f.e.t, f.culprit ? M.SLAM : M.POUNCE)
  if (f.k === 'boss') {
    const mv = f.mv, t = mv?.t || 0, n = mv?.n, len = window.ArcadeBehemoth.MOVES[n]?.len || 0
    const strike = ['sweep', 'hook', 'shake'].includes(n)
    p.walk = clamp(Math.abs(f.v || 0) / 3, 0, 1)
    p.glow = f.gl || 0
    p.swing = strike ? smooth(clamp(Math.min(t / 18, (len - t) / 24), 0, 1)) : 0
    p.hooking = n === 'hook' ? 1 : n === 'shake' ? 2 : 0
    p.turn = n === 'turn' ? (t < 26 ? 90 : -18) * (p.yw || 0) : 0 // gambarnya dicermin di tick 26
    p.beam = 0 // tahap 1: sinar tetap digambar field
  }
  return p
}
