import json,wave,math,numpy as np
from numpy import pi,sin,cos,exp,clip,sqrt
sr=48000;N=int(28.5*sr);t=np.arange(N)/sr
rng=np.random.default_rng(3606)
seq=json.load(open('timeline.json')); samples=np.arange(len(seq))/24
def interp(v):return np.interp(t,samples,v)
def field(j):return interp([v[j] for v in seq])
clock=field(0);nose=field(7);door=field(8);aim=field(1);level=field(2);dist=field(6)
def gate(a,b,x=t):
 k=clip((x-a)/(b-a),0,1)
 return k*k*(3-2*k)
def near(a,b,w=.35):return gate(a-w,a)*gate(b+w,b)
def env(x,w):return exp(-.5*((t-x)/w)**2)
def band(lo,hi,n=N):
 f=np.fft.rfftfreq(n,1/sr)
 z=np.fft.rfft(rng.standard_normal(n))
 v=np.fft.irfft(z*gate(.67*lo,lo,f)*gate(hi*1.5,hi,f),n)
 return v/v.std()
def texture(a,b,n):return np.interp(t,np.arange(math.ceil(28.5*n)+1)/n,rng.uniform(a,b,math.ceil(28.5*n)+1))
def phase(f):return 2*pi/sr*np.cumsum(f)
out=np.zeros((N,2),dtype=np.float64)
def pan(w,p=0,at=0):
 j=int(at*sr);k=min(N-j,len(w))
 if k<=0:return
 out[j:j+k,0]+=(w*sqrt(1-p))[:k]
 out[j:j+k,1]+=(w*sqrt(1+p))[:k]
def pair(lo,hi,vol):
 for j in (0,1):out[:,j]+=band(lo,hi)*vol
# Underpass air and distant traffic. Crossfade as the lens goes below the road.
under=gate(1.25,-3.5,level)
road=(1-.84*under)*(.48+.52*gate(105,34,dist))
pair(68,153,.013*texture(.6,1.25,2))
pair(225,470,.006*texture(.4,1.2,1.6))
pair(800,1950,road*.0054)
pair(3200,6300,road*.0017)
pair(180,860,under*.007)
# Follow each vehicle in the near lanes. Panning and tyre noise use its distance to the camera.
cars={}
for j,row in enumerate(seq):
 for x,z,a,k in row[-1]:
  key=(a,k,round(z if a!=-pi/2 else x,2))
  cars.setdefault(key,[]).append((j,x,z))
for key,track in cars.items():
 if len(track)<10:continue
 j,x,z=np.array(track).T; j=j.astype(int)
 cx=np.array([seq[i][1] for i in j])
 speed=np.minimum(1,np.hypot(np.gradient(x),np.gradient(z))*24/5.7)
 weights=(.18+.82*speed)*np.exp(-((x-cx)/11)**2-((z-8)/9)**2)
 weights*=gate(28,19,np.abs(x))*gate(16,10,np.abs(z))
 w=np.zeros(len(seq));w[j]=weights
 if max(w)<.18:continue
 start=max(0,int(j[0]*sr/24));end=min(N,int((j[-1]+1)*sr/24));n=end-start
 u=t[start:end];amp=np.interp(u,samples,w)*road[start:end]
 p=np.interp(u,j/24,.8*np.tanh((x-cx)/9))
 hz=rng.uniform(65,91)*np.interp(u,j/24,1+.26*speed+.08*np.tanh((cx-x)/6))
 v=phase(hz)
 pan(amp*(.011*band(180,780,n)+.006*band(700,2900,n)+.012*sin(v)+.006*sin(2*v)),p,start/sr)
# Two distant, short horn calls
for at,p,dur in [(7.97,.46,.24),(8.34,.46,.12),(2.09,-.57,.22)]:
 n=int(.72*sr);u=np.arange(n)/sr;v=0
 for f in (384,482):
  ph=2*pi*f*(u+.000065*sin(11*u))
  v+=sin(ph)+.37*sin(2*ph)+.13*sin(3*ph)
 w=gate(0,.035,u)*gate(dur+.055,dur,u)*v*(.014 if at>5 else .006)
 for i,g in enumerate([1,.23,.1]):pan(g*w,p*(-1)**i,at+i*.095)
