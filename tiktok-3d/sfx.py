import numpy as np, wave
sr=48000; dur=19.0; out=np.zeros(int(sr*dur))
rng=np.random.default_rng(1)
def add(t,sig):
    i=int(t*sr); out[i:i+len(sig)]+=sig[:len(out)-i]
def thud(f=70,d=0.35,a=0.55):
    n=int(sr*d); tt=np.arange(n)/sr
    s=np.sin(2*np.pi*f*tt*(1+0.6*np.exp(-tt*30)))*np.exp(-tt*14)
    s+=rng.normal(0,1,n)*np.exp(-tt*60)*0.25
    return s*a
def pop(f=900,d=0.12,a=0.22):
    n=int(sr*d); tt=np.arange(n)/sr
    return np.sin(2*np.pi*f*tt*(1-0.4*tt/d))*np.exp(-tt*40)*a
def whoosh(d=0.5,a=0.18):
    n=int(sr*d); tt=np.arange(n)/sr
    s=rng.normal(0,1,n); s=np.convolve(s,np.ones(30)/30,'same')
    env=np.sin(np.pi*tt/d)**2
    return s*env*a*3
def clunk(a=0.5):
    s=thud(110,0.5,a); p=pop(320,0.2,0.2); s[:len(p)]+=p; return s
for i in range(10): add(6.15+i*0.52-0.02, thud(85+i*4, 0.28, 0.4))
for t in [0.5,1.3,10.3,10.55,13.55,15.6]: add(t, pop())
for t in [5.45,11.3]: add(t, whoosh(0.7,0.22))
add(12.2, pop(500,0.2,0.25))
for t in [13.05,13.15]: add(t, thud(120,0.25,0.3))
add(11.35, thud(45,1.0,0.5))
add(16.8, clunk())
# street ambience 0-5.8: low filtered noise + passing car swell
n=int(sr*5.8); tt=np.arange(n)/sr
amb=np.convolve(rng.normal(0,1,n),np.ones(200)/200,'same')*3
amb*=0.08*(0.6+0.4*np.sin(2*np.pi*tt/2.7)**2)*np.clip((5.8-tt)/0.6,0,1)*np.clip(tt/0.3,0,1)
out[:n]+=amb
out=np.tanh(out*1.2)*0.8
w=wave.open('sfx.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
