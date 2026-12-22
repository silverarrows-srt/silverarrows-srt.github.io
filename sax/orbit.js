// WebGL 1. Upload the fixed geometry once. Only camera and time change per frame.
import {V,F,T,makeCar} from './model.js'
const vertex=`
attribute vec3 xyz, normal;
attribute vec2 uv;
attribute vec4 surface;
attribute float shade;
uniform vec4 rot;
uniform vec3 target;
uniform vec3 lens;
uniform mediump float mode;
varying mediump float light;
varying mediump vec2 st;
float sq(float x){return x*x;}
void main(){
 vec3 p=xyz-target;
 mat2 yaw=mat2(rot.x,rot.y,-rot.y,rot.x);
 p.xz=yaw*p.xz;
 p.yz=mat2(rot.z,rot.w,-rot.w,rot.z)*p.yz;
 float w=lens.z-p.z;
 gl_Position=vec4(p.xy*lens.xy*lens.z, -p.z*1.45, w);
 st=uv;
 light=1.;
 if(mode!=0.)return;
 vec3 n=normal;
 n.xz=yaw*n.xz;
 vec3 eye=vec3(-p.x/w,rot.w-p.y/w*rot.z,rot.z+p.y/w*rot.w);
 float facing=dot(n,eye);
 if(facing<0.)n=-n;
 vec3 r=2.*abs(facing)*n-eye;
 float roof=exp(-sq((r.y-.879+.067*r.x)*9.)-sq((r.z+.4)*2.2));
 float box=exp(-sq((r.x+.84)*6.)-sq((r.y-.39)*3.7)-sq((r.z-.28)*1.6));
 float sweep=exp(-sq((r.y-.65)*2.9)-sq((r.z-.55)*1.73)-sq((r.x+.39)*1.56));
 float rim=exp(-sq((r.y-.33)*4.4)-sq((r.z+.91)*5.8));
 float edge=exp(-sq((r.x-.795)*6.)-sq((r.y-.51)*4.)-sq((r.z+.35)*2.4));
 float rail=exp(-sq((r.y-.815-.032*r.x)*18.)-sq((r.z+.56)*4.));
 float spec=(103.*roof+81.*rail+81.*box+44.*sweep+90.*rim+111.*edge)*surface.y;
 if(xyz.x < -1.65 && abs(xyz.z)<.34)spec/=1.+spec/67.;
 float fill=(3.+max(0.,n.y)*8.+max(0.,-n.x)*4.+max(0.,n.z)*3.6)*surface.w;
 float fresnel=sq(sq(1.-clamp(abs(facing),0.,1.)));
 float color=(surface.x+fill+spec+(fresnel*44.+max(0.,n.y)*3.)*surface.z)*shade;
 if(surface.x==57.||surface.x==108.)color+=max(-38.,n.y*63.+12.);
 light=clamp(color/255.,0.,1.);
}`
const fragment=`
precision mediump float;
uniform sampler2D decal;
uniform mediump float mode, clock;
varying float light;
varying vec2 st;
void main(){
 if(mode==1.){
  vec4 ink=texture2D(decal,st);
  gl_FragColor=vec4(vec3(dot(ink.rgb,vec3(.26,.58,.16))*.89/max(ink.a,.004)),ink.a);
 }else if(mode==2.){
  vec2 d=st*vec2(.26,.78);
  float shadow=.84*exp(-dot(d,d)*1.8);
  vec2 q=(abs(st+vec2(.22,0.))-vec2(1.95,.75))*vec2(2.,2.8);
  gl_FragColor=vec4(0.,0.,0.,max(shadow,.83*exp(-dot(q,q))));
 }else if(mode==3.){
  float pulse=smoothstep(.65,1.,fract(st.x*.58-clock+st.y));
  gl_FragColor=vec4(1.,1.,1.,.35+.65*pulse);
 }else gl_FragColor=vec4(vec3(light),1.);
}`

