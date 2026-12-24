# Pemoles logam: gambar gear gaya anime -> wesi realistis, wujud & ukuran persis padha.
import numpy as np, cv2, sys
from PIL import Image
from scipy import ndimage as N
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def grain(h,w,rng):
  # goresan + bintik + awu
  n=lambda s:G(rng.standard_normal((h,w)).astype(np.float32),s)*s*3.5
  sc=np.zeros((h,w),np.float32)
  for _ in range(int(h*w/2600)):
    x,y=rng.random()*w,rng.random()*h; a=rng.normal(-.8,.5); L=rng.gamma(2,9); cv2.line(sc,(int(x),int(y)),(int(x+np.cos(a)*L),int(y+np.sin(a)*L)),float(rng.uniform(.25,1)*rng.choice([1,-.7])),1,cv2.LINE_AA)
  return n(.8)*.35+n(2.5)*.4,sc,n(14)
def forge(im,Z=3,seed=1,dark=1.0):
  a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; A=a[...,3].copy(); C=a[...,:3]
  l,n=N.label(A>.1); s=np.bincount(l.ravel()); s[0]=0; A*=(s>=s.max()*.05)[l]*(l>0)
  # buwang gerigi ireng ing pinggir: piksel peteng sing mung nempel tipis
  m=A>.5; lum=C.max(2); op=N.binary_opening(m,np.ones((3,3)),iterations=1); thin=m&~op&(lum<.35); rim=m&~N.binary_erosion(m,iterations=2)&(lum<.12); core=m&~thin&~rim; core=N.binary_closing(core,iterations=2)&m; core|=N.binary_erosion(m,iterations=3)
  idx=N.distance_transform_edt(~core,return_distances=False,return_indices=True); C=C[idx[0],idx[1]]; cm=core.astype(np.float32); nb=G(cm,2.2)[...,None]; sm=G(C*cm[...,None],2.2)/np.maximum(nb,1e-3); C=np.where(core[...,None]|(nb<.02),C,sm)   # warna mbleber metu ben pinggire resik
  h,w=A.shape; H,Wd=h*Z,w*Z; up=lambda x,i=cv2.INTER_CUBIC:cv2.resize(x,(Wd,H),interpolation=i)
  al=np.clip((G(up(core.astype(np.float32),cv2.INTER_LINEAR),Z*.75)-.5)*3.2/1+.5,0,1); C=np.clip(up(C),0,1); C=cv2.bilateralFilter(C.astype(np.float32),0,.09,Z*1.1)
  L=C@np.float32([.3,.59,.11]); sat=C.max(2)-C.min(2)
  # murub: ungu/biru sing padhang lan jenuh
  hi=np.clip((C.max(2)-.70)/.2,0,1)*np.clip((sat-.27)/.13,0,1); hi=G(hi.astype(np.float32),Z*.4)
  k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(Z*2.4)|1,)*2); f=lambda c:cv2.morphologyEx(c,cv2.MORPH_CLOSE,k)
  F=np.dstack([f(C[...,i]) for i in range(3)]); crack=np.clip(F.max(2)-C.max(2),0,1); crack=G(crack.astype(np.float32),.6)
  B=C*.42+F*.58; Lb=B@np.float32([.3,.59,.11])
  # dhuwur: awak njendhul saka pinggir + lempengan saka padhang-peteng
  d=cv2.distanceTransform((al>.5).astype('u1'),cv2.DIST_L2,5); puff=np.sqrt(np.clip(d/(Z*22),0,1)); Lp=cv2.bilateralFilter(Lb.astype(np.float32),0,.12,Z*2.2)
  hgt=puff*Z*8+G(Lp,Z*1.0)*Z*5.2-crack*Z*1.1
  rng=np.random.default_rng(seed); fine,scr,dirt=grain(H,Wd,rng); hgt=hgt+fine*.13+scr*.26
  hgt=np.where(al>.02,hgt,0); gx=cv2.Sobel(hgt,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hgt,cv2.CV_32F,0,1,ksize=3)/8
  n=np.dstack([-gx*1.5,-gy*1.5,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
  lt=lambda x,y,z:np.float32([x,y,z])/np.linalg.norm([x,y,z]); key,fill,rimL=lt(-.55,-.75,.55),lt(.8,-.1,.5),lt(.75,.45,.25)
  V=np.float32([0,0,1]); dif=lambda q:np.clip(n@q,0,1); spec=lambda q,p:np.clip(n@((q+V)/np.linalg.norm(q+V)),0,1)**p
  # bahan: krem -> perak kusem, ungu -> baja ungu peteng, liyane -> wesi ireng
  sb=B.max(2)-B.min(2); g=Lb[...,None]; tint=B/np.maximum(B.max(2,keepdims=True),.05); silver=np.clip((Lb-.55)/.25,0,1)*np.clip((.22-sb)/.12,0,1)
  mx=B.max(2,keepdims=True); B2=np.clip(mx+(B-mx)*1.75,0,1); alb=g*.36+B2*.64; alb=np.clip(alb,0,1)**1.35*.62*dark; alb*=(1-.28*silver[...,None]); alb=alb*(1-silver[...,None]*.5)+silver[...,None]*.5*g**1.5*.44*np.float32([1.0,1,1.02])
  grime=np.clip(.55+dirt*.55,0,1)[...,None]; alb*=.72+.42*grime; alb=alb*(1-.16*(1-grime))+np.float32([.10,.062,.035])*.16*(1-grime)*2
  # gupil ing pucuk lempengan: cembung = wesi padhang, cekung = areng
  cur=hgt-G(hgt,Z*1.5); wear=np.clip(cur/(Z*.55)-.25+fine*.35,0,1)*np.clip(.5+dirt*.5,0,1); ao=np.clip(1+(hgt-G(hgt,Z*5))/(Z*4.2),.28,1.12)
  alb=alb*(1-wear[...,None]*.6)+wear[...,None]*.6*np.float32([.50,.49,.50]); alb*=(1-.62*np.clip(crack*2.4,0,1))[...,None]
  gloss=.35+.9*Lb+wear*.6; o=alb*(.20+1.55*dif(key)+.42*dif(fill))[...,None]+(spec(key,26)*.42*gloss)[...,None]*np.float32([1,.97,.92])+(spec(fill,12)*.10*gloss)[...,None]*np.float32([.7,.8,1])+(spec(rimL,14)*.16*gloss)[...,None]*np.float32([1,.72,.45])
  o*=ao[...,None]; gl=G(hi,Z*1.6); hue=np.where(hi[...,None]>.02,C,0); o=o*(1-hi[...,None]*.85)+C*hi[...,None]*1.08+G((C*hi[...,None]).astype(np.float32),Z*1.8)*.95
  o=np.clip(o,0,None); o=o/(1+np.clip(o-.75,0,None)*.6); q=np.clip(o,0,1)**(1/1.12); return Image.fromarray((np.dstack([q,al])*255).astype('uint8'),'RGBA')
