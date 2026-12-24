from place import *
import walk2 as wk, json, sys
X=pickle.load(open('out/x.pkl','rb'))
def D(s,r,i,x=None,lift=0):return at(C[s,r,i],X[s,r,i] if x is None else x,lift)
def shift(c,dx,dy):
    o=np.zeros_like(c);ys,xs=np.nonzero(c);k=(ys+dy>=0)&(ys+dy<H)&(xs+dx>=0)&(xs+dx<W);o[ys[k]+dy,xs[k]+dx]=c[ys[k],xs[k]];return o
def flip(c):  # mirror about the pivot column
    o=np.zeros_like(c);ys,xs=np.nonzero(c);nx=2*PX-xs;k=(nx>=0)&(nx<W);o[ys[k],nx[k]]=c[ys[k],xs[k]];return o
def tw(fr,n=1,loop=False):
    """n in-betweens after every drawing"""
    o=[];m=len(fr)
    for i in range(m if loop else m-1):
        a,b=fr[i],fr[(i+1)%m];o.append(a);o+=[tween(a,b,(j+1)/(n+1)) for j in range(n)]
    if not loop:o.append(fr[-1])
    return o
PX=69;DX,DY=16,18
# ---- the leg-driven cat: walking and standing share one body, so they join without a seam ----
def feet(i):
    t=i/wk.N;f=[]
    for u,hind,far in (((t-.5)%1,1,1),((t-.75)%1,0,1),(t%1,1,0),((t-.25)%1,0,0)):
        hx=(wk.HIP if hind else wk.SHO)[0]+(3 if far else 0);px,py,a,s=wk.foot(u,hx+(-1.5 if hind else 2.),5.2 if hind else 5.6);f.append((px,py,a))
    return f
STANDF=[(wk.HIP[0]+5.5,0,0),(wk.SHO[0]+6.,0,0),(wk.HIP[0]-3.,0,0),(wk.SHO[0]+1.,0,0)]
def rig(ft,bob,hb,ph,amp=2.2):
    c=np.zeros((wk.CH,wk.CW),np.uint8);L=[]
    for (px,py,a),hind,far in zip(ft,(1,0,1,0),(1,1,0,0)):
        orig=wk.foot;wk.foot=lambda *_:(px,py,a,0)
        L.append(wk.limb(0,bool(hind),bool(far),bob));wk.foot=orig
    for o,m in L[:2]:wk.stamp(c,o,m)
    wk.put(c,wk.tail(ph,amp),0,bob);b=np.zeros_like(c);wk.put(b,wk.T0,0,bob);c[b>0]=b[b>0]
    for o,m in L[2:]:wk.stamp(c,o,m,body=(c>0)&(np.arange(wk.CH)[:,None]<=wk.OY+41+bob),joinY=wk.OY+38+bob)
    wk.put(c,np.where(wk.HEAD,wk.B,0),0,hb)
    o=np.zeros((H,W),np.uint8);put(o,wk.clean(c),DX,DY);return o
TAU=2*np.pi
def bobs(t):return int(np.round(.5+.62*np.cos(TAU*2*(t-.30)))),int(np.round(.5+.62*np.cos(TAU*2*(t-.36))))
WALK=[rig(feet(i),*bobs(i/32),TAU*i/32) for i in range(32)];WALKHB=[bobs(i/32)[1] for i in range(32)]
NS=24
def br(i,n,lag=0):return int(round(.5-.5*np.cos(TAU*(i/n-lag))))
STAND=[rig(STANDF,br(i,NS),br(i,NS,.08),TAU*i/NS,2.6) for i in range(NS)];STANDHB=[br(i,NS,.08) for i in range(NS)]
def mixf(a,b,t):return [tuple(p*(1-t)+q*t for p,q in zip(x,y)) for x,y in zip(a,b)]
def step(k,up):  # between standing and walk frame k
    out=[]
    for t in ((.25,.5,.75) if up else (.75,.5,.25)):
        f=mixf(STANDF,feet(k),t);f=[(x,max(y,1.6*np.sin(np.pi*t) if abs(x-s[0])>2.5 else 0),a) for (x,y,a),s in zip(f,STANDF)]
        out.append(rig(f,0,0,0))
    return out
