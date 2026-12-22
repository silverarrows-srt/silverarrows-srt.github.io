// The scroll story. One number, t, drives everything.
//  0 to 1  the car opens up, turns into a drawing, names its parts, closes again
//  then every scene takes two steps: it arrives at 2, 4, 6 and holds until 3, 5, 7
//  the last step is the car leaving as the page moves on
import {PARTS} from './model.js?v=47'
const {max,min,abs,sign}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t
export const ease=(p,a,b)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)}

// Where each part goes (nose to tail, up, across) and when it leaves.
const moves={
 cover:[[.05,1.5,0],.07],podL:[[0,0,1.25],.10],podR:[[0,0,-1.25],.10],
 bladeL:[[1.15,.95,.45],.13],bladeR:[[1.15,.95,-.45],.13],halo:[[-.12,1.35,0],.16],helmet:[[-.05,.55,0],.18],
 wing:[[-1.5,-.05,0],.19],nose:[[-.7,.32,0],.19],
 wheelFL:[[-.15,0,1.15],.22],wheelFR:[[-.15,0,-1.15],.22],wheelRL:[[.15,0,1.15],.24],wheelRR:[[.15,0,-1.15],.24],
 cartridge:[[1.75,.12,0],.26]
}
// Last out is first home, so the cover always closes over the cartridge.
const OUT=.2,HOME=.12,home=at=>.71+(.26-at)*.87
export const shift=new Float32Array(PARTS.length*3)
export function open(p){
 PARTS.forEach((name,i)=>{
  if(!moves[name])return
  const [to,at]=moves[name],back=home(at)
  const f=ease(p,at,at+OUT)*(1-ease(p,back,back+HOME))
  for(let k=0;k<3;k++)shift[i*3+k]=to[k]*f
 })
}
// When each part travels, for the little timeline under the car.
export const rows=['cover','podL','bladeL','halo','helmet','nose','wheelFL','wheelRL','cartridge'].map(n=>{
 const at=moves[n][1];return [[at,at+OUT],[home(at),home(at)+HOME]]
})
export const loose=p=>ease(p,.07,.2)*(1-ease(p,.88,.99))
export const paper=p=>ease(p,.34,.44)*(1-ease(p,.83,.93))
export const named=(p,i)=>ease(p,.45+i*.03,.51+i*.03)*(1-ease(p,.69,.73))
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
// Camera: turn, height, zoom, the point it looks at, and 1 for a fixed lens.
const whole=(turn,height,zoom=1)=>[turn,height,zoom,0,.72,0,0]
const pod=[-.21,1.04,2.2,-.09,.93,.59,1],nose=(x,y,turn)=>[turn,1.02,6.2,x,y,0,1]
const wingL=(x,z)=>[-1.35,1.04,3.5,x,.265,z,1],wingR=(x,z)=>[-1.79,1.04,3.5,x,.265,z,1]
// Every scene: the poses it moves through while it holds, and its framing.
const scenes=[
 {eyes:[[-1.4,.8,4.3,-2.32,.64,0,1],[-1.75,.86,4.5,-2.3,.65,0,1]],glide:1,frame:'near'},
 {eyes:[whole(.1,1.5),whole(-.16,1.36)],glide:1,frame:'number'},
 {eyes:[whole(.06,.05),whole(-.2,.13)],glide:1,frame:'number'},
 {eyes:[whole(-1.16,.07),whole(-.66,.1)],glide:1,frame:'number'},
 {eyes:[whole(-.03,.04),whole(-.03,.04)],glide:1,frame:'start',to:'finish'},
 {eyes:[pod,wingL(-3.3,-.5),nose(-3.165,.37,-1.45)],frame:'logo'},
 {eyes:[wingL(-3.02,-.47),nose(-2.9,.49,-1.7),[-1.4,1.1,3.3,2.82,1.88,.78,1]],frame:'logo'},
 {eyes:[nose(-3.04,.43,-1.45),wingR(-3.02,.44)],frame:'logo'},
 {eyes:[wingR(-3.3,.47),nose(-2.78,.54,-1.45),[-1.74,1.1,3.3,2.82,1.88,-.78,1]],frame:'logo'},
 {eyes:[whole(-1.02,.34),whole(-.6,.2)],glide:1,frame:'last'}
]
export const count=scenes.length,firstLogo=5
// Frame: how much of the page the car may fill, and where its middle goes.
const frames=(tall,low)=>tall?{
 near:[.9,.6,.5,.4],number:[.94,.36,.5,.42],start:[.94,.34,.86,.42],finish:[.94,.34,.14,.42],logo:[.9,.6,.5,.44],last:[.94,.4,.5,.42]
}:low?{
 near:[.7,.7,.7,.56],number:[.52,.5,.71,.45],start:[.42,.4,.9,.47],finish:[.42,.4,.6,.47],logo:[.7,.7,.7,.56],last:[.54,.62,.7,.56]
}:{
 near:[.7,.7,.62,.46],number:[.7,.5,.56,.43],start:[.52,.4,.8,.45],finish:[.52,.4,.3,.45],logo:[.7,.7,.68,.54],last:[.6,.62,.67,.53]
}
// The step, how far through it, and which logo spot is on show.
export function place(t){
 const n=min(count-1,max(0,Math.floor((t-2)/2))),held=clamp(t-2-n*2)
 return {n,held,spot:Math.round(held*(scenes[n].eyes.length-1))}
}
// How firmly the lens sits on one logo: 1 while it rests there, 0 on the way.
export function focus(t){
 const {n,held}=place(t),gone=clamp(t-3-n*2),on=i=>i<count&&scenes[i].frame==='logo'?1:0
 if(gone)return max(on(n)*(1-ease(gone,0,.4)),on(n+1)*ease(gone,.55,.95))
 if(!on(n))return 0
 const x=held*(scenes[n].eyes.length-1)%1
 return max(1-ease(x,.2,.5),ease(x,.55,.85))
}
// The studio light behind the car, scene by scene: low for the airflow, full for the lap.
const moods=[.62,1,.5,.8,1,.7,.7,.7,.7,1]
export function mood(t){
 if(t<=1)return 1
 const {n}=place(t),from=t<2?1:moods[n],to=t<2?moods[0]:moods[min(count-1,n+1)]
 return mix(from,to,ease(t<2?t-1:clamp(t-3-n*2),0,1))
}
// A long strip light that slides over the car's body while each scene holds.
export function lamp(t){
 const {n,held}=place(t)
 return t<2?[0,0]:[mix(1.15,-1.15,held),Math.sin(Math.PI*held)*(scenes[n].frame==='logo'?.45:1)]
}
function pose(n,held,f,near){
 const {eyes,glide,frame,to}=scenes[n],legs=eyes.length-1,i=min(legs-1,Math.floor(held*legs)),x=held*legs-i
 // Glide the whole way, or rest at each spot and never quite stop.
 const k=glide?x:.07*x+.93*ease(x,.24,.86)
 return {eye:travel(eyes[i],eyes[i+1],k,near),frame:to?blend(f[frame],f[to],held):f[frame]}
}
// Move between two poses. Step back on the way when they are far apart.
function travel(a,b,k,near){
 const eye=blend(a,b,k),za=a[2]*(a[6]?near:1),zb=b[2]*(b[6]?near:1)
 eye[2]=za*Math.pow(zb/za,k)
 const far=a[6]&&b[6]?clamp(Math.hypot(a[3]-b[3],a[5]-b[5])*.2-.04,0,.6):0
 eye[2]*=1-far*4*k*(1-k)
 return eye
}
// off: how far the car has driven away at the very end. It runs in time, not with the scroll.
export function shot(t,from,hero,top,tall,off=0){
 const open=[tall?.9:.7,(1-top)*(tall?.61:top>.12?.68:.76),.5,(1+top)/2-(tall?.02:.015)],shut=whole(-.42,.2)
 if(t<=1){
  // A slow turn that never stops half way.
  const a=ease(t,0,.55),b=ease(t,.5,1),mid=[tall?.74:.46,tall?.74:.44,1,0,.8,0,0]
  return {eye:blend(blend(from,mid,a),shut,b),roll:(tall?-.92:-.12)*a*(1-b),frame:blend(hero,open,ease(t,0,.3))}
 }
 const f=frames(tall,top>.12),near=tall?1.25:1
 if(t<2){const to=pose(0,0,f,near),k=ease(t,1,2);return {eye:travel(shut,to.eye.map((v,i)=>i===2?v/near:v),k,near),roll:0,frame:blend(open,to.frame,k)}}
 const {n,held}=place(t),now=pose(n,held,f,near),gone=clamp(t-3-n*2)
 if(n===count-1){
  // The last word: the car drives off, nose first.
  now.frame=now.frame.slice();now.frame[2]-=1.6*off
  return {...now,roll:0}
 }
 if(!gone)return {...now,roll:0}
 const to=pose(n+1,0,f,near),k=ease(gone,.04,.96)
 return {eye:travel(now.eye.map((v,i)=>i===2&&now.eye[6]?v/near:v),to.eye.map((v,i)=>i===2&&to.eye[6]?v/near:v),k,near),roll:0,frame:blend(now.frame,to.frame,k)}
}

