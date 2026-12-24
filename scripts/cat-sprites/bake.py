"""Every sequence the cat can play: lists of frames, each a drawing without its tail plus the spot where the tail joins,
with a time for each frame. Timings: lib/cat/pixel/real.ts says which come from measured cats and which are estimates."""
from place import *
import walk2 as wk, gait as gt
from tail import untail
from functools import lru_cache
X=pickle.load(open('out/x.pkl','rb'));PX=69;DX,DY=16,18;TAU=2*np.pi
# ---- a frame: drawing + tail joint (x from the middle, height above the floor) ----
class F:
    def __init__(s,c,r):s.c,s.r=c,(float(r[0]),float(r[1]))
FULL=dict(C);JOINT={}
for k in list(C):
    if k[0]=='A' or k[0]=='B':
        b,r=untail(C[k],{('A',3,2):8.,('B',5,5):8.}.get(k,6.6))
        if not (k[0]=='A' and k[1]==5) and r:C[k]=b;JOINT[k]=r
def D(s,r,i,x=None,lift=0,joint=None):
    k=(s,r,i);x=X[k] if x is None else x;q=C[k];c=at(q,x,lift);h=q.shape[0]
    if joint is None:
        if k in JOINT:j=JOINT[k];joint=(x+j[0]-PX,h-j[1]+lift)
        else:xs=np.nonzero(c[G-14:G-6].any(0))[0];joint=(xs.min()+4-PX,8.5)     # tail out of sight behind the rump
    return F(c,joint)
def shift(c,dx,dy):
    o=np.zeros_like(c);ys,xs=np.nonzero(c);k=(ys+dy>=0)&(ys+dy<H)&(xs+dx>=0)&(xs+dx<W);o[ys[k]+dy,xs[k]+dx]=c[ys[k],xs[k]];return o
def flip(f):  # mirror about the middle
    c=f.c;o=np.zeros_like(c);ys,xs=np.nonzero(c);nx=2*PX-xs;k=(nx>=0)&(nx<W);o[ys[k],nx[k]]=c[ys[k],xs[k]];return F(o,(-f.r[0],f.r[1]))
# in-betweens are slow to work out, so they're kept in out/mid.pkl between runs (delete it after changing tween.py)
import hashlib,os
_fl={};_mid=pickle.load(open('out/mid.pkl','rb')) if os.path.exists('out/mid.pkl') else {}
def fl(a,b):
    k=(a.tobytes(),b.tobytes())
    if k not in _fl:_fl[k]=flow(a,b)
    return _fl[k]
def between(a,b,t):
    m=MARK.get((a.tobytes(),b.tobytes()));n=MARK.get((b.tobytes(),a.tobytes()))
    if m is None and n is not None:m=[(q,p) for p,q in n]
    k=hashlib.sha1(a.tobytes()+b.tobytes()+repr((round(float(t),4),m)).encode()).digest()
    if k not in _mid:
        if t<.5:_mid[k]=clean(warp(a,pull(fl(a,b),m,t),t))
        else:_mid[k]=clean(warp(b,pull(fl(b,a),m and [(q,p) for p,q in m],1-t),1-t))
    return _mid[k]
# fast limbs move further than the in-betweening can follow by itself: say where each paw goes, and it's carried there
MARK={}
def mark(a,b,*pairs):MARK[(a.c.tobytes(),b.c.tobytes())]=list(pairs)
def pull(f,m,t,sig=7.):
    if not m:return f
    P=np.array([p for p,_ in m],float);Dd=np.array([(q[0]-p[0],q[1]-p[1]) for p,q in m],float);Q_=P+t*Dd
    yy,xx=np.mgrid[0:f.shape[0],0:f.shape[1]];g=lambda x,y,i:np.exp(-((x-Q_[i,0])**2+(y-Q_[i,1])**2)/(2*sig*sig))
    K_=np.array([[g(*Q_[j],i) for i in range(len(P))] for j in range(len(P))]);now=np.array([f[int(np.clip(round(y),0,f.shape[0]-1)),int(np.clip(round(x),0,f.shape[1]-1))] for x,y in Q_])
    w=np.linalg.solve(K_+1e-3*np.eye(len(P)),Dd-now);o=f.astype(np.float64).copy()
    for i in range(len(P)):o+=g(xx,yy,i)[...,None]*w[i]
    return o.astype(np.float32)
def mid(a,b,t):
    if t<=.02:return a
    if t>=.98:return b
    c=a.c if (a.c==b.c).all() else between(a.c,b.c,t)
    return F(c,[p+(q-p)*t for p,q in zip(a.r,b.r)])