S0=STAND[0]
# ---- blinking ----
def blink(c,amt):
    o=c.copy();g=(pc[c]==5);n,lab,st,cen=cv2.connectedComponentsWithStats(cv2.dilate(g.astype(np.uint8),np.ones((3,3))),connectivity=8)
    inner=c>0
    for _ in range(1):u,d,l,r=nb(inner);inner=inner&u&d&l&r
    for i in range(1,n):
        if st[i,4]<14:continue
        x,y,w,h=st[i,:4];gy,gx=np.nonzero(g&(lab==i));cx,cy=x+(w-1)/2,y+(h-1)/2
        yy,xx=np.mgrid[0:H,0:W];ell=((xx-cx)/(w/2+.9))**2+((yy-cy+.5)/(h/2+1.4))**2<=1
        eye=ell&inner&((pc[c]!=2)|(LUM[c]>60)&(np.abs(xx-cx)<w/2-1.5)&(yy<cy))&(pc[c]!=4)
        ys,xs=np.nonzero(eye)
        if not len(ys):continue
        t,b_=ys.min(),ys.max();line=int(round(cy+(0 if amt<1 else h*.22)));x0_,x1_=xs.min(),xs.max();wide=x1_-x0_>=6
        for X_ in np.unique(xs):
            e=min(X_-x0_,x1_-X_);ly=line-(1 if (e<2 if wide else e<1) else 0)  # a closed eye curves like a smile
            for y_ in ys[xs==X_]:
                if y_<ly:o[y_,X_]=OR[2] if y_==ly-1 else OR[3]
                elif y_==ly:o[y_,X_]=O
                elif amt==1:o[y_,X_]=OR[3]
    return o
# ---- the sitting cat: body, tail and head move separately ----
def pmask(pts):
    im=Image.new('1',(W,H));ImageDraw.Draw(im).polygon(pts,fill=1);return np.array(im)
SIT=D('B',1,0)
HP={'f':(SIT,pmask([(74,52),(76,58),(79,62),(84,64),(90,65),(97,65),(108,60),(112,40),(104,28),(77,28),(75,46)])),
 'v':(D('B',4,1),pmask([(70,49),(72,57),(75,60),(80,62),(85,64),(93,64),(99,62),(106,55),(106,28),(70,28)])),
 'u':(D('B',4,2),pmask([(69,46),(70,55),(74,59),(79,61),(85,61),(93,60),(98,58),(104,50),(104,26),(64,26)]))}
HEADS={k:np.where(m,c,0) for k,(c,m) in HP.items()}
hm=HP['f'][1];STAIL=(np.arange(W)[None]<=55)&(np.arange(H)[:,None]<78)&(SIT>0)
STAIL&=~((np.arange(W)[None]>52)&(np.arange(H)[:,None]>76))
SB=np.where(hm|STAIL,0,SIT)
for x in range(70,98):  # carry the neck up under the head, so any head can sit on it
    ys=np.nonzero(SB[:,x])[0]
    if len(ys):
        y0=ys.min();src=SB[y0,x]
        if x<=94 and pc[src]==6:
            k=[y for y in ys[:4] if pc[SB[y,x]]!=6];src=SB[k[0],x] if k else src
        lim=56 if x>76 else 58
        if x>=96:SB[lim:y0+1,x]=0 if y0<72 else SB[y0,x];SB[:67,x]=0;continue
        if x==95:SB[lim:y0+1,x]=O
        elif pc[src] in (2,3) or x>=84:
            # the chest: clean cream up to the chin, a soft edge at the front
            for y in range(lim,y0+3):
                if pc[SB[y,x]]!=1 or y<=y0:SB[y,x]=CR[3] if x==94 or y>y0 else CR[4]
        else:SB[lim:y0+1,x]=src
SB[:72,96:]=0
for y in range(56,72):
    if not SB[y,95]:SB[y,95]=O
def stail(ph,A=3.4):
    """the upright tail sways sideways from its root: rows slide by whole pixels, the tip most and last"""
    o=np.zeros((H,W),np.uint8)
    for y in range(H):
        xs=np.nonzero(STAIL[y])[0]
        if not len(xs):continue
        d=np.clip((77-y)/29.,0,1);s=int(np.round(A*d**1.5*np.sin(ph-d*1.5)))
        for x in xs:
            if 0<=x+s<W:o[y,x+s]=SIT[y,x]
    # fill any sideways step so the tail stays joined
    return o
NT=32
def sitbody(i):
    b=br(i,NT);c=stail(TAU*i/NT)
    t=SB.copy()
    if b:  # breathing in: the back and chest rise a pixel, the paws stay put
        up=np.zeros_like(SB);up[:79]=SB[1:80];t=np.where(np.arange(H)[:,None]<79,up,SB)
    c=np.where(t>0,t,c);
    return c
