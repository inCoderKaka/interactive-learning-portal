from lib import *
ORD=[5,6,2,1,3,4,7]
def reg(a,b,box=None):
    """offset (dx,dy) that puts sprite b over a: best match of the head and torso colours"""
    best=None
    A=np.zeros((130,170),np.uint8);A[30:30+a.shape[0],30:30+a.shape[1]]=a;la=PL2[A]
    for dy in range(-10,11):
        for dx in range(-14,15):
            Bc=np.zeros_like(A);Bc[30+dy:30+dy+b.shape[0],30+dx:30+dx+b.shape[1]]=b
            k=(A>0)&(Bc>0);w=k[:, :]
            if box is not None:w=w&box(A)
            v=((la-PL2[Bc])**2).sum(-1)
            s=v[w].mean()+0.15*((A>0)!=(Bc>0)).sum()
            if best is None or s<best[0]:best=(s,dx,dy)
    return best[1:]
PL2=np.concatenate([[[0,0,0]],PL])
if __name__=='__main__':
    fr=[clean(Q['A',1,i]) for i in ORD]
    show(fr,'out/r.png',4,6)
    for i in range(7):print(ORD[i],ORD[(i+1)%7],reg(fr[i],fr[(i+1)%7]),fr[i].shape)
