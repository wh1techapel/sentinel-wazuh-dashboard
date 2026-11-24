import subprocess, sys, numpy as np
def load(p):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(1080,1920,3).astype(int)
a=load(sys.argv[1]); b=load(sys.argv[2])
d=np.abs(a-b).sum(axis=2)
print("max diff", d.max(), "mean", d.mean())
for thr in (6,15,40):
    ys,xs=np.where(d>thr)
    print(thr, len(xs), (xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else None)
# per-region means
for name,(x0,y0,x1,y1) in {"logo":(600,430,1320,570),"tag":(500,580,1420,650),"corner":(0,0,300,300),"center":(860,700,1060,900)}.items():
    print(name, d[y0:y1,x0:x1].mean().round(2), "a", a[y0:y1,x0:x1].mean().round(2), "b", b[y0:y1,x0:x1].mean().round(2))
