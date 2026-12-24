import pickle,numpy as np,cv2;from PIL import Image,ImageDraw
from skimage.color import rgb2lab
Q,pal,pc=pickle.load(open('out/native.pkl','rb'));pc=np.array([0]+pc);PAL=np.concatenate([[[0,0,0]],pal]).astype(np.uint8)
PL=rgb2lab(pal[None]/255.)[0];LUM=np.concatenate([[999],PL[:,0]])
def ix(h):
    c=np.array([int(h[i:i+2],16) for i in (1,3,5)]);return int(np.abs(PAL[1:].astype(int)-c).sum(1).argmin())+1
O=ix('#23120a');O2=ix('#34180a');BR=ix('#512912');BR2=ix('#7e3b15')
OR=[ix(h) for h in ('#ab4a12','#cd6016','#e57a20','#f28e2f','#f4ae61')]
CR=[ix(h) for h in ('#cab39d','#e3ccb7','#f4dfc1','#f6ead8','#fcf7ec')]
GR=[ix(h) for h in ('#5f493a','#6e5f50','#8e7a67','#a89481')]
def nb(m):
    p=np.pad(m,1);return p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]
def clean(q):
    """closed 1px dark outline: snap the rim to the outline colour, peel rim pixels that only double it"""
    q=q.copy();m=q>0
    # drop specks and 1px spurs
    for _ in range(2):
        u,d,l,r=nb(m);cnt=u.astype(int)+d+l+r;m&=cnt>=2
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
    if n>2:m=lab==1+st[1:,4].argmax()
    q[~m]=0
    dark=lambda q:(pc[q]==6)|(q==BR)
    u,d,l,r=nb(m);dk=dark(q);du,dd,dl,dr=nb(dk)
    peel=m&dk&((~u&dd&~(~d))|(~d&du&u)) # vertical doubles
    mm=m&~peel;u,d,l,r=nb(mm);keep=(u.astype(int)+d+l+r)>=2
    q[~(mm&keep)]=0;m=q>0
    u,d,l,r=nb(m);rim=m&~(u&d&l&r);q[rim]=np.where(LUM[q[rim]]>45,O2,O)
    return q
def put(dst,src,x,y):
    h,w=src.shape;H,W=dst.shape
    for yy in range(h):
        Y=y+yy
        if 0<=Y<H:
            for xx in np.nonzero(src[yy])[0]:
                X=x+xx
                if 0<=X<W:dst[Y,X]=src[yy,xx]
def show(frames,out,cols=8,s=4,bg=(120,140,170),ground=None):
    H=max(f.shape[0] for f in frames);W=max(f.shape[1] for f in frames);R=(len(frames)+cols-1)//cols
    im=np.zeros((R*(H+3),cols*(W+3)),np.uint8)
    for i,f in enumerate(frames):
        r,c=divmod(i,cols);im[r*(H+3)+H-f.shape[0]:r*(H+3)+H,c*(W+3):c*(W+3)+f.shape[1]]=f
    lut=PAL.copy();lut[0]=bg;g=lut[im]
    for r in range(R):g[r*(H+3)+H:r*(H+3)+H+1]=(60,70,90)
    Image.fromarray(g).resize((g.shape[1]*s,g.shape[0]*s),0).save(out)
