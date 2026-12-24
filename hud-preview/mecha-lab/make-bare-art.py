"""Gambar awak polos kanggo bengkel mecha: ngarep = arctron_warrior|ranger.png x2; mburi = facing/bare_back.webp ditata ulang miturut garis pinggir ngarep."""
from PIL import Image, ImageFilter
import numpy as np
A = 'public/assets/arctron/'; O = A + 'mecha/'
back = Image.open(A + 'facing/bare_back.webp').convert('RGBA')
# [kotak sumber ing gambar mburi, kotak tujuan ing gambar ngarep (sisih kiwa)]; tengen dicerminake
SRC = dict(torso=(200, 95, 385, 500), pelvis=(225, 490, 400, 665), thigh=(285, 590, 425, 850), knee=(300, 840, 430, 960), shin=(290, 935, 415, 1210), foot=(305, 1200, 430, 1390), arm=(380, 320, 465, 450), fore=(405, 415, 560, 655), pad=(350, 165, 490, 345), head=(268, 0, 345, 105))
SETS = dict(
  warrior=dict(c=398, gain=1.5, sat=.45, dst=dict(torso=(276, 110, 398, 490), pelvis=(290, 455, 398, 632), thigh=(228, 545, 352, 830), knee=(208, 798, 322, 935), shin=(192, 900, 312, 1222), foot=(138, 1190, 272, 1392), arm=(140, 290, 242, 440), fore=(58, 398, 200, 632), pad=(128, 172, 242, 345), head=(334, 12, 398, 175))),
  ranger=dict(c=391, gain=1.85, sat=.2, dst=dict(torso=(262, 195, 391, 590), pelvis=(285, 530, 391, 700), thigh=(235, 590, 372, 870), knee=(225, 812, 350, 992), shin=(222, 950, 345, 1240), foot=(176, 1205, 312, 1392), arm=(150, 365, 262, 500), fore=(78, 458, 214, 690), pad=(155, 222, 242, 372), head=(312, 45, 391, 228))))
for name, s in SETS.items():
    f = Image.open(f'{A}arctron_{name}.png').convert('RGBA'); f = f.resize((f.width * 2, f.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 70, 2)); f.save(f'{O}{name}_front.webp', quality=92)
    px = np.asarray(back).astype(float); g = px[:, :, :3].mean(2, keepdims=True); px[:, :, :3] = np.clip((g + (px[:, :, :3] - g) * s['sat']) * s['gain'], 0, 255); b = Image.fromarray(px.astype('uint8'), 'RGBA')
    base = np.asarray(f).copy(); base[:, :, :3] = (base[:, :, :3] * .55).astype('uint8'); o = Image.fromarray(base)
    for k, q in SRC.items():
        x0, y0, x1, y1 = s['dst'][k]; c = b.crop(q).transpose(Image.FLIP_LEFT_RIGHT).resize((x1 - x0, y1 - y0), Image.LANCZOS); o.paste(c, (x0, y0), c); m = c.transpose(Image.FLIP_LEFT_RIGHT); o.paste(m, (2 * s['c'] - x1, y0), m)
    o.putalpha(f.getchannel('A')); o.save(f'{O}{name}_back.webp', quality=90)
# samping: ref/arctron-base/side.png, dhuwure dipadhakake karo gambar ngarep (garis dhengkul, tungkak, sol), ngarep = tengen, x digeser +200
s = Image.open('ref/arctron-base/side.png').convert('RGBA'); s = s.crop((617, 71, 918, 1465)); k = 1372 / s.height; s = s.resize((round(s.width * k), 1372), Image.LANCZOS); px = np.asarray(s).astype(float)
Y = [(15, 0), (600, 589), (800, 813), (1220, 1233), (1389, 1371)]
rows = np.interp(np.arange(1404), [a for a, _ in Y], [b for _, b in Y], left=-1, right=-1)
for name, gain, sat in [('warrior', 1.35, .5), ('ranger', 1.75, .2)]:
    q = px.copy(); g = q[:, :, :3].mean(2, keepdims=True); q[:, :, :3] = np.clip((g + (q[:, :, :3] - g) * sat) * gain, 0, 255)
    o = np.zeros((1404, 788, 4), 'uint8')
    for y, r in enumerate(rows):
        if r >= 0: o[y, 200:200 + s.width] = q[int(r)].astype('uint8')
    Image.fromarray(o, 'RGBA').save(f'{O}{name}_side.webp', quality=90)
