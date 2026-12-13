// GPU instances use a local forward axis +X, up +Y and right +Z.
const lifeP=program(`
layout(location=0)in vec3 pos;layout(location=1)in vec2 normal;layout(location=2)in vec3 material;
layout(location=3)in vec4 pose;layout(location=4)in vec4 state;
flat out vec3 paint;out vec3 relative;out vec3 world;flat out float mat;
vec3 coat(float r){
 if(r<.16)return vec3(.97,.58,.035);
 if(r<.32)return vec3(.88,.89,.87);
 if(r<.47)return vec3(.12,.195,.28);
 if(r<.66)return vec3(.105,.104,.118);
 if(r<.8)return vec3(.55,.59,.63);
 if(r<.89)return vec3(.65,.095,.067);
 return vec3(.12,.34,.31);
}
void main(){
 float seed=state.x;float phase=state.y;
 vec3 p=pos;mat=material.x;
 if(mat>=20.){
  float s=material.y;
  if(abs(s)>.1){
   bool arm=abs(s)>1.5;
   float pivot=arm?1.39:.86;
   float a=(arm?-.47:.435)*sin(phase)*sign(s);
   vec2 q=p.xy-vec2(0.,pivot);
   if(!arm&&p.y<.44){
    float bend=.6*max(0.,-cos(phase)*sign(s));
    vec2 calf=p.xy-vec2(0.,.44);
    q=vec2(calf.x*cos(bend)+calf.y*sin(bend),calf.y*cos(bend)-calf.x*sin(bend))+vec2(0.,.44-pivot);
   }
   p.xy=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)+pivot);
  }
  p.y+=.034*abs(sin(phase));p*=.92+.16*seed;
 }else if(mat==6.){
  vec2 pivot=vec2(material.y,.351),q=p.xy-pivot;
  p.xy=vec2(q.x*cos(phase)+q.y*sin(phase),q.y*cos(phase)-q.x*sin(phase))+pivot;
 }
 relative=p;
 vec2 u=pose.zw,v=vec2(-u.y,u.x),n=normal.x*u+normal.y*v;
 vec2 xz=pose.xy+u*p.x+v*p.z;
 world=vec3(xz.x,state.w+p.y,xz.y);
 gl_Position=project(world);
 float light=length(n)<.1?1.:.38+.6*max(0.,dot(n,vec2(-.86,.51)));
 vec3 tint=coat(seed);
 if(mat==1.)tint=mix(vec3(.062,.1,.145),vec3(.285,.444,.57),light);
 if(mat==2.||mat==23.)tint=vec3(.047,.05,.063);
 if(mat==3.||mat==6.)tint=vec3(.49,.51,.53);
 if(mat==20.)tint=mix(coat(fract(seed*3.41)),vec3(.21,.135,.13),.12);
 if(mat==21.)tint=mix(vec3(.27,.14,.09),vec3(.94,.708,.51),fract(seed*7.03));
 if(mat==22.)tint=mix(vec3(.065,.082,.126),vec3(.26,.304,.36),fract(seed*1.934));
 if(mat==7.&&seed>=.16)gl_Position=vec4(2.,2.,2.,1.);
 paint=tint*(.58+light*.58)*mix(vec3(.63,.61,.59),vec3(1.),day);
 if(mat==4.)paint=vec3(1.,.955,.789);
 if(mat==5.)paint=vec3(.65+.35*state.z,.03+.14*state.z,.012);
 if(mat==7.)paint=vec3(1.,.86,.48);
}`,`
in vec3 relative;in vec3 world;flat in float mat;flat in vec3 paint;out vec4 color;
void main(){
 vec3 c=paint;
 if(mat==9.||mat==10.){
  vec2 p=relative.xz/(mat==9.?vec2(2.98,1.45):vec2(.56,.37));
  float r=length(p);
  color=vec4(.008,.009,.015,.72*(1.-smoothstep(.46,1.,r)));return;
 }
 if(mat==11.){
  float t=(relative.x-2.)/8.;
  float glow=pow(max(0.,1.-t),2.)*(1.-smoothstep(.5,1.1+t*2.,abs(relative.z)));
  color=vec4(.99,.9,.7,glow*.39*(1.-day));return;
 }
 if(mat==1.)c+=vec3(.17,.23,.255)*smoothstep(.97,1.48,relative.y);
 if(mat==0.){
  if(relative.y>1.4)c+=vec3(.092,.09,.082);
  if(abs(relative.z)>.85){
   c*=.72+.23*smoothstep(.32,.78,relative.y);
   if(abs(relative.y-.79)<.022)c+=.195;
   if(abs(relative.x+.31)<.014||abs(relative.y-.4)<.021)c*=.56;
  }
 }
 if(mat==3.&&abs(relative.z)>.94){
  vec2 q=vec2(abs(relative.x)-1.43,relative.y-.351);
  c*=.54+.36*step(.6,sin(atan(q.y,q.x)*7.))+.43*step(.18,length(q));
 }
 if(mat==20.)c*=.88+.16*smoothstep(.8,1.4,relative.y);
 if(mat==21.&&relative.x>.101&&abs(relative.y-1.6)<.018&&abs(abs(relative.z)-.043)<.019)c*=.26;
 if(mat!=4.&&mat!=5.&&mat!=7.)c*=mix(1.,sunlight(world),day*.68);
 color=vec4(mist(c,1./gl_FragCoord.w),1.);
}`);
let models={};
function makeModel(key,build){
 used=0;build();let m=upload();m.buf=gl.createBuffer();m.items=[];
 gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i+3);gl.vertexAttribPointer(i+3,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i+3,1)
 }
 gl.bindVertexArray(null);models[key]=m
}
function makeModels(){
 makeModel('auto',()=>{
  solid(rect(0,0,4.36,1.81),.22,.77,0,0,rect(0,0,4.54,1.83));
  solid(rect(0,0,4.54,1.83),.77,.94,0,0,rect(-.08,0,4.29,1.75));
  solid(rect(-.24,0,3.11,1.72),.94,1.49,1,0,rect(-.32,0,1.83,1.43));
  box(-.32,0,1.89,1.46,1.48,.078,0);
  box(-.27,0,.51,.82,1.56,.21,7);
  box(2.277,0,.026,.91,.32,.3,2);box(-2.274,0,.02,.46,.47,.195,3);
  for(let s of [-1,1]){
   box(2.25,.658*s,.092,.415,.635,.181,4);box(-2.251,.652*s,.089,.43,.596,.23,5);
   box(-.34,.81*s,.106,.09,.935,.54,2);
   box(.85,.969*s,.24,.19,1.02,.112,0);
   for(let x of [-1.43,1.43]){
    const disc=(r,z,k)=>{let wheel=ring(0,0,r,12);for(let i=0;i<12;i++){
     let a=wheel[i],b=wheel[(i+1)%12];start(k,x,0);
     const point=(u,v,w)=>vertex(x+u,.351+v,w,0,s);
     point(0,0,z);point(...a,z);point(...b,z);
     if(k===2){point(...a,z);point(...b,z);point(...a,z-s*.23);point(...a,z-s*.23);point(...b,z);point(...b,z-s*.23)}
    }};
    disc(.344,s*.956,2);disc(.222,s*.963,3);
    for(let i=0;i<3;i++){
     let u=.177*cos(i*PI/3),v=.177*sin(i*PI/3);
     start(6,x,0);vertex(x-u,.351-v,s*.969,0,s);vertex(x+u,.351+v,s*.969,0,s);vertex(x-v*.28,.351+u*.28,s*.969,0,s)
    }
   }
  }
 });
 makeModel('farCar',()=>{box(0,0,4.45,1.84,.2,.76,0);box(-.22,0,2.24,1.59,.96,.55,1);box(2.19,0,.2,1.6,.65,.27,4);box(-2.19,0,.2,1.6,.65,.27,5)});
 makeModel('walker',()=>{
  tube(0,0,.793,1.31,.155,.193,20,0,8,0,0,1.28);
  tube(0,0,1.31,1.47,.193,.09,20,0,8,0,0,1.28);
  tube(.021,0,1.45,1.67,.083,.13,21,0,8,.03,0,.88);
  tube(.017,0,1.63,1.76,.141,.086,23,0,8,.02,0,.89);
  for(let s of [-1,1]){
   tube(0,s*.104,.42,.88,.075,.094,22,s,6);
   tube(0,s*.104,.075,.45,.052,.075,22,s,6);
   box(.047,s*.104,.236,.139,.01,.091,23,s);
   tube(0,s*.232,1.051,1.401,.062,.077,20,2*s,6);
   tube(.076,s*.232,.793,1.05,.048,.062,20,2*s,6,0,s*.232);
   tube(.082,s*.232,.725,.821,.044,.052,21,2*s,6)
  }
 });
 makeModel('shade',()=>{line(-3,0,3,0,.012,3,9);line(2,0,10,0,.017,6.2,11)});
 makeModel('foot',()=>line(-.6,0,.6,0,.01,.83,10));
}
function drawLife(){
 if(!netReady||cam[2]>1250)return;
 if(streetMesh&&cam[2]<585){use(cityP);drawMesh(streetMesh);if(typeof drawBoards==="function")drawBoards()}
 const {auto,farCar,walker,shade,foot}=models;
 for(const m of Object.values(models))m.items.length=0;
 function visible(x,z,h,maxD){
  const [u,v,d]=project(x,h,z);
  return d>0&&d<maxD&&u>-140&&v>-140&&u<CW+140&&v<CH+140?d:0
 }
 function walk(x,z,dx,dz,seed,s,y=.313){
  const d=visible(x,z,1,260);if(!d)return;
  let p=[x,z,dx,dz,seed,s*PI/.735,0,y];
  (d<48&&highModels.length?highModels[floor(mod(p[5]/(2*PI),1)*20)]:walker).items.push(...p);foot.items.push(...p)
 }
 if(layers.traffic){
  for(let c of cars){
   const [x,z,dx,dz]=lanePose(c.l,c.s),d=visible(x,z,1,850);
   if(!d)continue;
   let p=[x,z,dx,dz,c.seed,mod(c.distance/.345,PI*2),c.brake,.297];
   (d<82&&highModels.length?highModels[c.seed<.16?21:c.seed<.23?24:c.seed<.42?23:c.seed<.73?22:25]:d<195?auto:farCar).items.push(...p);if(d<280)shade.items.push(...p)
  }
  for(const bridgeSpec of bridges){
   const [,x,z,X,Z,w]=bridgeSpec;
   const l=hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l;
   for(let dir of [-1,1])for(let i=0;i<l/42;i++){
    const s=mod(i*l/ceil(l/42)+dir*simTime*14,l),a=x+dx*s-dz*dir*w*.24,b=z+dz*s+dx*dir*w*.24;
    const y=bridgeDeck(bridgeSpec,s);
    const d=visible(a,b,y,900);if(d)(d<195?auto:farCar).items.push(a,b,dir*dx,dir*dz,rand(i+dir),mod(s/.345,PI*2),0,y+.06)
   }
  }
 }
 if(layers.people&&cam[2]<460){
  for(let e of localRoads){
   if(e.grade>=5||e.len<23||hypot(e.a.x-cam[0],e.a.z-cam[1])>e.len+310)continue;
   let start=e.a.signal?e.a.radius+1:6,end=e.len-(e.b.signal?e.b.radius+1:6),len=end-start;
   if(len<5)continue;
   let count=ceil(len/17);
   for(let side of [-1,1])for(let i=0;i<count;i++){
    let seed=rand(e.seed+i*1.62+side),dir=seed>.5?1:-1;
    let pace=1.19+.31*rand(e.seed+side);
    let s=mod(simTime*pace*dir+len*(i+.9*rand(i+side*e.seed))/count,len);
    let off=side*(e.width*.5+1.26+dir*.43+.14*sin(seed*15+simTime*.68));
    let x=e.a.x+e.dx*(s+start)-e.dz*off,z=e.a.z+e.dz*(s+start)+e.dx*off;
    if(e.neighbors?.some(f=>{
     let a=x-f.a.x,b=z-f.a.z,h=a*f.dx+b*f.dz;
     return h>=0&&h<=f.len&&abs(a*f.dz-b*f.dx)<f.width*.5+.19
    }))continue;
    walk(x,z,e.dx*dir,e.dz*dir,seed,simTime*pace+seed)
   }
  }
  for(let n of localNodes){
   if(hypot(n.x-cam[0],n.z-cam[1])>265)continue;
   for(let e of n.edges){
    if(e.len<n.radius+3||e.grade>=5)continue;
    let dir=e.a===n?1:-1,dx=e.dx*dir,dz=e.dz*dir;
    let t=phaseAt(n,axisGroup(n,dx,dz)),width=e.width+2.7;
    for(let i=0;i<4;i++){
     let seed=rand(i+e.seed),s=i%2?1:-1,speed=max(width/15,1.23+seed*.31);
     let u=(t-24-i*.98)*speed;
     if(u< -3||u>width+3)continue;
     let v=(u-width/2)*s,r=n.radius+s*(.32+.52*seed);
     walk(n.x+dx*r-dz*v,n.z+dz*r+dx*v,-dz*s,dx*s,seed,u,.316)
    }
   }
  }
 }
 use(lifeP);
 for(const m of [shade,foot,auto,farCar,walker]){
  if(!m.items.length)continue;
  let blend=m===shade||m===foot;
  if(blend){gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
  gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.items),gl.STREAM_DRAW);
  gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,m.items.length/8);
  if(blend){gl.depthMask(true);gl.disable(gl.BLEND)}
 }
 drawDetailed()
}
