const {chromium,devices}=require('playwright');
const U='http://localhost:8790/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,x='')=>R.push((c?'PASS ':'FAIL ')+n+(x?' '+x:''));
const errs=[];
const isOpen=p=>p.$eval('.menu',m=>m.classList.contains('open'));
for(const [label,opt] of [['desktop',{viewport:{width:1440,height:900}}],['phone',devices['iPhone 13']],['small',{viewport:{width:320,height:640},hasTouch:true,isMobile:true}]]){
const ctx=await b.newContext({...opt,permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(label+' '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(label+' '+m.text())});
await p.route('https://formspree.io/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
await p.goto(U,{waitUntil:'networkidle'});await p.addStyleTag({content:'html{scroll-behavior:auto!important}'});
if(label==='desktop'){
 const links=await p.$$eval('a[href]',as=>as.map(a=>({h:a.getAttribute('href'),t:(a.textContent||a.getAttribute('aria-label')||'').trim().slice(0,30),tgt:a.target,rel:a.rel})));
 for(const l of links){
  if(l.h.startsWith('#')){const ex=await p.$(l.h);ok(`link ${l.h} (${l.t}) target exists`,!!ex);}
  else if(l.h.startsWith('mailto:')){ok(`mailto ${l.h.slice(0,70)}`,/^mailto:silverarrows\.contact@gmail\.com/.test(l.h));}
  else if(/^https?:/.test(l.h)){ok(`external ${l.h} opens new tab safely`,l.tgt==='_blank'&&/noopener/.test(l.rel));}
  else {const r=await p.request.get(U+l.h);ok(`file ${l.h}`,r.status()===200,String(r.status()));}
 }
}
await p.click('.hero .cta a');await p.waitForTimeout(200);
ok(`${label} hero button goes to sponsors`,p.url().endsWith('#sponsors'));
const logos=await p.$$eval('.backed img',is=>is.map(i=>i.complete&&i.naturalWidth>0));ok(`${label} 4 partner logos load`,logos.length===4&&logos.every(Boolean));
const rows=await p.$$eval('.backed li',ls=>new Set(ls.map(l=>{const r=l.getBoundingClientRect();return Math.round((r.top+r.bottom)/2)})).size);ok(`${label} logo row on one line`,rows===1,'rows='+rows);
if(label!=='desktop'){
 await p.evaluate(()=>scrollTo(0,0));
 await p.click('.menu-btn');ok(`${label} menu opens`,await isOpen(p));
 await p.click('.menu a[href="#car"]');await p.waitForTimeout(200);ok(`${label} menu link closes menu`,!(await isOpen(p)));
 await p.click('.menu-btn');await p.mouse.click(160,600);await p.waitForTimeout(100);ok(`${label} tap outside closes menu`,!(await isOpen(p)));
 await p.click('.menu-btn');await p.keyboard.press('Escape');ok(`${label} Esc closes menu`,!(await isOpen(p)));
}else{
 for(const id of ['about','car','season','sponsors','contact']){await p.click(`.menu a[href="#${id}"]`);await p.waitForTimeout(150);
  const top=await p.$eval('#'+id,e=>Math.round(e.getBoundingClientRect().top));ok(`desktop nav ${id} scrolls there`,Math.abs(top)<120,'top='+top);}
 await p.evaluate(()=>scrollTo(0,0));await p.click('.nav-cta');ok('desktop nav Sponsor us',p.url().endsWith('#sponsors'));
}
const items=await p.$$('.g-item');for(let i=0;i<items.length;i++){await items[i].scrollIntoViewIfNeeded();await items[i].click();
 const open=await p.$eval('.lightbox',x=>x.getAttribute('data-open'));
 ok(`${label} gallery photo ${i+1} opens`,open==='true');await p.keyboard.press('Escape');ok(`${label} gallery photo ${i+1} closes`,await p.$eval('.lightbox',x=>x.getAttribute('data-open'))==='false');}
for(const c of await p.$$('.copy-btn')){await c.scrollIntoViewIfNeeded();await c.click();await p.waitForTimeout(100);const t=await c.textContent();ok(`${label} copy button`,/Copied|Press and hold/.test(t),t);}
await p.$eval('.form',f=>f.scrollIntoView());await p.click('.form button[type=submit]');
const bad=await p.$$eval('.form .bad',x=>x.length);ok(`${label} empty form shows 3 field errors`,bad===3,String(bad));
await p.fill('#f-name','Test');await p.fill('#f-email','bad@');await p.fill('#f-message','Hi');await p.click('.form button[type=submit]');
ok(`${label} bad email says how to fix`,/valid email/.test(await p.textContent('#f-email-err')));
await p.fill('#f-email','test@example.com');await p.click('.form button[type=submit]');await p.waitForTimeout(1200);
ok(`${label} valid form sends (test copy, not real) and says thanks`,await p.$eval('.form-done',d=>!d.hidden));
await p.evaluate(()=>scrollTo(0,3000));await p.waitForTimeout(300);ok(`${label} back-to-top appears`,await p.$eval('.to-top',e=>e.classList.contains('show')));
await p.click('.to-top');await p.waitForTimeout(500);ok(`${label} back-to-top works`,await p.evaluate(()=>pageYOffset<50));
for(const pg of ['privacy.html','terms.html','404.html']){await p.goto(U+pg);const as=await p.$$eval('a[href]',a=>a.map(x=>x.getAttribute('href')));
 for(const h of as){if(/^https?:|^mailto:/.test(h))continue;const t=h.split('#')[0]||pg;const r=await p.request.get(U+t);ok(`${label} ${pg} link ${h}`,r.status()===200,String(r.status()));}}
await ctx.close();}
ok('no JS or console errors anywhere',errs.length===0,errs.join(' | '));
console.log(R.filter(x=>x.startsWith('FAIL')).join('\n'));console.log('PASSED',R.filter(x=>x.startsWith('PASS')).length,'of',R.length);await b.close();})();
