"""Piranti bareng kanggo make-blade-mesh.py lan make-shield-mesh.py: garis pinggir + titik njero -> segitiga."""
import base64
import numpy as np, cv2
from scipy.spatial import Delaunay
from scipy.ndimage import map_coordinates
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def walk(p, step):  # titik saben step ing garis tutup
    out = []; n = len(p)
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]; k = max(1, int(np.ceil(np.hypot(*(b - a)) / step))); out += [a + (b - a) * j / k for j in range(k)]
    return np.array(out)
samp = lambda f, p: map_coordinates(f, [p[:, 1], p[:, 0]], order=1, mode='nearest')
def mesh(al, h, E, dist, pts, eps=1.8, step=22, gap=6):
    """al = topeng wujud, h = kandele, E = kandele pinggir, pts = titik njero. Bali: titik, kandel, segitiga, pasangan pinggir."""
    rim = []; walls = []; base = 0
    for c in cv2.findContours(al, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        if len(c) < 40: continue
        p = cv2.approxPolyDP(c, eps, True)[:, 0].astype(float)
        if len(p) < 3: continue
        p = walk(p, step); rim.append(p); n = len(p); walls += [[base + i, base + (i + 1) % n] for i in range(n)]; base += n
    R = np.concatenate(rim); I = np.concatenate(pts).astype(float); I = I[samp(dist, I) > 5]
    keep = []; cell = {}
    for p in I:  # adohe titik paling sethithik gap piksel
        k = (int(p[0] // gap), int(p[1] // gap))
        if any(np.hypot(*(q - p)) < gap for dx in (-1, 0, 1) for dy in (-1, 0, 1) for q in cell.get((k[0] + dx, k[1] + dy), [])): continue
        cell.setdefault(k, []).append(p); keep.append(p)
    P = np.concatenate([R, np.array(keep)]); tri = Delaunay(P).simplices; big = cv2.dilate(al, np.ones((3, 3), np.uint8)).astype(np.float32); ok = np.ones(len(tri), bool)
    for w in ([1/3, 1/3, 1/3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]): ok &= samp(big, np.tensordot(P[tri], w, axes=([1], [0]))) > 0.4
    tri = tri[ok]; z = samp(h, P); z[:base] = samp(E, R); e1 = P[tri[:, 1]] - P[tri[:, 0]]; e2 = P[tri[:, 2]] - P[tri[:, 0]]; ar = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; tri = tri[np.abs(ar) > 1]; ar = ar[np.abs(ar) > 1]; tri[ar < 0] = tri[ar < 0][:, ::-1]
    return P, z, tri, walls
