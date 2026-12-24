"""Rakit gambar set Ranger lan Technician: awak polos diwarnai manut set + potongan gear asli ing sisih tengen (x >= 800).
Asile public/assets/arctron/mecha/sets/<class><set>_{front,back,side}.webp. Gambar asli ora diowahi."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'arctron')
W, H = 1520, 1404
BOX = {'armor': (800, 0, 490, 460), 'pants': (800, 470, 420, 400), 'gloves_r': (800, 890, 290, 500), 'helmet': (1130, 890, 380, 400)}
def load(c, l, n):
    im = Image.open(os.path.join(R, f'def_{c}_armor_set_lv{l}', n + '.png')).convert('RGBA'); a = np.array(im); a[a[..., 3] < 40] = 0
    im = Image.fromarray(a); return im.crop(im.getbbox())
def fit(im, w, h):
    k = min(w / im.width, h / im.height); return im.resize((round(im.width * k), round(im.height * k)), 3)
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
# [peteng, utama, padhang, werna kapindho (pupu), lampu]
PAL = {'ranger1': '1c1d20 8f9296 e6e8ea 5b5e63 ffa030', 'ranger32': '14161f b9bfce f2f5fb 26345f 39d0ff', 'ranger42': '17171a c4c0ba f7f5f0 38383e ff9a2a', 'ranger55': '15181b a32a24 e87a68 1c3b3c 30f0e8',
       'technician1': '1a1b1f a8693c dcb48e 5d6066 40f0e0', 'technician32': '0f0e10 443d42 9a9498 3f1a20 ffb030', 'technician42': '121218 55537c a9a9c8 34343f ff7a20', 'technician55': '151315 a82220 e87a68 4a4648 ffb030'}
LEG = {'ranger': (391, 925, 1236, 1387), 'technician': (367, 940, 1240, 1387)}  # sumbu, pucuk kempol, tungkak, telapak
def recolor(c, k, pal):
    a = np.array(Image.open(os.path.join(R, 'mecha', f'{c}_{k}.webp')).convert('RGBA')).astype(float); L = a[..., :3] @ [.3, .59, .11]; vis = a[..., 3] > 150; L = np.clip(L / np.percentile(L[vis], 96), 0, 1)
    hot = (a[..., 0] - a[..., 2] > 95) & (a[..., 0] > 185); d, m, li, s2, g = map(hexa, pal.split()); o = np.zeros_like(a); o[..., 3] = a[..., 3]
    y = np.arange(a.shape[0])[:, None]; thigh = np.broadcast_to((y > 640) & (y < 850), L.shape)
    for mask, mid in ((~thigh, m), (thigh, s2)):
        hi = li if mid is m else np.clip(mid * 1.7 + 25, 0, 255)
        for i in range(3): o[..., i][mask] = np.interp(L[mask], [0, .55, 1], [d[i], mid[i], hi[i]])
    o[hot, :3] = g; r = np.zeros((H, W, 4), np.uint8); r[:a.shape[0], :a.shape[1]] = o.clip(0, 255); return r
def biggest(im):
    from scipy import ndimage
    a = np.array(im); n, k = ndimage.label(a[..., 3] > 60); s = np.bincount(n.ravel()); s[0] = 0; a[n != s.argmax()] = 0; im = Image.fromarray(a); return im.crop(im.getbbox())
def legwarp(t, c, art, y0, y1, dark=1.0):
    """Saben baris gambar sepatu dipasake karo garis pinggir kempol awak polos."""
    C = LEG[c][0]; A = np.array(art)
    for y in range(y0, y1):
        x = np.nonzero(t[y, :C, 3] > 150)[0]; row = A[min(len(A) - 1, int((y - y0) / (y1 - y0) * len(A)))]; q = np.nonzero(row[:, 3] > 150)[0]
        if len(x) < 8 or len(q) < 8: continue
        a, b = x[0], x[-1]; src = np.interp(np.arange(a, b + 1), [a, b], [q[0] + 2, q[-1] - 2]).astype(int); t[y, a:b + 1, :3] = row[src, :3] * dark
def make(c, l):
    pal = PAL[f'{c}{l}']; gear, at = pieces(c, l); f, b, s = (recolor(c, k, pal) for k in ('front', 'back', 'side')); C, K, A, Z = LEG[c]; boot = biggest(load(c, l, 'boots_r'))
    if l == 1: legwarp(f, c, boot, K - 60, Z); legwarp(b, c, boot.crop((0, 0, boot.width, int(boot.height * .62))), K, A, .8)
    else:
        shaft = boot.crop((0, 0, boot.width, int(boot.height * .6))); legwarp(f, c, shaft, K, A); legwarp(b, c, shaft, K, A, .75)
        q = boot.transpose(0).resize((222, Z - K + 14), 3); s[K - 14:] = 0; i = Image.fromarray(s); i.alpha_composite(q, (234, K - 14)); s = np.array(i)
    for t in (f, b): t[1015:1090, 436:504] = [*hexa(pal.split()[1]) * .95, 255]  # wesi polos kanggo geger tangan
    out = os.path.join(R, 'mecha', 'sets'); os.makedirs(out, exist_ok=True)
    for t, n in ((f, 'front'), (b, 'back'), (s, 'side')):
        i = Image.fromarray(t); i.alpha_composite(gear)
        if l == 1 and n == 'back':  # mburi helm: gambar mburi sirah awak, dudu rai
            x, y, w, h = at['helmet']; m = np.array(gear.crop((x, y, x + w, y + h)))[..., 3]; q = np.array(Image.fromarray(b[44:215, C - 56:C + 56]).resize((w, h), 3)); q[..., 3] = m; i.paste(Image.fromarray(q), (x, y))
        i.save(os.path.join(out, f'{c}{l}_{n}.webp'), quality=90, method=4)
def pieces(c, l):
    o = Image.new('RGBA', (W, H)); at = {}
    for n, (x, y, w, h) in BOX.items():
        im = fit(load(c, l, n), w, h); X = x + (w - im.width) // 2; o.alpha_composite(im, (X, y)); at[n] = (X, y, im.width, im.height)
    return o, at
if __name__ == '__main__' and sys.argv[1:] == ['grid']:
    F = ImageFont.truetype('arialbd.ttf', 13)
    for c in ('ranger', 'technician'):
        for l in (1, 32, 42, 55):
            o, at = pieces(c, l); g = Image.new('RGB', (W - 790, H), (70, 90, 130)); q = o.crop((790, 0, W, H)); g.paste(q, (0, 0), q); g = g.resize((g.width * 3 // 2, g.height * 3 // 2), 3); d = ImageDraw.Draw(g)
            for x in range(800, W, 50): d.line([((x - 790) * 1.5, 0), ((x - 790) * 1.5, g.height)], fill=(255, 255, 0) if x % 100 == 0 else (150, 150, 70)); [d.text(((x - 790) * 1.5 + 2, y), str(x), fill='white', font=F) for y in (0, 705, 1335)]
            for y in range(0, H, 50): d.line([(0, y * 1.5), (g.width, y * 1.5)], fill=(255, 255, 0) if y % 100 == 0 else (150, 150, 70)); d.text((1, y * 1.5), str(y), fill='white', font=F)
            g.save(f'D:/AI/claude-temp/claude/s/444203334114/scratchpad/p_{c}{l}.png'); print(c, l, at)
elif __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as p: list(p.map(make, *zip(*[(c, l) for c in ('ranger', 'technician') for l in (1, 32, 42, 55)])))
