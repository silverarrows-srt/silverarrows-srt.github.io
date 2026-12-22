import layers from './assembly-data.js?v=38'

// Orthographic sections of the SA-X mesh, drawn back to front. Keep each
// label in screen space while its leader follows the moving component.
const root=document.querySelector('.assembly')
const plate=root.querySelector('.plate'), svg=plate.querySelector('svg')
const range=root.querySelector('input'), ends=[...root.querySelectorAll('[data-level]')]
function node(type,parent,attrs={}){
 const n=document.createElementNS('http://www.w3.org/2000/svg',type)
 for(const key in attrs)n.setAttribute(key,attrs[key])
 parent.append(n)
 return n
}
const model=node('g',svg,{transform:'scale(0)'}), axes=node('g',model,{class:'axes'})
const parts={}
for(const layer of layers){
 const {name,index,outline,detail}=layer
 const g=node('g',model)
 if(index>=0){
  g.setAttribute('class','component')
  g.addEventListener('click',()=>labels[index].button.click())
 }
 node('path',g,{class:'shell','fill-rule':'evenodd',d:outline})
 node('path',g,{class:'seams',d:detail})
 parts[name]=Object.assign({},layer,{g})
}

// Decode only the projection currently in view. The paths remain live vector
// elements for pointer hit testing, accessible HTML labels and a crisp zoom.
function decode(encoded){
 const bytes=atob(encoded)
 let at=0
 function read(){
  let value=0,shift=0,b
  do{
   b=bytes.charCodeAt(at++)
   value|=(b&127)<<shift
   shift+=7
  }while(b&128)
  return value
 }
 function delta(){
  const n=read()
  return (n>>>1)^-(n&1)
 }
 function path(close){
  let d='',n
  while((n=read())){
   let x=0,y=0
   for(let i=0;i<n;i++){
    x+=delta();y+=delta()
    d+=(i?' ':'M')+x/10+' '+y/10
   }
   if(close)d+='Z'
  }
  return d
 }
 return layers.map(()=>({outline:path(true),detail:path(false)}))
}
const sequence=root.closest('.assembly-sequence')
const pin=root.closest('.assembly-pin')
const drawing=Object.values(parts)
const cache=new Map([[0,layers]])
let frames,current=0
function camera(step){
 if(step===current)return
 if(!cache.has(step))cache.set(step,decode(frames[step-1]))
 const view=cache.get(step)
 drawing.forEach((p,i)=>{
  p.g.firstChild.setAttribute('d',view[i].outline)
  p.g.lastChild.setAttribute('d',view[i].detail)
 })
 current=step
}
// All anchors use the same world coordinates and camera as the 3D model.
function project([x,y,z],u){
 const a=.23+.45*u,e=.185+.381*u
 return [110*(x*Math.cos(a)+z*Math.sin(a)),110*(-Math.sin(e)*x*Math.sin(a)-Math.cos(e)*y+Math.sin(e)*z*Math.cos(a))]
}
const origins={fr:[-2.17,.5,-.69],fl:[-2.17,.5,.69],rr:[1.73,.5,-.81],rl:[1.73,.5,.81],
 wing:[-2.8,.37,0],farBlade:[2.82,1.32,-.32],nearBlade:[2.82,1.32,.32],
 halo:[-.8,1,0],cartridge:[3.06,1.17,0],nearPod:[-.25,.5,.45],farPod:[-.25,.5,-.45]}
