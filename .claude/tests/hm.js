const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,o] of [['normal',{}],['reduced',{reducedMotion:'reduce'}],['nojs',{javaScriptEnabled:false}],['print',{}]]){
const p=await b.newPage({viewport:{width:1440,height:900},...o});
if(n==='print') await p.emulateMedia({media:'print'});
await p.goto('http://localhost:8790/',{waitUntil:'networkidle'});await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const i=document.querySelector('.hero-car');const s=getComputedStyle(i);return s.transform+' op'+s.opacity+' w'+Math.round(i.querySelector('img').getBoundingClientRect().width)});
let cls=0; if(n==='normal'){cls=await p.evaluate(()=>new Promise(res=>{let v=0;new PerformanceObserver(l=>{l.getEntries().forEach(e=>{if(!e.hadRecentInput)v+=e.value})}).observe({type:'layout-shift',buffered:true});setTimeout(()=>res(v),300)}));}
console.log(n,r,'CLS',cls);await p.close();}
const p=await b.newPage({...devices['iPhone 13']});await p.goto('http://localhost:8790/',{waitUntil:'networkidle'});await p.waitForTimeout(1200);
console.log('iPhone13 vh',await p.evaluate(()=>innerHeight),'specs bottom',await p.evaluate(()=>Math.round(document.querySelector('.spec-card').getBoundingClientRect().bottom)), 'overflow',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();})();
