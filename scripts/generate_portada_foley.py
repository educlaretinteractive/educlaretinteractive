"""Original low-level stereo Foley, timed to the animation's actual render curves.
Silence between actions; no beat, background music, or sustained tonal bed.
"""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write
from pathlib import Path

SR=48000
DURATION=25
LAST_FRAME=25-1/24
rng=np.random.default_rng(20261220)

def time(d): return np.arange(round(SR*d))/SR
def band(t, lo, hi):
    x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),rng.standard_normal(len(t)))
    return x/(np.sqrt(np.mean(x*x))+1e-9)
def fade(t,attack=.009,release=.025):
    return np.minimum(1,t/attack)*np.minimum(1,(t[-1]-t)/release)
def wind(d=.48):
    t=time(d); p=t/d
    env=np.sin(np.pi*p)**1.6
    return (band(t,220,1250)*(1-p)+band(t,950,3700)*p*.64)*env
def flap(d=.115):
    t=time(d);p=t/d
    env=fade(t,.017,.035)*np.exp(-2.5*p)
    return (band(t,320,1400)*.82+band(t,1400,4200)*.36)*env
def paper(d=.25):
    t=time(d); p=t/d
    env=np.sin(np.pi*p)**1.3
    return (band(t,380,1250)*.45+band(t,1450,4800)*.62)*env
def pop(d=.15, f=325):
    t=time(d)
    tone=np.sin(2*np.pi*(f*t-90*t*t))
    return (.78*tone+.15*band(t,180,1000))*fade(t,.006,.025)*np.exp(-t/.044)
def click(d=.09):
    t=time(d)
    return (band(t,800,3600)*.50+np.sin(2*np.pi*630*t)*.38)*fade(t,.003,.024)*np.exp(-t/.019)
def tap(d=.16, f=180):
    t=time(d)
    return (np.sin(2*np.pi*(f*t-36*t*t))*.66+band(t,160,940)*.31)*fade(t,.006,.032)*np.exp(-t/.047)
def ping(d=.38,f=740):
    t=time(d)
    return (np.sin(2*np.pi*f*t)+.16*np.sin(2*np.pi*2.01*f*t))*fade(t,.014,.055)*np.exp(-t/.093)
def shimmer(d=.42):
    t=time(d)
    out=band(t,2600,6200)*np.sin(np.pi*t/d)**1.8*.24
    # brief individual glass glints, not a melody
    for offset,f in [(0,1120),(.07,1570),(.13,2050)]:
        q=t-offset
        env=np.where(q>=0,np.exp(-np.maximum(0,q)/.055)*np.minimum(np.maximum(q,0)/.009,1),0)
        out+=np.sin(2*np.pi*f*q)*env*.19
    return out*fade(t,.012,.045)
def chuff(d=.24):
    t=time(d)
    return (band(t,150,680)*.68+band(t,870,2400)*.42)*np.sin(np.pi*t/d)**1.7
events=[]
def cue(at,kind,amp,pan=0,**kw):
    events.append((at,kind,amp,pan,kw))
def wingbeats(start,end,scene,offset=0,amp=.022,pan=0):
    # The renderer flaps with sin(13*(localTime+offset)); mark the downstroke.
    for k in range(-35,130):
        at=scene+(np.pi+2*np.pi*k)/13-offset
        if start<=at<=end:cue(at,'flap',amp*(.87+.13*np.cos(k*1.9)),pan)

