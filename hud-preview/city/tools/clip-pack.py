# klip -> lembar sprite WebP. python clip/pack.py <klip> <awal> <cacah> <langkah> <puter 0/1> [geser x potongan]
import sys,glob,json,os,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'clip'); from cut import matte
from PIL import Image
LS=None
if ',' in sys.argv[2]: LS=eval('['+sys.argv[2]+']'); sys.argv[2]='0'; sys.argv[3]=str(len(LS))
k,s,c,st,loop=sys.argv[1],*map(int,sys.argv[2:6]); ox=int(sys.argv[6]) if len(sys.argv)>6 else 640; HW=int(sys.argv[7]) if len(sys.argv)>7 else 400
OUT='D:/Project-X13Lenovo/focus-rpg/public/assets/arctron/hero/'; os.makedirs(OUT,exist_ok=True); SC=float(os.environ.get('SC','.85'))
F=sorted(glob.glob(f'clip/{k}/*.png'))
def one(i):
  a=cv2.imread(F[i]); x0=max(0,ox-HW); q,al=matte(a[:,x0:ox+HW]); return np.dstack([q*al[...,None],al*255])
with ThreadPoolExecutor(4) as ex: R=list(ex.map(one,LS or [s+i*st for i in range(c)])); P=list(ex.map(one,[s-4+i for i in range(4)])) if loop else []
if loop:  # luruske geser alus sajrone puteran
  def mid(r): a=r[60:330,:,3]; return (a.sum(0)*np.arange(a.shape[1])).sum()/a.sum()
  def top(r): return np.where((r[...,3]>128).sum(1)>14)[0].min()
  Q=[mid(r) for r in R]; e=one(s+c); dx,dy=mid(e)-Q[0],float(top(e)-top(R[0])); print('geser',round(dx,1),dy)
  mv=lambda r,t: cv2.warpAffine(r.astype(np.float32),np.float32([[1,0,-dx*t],[0,1,-dy*t]]),(r.shape[1],r.shape[0]))
  R=[mv(r,i/c) for i,r in enumerate(R)]; P=[mv(p,(i-4)/c) for i,p in enumerate(P)]
if os.environ.get('BL')=='0': P=[]
for i,p in enumerate(P): t=(i+1)/5; j=c-4+i; R[j]=R[j]*(1-t)+p*t   # sambungan alus
R=np.stack(R); A=R[...,3].max(0); ys,xs=np.where(A>20); x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4
low=[np.where((r[...,3]>128).sum(1)>14)[0].max() for r in R]; base=float(np.median(low)); cx=ox-max(0,ox-HW)
w,h=round((x1-x0)*SC),round((y1-y0)*SC); col=min(c,max(1,int(4090//(w+2)))); col=min(col,int(np.ceil(np.sqrt(c*h/w)))); row=-(-c//col)
S=np.zeros((row*(h+2),col*(w+2),4),np.float32)
for i,r in enumerate(R): f=cv2.resize(r[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA); X,Y=i%col*(w+2),i//col*(h+2); S[Y:Y+h,X:X+w]=f
al=S[...,3:]; rgb=np.where(al>1,S[...,:3]/np.maximum(al,1)*255,0); im=np.dstack([rgb[...,::-1],al]).clip(0,255).round().astype('u1')
Image.fromarray(im).save(OUT+f'warrior-42-{k}.webp',quality=86,alpha_quality=92,method=5)
J=OUT+'warrior-42.json'; v=dict(n=c,col=col,w=w,h=h,W=im.shape[1],H=im.shape[0],ox=round((cx-x0)*SC,1),oy=round((base-y0)*SC,1),s=SC); v={a:float(b) if a in('ox','oy','s') else int(b) for a,b in v.items()}; json.dump(v,open(f'clip/{k}.json','w')); print(k,v,os.path.getsize(OUT+f'warrior-42-{k}.webp')//1024,'KB')
