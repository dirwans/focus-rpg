"""Salinan entheng saka mecha asline: gambar 4096 PNG (23 MB) dadi 1536 JPEG. Balung lan gerakan ora diowahi. python shrink-glb.py <asal.glb> <asil.glb>"""
import sys,json,struct,io
from PIL import Image
f=open(sys.argv[1],'rb').read();n=struct.unpack('<I',f[12:16])[0];j=json.loads(f[20:20+n]);B=f[28+n:];out=bytearray()
img={im['bufferView']:im for im in j['images']}
for i,v in enumerate(j['bufferViews']):
    d=B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    if i in img:
        b=io.BytesIO();Image.open(io.BytesIO(d)).convert('RGB').resize((1536,1536),Image.LANCZOS).save(b,'JPEG',quality=88);d=b.getvalue();img[i]['mimeType']='image/jpeg'
    while len(out)%4:out.append(0)
    v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
while len(out)%4:out.append(0)
j['buffers']=[{'byteLength':len(out)}];J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
open(sys.argv[2],'wb').write(b'glTF'+struct.pack('<II',2,28+len(J)+len(out))+struct.pack('<I',len(J))+b'JSON'+J+struct.pack('<I',len(out))+b'BIN\0'+out)
