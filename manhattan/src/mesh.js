// CPU mesh builder. The three draw ranges share one GPU buffer per spatial cell.
let verts=new Float32Array(1024*1024),used=0,kind=0,seed=0,topY=0;
function start(k,s,h){kind=k;seed=s;topY=h}
function vertex(x,y,z,nx,nz){
 if(used+8>verts.length){let next=new Float32Array(verts.length*2);next.set(verts);verts=next}
 verts[used++]=x;verts[used++]=y;verts[used++]=z;verts[used++]=nx;verts[used++]=nz;verts[used++]=kind;verts[used++]=seed;verts[used++]=topY
}
function upload(){
 let vao=gl.createVertexArray(),b=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);
 gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,used),gl.STATIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,2,3][i],gl.FLOAT,false,32,[0,12,20][i])}
 gl.bindVertexArray(null);let n=used/8;used=0;return {vao,b,n}
}
function drawMesh(m,n=m.n){gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,n)}
function side(ax,az,bx,bz,cx,cz,dx,dz,low,high,sign=1){
 let vx=bx-ax,vz=bz-az,r=sign/(sqrt(vx*vx+vz*vz)||1),nx=vz*r,nz=-vx*r;
 vertex(ax,low,az,nx,nz);vertex(bx,low,bz,nx,nz);vertex(cx,high,cz,nx,nz);
 vertex(cx,high,cz,nx,nz);vertex(dx,high,dz,nx,nz);vertex(ax,low,az,nx,nz)
}
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
function tri(a,b,c,y){vertex(a[0],y,a[1],0,0);vertex(b[0],y,b[1],0,0);vertex(c[0],y,c[1],0,0)}
function cap(p,y,sign){
 if(p.length<3)return;
 if(p.length==4&&sign*cross(p[0],p[1],p[2])>=0&&sign*cross(p[2],p[3],p[0])>=0){
  tri(p[0],p[1],p[2],y);tri(p[2],p[3],p[0],y);return
 }
 let r=p.slice(),n=r.length,i=0,skip=0;
 while(n>3&&skip<n){
  i=i%n;let a=r[(i+n-1)%n],b=r[i],c=r[(i+1)%n],ok=sign*cross(a,b,c)>=0;
  if(ok)for(let j=2;j<n-1;j++){
   let v=r[(i+j)%n];if(sign*cross(a,b,v)>0&&sign*cross(b,c,v)>0&&sign*cross(c,a,v)>0){ok=false;break}
  }
  if(ok){tri(a,b,c,y);r.splice(i,1);n--;skip=0}else{i++;skip++}
 }
 for(let j=1;j+1<n;j++)tri(r[0],r[j],r[j+1],y)
}
function solid(p,low,high,k,s=.5,q=p){
 let area=0,n=p.length;for(let i=0;i<n;i++){let a=p[i],b=p[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}
 let sign=area>0?1:-1;start(k,s,high);
 for(let i=0;i<n;i++){
  let j=(i+1)%n,a=p[i],b=p[j],c=q[j],d=q[i];side(a[0],a[1],b[0],b[1],c[0],c[1],d[0],d[1],low,high,sign)
 }
 cap(q,high,sign)
}
function rect(x,z,w,l,t=0){
 let u=cos(t)*w/2,v=sin(t)*w/2,a=-sin(t)*l/2,b=cos(t)*l/2;
 return [[x-u-a,z-v-b],[x+u-a,z+v-b],[x+u+a,z+v+b],[x-u+a,z-v+b]]
}
function box(x,z,w,l,y,h,k,s=.5,t=0){solid(rect(x,z,w,l,t),y,y+h,k,s)}
function line(ax,az,bx,bz,y,w,k,s=.5,y2=y){
 const dx=bx-ax,dz=bz-az,len=sqrt(dx*dx+dz*dz)||1,x=-dz*w/(2*len),z=dx*w/(2*len);
 if((k===4||k===19||k===14)&&len>15){
  const x0=(ax+bx)/2,z0=(az+bz)/2,y0=(y+y2)/2;
  line(ax,az,x0,z0,y,w,k,s,y0);line(x0,z0,bx,bz,y0,w,k,s,y2);return
 }
 start(k,s,max(y,y2));
 vertex(ax-x,y,az-z,0,0);vertex(bx-x,y2,bz-z,0,0);vertex(bx+x,y2,bz+z,0,0);
 vertex(bx+x,y2,bz+z,0,0);vertex(ax+x,y,az+z,0,0);vertex(ax-x,y,az-z,0,0)
}
function ring(x,z,r,sides=12,ratio=1,offset=0){
 let pts=[];for(let i=0;i<sides;i++){let t=i*2*PI/sides+offset;pts.push([x+cos(t)*r,z+sin(t)*r*ratio])}return pts
}
function tube(x,z,low,high,r,r2,k=6,s=.5,n=12,x2=x,z2=z,ratio=1){solid(ring(x,z,r,n,ratio),low,high,k,s,ring(x2,z2,r2,n,ratio))}
function rand(a){let v=sin(a*12.845)*43758.43;return v-floor(v)}
let tiles=[],book,heroes,roadsByName=[],traffic=null,trafficCount=0,meshBytes=0,frame=0;
const lights=[];
function headlight(x,z,y,x2,z2,y2,phase,c){lights.push(x,y,z,x2,y2,z2,phase,c)}
let infoAt=new Map();
// For a relation with courts, triangulate the roof around every inner wall.
function courtyard(rings,b,h,m,s){
 const {vertices,holes}=earcut.flatten(rings),indices=earcut(vertices,holes);
 start(m,s,h);
 for(let a of indices)vertex(vertices[2*a],h,vertices[2*a+1],0,0);
 rings.forEach((ring,i)=>{
  const area=ring.reduce((sum,[x,z],j)=>{let [u,v]=ring[(j+1)%ring.length];return sum+x*v-z*u},0);
  for(let j=0;j<ring.length;j++){
   let a=ring[j],q=ring[(j+1)%ring.length];side(...a,...q,...q,...a,b,h,(i?-1:1)*Math.sign(area))
  }
 })
}
// Piers tagged as buildings must not also become occupied high-rises on the deck.
const towerPaths=[
 ['w1255363983','w317352708'],
 ['w1255353996','w317352033'],
 ['w1016434034','w1016434035'],
 ['w1016487159','w1016487155','w1016487154','w1016487157']
];
const modeledIDs=new Set([...towerPaths.flat(),'w1016434036','w1394104503','w278241774','w1255354003','w248166269','r16231018','w278033606','w161156112','w161156113','w266938639','w264768896','w764237515','w266010379','w265947358']);
const specialPaths=new Map();
function parseMap(arr){
 let view=new DataView(arr),i=0;
 function u16(){let v=view.getUint16(i,true);i+=2;return v}
 function s16(){let v=view.getInt16(i,true);i+=2;return v}
 function u32(){let v=view.getUint32(i,true);i+=4;return v}
 const location=j=>view.getInt16(j,true)*.5;
 const readPath=(j,n)=>{let p=[];for(let a=0;a<n;a++,j+=4)p.push([location(j),location(j+2)]);return p};
 while(i<arr.byteLength){
  let x=512*s16()+256,z=512*s16()+256,b=u32(),r=u32(),t=u32();
  let tile={x,z,lods:[[],[],[]],roads:[],roadIds:[],labels:[],trees:null,h:0,last:0,level:-1,readPath};
  for(let j=0;j<b;j++){
   let n=u16(),h=u16()*.1,base=u16()*.1,attr=view.getUint8(i++);
   let level=h>=47?0:h>=16?1:2;
   let id=book.info[infoAt.size][0];infoAt.set(i,infoAt.size);
   if(modeledIDs.has(id)){specialPaths.set(id,readPath(i,n));i+=4*n;continue}
   tile.h=max(h,tile.h);tile.lods[level].push(i,n,h,base,attr);i+=4*n
  }
  for(let j=0;j<r;j++){
   let n=u16(),id=u16(),flags=view.getUint8(i++),width=.1*view.getUint8(i++),grade=flags&7,bridge=!!(flags&8);
   let longest=0,ref=null;
   for(let o=0;o<n-1;o++){
    let off=i+o*4,x=location(off),z=location(off+2),u=location(off+4),v=location(off+6);
    let len=hypot(u-x,v-z);
    if(len>longest&&id){ref=[id,(x+u)/2,(z+v)/2,x,z,u,v,grade,bridge];longest=len}
    if(grade>=2&&!bridge&&len>30){
     let chance=rand(x*.74+z*3.17+j);
     if(chance<.57||grade>=3){
      let sx=(v-z)/len*width*.205,sz=-(u-x)/len*width*.205;
      let num=min(8,ceil(len/(grade>2?51:108)));
      for(let g=0;g<num;g++){
       let phase=chance+g/num;
       headlight(x+sx,z+sz,1.25,u+sx,v+sz,1.25,phase,.1);
       if(!(flags&16))headlight(u-sx,v-sz,1.25,x-sx,z-sz,1.25,phase+.22,.85);
      }
     }
    }
   }
   if(ref){tile.labels.push(ref);(roadsByName[id]??=[]).push([i,n,grade])}
   tile.roadIds.push(id);tile.roads.push(i,n,flags,width);i+=4*n
  }
  tile.trees=i;tile.tc=t;tile.location=location;i+=4*t;tiles.push(tile)
 }
 if(i!==arr.byteLength)throw Error('Incomplete map package');
 alignBridges();
}
function bake(tile,target){
 used=0;let ranges=[];
 for(let level=0;level<=target;level++){
  let list=tile.lods[level];
  for(let i=0;i<list.length;i+=5){
   let [off,n,h,b,flags]=[list[i],list[i+1],list[i+2],list[i+3],list[i+4]],p=tile.readPath(off,n);
   let s=rand(off*.135);
   let plans=book.plans?.[infoAt.get(off)];
   if(plans){for(let rings of plans)courtyard(rings,b,h,flags&3,s);continue}
   solid(p,b,h,flags&3,s);
   if(h>20&&h<115&&n<=9&&s>.45&&!(flags&16)){
    let x=0,z=0;for(let a of p){x+=a[0];z+=a[1]}x/=n;z/=n;
    let dx=p[1][0]-p[0][0],dz=p[1][1]-p[0][1];
    if(hypot(dx,dz)>10)box(x,z,4.8,3.3,h,1.8,9,.41,atan2(dz,dx))
   }
  }
  if(level===2){
   const r=tile.roads;
   for(let j=0;j<r.length;j+=4){
    const k=r[j+2]&7,bridge=r[j+2]&8;
    if(bridge&&nearBridge(tile.location(r[j]),tile.location(r[j]+2)))continue;
    let path=tile.readPath(r[j],r[j+1]),width=r[j+3];
    for(let m=1;m<path.length;m++){
     let [x,z]=path[m-1],[a,b]=path[m];
     line(x,z,a,b,bridge?5:.16+k*.02,width,k===0&&!bridge?19:4,k*.083);
     if(k>=2&&!bridge){
      let dx=a-x,dz=b-z,l=hypot(dx,dz);
      if(l<1)continue;
      let tx=dx/l,tz=dz/l;
      if(k<5){
       for(let side of [-1,1]){
        let off=side*(width*.5+1.23);
        line(x-tz*off,z+tx*off,a-tz*off,b+tx*off,.172,2.48,19,.4);
        off=side*width*.5;
        line(x-tz*off,z+tx*off,a-tz*off,b+tx*off,.196,.21,14,.42)
       }
      }
      if(l>19){
       const one=r[j+2]&16;
       if(!one)line(x+tx*7,z+tz*7,a-tx*7,b-tz*7,.278,.134,14,.36);
       else if(width>7)for(let h=9;h<l-9;h+=8)line(x+h*tx,z+h*tz,x+(h+3)*tx,z+(h+3)*tz,.277,.124,14,.68)
      }
     }
    }
   }
  }
  if(level===1){
   for(let n=0;n<tile.tc;n++){
    let off=tile.trees+n*4,x=tile.location(off),z=tile.location(off+2),s=rand(x+z*3.4),r=2.3+s*3.45;
    let ax=x+1444.15,az=z-3749.65,u=ax*.844+az*.536,v=-ax*.536+az*.844;
    if((abs(u)<13&&v>-24&&v<43)||hypot(x+1473.6,z-3795.3)<23||
       hypot(x-4532,z+7178)<99||hypot(x+1871,z-1243)<27||
       hypot(x+2801,z-5870)<41||hypot(x+2793,z-5993)<41)continue;
    // Two crossed alpha-cut foliage cards retain their silhouette at street level.
    // A third horizontal card fills in the crown in overhead views.
    start(5,s,r);
    const crown=(a,b)=>{for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
     vertex(x+r*(u*a[0]+v*b[0]),r*(1.42+v*b[1]),z+r*(u*a[1]+v*b[2]),u,v)
    };
    const theta=s*PI,c=cos(theta),d=sin(theta);
    crown([c,d],[0,1,0]);crown([-d,c],[0,.95,0]);crown([c,d],[-d,.06,c]);
    start(20,s,r);side(x-.15,z,x+.15,z,x+.075,z,x-.075,z,0,r*1.51);
    side(x,z-.15,x,z+.15,x,z+.075,x,z-.075,0,r*1.51)
   }
  }
  ranges.push(used/8)
 }
 release(tile);tile.mesh=upload();tile.counts=ranges;tile.level=target;meshBytes+=tile.mesh.n*32
}
function release(t){if(!t.mesh)return;meshBytes-=t.mesh.n*32;gl.deleteBuffer(t.mesh.b);gl.deleteVertexArray(t.mesh.vao);t.mesh=null;t.level=-1}
let visibleTiles=[];
function prepareTiles(){
 frame++;
 let visible=visibleTiles=[];
 for(let t of tiles){
  let [x,y,d]=project(t.x,t.h*.45,t.z),r=CH*.5*fov*541/max(1,d-370);
  if(d< -445||d>reach+380||x< -r||x>CW+r||y< -r||y>CH+r)continue;
  let l=d<min(2100,620+cam[2]*2.1)||cam[2]<5200&&d<cam[2]*1.38?2:(d<6250||cam[2]>6000&&cam[2]<12600&&d<cam[2]*1.3?1:0);
  if(l===0&&t.h<47)continue;
  visible.push([t,l,abs(d-cam[2])+.65*hypot(t.x-cam[0],t.z-cam[1])]);
 }
 visible.sort((a,b)=>a[2]-b[2]);
 let cost=0;
 for(let [t,l] of visible){
  if(t.level<l&&cost<230000){bake(t,l);baked++;cost+=t.mesh.n+1200}
  if(t.mesh)t.last=frame;
 }
 if(meshBytes>149000000)for(let t of tiles)if(t.last<frame-14)release(t);
}
function drawTiles(){
 for(const [t,l] of visibleTiles)if(t.mesh)drawMesh(t.mesh,t.counts[min(t.level,l)])
}
const lightProgram=program(`
layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 timing;
out vec3 tint;
void main(){
 vec3 p=mix(a,b,fract(sim*10./max(1.,length(b-a))+timing.x));
 vec4 q=project(p);gl_Position=q;float d=q.w;
 float near=1.-smoothstep(1800.,4800.,d);
 gl_PointSize=clamp(1.3+lens.w*3.8/max(3.,d),1.,22.);
 tint=mix(vec3(1.,.827,.545),vec3(1.,.135,.029),step(.5,timing.y))*(.37+.8*near)*(1.-day*.63);
 if((d<795.&&distanceToTarget<1250.)||d>reach*.8||d>7500.)gl_Position=vec4(2.,2.,2.,1.);
}`,`in vec3 tint;out vec4 color;
void main(){float r=length(gl_PointCoord-.5)*2.;color=vec4(tint*(exp(-r*r*5.)+.24*exp(-r*r*1.4)),1.);}`);
function makeLights(){
 traffic=gl.createVertexArray();gl.bindVertexArray(traffic);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lights),gl.STATIC_DRAW);
 trafficCount=lights.length/8;lights.length=0;
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i*12)}
 gl.bindVertexArray(null)
}
function drawTraffic(){
 if(!layers.traffic||cam[2]>7000)return;
 use(lightProgram);gl.bindVertexArray(traffic);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
 gl.drawArrays(gl.POINTS,0,trafficCount);
 gl.depthMask(true);gl.disable(gl.BLEND)
}
