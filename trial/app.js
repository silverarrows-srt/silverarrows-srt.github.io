/* Silver Arrows, trial 2. One picture of the real car; the camera moves over it as you scroll. */
(function(){
var d=document,root=d.documentElement;
function $(s,e){return (e||d).querySelector(s)}
function all(s,e){return [].slice.call((e||d).querySelectorAll(s))}
var track=$('.track'),stage=$('.stage'),car=$('.car'),body=$('.body'),blur=$('.blur'),scenes=all('.scene'),dims=all('.dim');
$('#race').hidden=false;
var calm=window.matchMedia('(prefers-reduced-motion: reduce)');
var K=2946/1107,W,H,step,B,poses=[],at=-2,spot=-1,cur=0,raf=0,last=0,push=0,busyRace=false,came=false;

/* where the camera is in each scene. u,v: a point on the car. x,y: where that point sits on screen. r: turn. w: how wide the car is */
function place(){
 W=stage.clientWidth;H=stage.clientHeight;step=H*1.1;
 track.style.height=Math.round(step*(scenes.length-1)+H)+'px';
 all('.track>i').forEach(function(a){a.style.top=Math.round(step*a.getAttribute('data-at'))+'px'});
 B=1107/Math.min(3,Math.max(1,window.devicePixelRatio||1));car.style.width=B+'px';car.style.height=B*K+'px';
 var wide=W/H>=.9&&W>=560,bar=$('header').offsetHeight;
 function low(e){return e.offsetTop+e.offsetHeight}
 var h=$('.hero h1'),f=$('.foot'),a=low(h)-h.offsetHeight*(wide?.17:.1),z=f.offsetTop-(wide?18:16);
 var t=Math.min(z-a,(wide?.95:2.2)*W/K),L=t*K;
 poses[0]=L>W*.97?{u:.5,v:1,x:.965,y:(a+z)/2/H,r:-90,w:t}:{u:.5,v:.5,x:.5,y:(a+z)/2/H,r:-90,w:t};
 a=low($('.race .head'));t=Math.min((H-a)*(wide?.84:.8),(wide?.74:1.25)*W/K);
 poses[1]={u:.5,v:1,x:wide?.8:.88,y:(a+H)/2/H,r:-90,w:t};
 a=$('.facts dl').offsetTop-20;
 poses[2]=wide?{u:.5,v:.66,x:.76,y:.52,r:-32,w:Math.min(H*.8,W*.5)}:{u:.5,v:.72,x:.5,y:(a-(a-bar)*.56)/H,r:-90,w:(a-bar)*1.12};
 var deals=all('.deal .big');
 function top(i){var y=deals[i].offsetTop,q=$('.what',deals[i].parentNode);if(wide&&q)y=Math.min(y,q.offsetTop);return y-(wide?H*.045:26)}
 t=(wide?1.32:2.9)*W/K;poses[3]={u:.223,v:.52,x:.5,y:(top(0)-.16*t)/H,r:-90,w:t};
 t=wide?Math.min(W*.74,1300):W*1.95;
 function wing(i,u,v,r){return {u:u,v:v,x:.5,y:(top(i)-(.995-v)*K*t-Math.abs(r)*.006*t)/H,r:r,w:t}}
 poses[4]=wing(1,wide?.36:.33,.93,4);poses[5]=wing(2,wide?.62:.66,.931,-4);poses[6]=wing(3,wide?.62:.66,.96,3);
 poses[7]={u:poses[6].u,v:.96,x:.5,y:poses[6].y+(H*1.1+K*t)/H,r:0,w:t};
}
function mix(a,b,f){return a+(b-a)*f}
function pose(p){
 var i=Math.max(0,Math.min(poses.length-2,Math.floor(p))),f=p-i,a=poses[i],b=poses[i+1];
 f=calm.matches?Math.round(f):Math.max(0,Math.min(1,(f-.16)/.68));
 if(i<6)f=f*f*f*(f*(f*6-15)+10);else f=f*f;
 return {u:mix(a.u,b.u,f),v:mix(a.v,b.v,f),x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),r:mix(a.r,b.r,f),w:a.w*Math.pow(b.w/a.w,f)};
}
function draw(){
 var q=pose(cur),s=q.w/B;
 var t='translate3d('+(q.x*W+push).toFixed(1)+'px,'+(q.y*H).toFixed(1)+'px,0) rotate('+q.r.toFixed(3)+'deg) scale('+s.toFixed(4)+') translate('+(-q.u*B).toFixed(1)+'px,'+(-q.v*B*K).toFixed(1)+'px)';
 car.style.webkitTransform=t;car.style.transform=t;
}
function goal(){var y=window.pageYOffset-track.offsetTop;return Math.max(0,Math.min(scenes.length-1,y/step))}
/* words come up when the camera has nearly landed and leave as it sets off, so they never cross */
function show(p){
 var n=Math.round(p),lit=calm.matches||Math.abs(p-n)<=.3?n:-1;
 if(n!==spot){spot=n;dims.forEach(function(e){e.classList.toggle('on',+e.getAttribute('data-at')===n)})}
 if(lit===at)return;at=lit;
 scenes.forEach(function(s,i){s.classList.toggle('on',i===lit)});
 if(lit!==1)settle();
}
function tick(t){
 raf=0;var g=goal(),dt=Math.min(64,t-last||16);last=t;
 cur=calm.matches?g:cur+(g-cur)*(1-Math.exp(-dt/110));if(Math.abs(g-cur)<.0006)cur=g;
 show(g);draw();if(cur!==g)raf=requestAnimationFrame(tick);
}
function ask(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
function smear(k){blur.style.opacity=k.toFixed(3);body.style.opacity=(k<.6?1:Math.max(.06,1-(k-.6)*2.6)).toFixed(3)}

/* the car drives in once */
function arrive(){
 if(came)return;came=true;car.classList.add('in');
 if(calm.matches||goal()>.4){draw();return}
 var t0=performance.now(),D=1150,from=-(poses[0].w*K+W*.6);
 (function f(){var k=Math.min(1,(performance.now()-t0)/D),e=1-Math.pow(1-k,4);
  push=busyRace?push:from*(1-e);if(!busyRace){smear(Math.min(1,Math.pow(1-k,3)*1.6));draw()}
  if(k<1&&!busyRace)requestAnimationFrame(f);else if(!busyRace){push=0;smear(0);draw()}})();
}

/* one lap, in the real time: off to the right, back in from the left, stopped at 1.371 seconds */
var LAP=1371,btn=$('#race'),digits=all('.clock i').filter(function(i){return i.className!=='dot'}),run=0;
function write(ms){var s=('000'+Math.round(ms)).slice(-4);digits.forEach(function(e,i){if(e.textContent!==s[i])e.textContent=s[i]})}
function settle(){if(!busyRace)return;busyRace=false;run++;push=0;smear(0);write(LAP);btn.textContent='Race again';draw()}
btn.addEventListener('click',function(){
 if(busyRace||calm.matches)return;busyRace=true;var me=++run,q=poses[1],out=W*(1-q.x)+q.w*K*1.15,back=-(W*q.x+q.w*K*.15),t0=performance.now(),wind=260;write(0);
 (function f(){if(me!==run)return;var t=performance.now()-t0-wind,k;
  if(t<0){k=1+t/wind;push=-W*.022*Math.sin(k*Math.PI/2);draw()}
  else if(t<LAP){write(t);
   if(t<700){k=t/700;push=-W*.022+(out+W*.022)*k*k*k;smear(Math.min(1,k*k*1.5))}
   else{k=(t-700)/(LAP-700);push=back*Math.pow(1-k,3);smear(Math.min(1,Math.pow(1-k,2)*1.5))}
   draw()}
  else{settle();return}
  requestAnimationFrame(f)})();
});

function size(){place();cur=goal();show(cur);draw()}
/* keyboard: a button in a scene that is not on screen brings its scene up */
scenes.forEach(function(s,i){s.addEventListener('focusin',function(){if(i!==at)window.scrollTo(0,track.offsetTop+step*i)})});
size();
window.addEventListener('scroll',ask,{passive:true});
var lw=root.clientWidth,lh=window.innerHeight;
window.addEventListener('resize',function(){if(root.clientWidth===lw&&stage.clientHeight===H)return;lw=root.clientWidth;settle();size()});
window.addEventListener('load',size);
if(d.fonts&&d.fonts.ready)d.fonts.ready.then(size);
if(location.hash&&$(location.hash.replace(/[^#\w-]/g,'')))setTimeout(function(){var e=$(location.hash.replace(/[^#\w-]/g,''));if(e.parentNode===track)window.scrollTo(0,track.offsetTop+step*e.getAttribute('data-at'))},60);
if(body.complete&&body.naturalWidth)arrive();else{body.addEventListener('load',arrive);body.addEventListener('error',function(){car.style.display='none'})}

/* ---- the form ---- */
var form=$('form'),send=$('button',form),status=$('.status',form),busy=false;
var says={n:'Add your name or company, so we know who to reply to.',e:'Add an email like name@company.com, so we can reply.',m:'Add a short message. One line is enough.'};
function check(i){var ok=i.value.trim()&&(i.id!=='e'||/^\S+@\S+\.\S+$/.test(i.value.trim()));
 $('#'+i.id+'-e').textContent=ok?'':says[i.id];if(ok)i.removeAttribute('aria-invalid');else i.setAttribute('aria-invalid','true');return ok}
var fields=['n','e','m'].map(function(i){return $('#'+i)});
fields.forEach(function(i){i.setAttribute('aria-describedby',i.id+'-e');i.addEventListener('input',function(){if(i.getAttribute('aria-invalid'))check(i)})});
form.addEventListener('submit',function(e){
 if(!window.fetch||!window.FormData)return;e.preventDefault();if(busy)return;
 var bad=fields.filter(function(i){return !check(i)});if(bad.length){bad[0].focus();return}
 busy=true;send.textContent='Sending';send.setAttribute('aria-disabled','true');status.textContent='';
 var late=new Promise(function(a,no){setTimeout(no,20000)});
 Promise.race([fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}}),late]).then(function(r){
  if(!r.ok)throw 0;var t=$('.thanks');form.hidden=true;form.style.display='none';t.hidden=false;t.focus();
 })['catch'](function(){busy=false;send.textContent='Try again';send.removeAttribute('aria-disabled');
  status.textContent='That did not send. Your message is still here. Try again, or email silverarrows.contact@gmail.com.'});
});
})();
