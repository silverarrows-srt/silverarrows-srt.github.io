# Cuts the team's own top-down renders out of their white background. Only the
# background and its thin edge change; every pixel of the car stays as rendered.
import sys,glob,numpy as np
from PIL import Image
from scipy import ndimage as nd
U='/root/.claude/uploads/3f68ab61-0bf7-541e-b1ec-c05932aa13f7/'
def cut(n):
    a=np.array(Image.open(glob.glob(U+n+'*')[0]).convert('RGB')).astype(float);v=a.min(2)
    lab,c=nd.label(v>=252);size=nd.sum(np.ones_like(v),lab,range(1,c+1))
    bg=np.isin(lab,1+np.where(size>10)[0]);bg=bg&(nd.uniform_filter(v,3)>200)
    # keep the white helmet and logos: background regions must be pure white
    near=nd.binary_dilation(bg,iterations=2)&~bg
    dark=nd.minimum_filter(v,7);al=np.ones_like(v);al[bg]=0
    al[near]=np.clip((255-v[near])/np.maximum(255-dark[near],1),0,1)
    l2,c2=nd.label(al>0);z=nd.sum(np.ones_like(v),l2,range(1,c2+1));al[np.isin(l2,1+np.where(z<1500)[0])]=0
    o=a.copy();k=near&(al>.02);o[k]=np.clip((a[k]-255*(1-al[k][:,None]))/al[k][:,None],0,255);o[bg]=0
    ys,xs=np.where(al>.5);b=(xs.min()-2,max(0,ys.min()-2),xs.max()+3,min(a.shape[0],ys.max()+3))
    return Image.fromarray(np.dstack([o,al*255]).round().astype('uint8'),'RGBA').crop(b)
for n,f in (('d78396f8','full'),('05d66861','mid'),('048dba36','front')):
    i=cut(n);i.save('car-%s.png'%f);print(f,i.size)
