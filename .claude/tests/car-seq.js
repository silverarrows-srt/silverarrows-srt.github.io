const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for (const [w,h] of [[1440,900],[390,844]]){
const ctx=await b.newContext({viewport:{width:w,height:h}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',x=>{if(x.type()==='error')errs.push(x.text())});
await p.goto('http://localhost:8790/',{waitUntil:'load'});await p.waitForTimeout(800);
const g=await p.evaluate(()=>{const pin=document.querySelector('.car-pin'),st=pin.querySelector('.car-stage'),fig=st.querySelector('.car-figure');
return {pinDoc:pin.getBoundingClientRect().top+scrollY,figDoc:fig.getBoundingClientRect().top+scrollY,pinTop:parseFloat(st.style.top),pinDist:pin.offsetHeight-st.offsetHeight,cad:!!document.querySelector('.cad'),cls:st.className}});
console.log(w,JSON.stringify(g));
const start=h*0.85, yFor=q=>Math.round(g.pinDoc-start+q*(start-g.pinTop+g.pinDist));
// trigger the drawing: figure top just under 78% of the screen
const fh=await p.evaluate(()=>document.querySelector('.car-figure').offsetHeight);await p.evaluate(y=>scrollTo(0,y),Math.round(g.figDoc+fh-h*0.9));
for (const t of [350,700,1100,2400]){await p.waitForTimeout(t===350?350:(t===700?350:(t===1100?400:1300)));
  const st=await p.$('.car-stage');await st.screenshot({path:`${w}-d${t}.png`});}
for (const q of [0.4,0.47,0.56,0.7,0.95]){await p.evaluate(y=>scrollTo(0,y),yFor(q));await p.waitForTimeout(q===0.47?450:1400);
  const st=await p.$('.car-stage');await st.screenshot({path:`${w}-p${q}.png`});}
console.log(w,'errors',errs);await ctx.close();}
await b.close();})();
