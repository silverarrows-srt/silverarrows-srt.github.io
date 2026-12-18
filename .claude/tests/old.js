const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const w of [390,1180]){
const ctx=await b.newContext({viewport:{width:w,height:800}});
await ctx.addInitScript(()=>{delete window.IntersectionObserver;const s=CSS.supports.bind(CSS);CSS.supports=function(a,v){if(a==='position')return false;return s.apply(null,arguments)};});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',x=>{if(x.type()==='error')errs.push(x.text())});
await p.goto('http://localhost:8790/',{waitUntil:'load'});
for(let y=0;y<9500;y+=400){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(40);}await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const hidden=[];document.querySelectorAll('h1,h2,p,li,dd,.co-t,.g-item,figure').forEach(e=>{const s=getComputedStyle(e);if(s.opacity==='0'||s.visibility==='hidden')hidden.push(e.className||e.tagName)});
return {cls:document.documentElement.className,hidden:hidden.slice(0,8),lineT:[...document.querySelectorAll('.lines .ln > span')].filter(s=>getComputedStyle(s).transform!=='none').length,odo:document.querySelectorAll('.odo').length,sw:document.documentElement.scrollWidth}});
console.log(w,JSON.stringify(r),errs);await ctx.close();}
await b.close();})();
