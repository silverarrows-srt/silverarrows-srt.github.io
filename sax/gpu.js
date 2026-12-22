// Draws the SA-X on the graphics chip. Same lights and materials as the
// software renderer in studio.js, which stays as the fallback.
const vertex=parts=>`
attribute vec3 pos,nor;
attribute vec2 uv;
attribute vec4 mat;
attribute vec4 kind;
uniform vec3 cam;
uniform vec4 turn;
uniform vec3 lens;
uniform vec4 view;
uniform vec2 near;
uniform vec2 roll,lamp;
uniform vec3 shift[${parts}];
varying highp vec4 v;
varying highp vec4 trace;
float sq(float x){return x*x;}
void main(){
 float cy=turn.x,sy=turn.y,ce=turn.z,se=turn.w;
 vec3 q=pos+shift[int(kind.z+.5)]-cam;
 float X=cy*q.x-sy*q.z,k=sy*q.x+cy*q.z,Y=ce*q.y-se*k,iz=1./(lens.x-se*q.y-ce*k);
 vec3 n=vec3(cy*nor.x-sy*nor.z,nor.y,sy*nor.x+cy*nor.z);
 float facing=-n.x*X*iz+n.y*(se-Y*iz*ce)+n.z*(ce+Y*iz*se);
 if(facing<0.){n=-n;facing=-facing;}
 float rx=2.*facing*n.x+X*iz,ry=2.*facing*n.y-se+Y*iz*ce,rz=2.*facing*n.z-ce-Y*iz*se;
 float f=clamp(1.-facing,0.,1.);f*=f;f*=f;
 float roof=exp(-sq((ry-.879+.067*rx)*9.)-sq((rz+.4)*2.2));
 float box=exp(-sq((rx+.84)*6.)-sq((ry-.39)*3.7)-sq((rz-.28)*1.6));
 float sweep=exp(-sq((ry-.65)*2.9)-sq((rz-.55)*1.73)-sq((rx+.39)*1.56));
 float rim=exp(-sq((ry-.33)*4.4)-sq((rz+.91)*5.8));
 float edge=exp(-sq((rx-.795)*6.)-sq((ry-.51)*4.)-sq((rz+.35)*2.4));
 float ground=exp(-sq((ry+.37)*5.)-sq((rz-.59)*1.5));
 float rail=exp(-sq((ry-.815-.032*rx)*18.)-sq((rz+.56)*4.));
 float spec=(roof*103.+rail*81.+box*81.+sweep*44.+rim*90.+edge*111.+ground*10.)*mat.y;
 float fill=(3.+max(0.,n.y)*8.+max(0.,-n.x)*4.+max(0.,n.z)*3.6)*mat.w;
 // The strip light that slides past. Only glossy parts catch it.
 spec+=exp(-sq((rx-lamp.x)*4.6)-sq((ry-.42)*1.5))*lamp.y*78.*mat.y;
 if(kind.y==1.)spec=spec/(1.+spec/67.);
 float shade=(mat.x+fill+spec+(f*44.+max(0.,n.y)*3.)*mat.z)*kind.x;
 if(kind.y==2.)shade+=max(-38.,n.y*63.+12.);
 v=vec4(uv*iz,iz,max(0.,shade));
 float depth=(iz-near.x)/(near.y-near.x);
 trace=vec4(n.x,ce*n.y-se*n.z,kind.w,depth);
 vec2 flatXY=vec2(roll.x*X-roll.y*Y,roll.y*X+roll.x*Y);
 float x=view.x+lens.y*flatXY.x*lens.x*iz,y=view.y-lens.y*flatXY.y*lens.x*iz;
 gl_Position=vec4(x/view.z*2.-1.,1.-y/view.w*2.,1.-2.*depth,1.);
}`
const pixel=`
precision highp float;
varying highp vec4 v;
uniform sampler2D art;
uniform float inked;
void main(){
 float r=v.w;
 if(inked<.5){gl_FragColor=vec4(vec3(min(r,255.)/255.),1.);return;}
 vec4 t=texture2D(art,v.xy/v.z);
 if(t.a<.02)discard;
 gl_FragColor=vec4(vec3(t.r*(.76+min(.2,r*.0034))),t.a);
}`
// The drawing takes two steps. First note which way each surface faces, which
// sheet it is and how near it is. Then draw ink wherever those change.
const note=`
precision highp float;
varying highp vec4 trace;
void main(){if(trace.z<.002)discard;gl_FragColor=vec4(trace.xy*.5+.5,trace.z,trace.w*.98+.01);}`
const cover=`
attribute vec2 pos;
varying highp vec2 at;
void main(){at=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`
const pen=`
precision highp float;
varying highp vec2 at;
uniform sampler2D notes;
uniform vec2 px;
uniform float amount;
uniform vec3 page;
float line(vec4 c,vec2 d){
 vec4 a=texture2D(notes,at+d),b=texture2D(notes,at-d);
 float sheet=max(step(.002,abs(a.z-c.z)),step(.002,abs(b.z-c.z)));
 float bend=smoothstep(.09,.22,max(distance(a.xy,c.xy),distance(b.xy,c.xy)));
 float gap=smoothstep(.02,.045,abs(a.w+b.w-2.*c.w));
 return max(sheet,max(bend*.7,gap));
}
void main(){
 vec4 c=texture2D(notes,at);
 float ink=(line(c,vec2(px.x,0.))+line(c,vec2(0.,px.y))+line(c,px*.7)+line(c,vec2(px.x,-px.y)*.7))*.25;
 float solid=step(.005,c.w);
 float edge=smoothstep(0.,.55,ink);
 gl_FragColor=vec4(mix(page,vec3(.09),edge),1.)*max(solid,edge)*amount;
}`
// The lens. It smears the finished picture along the camera's own path, the way
// a shutter does, and lets everything away from the logo on show go soft and dim.
const optics=taps=>`
precision highp float;
varying highp vec2 at;
uniform sampler2D shot;
uniform mat3 back;
uniform vec4 focus;
uniform vec2 shape;
uniform float shutter;
void main(){
 vec2 n=at*2.-1.;
 vec3 q=back*vec3(n,1.);
 vec2 go=(n-q.xy/q.z)*.5*shutter;
 go*=min(1.,.09/max(length(go*vec2(shape.x,1.)),.0001));
 vec2 d=(at-focus.xy)*vec2(shape.x,1.);
 float away=smoothstep(focus.z,focus.z*2.7,length(d*vec2(.62,1.)))*focus.w;
 float soft=away*shape.y;
 float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 float angle=grain*6.283;
 vec2 arm=vec2(cos(angle),sin(angle));
 vec4 sum=vec4(0.);
 for(int i=0;i<${taps};i++){
  float f=(float(i)+grain)/${taps}.;
  sum+=texture2D(shot,at+go*(f-.5)+arm*sqrt(f)*soft*vec2(1./shape.x,1.));
  arm=vec2(arm.x*-.7374-arm.y*.6755,arm.x*.6755+arm.y*-.7374);
 }
 sum/=${taps}.;
 float light=mix(1.,mix(1.3,.5,smoothstep(0.,focus.z*2.7,length(d*vec2(.62,1.)))),focus.w);
 gl_FragColor=vec4(min(sum.rgb*light,vec3(sum.a)),sum.a);
}`
// Marks are resized to power-of-two sheets so every browser can mip them.
function sheetOf(level){
 const w=Math.pow(2,Math.ceil(Math.log2(level.w))),h=Math.pow(2,Math.ceil(Math.log2(level.h)))
 const from=new Uint8Array(level.pix.buffer),out=new Uint8Array(w*h*2)
 for(let y=0;y<h;y++){
  const v=y/(h-1)*(level.h-1),y0=Math.min(level.h-2,v|0),fy=v-y0
  for(let x=0;x<w;x++){
   const u=x/(w-1)*(level.w-1),x0=Math.min(level.w-2,u|0),fx=u-x0
   const a=(y0*level.w+x0)*4,b=a+level.w*4,o=(y*w+x)*2
   for(let c=0;c<2;c++){
    const k=c?3:0
    out[o+c]=(from[a+k]*(1-fx)+from[a+4+k]*fx)*(1-fy)+(from[b+k]*(1-fx)+from[b+4+k]*fx)*fy+.5
   }
  }
 }
 return {w,h,out}
}
export function makeGPU(verts,F,T,materials,occlusion,PART,SHEET,parts){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,depth:true,powerPreference:'high-performance'})
 if(!gl||!gl.getExtension('OES_element_index_uint'))return null
 const precise=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)
 if(!precise||!precise.precision)return null
 const names=['pos','nor','uv','mat','kind']
 function build(v,f){
  const program=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader)
  }
  names.forEach((name,i)=>gl.bindAttribLocation(program,i,name))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  const at={}
  for(const name of ['cam','turn','lens','view','near','inked','roll','shift','px','amount','page','back','focus','shape','shutter','lamp'])at[name]=gl.getUniformLocation(program,name)
  return {program,at}
 }
 const paint=build(vertex(parts),pixel),sketch=build(vertex(parts),note),draft=build(cover,pen),full=build(cover,optics(10))
 if(!paint)return null
 const count=verts.length/9,size=16,data=new Float32Array(count*size)
 for(let i=0;i<count;i++){
  const a=i*9,o=i*size,m=verts[a+8]
  for(let j=0;j<8;j++)data[o+j]=verts[a+j]
  for(let j=0;j<4;j++)data[o+8+j]=materials[m][j]
  data[o+12]=occlusion[i]
  data[o+13]=m===0&&verts[a]<-1.65&&Math.abs(verts[a+2])<.34?1:m===4||m===6?2:0
  data[o+14]=PART[i]
  // Neighbouring sheets need clearly different shades.
  data[o+15]=SHEET[i]?(SHEET[i]*83%251+3)/255:0
 }
 const mesh=gl.createBuffer(),square=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,square)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
 gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 names.forEach((name,i)=>gl.enableVertexAttribArray(i))
 function useMesh(){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
  ;[[3,0],[3,3],[2,6],[4,8],[4,12]].forEach(([n,at],i)=>gl.vertexAttribPointer(i,n,gl.FLOAT,false,size*4,at*4))
 }
 useMesh()
 // Keep the model's own draw order. Only split where the artwork changes.
 const index=new Uint32Array(F.length/4*3),runs=[]
 for(let q=0,o=0;q<F.length;q+=4,o+=3){
  index[o]=F[q];index[o+1]=F[q+1];index[o+2]=F[q+2]
  const run=runs[runs.length-1]
  if(run&&run.art===F[q+3])run.n+=3
  else runs.push({art:F[q+3],at:o,n:3})
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
 const sharp=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
 const art=T.map(chain=>{
  const s=sheetOf(chain[0]),t=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,s.w,s.h,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,s.out)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  if(sharp)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return t
 })
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.clearColor(0,0,0,0)
 let lost=false,pad=null,padW=0,padH=0,shot=null,shotW=0,shotH=0,light=null
 function notebook(w,h){
  if(!pad)pad={frame:gl.createFramebuffer(),image:gl.createTexture(),depth:gl.createRenderbuffer()}
  gl.bindTexture(gl.TEXTURE_2D,pad.image)
  gl.bindFramebuffer(gl.FRAMEBUFFER,pad.frame)
  if(padW===w&&padH===h)return
  padW=w;padH=h
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  for(const [k,v] of [['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v)
  gl.bindRenderbuffer(gl.RENDERBUFFER,pad.depth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pad.image,0)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,pad.depth)
 }
 function pose({program,at},o){
  gl.useProgram(program)
  gl.uniform3f(at.cam,o.cam[0],o.cam[1],o.cam[2])
  gl.uniform4f(at.turn,o.cy,o.sy,o.ce,o.se)
  gl.uniform3f(at.lens,o.dist,o.scale,0)
  gl.uniform4f(at.view,o.mx,o.my,o.W,o.H)
  gl.uniform2f(at.near,o.far,o.near)
  gl.uniform2f(at.roll,o.roll[0],o.roll[1])
  gl.uniform2f(at.lamp,o.lamp[0],o.lamp[1])
  gl.uniform3fv(at.shift,o.shift)
 }
 // One big triangle over the whole picture.
 function sweep(){
  gl.bindBuffer(gl.ARRAY_BUFFER,square)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  // The other inputs are not read here, but must still point somewhere valid.
  for(let i=1;i<names.length;i++)gl.disableVertexAttribArray(i)
  gl.drawArrays(gl.TRIANGLES,0,3)
  for(let i=1;i<names.length;i++)gl.enableVertexAttribArray(i)
  gl.enable(gl.DEPTH_TEST)
  useMesh()
 }
 function photograph(o){
  if(!shot){
   shot=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shot)
   for(const [k,v] of [['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v)
  }
  gl.bindTexture(gl.TEXTURE_2D,shot)
  if(shotW===o.W&&shotH===o.H)gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,o.W,o.H)
  else{gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,o.W,o.H,0);shotW=o.W;shotH=o.H}
  // Slow devices get a cheaper lens.
  if(o.lens.weak&&!light)light=build(cover,optics(4))
  const lens=o.lens.weak&&light||full,[x,y,w,h]=o.lens.box
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,w,h)
  gl.useProgram(lens.program)
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
  gl.uniformMatrix3fv(lens.at.back,false,o.lens.back)
  gl.uniform4f(lens.at.focus,o.mx/o.W,1-o.my/o.H,o.lens.size,o.lens.focus)
  gl.uniform2f(lens.at.shape,o.W/o.H,.0085)
  gl.uniform1f(lens.at.shutter,o.lens.shutter)
  sweep()
  gl.enable(gl.BLEND);gl.disable(gl.SCISSOR_TEST)
 }
 const api={canvas,limit:Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE)),onlost:null,
  draws:!!(sketch&&draft),
  draw(o){
   if(lost||gl.isContextLost())return false
   if(canvas.width!==o.W||canvas.height!==o.H){canvas.width=o.W;canvas.height=o.H}
   gl.viewport(0,0,o.W,o.H)
   const ink=api.draws?o.ink:0
   if(ink>0){
    notebook(o.W,o.H)
    gl.disable(gl.BLEND)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    pose(sketch,o)
    for(const run of runs)if(run.art<0)gl.drawElements(gl.TRIANGLES,run.n,gl.UNSIGNED_INT,run.at*4)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   }
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   if(ink<1){
    pose(paint,o)
    for(const run of runs){
     gl.uniform1f(paint.at.inked,run.art<0?0:1)
     if(run.art>=0)gl.bindTexture(gl.TEXTURE_2D,art[run.art])
     gl.drawElements(gl.TRIANGLES,run.n,gl.UNSIGNED_INT,run.at*4)
    }
   }
   if(ink>0){
    gl.useProgram(draft.program)
    gl.disable(gl.DEPTH_TEST)
    gl.bindTexture(gl.TEXTURE_2D,pad.image)
    gl.uniform2f(draft.at.px,o.pen/o.W,o.pen/o.H)
    gl.uniform1f(draft.at.amount,ink)
    gl.uniform3f(draft.at.page,o.page[0],o.page[1],o.page[2])
    sweep()
   }else if(o.lens&&full)photograph(o)
   return true
  }}
 canvas.addEventListener('webglcontextlost',()=>{lost=true;if(api.onlost)api.onlost()})
 return api
}
