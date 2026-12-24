"""Gambar NPC Arctron: lembar Flow (ngarep | samping | mburi) -> tekstur telung sisih.
Kabeh NPC formate padha: kanvas 1500 x 1404, sol ing y 1387, tengah awak ing x 540; samping madhep nengen, pinggir kiwane ing x 200; mburi dibalik (sisih kiwa gambar = tangan tengen, padha karo ngarep).
Cara: python hud-preview/mecha-lab/make-npc-art.py craft-master 1250"""
import sys, os
import numpy as np, cv2
from PIL import Image, ImageFilter
from scipy import ndimage as nd
# lengen nutupi awak ing gambar samping: salinan kapindho (geser 560 px nengen) lengene dibusak, dienggo awak
ARM = {'craft-master': [(318, 318), (440, 288), (520, 300), (585, 350), (612, 470), (600, 640), (600, 760), (655, 980), (650, 1130), (580, 1168), (480, 1160), (455, 960), (330, 720), (318, 560)],
       'guild-manager': [(250, 130), (330, 110), (345, 25), (425, 25), (440, 110), (500, 200), (505, 350), (470, 450), (530, 700), (540, 875), (420, 875), (330, 640), (300, 450), (255, 360)],
       'premium-shop': [(425, 260), (500, 245), (560, 300), (560, 500), (545, 560), (570, 740), (620, 840), (590, 880), (520, 870), (490, 740), (425, 520), (435, 440)],
       'weapon-master': [(284, 380), (330, 346), (440, 346), (490, 390), (507, 545), (472, 640), (455, 735), (505, 860), (522, 940), (562, 1040), (552, 1112), (425, 1112), (395, 965), (296, 890), (280, 760), (308, 660), (315, 560), (284, 545)],
       'enchantment-master': [(306, 240), (350, 222), (460, 222), (508, 290), (508, 400), (465, 420), (455, 580), (485, 780), (545, 880), (520, 938), (440, 935), (395, 800), (340, 700), (336, 500), (345, 410), (310, 400)],
       'warehouse-keeper': [(278, 215), (310, 176), (420, 176), (465, 260), (465, 350), (410, 400), (405, 480), (385, 545), (432, 740), (475, 830), (470, 960), (345, 960), (330, 810), (285, 700), (268, 520), (285, 400)],
       'auction-manager': [(236, 380), (250, 290), (320, 235), (328, 170), (355, 170), (365, 225), (415, 245), (452, 355), (400, 440), (395, 580), (440, 740), (485, 830), (470, 910), (370, 910), (345, 790), (290, 660), (288, 540), (300, 435)],
       'eminence-qm': [(256, 170), (275, 142), (412, 142), (430, 270), (396, 400), (396, 460), (455, 690), (495, 780), (480, 862), (372, 862), (350, 720), (276, 560), (272, 480), (295, 440), (285, 300), (256, 270)],
       'armor-master': [(210, 430), (225, 300), (295, 140), (505, 140), (560, 225), (600, 335), (565, 425), (490, 425), (445, 480), (460, 530), (505, 600), (520, 740), (548, 860), (560, 955), (480, 945), (390, 840), (370, 765), (320, 700), (290, 570), (285, 480), (300, 425), (250, 435)],
       'potion-merchant': [(385, 330), (535, 330), (545, 425), (505, 440), (505, 620), (512, 890), (548, 960), (545, 1060), (520, 1095), (440, 1095), (410, 980), (418, 890), (395, 700), (395, 610)],
       'mining-supplier': [(396, 500), (415, 415), (480, 362), (560, 350), (645, 385), (685, 480), (675, 570), (625, 660), (605, 740), (628, 900), (640, 1010), (648, 1120), (625, 1238), (525, 1238), (485, 1080), (450, 1010), (420, 780), (435, 700), (445, 640), (405, 580)],
       'quest-manager': [(295, 330), (400, 330), (400, 480), (350, 560), (400, 780), (445, 850), (440, 940), (350, 940), (320, 780), (280, 600)]}
