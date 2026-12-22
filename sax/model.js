// A continuous geometric model in wheel-diameter units. X points from nose to tail.
const {cos,sin,PI,pow,abs,min,max,hypot,sign,exp}=Math, tau=2*PI
const mix=(a,b,s)=>a+(b-a)*s
const sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>{let l=hypot(...v)||1;return v.map(x=>x/l)}
const sq=v=>v*v, sp=(n,p)=>sign(n)*pow(abs(n),p)
const V=[],F=[],T=[]
// Every vertex knows which part of the car it moves with, and which sheet of
// the surface it belongs to. Sheets that meet draw a line in the drawing.
const PARTS=['body','cover','cartridge','podL','podR','bladeL','bladeR','halo','helmet','nose','wing','wheelFL','wheelFR','wheelRL','wheelRR']
const PART=[],SHEET=[]
let part=0,sheet=0
const on=name=>{part=PARTS.indexOf(name)}
function surface(n,m,fn,mat=0,tex=-1,wrap=false){
 const base=V.length,at=(i,j)=>base+j*(n+1)+i
 sheet++
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  let u=i/n,v=j/m,xyz=fn(u,v,i,j)
  V.push([...xyz,0,0,0,u,v,mat]);PART.push(part);SHEET.push(sheet)
  if(i&&j){const a=at(i-1,j-1),b=a+1,c=at(i-1,j),d=c+1;F.push(a,b,c,tex,c,b,d,tex)}
 }
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  let a=V[at(i,j)],r=V[at(i===n?(wrap?1:n):i+1,j)],l=V[at(i===0?(wrap?n-1:0):i-1,j)],b=V[at(i,min(j+1,m))],t=V[at(i,max(j-1,0))]
  let norm=unit(cross(sub(r,l),sub(b,t)))
  a[3]=norm[0];a[4]=norm[1];a[5]=norm[2]
 }
}
function section(rows,mat=0,seg=44){
 surface(seg,rows.length-1,(u,v,i,j)=>{
  let [x,b,t,w,p=.5,z=0]=rows[j],a=u*tau
  return [x,(t+b)/2+(t-b)/2*sp(cos(a),p),z+w*sp(sin(a),p)]
 },mat,-1,true)
}
function ring(profile,pos,axis,mat=0,N=72){
 surface(N,profile.length-1,(u,v,i,j)=>{
 let [z,r]=profile[j],a=tau*u
 return axis==='x'?[pos[0]+z,pos[1]+cos(a)*r,pos[2]+sin(a)*r]:[pos[0]+sin(a)*r,pos[1]+cos(a)*r,pos[2]+z]
 },mat,-1,true)
}
function ball(x,y,z,w,h,r,mat=0){
 surface(36,16,(u,v)=>[x+w*cos(tau*u)*sin(PI*v),y+h*cos(PI*v),z+r*sin(tau*u)*sin(PI*v)],mat,-1,true)
}
function quad(a,b,c,d,mat=0,tex=-1,n=3,m=3){
 surface(n,m,(u,v)=>a.map((x,i)=>mix(mix(x,b[i],u),mix(c[i],d[i],u),v)),mat,tex)
}
function tube(path,thick,width,mat=0){
 surface(22,path.length-1,(u,v,i,j)=>{
 let p=path[j],q=unit(sub(path[min(j+1,path.length-1)],path[max(0,j-1)]))
 let s=unit(cross([0,1,0],q)),t=unit(cross(q,s))
 return p.map((x,k)=>x+cos(tau*u)*s[k]*width+sin(tau*u)*t[k]*thick)
 },mat,-1,true)
}
function texture(w,h,paint){
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 let ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';paint(ctx,w,h)
 // A monochrome mip chain keeps markings legible through the camera sweep.
 const chain=[]
 for(;;){
  const pix=ctx.getImageData(0,0,w,h).data
  for(let i=0;i<pix.length;i+=4){
   let l=(pix[i]*.28+pix[i+1]*.60+pix[i+2]*.12)*pix[i+3]/255
   pix[i]=pix[i+1]=pix[i+2]=l
  }
  chain.push({w,h,pix:new Uint32Array(pix.buffer)})
  if(w<12||h<8)break
  const next=document.createElement("canvas")
  w=next.width=Math.ceil(w/2);h=next.height=Math.ceil(h/2)
  ctx=next.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(canvas,0,0,w,h);canvas=next
 }
 return T.push(chain)-1
}
export async function makeCar(){
 const marks={}
 await Promise.all(['signatric','bringcad','colossum','tempest','arrow','wordline-white'].map(async k=>{
 const a=new Image()
 await new Promise((ok,fail)=>{
  a.onload=ok;a.onerror=fail
  a.src=k==="arrow"?"images/mark-white.svg":k==="wordline-white"?"images/wordline-white.svg":"images/sponsors/"+k+".png"
 })
 marks[k]=a
 }))
 const brand=(name,w=512,h=128,y=0,height=1)=>texture(w,h,(c,w,h)=>c.drawImage(marks[name],0,-h*y*height,w,h*height))
 let signa=brand('signatric',768,115,.715,3.51),bring=brand('bringcad'),colossum=brand('colossum',512,126,.622,2.64),tempest=brand('tempest',512,135,.711,3.49)
 let arrow=brand('arrow',192,176),word=brand('wordline-white',768,75),fullT=brand('tempest',256,210)
 // Short angled flag, straight stem and foot stay distinct in a foreshortened view.
 const num=texture(160,200,c=>{
  c.beginPath();c.moveTo(26,34);c.lineTo(81,3);c.lineTo(110,3);c.lineTo(110,164)
  c.lineTo(143,164);c.lineTo(143,197);c.lineTo(25,197);c.lineTo(25,164)
  c.lineTo(66,164);c.lineTo(66,56);c.lineTo(26,76);c.fill()
 })
 let motto=texture(512,152,c=>{c.font='900 67px Arial';c.fillText('GREATNESS',256,41);c.fillText('ENGINEERED',256,114)})
 // Axles, tyres with rolled shoulders, machined inner lip and recessed carbon discs
 for(let [x,z] of [[-2.17,.69],[1.73,.81]]){
 on('body')
 ring([[-z,.135],[z,.135]],[x,.5,0],'z',3,32)
 for(let s of [-1,1]){
 on('wheel'+(x<0?'F':'R')+(s>0?'L':'R'))
 const spin=(pf,m)=>ring(pf.map(([a,b])=>[a*s,b]),[x,.5,z*s],'z',m,96)
 spin([[-.29,.001],[-.29,.4],[-.29,.473],[-.287,.49],[-.275,.498],[-.25,.5],[-.17,.5],[0,.5],[.21,.5],[.258,.5],[.276,.497],[.287,.489],[.29,.476],[.29,.46],[.29,.416],[.29,.405],[.288,.39],[.282,.382],[.27,.379],[.2,.379]],1)
 spin([[.24,.379],[.266,.379],[.276,.376],[.273,.367],[.254,.364],[.231,.364],[.199,.364],[.181,.364]],3)
 spin([[.181,.365],[.188,.357],[.196,.349],[.199,.337],[.200,.305],[.201,.244],[.202,.135],[.202,0]],7)
 spin([[.289,.451],[.291,.451],[.2915,.454],[.289,.454]],1)
 // Too fine to draw. Sheet 0 is left out of the line drawing.
 for(let i=SHEET.length-1;SHEET[i]===sheet;i--)SHEET[i]=0
 }
 }
 // The monocoque and cylindrical cartridge fairing
 on('body')
 section([[-2.79,.35,.41,.127],[-2.69,.32,.51,.154],[-2.56,.301,.53,.171],[-2.17,.28,.78,.234],[-1.71,.185,.937,.343,.37],[-1.25,.13,.998,.413,.4],[-.8,.13,1.01,.439],[.45,.126,1.018,.474,.36],[1.09,.12,1.02,.502],[1.85,.12,1.04,.5],[2.818,.12,1.04,.5,.28]],0)
 // A recessed centre slot between the two lower lands of the tail.
 const tail=[[0,.304],[.098,.304],[.105,.298],[.105,.12],[.33,.12],[.422,.123],[.469,.134],[.488,.158],[.496,.221],[.496,.91],[.482,1.004],[.424,1.04],[0,1.04]]
 for(const s of [-1,1]){
  surface(tail.length-1,3,(u,v,i,j)=>{
    const [z,y]=tail[i],x=[2.77,2.83,3.048,3.062][j]
    return [x,y,s*z]
  })
  // Split the vertical face into two strips so no polygon spans the open slot.
  const edge=[[0,.304,1.04],[.098,.304,1.04],[.105,.298,1.04],[.105,.12,1.04],[.33,.12,1.04],[.422,.123,1.04],[.469,.134,1.013],[.488,.158,.969],[.496,.221,.91]]
  surface(edge.length-1,3,(u,v,i)=>[3.062,mix(edge[i][1],edge[i][2],v),s*edge[i][0]],2)
  quad([2.821,.32,0],[2.821,.32,.11*s],[2.821,.122,0],[2.821,.122,.11*s],5)
 }
 // The cartridge spine blends into the flat deck with a shallow waist.
 on('cover')
 const spine=[[-.54,1.008,.283],[-.36,1.048,.306],[-.14,1.074,.334],[.04,1.11,.346],[.24,1.172,.361],[.45,1.263,.374],[.72,1.39,.383],[.91,1.476,.392],[1.086,1.54,.401],[1.214,1.568,.407],[1.33,1.58,.409],[1.58,1.585,.41],[1.97,1.585,.41],[2.4,1.585,.41],[2.914,1.585,.41],[3.037,1.585,.41],[3.055,1.576,.405],[3.063,1.562,.389]]
 surface(64,spine.length-1,(u,v,i,j)=>{
  const [x,h,w]=spine[j],a=(u-.5)*PI*1.15
  return [x,.964+(h-.964)*(.31+.69*cos(a)),w*sin(a)]
 })
 for(let s of [-1,1]){
  surface(8,spine.length-1,(u,v,i,j)=>{
   const [x,h,w]=spine[j],low=.964+(h-.964)*.149
   return [x,low-(low-.975)*u-.04*u*u,s*(.9724*w+(.488-.9724*w)*u**2)]
  })
 }
 surface(64,1,(u,v)=>[3.063,mix(.964+.598*(.31+.69*cos((u-.5)*PI*1.15)),.947,v),.389*sin((u-.5)*PI*1.15)*(1-v)],2)
 on('body')
 section([[.11,.84,.97,.386],[.3,.844,1.032,.394],[1.26,.852,1.066,.43],[3.057,.87,1.068,.422],[3.062,.91,.944,.132]],0,28)
 on('cover')
 ring([[3.06,.294],[3.084,.301],[3.1,.282],[3.1,.242]],[0,1.17,0],'x',3)
 // The gas cartridge. Its round shoulder and long body sit inside the cover.
 on('cartridge')
 ring([[1.42,0],[1.424,.06],[1.44,.12],[1.47,.18],[1.52,.234],[1.58,.266],[1.65,.28],[1.75,.284],[2.4,.284],[2.98,.284],[3.05,.28],[3.084,.265]],[0,1.17,0],'x',4)
 ring([[3.084,.265],[3.152,.261],[3.2,.247],[3.25,.218],[3.32,.17],[3.38,.148],[3.514,.144],[3.528,.141],[3.537,.132],[3.54,.119],[3.539,.11],[3.536,.105]],[0,1.17,0],'x',4)
 ring([[3.536,.106],[3.533,.102],[3.54,.097],[3.544,.090],[3.545,.078],[3.545,0]],[0,1.17,0],'x',9)
 on('body')
 quad([3.07,.769,.333],[3.07,.769,-.333],[3.07,.567,.333],[3.07,.567,-.333],0,motto)
 for(let s of [-1,1]){
 // Sidepods with inclined lower returns
 on(s>0?'podL':'podR')
 let rows=[[-1.57,.37,.83,.918],[-1.554,.328,.86,.928],[-1.495,.315,.891,.94],[-1.34,.295,.933,.968],[-1.01,.24,.956,1.001],[-.58,.163,.965,1.032],[-.27,.118,.973,1.05],[.72,.118,.984,1.075],[1.088,.118,.99,1.082],[1.115,.128,.982,1.083],[1.121,.145,.962,1.063]]
 const pod=([x,b,t,z])=>[[.32,b],[z-.054,b],[z-.018,b+.006],[z-.003,b+.016],[z,b+.032],[z,t-.045],[z-.004,t-.019],[z-.013,t-.008],[z-.034,t],[.35,t],[.33,t-.03],[.32,b]]
 surface(11,rows.length-1,(u,v,i,j)=>{let r=rows[j],p=pod(r)[i];return [r[0],p[1],p[0]*s]})
 for(let r of [rows[0],rows[rows.length-1]]){
 let [x,b,t,z]=r
 surface(11,1,(u,v,i)=>{let p=pod(r)[i];return [x,mix(p[1],b+.2,v),s*mix(p[0],.61,v)]},2)
 }
 on('body')
 section([[-1.62,.119,.18,.4,.3,s*.49],[-1.59,.11,.335,.435,.3,s*.49],[-1.34,.11,.314,.468,.3,s*.49],[-.84,.11,.264,.52,.3,s*.49],[-.25,.11,.12,.536,.4,s*.49]],2,24)
 on(s>0?'podL':'podR')
 let top=(x,z)=>[x,.979+.012*x,z*s]
 quad(top(s>0?-1.13:.917,.591),top(s>0? 0.917:-1.13,.591),top(s>0?-1.13:.917,.893),top(s>0? 0.917:-1.13,.893),0,signa)
 on('body')
 // A short bridge carries the aft fairing into the monocoque.
 section([[2.352,.132,.76,.124,.24,s*.493],[2.58,.124,.676,.123,.26,s*.493],[2.81,.124,.576,.112,.27,s*.493],[3.056,.122,.337,.109,.28,s*.493]],2,20)
 // Rear wheel fairings
 section([[2.333,.38,.41,.02,.27,s*.803],[2.334,.13,.806,.265,.27,s*.803],[2.37,.12,.806,.27,.26,s*.809],[2.59,.12,.715,.27,.25,s*.809],[2.8,.12,.61,.264,.24,s*.809],[2.97,.12,.488,.26,.2,s*.809],[3.04,.12,.377,.26,.24,s*.809],[3.06,.13,.36,.244,.26,s*.809],[3.061,.21,.22,.001,.6,s*.809]],0,32)
 // Rear winglets and reverse-curved support
 on(s>0?'bladeL':'bladeR')
 const foil=[[.32,1.32,.19,.012],[.44,1.351,.202,.011],[.53,1.362,.206,.011],[.735,1.383,.217,.016],[.954,1.412,.237,.019],[1.062,1.47,.238,.024],[1.116,1.554,.242,.031],[1.124,1.68,.243,.032],[1.139,1.757,.246,.032],[1.17,1.81,.247,.03],[1.224,1.832,.246,.024],[1.292,1.842,.221,.011],[1.317,1.843,.18,.002]]
 surface(28,foil.length-1,(u,v,i,j)=>{let [z,y,w,d]=foil[j],p=foil[max(0,j-1)],q=foil[min(foil.length-1,j+1)],ang=Math.atan2(q[1]-p[1],q[0]-p[0]),x=sp(cos(tau*u),.76),h=sin(tau*u)*d*(1.22-x*.75);return [2.82+x*w,y+h*cos(ang)+.045*x,(z-h*sin(ang))*s]},0,-1,true)
 surface(36,10,(u,v)=>{let x=sp(cos(u*tau),.78);return [2.819+x*.247,1.844+.045*x+.048*sin(tau*u)*(1-x*.72),(1.228-.78*v)*s]},0,-1,true)
 for(let z of [1.228,.448])surface(36,1,(u,v)=>{let x=sp(cos(u*tau),.78)*(1-v);return [2.819+x*.247,1.844+.045*x+.048*sin(tau*u)*(1-x*.72)*(1-v),z*s]},2,-1,true)
 // Upright when seen from the nose, as on the real car.
 surface(14,9,(u,v)=>{let x=(.5-v)*1.07;return [2.819+x*.247,1.849+.045*x+.048*Math.sqrt(1-sq(pow(abs(x),1/.78)))*(1-x*.72),s>0?.49+u*.65:u*.65-1.14]},0,s>0?bring:tempest)
 }
 // Front wing and swept tips
 on('wing')
 const wing=(u,v)=>[-3.55+v*.77,.169+.206*v**2.68+.011*cos(u*PI)+.026*exp(-sq((abs(u)-.18)*8))*(1-v),(.838+.13*v**3)*u]
 for(let s of [-1,1]){
 surface(16,12,(u,v)=>wing(s*u,v))
 surface(16,12,(u,v)=>{let p=wing(s*u,v);p[1]-=.023+.045*sin(v*PI);return p},2)
 for(let e of [0,1])surface(16,1,(u,v)=>{let p=wing(s*u,e);p[1]-=.023*v;return p},3)
 surface(24,18,(u,v)=>{let x=sp(cos(tau*u),.42),z=.823+.13*v**3;let yy=.102+.164*v**1.5+.244*v**6;return [-3.55+v*.77,.101+(1+x)/2*yy,s*(z+.022*sp(sin(tau*u),.45))]},0,-1,true)
 for(let v of [0,1])quad([-3.55+v*.77,.203+.408*v,s*(.801+.13*v)],[-3.55+v*.77,.203+.408*v,s*(.845+.13*v)],[-3.55+v*.77,.1,s*(.801+.13*v)],[-3.55+v*.77,.1,s*(.845+.13*v)],2)
 for(let [start,stop,tag] of [[.17,s===1? 0.337:.276,s===1?tempest:signa],[.555,s===1? 0.709:.695,s===1?colossum:bring]])surface(14,6,(u,v)=>{let p=wing(s*.534+(u-.5)*.545,mix(stop,start,v));p[1]+=.005;return p},0,tag)
 }
 on('nose')
 const noseRows=[[-3.551,.155,.191,.022],[-3.523,.156,.216,.065],[-3.47,.158,.246,.088],[-3.23,.147,.339,.13],[-2.87,.196,.496,.174],[-2.75,.237,.552,.188],[-2.49,.312,.667,.202],[-2.071,.529,.849,.252],[-1.699,.629,.96,.316],[-1.51,.689,.989,.372],[-1.36,.704,1.001,.389],[-1.21,.79,1.002,.392],[-1.07,.83,.993,.381],[-.94,.905,.98,.331],[-.89,.924,.952,.266]]
 section(noseRows.map(r=>r.concat(.225)),0,48)
 function atop(x,z){
  let j=noseRows.findIndex(r=>r[0]>x),p=noseRows[j-1],q=noseRows[j]
  return [x,mix(p[2],q[2],(x-p[0])/(q[0]-p[0]))+.006,z]
 }
 for(let [x,h,w,t] of [[-3.408,.108,.104,arrow],[-3.201,.072,.206,signa],[-3.075,.073,.209,colossum],[-2.939,.069,.232,bring],[-2.815,.071,.233,tempest],[-2.309,.337,.266,num]])surface(10,8,(u,v)=>atop(x+h*(1-v),(u-.5)*w),0,t)
 // Halo, upright, helmet and visor
 on('body')
 ball(-.79,.992,0,.764,.052,.352,2)
 on('helmet')
 ball(-.538,1.158,0,.26,.258,.213,8)
 surface(28,5,(u,v)=>{let a=(u-.5)*3.47,b=(v-.46)*(.41+.208*sin(PI*u))+.025*cos(a);return [-.538-.269*cos(a)*cos(b),1.162+.276*sin(b),.222*sin(a)*cos(b)]},3)
 on('halo')
 let rails=[];for(let s of [-1,1]){
 let rail=[[-1.89,1.329,0],[-1.875,1.329,.088*s],[-1.825,1.328,.177*s],[-1.748,1.325,.246*s],[-1.648,1.321,.291*s],[-1.533,1.318,.307*s],[-1.129,1.298,.314*s],[-.715,1.276,.328*s],[-.315,1.26,.333*s],[-.11,1.25,.33*s],[.02,1.244,.323*s],[.139,1.236,.295*s],[.23,1.205,.242*s],[.294,1.151,.204*s],[.34,1.077,.189*s],[.383,.987,.189*s]]
 section([[-.193,.991,1.014,.075,.38,.286*s],[-.135,.977,1.238,.073,.47,.29*s],[-.063,.974,1.252,.072,.46,.289*s],[.076,.965,1.239,.083,.47,.273*s],[.212,.947,1.212,.089,.5,.247*s],[.356,.922,1.14,.066,.58,.227*s]],0,24)
 rails.push(rail)
 }
 const path=[...rails[0].reverse(),...rails[1].slice(1)]
 // Hermite fillets eliminate straight segments around the cockpit hoop.
 const rounded=[]
 for(let i=0;i<path.length-1;i++){
  const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(path.length-1,i+2)]
  const len=hypot(...sub(c,b)),left=unit(sub(c,a)),right=unit(sub(d,b))
  for(let f=0;f<4;f++){
    const t=f/4
    rounded.push(b.map((n,k)=>mix(n,c[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*left[k]-t*right[k])))
  }
 }
 tube([...rounded,path[path.length-1]],.05,.043)
 section([[-1.77,.90,1.006,.128],[-1.72,.90,1.074,.112],[-1.648,.91,1.314,.091],[-1.584,.91,1.314,.084],[-1.47,.961,1.053,.108],[-1.43,.963,.99,.103]],0,26)
 // Silver team chevrons hug the cartridge shell
 on('cover')
 for(let s of [-1,1]){
 function wrap(x,a){return [x,1.1565+.433*cos(a),s*.415*sin(a)]}
 surface(7,22,(u,v)=>wrap(1.358+abs(v-.5)*1.033+(.198-.194*abs(2*v-1))*u,.49+v*1.24),6)
 surface(8,8,(u,v)=>wrap(s>0?1.946+u*.583:2.529-u*.583,1.075+.143*v),0,word)
 }
}
export {V,F,T,PART,SHEET,PARTS}
