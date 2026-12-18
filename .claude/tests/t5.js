const { chromium, devices } = require('playwright');
const axeSrc = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const base='http://localhost:8790/';
(async()=>{const b=await chromium.launch();const fails=[];
for (const pg of ['','privacy.html','terms.html','404.html']) {
 for (const [w,h] of [[320,568],[375,667],[390,844],[768,1024],[820,1180],[960,800],[1024,768],[1100,800],[1180,820],[1280,800],[1440,900],[1920,1080]]) {
  const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  p.on('requestfailed',r=>errs.push('FAILED '+r.url()));
  await p.goto(base+pg,{waitUntil:'networkidle'});
  const r=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,title:document.title,desc:!!document.querySelector('meta[name=description]')}));
  if(r.sw>w) fails.push(pg+'@'+w+' overflow '+r.sw);
  if(errs.length) fails.push(pg+'@'+w+' '+errs.join(';'));
  if(w===390){
    await p.addScriptTag({content:axeSrc});
    const res=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','best-practice']});return r.violations.map(v=>v.id+'('+v.nodes.length+'):'+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | '))});
    console.log('axe', pg||'index', res.length?res:'no violations');
    console.log('title', pg||'index', '|', r.title, '| meta desc', r.desc);
  }
  await p.close();
 }
}
console.log(fails.length?'FAILS:\n'+fails.join('\n'):'all pages: no overflow, no console errors, no failed requests');
await b.close();})()
