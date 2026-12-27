import numpy as np,wave
SR=48000;L=66;N=SR*L;out=np.zeros((N,2));wet=np.zeros((N,2));rng=np.random.default_rng(3)
def put(sig,t,pan=0,g=1,w=.35):
    i=int(t*SR);n=min(len(sig),N-i)
    if n<=0:return
    st=np.stack([sig[:n]*np.cos((pan+1)*np.pi/4),sig[:n]*np.sin((pan+1)*np.pi/4)],1)*g;out[i:i+n]+=st;wet[i:i+n]+=st*w
f=lambda m:440*2**((m-69)/12)
def pluck(m,d=2.2):
    t=np.arange(int(d*SR))/SR;x=sum(a*np.sin(2*np.pi*f(m)*k*t)*np.exp(-t*(2.4+k*1.9)) for k,a in((1,1),(2,.32),(3,.12),(4.02,.05)));return x*np.minimum(1,t/.004)
def pad(ms,d):
    t=np.arange(int(d*SR))/SR;x=np.zeros((len(t),2))
    for m in ms:
        for c,de in((0,-.05),(1,.05),(0,.02),(1,-.02)):
            p=rng.random()*6.28;x[:,c]+=np.sin(2*np.pi*f(m+de)*t+p)+.25*np.sin(4*np.pi*f(m+de)*t+p)
    e=np.minimum(1,t/1.3)*np.minimum(1,(d-t)/1.5);return x*e[:,None]/len(ms)
def noise(d,lo,hi,peak=.3):
    n=int(d*SR);X=np.fft.rfft(rng.standard_normal(n));fr=np.fft.rfftfreq(n,1/SR);X*=np.exp(-((np.log(np.maximum(fr,1))-np.log((lo*hi)**.5))/np.log(hi/lo)*2)**2);x=np.fft.irfft(X,n);x/=np.abs(x).max();t=np.linspace(0,1,n);return x*np.where(t<peak,(t/peak)**2,((1-t)/(1-peak))**2)
B=60/100 # beat
CH=[[53,57,60,64],[48,55,59,64],[55,59,62,66-0],[52,57,60,67]]
CH=[[53,57,60,64],[48,55,60,64],[45,55,60,64],[43,55,59,62]]
bar=4*B
for i in range(28):
    t0=i*bar
    c=CH[i%4]
    if t0<63.5:
        p=pad(c,bar+1.6);j=int(t0*SR);n=min(len(p),N-j);out[j:j+n]+=p[:n]*.085;wet[j:j+n]+=p[:n]*.05
    if 2.8<t0+.01<63:
        for k,(st,oc) in enumerate([(0,12),(2,12),(1,24),(3,12),(2,24),(1,12),(3,12),(0,24)]):
            put(pluck(c[st]+oc),t0+k*B/2,pan=(-.45,.4,-.2,.25)[k%4],g=.075*(1 if k%2==0 else .7))
        t=np.arange(int(1.9*SR))/SR;put(np.sin(2*np.pi*f(c[0]-12)*t)*np.exp(-t*1.5)*np.minimum(1,t/.01),t0,g=.17,w=.05)

def thump(t,g=.3):
    x=np.arange(int(.5*SR))/SR;put(np.sin(2*np.pi*(62*x+9*(1-np.exp(-x*22))))*np.exp(-x*9),t,g=g,w=.2)
def tick(t):put(pluck(88,.5),t+.05,pan=.1,g=.05,w=.2);put(noise(.03,2200,7000,.1),t+.04,g=.05,w=.1)
def rise(t,g=.055):put(noise(.7,300,2400,.55),t,g=g)
thump(.2,.24)
for k,m in enumerate((60,64,67,72)):put(pluck(m,3),.2+k*.07,pan=(k-2)*.2,g=.06)
put(noise(1.0,250,1800,.6),2.1,g=.07)
for t in (6.7,12.45,16.65,23.75,24.95,29.95,31.3,36.7,41.2,44.4,52.1,53.1,55.45,58.9,61.2):tick(t)
for t in (6.9,12.7,14.9,16.9,35.4,36.95,42.7,45.7,48.9,55.7,57.35,60.1):rise(t,.04)
for t in (8.8,10.15):put(noise(.45,1200,6500,.35),t,g=.09)
for t in (3.8,4.8,19.8,49.95,51.1):put(noise(.6,300,1800,.4),t,g=.045)
for t,p in ((18.95,.5),(21.6,.5),(26.2,.5),(27.05,.5),(27.85,.5),(47.1,-.55),(48.25,.55)):put(noise(.4,500,3500,.4),t,pan=p,g=.08)
for k in range(4):put(pluck((67,72,76,79)[k],1.4),24.0+k*.06,pan=(k-1.5)*.3,g=.04)
thump(32.6,.3);put(noise(.12,300,1500,.1),32.6,g=.08)
for k,m in enumerate((72,76,79,84)):put(pluck(m,2),33.2+k*.07,pan=(k-2)*.2,g=.05)
for t in (38.3,59.05):
    for k,m in enumerate((79,86)):put(pluck(m,1.4),t+k*.11,g=.055)
if True:put(pluck(76,1.5),41.7,g=.045)
for k in range(17):put(noise(.03,2200,7000,.1),53.4+k*1.3/17,pan=.1,g=.035,w=.1)
for k in range(6):put(pluck([72,76,79,84,88,91][k],1.2),55.85+k*.06,pan=(k%3-1)*.4,g=.035)
put(noise(.8,900,5000,.3),61.3,g=.05)
put(noise(.6,700,3800,.4),62.8,g=.06);thump(63.3,.2)
for k,m in enumerate((60,64,67,72,76)):put(pluck(m,3),63.4+k*.07,pan=(k-2)*.2,g=.07)
p=pad([48,55,60,64],2.9);j=int(63.0*SR);n=min(len(p),N-j);out[j:j+n]+=p[:n]*.1
# hall
n=int(2.4*SR);t=np.arange(n)/SR;ir=rng.standard_normal((n,2))*np.exp(-t*2.9)[:,None];M=N+n
for c in(0,1):
    I=np.fft.rfft(ir[:,c],M);fr=np.fft.rfftfreq(M,1/SR);I*=1/(1+(fr/3200)**2);out[:,c]+=np.fft.irfft(np.fft.rfft(wet[:,c],M)*I,M)[:N]*.028
out*=np.minimum(1,np.arange(N)/SR/.4)[:,None]*np.clip((L-np.arange(N)/SR)/1.0,0,1)[:,None]
out=np.tanh(out/np.abs(out).max()*1.15)*.82
with wave.open('music-howto.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
r=np.sqrt((out**2).reshape(L,-1).mean(1));print(np.round(20*np.log10(r+1e-6)).astype(int))
