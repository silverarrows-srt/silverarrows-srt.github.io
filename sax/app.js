(function(){
'use strict'
const $=q=>document.querySelector(q)
const form=$('form'), submit=form.querySelector('button'), status=$('#status')
let sending=false
form.addEventListener('submit',async e=>{
 e.preventDefault()
 if(sending)return
 sending=true
 submit.disabled=true
 submit.textContent='Sending'
 let sent=false
 status.textContent='Sending…'
 try{
  const result=await fetch(form.action,{
   method:'POST',body:new FormData(form),headers:{Accept:'application/json'}
  })
  if(!result.ok)throw new Error('Submission failed')
  status.textContent='Message sent.'
  form.reset()
  sent=true
 }catch(error){
  status.textContent='Message could not be sent. Please try again or contact silverarrows.contact@gmail.com.'
 }finally{
  // Hold "Sent" for a second so it can be read.
  submit.textContent=sent?'Sent':'Send message'
  setTimeout(()=>{
   sending=false
   submit.disabled=false
   submit.textContent='Send message'
  },sent?1000:0)
 }
})
const header=$('header'),toggle=$('#toggle')
function menu(open){
 header.classList.toggle('open',open)
 toggle.setAttribute('aria-expanded',open)
 if(open)$('nav a').focus()
}
toggle.onclick=()=>menu(!header.classList.contains('open'))
header.querySelectorAll('a').forEach(a=>a.onclick=()=>menu(false))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&header.classList.contains('open')){menu(false);toggle.focus()}
})
document.addEventListener('click',e=>{if(!header.contains(e.target))menu(false)})
document.addEventListener('focusin',e=>{if(!header.contains(e.target))menu(false)})
const links=Array.from(document.querySelectorAll('nav a'))
let tracking=false
function track(){
 tracking=false
 const active=links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.4).pop()
 header.classList.toggle('solid',scrollY>30)
 links.forEach(a=>a.classList.toggle('active',a===active))
}
track()
window.addEventListener('scroll',()=>{
 if(!tracking){tracking=true;requestAnimationFrame(track)}
},{passive:true})

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let started=false
function loadModule(file){
 const script=document.createElement('script')
 script.type='module'
 script.src='sax/'+file+'.js?v=38'
 document.head.appendChild(script)
}
function start(){
 if(started||reduced.matches)return
 started=true
 const streaks=$('.streaks')
 let seed=71825
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<(innerWidth<760?18:36);i++){
  const line=document.createElement('i'),d=random()**2*(random()>.45?1:-1),wide=i%7===0
  line.style.cssText='top:'+(50+d*42)+'%;width:'+(29+random()*72)+'%;height:'+(wide?8:1)+'px;opacity:'+((.25+random()*.62)*(1-Math.abs(d)*.77))+';filter:blur('+(wide?10:random()*1.3)+'px);animation-delay:'+random()*.44+'s'
  streaks.appendChild(line)
 }
 loadModule('studio')
 loadModule('assembly')
}
window.addEventListener('load',()=>{
 reduced.addListener(start)
 requestAnimationFrame(()=>requestAnimationFrame(start))
})
})()
