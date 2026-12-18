const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();
await p.goto('http://localhost:8790/',{waitUntil:'load'});
await p.evaluate(()=>document.querySelector('.gallery').scrollIntoView({block:'center'}));await p.waitForTimeout(500);
for(const f of [0,0.34,0.67,1]){await p.evaluate(f=>{const g=document.querySelector('.gallery');g.scrollLeft=f*(g.scrollWidth-g.clientWidth)},f);await p.waitForTimeout(700);
console.log(f,await p.evaluate(()=>{const g=document.querySelector('.gallery');return document.querySelector('.g-count').textContent+' bar '+getComputedStyle(document.querySelector('.g-bar i')).transform+' left '+g.scrollLeft}));}
await p.screenshot({path:'gal-end.png'});
// tap a photo opens viewer?
await p.evaluate(()=>{document.querySelector('.gallery').scrollLeft=0});await p.waitForTimeout(500);
await p.locator('.gallery .g-item').first().tap();await p.waitForTimeout(500);
console.log('viewer',await p.evaluate(()=>document.querySelector('.lightbox').getAttribute('data-open')));
await b.close();})();