def path(keys,dt=36,ease=(1,1)):
    """keys: [(ms, frame)]. samples the way through them every dt ms, easing away from the first and into the last"""
    T=keys[-1][0];n=max(2,int(round(T/dt)));o=[]
    for i in range(n):
        t=T*i/n;j=max(k for k in range(len(keys)) if keys[k][0]<=t+1e-6);j=min(j,len(keys)-2);t0,a=keys[j];t1,b=keys[j+1];u=(t-t0)/(t1-t0)
        if j==0 and ease[0]:u=u*u*(1.6-.6*u) if len(keys)>2 else gt.smooth(u)
        elif j==len(keys)-2 and ease[1]:u=1-(1-u)**2*(1.6-.6*(1-u))
        o.append(mid(a,b,round(u*8)/8))
    o.append(keys[-1][1]);ms=[T/n]*n+[2]          # the last pose is where the next sequence starts: it isn't held
    # frames that came out the same are one longer frame
    r=[o[0]];m=[ms[0]]
    for f,t in zip(o[1:],ms[1:]):
        if (f.c==r[-1].c).all():m[-1]+=t;r[-1]=f
        else:r.append(f);m.append(t)
    return r,[int(round(x)) for x in m]
rev=lambda s,k=1.:(s[0][::-1],[int(round(x*k)) for x in s[1][::-1]])
# ---- legs by rule: standing, walking, trotting and every change between them share one body and one head ----
def body(ft,bob):
    k=hashlib.sha1(repr(([[round(float(v),3) for v in p] for p in ft],bob,TORSO.tobytes())).encode()).digest()
    if k not in _mid:_mid[k]=legs(ft,bob)
    return F(_mid[k],(wk.OX+DX+25.5-PX,G-(wk.OY+DY+30.5+bob)))
def legs(ft,bob):
    c=np.zeros((wk.CH,wk.CW),np.uint8);L=[]
    for (px,py,a),hind,far in zip(ft,(1,0,1,0),(1,1,0,0)):
        orig=wk.foot;wk.foot=lambda *_:(px,py,a,0);L.append(wk.limb(0,bool(hind),bool(far),bob));wk.foot=orig
    for o,m in L[:2]:wk.stamp(c,o,m)
    b=np.zeros_like(c);wk.put(b,TORSO,0,bob);c[b>0]=b[b>0]
    for o,m in L[2:]:wk.stamp(c,o,m,body=(c>0)&(np.arange(wk.CH)[:,None]<=wk.OY+41+bob),joinY=wk.OY+38+bob)
    o=np.zeros((H,W),np.uint8);put(o,wk.clean(c),DX,DY);return o
# the torso, with the neck carried up behind the head so any head can sit on it
TORSO=wk.T0.copy()
def neck():
    t=TORSO;ox,oy=wk.OX,wk.OY
    for x in range(ox+55,ox+81):
        ys=np.nonzero(t[:,x])[0]
        if not len(ys):continue
        y0=ys.min();top=oy+(24 if x<ox+62 else 27 if x<ox+76 else 30)
        src=next((t[y,x] for y in ys[:6] if pc[t[y,x]]!=6 and t[y,x]!=BR),CR[3])
        if x>ox+63:src=CR[3] if x<ox+78 else CR[2]
        for y in range(top,y0+3):
            if y<y0 or pc[t[y,x]]==6:t[y,x]=src
neck()
yy,xx=np.mgrid[0:H,0:W];HM=np.zeros((H,W),bool);HM[DY:DY+wk.CH,DX:DX+wk.CW]=wk.HEAD[:H-DY,:W-DX]
bc=np.zeros((H,W),np.uint8);put(bc,wk.B,DX,DY);HEADST=np.where(HM,bc,0)
def bobs(t,amp=.62,at=(.30,.36)):return tuple(int(np.round(.5+amp*np.cos(TAU*2*(t-a)))) for a in at)
sF=lambda o:[(p[0],p[1],p[2]) for p in o]
STANDF=[(x,0.,0.) for x in gt.STAND]
seq={};hb={};adv={}
def legged(name,feet,bob,ms,ad):
    seq[name]=([body(f,b[0]) for f,b in zip(feet,bob)],[int(round(m)) for m in ms]);hb[name]=[int(-b[1]) for b in bob];adv[name]=[int(a) for a in ad]