const {abs,hypot,exp}=Math
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), sq=v=>v*v
const materials=[
 [4,1,.85,1],[14,.31,.39,1.25],[5,.28,.5,.55],[2,.74,.63,.45],
 [57,1.06,.84,.88],[2,.02,.04,.22],[108,.48,.7,.86],[26,.19,.17,1.3],[154,.67,.89,1.39],[115,.53,.76,1.24]
]
function contact(x,y,z,m){
 z=abs(z)
  let k=clamp(.27+y*1.51,.3,1)
  const d=hypot(x-(x<0?-2.17:1.73),y-.5)
  if(m===7)k=clamp((.382-d)*7,.23,1)*(.91-(y-.5)*.31)
  else if(m===1)k*=.52+.48*clamp((z-.35)*1.92)
  else if(m===0||m===2||m===3){
   if(z<1.1&&z>.23)k*=1-.64*exp(-sq((d-.427)*6.1))
   if(x<.4&&x>-2&&y<1.09&&z<.5)k*=.58
   if(z<.48&&x>.1&&y<1.105)k*=.68
   if(z<.4&&x<-2.72&&y<.23)k*=.8
  }
 return k
}
export async function createRenderer(gl){
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  return shader
 }
 const program=gl.createProgram()
 gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex))
 gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 const mode=loc('mode'),rot=loc('rot'),target=loc('target'),lens=loc('lens'),clock=loc('clock')
 await makeCar()
 const textures=T.map(image=>{
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
  return texture
 })
 // Put decals after solids. Group triangles by texture to limit draw calls.
 const groups=Array.from({length:textures.length+1},()=>[])
 for(let i=0;i<F.length;i+=4)groups[F[i+3]+1].push(F[i],F[i+1],F[i+2])
 const stride=13
 const buffer=new Float32Array((V.length+6+11*128)*stride)
 let cursor=0
 function point(x,y,z,u,v){
  buffer.set([x,y,z,0,1,0,u,v,0,0,0,0,1],cursor)
  cursor+=stride
 }
 for(const [x,z] of [[-7,-4],[7,-4],[7,4],[-7,-4],[7,4],[-7,4]])point(x,-.003,z,x,z)
 // Share vertices along adjoining triangles. The model fits in 16-bit indices.
 if(V.length+6>65536)throw Error('Mesh exceeds index capacity')
 for(const v of V){
  for(let j=0;j<8;j++)buffer[cursor++]=v[j]
  buffer.set(materials[v[8]],cursor)
  cursor+=4
  buffer[cursor++]=contact(v[0],v[1],v[2],v[8])
 }
 const indices=new Uint16Array(F.length/4*3)
 let offset=0
 const batches=groups.map(group=>{
  const first=offset
  for(const i of group)indices[offset++]=6+i
  return [first*2,group.length]
 })
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 const flowStart=cursor/stride
 for(let i=-5;i<=5;i++){
  const z=i*.235
  for(let j=0;j<128;j++){
   const x=-5+10*j/127
   const nose=1/(1+exp(-(x+3)*4)),rise=1/(1+exp(-x*3))
   const y=.48+.81*nose+.49*rise+.21*exp(-sq(x+1.45))+.037*i-.31*abs(z)*rise
   point(x,y,z*(1+.18*nose),x,i*.21)
  }
 }
 V.length=F.length=T.length=0
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,buffer,gl.STATIC_DRAW)
 function attribute(name,size,offset){
  const id=gl.getAttribLocation(program,name)
  gl.enableVertexAttribArray(id)
  gl.vertexAttribPointer(id,size,gl.FLOAT,false,stride*4,offset*4)
 }
 attribute('xyz',3,0);attribute('normal',3,3);attribute('uv',2,6)
 attribute('surface',4,8);attribute('shade',1,12)
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 return function draw(pos,wind,time){
  const [yaw,elev,zoom,x,y,z]=pos
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const {sin,cos,min}=Math
  const end=Math.abs(sin(yaw))*cos(elev)
  const s=min(w/(8.65-3.1*end*end),h/(4.8+4.25*end*sin(elev)))*zoom
  gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(rot,cos(yaw),sin(yaw),cos(elev),sin(elev))
  gl.uniform3f(target,x,y,z)
  gl.uniform3f(lens,2*s/w,2*s/h,19+15*sin(elev)**4)
  gl.uniform1f(mode,2)
  gl.enable(gl.BLEND)
  gl.depthMask(false)
  gl.drawArrays(gl.TRIANGLES,0,6)
  gl.depthMask(true)
  gl.disable(gl.BLEND)
  gl.uniform1f(mode,0)
  gl.drawElements(gl.TRIANGLES,batches[0][1],gl.UNSIGNED_SHORT,batches[0][0])
  gl.enable(gl.BLEND)
  gl.depthMask(false)
  gl.uniform1f(mode,1)
  gl.enable(gl.POLYGON_OFFSET_FILL)
  gl.polygonOffset(-1,-1)
  for(let i=1;i<batches.length;i++){
   gl.bindTexture(gl.TEXTURE_2D,textures[i-1])
   gl.drawElements(gl.TRIANGLES,batches[i][1],gl.UNSIGNED_SHORT,batches[i][0])
  }
  gl.disable(gl.POLYGON_OFFSET_FILL)
  if(wind){
   gl.uniform1f(mode,3);gl.uniform1f(clock,(time%1250)/1250)
   for(let i=0;i<11;i++)gl.drawArrays(gl.LINE_STRIP,flowStart+128*i,128)
  }
  gl.depthMask(true)
 }
}

