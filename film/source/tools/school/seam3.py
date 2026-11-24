import subprocess, numpy as np
def load(p, ss=None, w=2560, h=1440):
    args=["ffmpeg","-v","error"]+(["-ss",str(ss)] if ss is not None else [])+["-i",p,"-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"]
    raw=subprocess.run(args,capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(h,w,3).astype(float)
def psnr(a,b):
    m=((a-b)**2).mean(); return 99.0 if m==0 else 10*np.log10(255**2/m)
S="out/school/seam/"
M="out/v90/final/SENTINEL-90s-2K60-master.mp4"
for f in (40,59,60):
    png=load(S+f"v90png2k/f{f:04d}.png"); mst=load(M,ss=f/60+0.001)
    msg=f"f{f}: V90png vs master {psnr(png,mst):.2f} dB, luma png {png.mean():.2f} master {mst.mean():.2f}"
    if f in (40,59):
        li=load(S+f"loopin2k/f{f:04d}.png"); msg+=f" | loopin vs V90png {psnr(li,png):.2f} dB"
    print(msg)
