import subprocess, numpy as np
D=2.4
def load(p):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(2160,3840,3)
n=load("public/assets/school/ui/andi-ip-detail-new.png")
for (x,y) in [(1400,760),(1450,700),(1200,850),(1500,640),(1000,620)]:
    print((x,y), n[int(y*D), int(x*D)])
e=load("public/assets/school/ui/andi-ip-detail-end.png")
for (x,y) in [(1400,760),(1200,850),(1500,640)]:
    print("end",(x,y), e[int(y*D), int(x*D)])
# outside-panel identity check between new and end (rows above y=600)
d=np.abs(n[:int(600*D)].astype(int)-e[:int(600*D)].astype(int)).sum(axis=2)>24
print("diff above panel:", d.sum())
a=load("public/assets/school/ui/andi-alerts-ip.png")
d=np.abs(n[:int(600*D)].astype(int)-a[:int(600*D)].astype(int)).sum(axis=2)>24
ys,xs=np.where(d); print("alerts-ip vs new above 600: n", d.sum(), (xs.min()/D, ys.min()/D, xs.max()/D, ys.max()/D) if d.sum() else None)
