const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[1440,900],[1180,820],[820,1180]]){
const p=await b.newPage({viewport:{width:w,height:h}});
await p.goto('http://localhost:8790/',{waitUntil:'load'});await p.waitForTimeout(400);
const info=await p.evaluate(()=>({cls:document.documentElement.className,fh:document.querySelector('.footer').offsetHeight,max:document.documentElement.scrollHeight-innerHeight}));
console.log(w,JSON.stringify(info));
let i=0;for(const d of [Math.round(info.fh*0.9),Math.round(info.fh*0.45),0]){await p.evaluate(y=>window.scrollTo(0,y),info.max-d);await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const f=document.querySelector('.footer').getBoundingClientRect();const m=document.querySelector('main').getBoundingClientRect();return {ft:Math.round(f.top),fb:Math.round(f.bottom),mb:Math.round(m.bottom)}});console.log(' d',d,JSON.stringify(r));
await p.screenshot({path:`ft-${w}-${i++}.png`});}
await p.close();}
await b.close();})();
