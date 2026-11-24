import subprocess, numpy as np, json, sys
def load(p):
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(2160,3840,3)
D=2.4
tp=load("public/assets/school/ui/andi-ip-detail-tp.png")
em=load("public/assets/school/ui/andi-ip-detail-tp-empty.png")
# note box CSS x 418.8..953.6, y 737.8..769.8
x0,x1,y0,y1=[int(v*D) for v in (418.8,953.6,737.8,769.8)]
reg=tp[y0:y1,x0:x1].astype(int)
bg=np.median(reg[:, -60:-10].reshape(-1,3),axis=0)
print("input bg (right end)", bg)
# text columns: pixels deviating from bg
dev=np.abs(reg-bg).sum(axis=2)>40
cols=np.where(dev[6:-6].any(axis=0))[0]
print("text cols css", (x0+cols.min())/D, (x0+cols.max())/D)
rows=np.where(dev[:, 8:-8].any(axis=1))[0]
print("border/text rows css", (y0+rows.min())/D, (y0+rows.max())/D)
rege=em[y0:y1,x0:x1].astype(int)
deve=np.abs(rege-bg).sum(axis=2)>40
cols2=np.where(deve[6:-6].any(axis=0))[0]
print("placeholder cols css", (x0+cols2.min())/D, (x0+cols2.max())/D)
# whole-frame diff between tp-empty and tp
d=np.abs(tp.astype(int)-em.astype(int)).sum(axis=2)>24
ys,xs=np.where(d)
print("diff bbox css", xs.min()/D, ys.min()/D, xs.max()/D, ys.max()/D, "n", len(xs))
# diff between new and tp-empty
nw=load("public/assets/school/ui/andi-ip-detail-new.png")
d2=np.abs(nw.astype(int)-em.astype(int)).sum(axis=2)>24
ys,xs=np.where(d2)
print("new->tpempty diff bbox css", xs.min()/D, ys.min()/D, xs.max()/D, ys.max()/D, "n", len(xs))
# clusters of diff rows
rowsum=d2.sum(axis=1); bands=[]; inb=False
for y,v in enumerate(rowsum):
    if v>0 and not inb: start=y; inb=True
    if v==0 and inb: bands.append((start/D,y/D)); inb=False
print("bands", bands[:12])
# typed text extent inside the note field (border excluded)
xa,xb,ya,yb=[int(v*D) for v in (424,948,742,766)]
r=tp[ya:yb,xa:xb].astype(int)
dv=np.abs(r-np.array([12,33,69])).sum(axis=2)>45
c=np.where(dv.any(axis=0))[0]
print("typed text css x", (xa+c.min())/D, (xa+c.max())/D)
r=em[ya:yb,xa:xb].astype(int)
dv=np.abs(r-np.array([12,33,69])).sum(axis=2)>45
c=np.where(dv.any(axis=0))[0]
print("placeholder css x", (xa+c.min())/D, (xa+c.max())/D)
