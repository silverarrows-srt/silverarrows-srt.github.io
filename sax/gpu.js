// Draws the SA-X on the graphics chip. Same lights and materials as the
// software renderer in studio.js, which stays as the fallback.
const vertex=`
attribute vec3 pos,nor;
attribute vec2 uv;
attribute vec4 mat;
attribute vec2 kind;
uniform vec3 cam;
uniform vec4 turn;
uniform vec3 lens;
uniform vec4 view;
uniform vec2 near;
varying highp vec4 v;
float sq(float x){return x*x;}
void main(){
 float cy=turn.x,sy=turn.y,ce=turn.z,se=turn.w;
 vec3 q=pos-cam;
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
 if(kind.y==1.)spec=spec/(1.+spec/67.);
 float shade=(mat.x+fill+spec+(f*44.+max(0.,n.y)*3.)*mat.z)*kind.x;
 if(kind.y==2.)shade+=max(-38.,n.y*63.+12.);
 v=vec4(uv*iz,iz,max(0.,shade));
 float x=view.x+lens.y*X*lens.x*iz,y=view.y-lens.y*Y*lens.x*iz;
 gl_Position=vec4(x/view.z*2.-1.,1.-y/view.w*2.,1.-2.*(iz-near.x)/(near.y-near.x),1.);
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
export function makeGPU(verts,F,T,materials,occlusion){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,depth:true,powerPreference:'high-performance'})
 if(!gl||!gl.getExtension('OES_element_index_uint'))return null
 const precise=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)
 if(!precise||!precise.precision)return null
 const program=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,pixel]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const count=verts.length/9,size=14,data=new Float32Array(count*size)
 for(let i=0;i<count;i++){
  const a=i*9,o=i*size,m=verts[a+8]
  for(let j=0;j<8;j++)data[o+j]=verts[a+j]
  for(let j=0;j<4;j++)data[o+8+j]=materials[m][j]
  data[o+12]=occlusion[i]
  data[o+13]=m===0&&verts[a]<-1.65&&Math.abs(verts[a+2])<.34?1:m===4||m===6?2:0
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 for(const [name,n,at] of [['pos',3,0],['nor',3,3],['uv',2,6],['mat',4,8],['kind',2,12]]){
  const place=gl.getAttribLocation(program,name)
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place,n,gl.FLOAT,false,size*4,at*4)
 }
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
 const at={}
 for(const name of ['cam','turn','lens','view','near','inked'])at[name]=gl.getUniformLocation(program,name)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.clearColor(0,0,0,0)
 let lost=false
 const api={canvas,limit:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),onlost:null,
  draw(o){
   if(lost||gl.isContextLost())return false
   if(canvas.width!==o.W||canvas.height!==o.H){canvas.width=o.W;canvas.height=o.H}
   gl.viewport(0,0,o.W,o.H)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform3f(at.cam,o.cam[0],o.cam[1],o.cam[2])
   gl.uniform4f(at.turn,o.cy,o.sy,o.ce,o.se)
   gl.uniform3f(at.lens,o.dist,o.scale,0)
   gl.uniform4f(at.view,o.mx,o.my,o.W,o.H)
   gl.uniform2f(at.near,o.far,o.near)
   for(const run of runs){
    gl.uniform1f(at.inked,run.art<0?0:1)
    if(run.art>=0)gl.bindTexture(gl.TEXTURE_2D,art[run.art])
    gl.drawElements(gl.TRIANGLES,run.n,gl.UNSIGNED_INT,run.at*4)
   }
   return true
  }}
 canvas.addEventListener('webglcontextlost',()=>{lost=true;if(api.onlost)api.onlost()})
 return api
}