SITB=[sitbody(i) for i in range(NT)];SITHB=[br(i,NT) for i in range(NT)]

SITREF=np.where(HEADS['f']>0,HEADS['f'],SITB[0])
# ---- painted actions ----
seq={}
A=lambda i:D('A',4,i)
down=[S0]+[A(i) for i in (1,2,3,4,5)]+[SITREF]
sd=tw(down,1);seq['sitDown']=(sd,[50]*len(sd));su=sd[::-1];seq['standUp']=(su,[45]*len(su))
b=[SITREF]+[D('B',1,i) for i in (1,2,3,4,5)]+[SITREF];q=tw(b,1);seq['swat']=(q,[60,55,60,50,70,34,60,34,80,45,60,50,50])
g0=[SITREF,D('B',2,0),D('B',2,1),D('B',2,2)];g1=[D('B',2,2),D('B',2,5)]
lick=[D('B',2,2),tween(D('B',2,2),D('B',2,5),.25),tween(D('B',2,2),D('B',2,5),.45),tween(D('B',2,2),D('B',2,5),.25)]
rub=[D('B',2,2),D('B',2,3),D('B',2,4),D('B',2,3),D('B',2,4),D('B',2,2)];gi=tw(g0,1);ru=tw(rub,1);go=tw([D('B',2,2),D('B',2,5),D('B',2,6),SITREF],1)
seq['groomIn']=(gi,[70]*len(gi));seq['lick']=(lick,[110,90,110,90]);seq['rub']=(ru,[80]*len(ru));seq['groomOut']=(go,[80]*len(go))
y=tw([SITREF,D('B',3,1),D('B',3,2),D('B',3,3),D('B',3,4),D('B',3,5),D('B',3,6),SITREF],1);seq['yawn']=(y,[70,70,220,80,110,90,520,120,420,90,160,120,380,110,60])
ld=tw([SITREF,D('A',5,1),D('A',5,2),D('A',5,3),D('A',5,4)],1);seq['lieDown']=(ld,[70]*len(ld));seq['sitUp']=(ld[::-1],[70]*len(ld))
LIE=D('A',5,4)
def breathe(c,top=60,x1=200):  # the back swells a pixel; head and paws stay
    o=c.copy();cols=np.zeros(W,bool);xs=np.nonzero(c.any(0))[0];cols[xs.min()+5:min(x1,xs.max())]=1
    for x in np.nonzero(cols)[0]:
        ys=np.nonzero(c[:,x])[0]
        if len(ys):t=ys.min();o[t-1:t+7,x]=c[t:t+8,x]
    return o
seq['lie']=([LIE,breathe(LIE,x1=77)],[1100,900])
dz=tw([LIE,D('A',5,5),D('A',5,6),D('A',5,7)],2);seq['doze']=(dz,[130,110,110,500,130,130,130,260,130,160]);seq['wake']=(dz[::-1],[120]*len(dz))
Z=D('A',5,7);seq['sleep']=([Z,breathe(Z,x1=77)],[1500,1300])
def al(r,i,ref,x0,box):x,s=match(ref,C['A',r,i],x0,box);X['A',r,i]=x;print('A',r,i,x,s,end=' | ');return D('A',r,i)
st1=al(3,1,S0,36,(40,66,G-14,G));s=[st1]
for i in (2,3,4,5,6,7):s.append(al(3,i,s[-1],X['A',3,i-1],(X['A',3,i-1]+2,X['A',3,i-1]+44,G-16,G)))
d=X['A',3,1]
kk=C['A',2,0];cx,_=match(LIE,kk,X['A',5,4]-20,(50,84,G-22,G));CR0=at(kk,cx);rise=[LIE,tween(LIE,D('A',5,2),.6),tween(LIE,CR0,.6),CR0,tween(CR0,s[0],.35),tween(CR0,s[0],.7)]
bow=tw([s[0],s[1],s[2]],2);hold=[s[2],blink(s[2],1),shift(blink(s[2],1),0,0)]
out=tw([s[2],s[4],s[5],S0],2)
seq['stretch']=(rise+bow+[blink(s[2],.5),blink(s[2],1),blink(s[3],1),blink(s[2],1),blink(s[2],.5)]+out,[90,70,50,90,60,60]+[85]*len(bow)+[90,420,300,420,90]+[80]*len(out))
# jump
c0=al(2,0,S0,24,(40,100,G-30,G));c1=al(2,1,c0,X['A',2,0],(40,110,G-40,G));c2=al(2,2,c1,X['A',2,1],(40,110,G-40,G))
seq['crouch']=([S0,tween(S0,c0,.4),tween(S0,c0,.75),c0],[45,45,45,60])
seq['wiggle']=([c0,shift(tween(c0,c1,.5),0,0),c1,tween(c0,c1,.5)],[70,60,70,60])
a=[al(2,i,c2,X['A',2,2]-4,(70,112,30,G-20)) for i in (3,4,5,6)]
air=[c2,tween(c2,a[0],.5)]+tw(a,1);seq['air']=(air,[60]*len(air))
l=al(2,7,S0,24,(40,110,G-40,G));seq['land']=([tween(a[3],l,.6),l,shift(l,0,0),tween(l,S0,.5)],[40,90,40,60])
# run: gallop order, with one in-between each; the airborne drawings are lifted
import run as rn
base=None;R=[]
for n,i in enumerate(rn.ORD):
    lift={5:4,6:1,2:0,1:0,3:0,4:0,7:2}[i]
    x,sx=match(S0,C['A',1,i],24,(75,112,28,G-34),r=16,lift=lift);print('run',i,x,sx,end=' | ');R.append(at(C['A',1,i],x,lift))
