"""Gambar awak polos Technician: ngarep = arctron_technician.png x2; mburi = arctron_technician_back.png (mburine dhewe) dicocogake karo ngarep; samping = ref/arctron-base/side.png (durung ana gambar samping Technician)."""
from PIL import Image, ImageFilter
import numpy as np
A = 'public/assets/arctron/'; O = A + 'mecha/technician_'
f = Image.open(A + 'arctron_technician.png').convert('RGBA'); f = f.resize((788, 1404), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 70, 2)); f.save(O + 'front.webp', quality=92)
# mburi: dibalik kiwa-tengen (sisih kiwa gambar = tangan tengen, padha karo ngarep). Tengah 411 -> 367, ndhas 37 -> 49, sol 782 -> 1385
b = Image.open(A + 'arctron_technician_back.png').convert('RGBA'); k = (1385 - 49) / (782 - 37)
b = b.transform((788, 1404), Image.AFFINE, (-1 / k, 0, 411 + 367 / k, 0, 1 / k, 37 - 49 / k), Image.BICUBIC).filter(ImageFilter.UnsharpMask(2, 60, 2))
p = np.asarray(f).copy(); p[:, :, :3] = (p[:, :, :3] * .55).astype('uint8'); o = Image.fromarray(p); o.paste(b, (0, 0), b); o.putalpha(f.getchannel('A')); o.save(O + 'back.webp', quality=92)
s = Image.open('ref/arctron-base/side.png').convert('RGBA').crop((617, 71, 918, 1465)); k = 1372 / s.height; s = s.resize((round(s.width * k), 1372), Image.LANCZOS); q = np.asarray(s).astype(float); g = q[:, :, :3].mean(2, keepdims=True); q[:, :, :3] = np.clip((g + (q[:, :, :3] - g) * .2) * 1.3, 0, 255)
Y = [(15, 0), (600, 589), (800, 813), (1220, 1233), (1389, 1371)]; rows = np.interp(np.arange(1404), [a for a, _ in Y], [c for _, c in Y], left=-1, right=-1); o = np.zeros((1404, 788, 4), 'uint8')
for y, r in enumerate(rows):
    if r >= 0: o[y, 200:200 + s.width] = q[int(r)].astype('uint8')
Image.fromarray(o, 'RGBA').save(O + 'side.webp', quality=90)
