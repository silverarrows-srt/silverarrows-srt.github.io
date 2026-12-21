const { chromium, devices } = require('playwright');
(async()=>{const b=await chromium.launch();const res=[];
for (const d of ['iPhone SE','iPhone 13','iPad (gen 7)','iPad Pro 11 landscape','Pixel 7','Galaxy S9+']){
 const ctx=await b.newContext({...devices[d]});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8790/',{waitUntil:'networkidle'});const r=[];
 const vw=p.viewportSize().width;
 // menu (phones/tablets that show the button)
 const mb=await p.$('.menu-btn');const mbVis=mb&&await mb.isVisible();
 if(mbVis){await p.tap('.menu-btn');await p.waitForTimeout(350);r.push('menu '+(await p.evaluate(()=>document.getElementById('menu').classList.contains('open'))));
   await p.tap('#menu a[href="#season"]');await p.waitForTimeout(1200);r.push('jump '+(await p.evaluate(()=>Math.abs(document.getElementById('season').getBoundingClientRect().top)<140)));}
 else r.push('desktop nav');
 // sponsor button
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);
 await p.tap('.hero-act .btn');await p.waitForTimeout(1200);r.push('sponsor '+(await p.evaluate(()=>location.hash)));
 // copy
 await p.tap('.copy-btn');await p.waitForTimeout(200);r.push('copy '+(await p.evaluate(()=>document.querySelector('.copy-btn').textContent.trim())));
 // gallery
 await p.evaluate(()=>document.querySelector('.g-item').scrollIntoView({block:'center'}));await p.waitForTimeout(400);
 await p.tap('.g-item');await p.waitForTimeout(400);r.push('lightbox '+(await p.evaluate(()=>{const l=document.querySelector('.lightbox');return l&&(l.classList.contains('open')||!l.hidden)})));
 await p.keyboard.press('Escape');
 // car moments move?
 const moved=await p.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';const q=s=>getComputedStyle(document.querySelector(s)).transform;const out={};
   const go=async y=>{scrollTo(0,y);await new Promise(r=>setTimeout(r,250));};
   const top=e=>document.querySelector(e).getBoundingClientRect().top+scrollY;
   document.documentElement.style.scrollBehavior='auto';await go(0);await new Promise(r=>setTimeout(r,2500));await go(0);const h0=q('.hero-side');await go(innerHeight*0.6);out.hero=h0!==q('.hero-side')&&!!document.querySelector('.hero-plan');
   await go(top('.park')-innerHeight*0.9);const pa=q('.park-car');await go(top('.park')-innerHeight*0.3);out.park=pa!==q('.park-car');
   await go(top('.oncar')-innerHeight*0.2);const z0=q('.oc-zoom');document.querySelector('.oc-picks button').click();await new Promise(r=>setTimeout(r,900));out.oncar=z0!==q('.oc-zoom');
   out.sw=document.documentElement.scrollWidth<=innerWidth;return out;});
 r.push('cars '+JSON.stringify(moved));
 res.push(d+' ('+vw+'): '+r.join(', ')+(errs.length?' ERR '+errs.join(';'):''));await ctx.close();}
console.log(res.join('\n'));await b.close();})();
