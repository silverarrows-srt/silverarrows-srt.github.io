/* The page is the 20 metre track. One picture of the car stays on screen and
   the track moves under it. "Go" runs the whole thing in the car's best lap. */
(function(){
'use strict';
var d=document,root=d.documentElement,$=function(s,p){return (p||d).querySelector(s)},all=function(s,p){return [].slice.call((p||d).querySelectorAll(s))};
var LAP=1371,RATIO=2946/1107;                       // the lap in ms, the car's length over its width
var calm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var near=$('.car.near'),close=$('.car.close'),blur=$('.blur'),sharp=$('.near .body'),run=$('.run'),clock=$('#clock');
var hero=$('.hero'),finish=$('.finish'),pit=$('.pit'),stops=all('.stop'),marks=all('.mark');
var vw,vh,base,poses,cap,racing=false,frame=0,lastS=0,lastT=0,speed=0,lead=0,live=false;

/* where each partner's logos are on the car: left, top, right, bottom (0 to 1) */
var spots=[null,
 [[.145,.375,.31,.665],[.685,.372,.85,.66]],
 [[.19,.912,.44,.948],[.42,.873,.57,.892]],
 [[.565,.912,.79,.95],[.43,.892,.56,.906]],
 [[.565,.945,.805,.982],[.41,.854,.575,.874]]];
/* what the camera looks at in each stop: across, along, and how close on a phone */
var looks=[[.5,.6,.86],[.5,.52,.98],[.33,.92,1.5],[.66,.92,1.5],[.66,.94,1.5]];

function top(e){var y=0;while(e){y+=e.offsetTop;e=e.offsetParent}return y}
function ease(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t)}
function mix(a,b,t){return a+(b-a)*t}

/* 1, 2, 3 ... beside the track, big figures on it every 5 metres */
function metres(){
 var m=$('.metres'),a=top($('.hero .line')),b=top($('.finish .line')),h='',i;
 m.style.top=a+'px';m.style.height=b-a+'px';
 if(!m.firstChild){for(i=1;i<20;i++)h+='<i style="top:'+i*5+'%">'+i+'\u00a0m</i>'+(i%5?'':'<b style="top:'+i*5+'%">'+i+'</b>');m.innerHTML=h}
 var p=top(pit),q=p+pit.offsetHeight;             // no painted figures where the car is close
 all('b',m).forEach(function(e){var y=top(e);e.style.visibility=y>p-vh0()*.4&&y<q?'hidden':''});
}
function vh0(){return hero.offsetHeight}

function size(car,w){car.style.width=w+'px';car.style.height=w*RATIO+'px'}
function measure(){
 var L=$('.hero .lane').getBoundingClientRect(),P=$('.pit .lane').getBoundingClientRect(),head=$('.top').offsetHeight;
 vw=root.clientWidth;vh=hero.offsetHeight;
 var slim=$('.team .lane').getBoundingClientRect(),view=window.innerHeight,nose=top($('.hero .line'));
 var w=Math.min(L.width*.76,(nose-head-6)/RATIO),w2=Math.min(slim.width*.76,w);
 var phone=P.width>vw*.9,pw=P.width*.86;
 function lane(r,w){return {x:r.left+r.width/2,w:w,n:nose}}
 function look(i){var l=looks[i],w=phone?P.width*l[2]:pw,cx=P.left+P.width/2,cy=phone?view*.36:view*(i>1?.6:.52);
  return {x:cx-((phone?l[0]:.5)-.5)*w,w:w,n:cy+(1-l[1])*w*RATIO,m:i}}
 var start=lane(L,w),track=lane(slim,w2),pt=top(pit),pb=pt+pit.offsetHeight;
 // [scroll position where the pose is reached, the one it holds until, pose]
 poses=[[0,0,start],[vh*.7,pt-vh*.42,track]];
 stops.forEach(function(s,i){var c=top(s)+s.offsetHeight/2-view/2,h=vh*(i?.2:.12);poses.push([c-h,c+h,look(i)])});
 poses.push([pb-vh*.86,top(finish)-vh*.62,track],[top(finish)-vh*.12,1e9,start]);
 cap=top($('.finish .line'))+vh*.18;                 // the car stops just past the finish line
 // held at the picture's own size, never larger, so old tablets do not run out of memory
 base=w;size(near,w);close.w=Math.min(phone?P.width*1.5:pw,1107/(window.devicePixelRatio||1));size(close,close.w);
 metres();
}
function poseAt(s){
 for(var i=1;i<poses.length;i++){
  var a=poses[i-1],b=poses[i];
  if(s<=a[1])return a[2];
  if(s<b[0]){var t=ease((s-a[1])/(b[0]-a[1])),p=a[2],q=b[2];
   return {x:mix(p.x,q.x,t),w:p.w*Math.pow(q.w/p.w,t),n:mix(p.n,q.n,t),m:t<.25?p.m:t>.75?q.m:0}}
 }
 return poses[poses.length-1][2];
}
var shown=-1,isClose=null;
function mark(i){
 i=i||0;if(i===shown)return;shown=i;
 marks.forEach(function(m,k){var r=spots[i]&&spots[i][k];m.className=m.className.replace(' on','');if(!r)return;
  m.style.left=r[0]*100+'%';m.style.top=r[1]*100+'%';m.style.width=(r[2]-r[0])*100+'%';m.style.height=(r[3]-r[1])*100+'%';m.className+=' on'});
}
function put(x,w,n,b){
 var c=w>base*1.12,car=c?close:near,k=w/(c?close.w:base);if(c&&close.k!==close.w){close.k=close.w;marks.forEach(function(m){m.style.borderWidth=Math.max(1.5,3*close.w/w).toFixed(1)+'px'})}
 if(c!==isClose){isClose=c;near.className='car near'+(c?'':' on');close.className='car close'+(c?' on':'')}
 var t='translate3d('+(x-w/2).toFixed(2)+'px,'+(n-w*RATIO).toFixed(2)+'px,0) scale('+k.toFixed(5)+')';
 car.style.webkitTransform=t;car.style.transform=t;
 if(!c){blur.style.opacity=b.toFixed(3);sharp.style.opacity=(b<.6?1:Math.max(.05,1-(b-.6)*3.2)).toFixed(3)}
}
function draw(now){
 frame=0;if(!live||racing)return;
 var s=Math.max(0,window.pageYOffset),dt=Math.min(64,Math.max(1,now-lastT)),v=lastT?(s-lastS)/dt:0;
 if(dt>50)v=0;lastS=s;lastT=now;
 speed+=(v-speed)*(1-Math.exp(-dt/70));if(Math.abs(speed)<.004)speed=0;
 var p=poseAt(s),want=Math.max(-.05*vh,Math.min(.07*vh,speed*vh*.022));if(p.m!=null)want=0;
 lead+=(want-lead)*(1-Math.exp(-dt/90));if(Math.abs(lead)<.15)lead=0;
 mark(p.m);put(p.x,p.w,Math.min(p.n+lead,cap-s),Math.min(.85,Math.max(0,Math.abs(speed)-1.4)/5));
 if(speed||lead)ask();
}
function ask(){if(!frame)frame=requestAnimationFrame(draw)}
function onScroll(){if(!frame){lastT=0;ask()}}

/* ---- Go: the page from start to finish in 1.371 seconds ---- */
var strip=all('.lines'),begin=$('.run .begin'),end=$('.run .end'),raf=0,plate=$('.finish h2'),told=$('#told');
function hold(e){if(racing&&e.cancelable)e.preventDefault()}
function keys(e){if(!racing)return;if(e.keyCode===27)stop(false);else if(e.keyCode!==9)e.preventDefault()}
function move(e,y){var t='translate3d(0,'+y.toFixed(1)+'px,0)'+(e===strip[1]?' scaleX(-1)':'');e.style.webkitTransform=t;e.style.transform=t}
function go(){
 if(racing)return;
 if(!live||calm.matches){land();return}
 window.scrollTo(0,0);root.className=root.className.replace(' arrive','');racing=true;speed=lead=0;mark(0);
 root.className+=' racing';clock.textContent='0.000';
 var p=poses[0][2],WIND=640,STOP=620,DIST=vh*13,t0=0;
 move(begin,p.n);move(end,-200);put(p.x,p.w,p.n,0);
 // share of the track covered after u of the lap: a hard launch, then flat out
 function far(u){var k=7;return (u-(1-Math.exp(-k*u))/k)/(1-(1-Math.exp(-k))/k)}
 function step(now){
  if(!racing)return;if(!t0)t0=now;
  var t=now-t0-WIND,u=t/LAP,y=p.n,b=0,line=p.n,on=0,x=p.x;
  if(t<0){y=p.n-vh*.035*ease(1+t/WIND);clock.textContent='0.000'}
  else if(u<1){
   on=Math.min(1,u*7);var back=vh*.035*Math.max(0,1-u*9);
   y=p.n-back+vh*.045*Math.sin(Math.PI*u);b=Math.min(.92,u*5);
   clock.textContent=(Math.floor(t)/1000).toFixed(3);
   var gone=far(u)*DIST;move(begin,p.n-gone);move(end,p.n+DIST-gone);
   move(strip[0],-(gone%(vh*1.6)));move(strip[1],-((gone*1.37)%(vh*1.6)));
  }else{
   clock.textContent='1.371';var q=Math.min(1,(t-LAP)/STOP),o=1-Math.pow(1-q,3);
   b=.92*(1-ease(q*1.5));on=1-ease(q*1.4);move(end,p.n-vh*.18*o);move(begin,-300);
   if(q===1){put(p.x,p.w,p.n,0);stop(true);return}
  }
  strip[0].style.opacity=on;strip[1].style.opacity=on*.8;put(x,p.w,y,b);
  raf=requestAnimationFrame(step);
 }
 raf=requestAnimationFrame(step);
}
function stop(done){
 cancelAnimationFrame(raf);racing=false;strip[0].style.opacity=strip[1].style.opacity=0;
 root.className=root.className.replace(' racing','');clock.textContent='1.371';
 if(done)land();else{lastT=0;ask()}
}
function land(){
 root.className+=root.className.indexOf('arrive')<0?' arrive':'';
 window.scrollTo(0,top(finish));speed=lead=0;lastT=0;ask();
 try{plate.focus({preventScroll:true})}catch(e){}
 told.textContent='';setTimeout(function(){told.textContent='Finished in 1.371 seconds.'},60);
}
all('[data-go]').forEach(function(b){b.addEventListener('click',go)});
['wheel','touchmove'].forEach(function(n){window.addEventListener(n,hold,{passive:false})});
window.addEventListener('keydown',keys);

/* ---- set up: only when the pictures are in and motion is welcome ---- */
function ready(i){return new Promise(function(ok,no){if(i.complete&&i.naturalWidth)ok();else{i.addEventListener('load',ok);i.addEventListener('error',no)}})}
function turnOn(){
 if(calm.matches){if(live){live=false;root.className=root.className.replace(' live','')}metres();return}
 ready(sharp).then(function(){
  if(calm.matches||live)return;live=true;root.className+=' live';measure();lastT=0;ask();
 },function(){});
}
if(window.requestAnimationFrame&&window.Promise)turnOn();
if(calm.addListener)calm.addListener(turnOn);
metres();
var lastW=root.clientWidth;
function again(){if(racing&&root.clientWidth!==lastW)stop(false);lastW=root.clientWidth;if(racing)return;if(live)measure();else metres();lastT=0;isClose=null;ask()}
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',again);window.addEventListener('load',again);
if(d.fonts&&d.fonts.ready)d.fonts.ready.then(again);

/* the big figures stretch out as they arrive */
var figures=all('.fact .num');
if(window.IntersectionObserver&&!calm.matches){
 var io=new IntersectionObserver(function(l){l.forEach(function(e){if(e.isIntersecting){e.target.className='num';io.unobserve(e.target)}})},{rootMargin:'0px 0px -22% 0px'});
 figures.forEach(function(f){f.className='num thin';io.observe(f)});
}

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
