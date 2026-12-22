import numpy as np,cv2
from join import comp,full,mid,front
def sift(src,dst,k=1.):
    s=cv2.SIFT_create(6000,contrastThreshold=.01);a=comp(src);b=comp(dst)
    up=2 if k>1 else 1
    ka,da=s.detectAndCompute(cv2.resize(a,None,fx=2,fy=2,interpolation=3),None);kb,db=s.detectAndCompute(b,None)
    m=cv2.BFMatcher().knnMatch(da,db,k=2);g=[x for x,y in m if x.distance<.75*y.distance]
    A=np.float32([ka[x.queryIdx].pt for x in g])/2;B=np.float32([kb[x.trainIdx].pt for x in g])
    return A,B
for n,s,d in(('full>mid',full,mid),('mid>front',mid,front),('full>front',full,front)):
    A,B=sift(s,d);M,i=cv2.estimateAffine2D(A,B,ransacReprojThreshold=4);i=i.ravel()>0
    e=np.linalg.norm((A@M[:,:2].T+M[:,2])-B,axis=1)
    print(n,len(A),i.sum(),M.round(3).tolist(),'median all',np.median(e).round(2),'inl',np.median(e[i]).round(2))
    for lo in range(0,100,20):
        y=B[:,1]/d.shape[0]*100;k=(y>=lo)&(y<lo+20)&(e<25)
        if k.sum()>3:print('  y%d n%d dx%.1f dy%.1f'%(lo,k.sum(),*np.median((B-(A@M[:,:2].T+M[:,2]))[k],0)))
    np.save(n.replace('>','_')+'.npy',M)
