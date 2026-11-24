# Uji kompatibilitas pemutaran (pengganti mendengar langsung — Claude tidak bisa mendengar):
#  1) mono: loudness campuran stereo vs dijumlah mono (pembatalan fase pad supersaw?)
#  2) speaker kecil/TV: HP 200 Hz + LP 7 kHz, lalu jarak narasi vs musik+SFX per kalimat (pita vokal)
#  3) headphone: korelasi L/R musik (lebar stereo wajar, tidak ekstrem)
import json, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter
SR = 48000
def kw(x):
    b1=[1.53512485958697,-2.69169618940638,1.19839281085285]; a1=[1.0,-1.69065929318241,0.73248077421585]
    b2=[1.0,-2.0,1.0]; a2=[1.0,-1.99004745483398,0.99007225036621]
    return lfilter(b2,a2,lfilter(b1,a1,x,axis=0),axis=0)
def lufs(x):
    k=kw(x); blk,hop=int(.4*SR),int(.1*SR)
    z=np.array([np.sum(np.mean(k[i:i+blk]**2,axis=0)) for i in range(0,len(k)-blk,hop)])
    l=-0.691+10*np.log10(z+1e-15); z=z[l>-70]; r=-0.691+10*np.log10(z.mean())-10
    z2=z[(-0.691+10*np.log10(z))>r]; return -0.691+10*np.log10(z2.mean())
d="public/assets/audio/school/"
mix,_=sf.read(d+"school-mix.wav"); mus,_=sf.read(d+"school-music.wav"); sfx,_=sf.read(d+"school-sfx.wav"); vo,_=sf.read(d+"school-voice.wav")
mono=np.repeat(mix.mean(axis=1,keepdims=True),2,axis=1)
mm=np.repeat(mus.mean(axis=1,keepdims=True),2,axis=1)
res={"mix_stereo_lufs":round(lufs(mix),2),"mix_mono_lufs":round(lufs(mono),2),
     "music_stereo_lufs":round(lufs(mus),2),"music_mono_lufs":round(lufs(mm),2),
     "music_LR_correlation":round(float(np.corrcoef(mus[:,0],mus[:,1])[0,1]),3)}
sos=np.vstack([butter(4,200/(SR/2),"high",output="sos"),butter(4,7000/(SR/2),"low",output="sos")])
band=lambda x: sosfilt(butter(3,[300/(SR/2),4000/(SR/2)],"band",output="sos"),sosfilt(sos,x,axis=0),axis=0)
al=json.load(open("src/school/vo-alignment.json"))
rows=[]
for L in al["lines"]:
    a,b=int((L["start"]+1.0)*SR),int((L["end"]+1.0)*SR)
    v=band(vo[a:b].mean(axis=1)); bed=band((mus[a:b]+sfx[a:b]).mean(axis=1))
    rows.append((L["id"],round(10*np.log10(np.mean(v**2)/np.mean(bed**2)),1)))
res["small_speaker_speech_margin_db"]=rows
print(json.dumps(res,indent=1))
