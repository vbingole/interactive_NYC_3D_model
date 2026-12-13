// Build a small local texture atlas. Names come from OSM. Sign design, exact
// mounting point, width and lettering are illustrative.
let boards=null,boardImage=null;
const boardP=program(`layout(location=0)in vec3 pos;layout(location=1)in vec2 uv;
out vec2 coord;out vec3 world;
void main(){coord=uv;world=pos;gl_Position=project(pos);}`,`
in vec2 coord;in vec3 world;uniform sampler2D atlas;out vec4 color;
void main(){
 vec2 uv=coord;
 if(!gl_FrontFacing)uv.x=(2.*floor(uv.x*4.)+1.)*.25-uv.x;
 vec3 c=texture(atlas,uv).rgb;
 c*=mix(.86,.53+.52*sunlight(world),day);
 color=vec4(mist(c,1./gl_FragCoord.w),1.);
}`);
function frontages(){
 if(!book.shops||!document.createElement)return;
 if(boards){gl.deleteBuffer(boards.b);gl.deleteVertexArray(boards.vao)}
 const page=document.createElement('canvas');page.width=2048;page.height=2048;
 const pen=page.getContext('2d');pen.textAlign='center';pen.textBaseline='middle';
 let count=0;used=0;
 function board(name,x,z,h,dx,dz,w,t,street=false){
  if(count>=128)return;
  let u=(count%4)*512,v=floor(count/4)*64;count++;
  pen.fillStyle=street?'#075d43':['#1e2527','#6a251a','#16362e','#252930','#222021','#243949'][count%6];
  pen.fillRect(u,v,512,64);
  pen.strokeStyle=street?'#eefdf6':'#d8be813b';pen.lineWidth=street?2:1;pen.strokeRect(u+5,v+5,502,54);
  pen.fillStyle=street?'#fcfffa':'#fff3da';
  pen.font=street?'bold 45px Helvetica':count%3?'600 34px Helvetica':'bold 38px Georgia';
  pen.fillText(street?name:name.toUpperCase(),u+256,v+34,464);
  const point=(s,r)=>vertex(x+dx*s*w*.5,h+r*t*.5,z+dz*s*w*.5,(u+256+s*253)/2048,(v+32-r*29)/2048);
  start(0,0,0);point(-1,-1);point(1,-1);point(1,1);point(-1,-1);point(1,1);point(-1,1)
 }
 const near=(a,b)=>hypot(a.x-anchorX,a.z-anchorZ)-hypot(b.x-anchorX,b.z-anchorZ);
 for(const n of localNodes.slice().sort(near)){
  if(count>=48||hypot(n.x-anchorX,n.z-anchorZ)>205)break;
  for(const e of n.edges){
   if(e.len<n.radius+3||e.grade>=5||e.one&&e.b!==n)continue;
   let s=e.a===n?1:-1,dx=e.dx*s,dz=e.dz*s;
   let cross=n.edges.filter(f=>f.id&&f.id!==e.id&&abs(f.dx*dx+f.dz*dz)<.68).sort((a,b)=>b.len-a.len)[0];
   if(!cross)continue;
   let name=book.streets[cross.id][0].replace('Street','St').replace('Avenue','Ave').replace('West ','W ').replace('East ','E ').replace('Place','Pl');
   let k=e.width*.5+.32,x=n.x+dx*n.radius+dz*k,z=n.z+dz*n.radius-dx*k;
   board(name,x+.15*dx,z+.15*dz,3.73,dz,-dx,clamp(name.length*.175,1.65,3.16),.409,true)
  }
 }
 const shops=book.shops.filter(([,x,z])=>abs(x-anchorX)<198&&abs(z-anchorZ)<198);
 const walls=[];
 for(let tile of tiles){
  if(hypot(tile.x-anchorX,tile.z-anchorZ)>660)continue;
  for(let l of tile.lods)for(let j=0;j<l.length;j+=5){
   if(l[j+3]>1||l[j+2]<5||hypot(tile.location(l[j])-anchorX,tile.location(l[j]+2)-anchorZ)>305)continue;
   const p=tile.readPath(l[j],l[j+1]);
   for(let k=0;k<p.length;k++){
    let [x,z]=p[k],[a,b]=p[(k+1)%p.length],len=hypot(a-x,b-z);
    if(len<4)continue;
    walls.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len})
   }
  }
 }
 const byDist=([,x,z])=>hypot(x-anchorX,z-anchorZ);
 const occupied=[];
 const roads=localRoads.filter(e=>hypot(e.a.x-anchorX,e.a.z-anchorZ)<e.len+270);
 for(let [name,x,z,,,address] of shops.sort((a,b)=>byDist(a)-byDist(b))){
  if(count>=128)break;
  let roadDist=46,target;
  for(let e of roads){
   let u=clamp((x-e.a.x)*e.dx+(z-e.a.z)*e.dz,0,e.len),a=e.a.x+e.dx*u,b=e.a.z+e.dz*u;
   let dist=hypot(x-a,z-b);
   if(address&&e.id&&address.includes(book.streets[e.id][0]))dist*=.39;
   if(dist<roadDist){target=[a,b,e];roadDist=dist}
  }
  if(!target)continue;
  let [tx,tz,road]=target,score=32,choice;
  for(let f of walls){
   if(abs(f.x-x)>f.len+23||abs(f.z-z)>f.len+23||abs(f.dx*road.dx+f.dz*road.dz)<.81)continue;
   let w=min(6.1,f.len-.42),s=clamp((tx-f.x)*f.dx+(tz-f.z)*f.dz,w/2,f.len-w/2);
   let a=f.x+f.dx*s,b=f.z+f.dz*s,d=hypot(x-a,z-b)*.54+hypot(tx-a,tz-b);
   if(d>=score)continue;
   let sign=Math.sign((tx-a)*f.dz-(tz-b)*f.dx);
   if(!sign||occupied.some(([u,v])=>hypot(a-u,b-v)<5.9))continue;
   score=d;choice=[a+.115*sign*f.dz,b-.115*sign*f.dx,3.55,-f.dx*sign,-f.dz*sign,w,.77]
  }
  if(choice){occupied.push(choice);board(name,...choice)}
 }
 boards=upload();if(!boardImage)boardImage=texture();
 gl.bindTexture(gl.TEXTURE_2D,boardImage);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page);gl.generateMipmap(gl.TEXTURE_2D)
}
function drawBoards(){
 if(!boards||cam[2]>390)return;
 gl.bindTexture(gl.TEXTURE_2D,boardImage);use(boardP);drawMesh(boards);gl.bindTexture(gl.TEXTURE_2D,groundTexture)
}