TILE = {'armor-master': (600, 310, 38, 90, 1404), 'potion-merchant': (462, 1245, 45, 35, 1404), 'mining-supplier': (500, 262, 100, 70, 1404), 'weapon-master': (570, 500, 60, 50, 1404), 'enchantment-master': (530, 320, 50, 30, 1404), 'warehouse-keeper': (470, 200, 60, 50, 1404), 'auction-manager': (480, 380, 50, 30, 1404), 'eminence-qm': (320, 900, 70, 60, 1404), 'craft-master': (628, 385, 62, 70, 730), 'guild-manager': (340, 900, 90, 90, 1404), 'premium-shop': (540, 885, 40, 35, 1404), 'quest-manager': (430, 420, 40, 25, 600)}
PALE = {'premium-shop', 'eminence-qm', 'potion-merchant', 'mining-supplier'}  # awak putih: mung putih sing nyambung karo pinggir gambar sing dianggep latar  # cuwilan cat abang sing resik kanggo nutup bolongane
MOVE = {'weapon-master': -25}  # geseran gambar ngarep ben tengah awak pas ing x 540
SAME = {'weapon-master'}  # telung gambar siji skala (antena ora ketok saka mburi)
QWEN = {'weapon-master', 'enchantment-master', 'warehouse-keeper', 'auction-manager', 'eminence-qm'}  # geger ora dibalik: cap ing sikil tengen, dadi sisih kiwa sing resik dicerminke
FLOW2K = {'armor-master', 'potion-merchant', 'mining-supplier'}  # lembar Flow 2K: pinggire dikerok luwih jero, ora ana cap
WIDE = {'mining-supplier': (2000, 760)}  # awak amba banget: kanvas luwih amba, salinan samping digeser luwih adoh
name, tall = sys.argv[1], int(sys.argv[2]); H, SOLE, C = 1404, 1387, 540; W, MOVE2 = WIDE.get(name, (1500, 560)); BIG = name in QWEN or name in FLOW2K
out = 'public/assets/arctron/mecha/npc/'; os.makedirs(out, exist_ok=True)
im = Image.open(f'ref/Arctron/NPC Arctron Char/{name}.jpg').convert('RGB'); a = np.asarray(im).astype(int).copy()
if name in QWEN: a[1260:, 2330:] = 255  # cap Qwen
white = (a.min(2) > (244 if name in PALE else 232)); lab, _ = nd.label(white); size = np.bincount(lab.ravel()); size[0] = 0; bg = size[lab] > 18 if name not in PALE else np.isin(lab, np.setdiff1d(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])), [0]))  # putih = latar; bolongan cilik sing putih uga metu
if name in PALE and name in QWEN: l2, _ = nd.label(a.min(2) > 248); z2 = np.bincount(l2.ravel()); z2[0] = 0; bg |= z2[l2] > 150
fig = nd.binary_opening(~bg, iterations=1); lab, n = nd.label(fig, np.ones((3, 3))); size = np.bincount(lab.ravel()); size[0] = 0
cols = (size[lab] > 400).any(0); lab1, n = nd.label(nd.binary_closing(np.pad(cols, 12), iterations=6)[12:-12]); box = [np.where(lab1 == i + 1)[0][[0, -1]] for i in range(n)]; box = sorted(sorted(box, key=lambda b: b[0] - b[1])[:3], key=lambda b: b[0])
for view, (x0, x1) in zip(['front', 'side', 'back'], box):
    m = (size[lab] > 400)[:, x0:x1 + 1]; ys = np.where(m.any(1))[0]; y0, y1 = ys[0], ys[-1]; k = K0 if name in SAME and view != 'front' else tall / (y1 - y0 + 1); K0 = k if view == 'front' else K0; th = round(k * (y1 - y0 + 1))
    al = Image.fromarray((nd.binary_erosion(m[y0:y1 + 1], iterations=3 if BIG else 1) * 255).astype('uint8')); q = a[y0:y1 + 1, x0:x1 + 1].astype('uint8'); near = nd.distance_transform_edt(~nd.binary_erosion(m[y0:y1 + 1], iterations=6 if BIG else 3), return_distances=False, return_indices=True); c = Image.fromarray(q[near[0], near[1]])  # pinggir putih diganti werna jerone
    s = (round(c.width * k), th); c = c.resize(s, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.5, 80, 2)); al = al.resize(s, Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: max(0, min(255, (v - 90) * 3)))
    c.putalpha(al)
    if view == 'back' and name not in QWEN: c = c.transpose(Image.FLIP_LEFT_RIGHT)
    if view == 'back' and name in QWEN: h = c.width // 2; y = round(th * .82); half = c.crop((0, y, h, th)).transpose(Image.FLIP_LEFT_RIGHT); c.paste((0, 0, 0, 0), (h, y, c.width, th)); c.paste(half, (c.width - h, y))
    o = Image.new('RGBA', (W, H)); o.paste(c, (200 if view == 'side' else C - c.width // 2 + (MOVE.get(name, 0) if view == 'front' else 0), SOLE - th))
    if view == 'side':  # latar diisi werna paling cedhak, dadi ora ana bercak putih
        q = np.asarray(o); near = nd.distance_transform_edt(q[:, :, 3] < 200, return_distances=False, return_indices=True); f = q[near[0], near[1]].copy(); f[:, :, 3] = 255; o = Image.fromarray(f)
    if name == 'potion-merchant' and view == 'side': q = np.asarray(o).copy(); q[1040:, 374:601] = q[1040:, 374:601][:, ::-1]; o = Image.fromarray(q)  # sikile digambar madhep mburi: dibalik ing x 487
    if view == 'side' and name in ARM:
        q = np.asarray(o).copy(); m = np.zeros((H, W), 'uint8'); cv2.fillPoly(m, [np.array(ARM[name])], 255); hole = m & q[:, :, 3]; hole = cv2.dilate(hole, np.ones((5, 5), 'uint8')); f = cv2.inpaint(cv2.cvtColor(q[:, :, :3], cv2.COLOR_RGB2BGR), hole, 9, cv2.INPAINT_TELEA)[:, :, ::-1].astype(float)
        grain = np.random.default_rng(1).normal(0, 1, (H // 6 + 1, W // 6 + 1)).astype('float32'); f += (cv2.resize(grain, (W, H)) * 7 * (hole > 0))[:, :, None]; px, py, pw, ph, end = TILE[name]; t = np.asarray(o)[py:py + ph, px:px + pw, :3].astype(float); G = np.random.default_rng(2); n = sum(cv2.resize(G.normal(0, 1, (H // d + 2, W // d + 2)).astype('float32'), (W, H), interpolation=cv2.INTER_CUBIC) * v for d, v in ((90, 9), (24, 5), (5, 3))); t = np.median(t.reshape(-1, 3), 0) * .92 + n[:, :, None]
        k = cv2.GaussianBlur((hole > 0).astype('float32') * (np.arange(H)[:, None] < end), (0, 0), 7)[:, :, None]; f = f * (1 - k) + t * k  # awak: cat asline, dudu blawur
        q[:, :, :3] = np.clip(f, 0, 255); o.paste(Image.fromarray(q[:, 200:196 + MOVE2]), (200 + MOVE2, 0))
    o.save(f'{out}{name}_{view}.webp', quality=92); print(view, x0, x1, y0, y1, s)
