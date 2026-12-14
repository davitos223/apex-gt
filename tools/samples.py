# Render the two supplied recordings into pitch-stabilised, cycle-aligned loops.
import numpy as np, scipy.signal as s,scipy.io.wavfile as w
from pathlib import Path
import subprocess
out=Path('dist/gt3')
out.mkdir(exist_ok=True,parents=True)
for fmt,bank in [('mp3',[('idle',79,1.9,1300),('warm',141.15,1.45,2055),('low',336.45,1.15,2600),('mid',326.52,.72,3290),('rise',262.56,1.3,4450),('pull',381.1,1.15,5730),('rush',606.32,.68,6650),('top',559.86,.49,7580)]),('mp4',[('lift',17.72,.92,5340),('drive',87.5,.9,5820),('dash',79.56,.91,6610),('limit',31.02,.92,7330)])]:
 r=32000
 file=next(Path('../upload').glob('*.'+fmt))
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(file),'-ac','1','-ar',str(r),'-f','f32le','-']),dtype='<f4')
 x=s.sosfilt(s.butter(3,52 if fmt=='mp3' else 87,'highpass',fs=r,output='sos'),x)
 def save(name,y):
  z=np.tanh(y*.24/np.std(y))
  w.write(out/(name+'.wav'),r,(z*32000).astype('int16'))
 for name,start,length,rpm in bank:
  y=x[int(r*start):int(r*(start+length))]
  times=np.arange(0,len(y),640); fit=[]
  for i in times:
   a=x[int(r*start)+i-2400:int(r*start)+i+2400]
   p=abs(np.fft.rfft(a*np.hanning(len(a)),r))
   g=np.arange(.92*rpm,1.08*rpm,2)
   idx=np.rint(g[:,None]*np.arange(2,19)/120).astype(int)
   score=np.log1p(p[idx]/np.mean(p[90:1100])).sum(axis=1)-((g/rpm-1)/.045)**2
   fit.append(g[score.argmax()])
  rate=np.interp(np.arange(len(y)),times,s.savgol_filter(fit,11,2))/rpm
  ph=np.cumsum(rate)
  y=np.interp(np.arange(int(ph[-1])),ph,y)
  n=int(.095*r);period=r*120/rpm
  best=(-99,0)
  for k in range(3,12):
   center=round(period*(int((len(y)-n)/period)-k+3))
   if center<.61*len(y):continue
   for j in range(center-14,center+15):
    if j+n>len(y):continue
    corr=np.dot(y[:n],y[j:j+n])/np.linalg.norm(y[:n])/np.linalg.norm(y[j:j+n])
    best=max(best,(corr-.012*k,j))
  j=best[1];assert j>0
  u=np.linspace(0,np.pi/2,n)
  z=y[:j].copy();z[:n]=y[j:j+n]*np.cos(u)+y[:n]*np.sin(u)
  save(name,z);print(name,len(z)/r,round(best[0],2))
 for name,start,end in ([('fire',6.73,7.94),('outside',558.6,563.2)] if fmt=='mp3' else [('shift',32.39,32.61),('inside',28,33.8)]):
  y=x[int(start*r):int(end*r)].copy();n=int(min(.06,len(y)/r*.12)*r);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);save(name,y)