// Name, part, point on the part, then [right side?, height, how the line meets it]
// for wide and tall screens. Height is a share of the page below the header. A line always leaves its part at 45 degrees. 'side'
// runs flat to the name, 'end' runs straight up or down to it. null leaves it out.
const names=[
 ['Halo','halo',[-1.5,1.33,.2],[0,.09,'side'],[1,.07,'end']],
 ['Front wing','wing',[-3.2,.24,.6],[0,.49,'side'],[0,.07,'end']],
 ['Wheel','wheelFL',[-2.17,.5,.98],[0,.82,'side'],null],
 ['Rear wing','bladeR',[2.85,1.9,-.8],[1,.09,'end'],[1,.24,'end']],
 ['Gas cartridge','cartridge',[2.6,1.17,.28],[1,.45,'side'],[1,.87,'end']],
 ['Sidepod','podL',[.5,.6,1.07],[1,.82,'side'],[0,.87,'end']]
]
const NS='http://www.w3.org/2000/svg'
export function labels(stage){
 const svg=document.createElementNS(NS,'svg')
 svg.setAttribute('class','leads');svg.setAttribute('aria-hidden','true')
 const list=document.createElement('ul');list.className='names'
 const items=names.map(([text,part,at,wide,tall])=>{
  const li=document.createElement('li'),g=document.createElementNS(NS,'g')
  li.textContent=text
  const line=g.appendChild(document.createElementNS(NS,'path')),dot=g.appendChild(document.createElementNS(NS,'circle'))
  dot.setAttribute('r',2.6)
  svg.appendChild(g);list.appendChild(li)
  return {li,g,line,dot,part:PARTS.indexOf(part),at,wide,tall,spot:wide}
 })
 stage.appendChild(svg);stage.appendChild(list)
 let shown=false
 return {
  size(w,h,head){
   svg.setAttribute('viewBox','0 0 '+w+' '+h)
   for(const n of items){
    const spot=n.spot=h>w?n.tall:n.wide
    n.li.hidden=!spot
    if(!spot)continue
    n.y=head+spot[1]*(h-head)
    n.li.className=spot[0]?'right':'left';n.li.style.top=n.y+'px'
    n.flat=spot[2]==='side'||(w>600&&spot===n.tall&&n===items[0])
    n.width=n.li.offsetWidth;n.edge=n.li.offsetLeft
   }
  },
  // place(part,x,y,z) gives a point on the page, in CSS pixels.
  draw(p,place){
   const live=p>.44&&p<.74
   if(!live&&!shown)return
   shown=live
   items.forEach((n,i)=>{
    const f=live&&n.spot?named(p,i):0
    n.li.style.opacity=clamp(f*2.5-1.5)
    n.g.style.opacity=f>0?1:0
    if(!f)return
    const [x,y]=place(n.part,n.at)
    let X,Y
    if(!n.flat){X=clamp(x,n.edge+10,n.edge+n.width-10);Y=n.y+(y>n.y?12:-12)}
    else{X=n.spot[0]?n.edge-9:n.edge+n.width+9;Y=n.y}
    const dx=X-x,dy=Y-y,rise=min(abs(dx),abs(dy))
    // Grow the line out from the part: the slope first, then the straight run.
    const slope=rise*1.4142,run=max(abs(dx),abs(dy))-rise,drawn=(slope+run)*clamp(f*1.5)
    const a=rise?min(1,drawn/slope):1,b=max(0,drawn-slope)
    const x1=x+sign(dx)*rise*a,y1=y+sign(dy)*rise*a
    n.line.setAttribute('d','M'+x+' '+y+'L'+x1+' '+y1+(abs(dx)>abs(dy)?'H'+(x1+sign(dx)*b):'V'+(y1+sign(dy)*b)))
    n.dot.setAttribute('cx',x);n.dot.setAttribute('cy',y)
   })
  }
 }
}
