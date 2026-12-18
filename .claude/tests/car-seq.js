// Car reveal, frame by frame: the exploded drawing draws in, comes together as you scroll, then the render develops.
// node .claude/tests/car-seq.js [outdir]   (screenshots of the car stage go to outdir, default the current folder)
const {chromium}=require('playwright');
const out=(process.argv[2]||'.')+'/';
(async()=>{const b=await chromium.launch();
for (const [w,h] of [[1440,900],[390,844]]){
const ctx=await b.newContext({viewport:{width:w,height:h}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',x=>{if(x.type()==='error')errs.push(x.text())});
await p.goto('http://localhost:8790/',{waitUntil:'load'});await p.waitForTimeout(800);
const g=await p.evaluate(()=>{const pin=document.querySelector('.car-pin'),st=pin.querySelector('.car-stage'),fig=st.querySelector('.car-figure');
return {pinDoc:pin.getBoundingClientRect().top+scrollY,figDoc:fig.getBoundingClientRect().top+scrollY,pinTop:parseFloat(st.style.top),pinDist:pin.offsetHeight-st.offsetHeight,cad:!!document.querySelector('.cad'),cls:st.className}});
console.log(w,JSON.stringify(g));
// q: 0 when the stage pins, 1 when it lets go
const yFor=q=>Math.round(g.pinDoc-g.pinTop+q*g.pinDist);
const fh=await p.evaluate(()=>document.querySelector('.car-figure').offsetHeight);await p.evaluate(y=>scrollTo(0,y),Math.round(g.figDoc+fh-h*0.9));
for (const t of [400,900,2200]){await p.waitForTimeout(t===400?400:(t===900?500:1300));
  await (await p.$('.car-stage')).screenshot({path:`${out}${w}-d${t}.png`});}
for (const q of [0,0.12,0.24,0.36,0.46,0.56,0.64,0.72,0.97]){await p.evaluate(y=>scrollTo(0,y),yFor(q));await p.waitForTimeout(1300);
  await (await p.$('.car-stage')).screenshot({path:`${out}${w}-q${q}.png`});}
console.log(w,'errors',errs);await ctx.close();}
await b.close();})();
