# The three real pictures the film camera flies over, in black and silver.
# Only tone and size change here. Nothing is redrawn, so the logos stay true.
# python3 .claude/tools/film.py   (needs Pillow, numpy, scipy)
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as nd
TINT=np.array([.985,1,1.03])
def grey(im):return np.asarray(im.convert('RGB')).astype(float)@np.array([.3,.59,.11])
def save(l,name,q=84):
    im=Image.fromarray(np.clip(l[...,None]*TINT,0,255).round().astype('uint8'))
    im.save(f'images/{name}.webp',quality=q,method=6);im.save(f'images/{name}.jpg',quality=q+2,optimize=True,progressive=True)
    print(name,im.size)
# 1. The car on the team mat. A photo, 1138 px wide, so enlarge it once, carefully.
im=Image.open('images/sa-x-mat.jpg');im=im.resize((2048,round(im.height*2048/im.width)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2,70,2))
l=grey(im)/255
l=np.where(l<.5,.5*(l/.5)**.92,l)*1.12
save(l*255,'film-mat',80)
# 2. The front wing, a little brighter than the render.
l=grey(Image.open('images/sa-x-wing.jpg').resize((2048,1152),Image.LANCZOS))/255
save(np.clip(l**.86*1.16,0,1)*255,'film-wing')
# 3. The car from above, standing on silver with a soft shadow.
cut=np.asarray(Image.open('.claude/tools/sa-x-top-cut.png').convert('RGBA')).astype(float)
h,w=cut.shape[:2];W,H=1500,1500;x=(W-w)//2
a=np.zeros((H,W));a[:h,x:x+w]=cut[...,3]/255
c=np.zeros((H,W));c[:h,x:x+w]=cut[...,:3]@np.array([.3,.59,.11])
pad=np.vstack([np.repeat(a[:1],200,0),a])
def under(s,dx,dy):return np.roll(nd.gaussian_filter(pad,s),(dy,dx),(0,1))[200:]
# Never let the shadow reach the sides: the page silver carries on from there.
side=np.clip(np.minimum(np.arange(W),W-1-np.arange(W))/200,0,1);side=side*side*(3-2*side)
foot=np.clip((H-1-np.arange(H))/70,0,1)[:,None]
shade=1-(.5*under(16,10,16)+.34*under(60,34,46))*side*foot
save(c*a+209*shade*(1-a),'film-top',88)
