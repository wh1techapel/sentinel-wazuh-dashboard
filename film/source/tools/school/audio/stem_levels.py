# Loudness jangka pendek (3 s, K-weighted, tanpa gating) per stem tiap 0,5 s — cek lubang/lonjakan.
import sys, numpy as np, soundfile as sf
from scipy.signal import lfilter
def kw(x):
    b1=[1.53512485958697,-2.69169618940638,1.19839281085285]; a1=[1.0,-1.69065929318241,0.73248077421585]
    b2=[1.0,-2.0,1.0]; a2=[1.0,-1.99004745483398,0.99007225036621]
    return lfilter(b2,a2,lfilter(b1,a1,x,axis=0),axis=0)
paths=sys.argv[1:]
data=[]
for p in paths:
    x,sr=sf.read(p); x=kw(x); data.append((p.split('/')[-1],x,sr))
win=float(1.0)
hdr="t     "+" ".join(f"{n[:14]:>15s}" for n,_,_ in data); print(hdr)
dur=len(data[0][1])/data[0][2]
t=0.25
while t<dur-0.2:
    row=f"{t:5.2f} "
    for n,x,sr in data:
        a,b=int(max(0,t-win/2)*sr),int(min(dur,t+win/2)*sr)
        z=np.mean(np.sum(x[a:b]**2,axis=1)) if x.ndim>1 else np.mean(x[a:b]**2)*2
        row+=f"{-0.691+10*np.log10(z+1e-15):15.1f}"
    print(row); t+=0.5
