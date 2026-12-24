"""Gambar bedhil lan launcher dilurusake (laras nengen), digedhekake 4x: public/assets/weapons -> public/assets/arctron/mecha/weapons. Gambar asline ora diowahi. python make-gun-art.py [folder grid] [awalan jeneng]"""
import sys, os, re
from PIL import Image, ImageDraw, ImageFilter
FOLDER = lambda t: re.sub(r'\d.*', '', t).replace('gun', 'rifle')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'public', 'assets')
# asil: gambar asal, derajat puteran, dibalik kiwa-tengen
GUNS = {'gun1': ('weapons/defallfactionslv1gun', -47.4, True), 'gun32': ('weapons/defallfactionslv32gun', -45, True), 'gun42': ('weapons/defallfactionslv42gun', -45.5, True), 'gun55': ('weapons/defallfactionslv55gun', -45, False),
        'launcher32': ('weapons/defarctronlv32special', 18.5, False), 'launcher42': ('weapons/defarctronlv42special', 16.5, False), 'launcher55': ('weapons/defarctronlv55special', 16.5, True),
        # pedhang lan kapak: pucuk utawa endhase nengen
        'sword1a': ('arctron/forged/weapon/lv1sword1', -44, False), 'sword1b': ('arctron/forged/weapon/lv1sword2', -44.3, False), 'sword1c': ('arctron/forged/weapon/lv1sword3', -46, False), 'sword1d': ('arctron/forged/weapon/lv1sword4', -46, False),
        'sword32': ('arctron/forged/weapon/lv32sword', 0, False), 'sword55': ('arctron/forged/weapon/lv55sword', 31, True),
        'axe32': ('arctron/forged/weapon/lv32axe', 30, True), 'axe42': ('arctron/forged/weapon/lv42axe', 30, True), 'axe55': ('arctron/forged/weapon/lv55axe', 30, True)}
SHIELDS = {'shield1': ('arctron/shields/lv1arctronshielddefault', 0, False), 'shield10': ('arctron/shields/lv10arctronshielddefault', -45, False), 'shield32': ('arctron/shields/lv32arctronshielddef', -19, False),
           'shield42': ('arctron/shields/lv42arctronshielddef', 0, False), 'shield55': ('arctron/shields/lv55arctronshielddef', -43, False)}  # ngadeg, pucuk ngisor
GUNS.update(SHIELDS)
for t, (src, deg, flip) in GUNS.items():
    if len(sys.argv) > 2 and not t.startswith(sys.argv[2]): continue
    im = Image.open(f'{ROOT}/{src}' + ('.webp' if 'forged' in src else '.png')).convert('RGBA').convert('RGBa').resize((1280, 1280), Image.LANCZOS).rotate(deg, Image.BICUBIC, expand=True)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.convert('RGBA'); im = im.crop((lambda b: (b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8))(im.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())).filter(ImageFilter.UnsharpMask(3, 60, 2))
    im.save(f'{ROOT}/arctron/mecha/weapons/{FOLDER(t)}/{t}.webp', quality=92); print(t, im.size)
    if len(sys.argv) > 1:
        W = Image.new('RGB', im.size, (90, 95, 110)); W.paste(im, (0, 0), im); d = ImageDraw.Draw(W)
        for k in range(0, im.width, 100): d.line([(k, 0), (k, im.height)], fill=(150, 155, 170)); d.text((k + 2, 1), str(k), fill='yellow')
        for k in range(0, im.height, 50): d.line([(0, k), (im.width, k)], fill=(150, 155, 170) if k % 100 == 0 else (110, 115, 130)); d.text((1, k + 1), str(k), fill='yellow')
        W.save(f'{sys.argv[1]}/{t}.png')
