import cv2, numpy as np, json, sys
from skimage.morphology import skeletonize
from scipy.ndimage import gaussian_filter1d
S=3
src='images/sa-x-side.png'
im=cv2.imread(src,cv2.IMREAD_UNCHANGED)
im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
a=im[:,:,3]; g=cv2.cvtColor(im[:,:,:3],cv2.COLOR_BGR2GRAY)
# inpaint the livery (logos, text, number plate) so only the car's shape is traced
L0=g.copy(); mk=np.zeros_like(g)
FULL=[(284,170,326,218),(393,164,500,226),(666,66,696,96),(256,223,334,239)]
BRIGHT=[(293,138,484,160),(610,10,647,32),(648,42,707,68),(52,168,146,230)]
for x0,y0,x1,y1 in FULL: mk[y0*S:y1*S,x0*S:x1*S]=255
for x0,y0,x1,y1 in BRIGHT:
    r=L0[y0*S:y1*S,x0*S:x1*S]; mk[y0*S:y1*S,x0*S:x1*S][r>float(sys.argv[4]) if len(sys.argv)>4 else r>120]=255
mk=cv2.dilate(mk,np.ones((5,5),np.uint8))
g=cv2.inpaint(g,mk,7,cv2.INPAINT_TELEA)
cv2.imwrite('/tmp/inpainted.png',g)
g=cv2.bilateralFilter(g,9,35,9)
LO,HI=[float(v) for v in sys.argv[1:3]] if len(sys.argv)>2 else (18,55)
ER=int(sys.argv[5]) if len(sys.argv)>5 else 5
e=cv2.Canny(g,LO,HI)
inner=cv2.erode((a>200).astype(np.uint8),np.ones((ER,ER),np.uint8))
e[inner==0]=0
# livery and logos: left out of the drawing (the render shows them)
sk=skeletonize(e>0)
pts=set(zip(*np.nonzero(sk)))
N8=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
def nb(p): y,x=p; return [(y+dy,x+dx) for dy,dx in N8 if (y+dy,x+dx) in pts]
deg={p:len(nb(p)) for p in pts}
used=set()
def ek(p,q): return (p,q) if p<q else (q,p)
def walk(p,q):
    line=[p,q]; used.add(ek(p,q)); cur=q
    while deg[cur]==2:
        nx=[r for r in nb(cur) if ek(cur,r) not in used]
        if not nx: break
        r=nx[0]; used.add(ek(cur,r)); line.append(r); cur=r
    return line
lines=[]
for p in pts:
    if deg[p]!=2:
        for q in nb(p):
            if ek(p,q) not in used: lines.append(walk(p,q))
for p in pts:
    for q in nb(p):
        if ek(p,q) not in used: lines.append(walk(p,q))
lines=[np.array([[x,y] for y,x in l],float) for l in lines]
# join fragments whose ends meet (gap <= 4px at 3x) and head the same way
def L(a): return float(np.sum(np.linalg.norm(np.diff(a,axis=0),axis=1))) if len(a)>1 else 0.
def dirv(a,end):
    k=min(6,len(a)-1)
    v=(a[-1]-a[-1-k]) if end else (a[0]-a[k])
    n=np.linalg.norm(v); return v/n if n else v
changed=True
while changed:
    changed=False
    for i in range(len(lines)):
        if lines[i] is None: continue
        for j in range(len(lines)):
            if i==j or lines[j] is None: continue
            A,B=lines[i],lines[j]
            for ea in (True,False):
                for eb in (True,False):
                    pa=A[-1] if ea else A[0]; pb=B[-1] if eb else B[0]
                    if np.linalg.norm(pa-pb)<=4 and np.dot(dirv(A,ea),-dirv(B,eb))>0.75:
                        A2=A if ea else A[::-1]; B2=B if not eb else B[::-1]
                        lines[i]=np.vstack([A2,B2]); lines[j]=None; changed=True; break
                if changed: break
            if changed: break
        if changed: break
lines=[l for l in lines if l is not None]
def smooth(a,closed=False,s=2.2):
    if len(a)<5: return a
    mode='wrap' if closed else 'nearest'
    b=np.c_[gaussian_filter1d(a[:,0],s,mode=mode),gaussian_filter1d(a[:,1],s,mode=mode)]
    if not closed: b[0]=a[0]; b[-1]=a[-1]
    return b
MINL=float(sys.argv[3]) if len(sys.argv)>3 else 36
out=[]
for l in lines:
    if L(l)<MINL: continue
    closed=np.linalg.norm(l[0]-l[-1])<2.5 and len(l)>8
    sm=smooth(l,closed,2.2 if L(l)<150 else 4.0)
    if not closed:
        ch=np.linalg.norm(sm[-1]-sm[0])
        if ch>0 and L(sm)/ch>1.5 and L(sm)<120: continue
        d=sm[-1]-sm[0]; n=np.array([-d[1],d[0]])/max(ch,1e-6)
        if ch>30 and np.max(np.abs((sm-sm[0])@n))<4.5: sm=np.array([sm[0],sm[-1]])
    ap=cv2.approxPolyDP(sm.astype(np.float32).reshape(-1,1,2),0.7,closed).reshape(-1,2)
    if closed: ap=np.vstack([ap,ap[:1]])
    out.append((ap/S).tolist())
cs,_=cv2.findContours((cv2.GaussianBlur(a,(0,0),1.2)>128).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
c=max(cs,key=cv2.contourArea).reshape(-1,2).astype(float)
c=smooth(c,True,2.0)
i0=int(np.argmin(c[:,0])); c=np.roll(c,-i0,axis=0); i1=int(np.argmax(c[:,0]))
up=c[:i1+1]; lo=np.vstack([c[i1:],c[:1]])[::-1]
sil=[(cv2.approxPolyDP(s.astype(np.float32).reshape(-1,1,2),0.6,False).reshape(-1,2)/S).tolist() for s in (up,lo)]
json.dump({'lines':out,'sil':sil},open('/tmp/trace.json','w'))
print('polylines',len(out),'points',sum(len(o) for o in out),'sil',[len(s) for s in sil])
