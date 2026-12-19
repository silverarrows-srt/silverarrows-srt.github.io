const { chromium, devices } = require('playwright');
(async()=>{const b=await chromium.launch();
for (const d of ['iPad (gen 7)','iPad Pro 11','iPhone 13','Desktop Chrome HiDPI']){const ctx=await b.newContext({...devices[d]});const p=await ctx.newPage();
await p.goto('http://localhost:8790/',{waitUntil:'networkidle'});
const r=await p.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';const st=document.querySelector('.stack');const t0=st.getBoundingClientRect().top+scrollY;const out=[];
for(const f of [0,0.25,0.5,0.75,1]){const y=t0-innerHeight*0.75+f*(st.offsetHeight-innerHeight*0.25);scrollTo(0,y);await new Promise(r=>setTimeout(r,200));
out.push([...document.querySelectorAll('.lane-m')].map(m=>m.classList.contains('hit')?1:0).join(''));}return out.join(' ');});
console.log(d,r);await ctx.close();}await b.close();})();
