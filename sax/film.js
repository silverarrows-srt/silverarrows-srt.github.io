// The team part of the ride: the same camera, now flying over the team's real
// pictures. The car drives off, its light goes out behind it, and the lights come up
// on the first picture. It glides over each one, and whips from one to the next.
// The season dates sit on a plate of glass that is drawn here too, so it really bends
// the picture under it, in every browser. The team's words have no plate: the picture
// just gets darker behind them.
import {ease} from './unfold.js?v=47'
const {max,min,round,floor,sqrt}=Math
const kind=i=>shots[i].silver?1:shots[i].busy?.25:0
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,k)=>a+(b-a)*k
// Every shot: the points it moves through on its picture, as [x, y, height of
// the view in picture pixels] for wide screens, then [x, y, width] for upright ones.
// The wing keeps Colossum and Tempest whole from its first frame to its last.
// busy: there are logos where the words go, so the picture steps back further there.
const shots=[
 {name:'mat',wide:[[1140,590,1080],[1115,600,1010]],tall:[[1010,590,1330],[1010,600,1100]]},
 {name:'wing',busy:1,wide:[[1010,600,860],[1130,640,1130]],tall:[[1033,610,1110],[1113,600,1270]]},
 {name:'top',silver:1,wide:[[735,1130,960],[750,800,1560],[725,800,980]],tall:[[750,1130,1080],[750,960,1500],[750,800,960]]}
]
const WHIP=640,LIGHTS=1150,EARLY=1.1
// The season starts in the dark. RISE is how long its lights take to come up.
const RISE=1500,FALL=420
const vertex='attribute vec2 at;varying vec2 p;void main(){p=vec2(at.x*.5+.5,.5-at.y*.5);gl_Position=vec4(at,0.,1.);}'
const pixel=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 p;
uniform sampler2D left,right,leftSoft,rightSoft;
uniform vec4 leftNow,leftWas,rightNow,rightWas;
uniform vec2 silver,there,size;
uniform vec4 plate,glass;
uniform float slide,sweep,tall,steps,dawn,lit;
float s(float a,float b,float x){return smoothstep(a,b,x);}
vec4 shot(sampler2D pic,sampler2D soft,vec4 was,vec4 now,float back,float metal,vec2 at){
 vec4 v=mix(now,was,back);
 vec2 u=v.xy+at*v.zw;
 vec3 c=texture2D(pic,u).rgb;
 // An upright screen is taller than the picture. A soft reflection of it fills the rest.
 vec2 fold=vec2(u.x,1.-abs(mod(u.y,2.)-1.));
 vec2 d=(at-vec2(mix(.7,.5,tall),mix(.46,.36,tall)))*vec2(mix(.8,.62,tall),1.);
 float glow=1.-s(0.,.85,length(d));
 // Behind the words the picture gives way to plain black or plain silver.
 float words=mix(1.-s(.2,.58,at.x),s(.5,.7,at.y),tall);
 float head=(1.-s(mix(.1,.19,tall),mix(.27,.31,tall),at.y))*mix(1.-s(.3,.75,at.x),1.,tall);
 if(metal>.5){
  float cover=1.-(1.-words*.97)*(1.-head*mix(.8,.97,tall));
  // The foot is plain silver, so the page below carries on without a line.
  cover=max(cover,s(.76,.97,at.y));
  // Brushed metal: bands of light and dark, darker toward the corners.
  float a=at.x*.9+at.y*.42,up=1.-s(.55,.97,at.y);
  float light=mix(1.,.75+.41*glow+.05*sin(a*6.3+.4)+.03*sin(a*14.7+2.),up);
  vec3 day=mix(c,vec3(.808,.82,.844),cover)*light;
  // The lights come up from the right, a bright edge first.
  float q=lit*2.1-(1.-at.x)*1.1,on=s(0.,1.,q);
  return vec4(day*(mix(.085,1.,on*on)+.16*exp(-pow((q-.62)*4.2,2.))),1.);
 }
 vec2 edge=min(u,1.-u);
 if(tall>.5)c=mix(texture2D(soft,fold).rgb*1.15,c,s(0.,.12,edge.y));
 c*=.74+.7*glow;
 float cover=1.-(1.-words*mix(mix(.8,.95,metal*4.),mix(.5,.4,metal*4.),tall))*(1.-head*mix(.8,.92,tall));
 return vec4(mix(c,vec3(.024),cover),1.);
}
float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
// What lies under the glass: glass.w says on which side of the cut.
vec3 under(vec2 at,float frost){
 if(glass.w<.5)return mix(shot(left,leftSoft,leftNow,leftNow,0.,silver.x,at).rgb,shot(leftSoft,leftSoft,leftNow,leftNow,0.,silver.x,at).rgb,frost);
 return mix(shot(right,rightSoft,rightNow,rightNow,0.,silver.y,at).rgb,shot(rightSoft,rightSoft,rightNow,rightNow,0.,silver.y,at).rgb,frost);
}
// glass: how far it is there, corner, width of the curved edge, side.
vec3 lay(vec3 base,float unit){
 vec2 px=p*size,room=plate.zw*.5,off=px-plate.xy-room,q=abs(off)-room+glass.y;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-glass.y;
 float bright=step(.5,glass.w<.5?silver.x:silver.y);
 // A soft shadow lifts it off the picture.
 base*=1.-mix(.4,.16,bright)*glass.x*(1.-s(0.,34.*unit,d))*s(-2.*unit,2.*unit,d);
 if(d>unit)return base;
 vec2 n=(q.x>0.&&q.y>0.?normalize(q+.0001):q.x>q.y?vec2(1.,0.):vec2(0.,1.))*vec2(off.x<0.?-1.:1.,off.y<0.?-1.:1.);
 // The edge is round, like a drop of water: it pulls in light from further inside.
 float t=clamp(-d/glass.z,0.,1.),b=1.-sqrt(max(0.,1.-(1.-t)*(1.-t)));
 vec3 c=under((px-n*b*glass.z*1.7)/size,s(.05,.8,t));
 c=mix(mix(c*1.25,vec3(.05),.3)+.055,mix(c,vec3(.97),.42),bright);
 float e=dot(n,vec2(-.55,-.835)),shine=e>0.?e*e:.5*e*e;
 float rim=1.-s(.5*unit,1.9*unit,-d);
 c+=rim*mix(.1+.62*shine,.05+.5*shine,bright)+b*shine*.16;
 return mix(base,c,glass.x*(1.-s(-unit,unit,d)));
}
void main(){
 vec2 q=floor(p*size);
 float dust=grain(q);
 vec4 sum=vec4(0.);
 for(int i=0;i<16;i++){
  if(float(i)>=steps)break;
  float j=steps<1.5?0.:(float(i)+dust)/steps;
  float n=float(i);
  vec2 near=(vec2(mod(n,2.),mod(floor(n*.5),2.))-.5)*.5/size;
  float x=p.x+near.x+slide+(j-.5)*sweep,y=p.y+near.y;
  if(x<1.)sum+=there.x>.5?shot(left,leftSoft,leftWas,leftNow,j,silver.x,vec2(x,y)):vec4(0.);
  else sum+=there.y>.5?shot(right,rightSoft,rightWas,rightNow,j,silver.y,vec2(x-1.,y)):vec4(0.);
 }
 sum/=steps;
 if(dawn<1.){
  // From the right, after the car: first the old light goes, then the new one comes.
  float q=dawn*1.9-(1.-p.x)*.9,dark=s(0.,.5,q);
  sum=vec4(mix(vec3(.024),sum.rgb,s(.35,1.,q))*dark,dark);
 }
 if(glass.x>.001)sum.rgb=lay(sum.rgb,glass.z/22.);
 gl_FragColor=vec4(sum.rgb+(dust-.5)*.018*sum.a,sum.a);
}`
function program(gl){
 const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const it=gl.createProgram()
 gl.attachShader(it,make(gl.VERTEX_SHADER,vertex));gl.attachShader(it,make(gl.FRAGMENT_SHADER,pixel))
 gl.linkProgram(it);if(!gl.getProgramParameter(it,gl.LINK_STATUS))throw Error('film')
 gl.useProgram(it)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const at=gl.getAttribLocation(it,'at');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0)
 const u={};for(const n of ['left','right','leftNow','leftWas','rightNow','rightWas','silver','there','size','slide','sweep','tall','steps','dawn','lit','leftSoft','rightSoft','plate','glass'])u[n]=gl.getUniformLocation(it,n)
 return u
}
// first: the scroll number at which the first of these scenes fills the screen.
export function film(stage,first){
 const canvas=document.createElement('canvas');canvas.className='film';canvas.setAttribute('aria-hidden','true')
 stage.appendChild(canvas)
 const pics=shots.map(s=>document.querySelector('[data-shot='+s.name+'] img'))
 let gl=null,u=null,ctx=null,asked=false,textures=[],softs=[]
 function ask(){
  if(asked)return
  asked=true
  pics.forEach((img,i)=>{
   img.loading='eager'
   const ready=()=>{keep(i,img);api.dirty=true;api.wake()}
   // If a picture cannot load, plain black or silver stands in for it.
   const lost=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=2;x.fillStyle=shots[i].silver?'#ced1d7':'#0a0a0a';x.fillRect(0,0,2,2);keep(i,c);api.dirty=true;api.wake()}
   if(img.complete&&img.naturalWidth)ready();else{img.addEventListener('load',ready);img.addEventListener('error',lost)}
  })
 }
 function start(){
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false})}catch(e){gl=null}
  if(gl){try{u=program(gl)}catch(e){gl=null}}
  if(gl)canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
  if(gl)canvas.addEventListener('webglcontextrestored',()=>{u=program(gl);pics.forEach((img,i)=>{if(img.naturalWidth)keep(i,img)});api.dirty=true;api.wake()})
  if(!gl)ctx=canvas.getContext('2d')
  started=true
 }
 let started=false
 function keep(i,img){
  if(gl)softs[i]=upload(frost(img))
  textures[i]=gl?upload(img):img
 }
 // A small, blurred copy. The chip stretches it back up, which costs next to nothing.
 function frost(img){
  const w=128,h=72,c=document.createElement('canvas'),x=c.getContext('2d')
  c.width=512;c.height=288;x.drawImage(img,0,0,512,288)
  const o=document.createElement('canvas'),y=o.getContext('2d');o.width=w;o.height=h;y.drawImage(c,0,0,w,h)
  const image=y.getImageData(0,0,w,h),d=image.data
  let a=Float32Array.from(d),b=new Float32Array(d.length)
  for(let pass=0;pass<6;pass++){
   const across=pass%2
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)for(let n=0;n<3;n++){
    let sum=0
    for(let e=-2;e<=2;e++){const X=across?clamp(i+e,0,w-1):i,Y=across?j:clamp(j+e,0,h-1);sum+=a[(Y*w+X)*4+n]}
    b[(j*w+i)*4+n]=sum/5
   }
   [a,b]=[b,a]
  }
  for(let i=0;i<d.length;i++)d[i]=i%4===3?255:a[i]
  y.putImageData(image,0,0)
  return o
 }
 function upload(img){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  return t
 }
 // The part of picture i that fills the screen, as left, top, width, height from 0 to 1.
 function view(i,t,w,h,back=1){
  const s=shots[i],tall=h>w,eyes=tall?s.tall:s.wide,img=pics[i],iw=img.naturalWidth||2,ih=img.naturalHeight||2
  const from=first+i*2-(i?.5:EARLY),legs=eyes.length-1
  // Two points: one long glide. Three: rest at each on the way.
  const go=legs<2?clamp((t-from)/(i?2:1.5+EARLY)):clamp(t-first-i*2)*legs,n=min(legs-1,floor(go)),x=go-n
  const k=legs<2?x:.05*x+.95*ease(x,.2,.84)
  const a=eyes[n],b=eyes[n+1],zoom=a[2]*Math.pow(b[2]/a[2],k)*back
  let vw=tall?zoom:zoom*w/h,vh=vw*h/w
  if(!s.silver&&vw>iw){vh*=iw/vw;vw=iw}
  if(!s.silver&&!tall&&vh>ih){vw*=ih/vh;vh=ih}
  let l=mix(a[0],b[0],k)-vw*(tall?.5:.69),o=mix(a[1],b[1],k)-vh*(tall?s.silver?.4:.45:.54)
  if(!s.silver)l=clamp(l,0,iw-vw)
  if(!s.silver&&!tall)o=clamp(o,0,ih-vh)
  if(s.silver)o=max(0,o)
  return [l/iw,o/ih,vw/iw,vh/ih]
 }
 // -1 is the 3D car. at runs from one shot to the next.
 let from=-1,to=-1,k=1,was=0,lastT=0,wide=0,high=0,tick=0
 // The glass: what it carries, on which picture, and how far it has come up.
 let words=null,held=null,on=-1,clear=0
 const wanted=t=>t<first-EARLY?-1:clamp(floor((t-first+.5)/2),0,shots.length-1)
 const api={
  dirty:true,wake(){},
  shot:-1, // the picture that has landed, so its words can come up
  covers:false,share:0,
  gone:0, // how far the 3D car has driven off
  lit:0, // how far the season's lights are up
  // Put the glass under these words, or take it away.
  hold(el){if(el!==words){words=el;api.dirty=true;api.wake()}},
  // Returns true while something still moves.
  step(t,now,jump,weak){
   if(t>.2)ask()
   const want=wanted(t)
   if(want<0&&to<0&&k===1){api.share=api.gone=0;if(api.covers||canvas.style.display==='block'){api.covers=false;api.shot=-1;canvas.style.display='none'};lastT=t;api.lit=clear=0;return false}
   if(!started){start();if(asked){asked=false;ask()}}
   if(k===1&&want!==to){from=to;to=want;k=0;was=now;api.dirty=true}
   if(jump&&want!==-2){from=to=want;k=1;api.dirty=true}
   const w=stage.clientWidth,h=stage.clientHeight
   let speed=0
   if(k<1){
    const gap=min(50,max(8,now-was)),old=ease(k,0,1)
    k=min(1,k+gap/(from<0||to<0?LIGHTS:WHIP));was=now
    speed=(ease(k,0,1)-old)/gap
   }
   const dt=min(50,max(8,now-tick));tick=now
   // The camera lands in the dark, then the lights come up. A jump finds them on.
   const bright=to>=0&&!!shots[to].silver,late=t>first+4.72
   if(jump)api.lit=bright?1:0
   else if(!bright)api.lit=max(0,api.lit-dt/FALL)
   else if(k>.75&&textures[to])api.lit=min(1,api.lit+dt/(late?RISE/4:RISE))
   if(words&&k===1&&(held!==words||on!==to)&&!clear){held=words;on=to}
   const up=words&&words===held&&k===1?1:0
   clear=jump?up:up?min(1,clear+dt/380):max(0,clear-dt/150)
   const moved=t!==lastT,going=k<1||speed>0||clear!==up||!!words&&words!==held||bright&&api.lit<1&&!!textures[to]||!bright&&api.lit>0
   api.shot=k===1&&textures[to]&&(!bright||api.lit>.8)?to:-1;api.covers=k===1&&to>=0
   api.share=to<0?1-k:from<0?k:1
   api.gone=Math.pow(clamp(api.share/.6),2)
   if(!going&&!moved&&!api.dirty&&w===wide&&h===high)return false
   wide=w;high=h
   draw(t,mix(t,lastT,.9),w,h,ease(k,0,1),speed,going||moved,weak)
   lastT=t;api.dirty=false
   return going||moved
  }
 }
 function draw(t,before,w,h,done,speed,moving,weak){
  if(to<0&&done===1){canvas.style.display='none';return}
  canvas.style.display='block'
  const d=min(window.devicePixelRatio||1,sqrt((moving?1900000:4600000)/(w*h))),cw=round(w*d),ch=round(h*d)
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  // Forward, the next shot waits on the right. Going back, on the left.
  const lights=k<1&&(from<0||to<0),dawn=lights?api.share:1,back=1+.07*Math.pow(1-dawn,2)
  const ahead=to>from||from===to,l=lights?max(from,to):ahead?from:to,r=lights?l:ahead?to:from,slide=lights?0:ahead?done:1-done
  const L=l>=0&&textures[l],R=r>=0&&textures[r]
  if(ctx){flat(l,r,L,R,slide,t,cw,ch,w,h,dawn,back,d);return}
  const sweep=weak||lights?0:min(.42,speed*85)*(ahead?1:-1),pan=moving&&!weak
  gl.viewport(0,0,cw,ch)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,L||R||null);gl.uniform1i(u.left,0)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R||L||null);gl.uniform1i(u.right,1);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,L&&softs[l]||R&&softs[r]||null);gl.uniform1i(u.leftSoft,2)
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,R&&softs[r]||L&&softs[l]||null);gl.uniform1i(u.rightSoft,3);gl.activeTexture(gl.TEXTURE0)
  const none=[0,0,1,1]
  gl.uniform4fv(u.leftNow,L?view(l,t,w,h,back):none);gl.uniform4fv(u.leftWas,L?view(l,before,w,h,back):none)
  gl.uniform4fv(u.rightNow,R?view(r,t,w,h):none);gl.uniform4fv(u.rightWas,R?view(r,before,w,h):none)
  gl.uniform2f(u.silver,L?kind(l):0,R?kind(r):0)
  gl.uniform2f(u.there,L?1:0,R?1:0);gl.uniform2f(u.size,cw,ch)
  gl.uniform1f(u.slide,slide);gl.uniform1f(u.sweep,sweep);gl.uniform1f(u.tall,h>w?1:0);gl.uniform1f(u.dawn,dawn);gl.uniform1f(u.lit,api.lit)
  const plate=glass(w,h,d)
  if(plate)gl.uniform4f(u.plate,...plate.at)
  gl.uniform4f(u.glass,plate&&(on===l||on===r)?ease(clear,0,1):0,plate?plate.corner:0,22*d,on===r&&slide>0?1:0)
  gl.uniform1f(u.steps,sweep?16:pan?8:4)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 // The words' own box, with some room around it, in picture pixels.
 function glass(w,h,d){
  if(!held||!clear)return null
  const box=held.getBoundingClientRect(),room=stage.getBoundingClientRect(),x=h>w?14:24,y=h>w?16:22
  if(!box.width)return null
  return {at:[box.left-room.left-x,box.top-room.top-y,box.width+2*x,box.height+2*y].map(v=>v*d),corner:(h>w?20:24)*d}
 }
 // Without the graphics chip: the same moves as plain pictures, no blur.
 function flat(l,r,L,R,slide,t,cw,ch,w,h,dawn,back,d){
  ctx.clearRect(0,0,cw,ch)
  if(dawn<1){ctx.fillStyle='rgba(6,6,6,'+ease(dawn,.1,.6).toFixed(3)+')';ctx.fillRect(0,0,cw,ch)}
  for(const [i,img,x] of [[l,L,-slide*cw],[r,R,(1-slide)*cw]]){
   if(!img||x>=cw||x<=-cw)continue
   const v=view(i,t,w,h,back),s=shots[i],base=s.silver?'206,209,215':'6,6,6',tall=h>w
   ctx.save();ctx.globalAlpha=ease(dawn,.4,1);ctx.translate(round(x),0);ctx.beginPath();ctx.rect(0,0,cw,ch);ctx.clip()
   ctx.fillStyle='rgb('+base+')';ctx.fillRect(0,0,cw,ch)
   ctx.drawImage(img,-v[0]/v[2]*cw,-v[1]/v[3]*ch,cw/v[2],ch/v[3])
   const veil=(x0,y0,x1,y1,a)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);for(let j=0;j<9;j++){const q=j/8;g.addColorStop(q,'rgba('+base+','+(a*(1-q*q*(3-2*q))).toFixed(3)+')')}ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch)}
   if(tall){veil(0,ch*.7,0,ch*.5,.97);veil(0,ch*.1,0,ch*.31,.93)}else veil(cw*.2,0,cw*.58,0,.97)
   if(s.silver)veil(0,ch*.97,0,ch*.76,1)
   if(s.silver&&api.lit<1){ctx.fillStyle='rgba(9,9,10,'+(.92*(1-ease(api.lit,0,1))).toFixed(3)+')';ctx.fillRect(0,0,cw,ch)}
   ctx.restore()
  }
  const plate=glass(w,h,d)
  if(plate){
   const [x,y,a,b]=plate.at,c=plate.corner,light=shots[on].silver
   ctx.save();ctx.globalAlpha=ease(clear,0,1);ctx.beginPath();ctx.moveTo(x+c,y);ctx.arcTo(x+a,y,x+a,y+b,c);ctx.arcTo(x+a,y+b,x,y+b,c);ctx.arcTo(x,y+b,x,y,c);ctx.arcTo(x,y,x+a,y,c);ctx.closePath()
   ctx.fillStyle=light?'rgba(255,255,255,.4)':'rgba(40,42,46,.72)';ctx.fill()
   const g=ctx.createLinearGradient(x,y,x+a*.4,y+b);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,.4)')
   ctx.strokeStyle=g;ctx.lineWidth=1.3*d;ctx.stroke();ctx.restore()
  }
 }
 return api
}
