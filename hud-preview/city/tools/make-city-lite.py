"""Berkas entheng kanggo kutha. File asli ora diowahi. python hud-preview/city/tools/make-city-lite.py
mecha_base.glb -> mecha_city.glb (mung klip Walking + Running, tekstur WebP 1024); panel lan logo PNG -> WebP."""
import io, json, os, struct
from PIL import Image
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/assets/arctron/'); KEEP = {'Walking', 'Running'}
b = open(P + 'mecha/mecha_base.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); raw = b[28 + n:]
def view(i): v = j['bufferViews'][i]; o = v.get('byteOffset', 0); return raw[o:o + v['byteLength']]
j['animations'] = [a for a in j['animations'] if a['name'] in KEEP]; assert len(j['animations']) == len(KEEP)
x = io.BytesIO(); Image.open(io.BytesIO(view(j['images'][0]['bufferView']))).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(x, 'WEBP', quality=88, method=6)
# mung accessor sing isih dienggo, dinomeri maneh
acc, views, out, ma, mv = [], [], bytearray(), {}, {}
def addv(i, data=None):
    if data is None and i in mv: return mv[i]
    d = data or view(i); out.extend(b'\0' * (-len(out) % 4)); v = {k: q for k, q in j['bufferViews'][i].items() if k not in ('byteOffset', 'byteLength', 'buffer')}; views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **v}); out.extend(d); mv[i] = len(views) - 1; return mv[i]
def adda(i):
    if i not in ma: assert 'sparse' not in j['accessors'][i]; acc.append({**j['accessors'][i], 'bufferView': addv(j['accessors'][i]['bufferView'])}); ma[i] = len(acc) - 1
    return ma[i]
for m in j['meshes']:
    for p in m['primitives']: assert 'targets' not in p; p['attributes'] = {k: adda(v) for k, v in p['attributes'].items()}; p['indices'] = adda(p['indices'])
for s in j.get('skins', []): s['inverseBindMatrices'] = adda(s['inverseBindMatrices'])
for a in j['animations']:
    for s in a['samplers']: s['input'], s['output'] = adda(s['input']), adda(s['output'])
im = j['images'][0]; im['bufferView'] = addv(im['bufferView'], x.getvalue()); im['mimeType'] = 'image/webp'
for t in j['textures']: t['extensions'] = {'EXT_texture_webp': {'source': t.pop('source')}}
j['extensionsUsed'] = j['extensionsRequired'] = ['EXT_texture_webp']; out.extend(b'\0' * (-len(out) % 4)); j['accessors'], j['bufferViews'], j['buffers'] = acc, views, [{'byteLength': len(out)}]
s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(P + 'mecha/mecha_city.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out)
Image.open(P + 'arctron_panel_bg.png').save(P + 'arctron_panel_bg.webp', quality=90, method=6); Image.open(P + 'arctron_logo.png').resize((512, 512), Image.LANCZOS).save(P + 'arctron_logo_512.webp', quality=90, method=6)
for f in ('mecha/mecha_city.glb', 'arctron_panel_bg.webp', 'arctron_logo_512.webp'): print(f, os.path.getsize(P + f) // 1024, 'KB')
