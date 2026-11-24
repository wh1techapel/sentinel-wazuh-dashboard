# Sambungan loop: akhir teaser (1080p) → pembuka V90 hasil tambalan (2K diskala ke 1080p, lanczos) → master asli (2K→1080p).
import subprocess, numpy as np
def load(p, scale=False, ss=None):
    args=["ffmpeg","-v","error"]
    if ss is not None: args+=["-ss",str(ss)]
    args+=["-i",p,"-frames:v","1"]
    if scale: args+=["-vf","scale=1920:1080:flags=lanczos"]
    args+=["-f","rawvideo","-pix_fmt","rgb24","-"]
    raw=subprocess.run(args,capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(1080,1920,3).astype(float)
def psnr(a,b):
    m=((a-b)**2).mean(); return 99.0 if m==0 else 10*np.log10(255**2/m)
def luma(a): return (0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]).mean()
S="out/school/seam/"
e1=load(S+"schoolend/f2338.png"); e2=load(S+"schoolend/f2339.png")
L={k:load(S+f"loopin2k/f{k:04d}.png",scale=True) for k in (0,1,2,20,33,40,59)}
M="out/v90/final/SENTINEL-90s-2K60-master.mp4"
m40=load(M,scale=True,ss=40/60+0.001); m59=load(M,scale=True,ss=59/60+0.001); m60=load(M,scale=True,ss=60/60+0.001); m0=load(M,scale=True,ss=0)
print("luma teaser f2338 %.2f f2339 %.2f | loopin f0 %.2f f1 %.2f f20 %.2f f40 %.2f | master f0 %.2f f40 %.2f f60 %.2f" % (luma(e1),luma(e2),luma(L[0]),luma(L[1]),luma(L[20]),luma(L[40]),luma(m0),luma(m40),luma(m60)))
print("PSNR teaser f2338→f2339 %.2f | teaser f2339→loopin f0 %.2f | loopin f0→f1 %.2f" % (psnr(e1,e2),psnr(e2,L[0]),psnr(L[0],L[1])))
print("PSNR loopin f40 vs master f40 %.2f | loopin f59 vs master f59 %.2f | loopin f59 → master f60 %.2f | master f59→f60 %.2f" % (psnr(L[40],m40),psnr(L[59],m59),psnr(L[59],m60),psnr(m59,m60)))
