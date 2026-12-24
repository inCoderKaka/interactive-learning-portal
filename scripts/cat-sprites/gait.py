"""Where every paw is, for every gait and every change between gaits.

Measured cats: at 0.5 m/s a stride takes about 0.8 s, 42-49 cm long, each paw down for 57-60 % of it, legs moving
near hind, near fore, far hind, far fore a quarter apart (Verdugo 2013, PMC3701551; Galvez-Lopez 2011). At 1.2 m/s they
trot: diagonal legs together, about 0.47 s a stride (Halbertsma 1983: T = 0.54 / v^0.6). This cat's legs are 20 px where a
real cat's are about 25 cm, so a pixel is 1.25 cm.

A paw on the ground belongs to a spot of ground: poses are worked out in ground coordinates and the body moves over
them in whole pixels, so nothing slides, also while speeding up, slowing down or changing gait."""
import numpy as np
smooth=lambda t:t*t*(3-2*t)
HIP=(32,35);SHO=(57,34)
# order everywhere: far hind, far fore, near hind, near fore
HX=np.array([HIP[0]+3-1.5,SHO[0]+3+2.,HIP[0]-1.5,SHO[0]+2.])      # the middle of each paw's sweep
HIGH=np.array([5.2,5.6,5.2,5.6])
STAND=np.array([HIP[0]+5.5,SHO[0]+6.,HIP[0]-3.,SHO[0]+1.])
def ang(s,w):
    if w is None:return 0. if s<.86 else (s-.86)/.14*.45
    return .45*(1-w)**1.5+.5*np.sin(np.pi*w)*(1-w)-.18*np.sin(np.pi*w)*w
up=lambda w,h:h*np.sin(np.pi*w)**1.15
class Gait:
    def __init__(s,L,duty,lag,step,k=1.):s.L,s.duty,s.lag,s.step,s.k=L,duty,np.array(lag),step,k;s.N=L//step;s.reach=L*duty
    def feet(s,i):
        o=[]
        for f in range(4):
            u=(i/s.N-s.lag[f])%1
            if u<s.duty:q=u/s.duty;o.append((HX[f]+s.reach*(.5-q),0.,ang(q,None)))
            else:w=(u-s.duty)/(1-s.duty);o.append((HX[f]+s.reach*(smooth(w)-.5),up(w,HIGH[f]*s.k),ang(1,w)))
        return o
WALK=Gait(32,.625,(.5,.75,0,.25),1)
TROT=Gait(48,.54,(.5,0,0,.5),2,1.15)
def change(a,b,strides,v0,v1,dt=.03,phase=0.):
    """from gait a to gait b while the speed goes v0 -> v1. returns frames of feet, and how far the body has come at each"""
    h=.002;ph=phase;x=0.;t=0.;end=phase+strides
    st=[]  # per paw: ground spot, lifted-from
    for f,(px,y,an) in enumerate(a.feet(phase*a.N)):
        u=(ph-a.lag[f])%1;st.append([px,None if u<a.duty else HX[f]-a.reach/2,0 if u<a.duty else 1])
    # the timing shift is shared: the back pair hurries by half of it, the front pair waits by the other half
    lagb=np.where(np.arange(4)%2==0,b.lag+np.round(a.lag-b.lag),b.lag+np.round(a.lag-b.lag-1e-6));half=(lagb-a.lag)[1]/2;lagb=lagb-half
    out=[];adv=[];nxt=0.;pu=[(ph-a.lag[f])%1 for f in range(4)]
    while True:
        k=smooth(min(1,max(0,(ph-phase)/(strides-.55))));L=a.L+(b.L-a.L)*k;duty=a.duty+(b.duty-a.duty)*k;lag=a.lag+(lagb-a.lag)*k;R=L*duty;hk=a.k+(b.k-a.k)*k
        X=int(round(x));fr=[]
        for f in range(4):
            u=(ph-lag[f])%1
            if u<duty:
                if st[f][2]==1 and (u<.5):st[f]=[HX[f]+R/2+x,None,0]       # touches down here
                q=u/duty;fr.append((st[f][0]-X,0.,ang(q,None)))
            else:
                if st[f][2]==0:st[f]=[st[f][0],st[f][0]-x,1]               # leaves the ground from here
                w=(u-duty)/(1-duty);fr.append((st[f][1]+(HX[f]+R/2-st[f][1])*smooth(w),up(w,HIGH[f]*hk),ang(1,w)))
        done=ph>=end-1e-9
        if t>=nxt-1e-9 and not done:out.append(fr);adv.append(X);nxt+=dt
        if done:
            return out,adv,int(round(x)),t*1000,fr
        v=v0+(v1-v0)*min(1,(ph-phase)/strides);ph=min(end,ph+v*h/L);x+=v*h;t+=h
