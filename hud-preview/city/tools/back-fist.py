"""Kepelan saka MBURI saben set: telapak lan sisih jenthik dijupuk saka gambar geger asline, driji digambar maneh nekuk mlebu.
Asil: public/assets/arctron/facing/<set>_back_hand.webp (skala 2x, pojok = OX, Y0 ing ngisor). Mung sisih kiwa; sing tengen dicerminake ing facing.js."""
import sys, math
from PIL import Image, ImageDraw, ImageFilter
DIR = 'public/assets/arctron/facing/'; Z = 5
# x0 = sisih geger tangan ing buku driji, x1 = sisih telapak, K = buku driji, web = selangkangan jempol, joint = ros jempol, top = ing ngisor manset
SETS = {'bare': dict(x0=13, x1=60, K=706, web=(66, 676), joint=(84, 664), top=600, pal=(36, 690)),
        'lv1': dict(x0=37, x1=75, K=722, web=(84, 702), joint=(107, 690), top=630, pal=(66, 690)),
        'lv32': dict(x0=41, x1=84, K=766, web=(95, 744), joint=(116, 736), top=664, pal=(75, 716)),
        'lv42': dict(x0=31, x1=78, K=776, web=(86, 750), joint=(114, 736), top=664, pal=(66, 745)),
        'lv55': dict(x0=50, x1=96, K=750, web=(107, 730), joint=(121, 728), top=650, pal=(86, 730))}
OX, W, H = -10, 160, 200
def seg(im, a, b, ra, rb, base, light):
    """Siji ros driji wesi: kothak pucuke dipapras, telung bidang (padhang, tengah, peteng), garis ireng."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nx, ny = uy, -ux
    if ny > 0 or (abs(ny) < 0.35 and nx > 0): nx, ny = -nx, -ny
    q = lambda t, k: (a[0] + ux * (t * L + (-1 if t < 0.5 else 1) * 0) + nx * k * (ra + (rb - ra) * t), a[1] + uy * t * L + ny * k * (ra + (rb - ra) * t)); ea, eb = ra * 0.85 / L, rb * 0.85 / L
    body = [q(-ea, 0.45), q(-ea * 0.35, 1), q(1 + eb * 0.3, 1), q(1 + eb, 0.4), q(1 + eb, -0.4), q(1 + eb * 0.3, -1), q(-ea * 0.35, -1), q(-ea, -0.45)]
    s = Image.new('L', im.size, 0); ImageDraw.Draw(s).polygon(body, fill=255); s = s.filter(ImageFilter.GaussianBlur(Z * 0.6)).point(lambda v: 255 if v > 127 else 0)
    im.paste((14, 12, 14, 255), (0, 0), s.filter(ImageFilter.MaxFilter(2 * int(Z * 0.9) + 1)))
    f = Image.new('RGBA', im.size, (*base, 255)); d = ImageDraw.Draw(f); dk = tuple(int(v * 0.62) for v in base)
    d.polygon([q(-ea, 1.3), q(1 + eb, 1.3), q(1 + eb * 0.6, 0.38), q(-ea * 0.6, 0.38)], fill=(*light, 255)); d.polygon([q(-ea, -1.3), q(1 + eb, -1.3), q(1 + eb * 0.6, -0.45), q(-ea * 0.6, -0.45)], fill=(*dk, 255))
    im.paste(f.filter(ImageFilter.GaussianBlur(Z * 0.35)), (0, 0), s)
def make(name):
    c = SETS[name]; art = Image.open(f'{DIR}{name}_back.webp').convert('RGBA'); Y0 = c['top']; P = lambda x, y: ((x - OX) * Z, (y - Y0) * Z)
    src = Image.new('RGBA', (W, H)); src.paste(art.crop((0, Y0, W + OX, Y0 + H)), (-OX, 0)); src.paste((0, 0, 0, 0), ((97 if name == 'bare' else 128) - OX, 0, W, H)); big = src.resize((W * Z, H * Z), Image.LANCZOS)
    x0, x1, K, (wx, wy), (jx, jy) = c['x0'], c['x1'], c['K'], c['web'], c['joint']
    px = art.crop((c['pal'][0] - 5, c['pal'][1] - 5, c['pal'][0] + 6, c['pal'][1] + 6)).convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0)); lo = max(px); k = max(1, 58 / max(1, lo)); base = tuple(int(v * k) for v in px); g = sum(base) / 3; base = tuple(int(g + (v - g) * (0.25 if name == 'bare' else 0.8)) for v in base); light = tuple(min(255, int(v * 1.45 + 10)) for v in base); dark = tuple(int(v * 0.7) for v in base)
    out = Image.new('RGBA', big.size); s = (x1 - x0) / 46; r = lambda v: v * s * Z
    seg(out, P(x0 + 13 * s, K + 5 * s), P(x1 - 1 * s, K + 9 * s), r(8), r(7), dark, base)                   # driji candhake, ngintip ing mburi
    palm = Image.new('L', big.size, 0); ImageDraw.Draw(palm).polygon([P(OX, Y0), P(W + OX, Y0), P(W + OX, jy - 14), P(jx + 2, jy - 6), P(jx - 1, jy + 1), P(wx, wy - 1), P(x1, K - 4), P(x1 - 4, K + 1), P(x0 - 6, K + 1), P(OX, K - 30)], fill=255)
    out.paste(big, (0, 0), Image.composite(palm, Image.new('L', big.size, 0), big.getchannel('A')))
    seg(out, P(wx * 0.62 + jx * 0.38, jy + 3), P(x1 - 2 * s, K - 7 * s), r(10), r(8.6), base, light)            # jempol, ngrangkul saka ngarep
    seg(out, P(x0 + 9 * s, K + 1 * s), P(x1 - 7 * s, K + 3 * s), r(8.5), r(8), base, light)                 # jenthik ros 1: mlebu
    seg(out, P(x1 - 5 * s, K + 1 * s), P(x1 - 9 * s, K - 16 * s), r(7.6), r(6.6), base, light)              # ros 2: munggah menyang telapak
    seg(out, P(x1 - 14 * s, K - 17 * s), P(x1 - 21 * s, K - 11 * s), r(5.4), r(4.6), dark, base)           # pucuk, mlebu telapak
    out = out.resize((W * 2, H * 2), Image.LANCZOS); out.save(f'{DIR}{name}_back_hand.webp', quality=92, method=6); return out
if __name__ == '__main__':
    A = [make(n) for n in SETS]
    if len(sys.argv) > 1:
        o = Image.new('RGB', (W * 2 * 5, H * 2), (120, 120, 125))
        for i, a in enumerate(A): o.paste(a, (i * W * 2, 0), a)
        o.save(sys.argv[1])
