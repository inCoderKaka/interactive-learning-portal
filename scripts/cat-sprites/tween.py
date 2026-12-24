from lib import *
PL2=np.concatenate([[[0,0,0]],PL])
def canvas(q,W=130,H=92,dx=0,dy=0):
    c=np.zeros((H,W),np.uint8);h,w=q.shape;x=(W-w)//2+dx;y=H-6-h+dy;c[y:y+h,x:x+w]=q;return c
def grey(c,U=4):
    L=np.where(c>0,PL2[c][...,0]*.55+PL2[c][...,2]*.5+20,140).astype(np.float32)
    g=cv2.resize(L,None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC);return np.clip(cv2.GaussianBlur(g,(0,0),1.6),0,255).astype(np.uint8)
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);dis.setFinestScale(0);dis.setVariationalRefinementIterations(12);dis.setVariationalRefinementAlpha(28)
def flow(a,b,U=4):
    f=dis.calc(grey(a,U),grey(b,U),None);f=cv2.GaussianBlur(f,(0,0),5);return cv2.resize(f,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_AREA)/U
def warp(c,f,t):
    """sample c at p - t*f(p): nearest, so colours stay in the palette and edges stay crisp"""
    H,W=c.shape;U=3
    # smooth sampling per palette class: supersample, then majority vote
    yy,xx=np.mgrid[0:H*U,0:W*U].astype(np.float32);yy=(yy+.5)/U-.5;xx=(xx+.5)/U-.5
    F=cv2.resize(f,(W*U,H*U),interpolation=cv2.INTER_LINEAR)
    s=cv2.remap(c,xx-t*F[...,0],yy-t*F[...,1],cv2.INTER_NEAREST,borderValue=0)
    s=s.reshape(H,U,W,U).transpose(0,2,1,3).reshape(H,W,U*U)
    o=np.zeros((H,W),np.uint8);cnt=np.zeros((H,W),int)
    for k in range(U*U):
        n=(s==s[...,k:k+1]).sum(-1);g=n>cnt;o[g]=s[...,k][g];cnt=np.maximum(cnt,n)
    fg=(s>0).sum(-1)>=(U*U+1)//2
    alt=np.where(o==0,s.max(-1),o);o=np.where(fg,alt,0);return o.astype(np.uint8)
def tween(a,b,t):
    if t<=0:return a
    if t>=1:return b
    return clean2(warp(a,flow(a,b),t) if t<.5 else warp(b,flow(b,a),1-t))
def clean2(c):return clean(c)
if __name__=='__main__':
    P=[(('A',1,5),('A',1,6)),(('A',1,1),('A',1,3)),(('A',4,3),('A',4,4)),(('B',3,1),('B',3,2)),(('B',1,2),('B',1,3)),(('A',3,1),('A',3,2)),(('B',2,2),('B',2,3)),(('A',5,3),('A',5,5))]
    out=[]
    for a,b in P:
        A,Bb=canvas(clean(Q[a])),canvas(clean(Q[b]));out+=[A,tween(A,Bb,.33),tween(A,Bb,.67),Bb]
    show(out,'out/t.png',8,2)
