const pw = require('playwright');
const base='http://localhost:8790/';
(async()=>{
for (const eng of ['webkit','firefox']){
 const b=await pw[eng].launch();const fails=[];let runs=0;
 const ctxs=[];
 for (const w of [320,390,768,820,1024,1180,1280,1440,1920]) ctxs.push({name:w+'',opt:{viewport:{width:w,height:w<700?844:900}}});
 if (eng==='webkit') for (const d of ['iPhone SE','iPhone 13','iPad (gen 7)','iPad Pro 11 landscape']) ctxs.push({name:d,opt:{...pw.devices[d]}});
 for (const c of ctxs){
  const ctx=await b.newContext(c.opt);
  for (const pg of ['','privacy.html','terms.html','404.html']){
   const p=await ctx.newPage();const errs=[];
   p.on('pageerror',e=>errs.push('JS '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
   p.on('requestfailed',r=>{if(!/formspree/.test(r.url()))errs.push('FAILED '+r.url()+' '+(r.failure()||{}).errorText)});
   await p.goto(base+pg,{waitUntil:'load'});await p.waitForTimeout(700);
   const H=await p.evaluate(()=>document.documentElement.scrollHeight);
   let ov=0;for(let y=0;y<H;y+=700){await p.evaluate(y=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y);await p.waitForTimeout(40);const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);if(o>ov)ov=o;}
   if(ov>0) fails.push(c.name+' '+(pg||'index')+' overflow '+ov);
   if(pg===''){
     const m=await p.evaluate(async()=>{const q=s=>getComputedStyle(document.querySelector(s)).transform;const go=async y=>{scrollTo(0,y);await new Promise(r=>setTimeout(r,180));};
       const top=e=>document.querySelector(e).getBoundingClientRect().top+scrollY;const o={};
       await go(0);const h0=q('.hero-move');await go(innerHeight*0.6);o.hero=h0!==q('.hero-move');
       await go(top('.drive-by')-innerHeight*0.7);const a=q('.db-car');await go(top('.drive-by')-innerHeight*0.2);o.db=a!==q('.db-car');
       const st=document.querySelector('.stack');await go(top('.stack')-innerHeight*0.7);const l1=q('.lane-track');await go(top('.stack')+st.offsetHeight*0.6);o.lane=l1!==q('.lane-track');
       o.sticky=getComputedStyle(document.querySelector('.lane')).position;
       await go(top('.park')-innerHeight*0.95);const pa=q('.park-car');await go(top('.park')-innerHeight*0.3);o.park=pa!==q('.park-car');
       o.font=document.fonts?[...document.fonts].some(f=>f.family.indexOf('Mona')>-1&&f.status==='loaded'):'n/a';
       o.cls=document.documentElement.className;return o;});
     const bad=['hero','db','lane','park'].filter(k=>!m[k]);
     if(bad.length||m.font!==true||!/sticky/.test(m.sticky)) fails.push(c.name+' cars '+JSON.stringify(m));
   }
   if(errs.length) fails.push(c.name+' '+(pg||'index')+' '+errs.join(' | '));
   runs++;await p.close();}
  await ctx.close();}
 console.log(eng+': '+runs+' page runs. '+(fails.length?'\n  '+fails.join('\n  '):'no overflow, no errors, all four car moments move, font loaded, season road sticky'));
 await b.close();}
})();
