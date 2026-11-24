# Sambungan tambalan → master di ruang YUV (dekode keduanya, bandingkan frame yang sama dan frame berurutan).
import subprocess, numpy as np
def frames(p, start, n, trim=None):
    vf = f"select='between(n\\,{start}\\,{start+n-1})',format=yuv420p"
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-vf",vf,"-vsync","0","-f","rawvideo","-pix_fmt","yuv420p","-"],capture_output=True,check=True).stdout
    sz = 2560*1440*3//2
    return [np.frombuffer(raw[i*sz:(i+1)*sz],np.uint8).astype(float) for i in range(len(raw)//sz)]
def psnr(a,b):
    m=((a-b)**2).mean(); return 99.0 if m==0 else 10*np.log10(255**2/m)
L=frames("out/school/loop/v90-loopin-2k.mp4", 30, 30)
M=frames("out/v90/final/SENTINEL-90s-2K60-master.mp4", 30, 32)
for k in (5, 10, 20, 29):
    print(f"frame {30+k}: patch vs master {psnr(L[k],M[k]):.2f} dB | master consecutive {psnr(M[k],M[k+1]):.2f} dB | Y mean patch {L[k][:2560*1440].mean():.3f} master {M[k][:2560*1440].mean():.3f}")
print(f"splice: patch f59 → master f60 {psnr(L[29],M[30]):.2f} dB (master f59→f60 {psnr(M[29],M[30]):.2f} dB)")