// Compatibility path for browsers with WebGL disabled. Use fewer radial
// segments, sample a baked studio light map and cache the last shaded view.
export async function softwareRenderer(canvas){
 const {cos,sin,min,max,sqrt,ceil,floor}=Math
 const mix=(a,b,t)=>a+(b-a)*t
 const ctx=canvas.getContext('2d'),sheet=document.createElement('canvas'),sc=sheet.getContext('2d')
 let frame,zbuf,data,pts,tri,verts,pos,previous=null
let mx=0,my=0,scale=0,W,H,camX,camY,camZ,dist,cy,sy,ce,se

 await makeCar(true)
 T.forEach((img,i)=>{
  const chain=[]
  while(img.width>=4&&img.height>=4){
   const w=img.width,h=img.height
   const rgba=img.getContext('2d').getImageData(0,0,w,h).data
   // Premultiply coverage before interpolating the sponsor lettering.
   for(let j=0;j<rgba.length;j+=4)rgba[j]=(.26*rgba[j]+.58*rgba[j+1]+.16*rgba[j+2])*rgba[j+3]/255
   const pix=new Uint32Array(rgba.buffer)
   chain.push({w,h,pix})
   const half=document.createElement('canvas')
   half.width=w/2;half.height=h/2
   half.getContext('2d').drawImage(img,0,0,w/2,h/2)
   img=half
  }
  T[i]=chain
 })
 verts=new Float32Array(V.length*9)
 const occlusion=Float32Array.from(V,v=>contact(v[0],v[1],v[2],v[8]))
 V.forEach((v,i)=>verts.set(v,i*9))
 pts=new Float32Array(verts.length)
 tri=Int32Array.from(F,(x,i)=>i%4===3?x:x*9)
 V.length=F.length=0
 const map=new Float32Array(2*160*160)
 for(let i=0;i<map.length;i++){
  const rx=i%160/79.5-1,ry=floor(i/160)%160/79.5-1
  const rz=(i<25600?-1:1)*sqrt(max(0,1-rx*rx-ry*ry))
 const roof=exp(-sq((ry-.879+.067*rx)*9)-sq((rz+.4)*2.2))
 const box=exp(-sq((rx+.84)*6)-sq((ry-.39)*3.7)-sq((rz-.28)*1.6))
 const sweep=exp(-sq((ry-.65)*2.9)-sq((rz-.55)*1.73)-sq((rx+.39)*1.56))
 const rim=exp(-sq((ry-.33)*4.4)-sq((rz+.91)*5.8))
 const edge=exp(-sq((rx-.795)*6)-sq((ry-.51)*4)-sq((rz+.35)*2.4))
 const floorLight=exp(-sq((ry+.37)*5)-sq((rz-.59)*1.5))
 const rail=exp(-sq((ry-.815-.032*rx)*18)-sq((rz+.56)*4))

  map[i]=roof*103+rail*81+box*81+sweep*44+rim*90+edge*111+floorLight*10
 }
function point(x,y,z){
 x-=camX;y-=camY;z-=camZ
 let X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k
 return [X*dist/D,Y*dist/D,1/D]
}
function project(){
 const yaw=pos[0],elev=pos[1]
 cy=cos(yaw);sy=sin(yaw);ce=cos(elev);se=sin(elev)
 camX=pos[3];camY=pos[4];camZ=pos[5];dist=19+15*se**4
 const a=verts,p=pts
 for(let i=0;i<a.length;i+=9){
 const x=a[i]-camX,y=a[i+1]-camY,z=a[i+2]-camZ,X=cy*x-sy*z,k=sy*x+cy*z,Y=ce*y-se*k,D=dist-se*y-ce*k,iz=1/D
 let dx=X*dist*iz,dy=Y*dist*iz
 p[i]=dx;p[i+1]=dy;p[i+2]=iz
 // Studio strip lights, diffuse fill, edge light and ambient occlusion
 let nx=cy*a[i+3]-sy*a[i+5],nz=sy*a[i+3]+cy*a[i+5],ny=a[i+4]
 let facing=nx*(-X*iz)+ny*(se-Y*iz*ce)+nz*(ce+Y*iz*se)
 if(facing<0){nx=-nx;ny=-ny;nz=-nz;facing=-facing}
 let rx=2*facing*nx+X*iz,ry=2*facing*ny-se+Y*iz*ce,rz=2*facing*nz-ce-Y*iz*se
 const mat=a[i+8],m=materials[mat],ao=occlusion[i/9]
 let v=clamp(1-facing),f=v*v*v*v

 const spec=map[(rz<0?0:25600)+Math.round(clamp(rx+1,0,2)*79.5)+160*Math.round(clamp(ry+1,0,2)*79.5)]*m[1]
 const fill=(3+max(0,ny)*8+max(0,-nx)*4+max(0,nz)*3.6)*m[3]
 // Roll off the softbox reflection on the matte nose so the white marks hold contrast.
 const nose=mat===0&&a[i]<-1.65&&abs(a[i+2])<.34
 const reflection=nose?spec/(1+spec/67):spec
 let value=(m[0]+fill+reflection+(f*44+max(0,ny)*3)*m[2])*ao
 if(mat===4||mat===6)value+=max(-38,ny*63+12)
 p[i+3]=max(0,value)
 p[i+6]=a[i+6]*iz;p[i+7]=a[i+7]*iz
 }

 scale=min(W/(8.65-3.1*sy*sy*ce*ce),H/(4.8+4.25*abs(sy)*ce*se))*pos[2]
 mx=W/2;my=H/2
 for(let i=0;i<p.length;i+=9){p[i]=mx+scale*p[i];p[i+1]=my-scale*p[i+1]}
}
// Triangle depth test, smooth lighting and perspective-correct UVs. No GPU is required.
function raster(){
 const p=pts,f=tri,pixels=data,Z=zbuf
 Z.fill(0);pixels.fill(0)
 for(let q=0;q<f.length;q+=4){
 let a=f[q],b=f[q+1],c=f[q+2],texture=f[q+3]
 const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1]
 let lx=max(0,ceil(min(ax,bx,cx))),hx=min(W-1,floor(max(ax,bx,cx))),ly=max(0,ceil(min(ay,by,cy))),hy=min(H-1,floor(max(ay,by,cy)))
 if(lx>hx||ly>hy)continue
 let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
 if(abs(det)<.00001)continue
 let adx=(by-cy)/det,ady=(cx-bx)/det,bdx=(cy-ay)/det,bdy=(ax-cx)/det
 let chain=T[texture],tex
 if(chain){
  const uA=verts[a+6]-verts[c+6],uB=verts[b+6]-verts[c+6],vA=verts[a+7]-verts[c+7],vB=verts[b+7]-verts[c+7]
  const footprint=max(hypot(uA*adx+uB*bdx,uA*ady+uB*bdy)*chain[0].w,hypot(vA*adx+vB*bdx,vA*ady+vB*bdy)*chain[0].h)
  tex=chain[clamp(floor(Math.log2(footprint)+.22),0,chain.length-1)]
 }
 for(let y=ly;y<=hy;y++){
 let ra=adx*(lx-cx)+ady*(y-cy),rb=bdx*(lx-cx)+bdy*(y-cy)
 for(let x=lx,i=lx+y*W;x<=hx;x++,i++,ra+=adx,rb+=bdx){
 if(ra<-.00001||rb<-.00001||ra+rb>1.00001)continue
 let rc=1-ra-rb,depth=p[a+2]*ra+p[b+2]*rb+p[c+2]*rc
 if(depth<=Z[i])continue
 let r=p[a+3]*ra+p[b+3]*rb+p[c+3]*rc
 if(tex){
 let u=(p[a+6]*ra+p[b+6]*rb+p[c+6]*rc)/depth,v=(p[a+7]*ra+p[b+7]*rb+p[c+7]*rc)/depth
 let U=clamp(u*(tex.w-1),0,tex.w-1.001),V=clamp(v*(tex.h-1),0,tex.h-1.001)
 let j=(U|0)+tex.w*(V|0),fx=U-(U|0),fy=V-(V|0)
 let A=tex.pix[j],B=tex.pix[j+1],C=tex.pix[j+tex.w],D=tex.pix[j+tex.w+1]
 let alpha=mix(mix(A>>>24,B>>>24,fx),mix(C>>>24,D>>>24,fx),fy)/255
 if(alpha<.02)continue
 let ink=mix(mix(A&255,B&255,fx),mix(C&255,D&255,fx),fy)
 r=(1-alpha)*(Z[i]?pixels[i]&255:r)+ink*(.76+min(.2,r*.0034))
 }
 Z[i]=depth;pixels[i]=0xff000000|((min(255,r)|0)*65793)
 }
 }
 }
 sc.putImageData(frame,0,0)
}
function shadow(x,z,w,h,strength){
 const o=point(x,0,z),px=point(x+w,0,z),pz=point(x,0,z+h)
 ctx.save();ctx.translate(mx+o[0]*scale,my-o[1]*scale)
 ctx.transform((px[0]-o[0])*scale,-(px[1]-o[1])*scale+scale*.025*sy,(pz[0]-o[0])*scale,-(pz[1]-o[1])*scale+scale*.068*cy,0,0)
 let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(.51,'rgba(0,0,0,'+strength*.8+')');g.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}

 function paint(){
  project();raster()
  ctx.clearRect(0,0,W,H)
 shadow(-.33,0,4.22,1.99,.86);shadow(-.13,0,3.78,1.32,.95)
 for(let x of [-2.17,1.73])for(let s of [-1,1]){
 let z=(x<0? 0.69:.81)*s
 shadow(x,z,.88,.7,.77);shadow(x,z,.42,.51,1);shadow(x,z,.34,.46,1)
 }
 shadow(-3.18,0,.9,1.27,.76);shadow(2.7,0,.82,1.28,.8)

  ctx.drawImage(sheet,0,0)
 }
 const stream=document.createElement('canvas'),flow=stream.getContext('2d')
 stream.className='wind-lines'
 canvas.parentNode.insertBefore(stream,canvas.nextSibling)
 const stage=canvas
