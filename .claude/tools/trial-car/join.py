# One sharp car from three of the team's renders (same car, three distances).
import numpy as np,cv2
R=lambda f:cv2.imread('car-%s.png'%f,cv2.IMREAD_UNCHANGED)
full,mid,front=R('full'),R('mid'),R('front')
def comp(i,bg=215.):
    a=i[...,3:]/255.;return (cv2.cvtColor((i[...,:3]*a+bg*(1-a)).astype('uint8'),cv2.COLOR_BGR2GRAY))
S=868/ (full.shape[1]*0.862)   # first guess, refined below
def reg(src,dst,s0):
    d=comp(dst).astype('float32')
    best=None
    for s in np.linspace(s0*.93,s0*1.07,57):
        t=cv2.resize(comp(src),None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC).astype('float32')
        h=min(t.shape[0],d.shape[0]);
        # match the bottom of src (nose) inside a padded dst
        tb=t[-int(h*.8):]
        p=cv2.copyMakeBorder(d,60,60,120,120,cv2.BORDER_CONSTANT,value=215)
        if tb.shape[1]>p.shape[1] or tb.shape[0]>p.shape[0]:continue
        r=cv2.matchTemplate(p,tb,cv2.TM_CCOEFF_NORMED);_,v,_,l=cv2.minMaxLoc(r)
        if best is None or v>best[0]:best=(v,s,l[0]-120,l[1]-60-(t.shape[0]-tb.shape[0]))
    return best
if __name__=='__main__':
    print('full in mid',reg(full,mid,mid.shape[1]/371*1.03*1.1),reg(full,mid,1.22))
    # wheels width front: 616px, mid: 383ish
    print('mid in front',reg(mid,front,868/489*.95),reg(mid,front,1.6))
