"""Takes the painted tail off every pose. The site draws its own, simulated tail (lib/cat/pixel/tail.ts), so all a
drawing has to say is where the tail joins the body."""
from lib import *
def disc(r):
    d=int(np.ceil(r));yy,xx=np.mgrid[-d:d+1,-d:d+1];return ((yy*yy+xx*xx)<=r*r).astype(np.uint8)
def cut(q,R=6.6):
    """mask of the tail: the thin part at the back that a disc wider than a tail can't reach"""
    m=q>0;h,w=q.shape;P=9;M=np.pad(m,P).astype(np.uint8)
    op=cv2.morphologyEx(M,cv2.MORPH_OPEN,disc(R))[P:-P,P:-P]>0
    rest=m&~op;yy,xx=np.mgrid[:h,:w]
    n,lab,st,ce=cv2.connectedComponentsWithStats(rest.astype(np.uint8),connectivity=8)
    ok=[i for i in range(1,n) if ce[i][0]<w*.42 and st[i,1]+st[i,3]<h-4 and st[i,4]>=5]
    if not ok:return np.zeros_like(m)
    # the tail's main piece, then every piece it touches further along
    main=max(ok,key=lambda i:st[i,4]);t=lab==main
    if t.sum()<55:return np.zeros_like(m)
    # anything the tail would leave behind on its own (a tip wider than the disc) goes with it
    left=m&~t;n2,l2,s2,_=cv2.connectedComponentsWithStats(left.astype(np.uint8),connectivity=4)
    big=1+s2[1:,4].argmax()
    for i in range(1,n2):
        if i!=big:t|=l2==i
    for i in ok:
        if i!=main and (cv2.dilate(t.astype(np.uint8),disc(2))>0)[lab==i].any():t|=lab==i
    return t
def untail(q,R=6.6):
    """the pose without its tail, and the joint: (x, y) a little inside the rump, or None if the tail was out of sight"""
    t=cut(q,R)
    if not t.any():return q,None
    b=q.copy();b[t]=0
    # smooth the stump: what sticks out of the rump where the tail was
    m=b>0;near=cv2.dilate(t.astype(np.uint8),disc(4))>0
    P=9;sm=cv2.morphologyEx(np.pad(m,P).astype(np.uint8),cv2.MORPH_OPEN,disc(5))[P:-P,P:-P]>0
    b[near&m&~sm]=0
    edge=(b>0)&(cv2.dilate(t.astype(np.uint8),disc(3))>0)
    ys,xs=np.nonzero(edge);y,x=ys.mean(),xs.mean()
    return clean(b),(float(x+2),float(y))
if __name__=='__main__':
    C={k:clean(q) for k,q in Q.items()}
    use=[('A',1,i) for i in range(1,8)]+[('A',2,i) for i in range(8)]+[('A',3,i) for i in range(1,8)]+[('A',4,i) for i in range(1,6)]+[('A',5,i) for i in range(1,8)]+[('B',0,i) for i in (2,4,6)]+[('B',1,i) for i in range(6)]+[('B',2,i) for i in range(7)]+[('B',3,i) for i in range(1,7)]+[('B',4,1),('B',4,2)]+[('B',5,i) for i in range(7)]
    o=[];none=[]
    for k in use:
        b,r=untail(C[k])
        if r:
            x,y=int(round(r[0])),int(round(r[1]));b=b.copy();b[max(0,y-1):y+2,max(0,x-1):x+2]=GR[0]
        else:none.append(k)
        o.append(b)
    print('no tail in',none);show(o,'out/t2.png',9,2)
