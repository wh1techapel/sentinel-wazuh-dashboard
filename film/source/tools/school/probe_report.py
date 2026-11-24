# Kotak wordmark SENTINEL di kepala laporan insiden (piksel terang di kanan atas) + IP di judul laporan dan profil IP.
import subprocess, numpy as np
D=2.4
def load(p,h=2160):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(h,3840,3)
r=load("public/assets/school/ui/andi-report.png")
reg=r[int(140*D):int(230*D), int(1300*D):int(1580*D)].astype(int)
br=reg.sum(axis=2)>540
ys,xs=np.where(br)
print("wordmark css", 1300+xs.min()/D, 140+ys.min()/D, 1300+xs.max()/D, 140+ys.max()/D)
# judul laporan (baris teks terang besar di kiri atas)
reg=r[int(180*D):int(225*D), int(280*D):int(900*D)].astype(int)
br=reg.sum(axis=2)>560
ys,xs=np.where(br)
print("title css", 280+xs.min()/D, 180+ys.min()/D, 280+xs.max()/D, 180+ys.max()/D)
cols=np.where(br.any(axis=0))[0]
gaps=[(cols[i]/D+280, cols[i+1]/D+280) for i in range(len(cols)-1) if cols[i+1]-cols[i]>int(5*D)]
print("title word gaps css", [(round(a,1),round(b,1)) for a,b in gaps])
