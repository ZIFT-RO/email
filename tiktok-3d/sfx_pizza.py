import numpy as np, wave
sr=48000; dur=81.6; out=np.zeros(int(sr*dur))
rng=np.random.default_rng(3)
def add(t,sig):
    i=int(t*sr); out[i:i+len(sig)]+=sig[:max(0,len(out)-i)]
def env_noise(n,k=30): return np.convolve(rng.normal(0,1,n),np.ones(k)/k,'same')
def thud(f=70,d=0.35,a=0.55):
    n=int(sr*d); tt=np.arange(n)/sr
    s=np.sin(2*np.pi*f*tt*(1+0.6*np.exp(-tt*30)))*np.exp(-tt*14)+rng.normal(0,1,n)*np.exp(-tt*60)*0.25
    return s*a
def pop(f=900,d=0.12,a=0.2):
    n=int(sr*d); tt=np.arange(n)/sr
    return np.sin(2*np.pi*f*tt*(1-0.4*tt/d))*np.exp(-tt*40)*a
def tick(a=0.18):
    n=int(sr*0.03); tt=np.arange(n)/sr
    return (np.sin(2*np.pi*3200*tt)+rng.normal(0,0.5,n))*np.exp(-tt*300)*a
def whoosh(d=0.5,a=0.2):
    n=int(sr*d); tt=np.arange(n)/sr
    return env_noise(n)*np.sin(np.pi*tt/d)**2*a*3
def engine(d,a=0.08,f=95):
    n=int(sr*d); tt=np.arange(n)/sr
    s=np.sign(np.sin(2*np.pi*f*tt*(1+0.03*np.sin(2*np.pi*3*tt))))*0.5+np.sin(2*np.pi*2*f*tt)*0.3
    s=np.convolve(s,np.ones(12)/12,'same')
    return s*a*np.clip(tt/0.3,0,1)*np.clip((d-tt)/0.4,0,1)
def screech(d=1.0,a=0.12):
    n=int(sr*d); tt=np.arange(n)/sr
    f=2400+300*np.sin(2*np.pi*7*tt)
    return (np.sin(2*np.pi*np.cumsum(f)/sr)+env_noise(n,4)*0.6)*np.sin(np.pi*tt/d)*a
def boom(a=0.6):
    n=int(sr*2.5); tt=np.arange(n)/sr
    return (np.sin(2*np.pi*38*tt)*np.exp(-tt*1.6)+env_noise(n,80)*np.exp(-tt*3)*2)*a
def ambience(t0,t1,a=0.06):
    n=int(sr*(t1-t0)); tt=np.arange(n)/sr
    s=env_noise(n,200)*3*a*(0.6+0.4*np.sin(2*np.pi*tt/2.7)**2)*np.clip(tt/0.4,0,1)*np.clip((t1-t0-tt)/0.4,0,1)
    add(t0,s)
# hook: clock ticks, scooter out, pins pops, collapse
for k in range(12): add(0.1+k*0.5, tick())
add(1.3, engine(2.6,0.09)); add(1.3, whoosh(0.6))
add(3.4, whoosh(1.2,0.25))
for k in range(18): add(4.6+k*0.07, pop(700+k*30,0.1,0.12))
add(6.75, boom(0.5))
ambience(0.0,8.3)
# 1960
ambience(8.3,19.5,0.05)
add(8.95, pop()); add(16.9, pop(600,0.18))
add(15.6, engine(3.9,0.06,70))  # beetle
# idea
add(22.0, pop(800,0.15,0.25)); add(22.4, pop(1000,0.12,0.2))
for k in range(8): add(22.6+k*0.5, tick(0.14))
add(24.8, engine(2.0,0.09)); ambience(19.5,26.8,0.05)
# growth: pins
for k in range(40): add(28.0+k*0.068, pop(650+(k%7)*90,0.09,0.11))
add(31.4, pop(500,0.2,0.22)); add(27.0, whoosh(1.0,0.2))
# chase
add(34.5, engine(11.1,0.1,105)); ambience(34.5,45.6,0.07)
for k in range(22): add(34.6+k*0.5, tick(0.12))
add(41.6, pop(500,0.25,0.3))
# red light
add(45.6, engine(2.2,0.1,110)); add(46.4, screech(1.4,0.13)); add(47.2, thud(60,0.6,0.35))
# 1993
for k in range(20): add(53.9+k*0.1, tick(0.1))
add(58.9, thud(90,0.5,0.6)); add(59.2, thud(140,0.3,0.3))
# BREAK: silence then low boom
add(60.8, boom(0.75))
n=int(sr*7.0); tt=np.arange(n)/sr
add(60.8, np.sin(2*np.pi*55*tt)*0.05*np.clip(tt/1,0,1)*np.clip((7-tt)/1,0,1))
# hall: airy pad
n=int(sr*13.8); tt=np.arange(n)/sr
pad=sum(np.sin(2*np.pi*f*tt) for f in [110,164.8,220,329.6])*0.02*np.clip(tt/2,0,1)*np.clip((13.8-tt)/1.5,0,1)
add(67.8,pad); add(77.5, thud(55,1.2,0.45))
out=np.tanh(out*1.2)*0.8
w=wave.open('sfx_pizza.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
