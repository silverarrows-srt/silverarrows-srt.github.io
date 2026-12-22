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
# the join between the first two pictures runs around the team name, so the name comes whole from one picture
xx=np.arange(W)[None,:,None].astype('float32');by=np.clip((xx-318)/22,0,1)*np.clip((452-xx)/22,0,1)
m=ramp(oy+G[1,2]+16,60);m=m*(1-by)+ramp(1040,60)*by
o=a*(1-m)+b*m
o=o*(1-ramp(oy+16,60))+c*ramp(oy+16,60)
o=np.clip(o,0,1);pad=0
# made for a coloured floor: darken the white floor left in the slits by the rear wheels, and darken the pale rim
al=o[...,3];L=o[...,:3].mean(2)/np.maximum(al,1e-4)*255
for x0,x1 in((318,356),(742,782)):
    z=o[560:930,x0:x1];k=L[560:930,x0:x1]>95;z[k]=[.04,.04,.05,1]
al=o[...,3];solid=(al>.03).astype('uint8');rim=(cv2.erode(solid,np.ones((7,7),'uint8'))==0)&(al>0);rim[:240]=False
low=cv2.erode(np.where(al>.03,L,255).astype('float32'),np.ones((9,9),'uint8'))
f=rim&(L>70)&(L-low>30);o[f,:3]=(low[f]/255*al[f])[:,None]
print('size',W,H,'front starts at',oy/H,'mid at',(oy+G[1,2])/H)
def save(i,n,q=88):
    al=i[...,3:];rgb=np.where(al>0,i[...,:3]/np.maximum(al,1e-4),0);x=(np.clip(np.concatenate([rgb,al],2),0,1)*255).round().astype('uint8')
    cv2.imwrite(OUT+n+'.webp',x,[cv2.IMWRITE_WEBP_QUALITY,q]);cv2.imwrite(OUT+n+'.png',x,[cv2.IMWRITE_PNG_COMPRESSION,9])
save(o,'car-l')
# motion blur along the direction of travel, and a soft shadow (both from the same render)
q=cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA);P=110
q=cv2.copyMakeBorder(q,P,P,0,0,cv2.BORDER_CONSTANT,value=(0,0,0,0));k=np.hanning(131)[:,None].astype('float32');k/=k.sum()
save(cv2.filter2D(q,-1,k,borderType=cv2.BORDER_CONSTANT),'car-blur',80);print('blur pad frac',P/(H//4))
g=cv2.resize(o[...,3],(W//8,H//8),interpolation=cv2.INTER_AREA);g=cv2.copyMakeBorder(g,30,30,30,30,cv2.BORDER_CONSTANT,value=0)
g=cv2.GaussianBlur(g,(0,0),7)*.8;sh=np.dstack([np.full_like(g,.09)*g,np.full_like(g,.08)*g,np.full_like(g,.07)*g,g]);sh[...,:3]=np.float32([.0,.02,.16])*g[...,None];save(sh.astype('float32'),'car-shadow',80);print('shadow pad',30/(W//8),30/(H//8))

# the light goes down on everything but one partner: a dark layer in the car's own shape with a soft hole over that partner's logos
w,h=W//4,H//4;A=cv2.erode(cv2.resize(o[...,3],(w,h),interpolation=cv2.INTER_AREA),np.ones((3,3),'uint8'))
Y,X=np.mgrid[0:h,0:w].astype('float32');X/=w;Y/=h
spots={'signatric':[(.222,.52,.13,.17),(.775,.52,.13,.17),(.31,.96,.15,.014),(.49,.914,.075,.008)],
 'bringcad':[(.31,.932,.155,.016),(.49,.882,.085,.009),(.83,.1,.16,.02)],
 'colossum':[(.675,.932,.13,.016),(.49,.897,.08,.008)],
 'tempest':[(.68,.962,.13,.016),(.485,.864,.09,.01),(.17,.1,.16,.02)]}
for n,l in spots.items():
    hole=np.zeros((h,w),'float32')
    for x,y,rx,ry in l:hole=np.maximum(hole,np.clip((1.55-np.hypot((X-x)/rx,(Y-y)/ry))/.5,0,1))
    k=A*(1-hole)*.66;save(np.dstack([k*0,k*0,k*0,k]).astype('float32'),'dim-'+n,60)
