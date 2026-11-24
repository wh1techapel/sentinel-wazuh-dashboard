import subprocess, sys, numpy as np
def load(p):
    raw=subprocess.run(["ffmpeg","-v","error","-i",p,"-f","rawvideo","-pix_fmt","gray","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(1080,1920).astype(float)
a=load(sys.argv[1])[590:640, 640:1280]; b=load(sys.argv[2])[590:640, 640:1280]
# centroid of bright pixels per row/col
def cen(img):
    w=np.clip(img-60,0,None)
    ys,xs=np.mgrid[0:img.shape[0],0:img.shape[1]]
    return (xs*w).sum()/w.sum(), (ys*w).sum()/w.sum(), w.sum()
print("A centroid", cen(a)); print("B centroid", cen(b))
# best integer+subpixel shift via FFT phase correlation
F=np.fft.fft2(a-a.mean()); G=np.fft.fft2(b-b.mean())
R=F*np.conj(G); R/=np.abs(R)+1e-9; r=np.fft.ifft2(R).real
i=np.unravel_index(r.argmax(), r.shape); print("peak", i, r.max())
