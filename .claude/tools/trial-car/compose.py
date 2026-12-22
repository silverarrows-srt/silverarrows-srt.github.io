import numpy as np,cv2
from join import full,mid,front
OUT='/home/user/silverarrows-srt.github.io/trial/img/'
F=np.load('full_mid.npy');G=np.load('mid_front.npy')
s=G[0,0];S=F[0,0]*s                      # full -> front scale
W=int(371*S)+2;H=int(988*S)+2
# offsets of front inside the full canvas
ox=-(G[0,2]+s*F[0,2]);oy=-(G[1,2]+s*F[1,2])
def pm(i):
    i=i.astype('float32')/255;i[...,:3]*=i[...,3:];return i
def warp(i,k,x,y):return cv2.warpAffine(pm(i),np.float32([[k,0,x],[0,k,y]]),(W,H),flags=cv2.INTER_CUBIC,borderValue=0)
a=warp(full,S,0,0);b=warp(mid,s,ox+G[0,2],oy+G[1,2]);c=warp(front,1,ox,oy)
yy=np.arange(H)[:,None,None].astype('float32')
def ramp(y0,h):return np.clip((yy-y0)/h,0,1)
o=a*(1-ramp(oy+G[1,2]+16,60))+b*ramp(oy+G[1,2]+16,60)
o=o*(1-ramp(oy+16,60))+c*ramp(oy+16,60)
o=np.clip(o,0,1);pad=0
print('size',W,H,'front starts at',oy/H,'mid at',(oy+G[1,2])/H)
def save(i,n,q=88):
    al=i[...,3:];rgb=np.where(al>0,i[...,:3]/np.maximum(al,1e-4),0);x=(np.clip(np.concatenate([rgb,al],2),0,1)*255).round().astype('uint8')
    cv2.imwrite(OUT+n+'.webp',x,[cv2.IMWRITE_WEBP_QUALITY,q]);cv2.imwrite(OUT+n+'.png',x,[cv2.IMWRITE_PNG_COMPRESSION,9])
save(o,'car-l');h=cv2.resize(o,(W//2,H//2),interpolation=cv2.INTER_AREA);save(h,'car-m',90)
# motion blur along the direction of travel, and a soft shadow (both from the same render)
q=cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA);P=110
q=cv2.copyMakeBorder(q,P,P,0,0,cv2.BORDER_CONSTANT,value=(0,0,0,0));k=np.hanning(131)[:,None].astype('float32');k/=k.sum()
save(cv2.filter2D(q,-1,k,borderType=cv2.BORDER_CONSTANT),'car-blur',80);print('blur pad frac',P/(H//4))
g=cv2.resize(o[...,3],(W//8,H//8),interpolation=cv2.INTER_AREA);g=cv2.copyMakeBorder(g,30,30,30,30,cv2.BORDER_CONSTANT,value=0)
g=cv2.GaussianBlur(g,(0,0),7)*.55;sh=np.dstack([np.full_like(g,.09)*g,np.full_like(g,.08)*g,np.full_like(g,.07)*g,g]);save(sh.astype('float32'),'car-shadow',70);print('shadow pad',30/(W//8),30/(H//8))