legged('stand',[STANDF,STANDF],[(0,0),(-1,-1)],[1000,1000],[0,0])
WB=[bobs(i/32) for i in range(32)];TB=[bobs(i/24,1.1,(.18,.22)) for i in range(24)]
legged('walk',[gt.WALK.feet(i) for i in range(32)],WB,[26]*32,range(32))
legged('trot',[gt.TROT.feet(i) for i in range(24)],TB,[20]*24,range(0,48,2))
def fade(n,a,b):  # the bob grows in from nothing, or runs over into the next gait's
    o=[]
    for i in range(n):
        u=(i+1)/(n+1);o.append(tuple(int(round((1-u)*p+u*q)) for p,q in zip(a(u),b(u))))
    return o
zero=lambda u:(0,0)
def put_change(name,r,ba,bb,end):
    o,ad,d,T=r[:4];n=len(o);legged(name,o,fade(n,ba,bb),[T/n]*n,ad);adv[name].append(d)
r=gt.starts(38,.84);put_change('walkIn',r,zero,lambda u:bobs(-(1-u)*.42),0)
for h in (0,1):r=gt.stops(38,.84,h);put_change('walkOut%d'%(16*h),r,lambda u:bobs(h*.5+u*.42),zero,0)
r=gt.change(gt.WALK,gt.TROT,1.375,48,100);put_change('walkTrot',r,lambda u:bobs(u*1.375),lambda u:bobs(u*1.375+.125,1.1,(.18,.22)),0)
r=gt.change(gt.TROT,gt.WALK,1.625,100,44);put_change('trotWalk',r,lambda u:bobs(u*1.625,1.1,(.18,.22)),lambda u:bobs(u*1.625-.125),0)
def comp(f,h,dy):return F(np.where(shift(h,0,-dy)>0,shift(h,0,-dy),f.c),f.r)
S0=comp(seq['stand'][0][0],HEADST,0)
low=lambda k,h=None:comp(body(STANDF,k),HEADST,-(k if h is None else h))   # the same stance, k pixels lower
# ---- blinking ----
def blink(c,amt):
    o=c.copy();g=(pc[c]==5);n,lab,st,cen=cv2.connectedComponentsWithStats(cv2.dilate(g.astype(np.uint8),np.ones((3,3))),connectivity=8)
    inner=c>0
    for _ in range(1):u,d,l,r=nb(inner);inner=inner&u&d&l&r
    for i in range(1,n):
        if st[i,4]<14:continue
        x,y,w,h=st[i,:4];gy,gx=np.nonzero(g&(lab==i));cx,cy=x+(w-1)/2,y+(h-1)/2
        ell=((xx-cx)/(w/2+.9))**2+((yy-cy+.5)/(h/2+1.4))**2<=1
        eye=ell&inner&((pc[c]!=2)|(LUM[c]>60)&(np.abs(xx-cx)<w/2-1.5)&(yy<cy))&(pc[c]!=4)
        ys,xs=np.nonzero(eye)
        if not len(ys):continue
        line=int(round(cy+(0 if amt<1 else h*.22)));x0_,x1_=xs.min(),xs.max();wide=x1_-x0_>=6
        for X_ in np.unique(xs):
            e=min(X_-x0_,x1_-X_);ly=line-(1 if (e<2 if wide else e<1) else 0)  # a closed eye curves like a smile
            for y_ in ys[xs==X_]:
                if y_<ly:o[y_,X_]=OR[2] if y_==ly-1 else OR[3]
                elif y_==ly:o[y_,X_]=O
                elif amt==1:o[y_,X_]=OR[3]
    return o
bl=lambda f,a:F(blink(f.c,a),f.r)
# ---- the sitting cat: body and head move separately ----
def pmask(pts):
    im=Image.new('1',(W,H));ImageDraw.Draw(im).polygon(pts,fill=1);return np.array(im)
SITD=D('B',1,0);SIT=SITD.c
HP={'f':(SIT,pmask([(74,52),(76,58),(79,62),(84,64),(90,65),(97,65),(108,60),(112,40),(104,28),(77,28),(75,46)])),
 'v':(D('B',4,1).c,pmask([(70,49),(72,57),(75,60),(80,62),(85,64),(93,64),(99,62),(106,55),(106,28),(70,28)])),
 'u':(D('B',4,2).c,pmask([(69,46),(70,55),(74,59),(79,61),(85,61),(93,60),(98,58),(104,50),(104,26),(64,26)]))}
