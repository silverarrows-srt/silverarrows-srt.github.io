import {V,F,T,PART,SHEET,PARTS,makeCar} from './model.js?v=46'
import {makeGPU} from './gpu.js?v=46'
import {shift,open,loose,paper,shot,labels,ease,rows,focus,mood,lamp,count,firstLogo} from './unfold.js?v=46'
import {ruler,timeline,studio} from './charts.js?v=46'
import {film} from './film.js?v=46'
const {cos,sin,abs,min,max,exp,sqrt,hypot,PI,ceil,floor}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,sq=x=>x*x
const stage=document.querySelector('.studio'),canvas=document.querySelector('#motor'),ctx=canvas.getContext('2d')
const sheet=document.createElement('canvas'),sc=sheet.getContext('2d')
let frame,zbuf,data,pts,tri,verts,running=false,dirty=true,scheduled=0,ready=false
let owner,gpu=null,quality=1,lastFrame=0,slow=0,depth=null,depthW=0,depthH=0,depthOf=0,iNear=0,iFar=1
let mx=0,my=0,scale=0,soften=1,W,H,camX,camY,camZ,dist,cy,sy,ce,se
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const START=[-.715,.268,1,0,.72,0,0]
let pos=START.slice(),move=null,drag=null
// t is how far the page has scrolled the car. See unfold.js.
const ride=document.querySelector('.ride'),pin=ride.querySelector('.pin'),header=document.querySelector('header')
const scenes=[...ride.querySelectorAll('.scene')],cards=scenes.map(s=>s.querySelector('.card'))
const front=[pin.querySelector('.intro'),pin.querySelector('.hints')],keys=pin.querySelector('.keys'),headings=[...ride.querySelectorAll('section>h2')]
const sheetOfPaper=stage.querySelector('.paper'),shade=stage.querySelector('.shade'),streaks=stage.querySelector('.streaks'),sky=stage.querySelector('.sky'),story=labels(stage)
let t=0,rested=0,before=null,edges=[0,0,0,0],weak=false,crawl=0,leanX=0,leanY=0,aimX=0,aimY=0,lastLean=0,wash=0,lastWash=0,snap=false,eye=pos,roll=[1,0],lastFold=0
function point(x,y,z,p=0){
 x+=shift[p*3]-camX;y+=shift[p*3+1]-camY;z+=shift[p*3+2]-camZ
 let X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k
 const u=X*dist/D,v=Y*dist/D
 return [roll[0]*u-roll[1]*v,roll[1]*u+roll[0]*v,1/D]
}
// Base value, response to softbox, rim reflectance and fill.
const materials=[
 [4,1,.85,1],[14,.31,.39,1.25],[5,.28,.5,.55],[2,.74,.63,.45],
 [57,1.06,.84,.88],[2,.02,.04,.22],[108,.48,.7,.86],[26,.19,.17,1.3],[154,.67,.89,1.39],[115,.53,.76,1.24]
]
let occlusion
function bakeContact(){
 occlusion=new Float32Array(verts.length/9)
 for(let i=0;i<verts.length;i+=9){
  const x=verts[i],y=verts[i+1],z=abs(verts[i+2]),m=verts[i+8]
  let k=clamp(.27+y*1.51,.3,1)
  const d=hypot(x-(x<0?-2.17:1.73),y-.5)
  if(m===7)k=clamp((.382-d)*7,.23,1)*(.91-(y-.5)*.31)
  else if(m===1)k*=.52+.48*clamp((z-.35)*1.92)
  else if(m===0||m===2||m===3){
   if(z<1.1&&z>.23)k*=1-.64*exp(-sq((d-.427)*6.1))
   if(x<.4&&x>-2&&y<1.09&&z<.5)k*=.58
   if(z<.48&&x>.1&&y<1.105)k*=.68
   if(z<.4&&x<-2.72&&y<.23)k*=.8
  }
  occlusion[i/9]=k
 }
}
function project(){
 const tall=stage.clientHeight>stage.clientWidth,small=tall||stage.clientWidth<761
 const land=stage.clientHeight<590&&!small
 // The front page: the car sits clear of the headline.
 const hero=[small?.935:.711,small?.397:land?.46:.527,small?.5:land?.64:.611,small?.594:land?.57:.578]
 const c=shot(t,[pos[0]+leanX,clamp(pos[1]+leanY,.025,PI/2),...pos.slice(2)],hero,header.offsetHeight/stage.clientHeight,tall,reel.gone)
 eye=c.eye;roll=[cos(c.roll),sin(c.roll)]
 open(t)
 const yaw=eye[0],elev=eye[1]
 cy=cos(yaw);sy=sin(yaw);ce=cos(elev);se=sin(elev)
 camX=eye[3];camY=eye[4];camZ=eye[5];dist=17+26*se**6+30*(1-abs(sy))**5
 let l=10,r=-10,b=10,top=-10;iNear=0;iFar=1;depthOf=0
 const a=verts,p=pts
 for(let i=0;i<a.length;i+=9){
 const o=owner[i/9]*3,x=a[i]+shift[o]-camX,y=a[i+1]+shift[o+1]-camY,z=a[i+2]+shift[o+2]-camZ,X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k,iz=1/D
 const u=X*dist*iz,w=Y*dist*iz,dx=roll[0]*u-roll[1]*w,dy=roll[1]*u+roll[0]*w
 p[i]=dx;p[i+1]=dy;p[i+2]=iz
 if(dx<l)l=dx;if(dx>r)r=dx;if(dy<b)b=dy;if(dy>top)top=dy
 if(iz<iFar)iFar=iz;if(iz>iNear)iNear=iz
 if(gpu)continue
 // Studio strip lights, diffuse fill, edge light and ambient occlusion
 let nx=cy*a[i+3]-sy*a[i+5],nz=sy*a[i+3]+cy*a[i+5],ny=a[i+4]
 let facing=nx*(-X*iz)+ny*(se-Y*iz*ce)+nz*(ce+Y*iz*se)
 if(facing<0){nx=-nx;ny=-ny;nz=-nz;facing=-facing}
 let rx=2*facing*nx+X*iz,ry=2*facing*ny-se+Y*iz*ce,rz=2*facing*nz-ce-Y*iz*se
 const mat=a[i+8],m=materials[mat],ao=occlusion[i/9]
 let v=clamp(1-facing),f=v*v*v*v
 const roof=exp(-sq((ry-.879+.067*rx)*9)-sq((rz+.4)*2.2))
 const box=exp(-sq((rx+.84)*6)-sq((ry-.39)*3.7)-sq((rz-.28)*1.6))
 const sweep=exp(-sq((ry-.65)*2.9)-sq((rz-.55)*1.73)-sq((rx+.39)*1.56))
 const rim=exp(-sq((ry-.33)*4.4)-sq((rz+.91)*5.8))
 const edge=exp(-sq((rx-.795)*6)-sq((ry-.51)*4)-sq((rz+.35)*2.4))
 const floorLight=exp(-sq((ry+.37)*5)-sq((rz-.59)*1.5))
 const rail=exp(-sq((ry-.815-.032*rx)*18)-sq((rz+.56)*4))
 const spec=(roof*103+rail*81+box*81+sweep*44+rim*90+edge*111+floorLight*10)*m[1]
 const fill=(3+max(0,ny)*8+max(0,-nx)*4+max(0,nz)*3.6)*m[3]
 // Roll off the softbox reflection on the matte nose so the white marks hold contrast.
 const nose=mat===0&&a[i]<-1.65&&abs(a[i+2])<.34
 const reflection=nose?spec/(1+spec/67):spec
 let value=(m[0]+fill+reflection+(f*44+max(0,ny)*3)*m[2])*ao
 if(mat===4||mat===6)value+=max(-38,ny*63+12)
 p[i+3]=max(0,value)
 p[i+6]=a[i+6]*iz;p[i+7]=a[i+7]*iz
 }
 const maxW=W*c.frame[0],maxH=H*c.frame[1],targetY=c.frame[3]
 let targetX=c.frame[2]
 // Keep narrow end-on shots on the clear side of the headline.
 if(!small&&t<1)targetX+=(1-ease(t,0,.3))*clamp((.70-min(maxW,(r-l)*maxH/(top-b))/W)/.38)*.082
 const zoom=eye[2],off=clamp((zoom-1)/.75)
 const framing=min(maxW/(r-l),maxH/(top-b))
 // Close shots use a fixed lens, so the logo sits still while the camera arrives.
 const fixed=min(.90*W/7.1,.65*H/3.3)
 const lens=eye[6]||0
 scale=mix(framing,fixed,lens)*zoom
 mx=targetX*W-(l+r)/2*scale*(1-off);my=targetY*H+(top+b)/2*scale*(1-off)
 edges=[l,r,b,top]
 for(let i=0;i<p.length;i+=9){p[i]=mx+scale*p[i];p[i+1]=my-scale*p[i+1]}
}
// Triangle depth test, smooth lighting and perspective-correct UVs. No GPU is required.
function raster(){
 const p=pts,f=tri,pixels=data,Z=zbuf
 Z.fill(0);pixels.fill(0)
 for(let q=0;q<f.length;q+=4){
 let a=f[q],b=f[q+1],c=f[q+2],texture=f[q+3]
 const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1]
 let lx=max(0,ceil(min(ax,bx,cx))),hx=min(W-1,floor(max(ax,bx,cx))),ly=max(0,ceil(min(ay,by,cy))),hy=min(H-1,floor(max(ay,by,cy)))
 if(lx>hx||ly>hy)continue
 let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
 if(abs(det)<.00001)continue
 let adx=(by-cy)/det,ady=(cx-bx)/det,bdx=(cy-ay)/det,bdy=(ax-cx)/det
 let chain=T[texture],tex
 if(chain){
  const uA=verts[a+6]-verts[c+6],uB=verts[b+6]-verts[c+6],vA=verts[a+7]-verts[c+7],vB=verts[b+7]-verts[c+7]
  const footprint=max(hypot(uA*adx+uB*bdx,uA*ady+uB*bdy)*chain[0].w,hypot(vA*adx+vB*bdx,vA*ady+vB*bdy)*chain[0].h)
  tex=chain[clamp(floor(Math.log2(footprint)+.22),0,chain.length-1)]
 }
 for(let y=ly;y<=hy;y++){
 let ra=adx*(lx-cx)+ady*(y-cy),rb=bdx*(lx-cx)+bdy*(y-cy)
 for(let x=lx,i=lx+y*W;x<=hx;x++,i++,ra+=adx,rb+=bdx){
 if(ra<-.00001||rb<-.00001||ra+rb>1.00001)continue
 let rc=1-ra-rb,depth=p[a+2]*ra+p[b+2]*rb+p[c+2]*rc
 if(depth<=Z[i])continue
 let r=p[a+3]*ra+p[b+3]*rb+p[c+3]*rc
 if(tex){
 let u=(p[a+6]*ra+p[b+6]*rb+p[c+6]*rc)/depth,v=(p[a+7]*ra+p[b+7]*rb+p[c+7]*rc)/depth
 let U=clamp(u*(tex.w-1),0,tex.w-1.001),V=clamp(v*(tex.h-1),0,tex.h-1.001)
 let j=(U|0)+tex.w*(V|0),fx=U-(U|0),fy=V-(V|0)
 let A=tex.pix[j],B=tex.pix[j+1],C=tex.pix[j+tex.w],D=tex.pix[j+tex.w+1]
 let alpha=mix(mix(A>>>24,B>>>24,fx),mix(C>>>24,D>>>24,fx),fy)/255
 if(alpha<.02)continue
 let ink=mix(mix(A&255,B&255,fx),mix(C&255,D&255,fx),fy)
 r=(1-alpha)*(Z[i]?pixels[i]&255:r)+ink*(.76+min(.2,r*.0034))
 }
 Z[i]=depth;pixels[i]=0xff000000|((min(255,r)|0)*65793)
 }
 }
 }
 sc.putImageData(frame,0,0)
}
// A small depth map, made only when the airflow has to know what is in front.
function depthAt(x,y){
 if(x<0||y<0||x>=W||y>=H)return 0
 if(!gpu)return zbuf[(x|0)+(y|0)*W]
 const k=min(1,sqrt(60000/(W*H))),w=ceil(W*k),h=ceil(H*k)
 if(!depthOf){
  depthOf=1
  if(!depth||depthW!==w||depthH!==h){depth=new Float32Array(w*h);depthW=w;depthH=h}else depth.fill(0)
  const p=pts,f=tri
  for(let q=0;q<f.length;q+=4){
   if(f[q+3]>=0)continue
   const a=f[q],b=f[q+1],c=f[q+2],ax=p[a]*k,ay=p[a+1]*k,bx=p[b]*k,by=p[b+1]*k,cx=p[c]*k,cy=p[c+1]*k
   const lx=max(0,ceil(min(ax,bx,cx))),hx=min(w-1,floor(max(ax,bx,cx))),ly=max(0,ceil(min(ay,by,cy))),hy=min(h-1,floor(max(ay,by,cy)))
   if(lx>hx||ly>hy)continue
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(abs(det)<.00001)continue
   for(let v=ly;v<=hy;v++)for(let u=lx,i=lx+v*w;u<=hx;u++,i++){
    const ra=((by-cy)*(u-cx)+(cx-bx)*(v-cy))/det,rb=((cy-ay)*(u-cx)+(ax-cx)*(v-cy))/det
    if(ra<-.00001||rb<-.00001||ra+rb>1.00001)continue
    const d=p[a+2]*ra+p[b+2]*rb+p[c+2]*(1-ra-rb)
    if(d>depth[i])depth[i]=d
   }
  }
 }
 return depth[min(w-1,x*k|0)+min(h-1,y*k|0)*w]
}
function shadow(x,z,w,h,strength){
 const o=point(x,0,z),px=point(x+w,0,z),pz=point(x,0,z+h)
 ctx.save();ctx.translate(mx+o[0]*scale,my-o[1]*scale)
 ctx.transform((px[0]-o[0])*scale,-(px[1]-o[1])*scale+scale*.025*sy,(pz[0]-o[0])*scale,-(pz[1]-o[1])*scale+scale*.068*cy,0,0)
 let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(.51,'rgba(0,0,0,'+strength*.8+')');g.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
// If the graphics chip gives up, carry on with the software renderer.
function dropGPU(){
 if(!gpu)return
 gpu.canvas.remove();gpu=null;dirty=true;schedule()
}
const PAGE=[.985,.986,.99]
// Where a point of this picture was in the last one. It follows a flat plane that
// faces the camera and runs through whatever the camera looks at.
function wayBack(now,old){
 const f=(nx,ny)=>{
  const a=((nx+1)/2*now.W-now.mx)/now.scale,b=(now.my-(1-ny)/2*now.H)/now.scale
  const X=now.roll[0]*a+now.roll[1]*b,Y=now.roll[0]*b-now.roll[1]*a
  const x=now.cam[0]+X*now.cy-Y*now.se*now.sy-old.cam[0],y=now.cam[1]+Y*now.ce-old.cam[1],z=now.cam[2]-X*now.sy-Y*now.se*now.cy-old.cam[2]
  const u=(old.cy*x-old.sy*z)*old.dist,k=old.sy*x+old.cy*z,v=(old.ce*y-old.se*k)*old.dist,D=old.dist-old.se*y-old.ce*k
  const px=old.mx*D+old.scale*(old.roll[0]*u-old.roll[1]*v),py=old.my*D-old.scale*(old.roll[1]*u+old.roll[0]*v)
  return [px/old.W*2-D,D-py/old.H*2,D]
 }
 const o=f(0,0),i=f(1,0),j=f(0,1)
 return new Float32Array([i[0]-o[0],i[1]-o[1],i[2]-o[2],j[0]-o[0],j[1]-o[1],j[2]-o[2],...o])
}
const STILL=new Float32Array([1,0,0,0,1,0,0,0,1])
// The shutter stays open this long, in milliseconds.
const SHUTTER=26
function lensFor(now,view){
 const amount=focus(t),gap=now-(before?before.now:0),live=before&&gap>0&&gap<120
 const back=live?wayBack(view,before):STILL
 // How far the middle of the picture, or its edges, moved. Under a pixel is still.
 let far=0
 if(live)for(const [x,y] of [[0,0],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
  const w=back[2]*x+back[5]*y+back[8]
  far=max(far,hypot(x-(back[0]*x+back[3]*y+back[6])/w,y-(back[1]*x+back[4]*y+back[7])/w)*view.W/2)
 }
 const shutter=far>2&&!weak?min(2.2,SHUTTER/max(8,gap)):0
 before={...view,now}
 if(!shutter&&!amount)return null
 // Only the part of the picture the car is in.
 const m=view.H*.1,x=clamp(floor(view.mx+view.scale*edges[0]-m),0,view.W),w=clamp(ceil(view.mx+view.scale*edges[1]+m),0,view.W)-x
 const y=clamp(floor(view.H-view.my+view.scale*edges[2]-m),0,view.H),h=clamp(ceil(view.H-view.my+view.scale*edges[3]+m),0,view.H)-y
 if(w<1||h<1)return null
 return {back,shutter,weak,box:[x,y,w,h],focus:amount,size:min(.15,.24*view.W/view.H)*clamp(3.3/eye[2],.5,1.4)}
}
function paint(moving,now){
 if(!ready)return
 let rect=stage.getBoundingClientRect(),pixels
 if(gpu){
  // Lighter while it moves. Full sharpness comes back once the page has rested.
  pixels=min(max(1.5,min(2.5,devicePixelRatio)),sqrt((moving?2200000*quality:4000000)/(rect.width*rect.height)))
  pixels=min(pixels,gpu.limit/max(rect.width,rect.height))
 }else{
  pixels=moving?max(1.1,min(1.8,1060/rect.width))*quality:min(2.4,max(2,devicePixelRatio*1.15))
  pixels=min(pixels,sqrt((moving?1540000*quality:6250000)/(rect.width*rect.height)))
 }
 let w=Math.round(rect.width*pixels),h=Math.round(rect.height*pixels)
 if(w<2||h<2)return
 if(w!==W||h!==H){
  W=w;H=h
  // With the graphics chip this canvas only holds soft shadows, so it can be small.
  soften=gpu?min(1,sqrt(260000/(w*h))):1
  canvas.width=Math.round(w*soften);canvas.height=Math.round(h*soften)
  if(!gpu)sheet.width=0
 }
 if(!gpu&&(sheet.width!==w||sheet.height!==h)){
  sheet.width=w;sheet.height=h
  frame=sc.createImageData(W,H);data=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(W*H)
 }
 const tall=stage.clientHeight>stage.clientWidth
 project()
 if(gpu){
  const pad=(iNear-iFar)*.01
  const view={W,H,cy,sy,ce,se,dist,scale,mx,my,cam:[camX,camY,camZ],roll,lamp:lamp(t)}
  if(!gpu.draw({...view,lens:lensFor(now,view),near:iNear+pad,far:iFar-pad,shift,ink:sheetUp(),pen:max(1,W/stage.clientWidth*(tall?.44:.58)),page:PAGE})){dropGPU();return paint(moving,now)}
 }else raster()
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.scale(soften,soften)
 // The ground shadow belongs to a whole car. It leaves as the parts do.
 const whole=1-loose(t),soft=whole*(1-.45*sheetUp())
 const grounded=whole>0&&eye[2]<2.2
 if(gpu)canvas.style.opacity=grounded?'':0
 if(grounded){
  shadow(-.33,0,4.22,1.99,.86*soft);shadow(-.13,0,3.78,1.32,.95*soft)
  for(let x of [-2.17,1.73])for(let s of [-1,1]){
   let z=(x<0? 0.69:.81)*s
   shadow(x,z,.88,.7,.77*soft);shadow(x,z,.42,.51,soft);shadow(x,z,.34,.46,soft)
  }
  shadow(-3.18,0,.9,1.27,.76*soft);shadow(2.7,0,.82,1.28,.8*soft)
 }
 if(!gpu)ctx.drawImage(sheet,0,0)
 flowPath=null
 if(windy)drawFlow(performance.now())
}
// Trade sharpness for speed only while the car is moving, and only if this device needs it.
function pace(now,moving){
 const gap=now-lastFrame
 lastFrame=moving?now:0
 if(!moving||arrival||gap>250||gap===now)return
 // Half a second of very slow frames: do without the motion blur.
 crawl=crawl*.94+(gap>48?1:0)*.06
 if(crawl>.8&&!weak){weak=true;header.classList.add('plain')}
 slow=slow*.82+(gap>24?1:0)*.18
 if(slow>.72&&quality>.5){quality=max(.5,quality*.84);slow=0}
}
// Use projected mesh samples for the brief particle pass on entry.
const sparks=document.getElementById('traces'),spark=sparks.getContext('2d')
let arrival=0
function trace(now){
 if(!arrival)return
 const t=clamp((now-arrival)/1620)
 if(t===1||drag||reduced.matches||!move){
  sparks.width=sparks.height=1;sparks.style.display='none';arrival=0;return
 }
 if(sparks.width!==W||sparks.height!==H){sparks.width=W;sparks.height=H}
 spark.clearRect(0,0,W,H)
 const head=W*(1.14-1.25*t),unit=W/stage.clientWidth
 spark.fillStyle='white';spark.globalAlpha=.75*(1-t*t)
 for(let i=0;i<pts.length;i+=27){
  let x=pts[i],y=pts[i+1],a=abs(x-head)/(.22*W)
  if(a>1||x<0||y<0||x>=W||y>=H||depthAt(x,y)>pts[i+2]+(gpu?.0006:.0002))continue
  let n=(i*239%509)/509-.5,off=sq(1-a)
  spark.fillRect(x+off*unit*34*(n+.5),y+off*n*unit*37,unit*(1+off*6),unit*(1.18-.4*a))
 }
}
// The team part, on real pictures. The car drives off and the lights come up on them.
const set=stage.querySelector('.set')
let leap=false,shown=-1,parked=true
// Words over a picture wait until the camera has landed on it.
const landed=i=>i<0||reel.shot===i
const reel=film(stage,2+count*2)
reel.wake=()=>schedule()
// Where the page is, from the real positions of the sections on it.
const tells=()=>!reduced.matches&&ride.offsetHeight>stage.clientHeight*1.5
function target(){
 if(!tells())return 0
 const h=stage.clientHeight,rects=scenes.map(s=>s.getBoundingClientRect())
 const whole=ride.getBoundingClientRect(),at=[whole.top+h*.02,rects[0].top-h*.7]
 // A scene arrives when it fills the screen and holds until its end comes up.
 for(const r of rects)at.push(r.top,r.bottom-h)
 at.push(whole.bottom)
 if(at[0]>=0)return 0
 for(let i=1;i<at.length;i++)if(at[i]>0)return i-1+at[i-1]/(at[i-1]-at[i])
 return at.length-1
}
// Follow the scroll with a little give. A jump from the menu lands at once.
function follow(now){
 const want=target()
 if(want===t)return false
 const dt=lastFold?min(64,now-lastFold):16,jump=abs(want-t)>2.6,next=jump?want:mix(t,want,1-exp(-dt/75))
 if(jump){before=null;snap=leap=true}
 lastFold=now
 if(!t){move=null;drag=null;arrival=0;sparks.style.display='none'}
 t=abs(next-want)<.0005?want:next
 if(t===want)lastFold=0
 dress()
 return true
}
// The drawing comes up in one even fade, however slowly the page is scrolled, so
// it never rests half way in a muddy grey.
const sheetUp=()=>ease(wash,0,1)
function develop(now){
 const goal=tells()&&paper(t)>.5?1:0
 if(wash===goal){lastWash=0;snap=false;return false}
 wash=snap?goal:clamp(wash+(goal?1:-1)*(lastWash?min(50,now-lastWash):16)/460)
 lastWash=now;snap=false
 dress()
 return true
}
// The bar on top is dark glass over dark pages and clear glass over light ones.
let bar=false
function tone(){
 const past=ride.getBoundingClientRect().bottom<=header.offsetHeight
 const light=tells()&&(past||wash>.5||reel.lit>.45)
 if(light!==bar){bar=light;header.classList.toggle('light',light)}
}
// Write a style only when it has really changed.
const wrote=new Map()
function fade(el,v){
 v=v<.004?0:v>.996?1:+v.toFixed(3)
 if(wrote.get(el)===v)return
 wrote.set(el,v);el.style.opacity=v;el.style.visibility=v>0?'':'hidden'
}
// Words are either there or not. The change itself plays in time, so nothing is
// left half faded when the page stops.
function show(el,on){
 if(wrote.get(el)===on)return
 wrote.set(el,on);el.classList.toggle('away',!on)
}
// Big numbers are split so their digits can come up one after another. The whole
// number stays in the page for screen readers.
cards.forEach(card=>{
 const value=card.querySelector('.value')
 if(!value)return
 const read=document.createElement('span'),show=document.createElement('b')
 read.className='read';read.textContent=value.textContent
 show.setAttribute('aria-hidden','true')
 const unit=value.querySelector('span'),out=[]
 for(const char of value.firstChild.textContent.trim()){
  const slot=document.createElement('i'),face=document.createElement('em')
  face.textContent=char;face.style.setProperty('--k',out.length);slot.appendChild(face);show.appendChild(slot);out.push(face)
 }
 if(unit){unit.style.setProperty('--k',out.length);show.appendChild(unit)}
 value.textContent='';value.appendChild(read);value.appendChild(show)
})
const rulers=cards.map(card=>card.querySelector('.ruler')),spots=cards.map(card=>[...card.querySelectorAll('.spots li,ol li')])
// Each logo spot becomes a small glass button that takes the camera there.
const tabs=cards.map((card,i)=>{
 const list=card.querySelector('.spots')
 if(!list)return null
 spots[i].forEach((li,k)=>{
  const button=document.createElement('button')
  button.type='button';button.textContent=li.textContent;li.textContent='';li.appendChild(button)
  button.addEventListener('click',()=>{
   const r=scenes[i].getBoundingClientRect(),at=clamp(k/(spots[i].length-1),.04,.86),top=Math.round(scrollY+r.top+(r.height-stage.clientHeight)*at)
   if('scrollBehavior' in document.documentElement.style)scrollTo({top,behavior:'smooth'});else scrollTo(0,top)
  })
 })
 return list
})
const drawn=new Map()
// Text, light and small charts for this point on the page.
function dress(){
 const on=tells(),upright=stage.clientHeight>stage.clientWidth
 front.forEach(el=>show(el,!on||t<.04))
 cards.forEach((el,i)=>{
  // Words come up as the camera arrives and are gone before it leaves, so they
  // never pass over the logos on the car.
  const came=t-2-i*2,seen=!on||came>-.07&&(came<.9||i===cards.length-1)&&landed(i-count)&&(i!==count-1||parked)
  show(el,seen)
  if(!seen)return
  if(rulers[i]){
   const p=on?ease(came,.02,.76):1,mark=p+'/'+rulers[i].clientWidth
   if(drawn.get(rulers[i])!==mark){drawn.set(rulers[i],mark);ruler(rulers[i],+rulers[i].dataset.lines,p)}
  }
  if(spots[i].length){
   // The line under each spot fills while the camera is on it.
   const legs=spots[i].length-1,at=on?clamp(came)*legs:-1,mark=at.toFixed(2)
   if(drawn.get(el)!==mark){
    drawn.set(el,mark)
    spots[i].forEach((li,k)=>{
     const from=max(0,k-.5),to=min(legs,k+.5)
     li.classList.toggle('on',k===Math.round(at))
     li.style.setProperty('--f',clamp((at-from)/(to-from)).toFixed(2))
    })
    if(tabs[i]){
     const on=spots[i][Math.round(max(0,at))]
     tabs[i].style.setProperty('--x',on.offsetLeft+'px');tabs[i].style.setProperty('--w',on.offsetWidth+'px')
     spots[i].forEach(li=>{li===on?li.firstChild.setAttribute('aria-current','true'):li.firstChild.removeAttribute('aria-current')})
    }
   }
  }
 })
 const logos=2+firstLogo*2,last=2+(count-1)*2
 // The words over the team's pictures lie on glass.
 const over=on?cards.findIndex((el,i)=>i>=count&&wrote.get(el)):-1
 const lies=over<0?null:cards[over].firstElementChild
 // Gone again before it slides under the bar: no glass on glass.
 reel.hold(lies&&lies.getBoundingClientRect().bottom>header.offsetHeight+40?lies:null)
 // A different light for every scene, so the studio never looks the same twice.
 if(gpu||!on)fade(sky,on?mood(t):1)
 show(headings[0],!on||t>1.86&&t<logos-1.09)
 show(headings[1],!on||t>logos-.14&&t<last+.9&&parked)
 show(headings[2],!on||t>last+1.86&&t<last+4.9&&(landed(0)||landed(1)||t>last+3&&reel.share===1&&t<last+4))
 show(headings[3],!on||t>last+5.86&&landed(2))
 fade(sheetOfPaper,sheetUp())
 fade(shade,on?(upright?ease(t,1.35,1.8):ease(t,1.4,1.9)*(1-ease(t,3,3.4))+ease(t,logos-.7,logos-.2)*(1-ease(t,last-.8,last-.3))):0)
 // The streaks run hard when the car is at speed, and rest behind the logos.
 const fast=ease(t,7.2,7.9)*(1-ease(t,logos-.9,logos-.4)),end=ease(t,last-.7,last)
 fade(streaks,!on||t<1?1-sheetUp():max(.45*(1-ease(t,logos-.9,logos-.4)),fast,end))
 const push=on?fast*clamp((t-7)/4)+clamp((t-last)/2):0
 streaks.style.transform=push?'skewY(-7deg) translate3d('+(-push*7).toFixed(2)+'%,0,0) scaleX('+(1+push*.6).toFixed(3)+')':''
 const chart=on?ease(t,.03,.09)*(1-ease(t,.985,1.02)):0
 fade(keys,chart)
 if(chart)timeline(keys,rows,t,wash>.5)
 const air=on?1-ease(abs(t-6.5),.62,.9):0
 fade(stream,air)
 if(!!air!==windy)blow(!!air)
}
function schedule(){if(!scheduled&&ready&&visible())scheduled=requestAnimationFrame(step)}
function step(now){
 scheduled=0
 if(!ready||!visible())return
 const told=follow(now)|develop(now)
 const covered=reel.covers,cut=tells()&&reel.step(t,now,leap,weak);leap=false
 // The words about the car wait until it has driven back in.
 const back=reel.share<.3
 if(shown!==reel.shot||parked!==back){shown=reel.shot;parked=back;dress()}
 tone()
 if(covered!==reel.covers){set.style.visibility=reel.covers?'hidden':'';dirty=true}
 if(move){
  const k=clamp((now-move.start)/move.time),s=k*k*(3-2*k)
  pos=move.from.map((v,i)=>mix(v,move.to[i],s))
  if(k>=1)move=null
 }
 // On the front page the car leans a little toward the mouse.
 let leaning=false
 if(!t&&!drag&&abs(aimX-leanX)+abs(aimY-leanY)>.0006){
  const k=1-exp(-(lastLean?min(64,now-lastLean):16)/160)
  leanX=mix(leanX,aimX,k);leanY=mix(leanY,aimY,k);lastLean=now;leaning=true
 }else lastLean=0
 const moving=!!(move||drag||told||leaning||cut)
 if(!reel.covers)pace(now,moving)
 if(moving)rested=now+350
 const resting=!moving&&rested&&now>=rested
 if(reel.covers){
  // The film hides the car, so the car can rest.
  if(resting){rested=0;reel.dirty=true;reel.step(t,now,false,weak)}
  dirty=false
 }else if(dirty||moving||resting){
  if(resting)rested=0
  paint(!!rested,now);trace(now);dirty=false
  story.draw(t,(part,at)=>{const [x,y]=point(at[0],at[1],at[2],part),k=stage.clientWidth/W;return [(mx+scale*x)*k,(my-scale*y)*k]})
  stage.classList.add('loaded')
 }
 running=moving
 if(move||told||rested||leaning||cut)schedule()
}
// Drag to turn, on the front page only. Up and down still scrolls the page.
function press(id,x,y){if(!t&&!drag){move=null;drag={id,x,y,a:pos[0],e:pos[1],moved:false}}}
function track(id,x,y){
 if(!drag||drag.id!==id)return false
 const dx=x-drag.x,dy=y-drag.y
 if(!drag.moved&&(abs(dy)>abs(dx)||abs(dx)+abs(dy)<3))return false
 drag.moved=true
 pos[0]=drag.a+dx*(stage.clientWidth<720?.011:.006)
 pos[1]=clamp(drag.e+dy*.005,.025,PI/2)
 dirty=true;schedule()
 return true
}
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||t||drag||reduced.matches)return
 aimX=(.5-e.clientX/innerWidth)*.2;aimY=(e.clientY/innerHeight-.5)*.09;schedule()
},{passive:true})
function drop(id){if(drag&&drag.id===id){drag=null;dirty=true;schedule()}}
if(window.PointerEvent){
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  press(e.pointerId,e.clientX,e.clientY);canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>track(e.pointerId,e.clientX,e.clientY))
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>drop(e.pointerId))
}else{
 // Safari before pointer events.
 const each=(e,f)=>{for(let i=0;i<e.changedTouches.length;i++){const p=e.changedTouches[i];f(p.identifier,p.clientX,p.clientY)}}
 canvas.addEventListener('touchstart',e=>each(e,press),{passive:true})
 canvas.addEventListener('touchmove',e=>each(e,(...p)=>{if(track(...p)&&e.cancelable)e.preventDefault()}),{passive:false})
 for(const name of ['touchend','touchcancel'])canvas.addEventListener(name,e=>each(e,drop))
}
canvas.addEventListener('keydown',e=>{
 const k={ArrowLeft:[-.19,0],ArrowRight:[.19,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]}[e.key]
 if(t||!k)return
 e.preventDefault();move=null
 pos[0]+=k[0];pos[1]=clamp(pos[1]+k[1],.025,PI/2);dirty=true;schedule()
})
// Qualitative streamlines are tied to the car coordinates, never to screen pixels.
const stream=document.getElementById('stream'),flow=stream.getContext('2d')
let windy=false,flowRAF=0
const paths=[]
for(let k=-5;k<=5;k++){
 let line=[],z=k*.265,edge=Math.abs(z)
 for(let j=0;j<=155;j++){
 let x=-5+j*.067,step=(x,c,w)=>1/(1+exp(-(x-c)*w))
 let nose=step(x,-2.91,3.3),rise=step(x,.19,3.9),wake=step(x,2.14,6)
 let y=.36+.066*k+.81*nose+.56*rise+.23*wake+.23*exp(-sq((x+1.44)/1))+.24*(1-edge/1.4)
 if(edge>.86)y-=.42*step(x,-1.8,3)*(1-wake)
 if(edge>1.2)y=.43+.19*exp(-sq((x+2)/1.4))+.13*step(x,1,3)
 line.push([x,y,z*(1+.14*nose-.12*wake)])
 }
 paths.push(line)
}
let flowPath=null
function drawFlow(now){
 if(!windy||!W||!visible())return
 const f=min(1.5,devicePixelRatio),k=stage.clientWidth/W
 if(stream.width!==Math.round(stage.clientWidth*f)||stream.height!==Math.round(stage.clientHeight*f)){
  stream.width=Math.round(stage.clientWidth*f);stream.height=Math.round(stage.clientHeight*f)
 }
 // Work out what the car hides once for each pose. After that only the dashes move.
 if(!flowPath)flowPath=paths.map(path=>{
  const line=[]
  let pen=false
  for(const at of path){
   const [x,y,d]=point(...at),u=mx+scale*x,v=my-scale*y
   if(depthAt(u,v)>d+.00012){pen=false;continue}
   line.push(pen,u*k,v*k);pen=true
  }
  return line
 })
 flow.setTransform(f,0,0,f,0,0);flow.clearRect(0,0,stage.clientWidth,stage.clientHeight)
 flowPath.forEach((line,i)=>{
  flow.beginPath()
  for(let j=0;j<line.length;j+=3)line[j]?flow.lineTo(line[j+1],line[j+2]):flow.moveTo(line[j+1],line[j+2])
  flow.lineWidth=.88;flow.strokeStyle='rgba(212,212,212,.4)';flow.setLineDash([]);flow.stroke()
  flow.lineWidth=1.55;flow.strokeStyle='rgba(255,255,255,.89)';flow.setLineDash([40,175+i*4]);flow.lineDashOffset=-now*.26+i*53;flow.stroke()
 })
}
function flowLoop(now){if(!windy||!visible()){flowRAF=0;return}if(!running)drawFlow(now);flowRAF=requestAnimationFrame(flowLoop)}
function blow(on){
 windy=on;cancelAnimationFrame(flowRAF);flowRAF=0
 if(on)flowRAF=requestAnimationFrame(flowLoop)
 else flow.clearRect(0,0,stream.width,stream.height)
}
function visible(){
 if(document.hidden||reduced.matches)return false
 const r=stage.getBoundingClientRect()
 return r.bottom>0&&r.top<innerHeight&&r.width>0
}
function refresh(){
 if(!visible()){
  tone()
  cancelAnimationFrame(scheduled);scheduled=0
  cancelAnimationFrame(flowRAF);flowRAF=0
  return
 }
 if(dirty||move||running||rested||target()!==t)schedule()
 if(windy&&!flowRAF)flowRAF=requestAnimationFrame(flowLoop)
}
let lastW=0,lastH=0,skyW=0,skyH=0
function light(){
 const w=stage.clientWidth,h=stage.clientHeight
 if(w===skyW&&abs(h-skyH)<h*.12)return
 skyW=w;skyH=h
 // Show the canvases first: a hidden one has no size.
 stage.classList.add('lit');studio(stage.querySelector('.sky'),streaks,sheetOfPaper,w<761||h>w)
}
light()
function resize(){
 const width=stage.clientWidth,height=stage.clientHeight
 if(width!==lastW||height!==lastH){
  lastW=width;lastH=height;dirty=reel.dirty=true;light();story.size(width,height,header.offsetHeight);drawn.clear();if(ready)dress()
 }
 refresh()
}
if(window.ResizeObserver)new ResizeObserver(resize).observe(stage)
if(window.IntersectionObserver)new IntersectionObserver(refresh).observe(stage)
window.addEventListener('scroll',refresh,{passive:true})
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',refresh)
function preference(){if(reduced.matches)t=0;dress();resize()}
makeCar().then(()=>{
 verts=new Float32Array(V.length*9)
 V.forEach((v,i)=>verts.set(v,i*9))
 owner=Uint8Array.from(PART)
 pts=new Float32Array(verts.length);tri=Int32Array.from(F,(x,i)=>i%4===3?x:x*9)
 const faces=F.slice()
 V.length=0;F.length=0
 bakeContact()
 try{gpu=makeGPU(verts,faces,T,materials,occlusion,PART,SHEET,PARTS.length)}catch(error){gpu=null}
 if(gpu){
  gpu.canvas.id='body';gpu.canvas.setAttribute('aria-hidden','true')
  canvas.parentNode.insertBefore(gpu.canvas,canvas.nextSibling)
  gpu.onlost=dropGPU
 }
 ready=true
 reduced.addListener(preference)
 // Swing in from the side, unless the still car is already on screen.
 const still=stage.querySelector('.backup')
 if(visible()&&!move&&!drag&&!target()&&getComputedStyle(still).opacity<.05){
  pos=[-.084,.148,.94,0,.72,0,0];arrival=performance.now()
  move={from:pos.slice(),to:START.slice(),start:arrival,time:1650}
 }
 preference()
}).catch(err=>{
 // No live car: fall back to the plain page with the still picture.
 document.documentElement.className='';console.error(err)
})
