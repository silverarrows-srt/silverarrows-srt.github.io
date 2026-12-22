// node .claude/tests/site.js chromium|webkit|firefox [sizes, e.g. 0,1,8]
const pw=require('playwright'),fs=require('fs'),e=process.argv[2];let axe='';try{axe=fs.readFileSync(require.resolve('axe-core'),'utf8')}catch(x){}
const U='http://localhost:8790/';let bad=0;const no=(...a)=>{bad++;console.log('FAIL',e,...a)};
(async()=>{const b=await pw[e].launch(e==='chromium'?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
const one=async([w,h,soft,rm])=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();const t=[w,h,soft?'cpu':'gpu',rm?'still':''].join(' ');
p.setDefaultTimeout(8000);
p.on('pageerror',x=>no(t,'err',x.message));p.on('console',m=>m.type()==='error'&&no(t,'console',m.text()));p.on('response',r=>r.status()>399&&no(t,r.url()));
await p.route('**/formspree.io/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"ok":true}'}));
await p.addInitScript(s=>{window.cls=0;try{new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(!x.hadRecentInput)cls+=x.value})).observe({type:'layout-shift',buffered:true})}catch(e){}
if(s){const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return /webgl/.test(t)?null:g.call(this,t,o)}}},soft);
try{await p.goto(U);if(!rm)await p.waitForSelector('.studio.loaded',{timeout:15000});await p.waitForTimeout(2500);
const s=await p.evaluate(()=>({o:document.documentElement.scrollWidth-innerWidth,l:document.querySelector('.studio').classList.contains('loaded'),g:!!document.querySelector('#body')}));
if(s.o>0)no(t,'overflow',s.o);if(!rm&&!s.l)no(t,'car not loaded');if(!rm&&soft&&s.g)no(t,'gpu in cpu mode');
if(!rm){
// drag turns the car; a drag further down the page does not
const pic=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.querySelector('#body')||document.querySelector('#motor'),k=document.createElement('canvas');k.width=k.height=48;const x=k.getContext('2d');requestAnimationFrame(()=>{x.drawImage(document.querySelector('#motor'),0,0,48,48);r(x.getImageData(0,0,48,48).data.join())})}))));
const a0=await pic();await p.mouse.move(w*.6,h*.6);await p.mouse.down();await p.mouse.move(w*.3,h*.6,{steps:4});await p.mouse.up();await p.waitForTimeout(200);if(await pic()===a0)no(t,'drag');
// go to a point in the scroll story: 0 front, 1 closed again, then two steps for each scene
const go=q=>p.evaluate(t=>{const h=document.querySelector('.studio').clientHeight,y=scrollY,R=[...document.querySelectorAll('.scene')].map(s=>s.getBoundingClientRect()),D=document.querySelector('.ride').getBoundingClientRect(),at=[D.top+y+h*.02,R[0].top+y-h*.7];R.forEach(r=>at.push(r.top+y,r.bottom+y-h));at.push(D.bottom+y);const i=Math.min(at.length-2,Math.floor(t));scrollTo(0,t?at[i]+(at[i+1]-at[i])*(t-i):0)},q);
const css=(q,k)=>p.evaluate(([q,k])=>getComputedStyle(document.querySelector(q))[k],[q,k]);
const crowd=(q,name)=>p.evaluate(q=>{const top=document.querySelector('header').getBoundingClientRect().bottom,r=[...document.querySelectorAll(q)].filter(l=>l.getClientRects().length&&getComputedStyle(l).visibility==='visible').map(l=>{const g=document.createRange();g.selectNodeContents(l);return [l.textContent||l.alt,l.tagName==='IMG'||l.className==='value'?l.getBoundingClientRect():g.getBoundingClientRect()]}),out=[];if(!r.length)out.push('nothing shown');
r.forEach(([n,a],i)=>{if(a.top<top-1||a.bottom>innerHeight||a.left<0||a.right>innerWidth)out.push(n+' off page');r.slice(i+1).forEach(([m,b])=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(n+' on '+m)})});return out},q).then(l=>l.forEach(x=>no(t,name,x)));
await go(.67);await p.waitForFunction(()=>document.querySelector('.paper').style.opacity==='1'&&[...document.querySelectorAll('.names li:not([hidden])')].every(l=>+l.style.opacity===1)).catch(()=>no(t,'drawing'));
if(+await css('.intro','opacity'))no(t,'intro still shown');
await crowd('.names li:not([hidden])','names');
const n=await p.evaluate(()=>[...document.querySelectorAll('.leads path')].filter(x=>/NaN|Infinity/.test(x.getAttribute('d'))).length);if(n)no(t,'bad lines');
const total=await p.evaluate(()=>document.querySelectorAll('.scene').length);if(total!==13)no(t,'scenes',total);
for(let k=0;k<total;k++){for(const held of k>4&&k<9?[.06,.45,.84]:[.8]){await go(2+k*2+held);
await p.waitForFunction(k=>[...document.querySelectorAll('.card')].every((c,i)=>+getComputedStyle(c).opacity===(i===k?1:0)),k).catch(()=>no(t,'scene',k,held));
if(k>4&&k<9){const want=await p.waitForFunction(([k,h])=>{const l=[...document.querySelectorAll('.card')[k].querySelectorAll('.spots li')];return l.findIndex(x=>x.classList.contains('on'))===Math.round(h*(l.length-1))},[k,held],{timeout:8000}).catch(()=>0);if(!want)no(t,'logo label',k,held)}}
const [id,from]=k<5?['#car',0]:k<10?['#sponsors',5]:k<12?['#about',10]:['#season',12],box=id+' .scene:nth-of-type('+(k-from+1)+') .card';
await crowd(id+' h2,'+box+(k===12?' li':'>*:not(canvas)'),'scene '+k);
if((k>9)!==(await css('.film','display')==='block'))no(t,'film',k);
if(k>9){const lit=await p.waitForFunction(k=>{const c=document.querySelector('.film'),o=document.createElement('canvas');o.width=o.height=16;return new Promise(r=>requestAnimationFrame(()=>{window.dispatchEvent(new Event('scroll'));const x=o.getContext('2d');requestAnimationFrame(()=>{r(getComputedStyle(document.querySelector('.set')).visibility==='hidden'&&c.width>100)})}))},k,{timeout:8000}).catch(()=>0);if(!lit)no(t,'film did not land',k)}
if(k===2&&await css('#stream','opacity')==='0')no(t,'airflow');
if(k>0&&k<5&&await p.evaluate(k=>{const c=document.querySelectorAll('.card')[k].querySelector('.ruler');return !c.getContext('2d').getImageData(1,c.height-2,c.width-2,1).data.some(x=>x>200)},k))no(t,'ruler empty',k);
if(k===5&&!/rgba/.test(await p.evaluate(()=>getComputedStyle(document.querySelector('header'),':before').backgroundColor)))no(t,'solid header cuts the car in Chrome')}
// every number still reads as the true number
const read=await p.evaluate(()=>[...document.querySelectorAll('.value .read')].map(x=>x.textContent.trim()).join('|'));if(read!=='1|64 g|0.33 N|80 km/h|1.371 s')no(t,'numbers',read);
if(+await css('.paper','opacity'))no(t,'paper left on');
// menu links land on the words, not between them
for(const [id,q] of [['car','#car .card'],['sponsors','[data-partner=signatric] .card'],['bringcad','#bringcad .card'],['colossum','#colossum .card'],['tempest','#tempest .card'],['about','#about .card'],['season','#season .card']]){await p.evaluate(id=>{location.hash='';location.hash=id},id);await p.waitForFunction(q=>+getComputedStyle(document.querySelector(q)).opacity===1,q).catch(()=>no(t,'link',id))}
await p.evaluate(()=>{location.hash='about'});await p.waitForTimeout(600);if(+await css('#sponsors h2','opacity'))no(t,'heading over team');
await go(21.2);await p.waitForFunction(()=>getComputedStyle(document.querySelector('.set')).visibility==='hidden',0,{timeout:9000}).catch(()=>no(t,'lights did not come up'));await go(20.6);await p.waitForFunction(()=>getComputedStyle(document.querySelector('.set')).visibility==='visible'&&getComputedStyle(document.querySelector('.film')).display==='none'&&getComputedStyle(document.querySelector('.last')).visibility==='visible',0,{timeout:9000}).catch(()=>no(t,'car did not come back'));
for(const id of ['contact']){await p.evaluate(id=>{location.hash=id},id);await p.waitForTimeout(150);const d=await p.evaluate(id=>[document.querySelector('#'+id+' h2').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom,innerHeight+scrollY>=document.documentElement.scrollHeight-2],id);if(d[0]<24&&!d[1])no(t,'heading under header',id,d[0])}
await go(0);await p.waitForFunction(()=>getComputedStyle(document.querySelector('.intro')).opacity==='1'&&+document.querySelector('.paper').style.opacity===0).catch(()=>no(t,'story back'));
}else if(await p.evaluate(()=>document.querySelector('.pin').getBoundingClientRect().bottom+4<document.querySelector('#car').getBoundingClientRect().top||getComputedStyle(document.querySelector('.card')).opacity!=='1'))no(t,'story runs without motion');
await p.fill('[name=name]','Test');await p.fill('[name=email]','a@b.co');await p.fill('[name=message]','Hi');await p.click('form button');await p.waitForTimeout(350);if(await p.textContent('form button')!=='Sent')no(t,'sent',await p.textContent('form button'));await p.waitForTimeout(1000);if(await p.textContent('form button')!=='Send message')no(t,'reset');
if(await p.evaluate(()=>cls)>.01)no(t,'cls',await p.evaluate(()=>cls));
const im=await p.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src).map(i=>i.src));if(im.length)no(t,'img',im);
if(axe&&(w===1440||w===390)&&e==='chromium'){await p.evaluate(axe);const v=await p.evaluate(()=>axe.run().then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target).join(' | '))));v.forEach(x=>no(t,'axe',x))}
}catch(x){no(t,'throw',x.message.split('\n')[0])}await c.close();console.log('done',e,t)};
const L=[[1440,900,0],[390,844,0],[820,1180,0],[320,640,0],[1180,820,0],[1920,1080,0],[1440,900,1],[390,844,1],[1440,900,0,1],[844,390,0]];
const part=process.argv[3]?process.argv[3].split(',').map(i=>L[i]):L;for(const x of part)await one(x);await b.close();console.log(e,'failures',bad)})()
