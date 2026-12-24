"""Lava Blade entheng: jaring saka lava-read.mjs, werna lan ukiran dijiplak saka model 347 ewu segitiga.
node lava-read.mjs <folder sementara> [cacah segitiga]; python make-lava-blade.py <folder sementara>
-> public/assets/arctron/mecha/weapons/sword/lava55.json, lava55.webp, blood55.webp, lava55-normal.webp. Model Diaochan ora diowahi."""
import base64, json, os, sys
import numpy as np, cv2
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
S = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../../../'; OUT = ROOT + 'public/assets/arctron/mecha/weapons/sword/'; SRC = ROOT + 'godot-diaochan/assets/weapons/lava_blade/Meshy_AI_Lava_Blade_0908005310_texture'
LEN, RES, unit = 1.45, 2048, lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
f = lambda n, t='f4', c=3: np.fromfile(f'{S}/{n}', t).reshape(-1, c)
hp, hn, ht, lv, li = f('p.f32'), f('n.f32'), f('t.f32', c=2), f('lv.f32'), f('li.u32', 'u4').astype(int)
# ngadeg: pucuk y+, landhepe x+, gagang lurus
flip = lambda v: v * [-1, -1, 1]; hp, hn, lv = flip(hp), flip(hn), flip(lv)
wrap = hp[(hp[:, 1] < -56) & (hp[:, 1] > -76) & (hp[:, 0] < hp[:, 0].max() - 22)]; c = wrap.mean(0); d = np.linalg.eigh(np.cov(wrap[:, :2].T))[1][:, 1]; d *= np.sign(d[1]); R = np.array([[d[1], -d[0], 0], [d[0], d[1], 0], [0, 0, 1]])
print('miring gagang', round(float(np.degrees(np.arctan2(d[0], d[1]))), 1), 'tengah gegeman', c.round(1)); k = LEN / np.ptp((hp @ R.T)[:, 1])
hp, lv, hn = (hp - c) @ R.T * k, (lv - c) @ R.T * k, unit(hn @ R.T); print('ukuran meter', np.ptp(hp, 0).round(3), 'y', hp[:, 1].min().round(3), hp[:, 1].max().round(3))
used, li = np.unique(li, return_inverse=True); li = li.reshape(-1, 3); lv = lv[used]
fn = np.cross(lv[li[:, 1]] - lv[li[:, 0]], lv[li[:, 2]] - lv[li[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-10; li, fn = li[ok], fn[ok]; un = unit(fn); n = len(li)
# tetangga saben segitiga
edge = {}
for t, (a, b, e) in enumerate(li):
    for q in ((a, b), (b, e), (e, a)): edge.setdefault((min(q), max(q)), []).append(t)
nb = [[] for _ in range(n)]
for v in edge.values():
    for x in v:
        nb[x] += [y for y in v if y != x]
# arah proyeksi: ngarep/mburi, utawa papat sisih. Segitiga siji-siji melu tanggane
AX = np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], float); score = un @ AX.T; score[:, :2] *= 1.9; cls = score.argmax(1)
for _ in range(4):
    for t in range(n):
        s = [cls[x] for x in nb[t]]
        if s.count(cls[t]) == 0 or (s.count(cls[t]) == 1 and len(s) == 3):
            m = max(set(s), key=s.count) if s else cls[t]
            if un[t] @ AX[m] > 0.25: cls[t] = m
UA = np.array([[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [1, 0, 0], [1, 0, 0]], float); VA = np.cross(AX, UA)
comp = -np.ones(n, int); m = 0
for t in range(n):
    if comp[t] >= 0: continue
    st = [t]; comp[t] = m
    while st:
        x = st.pop()
        for y in nb[x]:
            if comp[y] < 0 and cls[y] == cls[t]: comp[y] = m; st.append(y)
    m += 1
# potongan ditata sakrak-rak
P3 = lv[li]; U = np.einsum('tij,tj->ti', P3, UA[cls]); V = np.einsum('tij,tj->ti', P3, VA[cls]); box = np.array([[U[comp == q].min(), U[comp == q].max(), V[comp == q].min(), V[comp == q].max()] for q in range(m)])
def pack(s, H, pad=5):
    x = y = row = 0; at = np.zeros((m, 2))
    for q in np.argsort(-(box[:, 3] - box[:, 2])):
        w, h = (box[q, 1] - box[q, 0]) * s + pad * 2, (box[q, 3] - box[q, 2]) * s + pad * 2
        if x + w > RES: x = 0; y += row; row = 0
        if w > RES or y + h > H: return None
        at[q] = x + pad, y + pad; x += w; row = max(row, h)
    return at
s = 3000.
while pack(s, 1024) is None: s *= 0.99
at = pack(s, 1024); H = 1024; tu = np.stack([(U - box[comp, 0][:, None]) * s + at[comp, 0][:, None], (V - box[comp, 2][:, None]) * s + at[comp, 1][:, None]], -1); print('segitiga', n, 'potongan', m, 'piksel saben meter', round(s))
# normal alus, nanging lipetan luwih saka 55 derajat tetep landhep
area = np.linalg.norm(fn, axis=1)[:, None]; inc = [[] for _ in range(len(lv))]
for t in range(n):
    for a in li[t]: inc[a].append(t)
ln = np.zeros((n, 3, 3))
for t in range(n):
    for j, a in enumerate(li[t]): q = np.array(inc[a]); q = q[un[q] @ un[t] > 0.57]; ln[t, j] = (un[q] * area[q]).sum(0)
ln = unit(ln)
# saben piksel: titik ing jaring entheng -> segitiga asli paling cedhak
tid = -np.ones((H, RES), int); w1 = np.zeros((H, RES)); w2 = np.zeros((H, RES))
for grow in (3.0, 0.0):  # pinggir potongan dilebokake 3 piksel dhisik, banjur isine sing pas
    for t in range(n):
        a, b, e = tu[t]; x0, y0 = np.maximum(np.floor(tu[t].min(0) - grow).astype(int), 0); x1, y1 = np.minimum(np.ceil(tu[t].max(0) + grow).astype(int) + 1, [RES, H]); det = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0])
        if abs(det) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); p = ((gx - a[0]) * (e[1] - a[1]) - (gy - a[1]) * (e[0] - a[0])) / det; q = ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / det
        hgt = abs(det) / np.array([np.hypot(*(e - b)), np.hypot(*(e - a)), np.hypot(*(b - a))]); g = grow / np.maximum(hgt, 1e-6) + 1e-4; hit = (p > -g[1]) & (q > -g[2]) & (1 - p - q > -g[0]); sub = np.s_[y0:y1, x0:x1]
        if grow: hit &= tid[sub] < 0
        tid[sub] = np.where(hit, t, tid[sub]); w1[sub] = np.where(hit, p, w1[sub]); w2[sub] = np.where(hit, q, w2[sub])