def schedule(mobile):
    events.clear()
    cue(.16,'wind',.055,d=.36)
    cue(.42,'pop',.042,f=290)
    wingbeats(.12,1.02,0,amp=.027,pan=-.3 if not mobile else 0)
    # Logo/eagle takes flight and turns into the site window.
    cue(2.14,'wind',.075,-.22,d=1.15)
    wingbeats(2.18,3.36,0,amp=.030,pan=-.38 if not mobile else 0)
    cue(3.46,'tap',.050,-.30 if not mobile else 0)
    # Exercise emerges; eagle moves in, speech bubble, pointer, answer and confetti.
    cue(4.06,'paper',.060,.24,d=.52)
    wingbeats(4.2,5.15,4,amp=.026,pan=-.4)
    cue(4.82,'pop',.045,-.35,f=370)
    if not mobile:cue(4.94,'pop',.048,-.32,f=450)
    cue(5.45,'click',.075,.35)
    cue(5.53,'tap',.047,.35,f=168)
    cue(6.38,'click',.080,.32)
    cue(6.42,'ping',.070,.22,f=805)
    cue(6.53,'shimmer',.047,.25)
    cue(6.66,'pop',.048,-.28,f=420)
    # Four cards fan out, eagle swoops across.
    cue(8.43,'wind',.065,.10,d=.38)
    for i in range(4):
        cue(8.57+i*.102,'paper',.036,(-.58+i*.37),d=.24)
        cue(9.28+i*.10,'tap',.032,(-.58+i*.37),f=175+22*i)
    if not mobile:
        cue(8.87,'wind',.052,.25,d=.9)
        wingbeats(8.55,10.12,8.4,3.5,amp=.025,pan=.37)
        cue(10.30,'chuff',.035,.5)
    else:wingbeats(8.8,9.48,8.4,amp=.023,pan=.42)
    # Learning path: eight card arrivals with tiny tactile footfalls.
    cue(12.08,'wind',.061,-.08,d=.32)
    for i in range(8):
        at=12.71+i*(.20 if mobile else .23)
        cue(at,'pop',.032,(-.45+(i%4)*.30),f=290+((i*3)%5)*24)
    if not mobile:
        cue(13.03,'wind',.048,.05,d=1.28)
        wingbeats(12.62,14.87,12.05,7,amp=.021,pan=.10)
    else:
        for at in [13.0,13.5,13.94,14.45,14.88]:
            cue(at,'tap',.031,0,f=205)
    cue(15.18,'ping',.052,.06,f=960)
    # Rewards: different material cues for XP, flame and trophy.
    cue(16.13,'wind',.061,.12,d=.36)
    cue(16.87,'ping',.061,-.35,f=680)
    cue(17.05,'chuff',.044,0)
    cue(17.23,'tap',.043,.30,f=235)
    cue(17.32,'shimmer',.041,.30)
    if not mobile:
        wingbeats(16.30,17.63,16.1,10,amp=.024,pan=.4)
        cue(16.75,'wind',.048,.3,d=.74)
    else:
        wingbeats(16.70,17.25,16.1,amp=.018,pan=.35)
    # Avatar cards flip in; light cloth/rustle and gemstone glint.
    cue(19.58,'wind',.057,-.2,d=.38)
    for i in range(4):
        cue(19.74+i*.10,'paper',.036,-.48+i*.32,d=.22)
        cue(20.36+i*.10,'pop',.039,-.48+i*.32,f=305+25*i)
    cue(20.78,'shimmer',.046,.38)
    if not mobile:wingbeats(19.72,20.94,19.55,11,amp=.025,pan=.13)
    # Closing logo and CTA: brief landing, soft button, intentional silence at end.
    cue(23.04,'wind',.057,0,d=.44)
    wingbeats(23.07,23.72,23,0 if mobile else 14,amp=.026)
    cue(23.62,'tap',.047,-.12,f=180)
    cue(23.82,'pop',.039,0,f=365)
    cue(24.02,'ping',.049,0,f=880)

def render(mobile,reverse):
    schedule(mobile)
    out=np.zeros((DURATION*SR,2))
    for at,kind,amp,pan,kw in events:
        s=globals()[kind](**kw)
        # Normalize each Foley sample individually, not the mix.
        s=s/max(1,np.max(np.abs(s)))
        if reverse:
            # A mirrored air gesture moves in the opposite direction; keep short
            # contact sounds natural (do not reverse attacks into odd sucking noises).
            at=LAST_FRAME-at
            pan=-pan
            if kind in ('wind','paper','chuff'):
                s=s[::-1]
                at-=len(s)/SR
            else:
                amp*=.83
        start=round(at*SR)
        if start<0:s=s[-start:];start=0
        s=s[:max(0,len(out)-start)]
        if len(s)==0:continue
        gains=np.sqrt(np.array([(1-pan)/2,(1+pan)/2]))*np.sqrt(2)
        out[start:start+len(s)] += s[:,None]*amp*gains
    # At least 14 dB of peak headroom; sparse transient audio with no loud normalization.
    peak=np.max(np.abs(out))
    out*=min(1.5,.19 / max(peak,1e-9))
    # Smooth start/end, even in reverse.
    n=round(.06*SR); ramp=np.linspace(0,1,n)
    out[:n]*=ramp[:,None];out[-n:]*=ramp[::-1,None]
    label=('mobile' if mobile else 'desktop')+('-reverse' if reverse else '')
    p=Path('/tmp')/('educlaret-foley-'+label+'.wav')
    write(p,SR,(out*32767).astype(np.int16))
    rms=np.sqrt(np.mean(out*out))
    silent=(np.max(np.abs(out),axis=1)<.0001).mean()
    print(f'{label}: {len(events)} cues, peak={20*np.log10(max(1e-9,np.max(np.abs(out)))):.1f} dBFS, RMS={20*np.log10(rms):.1f} dBFS, silent={silent:.0%}')

if __name__=='__main__':
    for mobile in [False,True]:
        for reverse in [False, True]: render(mobile,reverse)
