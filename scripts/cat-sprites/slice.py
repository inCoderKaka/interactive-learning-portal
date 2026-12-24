import sys;import numpy as np;from PIL import Image;from scipy import ndimage as nd
def cut(path,cols,rows):
    a=np.array(Image.open(path).convert('RGBA')).astype(np.uint8);H,W=a.shape[:2]
    m=a[...,3]>=128;lab,n=nd.label(m,np.ones((3,3)));sl=nd.find_objects(lab);area=nd.sum(m,lab,range(1,n+1))
    big=[i for i in range(n) if area[i]>2500]
    cells={}
    # assign main blobs to cells by centroid, small bits to nearest main blob
    cen=nd.center_of_mass(m,lab,range(1,n+1))
    byrow=sorted(big,key=lambda i:cen[i][0])
    grid=[]
    for r in range(rows): grid.append(sorted(byrow[r*cols:(r+1)*cols],key=lambda i:cen[i][1]))
    out=[]
    for r in range(rows):
        row=[]
        for i in grid[r]:
            mask=lab==i+1
            y0,y1,x0,x1=sl[i][0].start,sl[i][0].stop,sl[i][1].start,sl[i][1].stop
            for j in range(n):
                if j not in big and area[j]>=4:
                    s=sl[j]
                    if s[0].start>=y0-6 and s[0].stop<=y1+6 and s[1].start>=x0-6 and s[1].stop<=x1+6: mask|=lab==j+1
            c=a.copy();c[~mask]=0;c[mask,3]=255
            row.append((c,(x0,y0,x1,y1)))
        out.append(row)
    return out
if __name__=='__main__':
    R=cut(sys.argv[1],8,6)
    for r,row in enumerate(R):print(r,[(b[2]-b[0],b[3]-b[1],b[3]) for _,b in row])
    # pixel pitch: autocorrelation of horizontal gradient energy
    a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float).sum(2)
    g=np.abs(np.diff(a,axis=1)).sum(0);f=np.abs(np.fft.rfft(g-g.mean()));fr=np.fft.rfftfreq(len(g));k=np.argsort(f[200:])[::-1][:6]+200;print('pitch x',[round(1/fr[i],3) for i in k])
    g=np.abs(np.diff(a,axis=0)).sum(1);f=np.abs(np.fft.rfft(g-g.mean()));fr=np.fft.rfftfreq(len(g));k=np.argsort(f[150:])[::-1][:6]+150;print('pitch y',[round(1/fr[i],3) for i in k])