HEADS={k:np.where(m,c,0) for k,(c,m) in HP.items()}
hm=HP['f'][1];SB=np.where(hm,0,SIT)
for x in range(70,98):  # carry the neck up under the head
    ys=np.nonzero(SB[:,x])[0]
    if len(ys):
        y0=ys.min();src=SB[y0,x]
        if x<=94 and pc[src]==6:
            k=[y for y in ys[:4] if pc[SB[y,x]]!=6];src=SB[k[0],x] if k else src
        lim=56 if x>76 else 58
        if x>=96:SB[lim:y0+1,x]=0 if y0<72 else SB[y0,x];SB[:67,x]=0;continue
        if x==95:SB[lim:y0+1,x]=O
        elif pc[src] in (2,3) or x>=84:
            for y in range(lim,y0+3):
                if pc[SB[y,x]]!=1 or y<=y0:SB[y,x]=CR[3] if x==94 or y>y0 else CR[4]
        else:SB[lim:y0+1,x]=src
SB[:72,96:]=0
for y in range(56,72):
    if not SB[y,95]:SB[y,95]=O
SBUP=np.where(np.arange(H)[:,None]<79,shift(SB,0,-1),SB)      # breathing in: back and chest rise a pixel, the paws stay
SITB=[F(SB,SITD.r),F(SBUP,(SITD.r[0],SITD.r[1]+.5))]
SITREF=F(np.where(HEADS['f']>0,HEADS['f'],SB),SITD.r)
# heads for the standing cat: its own, plus the sitting cat's other two
STH={'f':HEADST,'v':HEADS['v'],'u':HEADS['u']}
# ears and mouth
def ear(c,k,xmin=0):
    """flicks the near ear back: its rows slide, the tip most. xmin: where the head begins"""
    top=np.array([np.nonzero(c[:,x])[0].min() if x>=xmin and c[:,x].any() else 999 for x in range(W)]);x0=int(np.nonzero(top<999)[0].min())
    p=x0+int(top[x0:x0+18].argmin());v=p+4+int(np.where(top[p+4:p+18]<999,top[p+4:p+18],0).argmax());y0=int(top[p]);base=min(int(top[v])+1,y0+10)
    o=c.copy();new=np.zeros_like(c)
    for y in range(y0,base):
        a=p
        while a>0 and c[y,a-1] and a>p-9:a-=1
        while not c[y,a] and a<v:a+=1
        e=a
        while e+1<v and c[y,e+1]:e+=1
        o[y,a:e+1]=0;d=(base-y)/(base-y0);sx=int(round(k*(base-y0)*d**1.2));ny=min(base-1,y+int(round(k*2.4*d)));seg=c[y,a:e+1].copy()
        new[ny,a-sx:a-sx+len(seg)]=np.where(new[ny,a-sx:a-sx+len(seg)]>0,new[ny,a-sx:a-sx+len(seg)],seg)
    o=np.where(new>0,new,o);u,d_,l_,r_=nb(o>0);rim=(new>0)&~(u&d_&l_&r_);o[rim]=O
    # rows left empty where the ear stood away from the head
    for y in range(y0,base):
        for x in range(p-9,v+1):
            if not o[y,x] and o[y-1,x] and o[y+1,x]:o[y,x]=O if (o[y,x-1]==0 or o[y,x+1]==0) else OR[2]
    return o
RED=ix('#7a2a2c');PINK=ix('#e8747c')
def mouth(h,at_,k):
    x,y=at_;o=h.copy()
    rows=[(0,1),(1,1)] if k==1 else [(0,1),(1,2),(2,2),(3,1)]
    for dy,w in rows:o[y+dy,x-w:x+w+1]=RED
    if k==2:o[y+3,x-1:x+2]=PINK;o[y+2,x]=PINK
    return o
