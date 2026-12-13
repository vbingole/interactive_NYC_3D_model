// A snapped, orthographic depth map for the afternoon sun, and a lower-resolution
// mirrored skyline pass for the harbor. Reuse both when the camera is stationary.
const shadeP=program(`layout(location=0)in vec3 position;layout(location=1)in vec2 n;layout(location=2)in vec3 k;out vec2 mask;
void main(){mask=k.x==5.?n:vec2(0.);gl_Position=vec4(sunPoint(elevated(position))*2.-1.,1.);}`,`in vec2 mask;out vec4 color;void main(){if(length(mask)>.83)discard;color=vec4(1.);}`);
const shadowSize=2048;
let sunBounds=[0,0,1],reflectionSize=[0,0],lastReflection='',lastShadow='',baked=0;
function target(w,h,depthOnly){
 const fb=gl.createFramebuffer(),tex=gl.createTexture();
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,depthOnly?gl.NEAREST:gl.LINEAR);
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 if(depthOnly){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
 }else{
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  let z=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,z);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)
 }
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Light buffer unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {fb,tex,w,h}
}
const shadows=target(shadowSize,shadowSize,true),mirror=target(960,540,false);
function passes(){
 const span=2**ceil(Math.log2(clamp(cam[2]*2.55,512,8192)));
 const grid=span/16;
 sunBounds=[round(cam[0]/grid)*grid,round(cam[1]/grid)*grid,span];
 const key=sunBounds.join(',')+':'+baked;
 gl.enable(gl.DEPTH_TEST);
 if(day>.005&&key!==lastShadow){
  lastShadow=key;
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadows.fb);gl.viewport(0,0,shadowSize,shadowSize);
  gl.clear(gl.DEPTH_BUFFER_BIT);use(shadeP);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
  for(let t of tiles)if(t.mesh&&hypot(t.x-sunBounds[0],t.z-sunBounds[1])<span*.8+880)drawMesh(t.mesh,t.counts[min(1+(span<=2048),t.level)]);
  drawMesh(heroes);gl.disable(gl.POLYGON_OFFSET_FILL)
 }
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shadows.tex);gl.activeTexture(gl.TEXTURE0);
 const rk=cam.join()+','+day+','+W+','+H+','+baked;
 if(cam[2]<7000&&rk!==lastReflection&&(frame%3===0||!lastReflection)){
  lastReflection=rk;
  gl.bindFramebuffer(gl.FRAMEBUFFER,mirror.fb);gl.viewport(0,0,mirror.w,mirror.h);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const u=use(cityP);gl.uniform1f(u.invertY,-1);
  for(let [t,l] of visibleTiles)if(t.mesh&&t.h>=16)drawMesh(t.mesh,t.counts[0]);
  drawMesh(heroes);gl.uniform1f(u.invertY,1)
 }
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mirror.tex);gl.activeTexture(gl.TEXTURE0);
 gl.viewport(0,0,W,H)
}
