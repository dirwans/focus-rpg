/* DONYA — tabrakan & golek dalan, kanggo peta apa wae (kutha, Lumora). Mung itungan, ora nggambar: iso dites neng node, mengko iso dienggo server.
 * Peta diwakili "jarak bebas" (clear): positif = iso dipijak, negatif = njero alangan. */
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  /** Jarak menyang kothak [x tengah, z tengah, separo amba, separo jero]. */
  const box = (r, x, z) => { const a = Math.abs(x - r[0]) - r[2], b = Math.abs(z - r[1]) - r[3]; return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };

  /** solid = [[x, z, radius]], rects = kothak, field(x, z) = jarak liyane (pinggir peta, banyu) sing diitung sepisan neng kothak-kothak G. */
  function make({ X0, X1, Z0, Z1, BODY, solid = [], rects = [], field }) {
    const G = 64, OX = X0 - 256, OZ = Z0 - 256, NX = Math.ceil((X1 + 256 - OX) / G) + 1, NZ = Math.ceil((Z1 + 256 - OZ) / G) + 1, F = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) F[j * NX + i] = field(OX + i * G, OZ + j * G);
    const grid = (x, z) => { const u = clamp((x - OX) / G, 0, NX - 1.001), v = clamp((z - OZ) / G, 0, NZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * NX + i; return (F[o] * (1 - a) + F[o + 1] * a) * (1 - b) + (F[o + NX] * (1 - a) + F[o + NX + 1] * a) * b; };
    // laci: mung alangan sing cedhak sing dipriksa
    const BIN = 800, bins = new Map(), key = (i, j) => i * 1000 + j, put = (x0, x1, z0, z1, o) => { for (let i = Math.floor((x0 - 400) / BIN); i <= Math.floor((x1 + 400) / BIN); i++) for (let j = Math.floor((z0 - 400) / BIN); j <= Math.floor((z1 + 400) / BIN); j++) { const k = key(i, j); (bins.get(k) || bins.set(k, []).get(k)).push(o); } };
    for (const s of solid) put(s[0] - s[2], s[0] + s[2], s[1] - s[2], s[1] + s[2], s); for (const r of rects) put(r[0] - r[2], r[0] + r[2], r[1] - r[3], r[1] + r[3], r);
    function clear(x, z) { let d = grid(x, z); for (const s of bins.get(key(Math.floor(x / BIN), Math.floor(z / BIN))) || []) d = Math.min(d, s.length === 3 ? hyp(x - s[0], z - s[1]) - s[2] : box(s, x, z)); return d; }
    /** Didorong metu saka alangan, dadi awak mlipir alus ora macet. */
    function push(x, z, r = BODY) {
      for (let k = 0; k < 6; k++) { const c = clear(x, z); if (c >= r) break; const e = 6, gx = clear(x + e, z) - clear(x - e, z), gz = clear(x, z + e) - clear(x, z - e), l = hyp(gx, gz); if (l < 1e-6) break; const m = Math.min(r - c, 60); x += gx / l * m; z += gz / l * m; }
      return [x, z];
    }
    /* A* neng kothak Q, banjur dalane dilempengake */
    const Q = 125, QX = Math.round((X1 - X0) / Q) + 1, QZ = Math.round((Z1 - Z0) / Q) + 1, OPEN = new Uint8Array(QX * QZ);
    for (let j = 0; j < QZ; j++) for (let i = 0; i < QX; i++) OPEN[j * QX + i] = clear(X0 + i * Q, Z0 + j * Q) >= BODY + 6 ? 1 : 0;
    const see = (a, b) => { const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 45); for (let i = 0; i <= n; i++) if (clear(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < BODY - 6) return false; return true; };
    const nearOpen = (x, z) => { const ci = clamp(Math.round((x - X0) / Q), 0, QX - 1), cj = clamp(Math.round((z - Z0) / Q), 0, QZ - 1); for (let r = 0; r < 24; r++) { let b = -1, bd = 1e9; for (let j = Math.max(0, cj - r); j <= Math.min(QZ - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(QX - 1, ci + r); i++) if ((r === 0 || Math.max(Math.abs(i - ci), Math.abs(j - cj)) === r) && OPEN[j * QX + i]) { const d = hyp(X0 + i * Q - x, Z0 + j * Q - z); if (d < bd) { bd = d; b = j * QX + i; } } if (b >= 0) return b; } return -1; };
    /** Bali: dhaptar titik [x, z] menyang tujuan. Tujuan sing ora iso dipijak diganti titik paling cedhak. */
    function route(x, z, tx, tz) {
      [tx, tz] = push(clamp(tx, X0, X1), clamp(tz, Z0, Z1), BODY + 4); const good = clear(tx, tz) >= BODY - 6; if (good && see([x, z], [tx, tz])) return [[tx, tz]];
      const s = nearOpen(x, z), g = nearOpen(tx, tz); if (s < 0 || g < 0) return []; const gi = g % QX, gj = g / QX | 0, N = QX * QZ, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), H = (n) => { const a = Math.abs(n % QX - gi), b = Math.abs((n / QX | 0) - gj); return Math.max(a, b) + 0.414 * Math.min(a, b); };
      const heap = [], up = (n, f) => { let i = heap.push([f, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t[1]; };
      let best = s, bh = H(s); cost[s] = 0; up(s, bh);
      while (heap.length) { const n = pop(); if (done[n]) continue; done[n] = 1; const h = H(n); if (h < bh) { bh = h; best = n; } if (n === g) break; const i = n % QX, j = n / QX | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= QX || v >= QZ) continue; const m = v * QX + u; if (!OPEN[m] || done[m] || (a && b && !(OPEN[j * QX + u] && OPEN[v * QX + i]))) continue; const c = cost[n] + (a && b ? 1.414 : 1); if (c < cost[m]) { cost[m] = c; from[m] = n; up(m, c + H(m)); } } }
      const P = []; for (let n = best; n >= 0; n = from[n]) P.push([X0 + (n % QX) * Q, Z0 + (n / QX | 0) * Q]); P.reverse(); if (best === g && good) P.push([tx, tz]);
      const out = []; let a = [x, z]; for (let i = 0; i < P.length;) { let j = Math.min(P.length - 1, i + 28); while (j > i && !see(a, P[j])) j--; out.push(a = P[j]); i = j + 1; } return out;
    }
    return { clear, push, route };
  }
  root.ArcadeNav = { make, box };
})(typeof window !== 'undefined' ? window : globalThis);
