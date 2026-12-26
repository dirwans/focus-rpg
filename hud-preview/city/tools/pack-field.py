"""Small copies of the field files for the phone: PNG -> lossless WebP (same pixels), WAV -> MP3.
The originals stay. Run again after any of those PNG or WAV files changes:  python hud-preview/city/tools/pack-field.py
Needs Pillow and imageio-ffmpeg."""
import os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops
import imageio_ffmpeg

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
FF, A = imageio_ffmpeg.get_ffmpeg_exe(), os.path.join(ROOT, 'public/assets/')
names = re.findall(r'^\S+\.(?:png|wav)$', open(os.path.join(ROOT, 'hud-preview/city/combat-files.js'), encoding='utf8').read(), re.M)

def pack(n):
    src, out = A + n, A + n[:-4] + ('.webp' if n.endswith('.png') else '.mp3')
    if n.endswith('.png'):
        im = Image.open(src).convert('RGBA'); im.save(out, 'WEBP', lossless=True, exact=True, quality=100, method=6)
        assert ImageChops.difference(im, Image.open(out).convert('RGBA')).getbbox(alpha_only=False) is None, n
    else: subprocess.run([FF, '-y', '-v', 'error', '-i', src, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '2', out], check=True)
    return os.path.getsize(src), os.path.getsize(out)

with ThreadPoolExecutor(4) as ex: r = list(ex.map(pack, names))
print(f'{len(r)} files: {sum(a for a, _ in r) / 1e6:.2f} MB -> {sum(b for _, b in r) / 1e6:.2f} MB')
