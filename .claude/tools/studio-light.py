# Puts the rear render on the hero's studio light, fading into the page black.
# Only the white background changes. The car's own pixels stay as they are.
# python3 .claude/tools/studio-light.py   (needs Pillow, numpy, scipy)
from PIL import Image
import numpy as np
from scipy import ndimage as nd
src=Image.open('images/sa-x-rear-view.jpg').convert('RGB')
px=np.asarray(src).astype(float);h,w,_=px.shape
low=px.min(axis=2)
lab,n=nd.label(low>=246)
size=nd.sum(low>=246,lab,range(1,n+1))
back=np.isin(lab,[i+1 for i,s in enumerate(size) if s>220])
near=nd.binary_dilation(back,iterations=2)&~back
cover=np.where(back,1,np.where(near,np.clip(low/255,0,1),0))[...,None]
y,x=np.mgrid[0:h,0:w];x=(x+.5)/w;y=(y+.5)/h
def glow(cx,cy,rx,ry):
    r=np.clip(np.hypot((x-cx)/rx,(y-cy)/ry),0,1);return (1-r*r*(3-2*r))
# Light on the wall behind the car, light on the floor, and black at every edge.
g=.80*glow(.5,.46,.5,.46)+.34*glow(.46,.8,.46,.2)
rng=np.random.default_rng(1)
base=7+200*np.clip(g,0,1)+rng.normal(0,1.3,(h,w))*np.clip(g*6,0,1)
# Contact shadow under the car.
foot=nd.gaussian_filter(((~back)&(y>.3)).astype(float),(7,16));foot=np.roll(foot,12,axis=0)
base=7+(base-7)*(1-.62*np.clip(foot*1.2,0,1))
out=px-cover*(255-base[...,None])
im=Image.fromarray(np.clip(out,0,255).round().astype('uint8'))
im.save('images/sa-x-rear-studio.jpg',quality=90,optimize=True)
im.save('images/sa-x-rear-studio.webp',quality=88,method=6)
