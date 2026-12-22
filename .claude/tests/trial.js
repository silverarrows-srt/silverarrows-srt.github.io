// Checks the trial page (trial/). Usage: node trial.js <chromium|webkit|firefox> <first size> <last size>
// Needs the repo served on port 8790. The form is always mocked: nothing is ever sent.
const pw=require('playwright');const name=process.argv[2]||'chromium',a=+(process.argv[3]||0),z=+(process.argv[4]||99);
const sizes=[[320,568],[390,664],[430,932],[600,960],[768,1024],[820,1180],[844,390],[900,700],[1024,768],[1180,820],[1440,900],[1920,1080]];
let bad=0,good=0;const ok=(c,m)=>{c?good++:(bad++,console.log('FAIL',name,m))};
(async()=>{const b=await pw[name].launch();
for(let i=a;i<=Math.min(z,sizes.length-1);i++){const [w,h]=sizes[i],t=w+'x'+h;
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1024&&name!=='firefox'});const p=await c.newPage();
 p.on('pageerror',e=>ok(0,t+' error '+e.message));p.on('console',m=>m.type()==='error'&&!/503|Failed to load/.test(m.text())&&ok(0,t+' console '+m.text()));
 let posts=0,mode='bad';await p.route('**formspree.io/**',r=>{posts++;return mode==='bad'?r.fulfill({status:503,body:'{}'}):r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})});
 p.on('request',r=>{const u=r.url();if(!/^(http:\/\/localhost:8790|data:|blob:)/.test(u)&&!/formspree/.test(u))ok(0,t+' outside request '+u)});
 await p.goto('http://localhost:8790/trial/');await p.waitForFunction(()=>/ live/.test(document.documentElement.className),null,{timeout:8000}).catch(()=>ok(0,t+' never went live'));await p.waitForTimeout(400);
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),t+' sideways scroll');
 // the front page fits: button and car on the first screen, nose on the line
 const f=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),g=r('.hero .go'),c=r('.car.on .body'),l=r('.hero .line'),n=r('#clock'),L=r('.hero .lane'),hd=r('.top');
  return{go:g.bottom<=innerHeight,nose:Math.abs(c.bottom-l.top),tail:c.top-hd.bottom,rest:r('.hero .rest').bottom-innerHeight,w:c.width,over:[...document.querySelectorAll('.hero .copy *')].filter(e=>e.children.length===0||e.tagName==='P').some(e=>{const q=document.createRange();q.selectNodeContents(e);const x=q.getBoundingClientRect();return x.right>L.left+1})}});
 ok(f.go,t+' Go below the fold');ok(f.nose<2,t+' nose off the line '+f.nose);ok(f.tail>-1,t+' tail under the bar '+f.tail);ok(f.rest<=0||h<600,t+' front text runs off '+f.rest);ok(!f.over,t+' front text over the track');
 // words never touch the car or the track, at every stop
 const H=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight),phone=w<900&&h>520;let hit='';
 for(let y=0;y<=H;y+=h*.3){await p.evaluate(v=>scrollTo(0,v),y);await p.waitForTimeout(name==='chromium'?60:110);
  const r=await p.evaluate(phone=>{const c=document.querySelector('.car.on .body');if(!c)return'no car';const b=c.getBoundingClientRect(),hd=document.querySelector('.top').offsetHeight;
   for(const e of document.querySelectorAll('main h1 span,main h2,main h3,main .copy p,main .day,main li span,figure')){if(phone&&e.closest('.pit'))continue;const q=document.createRange();q.selectNodeContents(e);const x=q.getBoundingClientRect();
    if(!x.width||x.bottom<hd||x.top>innerHeight)continue;if(x.right>b.left+b.width*.02&&x.left<b.right&&x.bottom>b.top&&x.top<b.bottom)return e.textContent.trim().slice(0,24)+' @'+Math.round(pageYOffset)}return''},phone);if(r&&!hit)hit=r}
 ok(!hit,t+' car over words: '+hit);
 // each partner stop frames that partner's logo on screen
 for(let k=1;k<5;k++){await p.evaluate(k=>{const e=document.querySelectorAll('.stop')[k],r=e.getBoundingClientRect();scrollTo(0,pageYOffset+r.top+(r.height-innerHeight)/2)},k);await p.waitForTimeout(450);
  const m=await p.evaluate(()=>{const r=[...document.querySelectorAll('.mark.on')].map(e=>e.getBoundingClientRect()),hd=document.querySelector('.top').offsetHeight;return r.length===2&&r[0].top>=hd-2&&r[0].bottom<=innerHeight&&r[0].left>=0&&r[0].right<=innerWidth&&r[0].width>30});ok(m||h<520,t+' logo frame '+k)}
 // menu links land with their heading in view
 for(const id of ['car','partners','team','season','sponsor']){await p.evaluate(i=>{location.hash='';location.hash=i},id);await p.waitForTimeout(150);
  const v=await p.evaluate(i=>{const e=document.getElementById(i).querySelector('h2').getBoundingClientRect();return e.top>=document.querySelector('.top').offsetHeight-1&&e.bottom<=innerHeight},id);ok(v,t+' #'+id+' heading not in view')}
 // Go: real lap time, no scrolling away, ends at the finish with the button ready
 await p.evaluate(()=>{history.replaceState(0,'',location.pathname);scrollTo(0,0)});await p.waitForTimeout(250);
 await p.evaluate(()=>{const c=document.getElementById('clock');window.T={};let last='';new MutationObserver(()=>{const x=c.textContent;if(x!==last){if(last==='0.000'&&!T.a)T.a=performance.now()-parseFloat(x)*1000;if(x==='1.371'&&T.a&&!T.b)T.b=performance.now();last=x}}).observe(c,{childList:true,characterData:true,subtree:true})});
 const clockY=await p.evaluate(()=>document.getElementById('clock').getBoundingClientRect().top);
 await p.click('.hero .go');await p.waitForTimeout(300);await p.mouse.wheel(0,600).catch(()=>{});await p.waitForFunction(()=>/arrive/.test(document.documentElement.className)&&!/racing/.test(document.documentElement.className),null,{timeout:9000}).catch(()=>ok(0,t+' run never ended'));await p.waitForTimeout(800);
 const g=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),f=r('.finish'),c=r('.car.on .body'),l=r('.finish .line'),b=r('.finish .go');return{lap:T.b-T.a,top:f.top,past:c.bottom-l.bottom,btn:b.bottom<=innerHeight&&b.top>0,focus:document.activeElement===document.querySelector('.finish h2'),say:document.getElementById('told').textContent,blur:document.querySelector('.blur').style.opacity}});
 ok(g.lap>1360&&g.lap<1371+130,t+' lap took '+Math.round(g.lap));ok(Math.abs(g.top)<2,t+' finish not lined up '+g.top);ok(g.past>0,t+' car not past the line');ok(g.btn,t+' finish button off screen');ok(g.focus&&/1.371/.test(g.say),t+' finish not announced');ok(+g.blur<.05,t+' car still blurred');
 ok(Math.abs(await p.evaluate(()=>document.querySelector('.plate').getBoundingClientRect().top)-clockY)<1.5,t+' number jumps at the finish');
 // Esc stops it
 await p.click('.finish [data-go]');await p.waitForTimeout(900);await p.keyboard.press('Escape');await p.waitForTimeout(200);ok(await p.evaluate(()=>!/racing/.test(document.documentElement.className)&&document.getElementById('clock').textContent==='1.371'),t+' Esc');
 // form
 await p.evaluate(()=>document.querySelector('form').scrollIntoView());await p.click('form .btn');ok(posts===0&&await p.evaluate(()=>document.querySelectorAll('[aria-invalid]').length===3&&document.activeElement.id==='n'),t+' empty form');
 await p.fill('#n','Test Co');await p.fill('#e','nope');await p.fill('#m','Hello');await p.click('form .btn');ok(posts===0&&await p.evaluate(()=>document.activeElement.id==='e'),t+' bad email');
 await p.fill('#e','a@b.co');await p.click('form .btn');await p.waitForTimeout(400);ok(posts===1&&/still here/.test(await p.textContent('.status'))&&await p.inputValue('#m')==='Hello',t+' failed send');
 mode='good';await p.click('form .btn');await p.waitForTimeout(400);ok(posts===2&&await p.isVisible('.thanks'),t+' sent');
 // sizes: tap targets and text
 const s=await p.evaluate(()=>[...document.querySelectorAll('a,button')].filter(e=>e.offsetParent&&!e.classList.contains('skip')).filter(e=>{const r=e.getBoundingClientRect();return r.height<43||r.width<43}).map(e=>e.textContent.trim()+e.getBoundingClientRect().height));ok(!s.length,t+' small targets '+s);
 await c.close()}
await b.close();console.log(name,a+'-'+z,good+' passed, '+bad+' failed')})()