Y, X = np.nonzero(tid >= 0); t = tid[Y, X]; p, q = w1[Y, X][:, None], w2[Y, X][:, None]; pt = P3[t, 0] * (1 - p - q) + P3[t, 1] * p + P3[t, 2] * q; N = unit(ln[t, 0] * (1 - p - q) + ln[t, 1] * p + ln[t, 2] * q)
A, B, C = hp[::3], hp[1::3], hp[2::3]; hf = unit(np.cross(B - A, C - A)); dist, near = cKDTree((A + B + C) / 3).query(pt, k=8, workers=4); best = np.full(len(pt), 9.); bu = np.zeros((len(pt), 3)); bi = near[:, 0].copy()
for j in range(8):
    h = near[:, j]; a, b, e = A[h], B[h] - A[h], C[h] - A[h]; r = pt - a; d00, d01, d11, d20, d21 = [(x * y).sum(1) for x, y in ((b, b), (b, e), (e, e), (r, b), (r, e))]; den = np.maximum(d00 * d11 - d01 * d01, 1e-18); v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    ba = np.clip(np.stack([1 - v - w, v, w], 1), 0, None); ba /= ba.sum(1, keepdims=True); gap = np.linalg.norm(a * ba[:, :1] + B[h] * ba[:, 1:2] + C[h] * ba[:, 2:] - pt, axis=1) + 0.02 * ((hf[h] * un[t]).sum(1) < 0); go = gap < best; best[go], bu[go], bi[go] = gap[go], ba[go], h[go]
