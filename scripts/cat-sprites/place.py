from tween import *
W,H,G=150,96,90      # canvas, and the ground: the row just under the paws
PX=66                # the pivot column: the cat's place on the page, and what it turns about
def at(q,x,lift=0):
    c=np.zeros((H,W),np.uint8);h,w=q.shape;put(c,q,x,G-h-lift);return c
C={k:clean(q) for k,q in Q.items()}
def crop(q):
    ys,xs=np.nonzero(q);return q[ys.min():ys.max()+1,xs.min():xs.max()+1]
C={k:crop(q) for k,q in C.items()}
def match(ref,q,x0,box,r=14,lift=0):
    """x that best lines q up with the placed drawing ref, judged inside box=(x0,x1,y0,y1) of ref"""
    bx=slice(box[2],box[3]),slice(box[0],box[1]);best=None
    for x in range(x0-r,x0+r+1):
        c=at(q,x,lift);a,b=ref[bx],c[bx];both=(a>0)&(b>0);
        s=np.where(both,np.sqrt(((PL2[a]-PL2[b])**2).sum(-1)),np.where((a>0)!=(b>0),60,0)).mean()
        if best is None or s<best[0]:best=(s,x)
    return best[1],round(best[0],1)
if __name__=='__main__':
    import walk2
    st=np.zeros((H,W),np.uint8);
    X={}
    sit=at(C['B',1,0],40);X['B',1,0]=40;low=(40,115,G-26,G)
    for r in (1,2,3,4):
        for i in range(8):
            if (r,i)!=(1,0):
                x,s=match(sit,C['B',r,i],40,(48,78,G-24,G));X['B',r,i]=x;print('B',r,i,x,s,end=' | ')
        print()
    # sit-down: front paws stay planted
    x,s=match(sit,C['A',4,5],36,(74,112,G-14,G));X['A',4,5]=x;print('A45',x,s)
    for i in (4,3,2,1,0):
        ref=at(C['A',4,i+1],X['A',4,i+1]);xs=np.nonzero(ref[G-3:G].any(0))[0];x,s=match(ref,C['A',4,i],X['A',4,i+1]-3,(xs.max()-22,xs.max()+3,G-14,G));X['A',4,i]=x;print('A4',i,x,s,end=' | ')
    print()
    x,s=match(sit,C['A',5,1],50,(48,80,G-24,G));X['A',5,1]=x;print('A51',x,s)
    for i in range(2,8):
        ref=at(C['A',5,i-1],X['A',5,i-1]);x,s=match(ref,C['A',5,i],X['A',5,i-1],(40,80,G-26,G));X['A',5,i]=x;print('A5',i,x,s,end=' | ')
    print();pickle.dump(X,open('out/x.pkl','wb'))
    fr=[at(C[k],X[k]) for k in [('A',4,i) for i in range(6)]+[('B',1,0)]+[('A',5,i) for i in range(1,8)]+[('B',3,3),('B',2,3),('B',4,3),('B',1,3)]]
    show(fr,'out/p.png',6,3)