MOUTH={'sit':{'f':(99,61),'v':(91,60)},'stand':{'f':(99,61),'v':(91,60)}}
# ---- painted actions ----
A=lambda i:D('A',4,i)
B1=lambda r,i:D('B',r,i)
seq['sitDown']=path([(0,S0),(130,A(1)),(260,A(2)),(400,A(3)),(560,A(4)),(720,A(5)),(880,SITREF)])
seq['standUp']=path([(0,SITREF),(130,A(5)),(270,A(4)),(400,A(3)),(520,A(2)),(630,A(1)),(740,S0)])
mark(B1(1,4),B1(1,5),((101,80),(89,79)),((91,80),(85,74)))
# a bat: raise, cock, a fast throw, the paw lands and stays a moment, a slower way back
seq['swat']=path([(0,SITREF),(130,B1(1,1)),(250,B1(1,2)),(320,B1(1,3)),(390,B1(1,4)),(470,B1(1,4)),(620,B1(1,5)),(800,SITREF)],24)
lk=B1(2,2);lb=B1(2,5)
seq['groomIn']=path([(0,SITREF),(180,B1(2,0)),(340,B1(2,1)),(520,lk)])
# one lick: the tongue is on the fur for 286 ms (63 mm at 220 mm/s), 1.4 licks a second
seq['lick']=([lk,mid(lk,lb,.125),mid(lk,lb,.25),mid(lk,lb,.375),mid(lk,lb,.5),mid(lk,lb,.375),mid(lk,lb,.25),mid(lk,lb,.125)],[143,71,72,72,142,72,71,71])
seq['rub']=path([(0,lk),(240,B1(2,3)),(460,B1(2,4)),(700,B1(2,3)),(920,B1(2,4)),(1180,lk)])
seq['groomOut']=path([(0,lk),(180,lb),(360,B1(2,6)),(560,SITREF)])
# a yawn: the mouth is open for 1.97 s, opening slowly, widest late, closing fast
seq['yawn']=path([(0,SITREF),(240,bl(SITREF,.5)),(420,B1(3,1)),(860,B1(3,2)),(1340,B1(3,3)),(1900,B1(3,3)),(2080,B1(3,4)),(2390,B1(3,5)),(2620,B1(3,6)),(2850,SITREF)],45)
LIE=D('A',5,4)
ld=path([(0,SITREF),(280,D('A',5,1)),(600,D('A',5,2)),(900,D('A',5,3)),(1180,LIE)],40);seq['lieDown']=ld
seq['sitUp']=path([(0,LIE),(220,D('A',5,3)),(460,D('A',5,2)),(700,D('A',5,1)),(920,SITREF)],38)
def breathe(f,top=60,x1=200):  # the back swells a pixel; head and paws stay
    c=f.c;o=c.copy();xs=np.nonzero(c.any(0))[0]
    for x in range(xs.min()+5,min(x1,xs.max())):
        ys=np.nonzero(c[:,x])[0]
        if len(ys):t=ys.min();o[t-1:t+7,x]=c[t:t+8,x]
    return F(o,(f.r[0],f.r[1]+.5))
Z=D('A',5,7)
seq['lie']=([LIE,breathe(LIE,x1=77)],[1000,1000]);seq['sleep']=([Z,breathe(Z,x1=77)],[1000,1000])
seq['doze']=path([(0,LIE),(700,D('A',5,5)),(1500,D('A',5,5)),(2300,D('A',5,6)),(2700,D('A',5,6)),(3700,Z)],80)
seq['wake']=path([(0,Z),(420,D('A',5,6)),(760,D('A',5,5)),(1150,D('A',5,5)),(1600,LIE)],60)
def al(r,i,ref,x0,box):
    s=ref.c;x,q=match(s,C['A',r,i],x0,box);X['A',r,i]=x;return D('A',r,i)
