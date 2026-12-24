import cv2,numpy as np,pickle
from slice import cut
from skimage.color import rgb2lab
from scipy.cluster.vq import kmeans2
A=cut('../../assets/cat-sprites/cat-sheet-1.png',8,6);B=cut('../../assets/cat-sprites/cat-sheet-2.png',8,6)
SC={'A':[1,.975,.975,.985,1.02,1.03],'B':[1.04,1.10,1.10,1.10,1.10,1.12]}
def nat(c,b,s):
    f=1/(2*s);x0,y0,x1,y1=b;p=8
    x0=(x0-p)//2*2;y0=(y0-p)//2*2
    pad=np.zeros((c.shape[0]+80,c.shape[1]+80,4),np.float32);pad[40:-40,40:-40]=c
    q=pad[y0+40:y1+p+40,x0+40:x1+p+40]
    a=q[...,3:]/255;pm=np.concatenate([q[...,:3]*a,a],2)
    w,h=int(np.ceil(q.shape[1]*f)),int(np.ceil(q.shape[0]*f))
    M=np.array([[f,0,(f-1)/2],[0,f,(f-1)/2]],np.float32)
    if abs(s-1)<1e-6:
        hh,ww=q.shape[0]//2*2,q.shape[1]//2*2;o=pm[:hh,:ww].reshape(hh//2,2,ww//2,2,4).mean((1,3))
    else: o=cv2.resize(pm,(w,h),interpolation=cv2.INTER_AREA)
    k=o[...,3]>=.5;r=np.zeros(o.shape[:2]+(4,),np.uint8);r[k,:3]=np.clip(o[k,:3]/o[k,3:],0,255);r[k,3]=255
    ys,xs=np.where(k);return r[ys.min():ys.max()+1,xs.min():xs.max()+1]
F={}
for n,S in (('A',A),('B',B)):
    for r in range(6):
        for c in range(8):F[n,r,c]=nat(*S[r][c],SC[n][r])
px=np.concatenate([f[f[...,3]>0][:,:3] for f in F.values()]);lab=rgb2lab(px[None]/255.)[0]
np.random.seed(3)
# cluster by class so small but important colours (eyes, nose, mouth) keep their own ramps
hsv=cv2.cvtColor(px[None],cv2.COLOR_RGB2HSV)[0].astype(int);H,S_,V=hsv.T
cls=np.full(len(px),0)
green=(H>=38)&(H<=90)&(S_>90)&(V>35);pink=((H>=165)|(H<=6))&(S_>45)&(V>120)
dark=(V<62)&~green
white=(S_<75)&(V>150)&~pink&~green
grey=(S_<140)&(V>=62)&(V<=165)&~pink&~green&~white
cls[:]=1;cls[white]=2;cls[grey]=3;cls[pink]=4;cls[green]=5;cls[dark]=6
K={1:9,2:6,3:5,4:5,5:5,6:4};pal=[];pc=[]
for k,n in K.items():
    q=lab[cls==k];q=q[np.random.choice(len(q),min(20000,len(q)),False)]
    ce,_=kmeans2(q,n,minit='++',seed=1,iter=30)
    from skimage.color import lab2rgb
    rgb=(lab2rgb(ce[None])[0]*255).round().astype(int)
    o=np.argsort(ce[:,0]);pal+=rgb[o].tolist();pc+=[k]*n
pal=np.array(pal);pl=rgb2lab(pal[None]/255.)[0]
Q={}
for k,f in F.items():
    m=f[...,3]>0;L=rgb2lab(f[...,:3]/255.);d=((L[:,:,None]-pl)**2).sum(-1);i=d.argmin(-1)+1;i[~m]=0;Q[k]=i.astype(np.uint8)
pickle.dump((Q,pal,pc),open('out/native.pkl','wb'))
for c,p in zip(pc,pal):print(c,'#%02x%02x%02x'%tuple(p),end=' ')
from PIL import Image
def sheet(name,keys,cols=8,sc=3,W=96,Hh=70):
    lut=np.concatenate([[[120,140,170]],pal]).astype(np.uint8)
    im=np.zeros(((len(keys)+cols-1)//cols*Hh,cols*W),np.uint8)
    for n,k in enumerate(keys):
        q=Q[k];h,w=q.shape;r,c=divmod(n,cols);im[(r+1)*Hh-2-h:(r+1)*Hh-2,c*W+(W-w)//2:c*W+(W-w)//2+w]=q
    Image.fromarray(lut[im]).resize((im.shape[1]*sc,im.shape[0]*sc),0).save(name)
sheet('out/nA.png',[('A',r,c) for r in range(6) for c in range(8)]);sheet('out/nB.png',[('B',r,c) for r in range(6) for c in range(8)])
