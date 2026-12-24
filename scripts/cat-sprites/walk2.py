from walk import *
CW,CH,OX,OY=100,74,5,16;GY=OY+55   # ground row (paw bottom)
def base():
    q=Q['A',0,3].copy();h,w=q.shape
    lim=np.interp(np.arange(w),[0,26,39,44,52,55,62,70,87],[60,40,40,41,42,42,42,43,60])
    yy=np.arange(h)[:,None];q[yy>lim[None]]=0
    q[41:,62:]=np.where(np.isin(pc[q[41:,62:]],[3,4]),0,q[41:,62:])
    q=clean(q)
    c=np.zeros((CH,CW),np.uint8);put(c,q,OX,OY);return c
B=base()
# parts: tail (left of the rump), head (polygon), torso
xx,yy=np.meshgrid(np.arange(CW)-OX,np.arange(CH)-OY)
def poly(pts):
    im=Image.new('1',(CW,CH));ImageDraw.Draw(im).polygon([(x+OX,y+OY) for x,y in pts],fill=1);return np.array(im)
HEAD=poly([(55,19),(56,10),(60,-2),(90,-2),(90,33),(72,33),(68,31),(62,30),(58,26),(55,22)])&(B>0)
TAIL=(xx<=27)&(yy<32)&(B>0)&~((xx>=26)&(yy>30))
def tail(ph,A=2.2):
    """the tail sways: each column shifts by whole pixels, more toward the tip, as a travelling wave"""
    o=np.zeros_like(B)
    for x in range(CW):
        X=x-OX
        if X>27 or not TAIL[:,x].any():continue
        d=(27-X)/27.;s=int(np.round(A*d**1.2*np.sin(ph-d*2.4)))
        col=np.where(TAIL[:,x],B[:,x],0);ys=np.nonzero(col)[0]
        for y in ys:
            if 0<=y+s<CH:o[y+s,x]=col[y]
    # close steps between columns so the outline never breaks
    return o
def torso():
    t=np.where(HEAD|TAIL,0,B)
    # carry the coat a little under the head and tail so 1px moves never open a gap
    f=t.copy()
    for _ in range(3):
        u=np.roll(f,1,1);v=np.roll(f,1,0);g=(f==0)&(HEAD|TAIL)
        cand=np.where((u>0)&(pc[u]!=6),u,np.where((v>0)&(pc[v]!=6),v,0));f=np.where(g&(cand>0),cand,f)
    return f
T0=torso()
smooth=lambda t:t*t*(3-2*t)
N=32;DUTY=.625;STR=N*DUTY   # the body advances 1px a frame, so a planted paw slides back STR=20px
def foot(u,x0,lift):
    if u<DUTY:
        s=u/DUTY;return x0+STR*(.5-s),0.,0. if s<.86 else (s-.86)/.14*.45,s
    w=(u-DUTY)/(1-DUTY);x=x0+STR*(-.5+smooth(w));y=lift*np.sin(np.pi*w)**1.15
    return x,y,.45*(1-w)**1.5+ .5*np.sin(np.pi*w)*(1-w)-.18*np.sin(np.pi*w)*w,-w
HIP=(32,35);SHO=(57,34)
def limb(u,hind,far,bob):
    hx,hy=HIP if hind else SHO;hx+=3 if far else 0
    px,py,ang,s=foot(u,hx+(-1.5 if hind else 2.0),5.2 if hind else 5.6)
    P=np.array([px,55-2.4-py]);H=np.array([hx,hy+bob])
    if hind:
        lift=py/5.2
        hock=P+np.array([-2.6-1.2*lift,-6.2+.8*lift]);knee=H*.45+hock*.55+np.array([3.2+1.5*lift,-.5]);pts=[H,knee,hock,P];rad=[7.2,5.6,3.9,3.3]
    else:
        lift=py/5.6;fw=(px-hx)/10
        wr=P+np.array([-1.2+2.6*lift,-6.3-.3*lift]);el=H*.42+wr*.58+np.array([-1.6-1.0*lift,-.2]);pts=[H,el,wr,P];rad=[6.0,4.9,3.9,3.4]
    pts=[(x+OX,y+OY) for x,y in pts]
    return leg(pts,rad,ang,far,(CH,CW),sock=.70 if hind else .68,hind=hind)
def frame(i):
    t=i/N;TAU=2*np.pi
    # shoulders and hips dip as a leg takes the weight: twice a cycle, one pixel
    bob=int(np.round(.5+.62*np.cos(TAU*2*(t-.30))))-0
    c=np.zeros((CH,CW),np.uint8)
    far=[limb((t-.5)%1,True,True,bob),limb((t-.75)%1,False,True,bob)]
    near=[limb(t%1,True,False,bob),limb((t-.25)%1,False,False,bob)]
    for o,m in far:stamp(c,o,m)
    tl=tail(TAU*t)
    put(c,tl,0,bob)
    body=np.zeros_like(c);put(body,T0,0,bob);k=body>0;c[k]=body[k]
    for o,m in near:stamp(c,o,m,body=(c>0)&(np.arange(CH)[:,None]<=OY+41+bob),joinY=OY+38+bob)
    hb=int(np.round(.5+.62*np.cos(TAU*2*(t-.36))))   # the head follows a touch later
    put(c,np.where(HEAD,B,0),0,hb)
    return clean(c)
if __name__=='__main__':
    show([B,T0,np.where(HEAD,B,0),tail(1.)],'out/parts.png',4,5)
    show([frame(i) for i in range(0,32,4)],'out/w.png',4,6)