st1=al(3,1,S0,36,(40,66,G-14,G));s=[st1]
for i in (2,3,4,5,6,7):s.append(al(3,i,s[-1],X['A',3,i-1],(X['A',3,i-1]+2,X['A',3,i-1]+44,G-16,G)))
cx,_=match(LIE.c,C['A',2,0],X['A',5,4]-20,(50,84,G-22,G));CR0=D('A',2,0,cx)
# up onto its feet first, then the long bow, held with the eyes shut, and out of it over the hind legs
BOW=[(0,LIE),(420,CR0),(600,'l'),(770,'m'),(1010,s[0]),(1300,s[1]),(1650,s[2]),(1800,bl(s[2],.5)),(1900,bl(s[2],1)),(2450,bl(s[3],1)),(3050,bl(s[2],1)),(3180,bl(s[2],.5)),(3300,s[2]),(3700,s[5]),(4060,S0)]
seq['stretch']=path([(t,low(6,8) if k=='l' else low(3,4) if k=='m' else k) for t,k in BOW],42)
# frightened out of a rest: gathers its legs under it and is up in a third of a second
UP=[(110,CR0),(200,'l'),(270,'m'),(340,S0)];up=lambda t0:[(t+t0,low(6,8) if k=='l' else low(3,4) if k=='m' else k) for t,k in UP]
seq['scramble']=path([(0,LIE)]+up(0),24,(0,1));seq['jolt']=path([(0,Z),(80,D('A',5,5)),(150,LIE)]+up(150),24,(0,1))
# the jump: sink, wiggle, push off (150 ms, Zajac 1981), fly, forepaws down first, give, stand
c0=al(2,0,S0,24,(40,100,G-30,G));c1=al(2,1,c0,X['A',2,0],(40,110,G-40,G));c2=al(2,2,c1,X['A',2,1],(40,110,G-40,G))
seq['sink']=path([(0,S0),(90,low(2)),(170,low(4)),(260,low(6,8))],30);seq['rise']=rev(seq['sink'],1.15)
seq['crouch']=path([(0,low(6,8)),(170,c0)],28)
# stalking: the walk with the body carried low, slower
LB=[tuple(v+k for v,k in zip(bobs(i/32,.4),(6,8))) for i in range(32)];legged('stalk',[gt.WALK.feet(i) for i in range(32)],LB,[40]*32,range(32))
lowz=lambda u:(6,8);lowb=lambda ph:(lambda u:tuple(v+k for v,k in zip(bobs(ph(u),.4),(6,8))))
r=gt.starts(26,.96);put_change('stalkIn',r,lowz,lowb(lambda u:-(1-u)*.42),0)
for h in (0,1):r=gt.stops(26,.96,h);put_change('stalkOut%d'%(16*h),r,lowb(lambda u:h*.5+u*.42),lowz,0)
seq['wiggle']=([c0,mid(c0,c1,.25),mid(c0,c1,.5),mid(c0,c1,.75),c1,mid(c0,c1,.75),mid(c0,c1,.5),mid(c0,c1,.25)],[34]*8)
a=[al(2,i,c2,X['A',2,2]-4,(70,112,30,G-20)) for i in (3,4,5,6)]
mark(c2,a[0],((50,74),(28,84)),((87,86),(103,87)),((79,80),(93,82)))
seq['launch']=path([(0,c0),(55,c2),(150,a[0])],19,(0,0))
seq['air']=path([(0,a[0]),(180,a[1]),(360,a[2]),(540,a[3])],36,(0,0))
l=al(2,7,S0,24,(40,110,G-40,G));seq['land']=path([(0,a[3]),(110,l),(190,l),(420,S0)],27,(0,1))
# the body comes on over the planted forepaws, which is how fast a cat landing at 2 m/s would still be going
adv['land']=[0,3,7,10,13,13,14,14,14,15,16,16,16][:len(seq['land'][0])]+[16]
import run as rn
R=[]
for n,i in enumerate(rn.ORD):
    lift={5:4,6:1,2:0,1:0,3:0,4:0,7:2}[i]
    x,sx=match(S0.c,FULL['A',1,i],24,(75,112,28,G-34),r=16,lift=lift);R.append(D('A',1,i,x,lift))
RUN=[mid(R[i],R[(i+1)%7],t) for i in range(7) for t in (0,.375,.625)];seq['run']=(RUN,[14]*21)
sink=low(5)
mark(sink,R[5],((50,86),(43,86)),((58,86),(54,79)),((79,86),(82,79)),((85,86),(97,80)))
seq['runIn']=path([(0,S0),(40,low(2)),(80,sink),(140,R[5]),(195,R[6])],19,(0,0))
seq['runOut']=path([(0,R[2]),(80,l),(200,l),(430,S0)],27,(0,1))
# straight up when startled
seq['hopUp']=path([(0,S0),(45,low(3)),(85,sink),(150,R[5])],19,(0,0))
seq['hopAir']=path([(0,R[5]),(110,R[6]),(300,a[1]),(480,a[3])],34,(0,0))
# gallop <-> trot: whichever two poses are closest
from scipy.ndimage import distance_transform_edt as edt
_E={}
def dist(p):
    k=p.tobytes()
    if k not in _E:_E[k]=edt(p==0)
    return _E[k]
def far(p,q):
    P,Q_=p>0,q>0;return dist(p)[Q_&~P].sum()+dist(q)[P&~Q_].sum()
TR=[comp(f,HEADST,h) for f,h in zip(seq['trot'][0],hb['trot'])]
best=min(((far(RUN[i].c,TR[j].c),i,j) for i in range(0,21) for j in range(24)));RT=(best[1],best[2])
seq['runTrot']=path([(0,RUN[best[1]]),(160,TR[best[2]])],27,(0,0));print('gallop frame',best[1],'-> trot frame',best[2])
seq['trotRun']=rev(seq['runTrot'])
# bolting straight out of a walk, from either frame a stride can be left at
for k in (0,16):
    w0=comp(seq['walk'][0][k],HEADST,hb['walk'][k]);ft=[(x+wk.OX+DX,87-y) for x,y,_ in gt.WALK.feet(k)]
    mark(w0,R[5],*zip(ft,((54,79),(97,80),(43,86),(82,79))));seq['bolt%d'%k]=path([(0,w0),(110,R[5]),(170,R[6])],19,(0,0))
