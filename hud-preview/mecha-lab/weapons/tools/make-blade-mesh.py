"""Pedhang lan kapak 3D: wates njaba dijupuk saka gambar lurus (make-gun-art.py), kandele diukir manut adohe saka pinggir.
python make-blade-mesh.py [awalan jeneng]  ->  public/assets/arctron/mecha/weapons/<sword|axe>/<jeneng>.json (sisih ngarep wae, mburine dikacakake blades.js)
Satuan piksel gambar. zone = kothak [x0,y0,x1,y1, T setengah kandel, B ambane miringan, E kandele pinggir]; plate = [poligon, mundhak]; gem = [x,y,rx,ry, dhasar, cembung]."""
import json, os, re, sys
import numpy as np, cv2
from scipy.ndimage import gaussian_filter
from meshlib import b64, walk, samp, mesh
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../public/assets/arctron/mecha/weapons/')
A = 9999
D = {
 'sword1a': dict(len=1.3, grip=[300, 264], edge=1, cut=[0, 415], zone=[[0, 0, A, A, 15, 42, 0], [415, 0, 640, A, 30, 24, 9]],
   shaft=[[14, 2], [60, 30], [98, 50], [130, 40], [152, 32], [160, 27], [283, 27], [288, 31], [304, 31], [309, 27], [400, 27], [408, 36], [430, 40], [470, 34]],
   plate=[[[[600, 235], [690, 205], [780, 222], [1390, 228], [1500, 262], [1390, 300], [780, 304], [690, 318], [600, 290]], 6]], gem=[[533, 262, 62, 40, 34, 16], [545, 60, 25, 33, 24, 9], [522, 165, 21, 28, 26, 9], [530, 350, 21, 28, 26, 9], [550, 448, 24, 28, 24, 9]]),
 'sword1b': dict(len=1.28, grip=[270, 222], edge=1, cut=[0, 400], zone=[[0, 0, A, A, 15, 40, 0], [400, 0, 640, A, 28, 24, 9]],
   shaft=[[20, 2], [62, 46], [80, 46], [118, 32], [130, 27], [380, 27], [388, 34], [410, 34], [440, 30], [480, 26]],
   plate=[[[[610, 192], [1000, 196], [1420, 200], [1480, 222], [1420, 262], [1000, 262], [610, 252]], 5]], gem=[[506, 215, 38, 40, 32, 16], [590, 222, 28, 20, 28, 9], [428, 270, 14, 18, 18, 8]]),
 'sword1c': dict(len=1.22, grip=[285, 198], edge=-1, cut=[185, 385], zone=[[0, 0, A, A, 15, 46, 0], [0, 0, 200, A, 22, 22, 8], [380, 0, 600, A, 28, 24, 9]],
   shaft=[[165, 20], [195, 34], [215, 27], [355, 27], [365, 36], [395, 36], [420, 26]],
   plate=[[[[545, 180], [700, 205], [900, 205], [1070, 100], [1200, 80], [1380, 95], [1470, 150], [1240, 188], [1080, 228], [940, 255], [700, 262], [560, 220]], -5]], gem=[[456, 190, 32, 32, 30, 14], [115, 160, 24, 28, 20, 8]]),
 'sword1d': dict(len=1.36, grip=[260, 160], edge=-1, cut=[0, 372], zone=[[0, 0, A, A, 15, 40, 0], [372, 0, 640, A, 26, 22, 8]],
   shaft=[[12, 2], [52, 36], [80, 34], [108, 24], [115, 29], [145, 29], [152, 26], [350, 26], [358, 31], [390, 31], [420, 24]],
   plate=[[[[640, 146], [900, 146], [1300, 156], [1480, 176], [1300, 176], [900, 168], [640, 166]], 4]], gem=[[470, 150, 34, 30, 28, 14]]),
 'sword32': dict(len=1.3, grip=[258, 282], edge=1, cut=[0, 400], zone=[[0, 0, A, A, 15, 46, 0], [400, 0, 660, A, 26, 20, 7]],
   shaft=[[12, 18], [30, 36], [70, 54], [100, 57], [128, 46], [140, 52], [165, 38], [190, 28], [380, 28], [392, 36], [420, 42], [470, 30]], fat=[190, 380, 0.75],
   plate=[[[[650, 250], [790, 250], [990, 230], [1110, 222], [1060, 268], [930, 312], [800, 298], [650, 300]], 5]], gem=[[530, 272, 66, 66, 32, 0], [530, 272, 50, 50, 36, 20]]),
 'sword55': dict(len=1.5, grip=[225, 250], edge=-1, cut=[0, 312], zone=[[0, 0, A, A, 14, 34, 0], [312, 0, 560, A, 26, 22, 8]],
   shaft=[[12, 3], [50, 12], [78, 26], [110, 30], [135, 24], [160, 20], [300, 20], [308, 30], [330, 32], [360, 24]],
   plate=[], gem=[[402, 250, 44, 44, 30, 0], [402, 250, 26, 26, 36, 14]]),
 'axe32': dict(len=1.22, grip=[285, None], edge=1, cut=[0, 700], zone=[[0, 0, A, A, 26, 60, 0], [740, 200, 1060, 480, 34, 26, 8], [830, 440, 1000, 560, 30, 26, 7]],
   shaft=[[12, 2], [70, 32], [110, 50], [140, 38], [200, 34], [215, 27], [345, 27], [450, 28], [462, 36], [490, 36], [500, 29], [615, 29], [625, 40], [715, 40], [730, 34], [800, 34], [850, 30]], fat=[215, 345, 0.9],
   plate=[], gem=[[915, 322, 76, 76, 40, 0], [915, 322, 56, 56, 46, 0], [915, 322, 34, 34, 48, 18], [903, 533, 20, 22, 34, 10]]),
 'axe42': dict(len=1.22, grip=[285, None], edge=1, cut=[0, 690], zone=[[0, 0, A, A, 26, 60, 0], [740, 160, 1040, 420, 34, 26, 8]],
   shaft=[[12, 2], [70, 28], [110, 46], [140, 40], [200, 36], [215, 25], [345, 25], [600, 26], [632, 36], [690, 36], [705, 30], [800, 32], [850, 28]],
   plate=[], gem=[[910, 246, 74, 74, 40, 0], [910, 246, 48, 48, 46, 0], [910, 246, 30, 30, 48, 18]]),
 'axe55': dict(len=1.26, grip=[290, None], edge=1, cut=[200, 700], zone=[[0, 0, A, A, 28, 60, 0], [0, 0, 240, A, 24, 24, 6], [760, 120, 1000, 400, 34, 26, 8]],
   shaft=[[60, 18], [160, 26], [215, 27], [365, 27], [485, 27], [492, 36], [540, 36], [550, 27], [690, 27], [700, 34], [800, 34], [850, 28]],
   plate=[[[[690, 500], [840, 480], [945, 470], [1070, 455], [1080, 505], [950, 545], [690, 545]], 5]], gem=[[880, 210, 70, 70, 40, 0], [880, 210, 44, 44, 46, 0], [880, 210, 28, 28, 48, 18]]),
}
for name, G in D.items():
    if len(sys.argv) > 1 and not name.startswith(sys.argv[1]): continue
    KIND = re.sub(r'\d.*', '', name); OUT = ART + KIND + '/' + name + '.json'; im = cv2.imread(ART + KIND + '/' + name + '.webp', -1); H, W = im.shape[:2]; al = (cv2.GaussianBlur(im[:, :, 3], (0, 0), 3) > 120).astype(np.uint8)
    x0, x1 = G['cut']; full = al.copy(); mids = [(x, np.nonzero(full[:, x])[0]) for x in (range(230, 531, 10) if name[:3] == 'axe' else range(x0 + 60, x1 - 40, 20))]; mids = np.array([[x, (m.min() + m.max()) / 2] for x, m in mids if len(m)]); slope = np.polyfit(mids[:, 0], mids[:, 1], 1)
    if G['grip'][1] is None: G['grip'][1] = float(np.polyval(slope, G['grip'][0]))
    for x in range(x0, x1):  # gagange wae sing dibusak, landhepe kapak sing ngliwati ora
        y = np.polyval(slope, x) if name[:3] == 'axe' else 0; k = 62 if name[:3] == 'axe' else A; al[max(0, int(y - k)):int(y + k), x] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(al)
    for i in range(1, n):
        if st[i, 4] < 900: al[lab == i] = 0
    pad = cv2.copyMakeBorder(al, 1, 1, 1, 1, cv2.BORDER_CONSTANT); dist = cv2.distanceTransform(pad, cv2.DIST_L2, 5)[1:-1, 1:-1]
    F = [np.zeros((H, W), np.float32) for _ in range(3)]
    for z in G['zone']:
        for f, v in zip(F, z[4:]): f[z[1]:z[3], z[0]:z[2]] = v
    T, B, E = [gaussian_filter(f, 14) for f in F]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    h = np.minimum(E + T * np.clip(dist / np.maximum(B, 1), 0, 1), np.maximum(T, E)); pts = []
    for poly, up in G['plate']:
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(poly)], 1); h += up * m.astype(np.float32); c = np.float32(poly); mid = c.mean(0)
        for r in (3, -3): d = c - mid; pts.append(walk(c + d / np.hypot(*d.T)[:, None] * r, 34))
    for cx, cy, rx, ry, base, dome in G['gem']:
        q = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2; h = np.where(q < 1, np.maximum(h, base + dome * np.sqrt(np.clip(1 - q, 0, 1))), h); k = 20 if rx > 34 else 12
        for s in (1.05, 0.97) + ((0.75, 0.4, 0) if dome else ()):
            a = np.arange(k if s else 1) * 2 * np.pi / k; pts.append(np.c_[cx + rx * s * np.cos(a), cy + ry * s * np.sin(a)])
    lv = (dist >= B).astype(np.uint8)  # wates miringan karo sisih rata
    for c in cv2.findContours(lv, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        if len(c) > 30: pts.append(walk(cv2.approxPolyDP(c, 2.5, True)[:, 0].astype(float), 30))
    ridge = (dist > 5) & (dist < B) & (dist >= cv2.dilate(dist, np.ones((9, 9))) - 0.4); ys, xs = np.nonzero(ridge); pts.append(np.c_[xs, ys][::5])  # gigir ing bagean lancip
    gx, gy = np.meshgrid(np.arange(20, W, 46), np.arange(20, H, 46)); pts.append(np.c_[gx.ravel(), gy.ravel()])
    P, z, tri, walls = mesh(al, h, E, dist, pts)
    out = dict(size=[W, H], len=G['len'], grip=[round(v, 1) for v in G['grip']], edge=G['edge'], tilt=round(float(slope[0]), 4) if name[:3] == 'axe' else 0, shaft=G['shaft'], fat=G.get('fat'), v=b64(np.round(np.c_[P, z] * 8).astype('<i2')), i=b64(tri.astype('<u2')), w=b64(np.array(walls, '<u2')))
    json.dump(out, open(OUT, 'w')); print(name, 'segitiga', len(tri) * 2 + len(walls) * 2, 'KB', os.path.getsize(OUT) // 1024, 'miring gagang', round(float(np.degrees(np.arctan(slope[0]))), 1), 'gagang y', round(float(np.polyval(slope, G['grip'][0]))), 'setengah kandel', [round(float((len(np.nonzero(full[:, x])[0])) / 2)) for x in (int(G['grip'][0]) - 40, int(G['grip'][0]) + 40)])
