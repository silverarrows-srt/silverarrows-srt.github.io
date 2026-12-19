const pw = require('playwright');
(async()=>{
for (const eng of ['webkit','firefox']) {
  const b = await pw[eng].launch();
  for (const [w,h,touch] of [[1440,900,false],[820,1180,true],[390,844,true]]) {
    const ctx = await b.newContext({ viewport:{width:w,height:h}, hasTouch: touch, isMobile: eng==='webkit' && touch });
    const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:8790/',{waitUntil:'load'});
    await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});
    const res=[];
    for (let k=0;k<4;k++){ await p.click('.cam-steps button[data-cam="'+k+'"]'); await p.waitForTimeout(900);
      res.push(await p.evaluate(()=>document.querySelector('.cam-count').textContent+'('+[].map.call(document.querySelectorAll('.cam-v'),v=>(+v.style.opacity).toFixed(0)).join('')+')')); }
    const mode = await p.evaluate(()=>document.querySelector('.cam').className);
    const pinY = await p.evaluate(()=>Math.round(document.querySelector('.cam-pin').getBoundingClientRect().top));
    if (w===390) await (await p.$('.cam-pin')).screenshot({path:`camx_${eng}_${w}.png`});
    console.log(eng,w,mode,res.join(' '),'pinY',pinY,'sw',await p.evaluate(()=>document.documentElement.scrollWidth),'errs',errs.length);
    await ctx.close();
  }
  await b.close();
}})();