RUN=tw(R,1,True);seq['run']=(RUN,[26]*14)
rs=[tween(S0,R[5],.5),R[5],tween(R[5],R[6],.5)];seq['runIn']=(rs,[45,45,35])
br0=[tween(R[2],l,.4),l,l,tween(l,S0,.5)];seq['runOut']=(br0,[50,130,60,60])
# turn: painted three-quarter and front views, then their mirror images
tt=[al2 for al2 in ()]
def cen(k):
    q=C[k];h,w=q.shape;low=np.nonzero((q[-6:]>0).any(0))[0];m=(low.min()+low.max())/2;return at(q,int(round(PX-m)))
T1,T2,T3=cen(('B',0,2)),cen(('B',0,6)),cen(('B',0,4))
half=[tween(S0,T1,.5),T1,T2];seq['turn']=(half+[flip(T2),flip(T1),flip(half[0])],[45,60,60,60,60,45])
# roll on its back
r0=al2=None
xb,sb=match(LIE,C['B',5,0],X['A',5,4]-14,(50,110,G-26,G));print('roll',xb,sb);bx={0:xb}
prev=at(C['B',5,0],xb);RL=[prev]
for i in (1,2,3,4,5,6):
    x,sx=match(prev,C['B',5,i],bx[i-1],(38,112,G-34,G),r=10);bx[i]=x;prev=at(C['B',5,i],x);RL.append(prev);print('B5',i,x,sx,end=' | ')
seq['rollIn']=(lambda q:(q,[80]*len(q)))(tw([LIE,RL[0],RL[1],RL[2]],2)[:-1])
q=tw([RL[2],RL[3],RL[4],RL[5],RL[4],RL[3]],2,True);seq['roll']=(q,[70]*len(q))
q=tw([RL[2],RL[1],RL[0],LIE],2);seq['rollOut']=(q,[80]*len(q))
seq['walk']=(WALK,[25]*32);seq['stand']=(STAND,[100]*NS)
for k in (0,16):seq['walkIn%d'%k]=(step(k,1),[45]*3);seq['walkOut%d'%k]=(step(k,0),[50]*3)
# startled: a hop on the spot, ears up
seq['hop']=([tween(S0,c0,.6),c2 if 0 else tween(S0,c0,.3),R[6],R[0],l,tween(l,S0,.5)],[60,30,70,120,70,60])
if __name__=='__main__':
    pickle.dump(dict(seq=seq,HEADS=HEADS,SITB=SITB,SITHB=SITHB,WALKHB=WALKHB,STANDHB=STANDHB,LIE=LIE,Z=Z,S0=S0),open('out/baked.pkl','wb'))
    print({k:len(v[0]) for k,v in seq.items()})
    comp=lambda h,i:clean(np.where(shift(HEADS[h],0,-SITHB[i])>0,shift(HEADS[h],0,-SITHB[i]),SITB[i]))
    show([comp('f',0),comp('v',0),comp('u',0),comp('f',16),comp('f',8),blink(comp('f',0),.5),blink(comp('f',0),1),blink(comp('v',0),1),STAND[0],STAND[12],blink(STAND[0],1),WALK[0],blink(LIE,1),Z,seq['sleep'][0][1],T2],'out/s1.png',4,4)