# Motor and rail bed
elapsed=(clock+6)%31-10
speed=clip(np.maximum(-.98*elapsed,1.06*(elapsed-9)),0,10)
inrange=gate(-46,-8,nose)*gate(70,40,nose)
amp=(.29+.71*under)*inrange
rolling=amp*gate(0,1,speed)*(.22+speed*.108)
p=.62*np.tanh((nose-16-aim)/17)
pan(band(38,113)*.05*rolling,p)
pair(108,325,rolling*.024*texture(.72,1.14,9))
pair(420,1820,rolling*.015*texture(.39,1.21,7))
pair(1300,5300,rolling*.005)
motor=phase(82+speed*19+sin(3*t))
pan((sin(motor)+.38*sin(2*motor)+.12*sin(4*motor))*.018*amp*gate(.05,1.2,speed),p)
# Wheelsets crossing joints at the same positions as the carriage bogies
for dx in [2.28,4.12,14.28,16.12,20.93,22.77,32.93,34.77]:
 for x in [-18,-7,4,15,26]:
  a=nose-dx-x
  for k in np.flatnonzero((a[:-1]<0)&(a[1:]>=0)):
   if speed[k]<.8:continue
   u=np.arange(int(.24*sr))/sr
   w=band(190,1530,len(u))*exp(-55*u)*.78+sin(2*pi*98*u)*exp(-24*u)
   gain=amp[k]*(.016+.005*speed[k])*exp(-((x-aim[k])/17)**2)
   pan(w*gain,.64*np.tanh((x-aim[k])/10),k/sr)
# Air brakes and a two-note descending door warning
pair(980,4450,.010*env(3.49,.32)+.008*env(4.49,.4)+.016*env(11.23,.37)+.012*env(12.42,.43))
pair(1600,3200,.014*env(23.85,.73))
for at,f in [(10.44,988),(10.75,784)]:
 u=np.arange(2*sr)/sr
 w=(sin(f*2*pi*u)+.18*sin(2.002*f*2*pi*u)+.086*sin(3.001*f*2*pi*u))*gate(0,.009,u)*exp(-5.9*u)
 for j,c in enumerate([.063,.018,.010,.006,.003]):pan(c*w,(-1)**j*.24,at+j*.081)
for at in [11.84,11.96]:
 u=np.arange(int(.36*sr))/sr
 pan((.032*band(190,720,len(u))+.024*sin(2*pi*124*u))*exp(-u*28),-.1,at)
# Original, quiet electric-piano theme
def note(at,midi,dur,vol,p):
 n=int(dur*sr);u=np.arange(n)/sr;f=440*2**((midi-69)/12)
 for k,tune in enumerate([.9989,1.0011]):
  v=2*pi*f*tune*u
  a=sin(v+.32*exp(-3.2*u)*sin(v*2.001))+.21*exp(-.9*u)*sin(2.006*v)+.067*exp(-1.7*u)*sin(3.01*v)
  w=a*vol*.5*gate(0,.018,u)*exp(-u*3.45/dur)*gate(dur,dur-.48,u)
  pan(w,p+.22*(-1)**k,at)
  pan(w*.21,-p,at+.217)
  pan(w*.101,p,at+.434)
for start,keys in [(.24,[38,45,53,60,64]),(4.29,[34,41,53,57,60]),(8.34,[41,48,52,57,60]),(12.39,[36,43,52,55,62]),(16.44,[34,41,48,53,57]),(20.49,[36,43,52,55,62]),(24.54,[38,45,53,60,64])]:
 for i,m in enumerate(keys):note(start+.063*i,m,5.7,.043 if i<2 else .029,(i-2)*.17)
for at,m in [(1.76,69),(2.27,72),(3.28,76),(5.81,72),(6.82,69),(8.85,67),(13.89,64),(14.4,67),(15.42,69),(16.95,65),(20.95,67),(22.01,69),(22.54,72),(23.55,76),(25.12,69),(26.13,62)]:
 note(at,m,3.2,.036 if at<11 or at>20 else .026,.13)
out*= (gate(0,.45)*gate(28.48,27.27))[:,None]
out=np.tanh(out*2.29)*.91
with wave.open('soho.wav','wb') as f:
 f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((out*32767).astype('<i2').tobytes())
print('peak/rms',np.max(abs(out)),np.sqrt(np.mean(out**2)))
