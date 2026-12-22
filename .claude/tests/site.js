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
if(!rm){const hash=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(document.querySelector('[data-cam][aria-pressed=true]')?.dataset.cam||'free'))));
for(const v of ['front','side','top','rear','launch']){await p.click(`[data-cam=${v}]`);await p.waitForTimeout(150);if(await hash()!==v)no(t,'view',v)}
await p.waitForTimeout(1300);
await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(100);const bx=await p.locator('#motor').boundingBox();await p.mouse.move(bx.x+w*.6,bx.y+h*.6);await p.mouse.down();await p.mouse.move(bx.x+w*.3,bx.y+h*.6,{steps:4});await p.mouse.up();if(await hash()!=='free')no(t,'drag');
await p.click('#wind');await p.waitForTimeout(500);await p.click('#wind');
// the scroll story: parts named in the middle, whole again at both ends
const go=f=>p.evaluate(f=>{const h=document.querySelector('#home'),i=document.querySelector('.studio').clientHeight;document.documentElement.style.scrollBehavior='auto';scrollTo(0,f?i*.02+f*(h.offsetHeight-i*1.02):0)},f);
const paper=()=>p.evaluate(()=>+getComputedStyle(document.querySelector('.paper')).opacity),shown=()=>p.evaluate(()=>getComputedStyle(document.querySelector('.intro')).visibility);
await go(.64);await p.waitForFunction(()=>document.querySelector('.paper').style.opacity==='1'&&[...document.querySelectorAll('.names li:not([hidden])')].every(l=>+l.style.opacity===1)).catch(()=>no(t,'story middle'));
if(await shown()!=='hidden')no(t,'intro still shown');
const nm=await p.evaluate(()=>{const top=document.querySelector('header').getBoundingClientRect().bottom,r=[...document.querySelectorAll('.names li:not([hidden])')].map(l=>[l.textContent,l.getBoundingClientRect()]),out=[];if(r.length<5)out.push('names '+r.length);
r.forEach(([n,a],i)=>{if(a.top<top||a.bottom>innerHeight||a.left<0||a.right>innerWidth)out.push(n+' off page');r.slice(i+1).forEach(([m,b])=>{if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)out.push(n+' on '+m)})});
document.querySelectorAll('.leads path').forEach(x=>{const d=x.getAttribute('d');if(d&&/NaN|Infinity/.test(d))out.push('line '+d)});return out});nm.forEach(x=>no(t,'story',x));
await go(1);await p.waitForFunction(()=>[...document.querySelectorAll('.names li')].every(l=>+l.style.opacity===0)).catch(()=>no(t,'story end'));if(await paper()!==1)no(t,'paper at end');
await go(0);await p.waitForFunction(()=>getComputedStyle(document.querySelector('.intro')).visibility==='visible'&&+document.querySelector('.paper').style.opacity===0).catch(()=>no(t,'story back'));
await p.click('#explore');await p.waitForTimeout(500);await p.click('#plusZoom');await p.waitForFunction(()=>document.querySelector('#fit').textContent!=='1×').catch(()=>no(t,'zoom'));await p.keyboard.press('Escape');if(await p.locator('.immersive').count())no(t,'esc');
for(const n of ['signatric','bringcad','colossum','tempest']){await p.click(`[data-partner=${n}] button`);await p.waitForTimeout(1700);if(await p.locator('#spot').isHidden())no(t,'partner',n);await p.click('#wide')}
}else if(await p.evaluate(()=>document.querySelector('#home').offsetHeight>innerHeight*1.3))no(t,'story runs without motion');
await p.fill('[name=name]','Test');await p.fill('[name=email]','a@b.co');await p.fill('[name=message]','Hi');await p.click('form button');await p.waitForTimeout(350);if(await p.textContent('form button')!=='Sent')no(t,'sent',await p.textContent('form button'));await p.waitForTimeout(1000);if(await p.textContent('form button')!=='Send message')no(t,'reset');
if(await p.evaluate(()=>cls)>.01)no(t,'cls',await p.evaluate(()=>cls));
const im=await p.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src&&!i.closest('#spot')).map(i=>i.src));if(im.length)no(t,'img',im);
if(axe&&(w===1440||w===390)&&e==='chromium'){await p.evaluate(axe);const v=await p.evaluate(()=>axe.run().then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target).join(' | '))));v.forEach(x=>no(t,'axe',x))}
}catch(x){no(t,'throw',x.message.split('\n')[0])}await c.close();console.log('done',e,t)};
const L=[[1440,900,0],[390,844,0],[820,1180,0],[320,640,0],[1180,820,0],[1920,1080,0],[1440,900,1],[390,844,1],[1440,900,0,1],[844,390,0]];
const part=process.argv[3]?process.argv[3].split(',').map(i=>L[i]):L;for(const x of part)await one(x);await b.close();console.log(e,'failures',bad)})()
