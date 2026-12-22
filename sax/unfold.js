// The scroll story. One number drives everything. From 0 to 1 the car opens up,
// turns into a drawing, names its parts and closes again. 2 is the numbers.
// 3 to 6 are the partners, each at their own logo on the car.
import {PARTS} from './model.js?v=40'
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
export const shift=new Float32Array(PARTS.length*3)
export function open(p){
 PARTS.forEach((name,i)=>{
  if(!moves[name])return
  const [to,at]=moves[name]
  // Last out is first home, so the cover always closes over the cartridge.
  const f=ease(p,at,at+.2)*(1-ease(p,1.02-at-.2,1.02-at))
  for(let k=0;k<3;k++)shift[i*3+k]=to[k]*f
 })
}
export const loose=p=>ease(p,.07,.2)*(1-ease(p,.84,.97))
export const paper=p=>ease(p,.36,.47)*(1-ease(p,.8,.92))
export const inked=paper
export const named=(p,i)=>ease(p,.47+i*.012,.54+i*.012)*(1-ease(p,.70,.75))
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))
// Camera: turn, height, zoom, the point it looks at, and 1 for a fixed lens.
const side=[-.1,.09,1,0,.72,0,0]
const logos=[[-.21,1.04,2.2,-.09,.93,.59,1],[-1.35,1.04,3.3,-3.035,.265,-.42,1],[-1.79,1.04,3.3,-3.035,.265,.42,1],[-1.46,1.18,3.4,-3.318,.212,.42,1]]
// Frame: how much of the page the car may fill, and where its middle goes.
export function shot(t,from,hero,top,tall){
 const open=[tall?.9:.7,(1-top)*(tall?.61:.8),.5,(1+top)/2-(tall?.02:0)]
 if(t<=1){
  // A slow turn that never stops half way.
  const a=ease(t,0,.52),b=ease(t,.46,1),mid=[tall?.74:.46,tall?.74:.44,1,0,.8,0,0]
  return {eye:blend(blend(from,mid,a),[-.42,.2,1,0,.72,0,0],b),roll:(tall?-.92:-.12)*a*(1-b),frame:blend(hero,open,ease(t,0,.3))}
 }
 const numbers=tall?[.94,.3,.5,.44]:[.74,.4,.5,.5],logo=tall?[.9,.6,.5,.41]:[.7,.7,.68,.54]
 const near=tall?1.3:1
 const eyes=[[-.42,.2,1,0,.72,0,0],side,...logos.map(l=>l.map((v,i)=>i===2?v*near:v))],frames=[open,numbers,logo,logo,logo,logo]
 const i=min(eyes.length-2,Math.floor(t)-1),f=ease(t-1-i,i?.2:0,.8),a=eyes[i],b=eyes[i+1],eye=blend(a,b,f)
 // Step back on the way when the next logo is far from the last.
 const far=clamp(Math.hypot(a[3]-b[3],a[5]-b[5])*.4-.1,0,.5)
 if(i>1)eye[2]*=1-far*4*f*(1-f)
 return {eye,roll:0,frame:blend(frames[i],frames[i+1],f)}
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
   const live=p>.46&&p<.76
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
