// The scroll story. One number, 0 to 1, drives everything:
// the car opens up, turns into a drawing, names its parts, then closes again.
import {PARTS} from './model.js?v=39'
const {max,min,abs,sign}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t
const ease=(p,a,b)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)}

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
export const paper=p=>ease(p,.36,.47)
export const inked=p=>ease(p,.36,.47)*(1-ease(p,.84,.94))
export const named=(p,i)=>ease(p,.47+i*.012,.54+i*.012)*(1-ease(p,.70,.75))
// A slow turn that never stops half way: yaw, height, tilt of the frame.
export function camera(p,from,tall){
 const a=ease(p,0,.52),b=ease(p,.46,1)
 const mid=tall?[.74,.74,-.92]:[.46,.44,-.12],end=[-.5,.24,0]
 const v=[0,1,2].map(i=>mix(mix(i<2?from[i]:0,mid[i],a),end[i],b))
 return {eye:[v[0],v[1],mix(from[2],1,a),mix(from[3],0,a),mix(from[4],.8,a),mix(from[5],0,a),mix(from[6]||0,0,a)],roll:v[2]}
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