# turning: painted three-quarter and front views, then their mirror images
def cen(k):
    q=C[k];h,w=q.shape;low=np.nonzero((q[-6:]>0).any(0))[0];m=(low.min()+low.max())/2;x=int(round(PX-m));return D(*k,x)
T1,T2=cen(('B',0,2)),cen(('B',0,6))
# through the middle it's head-on: head, chest and front legs pass across while the rump slides behind them
FRONT=((yy<63)&(xx>=65))|((yy>=63)&(xx>=69))
def across(t):
    c=T2.c;front=shift(np.where(FRONT,c,0),-int(round(12*t)),0);r_=shift(np.where(FRONT,0,c),int(round(7*t)),0);fill=shift(np.where((xx<69)&(xx>58)&(yy>50)&(yy<74)&(c>0),c,0),int(round(7*t))+4,0)
    if t>.95:r_[:]=0;fill[:]=0
    o=np.where(front>0,front,np.where(r_>0,r_,fill));return F(clean(o),(T2.r[0]+(0-T2.r[0])*t,T2.r[1]))
q=path([(0,S0),(150,T1),(290,T2)],27,(1,0));m=[across(i/5) for i in range(1,6)]
fs=q[0][:-1]+[T2]+m;fs+=[flip(f) for f in fs[-2::-1]];ms=q[1][:-1]+[25]*6;seq['turn']=(fs,ms+ms[-2::-1])
# rolling on its back
xb,sb=match(FULL['A',5,4] is not None and LIE.c,C['B',5,0],X['A',5,4]-14,(50,110,G-26,G));bx={0:xb};prev=D('B',5,0,xb);RL=[prev]
for i in (1,2,3,4,5,6):
    x,sx=match(prev.c,C['B',5,i],bx[i-1],(38,112,G-34,G),r=10);bx[i]=x;prev=D('B',5,i,x);RL.append(prev)
seq['rollIn']=path([(0,LIE),(260,RL[0]),(560,RL[1]),(880,RL[2])],40,(1,0))
q=path([(0,RL[2]),(290,RL[3]),(560,RL[4]),(860,RL[5]),(1150,RL[4]),(1420,RL[3]),(1700,RL[2])],48,(0,0));seq['roll']=(q[0][:-1],q[1][:-1])
seq['rollOut']=path([(0,RL[2]),(300,RL[1]),(600,RL[0]),(880,LIE)],40,(0,1))
# ---- up onto things and down from them (docs/cat-video-study.md): the leap drawings, turned ----
def rot(f,deg,p,to=None):
    """the drawing turned by deg (nose up is positive) about the point p, which ends up at `to`"""
    to=to or p;r=np.deg2rad(deg);yy,xx=np.mgrid[0:H,0:W].astype(np.float32);dx,dy=xx-to[0],yy-to[1]
    sx=dx*np.cos(r)-dy*np.sin(r)+p[0];sy=dx*np.sin(r)+dy*np.cos(r)+p[1]
    c=clean(warp(f.c,np.dstack([xx-sx,yy-sy]).astype(np.float32),1.));x,y=turned((f.r[0]+PX,G-f.r[1]),deg,p,to);return F(c,(x-PX,G-y))
def turned(q,deg,p,to):
    r=np.deg2rad(deg);dx,dy=q[0]-p[0],q[1]-p[1];return (dx*np.cos(r)+dy*np.sin(r)+to[0],-dx*np.sin(r)+dy*np.cos(r)+to[1])
MIDDLE=(68,66);HIGH=26   # a leaping cat's middle in the drawings; flight and hanging are drawn HIGH px higher so they fit
HIND,FORE=(29,85),(100,86);extra={'high':HIGH}
PITCH=list(range(-56,77,4))
seq['pitch']=([rot(a[1] if d>=16 else a[2] if d>-8 else a[3],d,MIDDLE,(PX,MIDDLE[1]-HIGH+8)) for d in PITCH],[30]*len(PITCH))
def middle(f_deg,p,to):x,y=turned(MIDDLE,f_deg,p,to);return [round(x-PX,1),round(G-y,1)]
extra['mid']=round(G-MIDDLE[1],1)-8+HIGH    # height of the middle in the flight drawings
# straight up: hind paws stay where they were while the body unfolds over them
st_=lambda d:rot(a[0],d,HIND,(50,86))
mark(c2,st_(28),((50,74),(50,86)),((87,86),turned((103,87),28,HIND,(50,86))),((79,80),turned((93,82),28,HIND,(50,86))))
seq['spring']=path([(0,c0),(55,c2),(95,st_(28)),(125,st_(44)),(150,st_(60))],19,(0,0));extra['spring']=middle(60,HIND,(50,86))
# nose first: the forepaws land and stay, the rump comes down behind them
pl_=lambda d:rot(a[3],d,FORE,(PX+28,G-3))
seq['plop']=path([(0,pl_(-48)),(35,pl_(-34)),(70,pl_(-20)),(105,pl_(-8)),(150,l),(260,l),(480,S0)],18,(0,1));extra['plop']=middle(-48,FORE,(PX+28,G-3))
adv['plop']=[int(round(16*min(1,(sum(seq['plop'][1][:i])/300)**.7))) for i in range(len(seq['plop'][0])+1)]
# hooked by the forepaws, hind legs kicking; then hauls itself up over them
def hook(i,d):
    q=R[i];ys,xs=np.nonzero(q.c[76:,84:]);k=(xs+.2*ys).argmax();return rot(q,d,(84+xs[k]-2,76+ys[k]-1),(PX+26,G-HIGH-39))
