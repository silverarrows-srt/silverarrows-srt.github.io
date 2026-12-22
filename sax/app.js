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
 status.textContent='Sending…'
 try{
  const result=await fetch(form.action,{
   method:'POST',body:new FormData(form),headers:{Accept:'application/json'}
  })
  if(!result.ok)throw new Error('Submission failed')
  status.textContent='Message sent.'
  form.reset()
 }catch(error){
  status.textContent='Message could not be sent. Please try again or contact silverarrows.contact@gmail.com.'
 }finally{
  sending=false
  submit.disabled=false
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
 script.src='sax/'+file+'.js'
 document.head.appendChild(script)
}
function start(){
 if(started||reduced.matches)return
 started=true
 loadModule('studio')
 loadModule('assembly')
}
window.addEventListener('load',()=>{
 reduced.addListener(start)
 requestAnimationFrame(()=>requestAnimationFrame(start))
})
})()
