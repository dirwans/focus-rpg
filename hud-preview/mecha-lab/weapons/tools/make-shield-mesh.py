"""Tameng 3D: pecahan ing gambar lurus (make-gun-art.py) nyembul ing dhuwur plat peteng, banjur dilengkungake.
python make-shield-mesh.py [jeneng]  ->  public/assets/arctron/mecha/weapons/shield/<jeneng>.json. Kabeh piksel gambar."""
import json, os, sys
import numpy as np, cv2
from scipy.ndimage import gaussian_filter
from meshlib import b64, walk, samp, mesh
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../public/assets/arctron/mecha/weapons/shield/')
# wide = ambane meter, at = titik ing buri gegeman, close = bolongan sing ditutup plat, bow = lengkungane, gem = [x,y,rx,ry, dhasar, cembung], trim = pinggir putih sing dibuwang
D = {'shield1': dict(wide=0.74, at=[555, 500], close=30, bow=110, trim=15, T=20, gem=[[555, 528, 72, 80, 40, 0], [555, 528, 58, 66, 42, 26]]),
     'shield10': dict(wide=0.98, at=[745, 400], close=120, bow=150, trim=0, T=28, gem=[[745, 347, 58, 58, 44, 0], [745, 347, 44, 48, 46, 26], [452, 355, 46, 46, 36, 0], [452, 355, 22, 26, 38, 14], [1040, 350, 46, 46, 36, 0], [1040, 350, 22, 26, 38, 14], [748, 690, 66, 170, 36, 28]]),
     'shield32': dict(wide=0.96, at=[562, 470], close=130, bow=170, trim=0, T=28, gem=[[562, 485, 60, 130, 38, 30]]),
     'shield42': dict(wide=0.86, at=[545, 510], close=120, bow=130, trim=0, T=30, gem=[[545, 510, 88, 88, 30, 0], [545, 505, 60, 60, 34, 16]]),
     'shield55': dict(wide=0.68, at=[422, 440], close=130, bow=120, trim=0, T=30, gem=[[425, 292, 70, 76, 38, 0], [425, 292, 52, 58, 42, 28], [428, 510, 22, 130, 32, 12]])}
for name, G in D.items():
    if len(sys.argv) > 1 and name != sys.argv[1]: continue
    im = cv2.imread(DIR + name + '.webp', -1); a = im[:, :, 3]; H, W = a.shape
    if G['trim']:  # pinggir putih gambar asline
        a = cv2.erode((a > 120).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (G['trim'] * 2 + 1,) * 2)); im[:, :, 3] = a
    pc = (cv2.GaussianBlur(a, (0, 0), 3) > 120).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(pc)
    for i in range(1, n):
        if st[i, 4] < 700: pc[lab == i] = 0
    k = G['close']; pad = cv2.copyMakeBorder(pc, k, k, k, k, cv2.BORDER_CONSTANT); al = cv2.morphologyEx(pad, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    ff = al.copy(); m = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8); cv2.floodFill(ff, m, (0, 0), 1); al = (al | (1 - ff))[k:-k, k:-k].copy()  # bolongan njero ditutup kabeh
    n, lab, st, _ = cv2.connectedComponentsWithStats(al); al = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8)
    dt = lambda q: cv2.distanceTransform(cv2.copyMakeBorder(q, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1]
    dist, dp = dt(al), dt(pc); T = G['T']; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    h = 6 + np.where(pc > 0, np.minimum(8 + dp * 0.9, T), 0); pts = []
    for cx, cy, rx, ry, base, dome in G['gem']:
        q = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2; h = np.where(q < 1, np.maximum(h, base + dome * np.sqrt(np.clip(1 - q, 0, 1))), h); c = 16
        for s in (1.05, 0.96) + ((0.7, 0.35, 0) if dome else ()):
            t = np.arange(c if s else 1) * 2 * np.pi / c; pts.append(np.c_[cx + rx * s * np.cos(t), cy + ry * s * np.sin(t)])
    for lo in (0, 1):  # sikil lan pucuk miringan saben pecahan
        q = pc if not lo else (dp > (T - 8) / 0.9).astype(np.uint8); q = cv2.dilate(q, np.ones((5, 5), np.uint8)) if not lo else q
        for c in cv2.findContours(q, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
            if len(c) < 50: continue
            p = cv2.approxPolyDP(c, 3.5, True)[:, 0].astype(float); p = walk(p, 60); pts.append(p)
    ring = cv2.erode(pc, np.ones((5, 5), np.uint8))
    for c in cv2.findContours(ring, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        if len(c) > 50: pts.append(walk(cv2.approxPolyDP(c, 3.5, True)[:, 0].astype(float), 60))
    ridge = (dp > 6) & (dp < 24) & (dp >= cv2.dilate(dp, np.ones((9, 9))) - 0.4); ys, xs = np.nonzero(ridge); pts.append(np.c_[xs, ys][::25])
    gx, gy = np.meshgrid(np.arange(30, W, 90), np.arange(30, H, 90)); pts.append(np.c_[gx.ravel(), gy.ravel()])
    P, z, tri, walls = mesh(al, h, np.full((H, W), 6, np.float32), dist, pts, eps=3, step=45, gap=5); u = G['wide'] / W
    z0 = -G['bow'] * ((P[:, 0] - G['at'][0]) / (W / 2)) ** 2 - G['bow'] * 0.35 * ((P[:, 1] - G['at'][1]) / (H / 2)) ** 2
    if G['trim']: cv2.imwrite(DIR + name + '-trim.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 92]); os.replace(DIR + name + '-trim.webp', DIR + name + '.webp'); print('  pinggir putih dibuwang; baleni make-gun-art.py sadurunge mbaleni skrip iki')
    json.dump(dict(size=[W, H], u=u, at=G['at'], v=b64(np.round(np.c_[P, z + z0, z0 - 8] * 8).astype('<i2')), i=b64(tri.astype('<u2')), w=b64(np.array(walls, '<u2'))), open(DIR + name + '.json', 'w'))
    print(name, 'segitiga', len(tri) * 2 + len(walls) * 2, 'KB', os.path.getsize(DIR + name + '.json') // 1024)
