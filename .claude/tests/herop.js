const pw = require('playwright');
(async()=>{for (const eng of ['chromium','webkit','firefox']){const b=await pw[eng].launch();const out=[];
for (const [w,h] of [[320,568],[390,844],[820,1180],[1440,900]]){const p=await b.newPage({viewport:{width:w,height:h}});
await p.goto('http://localhost:8790/',{waitUntil:'load'});await p.waitForTimeout(1900);
const r=await p.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';const q=()=>getComputedStyle(document.querySelector('.hero-move')).transform;const res=[q()];
for(const y of [150,400,1200]){scrollTo(0,y);await new Promise(r=>setTimeout(r,150));res.push(q().replace(/matrix\(1, 0, 0, 1, (-?[\d.]+), 0\)/,'$1'));}return res;});
out.push(w+': '+r.join(' > '));await p.close();}console.log(eng,'\n  '+out.join('\n  '));await b.close();}})();
