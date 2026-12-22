(function(){
'use strict'
const $=q=>document.querySelector(q)
const form=$('form'), submit=form.querySelector('button'), status=$('#status')
let sending=false
// Swap the button's words with a short slide.
function say(text){
 const word=submit.firstElementChild
 word.textContent=text
 word.style.animation='none';word.offsetWidth;word.style.animation='swap .28s cubic-bezier(.2,.8,.2,1)'
}
form.addEventListener('submit',async e=>{
 e.preventDefault()
 if(sending)return
 sending=true
 submit.disabled=true
 say('Sending')
 let sent=false
 status.textContent='Sending…'
 try{
  // Give up after 20 seconds, so it never says "Sending" for ever.
  const stop=window.AbortController&&new AbortController()
  if(stop)setTimeout(()=>stop.abort(),20000)
  const result=await fetch(form.action,{
   method:'POST',body:new FormData(form),headers:{Accept:'application/json'},signal:stop?stop.signal:undefined
  })
  if(!result.ok)throw new Error('Submission failed')
  status.textContent='Message sent.'
  form.reset()
  sent=true
 }catch(error){
  status.textContent='Message could not be sent. Please try again or contact silverarrows.contact@gmail.com.'
 }finally{
  // Hold "Sent" for a second so it can be read.
  say(sent?'Sent':'Try again')
  if(!sent){submit.style.animation='none';submit.offsetWidth;submit.style.animation='shake .32s'}
  setTimeout(()=>{
   sending=false
   submit.disabled=false
   if(sent)say('Send message')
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
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const grow=Array.from(document.querySelectorAll('figure img')),rows=Array.from(document.querySelectorAll('ol li'))
function track(){
 tracking=false
 // Pictures open up as they come into view. Lines draw themselves once.
 rows.forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.92)el.classList.add('in')})
 if(!reduced.matches)grow.forEach(el=>{
  const box=el.getBoundingClientRect()
  el.style.setProperty('--p',Math.max(0,Math.min(1,(innerHeight*.98-box.top)/(innerHeight*.55))).toFixed(3))
 })
 const active=links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.4).pop()
 header.classList.toggle('solid',scrollY>30)
 links.forEach(a=>a.classList.toggle('active',a===active))
}
track()
window.addEventListener('scroll',()=>{
 if(!tracking){tracking=true;requestAnimationFrame(track)}
},{passive:true})

let started=false
function loadModule(file){
 const script=document.createElement('script')
 script.type='module'
 script.src='sax/'+file+'.js?v=43'
 document.head.appendChild(script)
}
function start(){
 if(started||reduced.matches)return
 started=true
 loadModule('studio')
}
window.addEventListener('load',()=>{
 reduced.addListener(start)
 requestAnimationFrame(()=>requestAnimationFrame(start))
})
})()
