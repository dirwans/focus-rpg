/* Piranti kanggo nyusun awak NPC (dienggo npc-<id>.js). Kabeh angka = piksel gambar; y ing tabel ngarep/mburi = y gambar. */
import { kneeLinks } from '../../src/chars/mecha/gear3d.js'
export function kit({ C = 540, N, S, E, W, H, K, A }, { dark, iron }) {
  const down = { A: [C, N], B: [C, N + 100] }, R = { n: 24, crease: 0.5, slab: 0.7 }, sym = (p) => [...p, ...p.slice().reverse().map(([x, y]) => [2 * C - x, y])], L = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]), rel = (rows, y) => typeof rows === 'number' ? rows : rows.map(([a, z]) => [a - y, z])
  const fb = (y, f, r) => ({ front: rel(f, y), rear: rel(r, y) }), at = (x, y, z) => [x - C, N - y, z], tex = (a, b = a) => ({ sd: { ax: [a - 200, b - 200], tex: true } })
  const mid = (slot, bone, y0, y1, poly, f, r, x) => ({ slot, mid: true, bone, a: 'Neck', loft: { ...down, ...R, n: 32, from: y0 - N, to: y1 - N, e: 2.5, wrap: 0.25, poly: sym(poly), ...fb(N, f, r), ...x } })
  const limb = (slot, bone, P, Q, y0, y1, poly, x) => { const b = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' }[bone], k = L(P, Q) / (Q[1] - P[1]), t = (rows) => Array.isArray(rows) ? rows.map(([y, z]) => [(y - P[1]) * k, z]) : rows, { f, r, ...o } = x; return { slot, bone: '*' + bone, b: '*' + b, loft: { A: P, B: Q, ...R, from: (y0 - P[1]) * k, to: (y1 - P[1]) * k, poly, e: 2.5, wrap: 0.3, step: 8, ...(f && { front: t(f), rear: t(r) }), ...o } } }
  const pin = (slot, bone, r, w, p = [0, 0, 0], cap, x) => ({ slot, bone: '*' + bone, at: p, pin: { r, w, art: iron, cap }, ...x })
  const joint = (slot, bone, r, w, cap) => [pin(slot, bone, r * 0.82, w - 6), pin(slot, bone, r, 9, [w, 0, 0], cap), pin(slot, bone, r, 9, [-w, 0, 0], cap)]
  const core = (slot, bone, P, Q, w) => ({ slot, bone: '*' + bone, b: '*' + { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' }[bone], span: L(P, Q), hull: { art: [...dark, dark[1] + 16, 0.2, 0.2], rows: [[0, w, w, w], [L(P, Q), w * 0.9, w * 0.9, w * 0.9]] } })
  const pad = (y0, y1, poly, f, r, x) => ({ slot: 'armor', bone: '*Shoulder', a: '*Arm', loft: { A: S, B: [S[0], S[1] + 100], ...R, n: 28, step: 7, from: y0 - S[1], to: y1 - S[1], e: 2.3, wrap: 0.3, poly, ...fb(S[1], f, r), ...x } })
  const foot = (y0, half, f, r, ax) => ({ slot: 'boots', bone: '*Foot', toe: '*ToeBase', loft: { A, B: [A[0], A[1] + 100], ...R, step: 8, from: y0 - A[1], to: 1387 - A[1], e: 3.2, wrap: 0.2, poly: [[A[0] - 190, y0 - 20], [A[0] + 190, y0 - 20], [A[0] + 190, 1396], [A[0] - 190, 1396]], half: rel(half, A[1]), ...fb(A[1], f, r), ...tex(ax) } })
  const links = (w, r, art) => kneeLinks({ span: L(K, A), w, r, art })
  const head = (y0, y1, poly, f, r, x) => ({ slot: 'helmet', mid: true, bone: 'Head', a: 'Neck', loft: { ...down, ...R, n: 28, step: 6, from: y0 - N, to: y1 - N, e: 2.3, wrap: 0.3, poly: sym(poly), ...fb(N, f, r), ...x } })
  const chest = (x) => ({ slot: 'armor', bone: 'Spine2', a: 'Neck', ...x })
  return { mid, limb, pin, joint, core, pad, foot, links, head, chest, at, tex, L }
}
