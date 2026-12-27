import numpy as np,wave
SR=48000;L=36;N=SR*L;out=np.zeros((N,2));wet=np.zeros((N,2));rng=np.random.default_rng(3)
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
for i in range(15):
    t0=i*bar
    c=CH[i%4]
    if t0<33:
        p=pad(c,bar+1.6);j=int(t0*SR);n=min(len(p),N-j);out[j:j+n]+=p[:n]*.085;wet[j:j+n]+=p[:n]*.05
    if 2.8<t0+.01<33.2:
        for k,(st,oc) in enumerate([(0,12),(2,12),(1,24),(3,12),(2,24),(1,12),(3,12),(0,24)]):
            put(pluck(c[st]+oc),t0+k*B/2,pan=(-.45,.4,-.2,.25)[k%4],g=.075*(1 if k%2==0 else .7))
        t=np.arange(int(1.9*SR))/SR;put(np.sin(2*np.pi*f(c[0]-12)*t)*np.exp(-t*1.5)*np.minimum(1,t/.01),t0,g=.17,w=.05)
# gathering, opening, page turns, swipes, typing, results, fold, end
put(noise(1.5,300,2600,.75),1.6,g=.075)
def thump(t,g=.3):
    x=np.arange(int(.5*SR))/SR;put(np.sin(2*np.pi*(62*x+9*(1-np.exp(-x*22))))*np.exp(-x*9),t,g=g,w=.2)
thump(2.95,.26);put(noise(.5,700,4200,.35),7.6,g=.08)
def ease(x):return 2*x*x if x<.5 else 1-(-2*x+2)**2/2
put(noise(.34,1200,6500,.35),8.42,g=.09)
prev=0
for s in np.arange(9.2,12.1,.002):
    v=int(ease((s-9.2)/2.9)*11+.5)
    if v!=prev:prev=v;put(noise(.24,1400,7000,.3),s,pan=rng.uniform(-.25,.25),g=.075)
put(noise(.9,250,1800,.6),12.8,g=.06)
for a,d in((15.75,-1),(16.85,1),(17.75,-1),(18.35,1),(18.85,-1)):put(noise(.4,500,3500,.5),a+(.3 if a<17 else .12),pan=d*.55,g=.08)
for k in range(19):put(noise(.03,2200,7000,.1),20.65+k*1.3/19,pan=.1,g=.035,w=.1)
for k in range(9):put(pluck([72,76,79,84][k%4]+(12 if k>5 else 0),1.2),22.3+k*.06,pan=(k%3-1)*.4,g=.035)
put(noise(1.1,300,2400,.5),24.7,g=.06);put(noise(1.2,250,1700,.6),29.0,g=.07);thump(30.42,.2);put(noise(.7,900,5000,.3),32.0,g=.045)
put(noise(.6,700,3800,.4),33.8,g=.06);thump(34.6,.18)
for k,m in enumerate((60,64,67,72,76)):put(pluck(m,3),34.35+k*.07,pan=(k-2)*.2,g=.07)
p=pad([48,55,60,64],2.6);j=int(33.4*SR);n=min(len(p),N-j);out[j:j+n]+=p[:n]*.1
# hall
n=int(2.4*SR);t=np.arange(n)/SR;ir=rng.standard_normal((n,2))*np.exp(-t*2.9)[:,None];M=N+n
for c in(0,1):
    I=np.fft.rfft(ir[:,c],M);fr=np.fft.rfftfreq(M,1/SR);I*=1/(1+(fr/3200)**2);out[:,c]+=np.fft.irfft(np.fft.rfft(wet[:,c],M)*I,M)[:N]*.028
out*=np.minimum(1,np.arange(N)/SR/.4)[:,None]*np.clip((L-np.arange(N)/SR)/1.0,0,1)[:,None]
out=np.tanh(out/np.abs(out).max()*1.15)*.82
with wave.open('music.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
r=np.sqrt((out**2).reshape(L,-1).mean(1));print(np.round(20*np.log10(r+1e-6)).astype(int))