for(const name in origins)parts[name].guide=node('line',axes)
const labels=[
 ['wing',[-3.38,.19,.50],-1,.69,.935],
 ['fl',[-2.17,.50,.892],1,.93,.935],
 ['nearPod',[.45,.51,1.067],1,.788,.734],
 ['farBlade',[2.82,1.89,-.96],-1,.062,.065],
 ['halo',[-1.54,1.32,-.31],-1,.201,.187],
 ['cartridge',[3.46,1.17,.14],1,.102,.065]
].map(([part,anchor,side,wide,narrow],i)=>{
 const button=plate.querySelector('[data-feature="'+i+'"]')
 const line=node('g',svg,{class:'leader'})
 const path=node('path',line)
 node('circle',line,{r:3.1})
 button.addEventListener('click',()=>select(i))
 button.style[side===1?'right':'left']='0'
 return {button,line,path,part:parts[part],anchor,side,wide,narrow}
})
function select(i){
 labels.forEach(({button},j)=>button.setAttribute("aria-pressed",j===i))
 pin.querySelector("h3").textContent=labels[i].button.getAttribute("aria-label")
 labels.forEach(({line},j)=>line.classList.toggle('selected',j===i))
 for(const p of drawing)p.g.classList.toggle('selected',p.index===i)
}
select(0)
let w,h,compact,progress=0
const clamp=n=>Math.max(0,Math.min(1,n))
const curve=(t,start,end)=>{
 const x=clamp((t-start)/(end-start))
 return x*x*(3-2*x)
}
// Release the two winglets first, then the nose, nozzle, wheels and sidepods.
const timing={
 farBlade:[.07,.49],nearBlade:[.1,.52],halo:[.23,.77],
 wing:[.17,.61],cartridge:[.28,.68],
 fr:[.32,.76],fl:[.35,.79],rr:[.41,.83],rl:[.44,.86],
 farPod:[.55,.93],nearPod:[.57,.94]
}
function render(t){
 progress=t
 if(!w||!h)return
 const turn=curve(t,0,.76)
 camera(frames?Math.round(frames.length*turn):0)
 const u=frames?current/frames.length:0, pull=curve(t,.17,.94)
 const angle=compact?-15-12*turn-6*Math.sin(turn*Math.PI):2-2*turn-4*Math.sin(turn*Math.PI)
 const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
 const k=compact?Math.min(w/(898+86*pull),h/(784+561*turn+175*Math.sin(turn*Math.PI))):
  Math.min(w/(1050+278*pull),h/(469+200*turn+110*pull))
 const mid=104+2*u,center=h*(compact ? .50-.024*turn : .50)
 model.setAttribute('transform','translate('+w/2+' '+center+') scale('+k+') rotate('+angle+') translate(0 '+mid+')')
 axes.style.opacity=curve(t,.23,.71)
 for(const p of drawing){
  if(!p.guide)continue
  const f=curve(t,...timing[p.name])
  p.x=p.dx*f;p.y=p.dy*f
  p.g.setAttribute('transform','translate('+p.x+' '+p.y+')')
  const [x,y]=project(origins[p.name],u)
  p.guide.setAttribute('x1',x);p.guide.setAttribute('y1',y)
  p.guide.setAttribute('x2',x+p.x);p.guide.setAttribute('y2',y+p.y)
 }
 for(const {part,anchor,lx,ly,line,path,side,vertical} of labels){
  const [x,y]=project(!compact&&part.name==='wing'?[-3.38,.19,-.52]:anchor,u)
  const a=x+part.x,b=y+mid+part.y
  const cx=w/2+k*(c*a-s*b),cy=center+k*(s*a+c*b)
  const dx=lx-cx,dy=ly-cy
  const elbow=side*Math.min(Math.abs(dy),Math.max(0,dx*side-10))
  line.setAttribute('transform','translate('+cx+' '+cy+')')
  if(vertical){
   const sign=Math.sign(dy)
   const rise=sign*Math.min(Math.abs(dx),Math.max(0,Math.abs(dy)-31))
   const end=dy-sign*17
   path.setAttribute('d',part.name==='nearPod'?'M0 0 l'+dx+' '+rise+' V'+end:'M0 0 V'+(end-rise-sign*11)+' l'+dx+' '+rise+' V'+end)
  }else path.setAttribute('d','M0 0 L'+elbow+' '+dy+' H'+dx)
 }
 const v=Math.round(t*100)
 range.value=v
 range.style.setProperty('--amount',v+'%')
 range.setAttribute('aria-valuetext',v===0?'Assembled':v===100?'Exploded':v+'% separated')
 for(const b of ends)b.setAttribute('aria-pressed',Number(b.dataset.level)*100===v)
}
// Use normal page flow. Sample the latest position once per frame, even
// when a swipe reverses. The slider never moves the page.
let raf=0,manual=null,head=0,start=0,distance=1,redraw=true
function onScreen(){
 const r=pin.getBoundingClientRect()
 return !document.hidden&&r.bottom>0&&r.top<innerHeight
}
function update(){
 raf=0
 if(!w||!h||document.hidden)return
 if(!onScreen()){manual=null;return}
 const y=plate.getBoundingClientRect().top
 let t=clamp((start-y)/distance)
 if(manual){
  const delta=manual.y-y
  t=clamp(manual.t+delta/distance)
  if((t===1&&y<=start-distance)||(t===0&&y>=start))manual=null
 }
 if(redraw||t!==progress){render(t);redraw=false}
}
function sync(){
 if(!raf&&!document.hidden)raf=requestAnimationFrame(update)
}
function layout(){
 w=plate.clientWidth;h=plate.clientHeight
 if(!w||!h)return
 compact=w<615
 svg.setAttribute('viewBox','0 0 '+w+' '+h)
 for(const label of labels){
  label.ly=(compact?label.narrow:label.wide)*h
  label.button.style.top=label.ly+'px'
  label.vertical=compact&&['halo','cartridge','wing','nearPod'].includes(label.part.name)
  const margin=label.vertical?label.button.offsetWidth/2:label.button.offsetWidth+6
  label.lx=label.side===1?w-margin:margin
 }
 head=document.querySelector('header').offsetHeight
 // The plate height is stable as mobile browser bars collapse.
 start=head+Math.min(h*.77,440)
 distance=start-head+Math.min(35,h*.08)
 redraw=true
 sync()
}
function seek(t){
 manual={y:plate.getBoundingClientRect().top,t}
 render(t)
}
for(const b of ends)b.addEventListener('click',()=>seek(Number(b.dataset.level)))
range.addEventListener('input',()=>seek(Number(range.value)/100))
addEventListener('scroll',sync,{passive:true})
if(!window.ResizeObserver)addEventListener('resize',layout)
addEventListener('pageshow',layout)
sequence.classList.add('scrub')
sequence.parentNode.classList.add('interactive')
document.addEventListener('visibilitychange',sync)
layout()
if(window.ResizeObserver){
 const resize=new ResizeObserver(layout)
 resize.observe(plate)
 resize.observe(sequence)
}
if(document.fonts)document.fonts.ready.then(layout)
// The larger orbit data is only needed as the user approaches the drawing.
function fetchOrbit(){
 const script=document.createElement('script')
 script.src='sax/orbit.js?v=38'
 script.onload=()=>{
  frames=window.saxOrbit
  delete window.saxOrbit
  redraw=true;sync()
 }
 document.head.appendChild(script)
}
if(window.IntersectionObserver){
 const watch=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){watch.disconnect();fetchOrbit()}
 },{rootMargin:'600px 0px'})
 watch.observe(sequence)
}else fetchOrbit()
