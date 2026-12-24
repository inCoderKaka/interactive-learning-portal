from lib import *
S=8
def tube(pts,rad,n=40):
    """smooth Catmull-Rom through pts with radii"""
    P=np.array([pts[0]]+list(pts)+[pts[-1]],float);R=np.array([rad[0]]+list(rad)+[rad[-1]],float);o=[]
    k=len(pts)-1
    for i in range(k):
        for t in np.linspace(0,1,n//k,endpoint=i==k-1):
            f=lambda A:.5*((2*A[i+1])+(-A[i]+A[i+2])*t+(2*A[i]-5*A[i+1]+4*A[i+2]-A[i+3])*t*t+(-A[i]+3*A[i+1]-3*A[i+2]+A[i+3])*t**3)
            p=f(P);o.append((p[0],p[1],f(R),(i+t)/k))
    return o
def leg(pts,rad,pawang,far,shape,sock=.62,hind=True):
    """paint one leg on a native-size index canvas. returns (fill index image, coverage mask)"""
    H,W=shape;yy,xx=np.mgrid[0:H*S,0:W*S]/S+.5/S
    best=np.full((H*S,W*S),9.);T=np.zeros((H*S,W*S));N=np.zeros((H*S,W*S))
    c=tube(pts,rad)
    for j,(x,y,r,t) in enumerate(c):
        d=np.hypot(xx-x,yy-y)/r;k=d<best;best[k]=d[k];T[k]=t;N[k]=((xx-x)/r)[k]
    # paw: an ellipse ahead of the ankle
    px,py=pts[-1];ca,sa=np.cos(pawang),np.sin(pawang)
    ex=(xx-px-1.0*ca)*ca+(yy-py-1.0*sa)*sa;ey=-(xx-px-1.0*ca)*sa+(yy-py-1.0*sa)*ca
    d=np.sqrt((ex/4.3)**2+(ey/2.9)**2);paw=d<1;ins=(best<1)|paw
    T[paw]=1.05;N[paw]=(ex/4.3)[paw]
    def down(a):return a.reshape(H,S,W,S).mean((1,3))
    cov=down(ins.astype(float));den=np.maximum(cov,1e-6)
    t=down(T*ins)/den;n=down(N*ins)/den
    m=cov>=.5;out=np.zeros((H,W),np.uint8)
    if far:
        out[m]=GR[2];out[m&(t<sock)]=BR2;out[m&(t<sock-.18)]=BR;out[m&(t>=sock)&(n<-.35)]=GR[1];out[m&(t>=sock)&(n>.25)]=GR[3]
    else:
        out[m]=OR[3];out[m&(n<-.3)]=OR[2];out[m&(n<-.65)]=OR[1]
        stripe=np.abs(t-(sock-.19))<.05
        out[m&stripe&(n<.45)]=OR[1]
        s=m&(t>=sock-.03+.05*np.sin(np.arange(W)*2.1)[None]);out[s]=CR[4];out[s&(n<-.35)]=CR[2];out[s&(n<-.7)]=CR[1]
        # underside of the paw a touch darker, like the painted ones
        dn=np.roll(m,-1,0);out[s&~dn]=CR[2]
    return out,m
def stamp(dst,out,m,body=None,joinY=None):
    """draw leg with a 1px outline; over the body the outline only shows below the join"""
    u,d,l,r=nb(m);ring=(u|d|l|r)&~m
    # nb gives neighbours' value: ring = outside pixels touching the leg
    for y,x in zip(*np.nonzero(ring)):
        if body is not None and body[y,x]:
            if joinY is not None and y>=joinY:dst[y,x]=BR2 if y<joinY+4 else O2
        elif joinY is None or y>=joinY-1:dst[y,x]=O
    Y=np.arange(m.shape[0])[:,None]
    if joinY is None:k=m
    else:
        # above the join the leg only tints the coat inside the body: the body's own outline and shading stay
        inside=body&(pc[dst]!=6)
        k=m&((Y>=joinY)|(inside&(Y>=joinY-2)))
    dst[k]=out[k]