def starts(v,T,dt=.03):
    """from standing to walk frame 0"""
    D=round(v*T/2);s=lambda t:.5*v/T*t*t;D=s(T);n=int(round(T/dt));out=[];adv=[]
    fin=WALK.feet(0);r=T/.84
    win={0:(.105*r,.42*r),1:(.315*r,.63*r),2:(.525*r,.84*r)}
    Di=int(round(D))
    for i in range(n):
        t=i*T/n;X=min(Di,int(round(s(t)*Di/D)));fr=[]
        for f in range(4):
            if f<3:
                a,b=win[f];g=fin[f][0]+Di
                if t<a:fr.append((STAND[f]-X,0.,0.))
                elif t<b:w=(t-a)/(b-a);x0=STAND[f];fr.append((x0+(g-x0)*smooth(w)-X,up(w,HIGH[f]*.8),ang(1,w)))
                else:fr.append((g-X,0.,0.))
            else:
                a=.735*r
                if t<a:fr.append((STAND[f]-X,0.,0.))
                else:w=(t-a)/(T-a);fr.append((STAND[f]+(fin[f][0]+Di-STAND[f])*w**1.5-X,fin[f][1]*np.sin(np.pi/2*w),fin[f][2]*w))
        out.append(fr);adv.append(X)
    return out,adv,Di,T*1000
def stops(v,T,half,dt=.03):
    """from walk frame 0 (or 16) to standing square"""
    a=v/T;s=lambda t:v*t-.5*a*t*t;D=s(T);Di=int(round(D));n=int(round(T/dt));fr0=WALK.feet(16 if half else 0);r=T/.84;out=[];adv=[]
    # (lift, land) of each paw's last step; the one in the air at the start just finishes its own
    order=[(.10,.42),(.30,.63),(.54,.80),(0,.22)] if not half else [(.54,.80),(0,.22),(.10,.42),(.30,.63)]
    for i in range(n):
        t=i*T/n;X=min(Di,int(round(s(t)*Di/D)));fr=[]
        for f in range(4):
            l,e=order[f][0]*r,order[f][1]*r;x0,y0,a0=fr0[f];g=STAND[f]+Di
            if l==0:
                if t<e:w=t/e;fr.append((x0+(g-x0)*(1-(1-w)**1.6)-X,y0*np.cos(np.pi/2*w),a0*(1-w)))
                else:fr.append((g-X,0.,0.))
            elif t<l:fr.append((x0-X,0.,a0+(ang(.98,None)-a0)*max(0,(t/l-.7)/.3)))
            elif t<e:w=(t-l)/(e-l);h=HIGH[f]*(.8 if abs(g-x0)>8 else .45);fr.append((x0+(g-x0)*smooth(w)-X,up(w,h),ang(1,w)))
            else:fr.append((g-X,0.,0.))
        out.append(fr);adv.append(X)
    return out,adv,Di,T*1000
def check(name,out,adv,end,last=None):
    """how far a paw on the ground moves over the ground between frames, and how far any paw jumps"""
    slip=jump=reach=0.;A=list(adv)+([end] if last is not None else []);O=list(out)+([last] if last is not None else [])
    for i in range(1,len(O)):
        for f in range(4):
            d=(O[i][f][0]+A[i])-(O[i-1][f][0]+A[i-1])
            if O[i][f][1]<.01 and O[i-1][f][1]<.01:slip=max(slip,abs(d))
            jump=max(jump,abs(O[i][f][0]-O[i-1][f][0]),abs(O[i][f][1]-O[i-1][f][1]));reach=max(reach,abs(O[i][f][0]-HX[f]))
    print(f'{name}: {len(out)} frames, {end}px, slip {slip:.2f}px, biggest paw move {jump:.1f}px, reach {reach:.1f}px')
    return slip
if __name__=='__main__':
    o,a,d,T=starts(38,.84);check('start',o,a,d,WALK.feet(0))
    for h in (0,1):o,a,d,T=stops(38,.84,h);check('stop%d'%(16*h),o,a,d,[(x,0.,0.) for x in STAND])
    o,a,d,T,l=change(WALK,TROT,1.375,48,100);check('walkTrot %dms'%T,o,a,d,TROT.feet(12));print([round(p[0]-q[0],1) for p,q in zip(l,TROT.feet(12))])
    o,a,d,T,l=change(TROT,WALK,1.625,100,44);check('trotWalk %dms'%T,o,a,d,WALK.feet(16));print([round(p[0]-q[0],1) for p,q in zip(l,WALK.feet(16))])
    for g,n in((WALK,'walk'),(TROT,'trot')):check(n,[g.feet(i) for i in range(g.N)],[i*g.step for i in range(g.N)],g.L,g.feet(0))
