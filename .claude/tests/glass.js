// node glass.js w h [engine] : words on glass stay readable, and the logo-spot buttons work.
const [,,w,h,eng='chromium']=process.argv,pw=require('playwright');(async()=>{
const b=await pw[eng].launch(eng==='chromium'?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{}),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});let bad=0
const say=(ok,...m)=>{if(!ok)bad++;console.log(ok?'ok  ':'FAIL',...m)};p.on('pageerror',e=>say(false,e.message))
await p.goto('http://localhost:8790/');await p.waitForSelector('.studio.loaded');await p.waitForTimeout(1000)
const go=(i,f)=>p.evaluate(([i,f])=>{document.documentElement.style.scrollBehavior='auto';const r=document.querySelectorAll('.scene')[i].getBoundingClientRect();scrollTo(0,scrollY+r.top+(r.height-innerHeight)*f)},[i,f])
// The worst contrast between a word's own colour and any pixel behind it.
const read=async(q,name,least=4.5)=>{
 const els=await p.evaluate(q=>[...document.querySelectorAll(q)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible').map(e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();let o=1;for(let n=e;n&&n.style;n=n.parentElement)o*=+getComputedStyle(n).opacity;return {t:e.textContent.trim().slice(0,22),r:{x:r.x,y:r.y,width:r.width,height:r.height},c:getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number),o}}),q)
 const s=await p.addStyleTag({content:q+'{color:transparent!important;transition:none!important}'});await p.waitForTimeout(150)
 for(const e of els){if(e.o<.5||e.r.width<2)continue
  const png=(await p.screenshot({clip:e.r})).toString('base64')
  const worst=await p.evaluate(async([src,c,o])=>{const i=new Image;i.src='data:image/png;base64,'+src;await i.decode();const k=document.createElement('canvas'),x=k.getContext('2d');k.width=i.width;k.height=i.height;x.drawImage(i,0,0);const d=x.getImageData(0,0,k.width,k.height).data,L=a=>{const f=a.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]},r=[];for(let j=0;j<d.length;j+=16){const u=[d[j],d[j+1],d[j+2]],A=L(u),B=L(c.map((v,n)=>v*o+u[n]*(1-o)));r.push((Math.max(A,B)+.05)/(Math.min(A,B)+.05))}r.sort((a,b)=>a-b);return r[r.length*.01|0]},[png,e.c,e.o])
  say(worst>=least,name,e.t,worst.toFixed(1))}
 await s.evaluate(n=>n.remove())}
for(const [i,f,name] of [[4,.5,'lap'],[5,.5,'partner'],[10,.4,'mat'],[11,.4,'wing'],[12,.2,'season']]){await go(i,f);await p.waitForTimeout(4200);if(i===12){await p.waitForSelector('header.light');await p.waitForTimeout(1500)}await read(w>760?'header nav a':'header .button',name);if(i>4)await read('.scene:nth-of-type(n) h3',name);if(i===5)await read('.spots button',name);if(i===12){await read('ol li,time',name);say(await p.evaluate(()=>document.querySelector('header').classList.contains('light')),'light bar over silver')}}
await go(5,.05);await p.waitForTimeout(1500);const on=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('.spots [aria-current]')].find(e=>getComputedStyle(e).visibility==='visible');return e&&e.textContent})
const first=await on();for(const k of [2,1,0]){await p.evaluate(k=>document.querySelectorAll('.scene .spots')[0].querySelectorAll('button')[k].click(),k);await p.waitForTimeout(2600);const want=await p.evaluate(k=>document.querySelectorAll('.scene .spots')[0].querySelectorAll('button')[k].textContent,k),got=await on();say(want===got,'button',want,'shows',got)}
console.log('glass failures',bad);await b.close()})()
