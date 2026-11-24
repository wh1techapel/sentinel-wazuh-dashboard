import subprocess, numpy as np
D=2.4
raw=subprocess.run(["ffmpeg","-v","error","-i","public/assets/school/ui/andi-report.png","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
r=np.frombuffer(raw,np.uint8).reshape(2160,3840,3)
for (x,y) in [(1340,180),(1345,160),(1560,200),(1450,200),(1300,175),(1352,195)]:
    print((x,y), r[int(y*D), int(x*D)])
reg=r[int(160*D):int(200*D), int(1350*D):int(1556*D)].reshape(-1,3).astype(int)
vals,counts=np.unique(reg,axis=0,return_counts=True)
print("dominant", vals[counts.argmax()], counts.max()/len(reg))
