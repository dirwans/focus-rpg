# python make.py -> public/assets/arctron/forged/ (daftar berkase: src/arcade-rig/gear-forged.js)
import sys,os,json,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as N
from forge import forge
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/assets/').replace(os.sep,'/'); O=P+'arctron/forged/'
def job(a):
  src,out,z,seed=a; im=Image.open(P+src).convert('RGBA'); w,h=im.size; f=forge(im,3,seed)
  hd=P+'weapons/hd/'+os.path.basename(src)[:-4]+'.webp'
  if src.startswith('weapons') and os.path.exists(hd):
    b=Image.open(hd).convert('RGBA'); b=b.crop(b.getchannel('A').point(lambda v:255*(v>40)).getbbox()); A=np.asarray(im)[...,3]>60; l,n=N.label(A); q=np.bincount(l.ravel()); q[0]=0; ys,xs=np.where((q>=q.max()*.05)[l]&(l>0)); x0,x1,y0,y1=xs.min()*3,xs.max()*3+3,ys.min()*3,ys.max()*3+3
    f=Image.new('RGBA',(w*3,h*3)); f.paste(b.resize((int(x1-x0),int(y1-y0)),Image.LANCZOS),(int(x0),int(y0)))
  if z<3: f=f.resize((w*z,h*z),Image.LANCZOS)
  os.makedirs(os.path.dirname(O+out),exist_ok=True); f.save(O+out,quality=88); return src,out,z,os.path.getsize(O+out)
J=[]
for t in ['lv1','lv32','lv42','lv55']:
  for i,k in enumerate(['armor','helmet','pants','gloves_l','gloves_r','boots_l','boots_r']):
    s=f'arctron/def_warrior_armor_set_{t}/{k}.png'
    if os.path.exists(P+s): J.append((s,f'{t}/{k}.webp',2,i+1))
for w in ['lv1sword1','lv1sword2','lv1sword3','lv1sword4','lv32sword','lv42sword','lv55sword','lv32axe','lv42axe','lv55axe']: J.append((f'weapons/defallfactions{w}.png',f'weapon/{w}.webp',3,3))
for b in ['34','armKF','armKU','armPF','armT','back34','collar34','farK','fist','gripB','gripK','handA','handPF','head34','nearK','side']: J.append((f'arctron/rig/arctron_body_{b}.png',f'body/{b}.webp',2 if b in('34','back34','side') else 1,5))
J+= [('arctron/def_technician_armor_set_lv1/helmet-battle.png','lv32/helmet-side.webp',1,2),('arctron/arctron_warrior_battle_gen.png','lv1/battle-gen.webp',1,2)]
if __name__=='__main__':
  J=[j for j in J if os.path.exists(P+j[0])]
  with ProcessPoolExecutor(6) as e: R=list(e.map(job,J))
  print(len(R),sum(r[3] for r in R)//1024,'KB')
