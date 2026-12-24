# klip Qwen -> lembar sprite. python clip/cut.py <klip> <bingkai awal> <cacah> <nyata obah x px/bingkai opsional>
# (salinan saka papan garap; aslie nganggo folder clip/<klip>/001.png)
import sys,glob,numpy as np,cv2,json
from scipy import ndimage as N
def matte(a):
  a=a.astype(np.float32); H,W=a.shape[:2]; lum=a.mean(2); sat=a.max(2)-a.min(2)
  b=np.concatenate([a[:,:60].reshape(-1,3),a[:560,-60:].reshape(-1,3)]); B=np.median(b,0); bl=B.mean()
  far=np.abs(a-B).max(2); light=(far<26)
  lab,n=N.label(light); sz=np.bincount(lab.ravel()); bg=np.zeros(n+1,bool); bg[np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])]=1; m=N.mean(far,lab,range(n+1)); sd=N.standard_deviation(lum,lab,range(n+1)); bg|=(sz>30)&(np.nan_to_num(m,nan=99)<17)&(np.nan_to_num(sd,nan=99)<6.5)
  l2,n2=N.label((far<46)&(sat<11)); r2=range(n2+1); z2=np.bincount(l2.ravel()); hole=(z2>28)&(np.nan_to_num(N.mean(sat,l2,r2),nan=99)<5.5)&(np.nan_to_num(N.mean(far<7,l2,r2),nan=0)>.3); hole[0]=0; hole=hole[l2]
  l3,n3=N.label((far<44)&(sat<12)); r3=range(n3+1); z3=np.bincount(l3.ravel()); mn=N.minimum(far,l3,r3); pin=(z3>5)&(mn<9)&(np.nan_to_num(N.mean(sat,l3,r3),nan=99)<5.2)&(np.nan_to_num(N.mean(far,l3,r3),nan=99)<27); pin[0]=0; pin=pin[l3]; hole|=pin|(N.binary_dilation(pin,iterations=2)&(lum>105)&(sat<16)); bg[0]=0; bg=bg[lab]|hole
  # wewayangan: abu-abu alus tanpa werna, nempel latar, ing ngisor
  yy=np.mgrid[0:H,0:W][0]; g=cv2.GaussianBlur(lum,(0,0),1.2); gr=np.hypot(cv2.Sobel(g,5,1,0,scale=1/8),cv2.Sobel(g,5,0,1,scale=1/8)); ys=np.where((lum<90).any(1))[0]; foot=ys[ys<H-20].max()
  sh=(yy>foot-70)&(sat<15)&(lum>62)&(lum<bl)&((gr<9)|(lum>165)&(gr<16)); grow=N.binary_propagation(bg,mask=bg|sh); bg=grow
  fg=~bg; fg=N.binary_opening(fg,iterations=1); thin=N.binary_opening(fg,np.ones((11,1))); fg=np.where(yy>foot-34,thin,fg); l,n=N.label(fg); s=np.bincount(l.ravel()); s[0]=0; fg=l==s.argmax()
  for x in np.where(fg[foot-60:foot+12].any(0))[0]:
    c=np.where(fg[:,x])[0]; c=c[c>foot-60][::-1]; k=0
    while k<len(c) and k<9 and lum[c[k],x]>70 and sat[c[k],x]<22: k+=1
    if k and k<9: fg[c[:k],x]=0
  l,n=N.label(fg&(yy>foot-26)&(sat<22)&(lum>78))
  for i,o in enumerate(N.find_objects(l)):
    if o[1].stop-o[1].start>45 and o[0].stop-o[0].start<24: fg&=~N.binary_dilation(l==i+1,iterations=1)
  core=N.binary_opening(fg,iterations=2); l,n=N.label(core); z=np.bincount(l.ravel()); z[0]=0; fg&=N.binary_dilation(l==z.argmax(),iterations=4)
  inn=N.binary_erosion(fg,iterations=2); ix=N.distance_transform_edt(~inn,return_distances=False,return_indices=True); F=a[ix[0],ix[1]]; d=(B-F); al=np.clip(((B-a)*d).sum(2)/np.maximum((d*d).sum(2),1),0,1); band=N.binary_dilation(fg,iterations=1)&~inn; al=np.where(inn,1,np.where(band,al,0)); al=np.where(fg&~inn,np.maximum(al,.35),al)
  col=np.where((al<.97)[...,None],F,a); return col,al
if __name__=='__main__':
  k,s,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); F=sorted(glob.glob(f'clip/{k}/*.png'))[s:s+c]; R=[matte(cv2.imread(f)[:,240:1040]) for f in F]; np.savez_compressed(f'clip/{k}.npz',c=np.stack([r[0] for r in R]).astype('u1'),a=(np.stack([r[1] for r in R])*255).astype('u1'))
  A=np.stack([r[1] for r in R]).max(0); ys,xs=np.where(A>.1); print('kothak',xs.min(),ys.min(),xs.max(),ys.max())
  o=[]
  for i in np.linspace(0,c-1,8).astype(int): q,al=R[i]; o.append((np.clip(q*1.5,0,255)*al[...,None]+np.array([60,170,60])*(1-al[...,None]))[80:700,120:680])
  o=np.vstack([np.hstack(o[:4]),np.hstack(o[4:])]); cv2.imwrite('hd.png',cv2.resize(o.astype('u1'),None,fx=.85,fy=.85,interpolation=cv2.INTER_AREA))
