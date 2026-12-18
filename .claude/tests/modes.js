const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const modes=[['reduced',{reducedMotion:'reduce'}],['nojs',{javaScriptEnabled:false}],['print',{}],['normal',{}]];
for(const [w,h] of [[390,664],[1440,900]])for(const [m,opt] of modes){
const ctx=await b.newContext({viewport:{width:w,height:h},...opt});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',x=>{if(x.type()==='error')errs.push(x.text())});
await p.goto('http://localhost:8790/',{waitUntil:'load'});
if(m==='print'){await p.waitForTimeout(100);await p.emulateMedia({media:'print'});}
if(m==='normal'){for(let y=0;y<9500;y+=300){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(60);}await p.waitForTimeout(2500);}
else await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const cs=(s,prop)=>{const e=document.querySelector(s);return e?getComputedStyle(e)[prop]:'none-el'};
const hidden=[];document.querySelectorAll('h1,h2,.co-t,.timeline li,.specs dd,.g-item,.footer').forEach(e=>{const s=getComputedStyle(e);if(s.opacity==='0'||s.visibility==='hidden'||s.display==='none')hidden.push(e.className||e.tagName)});
const lineT=[...document.querySelectorAll('.lines .ln > span')].filter(s=>getComputedStyle(s).transform!=='none').length;
const ddCol=[...document.querySelectorAll('.specs dd')].map(d=>{const r=d.querySelector('.odo-real');return r?getComputedStyle(r).color:getComputedStyle(d).color});
return {cls:document.documentElement.className,hidden,lineT,ddCol:ddCol.join('|'),coT:[...document.querySelectorAll('.co-t')].map(e=>getComputedStyle(e).opacity).join(','),figT:cs('.car-figure','transform'),pinH:cs('.car-pin','height'),stagePos:cs('.car-stage','position'),odo:document.querySelectorAll('.odo').length,chrome:cs('.chrome','color'),sw:document.documentElement.scrollWidth}});
console.log(w,m,JSON.stringify(r),errs.length?errs:'');
if(w===390&&m!=='normal')await p.screenshot({path:`md-${m}.png`,fullPage:true});
await ctx.close();}
await b.close();})();
