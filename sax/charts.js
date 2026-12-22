// Small drawings that move with the scroll. No libraries.
const {max,min,round,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
function fit(canvas){
 const k=min(2,window.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return null
 const W=round(w*k),H=round(h*k)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const c=canvas.getContext('2d')
 c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h)
 return [c,w,h]
}
// A ruler with one line for every unit. It fills as p goes from 0 to 1, and the
// lines next to the moving end stand up.
export function ruler(canvas,lines,p){
 const got=fit(canvas)
 if(!got)return
 const [c,w,h]=got,gap=(w-2)/(lines-1),wide=gap>4?1.5:1,at=p*(lines+3)-2
 for(let i=0;i<lines;i++){
  const on=i<=at,near=p>0&&p<1?exp(-((i-at)*(i-at))/(lines*.12)):0
  const tall=h*(i%10===9||i===lines-1?.52:.32)+h*.46*near
  c.fillStyle=on?'#fff':'rgba(255,255,255,.3)'
  c.fillRect(1+i*gap-wide/2,h-tall,wide,tall)
 }
}
// The timeline of the car coming apart and going back together: one row for each
// part, from the same numbers that move the parts.
export function timeline(canvas,rows,p,dark){
 const got=fit(canvas)
 if(!got)return
 const [c,w,h]=got,step=h/rows.length,ink=dark?'0,0,0':'255,255,255'
 rows.forEach((row,i)=>{
  const y=round(i*step+step/2)-.5
  for(const [a,b] of row){
   const x=a*w,end=b*w,now=clamp(p,a,b)*w
   c.fillStyle='rgba('+ink+',.26)';c.fillRect(x,y,end-x,1)
   if(now>x){c.fillStyle='rgba('+ink+',.95)';c.fillRect(x,y-.5,now-x,2)}
   c.fillStyle='rgba('+ink+','+(p>=a?.95:.4)+')';c.fillRect(x-1.5,y-1,3,3)
   c.fillStyle='rgba('+ink+','+(p>=b?.95:.4)+')';c.fillRect(end-1.5,y-1,3,3)
  }
 })
 c.fillStyle='rgb('+ink+')';c.fillRect(clamp(p)*w-.5,0,1.5,h)
}
// The studio behind the car, painted once. Light, floor and a fine grain in one
// picture cost far less per frame than live gradients, masks and blurs.
function linear(c,w,h,deg,stops){
 const a=deg*Math.PI/180,s=Math.sin(a),o=-Math.cos(a),l=(Math.abs(w*s)+Math.abs(h*o))/2
 const g=c.createLinearGradient(w/2-s*l,h/2-o*l,w/2+s*l,h/2+o*l)
 stops.forEach(([at,colour])=>g.addColorStop(at,colour))
 c.fillStyle=g;c.fillRect(0,0,w,h)
}
// Fades that slow down toward the end leave no visible edge.
const eased=(from,to,rgb='0,0,0')=>Array.from({length:9},(_,i)=>[from+(to-from)*i/8,'rgba('+rgb+','+((1-i/8)*(1-i/8)*(1+i/4)).toFixed(3)+')'])
function glow(c,w,h,x,y,rx,ry,stops){
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
 c.translate(x*w,y*h);c.scale(rx*w,ry*h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 stops.forEach(([at,colour])=>g.addColorStop(at,colour))
 c.fillStyle=g;c.fillRect(-9,-9,18,18);c.restore()
}
export function studio(sky,rush,paper,small){
 const w=sky.clientWidth,h=sky.clientHeight,k=min(small?2:1.5,window.devicePixelRatio||1)
 if(!w||!h)return
 sky.width=round(w*k);sky.height=round(h*k)
 const c=sky.getContext('2d');c.scale(k,k)
 linear(c,w,h,175,[[.02,'#030303'],[.36,'#101010'],[.55,'#393939'],[.78,'#090909'],[1,'#040404']])
 if(small){linear(c,w,h,165,eased(0,1));glow(c,w,h,.65,.56,.86,.22,[[0,'#d2d2d2'],[.36,'#737373'],[.9,'rgba(115,115,115,0)']])}
 else{linear(c,w,h,109,eased(.04,.72));glow(c,w,h,.76,.54,.58,.28,[[0,'#eaeaea'],[.45,'rgba(140,140,140,.53)'],[.91,'rgba(140,140,140,0)']])}
 // The floor, on its own sheet so its top edge can fade in.
 const top=small?.57:.54,floor=document.createElement('canvas'),fh=h*(1-top)
 floor.width=sky.width;floor.height=round(fh*k)
 const f=floor.getContext('2d');f.scale(k,k)
 glow(f,w,fh,.63,0,.69,1,[[0,'#dfdfdf'],[.5,'#787878'],[.96,'#050505']])
 let g=f.createLinearGradient(0,0,0,fh)
 g.addColorStop(0,'rgba(5,5,5,0)');g.addColorStop(.69,'rgba(5,5,5,.65)');g.addColorStop(1,'#050505')
 f.fillStyle=g;f.fillRect(0,0,w,fh)
 g=f.createLinearGradient(0,0,0,fh*.09);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000')
 f.globalCompositeOperation='destination-in';f.fillStyle=g;f.fillRect(0,0,w,fh)
 c.drawImage(floor,0,h*top,w,fh)
 // Grain: breaks up the bands that dark gradients show on a screen.
 const grit=document.createElement('canvas');grit.width=grit.height=192
 const n=grit.getContext('2d'),dust=n.createImageData(192,192)
 let seed=71825
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<dust.data.length;i+=4){dust.data[i]=dust.data[i+1]=dust.data[i+2]=random()>.5?255:0;dust.data[i+3]=random()*15}
 n.putImageData(dust,0,0)
 c.setTransform(1,0,0,1,0,0);c.fillStyle=c.createPattern(grit,'repeat');c.fillRect(0,0,sky.width,sky.height)
 // The last strip melts into the page colour, so the next section has no edge.
 const foot=c.createLinearGradient(0,sky.height*.8,0,sky.height)
 foot.addColorStop(0,'rgba(7,7,7,0)');foot.addColorStop(.92,'#070707');foot.addColorStop(1,'#070707')
 c.fillStyle=foot;c.fillRect(0,sky.height*.8,sky.width,sky.height)
 // Silver paper for the drawing.
 paper.width=round(w/2);paper.height=round(h/2)
 const s=paper.getContext('2d');s.fillStyle='#ced2d7';s.fillRect(0,0,paper.width,paper.height)
 glow(s,paper.width,paper.height,.5,.46,.85,.8,[[0,'#fff'],[.22,'#fafbfb'],[.48,'#f0f1f3'],[.74,'#e0e2e6'],[1,'#ced2d7']])
 // Light streaks, also painted once.
 const sw=rush.clientWidth,sh=rush.clientHeight
 rush.width=round(sw*k);rush.height=round(sh*k)
 const r=rush.getContext('2d');r.scale(k,k)
 seed=71825
 for(let i=0;i<(small?18:36);i++){
  const d=random()**2*(random()>.45?1:-1),soft=i%7===0,y=(.5+d*.42)*sh,long=(.29+random()*.72)*sw
  const strong=(.25+random()*.62)*(1-Math.abs(d)*.77),thick=soft?26:1+random()
  r.save();r.globalAlpha=strong*(soft?.34:1);r.translate(sw-long,y);r.scale(long,thick)
  if(soft){
   for(let j=0;j<13;j++){const e=(j+.5)/13;r.globalAlpha=strong*.34*Math.sin(e*Math.PI)**2;bar(r,j/13,1/13)}
  }else bar(r,0,1)
  r.restore()
 }
 g=r.createLinearGradient(0,0,sw,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.2,'rgba(0,0,0,.2)');g.addColorStop(.81,'#000')
 r.globalCompositeOperation='destination-in';r.fillStyle=g;r.fillRect(0,0,sw,sh)
}
function bar(c,y,h){
 const g=c.createLinearGradient(0,0,1,0)
 g.addColorStop(0,'rgba(238,238,238,0)');g.addColorStop(.53,'rgba(238,238,238,.31)');g.addColorStop(.83,'#fff');g.addColorStop(1,'#bdbdbd')
 c.fillStyle=g;c.fillRect(0,y,1,h)
}