seq['hang']=path([(0,hook(6,76)),(120,hook(0,70)),(240,hook(1,74)),(360,hook(0,70)),(480,hook(6,76))],40,(0,0));seq['hang']=(seq['hang'][0][:-1],seq['hang'][1][:-1]);extra['hang']=[26,HIGH+48]
# drawings that reach below the ground they belong to are drawn `up` px higher; the brain puts them back
def lifted(n,keys,ms,ez):
    """keys: (time, how far the drawing was raised, drawing)"""
    seq[n]=path([(t,f) for t,_,f in keys],ms,ez);T=[k[0] for k in keys];U=[k[1] for k in keys];c=0;o=[]
    for m in seq[n][1]:o.append(round(float(np.interp(c,T,U)),1));c+=m
    o[-1]=U[-1];extra.setdefault('up',{})[n]=o
paws=lambda i,d,u:rot(a[i],d,FORE,(PX+26,G-3-u))
lifted('haul',[(0,HIGH+36,hook(6,76)),(150,52,paws(1,56,52)),(290,36,paws(1,32,36)),(400,12,paws(2,10,12)),(480,0,l),(720,0,S0)],24,(0,1))
extra['up']['hang']=[HIGH+36]*len(seq['hang'][0])
# leaning over the edge, hind paws holding on
ov=lambda d,u:rot(a[3],d,HIND,(50,86-u))
lifted('dip',[(0,0,l),(150,12,ov(-12,12)),(290,34,ov(-28,34)),(420,44,ov(-42,44))],24,(0,0))
x,y=turned(MIDDLE,-42,HIND,(50,86-44));extra['dip']=[round(float(x-PX),1),round(float(G-y-44),1)]
# up on its hind legs, forepaws against something; one paw then the other
seq['rearUp']=path([(0,l),(120,st_(24)),(260,st_(48)),(400,st_(66))],25,(1,1))
st2=rot(R[0],66,(38,86),(50,86))
seq['scratch']=path([(0,st_(66)),(95,st2),(190,st_(66))],24,(1,1))
seq['rearDown']=rev(seq['rearUp'])
def at(f,x=0):   # middle of a drawn body, from the outline: where flight has to take over
    ys,xs=np.nonzero(f.c);return [round(float(xs.mean()-PX),1),round(float(G-ys.mean()),1)]
z_=at(rot(a[1],0,MIDDLE));off=(MIDDLE[0]-PX-z_[0],G-MIDDLE[1]-z_[1])
for n_,f_ in (('launch',a[0]),('land',a[3])):x,y=at(f_);extra[n_]=[round(x+off[0],1),round(y+off[1],1)]
extra['spring']=[round(float(v),1) for v in extra['spring']];extra['plop']=[round(float(v),1) for v in extra['plop']]
del extra['hang']
for d in ('hang',):x,y=turned(MIDDLE,76,(98,86),(PX+26,G-3));extra[d]=[round(float(x-PX),1),round(float(G-y),1)]
if __name__=='__main__':
    pickle.dump(_mid,open('out/mid.pkl','wb'))
    pickle.dump(dict(seq={k:([f.c for f in v[0]],v[1]) for k,v in seq.items()},root={k:[f.r for f in v[0]] for k,v in seq.items()},hb=hb,adv=adv,HEADST=HEADST,HEADS=HEADS,extra=extra),open('out/baked.pkl','wb'))
    print({k:(len(v[0]),sum(v[1])) for k,v in seq.items()},'frames',sum(len(v[0]) for v in seq.values()))
