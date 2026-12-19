const { chromium, devices } = require('playwright');
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const out=[];
const sb='html::-webkit-scrollbar{width:17px;height:17px;background:#ddd} html::-webkit-scrollbar-thumb{background:#999}';
for (const pg of ['','privacy.html','terms.html','404.html'])
for (const w of [1024,1280,1366,1440,1536,1920]){
 const p=await b.newPage({viewport:{width:w,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(css=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);});},sb);
 await p.goto('http://localhost:8790/'+pg,{waitUntil:'networkidle'});
 const H=await p.evaluate(()=>document.documentElement.scrollHeight);
 let worst=0;for(let y=0;y<H;y+=500){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(60);const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);if(o>worst)worst=o;}
 const cw=await p.evaluate(()=>document.documentElement.clientWidth);
 out.push((pg||'index')+'@'+w+' client '+cw+' overflow '+worst+(errs.length?' ERR '+errs.join(';'):''));await p.close();}
console.log(out.filter(l=>!/overflow 0$/.test(l)).join('\n')||'all clear with Windows scrollbars ('+out.length+' runs), sample: '+out[0]);
await b.close();})();
