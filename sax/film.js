// The team part of the ride: the same camera, now flying over the team's real
// pictures. The car drives off, its light goes out behind it, and the lights come up
// on the first picture. It glides over each one, and whips from one to the next.
import {ease} from './unfold.js?v=45'
const {max,min,round,floor,sqrt}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,k)=>a+(b-a)*k
// Every shot: the points it moves through on its picture, as [x, y, height of
// the view in picture pixels] for wide screens, then [x, y, width] for upright ones.
const shots=[
 {name:'mat',wide:[[1140,590,1080],[1115,600,1010]],tall:[[1010,590,1330],[1010,600,1100]]},
 {name:'wing',wide:[[560,560,640],[1130,640,1130]],tall:[[520,520,760],[1140,600,1560]]},
 {name:'top',silver:1,wide:[[735,1130,960],[750,800,1560],[725,800,980]],tall:[[750,1130,1080],[750,960,1500],[750,800,960]]}
]
const WHIP=640,LIGHTS=1150,EARLY=1.1
const vertex='attribute vec2 at;varying vec2 p;void main(){p=vec2(at.x*.5+.5,.5-at.y*.5);gl_Position=vec4(at,0.,1.);}'
const pixel=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 p;
uniform sampler2D left,right;
uniform vec4 leftNow,leftWas,rightNow,rightWas;
uniform vec2 silver,there,size;
uniform float slide,sweep,tall,steps,dawn;
float s(float a,float b,float x){return smoothstep(a,b,x);}
vec4 shot(sampler2D pic,vec4 was,vec4 now,float back,float metal,vec2 at){
 vec4 v=mix(now,was,back);
 vec2 u=v.xy+at*v.zw;
 vec3 c=texture2D(pic,u).rgb;
 vec2 d=(at-vec2(mix(.7,.5,tall),mix(.46,.36,tall)))*vec2(mix(.8,.62,tall),1.);
 float glow=1.-s(0.,.85,length(d));
 // Behind the words the picture gives way to plain black or plain silver.
 float words=mix(1.-s(.2,.58,at.x),s(.5,.7,at.y),tall);
 float head=(1.-s(mix(.1,.19,tall),mix(.27,.31,tall),at.y))*mix(1.-s(.3,.75,at.x),1.,tall);
 float cover=1.-(1.-words*.97)*(1.-head*mix(.8,.97,tall));
 if(metal>.5){
  // The foot is plain silver, so the page below carries on without a line.
  cover=max(cover,s(.76,.97,at.y));
  float light=mix(1.,.86+.3*glow,1.-s(.72,1.,at.y));
  light+=.028*sin((at.x*.8+at.y*.45)*7.)*(1.-s(.6,1.,at.y));
  return vec4(mix(c,vec3(.808,.82,.844),cover)*light,1.);
 }
 vec2 edge=min(u,1.-u);
 float inside=mix(1.,s(0.,.12,edge.y),tall);
 c*=inside*(.6+.55*glow);
 return vec4(mix(c,vec3(.024),cover),1.);
}
float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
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
  if(x<1.)sum+=there.x>.5?shot(left,leftWas,leftNow,j,silver.x,vec2(x,y)):vec4(0.);
  else sum+=there.y>.5?shot(right,rightWas,rightNow,j,silver.y,vec2(x-1.,y)):vec4(0.);
 }
 sum/=steps;
 if(dawn<1.){
  // From the right, after the car: first the old light goes, then the new one comes.
  float q=dawn*1.9-(1.-p.x)*.9,dark=s(0.,.5,q);
  sum=vec4(mix(vec3(.024),sum.rgb,s(.35,1.,q))*dark,dark);
 }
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
 const u={};for(const n of ['left','right','leftNow','leftWas','rightNow','rightWas','silver','there','size','slide','sweep','tall','steps','dawn'])u[n]=gl.getUniformLocation(it,n)
 return u
}
// first: the scroll number at which the first of these scenes fills the screen.
export function film(stage,first){
 const canvas=document.createElement('canvas');canvas.className='film';canvas.setAttribute('aria-hidden','true')
 stage.appendChild(canvas)
 const pics=shots.map(s=>document.querySelector('[data-shot='+s.name+'] img'))
 let gl=null,u=null,ctx=null,asked=false,textures=[]
 function ask(){
  if(asked)return
  asked=true
  pics.forEach((img,i)=>{
   img.loading='eager'
   const ready=()=>{textures[i]=gl?upload(img):img;api.dirty=true;api.wake()}
   // If a picture cannot load, plain black or silver stands in for it.
   const lost=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=2;x.fillStyle=shots[i].silver?'#ced1d7':'#0a0a0a';x.fillRect(0,0,2,2);textures[i]=gl?upload(c):c;api.dirty=true;api.wake()}
   if(img.complete&&img.naturalWidth)ready();else{img.addEventListener('load',ready);img.addEventListener('error',lost)}
  })
 }
 function start(){
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false})}catch(e){gl=null}
  if(gl){try{u=program(gl)}catch(e){gl=null}}
  if(gl)canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
  if(gl)canvas.addEventListener('webglcontextrestored',()=>{u=program(gl);textures=pics.map(img=>img.naturalWidth?upload(img):undefined);api.dirty=true;api.wake()})
  if(!gl)ctx=canvas.getContext('2d')
  started=true
 }
 let started=false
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
  let l=mix(a[0],b[0],k)-vw*(tall?.5:.69),o=mix(a[1],b[1],k)-vh*(tall?.4:.54)
  if(!s.silver)l=clamp(l,0,iw-vw)
  if(!s.silver&&!tall)o=clamp(o,0,ih-vh)
  if(s.silver)o=max(0,o)
  return [l/iw,o/ih,vw/iw,vh/ih]
 }
 // -1 is the 3D car. at runs from one shot to the next.
 let from=-1,to=-1,k=1,was=0,lastT=0,wide=0,high=0
 const wanted=t=>t<first-EARLY?-1:clamp(floor((t-first+.5)/2),0,shots.length-1)
 const api={
  dirty:true,wake(){},
  shot:-1, // the picture that has landed, so its words can come up
  covers:false,share:0,
  gone:0, // how far the 3D car has driven off
  // Returns true while something still moves.
  step(t,now,jump,weak){
   if(t>.2)ask()
   const want=wanted(t)
   if(want<0&&to<0&&k===1){api.share=api.gone=0;if(api.covers||canvas.style.display==='block'){api.covers=false;api.shot=-1;canvas.style.display='none'};lastT=t;return false}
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
   const moved=t!==lastT,going=k<1||speed>0
   api.shot=k===1&&textures[to]?to:-1;api.covers=k===1&&to>=0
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
  if(ctx){flat(l,r,L,R,slide,t,cw,ch,w,h,dawn,back);return}
  const sweep=weak||lights?0:min(.42,speed*85)*(ahead?1:-1),pan=moving&&!weak
  gl.viewport(0,0,cw,ch)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,L||R||null);gl.uniform1i(u.left,0)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R||L||null);gl.uniform1i(u.right,1);gl.activeTexture(gl.TEXTURE0)
  const none=[0,0,1,1]
  gl.uniform4fv(u.leftNow,L?view(l,t,w,h,back):none);gl.uniform4fv(u.leftWas,L?view(l,before,w,h,back):none)
  gl.uniform4fv(u.rightNow,R?view(r,t,w,h):none);gl.uniform4fv(u.rightWas,R?view(r,before,w,h):none)
  gl.uniform2f(u.silver,L&&shots[l].silver?1:0,R&&shots[r].silver?1:0)
  gl.uniform2f(u.there,L?1:0,R?1:0);gl.uniform2f(u.size,cw,ch)
  gl.uniform1f(u.slide,slide);gl.uniform1f(u.sweep,sweep);gl.uniform1f(u.tall,h>w?1:0);gl.uniform1f(u.dawn,dawn)
  gl.uniform1f(u.steps,sweep?16:pan?8:4)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 // Without the graphics chip: the same moves as plain pictures, no blur.
 function flat(l,r,L,R,slide,t,cw,ch,w,h,dawn,back){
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
   ctx.restore()
  }
 }
 return api
}
