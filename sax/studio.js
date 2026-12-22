import {createRenderer,softwareRenderer} from './orbit.js'

const $=s=>document.querySelector(s)
const stage=$('.studio'),canvas=$('#motor'),parts=$('.parts-nav')
const explore=$('#explore'),inspect=$('#inspect'),wind=$('#wind')
const cameras=[...stage.querySelectorAll('[data-cam]')]
const labels=[...document.querySelectorAll('[data-feature]')]
const features=['aero','wheel','pod','foil','hoop','gas']
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const {PI,min,max,hypot}=Math
const clamp=(x,l,h)=>min(h,max(x,l))
// Yaw, elevation, magnification and centre of interest.
const views={
 launch:[-.715,.268,1,0,.72,0],side:[0,.027,1,0,.73,0],front:[-PI/2,.127,1,0,.77,0],top:[0,PI/2,1,0,.65,0],rear:[PI-.993,.363,1,0,.76,0],
 aero:[-1.19,.605,2.84,-3.121,.26,.037],wheel:[-.31,.18,3.36,-2.17,.506,.777],pod:[-.184,.385,2.32,-.197,.55,.877],foil:[2.06,.451,2.01,2.78,1.40,.028],
 hoop:[-.78,.63,2.55,-.84,1.18,.03],gas:[2.18,.29,3.75,3.30,1.17,0],
}
let pose=views.launch.slice(),transition=null,drag=null,air=false,raf=0
let draw=null,returnTo=null,scroll=0,part=0,loading=false,failed=false
function schedule(){
 if(!stage.hidden&&!document.hidden&&draw&&!raf&&!reduced.matches)raf=requestAnimationFrame(frame)
}
function frame(time){
 raf=0
 if(stage.hidden||document.hidden||reduced.matches)return
 if(transition){
  const {from,to,start}=transition
  const t=clamp((time-start)/480,0,1)
  pose=from.map((n,i)=>n+(to[i]-n)*(t*t*(3-2*t)))
  if(t===1)transition=null
 }
 draw(pose,air,time,Boolean(transition||drag))
 if(transition||air)schedule()
}
function resize(){
 if(stage.hidden)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 const ratio=min(devicePixelRatio||1,1.75,Math.sqrt(1350000/(w*h)))
 canvas.width=Math.round(w*ratio)
 canvas.height=Math.round(h*ratio)
 schedule()
}
function mark(name){
 cameras.forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===name))
}
function camera(name,instant){
 mark(name)
 const to=views[name].slice()
 const delta=to[0]-pose[0]
 to[0]=pose[0]+Math.atan2(Math.sin(delta),Math.cos(delta))
 if(instant){pose=to;transition=null}
 else transition={from:pose.slice(),to,start:performance.now()}
 schedule()
}
function component(i,instant){
 part=(i+features.length)%features.length
 const label=labels[part]
 label.click()
 parts.querySelector('span').textContent=(part+1)+' / '+features.length
 parts.querySelector('strong').textContent=label.getAttribute('aria-label')
 camera(features[part],instant)
}
function close(){
 if(stage.hidden)return
 stage.hidden=true
 cancelAnimationFrame(raf)
 raf=0;transition=drag=null;air=false
 wind.setAttribute('aria-pressed','false')
 document.body.classList.remove('lock')
 document.body.style.top=''
 returnTo.focus({preventScroll:true})
 window.scrollTo(0,scroll)
}
function fallback(){
 close()
 failed=true
 inspect.hidden=true
 explore.removeAttribute('aria-haspopup')
 explore.onclick=()=>{location.hash='car'}
}
async function open(button){
 if(reduced.matches||failed||!stage.hidden)return
 scroll=window.pageYOffset
 returnTo=button
 document.body.style.top=-scroll+'px'
 document.body.classList.add('lock')
 parts.hidden=button!==inspect
 stage.hidden=false
 if(parts.hidden)camera('launch',true)
 else component(Number($('[data-feature][aria-pressed=true]').dataset.feature),true)
 resize()
 canvas.focus()
 if(draw||loading)return
 loading=true
 try{
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true})
  draw=gl?await createRenderer(gl):await softwareRenderer(canvas)
  stage.classList.add('ready')
  schedule()
 }catch(error){console.error(error);fallback()}
 finally{loading=false}
}
function preference(){
 if(reduced.matches)close()
 explore.hidden=reduced.matches
 inspect.hidden=reduced.matches||failed
}
explore.onclick=()=>open(explore)
inspect.onclick=()=>open(inspect)
$('#wide').onclick=close
$('#prevPart').onclick=()=>component(part-1)
$('#nextPart').onclick=()=>component(part+1)
cameras.forEach(b=>b.onclick=()=>camera(b.dataset.cam))
wind.onclick=()=>{
 air=!air
 wind.setAttribute('aria-pressed',air)
 schedule()
}
function zoom(factor){
 transition=null
 pose[2]=clamp(pose[2]*factor,.64,5)
 schedule()
}
function turn(x,y){
 transition=null
 pose[0]+=x
 pose[1]=clamp(pose[1]+y,-.08,PI/2)
 mark('')
 schedule()
}
$('#minus').onclick=()=>zoom(.8)
$('#plusZoom').onclick=()=>zoom(1.25)
$('#fit').onclick=()=>camera('launch')
function start(a,b){
 drag={x:a.clientX,y:a.clientY,d:b?hypot(b.clientX-a.clientX,b.clientY-a.clientY):0}
}
function move(a,b){
 if(!drag)return
 const last=drag
 start(a,b)
 if(last.d&&drag.d)zoom(drag.d/last.d)
 else if(!b)turn((last.x-drag.x)*.009,(drag.y-last.y)*.007)
}
canvas.onmousedown=e=>{if(e.button===0)start(e)}
window.addEventListener('mousemove',e=>{if(drag)move(e)})
window.addEventListener('mouseup',()=>{if(drag){drag=null;schedule()}})
window.addEventListener('blur',()=>{if(drag){drag=null;schedule()}})
canvas.addEventListener('touchstart',e=>start(e.touches[0],e.touches[1]),{passive:true})
canvas.addEventListener('touchmove',e=>{
 if(e.cancelable)e.preventDefault()
 move(e.touches[0],e.touches[1])
},{passive:false})
canvas.ontouchcancel=()=>{if(drag){drag=null;schedule()}}
canvas.ontouchend=e=>{if(e.touches.length)start(e.touches[0]);else {drag=null;schedule()}}
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 zoom(Math.exp(-clamp(e.deltaY,-100,100)*.002))
},{passive:false})
stage.onkeydown=e=>{
 if(e.key==='Escape'){close();return}
 if(e.key==='Tab'){
  const last=$('#plusZoom')
  if(e.shiftKey&&e.target===canvas){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&e.target===last){e.preventDefault();canvas.focus()}
  return
 }
 if(e.target!==canvas)return
 switch(e.key){
  case 'ArrowLeft':turn(-.13,0);break
  case 'ArrowRight':turn(.13,0);break
  case 'ArrowUp':turn(0,.08);break
  case 'ArrowDown':turn(0,-.08);break
  case '+':case '=':zoom(1.2);break
  case '-':zoom(1/1.2);break
  case 'Home':camera('launch');break
  default:return
 }
 e.preventDefault()
}
canvas.addEventListener('webglcontextlost',fallback)
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(raf);raf=0}
 else schedule()
})
reduced.addListener(preference)

preference()