const paths=[]
for(let k=-5;k<=5;k++){
 let line=[],z=k*.265,edge=Math.abs(z)
 for(let j=0;j<=155;j++){
 let x=-5+j*.067,step=(x,c,w)=>1/(1+exp(-(x-c)*w))
 let nose=step(x,-2.91,3.3),rise=step(x,.19,3.9),wake=step(x,2.14,6)
 let y=.36+.066*k+.81*nose+.56*rise+.23*wake+.23*exp(-sq((x+1.44)/1))+.24*(1-edge/1.4)
 if(edge>.86)y-=.42*step(x,-1.8,3)*(1-wake)
 if(edge>1.2)y=.43+.19*exp(-sq((x+2)/1.4))+.13*step(x,1,3)
 line.push([x,y,z*(1+.14*nose-.12*wake)])
 }
 paths.push(line)
}
function drawFlow(now){
 const f=min(1.7,devicePixelRatio)
 if(stream.width!==Math.round(stage.clientWidth*f)||stream.height!==Math.round(stage.clientHeight*f)){
  stream.width=Math.round(stage.clientWidth*f);stream.height=Math.round(stage.clientHeight*f)
 }
 flow.clearRect(0,0,stream.width,stream.height)
 flow.save();flow.scale(stream.width/W,stream.height/H)
 for(let i=0;i<paths.length;i++){
 let path=paths[i],pen=false
 flow.beginPath()
 for(let j=0;j<path.length;j++){
 const [x,y,d]=point(...path[j]),u=mx+scale*x,v=my-scale*y
 if(u>=0&&u<W&&v>=0&&v<H&&zbuf[(v|0)*W+(u|0)]>d+.00012){pen=false;continue}
 if(!pen)flow.moveTo(u,v);else flow.lineTo(u,v);pen=true
 }
 let unit=W/stage.clientWidth
 flow.lineWidth=unit*.88;flow.strokeStyle='rgba(212,212,212,.4)';flow.setLineDash([]);flow.stroke()
 flow.lineWidth=unit*1.55;flow.strokeStyle='rgba(255,255,255,.89)';flow.setLineDash([unit*40,unit*(175+i*4)]);flow.lineDashOffset=unit*(-now*.26+i*53);flow.stroke()
 }
 flow.restore()
}

 return function draw(next,air,time,moving){
  const ratio=min(moving?1:2,sqrt((moving?175000:1500000)/(canvas.clientWidth*canvas.clientHeight)))
  const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
  if(w<2||h<2)return
  if(canvas.width!==w||canvas.height!==h||!frame){
   canvas.width=sheet.width=W=w;canvas.height=sheet.height=H=h
   frame=sc.createImageData(W,H);data=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(W*H)
   previous=null
  }
  pos=next
  if(!previous||previous.some((v,i)=>v!==pos[i])){
   paint()
   previous=pos.slice()
  }
  stream.hidden=!air
  if(air)drawFlow(time)
 }
}
