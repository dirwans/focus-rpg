import sys,glob,numpy as np,cv2
F=sorted(glob.glob(f'clip/{sys.argv[1]}/*.png')); a=np.stack([cv2.resize(cv2.imread(f)[60:700,300:980],(170,160),interpolation=cv2.INTER_AREA).astype(np.float32) for f in F]); n=len(a); r=[]
for i in range(int(sys.argv[2]),n-14):
  for L in range(14,min(50,n-i-1)):
    # sambungan: posisi lan arah obahe kudu padha
    d=np.abs(a[i]-a[i+L]).mean()+(np.abs(a[i+1]-a[i+L+1]).mean() if i+L+1<n else 9); r.append((d,i,L))
r.sort(); print([(round(float(d),2),i,L) for d,i,L in r[:12]])