print('selisih karo asline mm: rata2', round(best.mean() * 1000, 2), 'p99', round(np.percentile(best, 99) * 1000, 2))
uv = sum(ht[bi * 3 + j] * bu[:, j:j + 1] for j in range(3)); tex = cv2.imread(SRC + '.png').astype(np.float32); th, tw = tex.shape[:2]; at2 = [((1 - uv[:, 1]) * th - 0.5) % th, (uv[:, 0] * tw - 0.5) % tw]; col = np.stack([map_coordinates(tex[..., q], at2, order=1, mode='wrap') for q in range(3)], 1)
nh = unit(sum(hn[bi * 3 + j] * bu[:, j:j + 1] for j in range(3))); T = UA[cls[t]] - (UA[cls[t]] * N).sum(1, keepdims=True) * N; Bt = VA[cls[t]] - (VA[cls[t]] * N).sum(1, keepdims=True) * N; mx = np.maximum(np.linalg.norm(T, axis=1), np.linalg.norm(Bt, axis=1))[:, None]; T, Bt = T / mx, Bt / mx
g = [(T * T).sum(1), (T * Bt).sum(1), (Bt * Bt).sum(1), (nh * T).sum(1), (nh * Bt).sum(1)]; den = np.maximum(g[0] * g[2] - g[1] ** 2, 1e-3); nm = unit(np.stack([(g[2] * g[3] - g[1] * g[4]) / den, (g[0] * g[4] - g[1] * g[3]) / den, np.maximum((nh * N).sum(1), 0.15)], 1))
def sheet(v, bg):
    o = np.full((H, RES, 3), bg, np.float32); o[Y, X] = v; miss = tid < 0
    for _ in range(6): bl = cv2.dilate(o * ~miss[..., None], np.ones((3, 3))); nw = miss & (cv2.dilate((~miss).astype('u1'), np.ones((3, 3), 'u1')) > 0); o[nw] = bl[nw]; miss &= ~nw
    return np.clip(o, 0, 255).astype('u1')
L = sheet(col, (16, 14, 20)); lab = L.astype(np.float32) / 255; b_, g_, r_ = lab[..., 0], lab[..., 1], lab[..., 2]
# Blood: panas (kuning-oranye) dadi abang getih, sing adhem dadi ireng
heat = np.clip((r_ - b_ - 0.14) / 0.34, 0, 1); lum = 0.3 * r_ + 0.6 * g_ + 0.1 * b_; hot = np.clip((g_ - 0.3) / 0.5, 0, 1) * heat; blood = np.stack([lum * 0.22 * (1 - heat) + 0.035 * heat + 0.05 * hot, lum * 0.20 * (1 - heat) + 0.012 * heat + 0.05 * hot, lum * 0.27 * (1 - heat) + (0.05 + 0.62 * r_ ** 1.4) * heat + 0.2 * hot], -1)
W = lambda nme, im, ql: cv2.imwrite(OUT + nme, im, [cv2.IMWRITE_WEBP_QUALITY, ql]); W('lava55.webp', L, 88); W('blood55.webp', np.clip(blood * 255, 0, 255).astype('u1'), 90); nimg = sheet((nm * 0.5 + 0.5)[:, ::-1] * 255, (255, 128, 128)); W('lava55-normal.webp', cv2.resize(nimg, (RES // 2, H // 2), interpolation=cv2.INTER_AREA), 90)
# gegeman dilangsingake ben pas karo tangan
def slim(p): y = p[..., 1]; k = 1 - 0.3 * np.clip((y + 0.085) / 0.03, 0, 1) * np.clip((0.085 - y) / 0.03, 0, 1) * (np.abs(p[..., 0]) < 0.055); o = p.copy(); o[..., 0] *= k; o[..., 2] *= k; return o
flat = np.c_[slim(P3).reshape(-1, 3), ln.reshape(-1, 3), tu.reshape(-1, 2) / [RES, H]]; pk = np.c_[np.round(flat[:, :3] * 16000), np.round(flat[:, 3:6] * 32000), np.round(flat[:, 6:] * 32000)].astype('<i2'); uq, ix = np.unique(pk, axis=0, return_inverse=True); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
json.dump(dict(v=b64(uq), i=b64(ix.reshape(-1).astype('<u2')), tris=n), open(OUT + 'lava55.json', 'w')); print('titik', len(uq), {q: os.path.getsize(OUT + q) // 1024 for q in ('lava55.json', 'lava55.webp', 'blood55.webp', 'lava55-normal.webp')}, 'KB')
cv2.imwrite(S + '/sheet.png', np.concatenate([L, (blood * 255).clip(0, 255).astype('u1'), nimg])[::2, ::2])
