// The trial design. node trial.js <chromium|webkit|firefox> <first size> <last size>. Server on port 8790 from the repo root.
const pw=require('playwright');
const sizes=[[320,568],[390,664],[430,932],[600,960],[768,1024],[820,1180],[844,390],[900,700],[1024,768],[1180,820],[1440,900],[1920,1080]];
(async()=>{const [eng,a,z]=[process.argv[2]||'chromium',+(process.argv[3]||0),+(process.argv[4]||11)];let ok=0,bad=0;
const t=(c,m)=>{if(c)ok++;else{bad++;console.log('  FAIL',m)}};const b=await pw[eng].launch();
for(let i=a;i<=z;i++){const [w,h]=sizes[i],n=eng+' '+w+'x'+h+' ';const p=await b.newPage({viewport:{width:w,height:h}});
 const err=[],out=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));p.on('request',r=>{if(!/^(http:\/\/localhost:8790|data:)/.test(r.url()))out.push(r.url())});
 let posts=0,fail=true;await p.route('https://formspree.io/**',r=>{posts++;return r.fulfill({status:fail?500:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'})});
 await p.goto('http://localhost:8790/trial/');await p.addStyleTag({content:'html{scroll-behavior:auto!important}'});await p.waitForTimeout(1350);
 t(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),n+'sideways scroll');
 const step=await p.evaluate(()=>document.querySelector('.stage').clientHeight*1.1);
 for(let s=0;s<8;s++){await p.evaluate(y=>scrollTo(0,y),step*s);await p.waitForTimeout(820);
  const r=await p.evaluate(s=>{const on=[].slice.call(document.querySelectorAll('.scene.on')),e=on[0],W=innerWidth,H=document.querySelector('.stage').clientHeight,B=document.querySelector('header').offsetHeight,o={n:on.length,i:[].indexOf.call(document.querySelectorAll('.scene'),e),off:[],hit:[]};
   const cx=document.createElement('canvas').getContext('2d');function ink(x){cx.font=getComputedStyle(x).fontSize+' Poster';const w=x.textContent.trim(),L=w.split(' '),f=cx.measureText(w),q=cx.measureText(L[L.length-1]);return{a:f.fontBoundingBoxAscent-f.actualBoundingBoxAscent,b:f.fontBoundingBoxDescent-q.actualBoundingBoxDescent}}
   const c=[].slice.call(e.querySelectorAll('.m b,.fade')).filter(x=>x.offsetWidth).map(x=>{const g=document.createRange();g.selectNodeContents(x);const q=(x.tagName==='A'||x.tagName==='BUTTON'?x:g).getBoundingClientRect(),big=x.tagName==='B',m=big?ink(x):{a:0,b:0};return{t:x.textContent.trim().slice(0,20),l:q.left,r:q.right,a:q.top+m.a,b:q.bottom-m.b,under:!!x.closest('.under')}});
   c.forEach(x=>{if(x.l<-1||x.r>W+1||x.a<B-2||x.b>H+2)o.off.push(x.t+' '+[x.l,x.r,x.a,x.b].map(Math.round))});
   c.forEach((x,i)=>c.forEach((y,j)=>{if(j>i&&Math.min(x.r,y.r)-Math.max(x.l,y.l)>3&&Math.min(x.b,y.b)-Math.max(x.a,y.a)>5)o.hit.push(x.t+' / '+y.t)}));
   const k=document.querySelector('.body').getBoundingClientRect();if(s!==2&&s<7)c.forEach(x=>{if(!x.under&&Math.min(x.r,k.right)-Math.max(x.l,k.left)>4&&Math.min(x.b,k.bottom)-Math.max(x.a,k.top)>h())o.hit.push('car / '+x.t)});function h(){return s===3?k.height*.09:s>3?k.width*.06:6}
   o.car=k.bottom>B&&k.top<H&&k.right>0&&k.left<W;o.dim=document.querySelectorAll('.dim.on').length;return o},s);
  t(r.n===1&&r.i===s,n+'scene '+s+' is not the one showing '+JSON.stringify(r));t(!r.off.length,n+'scene '+s+' words off screen: '+r.off);t(!r.hit.length,n+'scene '+s+' overlap: '+r.hit);t(r.car===(s<7),n+'scene '+s+' car');t(r.dim===(s>2&&s<7?1:0),n+'scene '+s+' light')}
 // words never cross between scenes
 await p.evaluate(y=>scrollTo(0,y),step*3.5);await p.waitForTimeout(900);t(await p.evaluate(()=>!document.querySelector('.scene.on')),n+'words showing in between');
 // a lap in the real time
 await p.evaluate(y=>scrollTo(0,y),step);await p.waitForTimeout(1100);
 const lap=await p.evaluate(()=>new Promise(r=>{const c=document.querySelector('.clock'),b=document.querySelector('#race'),read=()=>c.textContent.trim();let t0=0,top=0;b.click();(function f(){const v=parseFloat(read());if(v>0&&!t0)t0=performance.now()-v*1000;top=Math.max(top,v);if(b.textContent==='Race again')r({ms:performance.now()-t0,v:read(),top});else requestAnimationFrame(f)})()}));
 t(lap.v==='1.371'&&lap.top<=1.371&&lap.ms>1340&&lap.ms<1520,n+'lap '+JSON.stringify(lap));
 // links in the page
 for(const id of ['car','partners','tempest','team','season','sponsor']){await p.evaluate(i=>{location.hash='';location.hash=i},id);await p.waitForTimeout(700);
  t(await p.evaluate(i=>{const e=document.getElementById(i);if(e.hasAttribute('data-at'))return Math.abs(pageYOffset-e.getAttribute('data-at')*document.querySelector('.stage').clientHeight*1.1)<70&&!!document.querySelector('.scene.on');return Math.abs(e.getBoundingClientRect().top-document.querySelector('header').offsetHeight)<6||pageYOffset+innerHeight>=document.documentElement.scrollHeight-4},id),n+'link #'+id)}
 // form
 await p.click('form button');t(posts===0&&await p.evaluate(()=>document.activeElement.id==='n'&&document.querySelector('#n-e').textContent.length>5),n+'empty form');
 await p.fill('#n','Test');await p.fill('#e','a@b.co');await p.fill('#m','Hello');await p.click('form button');await p.waitForTimeout(250);t(posts===1&&await p.evaluate(()=>/did not send/.test(document.querySelector('.status').textContent)&&document.querySelector('#m').value==='Hello'),n+'form error');
 fail=false;await p.click('form button');await p.waitForTimeout(250);t(posts===2&&await p.evaluate(()=>!document.querySelector('.thanks').hidden),n+'form sent');
 t(await p.evaluate(()=>[].slice.call(document.querySelectorAll('a:not(.skip),button')).filter(e=>e.offsetWidth&&e.offsetHeight<44).map(e=>e.textContent.trim()+e.offsetHeight)).then(l=>l.length?(console.log('  small',l),false):true),n+'tap size');
 const real=err.filter(e=>!/500/.test(e));t(!real.length,n+'errors '+real);t(!out.filter(u=>!/formspree/.test(u)).length,n+'outside '+out);await p.close()}
console.log(eng,a+'-'+z,ok+' passed, '+bad+' failed');await b.close()})();
