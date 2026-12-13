// Posed mesh frames share a packed layout with the platform renderer.
let highModels=[],clothImage,detailAtlas;
function readModels(bytes){
 let at=0,out=[];
 while(at<bytes.byteLength){
  const [n,k]=new Uint32Array(bytes,at,2);at+=8;
  const data=Float32Array.from(new Int16Array(bytes,at,n),x=>x/4096);at+=n*2;
  const indices=new Uint32Array(bytes,at,k);at+=k*4;
  out.push({data,indices,items:[]})
 }
 return out
}
async function loadDetail(){
 async function jpg(id){
  const im=new Image(),src=URL.createObjectURL(new Blob([raw(id)],{type:'image/jpeg'}));
  im.src=src;await im.decode();URL.revokeObjectURL(src);return im
 }
 const [heightData,atlas,fabric,actors]=await Promise.all([inflate('elevation'),jpg('surfaces'),jpg('wardrobe'),inflate('actors')]);
 dem=new Uint8Array(heightData);clothImage=fabric;detailAtlas=atlas;
 gl.activeTexture(gl.TEXTURE3);texture();
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,768,0,gl.RED,gl.UNSIGNED_BYTE,dem);
 for(const [unit,image] of [[4,atlas],[5,fabric]]){
  gl.activeTexture(gl.TEXTURE0+unit);texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D)
 }
 gl.activeTexture(gl.TEXTURE6);texture();
 const face=document.createElement('canvas');face.width=1024;face.height=208;
 const lettering=face.getContext('2d');lettering.fillStyle='#fff';lettering.fillRect(0,0,1024,208);
 lettering.font='48px Georgia,serif';lettering.fillStyle='#888';lettering.textAlign='center';
 for(let [i,s] of ['LET US RAISE A STANDARD TO WHICH','THE WISE AND THE HONEST CAN REPAIR','THE EVENT IS IN THE HAND OF GOD'].entries())lettering.fillText(s,512,55+i*62,1000);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,face);gl.generateMipmap(gl.TEXTURE_2D);
 gl.activeTexture(gl.TEXTURE0);
 highModels=readModels(actors);
 for(const m of highModels){
  m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12)}
  m.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
  for(let i=4;i<6;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-4)*16);gl.vertexAttribDivisor(i,1)
  }
 }
 gl.bindVertexArray(null)
}
const actorProgram=program(`
layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec3 albedo;
layout(location=3)in vec3 part;layout(location=4)in vec4 pose;layout(location=5)in vec4 state;
out vec3 P,N,A;flat out vec3 prop;out float height;
void main(){
 vec3 p=pos,n=normal;
 if(part.z>.05){
  float a=state.y;mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
  p.xy=rot*(p.xy-part.yz)+part.yz;n.xy=rot*n.xy;
 }
 if(part.x==7.)p*=vec3(.92+.15*state.x,.91+.15*state.x,.89+.27*fract(state.x*9.));
 vec2 f=pose.zw,l=vec2(-f.y,f.x);
 mat3 basis=mat3(f.x,0.,f.y,0.,1.,0.,l.x,0.,l.y);
 P=vec3(pose.x,state.w,pose.y)+basis*p;N=basis*n;
 A=albedo;prop=vec3(part.x,state.x,state.z);height=pos.y;gl_Position=project(P);
}`,`
uniform sampler2D cloth;in vec3 P,N,A;flat in vec3 prop;in float height;out vec4 color;
void main(){
 float id=prop.x,r=prop.y;
 vec3 n=normalize(N),v=normalize(focus+vec3(-dir.x*cs,sn,-dir.y*cs)*distanceToTarget-elevated(P));
 vec3 sun=normalize(vec3(-.97,1.,.575)),ref=reflect(-v,n);
 vec3 tint=A;
 if(id==1.)tint=r<.32?vec3(.85,.85,.82):r<.46?vec3(.13,.22,.34):r<.66?vec3(.085,.093,.11):r<.8?vec3(.48,.52,.54):r<.91?vec3(.61,.097,.063):vec3(.16,.25,.25);
 if(id==7.){
  tint=texture(cloth,A.xy).rgb;
  float s=fract(r*5.3);
  vec3 fabric=s<.2?vec3(.29,.36,.46):s<.4?vec3(1.1,.55,.28):s<.6?vec3(.43,.71,.67):s<.8?vec3(.67,.34,.32):vec3(1.);
  if(height>.79&&height<1.53&&abs(tint.r-tint.b)<.14)tint*=fabric;
  if(tint.r>tint.b+.1)tint*=.61+.49*fract(r*3.);
 }
 float exposure=sunlight(P);
 float diff=max(dot(n,sun),0.);
 vec3 c=tint*mix(vec3(.56,.51,.47)+vec3(.45,.27,.09)*diff,vec3(.63,.68,.76)+vec3(.62,.51,.39)*diff,day)*(.83+.17*n.y);
 if(id!=7.){
  float fres=pow(1.-clamp(abs(dot(n,v)),0.,1.),4.);
  float horizon=smoothstep(-.12,.52,ref.y+noise(floor(ref.xz*19.))*.28);
  vec3 env=mix(vec3(.041,.056,.071),mix(vec3(.105,.16,.25),vec3(.69,.81,.93),day),horizon);
  if(id==2.)c=mix(vec3(.018,.032,.047),env,.54+.38*fres);
  else c=mix(c,env,id==5.?.61:.08+.25*fres);
  c+=vec3(1.,.92,.8)*pow(max(0.,dot(ref,sun)),90.)*(.18+day*.75);
  c*=.66+.34*smoothstep(.07,.75,height);
 }
 c*=mix(1.,exposure,day*.78);
 if(id==3.)c=vec3(1.,.961,.81);
 if(id==4.)c=vec3(.65+.35*prop.z,.027+.11*prop.z,.015);
 color=vec4(mist(c,1./gl_FragCoord.w),1.);
}`);
function drawDetailed(){
 use(actorProgram);
 for(const m of highModels)if(m.items.length){
  gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.items),gl.STREAM_DRAW);
  gl.drawElementsInstanced(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_INT,0,m.items.length/8);
  m.items.length=0
 }
}
