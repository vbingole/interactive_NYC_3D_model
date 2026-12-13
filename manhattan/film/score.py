"""City in Motion. Original 48 beat cue and synthesized sound design."""
import wave
from pathlib import Path
import numpy as np

R, B, tau = 48000, .625, 2*np.pi
rng=np.random.default_rng(513)
master=np.zeros((R*30,2))
keys=np.zeros_like(master)
def time(d):
    return np.arange(round(d*R))/R
def hz(n):
    return 440*2**((n-69)/12)
def ramp(x):
    return np.clip(x,0,1)
def noise(t,lo,hi):
    f=np.fft.rfftfreq(len(t),1/R)
    y=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*((f>lo)&(f<hi)),n=len(t))
    return y/y.std()
def add(s,y,vol,pan=0,bus=master):
    j=int(round(s*R))
    out=bus[j:j+len(y)]
    out+=y[:len(out),None]*(vol*np.sqrt([1-pan,1+pan]))

def pluck(s,n,v,pan):
    t=time(2.3)
    p=tau*hz(n)*t
    y=np.sin(p+.52*np.exp(-13*t)*np.sin(2.003*p))+.25*np.sin(2.004*p)*np.exp(-3*t)+.11*np.sin(3.01*p)*np.exp(-6*t)
    add(s,y*ramp(t/.005)*np.exp(-3*t),v,pan,keys)

# The harmony follows the shots. The top part comes back an octave higher over the park.
parts=[
 (0,26,[50,57,60,64,65]),(6,34,[46,53,57,60,65]),(10,29,[48,53,57,60,64]),
 (14,24,[48,55,60,62,64]),(18,26,[50,57,60,64,65]),(22,34,[46,53,57,60,65]),
 (26,31,[43,50,53,57,62]),(30,24,[48,55,58,62,64]),(34,34,[46,53,57,60,65]),
 (38,24,[48,55,60,62,64]),(42,26,[50,57,60,64,65])]
for j,(start,root,chord) in enumerate(parts):
    dur=((parts[j+1][0] if j+1<len(parts) else 48)-start)*B
    t=time(dur+1.25)
    gain=.56 if 26<=start<34 else 1
    swell=ramp(t/.62)**.8*ramp((dur+1.25-t)/1.4)**2
    for k,m in enumerate(chord):
        for side in [-1,1]:
            p=tau*hz(m)*(1+side*.0019)*t+rng.uniform(0,tau)
            add(start*B,(np.sin(p)+.28*np.sin(2*p)+.13*np.sin(3*p)+.06*np.sin(4*p))*swell,.028*gain,side*.64)
    t=time(dur)
    p=tau*hz(root)*t
    add(start*B,(np.sin(p)+.32*np.sin(2*p)+.13*np.sin(3*p))*ramp(t/.09)*ramp((dur-t)/.24)*(.74+.26*ramp((t%B)/.26)),.22*gain)
    if start not in (0,26,30,42):
        for i,k in enumerate([0,2,4,1,3,2,1,3]):
            pluck((start+i*.5)*B,chord[k]+(12 if start>=34 else 0),.068 if i%3==0 else .043,.37*(-1)**i)

for b,n in [(0,69),(1.5,76),(2,77),(3,72),(4.5,69),(6,77),(7.5,76),(9,72),
            (10,69),(11.5,67),(13,65),(14,67),(16,72),(17.5,76),(18,77),(19.5,76),
            (21,69),(22,72),(23.5,69),(24,65),(34,81),(35.5,76),(36,77),(37,72),
            (38,79),(39.5,76),(40,72),(41,67),(42,69),(42.5,76),(43,77),(44.5,74)]:
    pluck(b*B,n,.114,-.11)
for i in range(1,9):
    delay=round(R*B*.75*i)
    master[delay:]+=keys[:-delay,::(-1)**i]*.44**i
master+=keys

for b in [0,4,6,7.5,9,10,11.5,13,14,15.5,17,18,19.5,21,22,23,23.5,24,26,30,32.5,33.5,34,35.5,37,38,39.5,41,42]:
    t=time(.63)
    y=np.sin(tau*(48*t+2.25*(1-np.exp(-46*t))))*np.exp(-8*t)*ramp(t/.002)
    add(b*B,y,.47 if b%2==0 else .28)
for b in [8,12,16,20,22.75,24,32,36,40]:
    t=time(.45)
    add(b*B,(noise(t,900,8600)*.48+np.sin(tau*(176*t+.68*(1-np.exp(-62*t)))))*np.exp(-17*t)*ramp(t/.001),.18)
for b in np.arange(6,42,.25):
    if 24<=b<32 or (b%1==.25 and int(b)%2==0):continue
    t=time(.145)
    add(b*B,noise(t,7800,15500)*np.exp(-t*(39 if b%1==.5 else 85))*ramp(t/.002),.031 if b%1==.5 else .014,rng.uniform(-.5,.5))
# Air, rail wheels, paired expansion joints, pneumatic doors and a two-tone chime.
for b in [6,10,18,24,26,34,38,42]:
    t=time(2.1)
    for side in [-1,1]:
        add(b*B-1.22,noise(t,125,1550)*np.exp(-abs(t-1.22)*4),.044,side*.76)
for side in [-1,1]:
    t=time(6.25)
    env=np.interp(t,[0,1.1,1.9,2.9,3.75,5.6,6.25],[0,.46,1,.08,.24,.83,0])
    add(15,env*(noise(t,50,136)+.23*noise(t,340,1280)+.07*noise(t,1500,3600)),.078,side*.8)
    t=time(.82)
    add(17.6,noise(t,1600,6000)*np.sin(np.pi*t/.82)**3,.022,side*.75)
for s in [16.2,16.51,16.9,17.4,19.42,19.92,20.33,20.68,20.99]:
    for dt in [0,.087]:
        t=time(.19)
        add(s+dt,noise(t,140,840)*np.exp(-28*t)*ramp(t/.002),.094)
for s,n in [(18.26,79),(18.63,76)]:
    pluck(s,n,.098,.27)
    t=time(.8)
    add(s,np.sin(tau*hz(n)*t)*ramp(t/.01)*np.exp(-4*t),.067)
t=time(30)
master=np.tanh(master*1.62)*.89*(ramp(t/.045)*ramp((30-t)/1.65)**1.5)[:,None]
out=Path(__file__).resolve().parent/'build/score.wav'
out.parent.mkdir(exist_ok=True)
with wave.open(str(out),'wb') as f:
    f.setparams((2,2,R,0,'NONE','NONE'))
    f.writeframes((master*32767).astype('<i2').tobytes())
