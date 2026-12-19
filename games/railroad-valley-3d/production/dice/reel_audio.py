import numpy as np, sys
from scipy.io import wavfile
from scipy.signal import butter, lfilter
SR=48000; rng=np.random.default_rng(8); SEG=5.5; ROLL=4.0
out=np.zeros(int(SR*SEG*4))
def low(x,f): b,a=butter(2,f/(SR/2)); return lfilter(b,a,x)
def band(x,lo,hi): b,a=butter(2,[lo/(SR/2),hi/(SR/2)],'band'); return lfilter(b,a,x)
def add(sig,t,g):
    i=int(t*SR); n=min(len(sig),len(out)-i); out[i:i+n]+=sig[:n]*g
# one impact voice per material: (partials Hz, decay /s, thud amount, noise band)
MAT=[('copper',[(1480,.5,18),(2310,1,22),(3570,.6,30),(5120,.35,45)],3.5,(300,4000)),
     ('sandstone',[(620,.4,60),(980,.3,80)],5.0,(200,2500)),
     ('obsidian',[(3900,1,14),(6100,.7,18),(8300,.4,26),(2650,.4,12)],2.0,(1500,9000)),
     ('amber',[(1150,.6,40),(1900,.4,55)],4.0,(300,3000))]
for k,(name,parts,thud,nb) in enumerate(MAT):
    t0=k*SEG
    for frac,e in [(.30,1.0),(.52,.62),(.66,.38),(.76,.22),(.83,.12),(.86,.06)]:
        m=int(.6*SR); tau=np.arange(m)/SR
        ring=sum(a*np.sin(2*np.pi*f*tau)*np.exp(-tau*d) for f,a,d in parts)
        th=np.convolve(rng.standard_normal(m)*np.exp(-tau*60),np.ones(40)/40,'same')*thud
        grit=band(rng.standard_normal(m),*nb)*np.exp(-tau*(35 if name=='sandstone' else 90))*(0.8 if name=='sandstone' else 0.25)
        add((0.35*ring+th+grit)*e,t0+frac*ROLL,1.0)
    # a soft bed: wind for the three daylight dice, AM static and a faint carrier for The Signal
    m=int(SEG*SR); tau=np.arange(m)/SR; env=np.minimum(1,np.minimum(tau/0.4,(SEG-tau)/0.4))
    bed=band(rng.standard_normal(m),300,3000)*0.05+np.sin(2*np.pi*1000*tau)*0.025*(tau>ROLL*0.9) if name=='amber' else low(rng.standard_normal(m),400)*0.12
    add(bed*env,t0,1.0)
out=out/np.max(np.abs(out))*0.89
wavfile.write(sys.argv[1],SR,(out*32767).astype(np.int16))
