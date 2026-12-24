from PIL import Image
import numpy as np
from scipy import ndimage as N
i=Image.open('war/src.png').convert('RGB'); a=np.asarray(i).astype(np.float32); H,W=a.shape[:2]
# latar: abu-abu alus -> dikira-kira saka blur piksel padhang
mn=a.min(2); sat=a.max(2)-mn; near=(mn>150)&(sat<14); w=near.astype(np.float32)
# mung sing nyambung pinggir utawa bolongan gedhe
lab,n=N.label(near); sz=np.bincount(lab.ravel()); edge=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}
sd=N.gaussian_filter(mn,1.5); g=np.hypot(N.sobel(sd,0),N.sobel(sd,1)); bg=np.isin(lab,list(edge))
for k in np.where(sz>60)[0]:
    if k and k not in edge:
        m=lab==k
        if mn[m].mean()>178 and np.median(g[m])<14 : bg|=m
w=N.binary_erosion(bg,iterations=2).astype(np.float32); B=np.dstack([N.gaussian_filter(a[...,c]*w,25)/np.maximum(N.gaussian_filter(w,25),1e-4) for c in range(3)])
al=np.clip((B.mean(2)-a.mean(2)-6)/70,0,1); zone=N.binary_dilation(bg,iterations=4); al=np.where(zone,al,1.)
l2,m=N.label(al>.3); s=np.bincount(l2.ravel()); s[0]=0; al=al*N.binary_dilation(l2==s.argmax(),iterations=3)
A=al[...,None]; fg=np.where(A>.03,(a-B*(1-A))/np.maximum(A,.03),0).clip(0,255)
ys,xs=np.where(al>.2); bx=(xs.min()-6,ys.min()-6,xs.max()+7,ys.max()+7); print(bx)
Image.fromarray(np.dstack([fg,al*255]).astype('uint8'),'RGBA').crop(bx).save('war/cut.png')
