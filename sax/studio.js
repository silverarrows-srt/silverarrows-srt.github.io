import {V,F,T,makeCar} from './model.js?v=38'
import {makeGPU} from './gpu.js?v=38'
const {cos,sin,abs,min,max,exp,sqrt,hypot,PI,ceil,floor}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,sq=x=>x*x
const stage=document.querySelector('.studio'),canvas=document.querySelector('#motor'),ctx=canvas.getContext('2d')
const sheet=document.createElement('canvas'),sc=sheet.getContext('2d')
let frame,zbuf,data,pts,tri,verts,running=false,dirty=true,scheduled=0,ready=false
let gpu=null,quality=1,lastFrame=0,slow=0,depth=null,depthW=0,depthH=0,depthOf=0,iNear=0,iFar=1
let mx=0,my=0,scale=0,W,H,camX,camY,camZ,dist,cy,sy,ce,se
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const views={
 launch:[-.715,.268,1,0,.72,0],side:[0,.027,1,0,.73,0],front:[-PI/2,.127,1,0,.77,0],top:[0,PI/2,1,0,.65,0],rear:[PI-.993,.363,1,0,.76,0],
 aero:[-1.19,.605,2.84,-3.121,.26,.037],wheel:[-.31,.18,3.36,-2.17,.506,.777],pod:[-.184,.385,2.32,-.197,.55,.877],foil:[2.06,.451,2.01,2.78,1.40,.028],
 hoop:[-.78,.63,2.55,-.84,1.18,.03],gas:[2.18,.29,3.75,3.30,1.17,0],
 signatric:[-.21,1.04,2.57,-.09,.93,.59],bringcad:[-1.35,1.04,3.88,-3.035,.265,-.42],colossum:[-1.79,1.04,3.88,-3.035,.265,.42],tempest:[-1.46,1.18,4.04,-3.318,.212,.42]
}
for(const pose of Object.values(views))pose.push(pose[2]>1?1:0)
let pos=views.launch.slice(),move=null,drag=null,selected='launch',rotating=false
const opts=[...document.querySelectorAll('[data-cam]')]
function point(x,y,z){
 x-=camX;y-=camY;z-=camZ
 let X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k
 return [X*dist/D,Y*dist/D,1/D]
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
 const yaw=pos[0],elev=pos[1]
 cy=cos(yaw);sy=sin(yaw);ce=cos(elev);se=sin(elev)
 camX=pos[3];camY=pos[4];camZ=pos[5];dist=17+26*se**6+30*(1-abs(sy))**5
 let l=10,r=-10,b=10,t=-10;iNear=0;iFar=1;depthOf=0;const full=stage.classList.contains('immersive'),small=stage.clientWidth<761,land=stage.clientHeight<590&&!small
 const a=verts,p=pts
 for(let i=0;i<a.length;i+=9){
 const x=a[i]-camX,y=a[i+1]-camY,z=a[i+2]-camZ,X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k,iz=1/D
 let dx=X*dist*iz,dy=Y*dist*iz
 p[i]=dx;p[i+1]=dy;p[i+2]=iz
 if(dx<l)l=dx;if(dx>r)r=dx;if(dy<b)b=dy;if(dy>t)t=dy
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
 const sw=stage.clientWidth,sh=stage.clientHeight
 let maxW=W*(full? 0.9:small? 0.935:.711),maxH=H*(full? 0.68:small? 0.397:land? 0.46:.527)
 let targetX=full||small? 0.50:.611, targetY=full?(small&&sh>sw? 0.453:.5):small? 0.594:.578
 if(land&&!full){targetX=.64;targetY=.57}
 // Keep narrow end-on shots on the clear side of the headline.
 if(!small&&!full){
  const widthRatio=min(maxW,(r-l)*maxH/(t-b))/W
  targetX+=clamp((.70-widthRatio)/.38)*.082
 }
 const zoom=pos[2],off=clamp((zoom-1)/.75)
 const framing=min(maxW/(r-l),maxH/(t-b))
 // Hold the lens steady when orbiting a detail. Avoid sudden magnification at the ends.
 const fixed=min(.90*W/7.1,.65*H/3.3)
 // Free zoom is relative to the starting view. Presets use an absolute lens
 // so the same wing or wheel stays in frame while the camera orbits it.
 const lens=pos[6]||0
 scale=mix(framing,fixed,lens)*zoom
 if(full)syncZoom(zoom)
 mx=targetX*W-(l+r)/2*scale*(1-off);my=targetY*H+(t+b)/2*scale*(1-off)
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
// A small depth map, made only when a tap or the airflow has to know what is in front.
function depthAt(x,y){
 if(x<0||y<0||x>=W||y>=H)return 0
 if(!gpu)return zbuf[(x|0)+(y|0)*W]
 const k=min(1,sqrt(200000/(W*H))),w=ceil(W*k),h=ceil(H*k)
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
function paint(moving){
 if(!ready)return
 let rect=stage.getBoundingClientRect(),pixels
 if(gpu){
  pixels=min(3,max(2,devicePixelRatio))*(moving?quality:1)
  pixels=min(pixels,sqrt((moving?5000000*quality:7000000)/(rect.width*rect.height)),gpu.limit/max(rect.width,rect.height))
 }else{
  pixels=moving?max(1.1,min(1.8,1060/rect.width))*quality:min(2.4,max(2,devicePixelRatio*1.15))
  pixels=min(pixels,sqrt((moving?1540000*quality:6250000)/(rect.width*rect.height)))
 }
 let w=Math.round(rect.width*pixels),h=Math.round(rect.height*pixels)
 if(w<2||h<2)return
 if(w!==W||h!==H){
  canvas.width=W=w;canvas.height=H=h
  if(!gpu)sheet.width=0
 }
 if(!gpu&&(sheet.width!==w||sheet.height!==h)){
  sheet.width=w;sheet.height=h
  frame=sc.createImageData(W,H);data=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(W*H)
 }
 project()
 if(gpu){
  const pad=(iNear-iFar)*.01
  if(!gpu.draw({W,H,cy,sy,ce,se,dist,scale,mx,my,cam:[camX,camY,camZ],near:iNear+pad,far:iFar-pad})){dropGPU();return paint(moving)}
 }else raster()
 ctx.clearRect(0,0,W,H)
 shadow(-.33,0,4.22,1.99,.86);shadow(-.13,0,3.78,1.32,.95)
 for(let x of [-2.17,1.73])for(let s of [-1,1]){
 let z=(x<0? 0.69:.81)*s
 shadow(x,z,.88,.7,.77);shadow(x,z,.42,.51,1);shadow(x,z,.34,.46,1)
 }
 shadow(-3.18,0,.9,1.27,.76);shadow(2.7,0,.82,1.28,.8)
 if(!gpu)ctx.drawImage(sheet,0,0)
 if(windOn)drawFlow(performance.now())
}
// Trade sharpness for speed only while the car is moving, and only if this device needs it.
function pace(now,moving){
 const gap=now-lastFrame
 lastFrame=moving?now:0
 if(!moving||arrival||gap>250||gap===now)return
 slow=slow*.82+(gap>24?1:0)*.18
 if(slow>.72&&quality>.4){quality=max(.4,quality*.8);slow=0}
}
// Use projected mesh samples for the brief particle pass on entry.
const sparks=document.getElementById('traces'),spark=sparks.getContext('2d')
let arrival=0
function trace(now){
 if(!arrival)return
 const t=clamp((now-arrival)/1620)
 if(t===1||drag||rotating||reduced.matches||!move){
  sparks.width=sparks.height=1;arrival=0;return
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
// Camera moves in one uninterrupted take. Interpolate rotations across the 2π seam.
const tourMark=document.querySelector('.tourMark')
let entryRate=0,pausedAt=0,shot=0,travel=0,origin=0,startPose
const shots=[
 ['Wheel level',.13,.06,4100],
 ['Rear wing',1.08,.275,4650],
 ['Tail',1.86,.47,3700],
 ['Overhead',2.95,1.36,4900],
 ['Cockpit',3.89,.48,4650],
 ['Front wing',4.87,.152,4400],
 ['SA-X',2*PI+views.launch[0],views.launch[1],3900]
]
function fly(now){
 let item=shots[shot],u=clamp((now-travel)/item[3]),f=u*u*(3-2*u)
 let target=[origin+item[1],item[2],1,0,.72,0,0]
 pos=startPose.map((v,i)=>mix(v,target[i],f))
 // Match angular velocity at each cut, with stationary endpoints at the reveal and finish.
 const rate=j=>(shots[j+1][1]-shots[j][1])*1000/shots[j+1][3]
 const end=shots.length-1,firstSpeed=(target[0]-startPose[0])*1000/item[3]
 const v0=shot===0?0:shot===1?entryRate:Math.min(rate(shot-2),rate(shot-1))
 const v1=shot===end?0:Math.max(0,Math.min(firstSpeed,rate(shot)))
 if(!shot)entryRate=v1
 pos[0]+=u*(1-u)*((1-u)*v0-u*v1)*item[3]/1000
 tourMark.style.setProperty('--progress',u)
 if(u>=1){
  if(++shot===shots.length){auto(false);mark('launch');return}
  cue(now)
 }
}
function cue(now){
 travel=now;startPose=pos.slice()
 tourMark.querySelector('em').textContent='0'+(shot+1)
 tourMark.querySelector('span').textContent=shots[shot][0]
}
function schedule(){if(!scheduled&&ready&&visible())scheduled=requestAnimationFrame(step)}
function step(now){
 scheduled=0
 if(!ready||!visible())return
 if(move){
 let t=clamp((now-move.start)/move.time),s=t*t*(3-2*t)
 pos=move.from.map((v,i)=>mix(v,move.to[i],s))
 if(move.pull){
  const pull=move.pull*16*s*s*(1-s)*(1-s)
  pos[2]=mix(pos[2],1.16,pull)
  pos[6]*=1-pull
 }
 if(t>=1)move=null
 }
 if(rotating&&!drag){fly(now)}
 let moving=!!(move||rotating||drag)
 pace(now,moving)
 if(dirty||moving||running){paint(moving);trace(now);dirty=false;stage.classList.add("loaded")}
 running=moving
 if(move||rotating)schedule()
}
function auto(flag,hold=false){
 if(!flag)pausedAt=hold&&rotating?performance.now():0
 rotating=flag
 spin.setAttribute('aria-pressed',flag)
 spin.title=flag?'Pause camera tour':pausedAt?'Resume camera tour':'Play camera tour';tourMark.hidden=!flag
 spin.setAttribute('aria-label',spin.title)
 if(flag&&pausedAt){travel+=performance.now()-pausedAt;pausedAt=0;schedule();return}
 if(flag){
  move=null;mark('');shot=0;origin=2*PI*Math.round((pos[0]-shots[0][1])/(2*PI))
  cue(performance.now());schedule()
 }
}
function mark(name){
 selected=name
 stage.classList.toggle('aimed',name!=='launch')
 opts.forEach(o=>o.setAttribute('aria-pressed',o.dataset.cam===name))
}
export function view(name,time=1180){
 auto(false);mark(name)
 let to=views[name].slice(),d=to[0]-pos[0]
 to[0]=pos[0]+Math.atan2(sin(d),cos(d))
 const pull=pos[2]>1.35&&to[2]>1.35?clamp((abs(pos[3]-to[3])-.75)*.24,0,.91):0
 move={from:pos.slice(),to,pull,start:performance.now(),time:reduced.matches?1:time+pull*400}
 dirty=true;schedule()
}
const spin=document.getElementById('spin'),wide=document.getElementById('wide')
let previousFocus=null,returnY=0
function expand(flag){
 if(flag===immersive())return
 if(flag)canvas.addEventListener('wheel',zoomWheel,{passive:false})
 else canvas.removeEventListener('wheel',zoomWheel)
 if(flag){
  returnY=window.pageYOffset
  previousFocus=document.activeElement
  document.body.style.top=-returnY+'px'
 }else document.body.style.top=''
 if(!flag)windMode(false)
 document.querySelectorAll("header,footer,main> :not(#home),.intro").forEach(el=>el.inert=flag)

 stage.classList.toggle('immersive',flag);document.body.classList.toggle('lock',flag);wide.setAttribute('aria-pressed',flag)
 wide.title=flag?'Exit full view':'Full view';wide.setAttribute('aria-label',wide.title)
 if(!flag){
  resetSpot();clearGesture();auto(false);mark('launch')
  move=null;pos=views.launch.slice()
  const focusTarget=previousFocus||wide
  focusTarget.focus({preventScroll:true})
  window.scrollTo(0,returnY)
 }
 else {auto(false);canvas.focus({preventScroll:true})}
 dirty=true;schedule()
}
export function partner(name){
 windMode(false);expand(true);view(name,1450)
 let box=document.getElementById('spot')
 box.hidden=false;box.querySelector('img').src='images/sponsors/'+name+'.png'
 let link=document.querySelector('[data-partner="'+name+'"]')
 box.querySelector('img').alt=link.querySelector('img').alt
 box.querySelector('p').textContent=link.querySelector('p').textContent
}
const partsNav=document.querySelector('.parts-nav'),partKeys=['aero','wheel','pod','foil','hoop','gas']
const fit=document.getElementById('fit'),minus=document.getElementById('minus'),plus=document.getElementById('plusZoom')
const immersive=()=>stage.classList.contains('immersive')
let partIndex=0,lastFactor=''
function syncZoom(z){
 const label=Number(z.toFixed(1))+'×'
 if(lastFactor!==label){fit.textContent=label;lastFactor=label}
 if(minus.disabled!==(z<=1.001))minus.disabled=z<=1.001
 if(plus.disabled!==(z>=4.99))plus.disabled=z>=4.99
}
export function inspect(index){
 partIndex=(index+partKeys.length)%partKeys.length
 if(!immersive()){expand(true);windMode(false)}
 document.getElementById('spot').hidden=true
 const feature=document.querySelector('[data-feature="'+partIndex+'"]')
 feature.click()
 partsNav.hidden=false
 partsNav.querySelector('span').textContent='0'+(partIndex+1)+' / 0'+partKeys.length
 partsNav.querySelector('strong').textContent=feature.getAttribute('aria-label')
 view(partKeys[partIndex],1250)
}
document.getElementById('prevPart').onclick=()=>inspect(partIndex-1)
document.getElementById('nextPart').onclick=()=>inspect(partIndex+1)
function resetSpot(){document.getElementById('spot').hidden=true;partsNav.hidden=true}
function adjustZoom(factor,focus=null,instant=false){
 if(!immersive())return
 let z=clamp(factor,1,5)
 const to=pos.slice()
 if(z===1){
  resetSpot();to.splice(3,4,0,.72,0,0)
 }else if(focus)to.splice(3,3,...focus)
 to[2]=z
 auto(false);mark('')
 if(instant||reduced.matches){pos=to;move=null}
 else move={from:pos.slice(),to,start:performance.now(),time:focus?560:285,zoom:true}
 dirty=true;schedule()
}
const intended=()=>move&&move.zoom?move.to[2]:pos[2]
plus.onclick=()=>adjustZoom(intended()*1.35)
minus.onclick=()=>adjustZoom(intended()/1.35)
fit.onclick=()=>adjustZoom(1)
// Invert the last projection at the depth of the visible surface under the finger.
function atSurface(clientX,clientY){
 if(!W||!ready)return null
 const rect=canvas.getBoundingClientRect()
 const x=Math.round((clientX-rect.left)*W/rect.width),y=Math.round((clientY-rect.top)*H/rect.height)
 if(x<0||x>=W||y<0||y>=H)return null
 const hit=depthAt(x,y)
 if(!hit)return null
 const d=1/hit,X=(x-mx)*d/(scale*dist),Y=(my-y)*d/(scale*dist),along=dist-d
 const k=ce*along-se*Y
 return [camX+cy*X+sy*k,camY+ce*Y+se*along,camZ-sy*X+cy*k]
}
opts.forEach(o=>o.addEventListener('click',()=>{resetSpot();view(o.dataset.cam)}))
spin.onclick=()=>{resetSpot();auto(!rotating,true)}
wide.onclick=()=>expand(!stage.classList.contains('immersive'))
document.getElementById('explore').onclick=()=>{expand(true);view('side')}
document.addEventListener('keydown',e=>{
 if(!stage.classList.contains('immersive'))return
 if(e.key==='Escape')expand(false)
 if(e.key==='Tab'){
 let elements=[canvas,...[...stage.querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length)],edge=e.shiftKey?elements[0]:elements[elements.length-1]
 if(document.activeElement===edge){e.preventDefault();elements[e.shiftKey?elements.length-1:0].focus()}
 }
})
let contacts=new Map(),pinch=null,lastTap=null
function clearGesture(){contacts.clear();pinch=null;drag=null;lastTap=null}
function begin(p){drag={id:p.id,x:p.x,y:p.y,a:pos[0],e:pos[1],moved:false}}
function press(e){
 if(e.button!==0||contacts.size>=(immersive()?2:1))return
 move=null;auto(false)
 const p={id:e.pointerId,x:e.clientX,y:e.clientY}
 contacts.set(p.id,p);if(canvas.setPointerCapture&&window.PointerEvent)canvas.setPointerCapture(p.id)
 if(contacts.size===1){begin(p);return}
 const [a,b]=contacts.values()
 pinch={size:max(1,hypot(b.x-a.x,b.y-a.y)),z:pos[2],focus:pos[2]<1.1?atSurface((a.x+b.x)/2,(a.y+b.y)/2):null}
 drag.moved=true;lastTap=null
}
function track(e){
 const p=contacts.get(e.pointerId)
 if(!p||!drag)return
 p.x=e.clientX;p.y=e.clientY
 if(pinch){
  const [a,b]=contacts.values()
  adjustZoom(pinch.z*hypot(b.x-a.x,b.y-a.y)/pinch.size,pinch.focus,true)
  return
 }
 let dx=p.x-drag.x,dy=p.y-drag.y
 if(!immersive()&&!drag.moved&&abs(dy)>abs(dx))return
 if(abs(dx)+abs(dy)<3&&!drag.moved)return
 drag.moved=true;lastTap=null
 mark('');pos[0]=drag.a+dx*(stage.clientWidth<720? 0.011:.006)/sqrt(pos[2])
 pos[1]=clamp(drag.e+dy*.005/sqrt(pos[2]),.025,PI/2)
 dirty=true;schedule()
}
function drop(e){
 if(!contacts.delete(e.pointerId))return
 if(contacts.size){pinch=null;begin(contacts.values().next().value);drag.moved=true;return}
 if(immersive()&&drag&&!drag.moved&&e.type==='pointerup'){
  const now=performance.now(),x=e.clientX,y=e.clientY
  if(lastTap&&now-lastTap.time<330&&hypot(x-lastTap.x,y-lastTap.y)<32){
   const hit=atSurface(x,y)
   if(pos[2]>1.15)adjustZoom(1)
   else if(hit){resetSpot();adjustZoom(2.5,hit)}
   lastTap=null
  }else lastTap={time:now,x,y}
 }
 const changed=drag&&drag.moved
 drag=null;pinch=null
 if(changed){dirty=true;schedule()}
}
if(window.PointerEvent){
 canvas.addEventListener('pointerdown',press)
 canvas.addEventListener('pointermove',track)
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,drop)
}else{
 // Safari before pointer capture. Keep vertical scrolling outside full view.
 function sendTouch(e){
  const start=e.type==='touchstart',moving=e.type==='touchmove'
  for(let i=0;i<e.changedTouches.length;i++){
   const p=e.changedTouches[i]
   if(moving&&drag&&!immersive()&&!drag.moved&&abs(p.clientY-drag.y)>abs(p.clientX-drag.x)){
    clearGesture();return
   }
   if(moving&&drag&&e.cancelable)e.preventDefault()
   const handle=start?press:moving?track:drop
   handle({pointerId:p.identifier,button:0,clientX:p.clientX,clientY:p.clientY,type:e.type==='touchend'?'pointerup':e.type})
  }
 }
 for(const name of ['touchstart','touchmove','touchend','touchcancel'])canvas.addEventListener(name,sendTouch,{passive:false})
}
function zoomWheel(e){
 if(!immersive()||!e.deltaY||e.ctrlKey)return
 e.preventDefault()
 const focus=pos[2]===1?atSurface(e.clientX,e.clientY):null
 adjustZoom(pos[2]*exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.002),focus,true)
}
canvas.addEventListener('keydown',e=>{
 if(immersive()&&['+','=','-','0'].includes(e.key)){
  e.preventDefault();adjustZoom(e.key==='0'?1:intended()*(e.key==='-'?1/1.35:1.35));return
 }
 if(e.key==='Home'){resetSpot();view('launch');e.preventDefault();return}
 let dirs={ArrowLeft:[-.19,0],ArrowRight:[.19,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]}
 let k=dirs[e.key];if(!k)return;e.preventDefault();auto(false);mark('');move=null;pos[0]+=k[0];pos[1]=clamp(pos[1]+k[1],.025,PI/2);dirty=true;schedule()
})
// Qualitative streamlines are tied to the car coordinates, never to screen pixels.
const stream=document.getElementById('stream'),flow=stream.getContext('2d'),wind=document.getElementById('wind')
let windOn=false,flowRAF=0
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
function drawFlow(now){
 if(!windOn||!W||!visible())return
 const f=min(1.7,devicePixelRatio)
 if(stream.width!==Math.round(stage.clientWidth*f)||stream.height!==Math.round(stage.clientHeight*f)){
  stream.width=Math.round(stage.clientWidth*f);stream.height=Math.round(stage.clientHeight*f)
 }
 flow.clearRect(0,0,stream.width,stream.height)
 flow.save();flow.scale(stream.width/W,stream.height/H)
 for(let i=0;i<paths.length;i++){
 let path=paths[i],pen=false
 flow.beginPath()
 for(let j=0;j<path.length;j++){
 const [x,y,d]=point(...path[j]),u=mx+scale*x,v=my-scale*y
 if(depthAt(u,v)>d+.00012){pen=false;continue}
 if(!pen)flow.moveTo(u,v);else flow.lineTo(u,v);pen=true
 }
 let unit=W/stage.clientWidth
 flow.lineWidth=unit*.88;flow.strokeStyle='rgba(212,212,212,.4)';flow.setLineDash([]);flow.stroke()
 flow.lineWidth=unit*1.55;flow.strokeStyle='rgba(255,255,255,.89)';flow.setLineDash([unit*40,unit*(175+i*4)]);flow.lineDashOffset=unit*(-now*.26+i*53);flow.stroke()
 }
 flow.restore()
}
function flowLoop(t){if(!windOn||!visible())return;if(!running)drawFlow(t);flowRAF=requestAnimationFrame(flowLoop)}
function windMode(active){
 windOn=active;cancelAnimationFrame(flowRAF)
 wind.setAttribute('aria-pressed',active);wind.title=active?'Hide airflow':'Show airflow';wind.setAttribute('aria-label',wind.title)
 document.getElementById('windLabel').hidden=!active
 if(!ready||!W)return
 if(!active){flow.clearRect(0,0,stream.width,stream.height);return}
 if(partsNav.hidden){resetSpot();if(pos[2]>1.01||move&&move.to[2]>1.01)view('launch')}
 drawFlow(performance.now());if(!reduced.matches)flowRAF=requestAnimationFrame(flowLoop)
}
wind.onclick=()=>windMode(!windOn)
function visible(){
 if(document.hidden||reduced.matches)return false
 const r=stage.getBoundingClientRect()
 return r.bottom>0&&r.top<innerHeight&&r.width>0
}
function refresh(){
 if(!visible()){
  if(rotating)auto(false,true)
  cancelAnimationFrame(scheduled);scheduled=0
  cancelAnimationFrame(flowRAF);flowRAF=0
  return
 }
 if(dirty||move||running)schedule()
 if(windOn&&!flowRAF)flowRAF=requestAnimationFrame(flowLoop)
}
let lastW=0,lastH=0
function resize(){
 const width=stage.clientWidth,height=stage.clientHeight
 if(width!==lastW||height!==lastH){
  lastW=width;lastH=height;dirty=true
 }
 refresh()
}
if(window.ResizeObserver)new ResizeObserver(resize).observe(stage)
if(window.IntersectionObserver)new IntersectionObserver(refresh).observe(stage)
else window.addEventListener('scroll',refresh,{passive:true})
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',refresh)
const inspectButton=document.getElementById('inspect')
const partnerButtons=document.querySelectorAll('[data-partner] button')
function preference(){
 if(reduced.matches&&immersive())expand(false)
 document.getElementById('explore').hidden=reduced.matches
 partnerButtons.forEach(el=>el.hidden=reduced.matches)
 inspectButton.hidden=reduced.matches
 resize()
}
makeCar().then(()=>{
 verts=new Float32Array(V.length*9)
 V.forEach((v,i)=>verts.set(v,i*9))
 pts=new Float32Array(verts.length);tri=Int32Array.from(F,(x,i)=>i%4===3?x:x*9)
 const faces=F.slice()
 V.length=0;F.length=0
 bakeContact()
 try{gpu=makeGPU(verts,faces,T,materials,occlusion)}catch(error){gpu=null}
 if(gpu){
  gpu.canvas.id='body';gpu.canvas.setAttribute('aria-hidden','true')
  canvas.parentNode.insertBefore(gpu.canvas,canvas.nextSibling)
  gpu.onlost=dropGPU
 }
 ready=true
 inspectButton.onclick=()=>inspect(Number(document.querySelector('[data-feature][aria-pressed="true"]').dataset.feature))
 partnerButtons.forEach(el=>el.onclick=()=>partner(el.parentNode.dataset.partner))
 reduced.addListener(preference)
 // Swing in from the side, unless the still car is already on screen.
 const still=stage.querySelector('.backup')
 if(visible()&&!move&&!drag&&!rotating&&selected==='launch'&&getComputedStyle(still).opacity<.05){
  pos=[-.084,.148,.94,0,.72,0,0];arrival=performance.now()
  view('launch',1650)
 }
 preference()
}).catch(err=>{stage.classList.add('offline');console.error(err)})
