// A representative platform and train in metres. X follows the tracks.
function makeStation(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.setPixelRatio(min(devicePixelRatio||1,1.6,sqrt(2000000/(innerWidth*innerHeight))));
 const scene=new T.Scene(),cam3=new T.PerspectiveCamera(66,1,.035,340);
 scene.background=new T.Color(0x080c10);scene.fog=new T.FogExp2(0x10151c,.021);
 const group=parent=>{let g=new T.Group();parent.add(g);return g};
 const platform=group(scene),train=group(scene),doors=[group(train),group(train)],tube=group(scene);
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
 const lit=color=>new T.MeshBasicMaterial({color});
 const black=mat(0x11171b),iron=mat(0x384147),steel=mat(0xbbc2c2,{metalness:.36,roughness:.34}),
 chrome=mat(0xdce1df,{metalness:.43,roughness:.21}),navy=mat(0x173958),white=mat(0xd6d8ce),
 rubber=mat(0x222325),blue=mat(0x479ad0,{roughness:.32}),gold=mat(0xe8ac25),yellow=mat(0xffcd3a),
 lamp=lit(0xfffce6),bulb=lit(0xffe5a0),red=lit(0xff4929),green=lit(0x1de79c);
 // Tile actual stone scans at a stable world scale. Bake the grout and floor wear into the color map.
 function pattern(i,reps,rows,tint,grid=false){
  let c=document.createElement('canvas');c.width=c.height=1024;
  let ctx=c.getContext('2d');
  ctx.drawImage(detailAtlas,512*(i%4),512*floor(i/4),512,512,0,0,1024,1024);
  ctx.fillStyle=tint;ctx.fillRect(0,0,1024,1024);
  if(grid){
   for(let y=0;y<1024;y+=64)for(let x=-128;x<1024;x+=128){
    let a=x+(y/64%2)*64;
    ctx.strokeStyle='#4241357f';ctx.lineWidth=3;ctx.strokeRect(a,y,128,64);
    ctx.strokeStyle='#ffffffe0';ctx.lineWidth=1;ctx.strokeRect(a+2,y+2,124,60);
    ctx.fillStyle='rgba(95,85,60,'+rand(x+43*y)*.12+')';ctx.fillRect(a,y,128,64)
   }
  }
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(reps,rows);t.anisotropy=4;
  return mat(0xffffff,{map:t,roughness:grid?.27:.64})
 }
 const concrete=pattern(7,26,2,'#968c803d'),tiles=pattern(4,36,1.4,'#fffdf3ce',true),dark=pattern(0,30,1,'#12161999'),flooring=pattern(0,7,1,'#39434ddb');
 const matWood=mat(0x865835),glass=mat(0x6a939e,{transparent:true,opacity:.24,roughness:.12,depthWrite:false});
 const batches=new Map(),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,12);
 function add(parent,material,x,y,z,w,h,d,geometry=cube,angle=0){
  const key=parent.id+':'+material.id+':'+geometry.id;
  let b=batches.get(key);if(!b)batches.set(key,b={parent,material,geometry,matrices:[]});
  let m=new T.Matrix4().makeRotationZ(angle);m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);b.matrices.push(m)
 }
 const pole=(g,m,x,y,z,d,h,rot=0)=>add(g,m,x,y,z,d,h,d,cyl,rot);
 function label(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d');
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshBasicMaterial({map});
  material.print=(...a)=>{cx.fillStyle='#0a0d11';cx.fillRect(0,0,w,h);cx.fillStyle='#fff';cx.textBaseline='middle';draw(cx,...a);map.needsUpdate=true};return material
 }
 const poster=label(512,688,(c,title,color)=>{
  c.fillStyle=color;c.fillRect(0,0,512,688);c.fillStyle='#f3e6c9';
  c.font='bold 64px Helvetica';c.fillText(title,26,65,457);c.font='26px Helvetica';c.fillText('New York   /   City Series',28,131);
  c.beginPath();c.arc(254,376,174,0,2*PI);c.fill();
  for(let i=0;i<30;i++){
   c.fillStyle=i%3?'#182938':'#2f4c56';
   let u=i*18,h=110+rand(i*2+21)*249;
   c.fillRect(u,688-h,27,h);
   c.fillStyle='#ffdc8e';for(let j=0;j<6;j++)if(rand(i+j)>.4)c.fillRect(u+4,702-h+j*16,6,6)
  }
 });poster.print('After Dark','#b85231');
 const sign=label(1024,160,(c,name)=>{
  c.fillRect(0,8,1024,6);c.font='bold 98px Helvetica,Arial';c.fillText(name,25,90,967)
 });
 const exit=label(768,140,c=>{c.fillStyle='#cf3425';c.fillRect(0,0,256,140);c.fillStyle='white';c.font='bold 84px Arial';c.fillText('Exit',43,77);c.font='bold 63px Arial';c.fillText('↑   Street level',287,75,450)});exit.print();
 const route=label(256,256,(c,s,color)=>{c.fillStyle=color;c.beginPath();c.arc(128,128,120,0,2*PI);c.fill();c.fillStyle='#fff';c.textAlign='center';c.font='bold 162px Arial';c.fillText(s,128,143,200)});
 const strip=label(1536,164,(c,r,color,next)=>{
  c.fillStyle=color;c.fillRect(0,0,168,164);
  c.fillStyle='#fff';c.font='bold 122px Arial';c.fillText(r,42,90,103);c.font='bold 85px Arial';
  c.fillText('Next   '+next,205,88,1270)
 });
 for(let a of [-4.4,0,4.4])for(let d of [-1,1])panel(train,strip,a,2.185,d*1.36,2.44,.26,d>0?PI:0);
 const led=label(1024,128,(c,s)=>{c.fillStyle='#ffb32c';c.font='bold 87px monospace';c.fillText(s.toUpperCase(),16,66,990)});
 function panel(g,m,x,y,z,w,h,angle=0){
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),m);plane.position.set(x,y,z);plane.rotation.y=angle;g.add(plane)
 }
 // Station shell, mechanical ceiling, flanged columns, wayfinding and tactile edge.
 add(platform,concrete,-30,-.59,4.95,120,1.18,6.7);
 add(platform,tiles,-30,1.77,8.36,120,3.55,.15);
 add(platform,tiles,-30,1.14,-2.08,120,4.8,.16);
 for(let z of [-1.98,8.255]){
  add(platform,navy,-30,2.05,z,120,.27,.034);
  add(platform,black,-30,.15,z,120,.3,.034);
  add(platform,gold,-30,2.225,z,120,.027,.035);
 }
 add(platform,iron,-30,3.59,3.1,120,.24,11);
 add(platform,gold,-30,.015,1.9,120,.03,.59);
 add(platform,rubber,-30,-.14,1.597,120,.28,.03);
 for(let i=-90;i<30;i+=.091)for(let j=0;j<5;j++)pole(platform,yellow,i,.035,1.698+j*.102,.039,.012);
 for(let z of [-1.57,-1.42,-1.28,2.87,3.04,6.4,6.52,6.64,6.76,7.1])pole(platform,black,-30,3.16,z,.091,120,PI/2);
 for(let x=-88;x<30;x+=4){
  add(platform,iron,x,3.33,3.2,.19,.28,10.6);
  for(let z of [2.27,5.08,7.74]){
   add(platform,black,x,3.075,z,3.84,.11,.31);add(platform,lamp,x,3.012,z,3.72,.043,.224)
  }
  if(x%8)continue;
  add(platform,navy,x,1.57,5,.24,3.14,.24);
  for(let s of [-1,1])add(platform,navy,x+s*.135,1.57,5,.052,3.14,.45);
  for(let y of [.12,2.99])add(platform,iron,x,y,5,.43,.24,.54);
  for(let s of [-1,1])for(let i=0;i<8;i++)add(platform,iron,x+s*.17,.34+i*.35,5.14,.026,.039,.04);
  if(x%16===0){
   for(let k of [-1,1]){
    panel(platform,poster,x+4*k,1.71,-1.938,1.23,1.65);
    panel(platform,poster,x+4*k,1.71,8.204,1.23,1.65,PI)
   }
   panel(platform,sign,x,1.7,-1.943,4.25,.66);
   panel(platform,sign,x,1.7,8.21,4.25,.66,PI);
   for(let s of [-1,1])panel(platform,exit,x+s*.012,2.524,3.31,2.36,.426,s*PI/2);
   for(let z of [2.35,4.24])add(platform,black,x,2.96,z,.05,.49,.054);
   for(let i=0;i<6;i++)add(platform,matWood,x,.42+i*.015,6.84+i*.086,3.4,.07,.076);
   for(let i=0;i<5;i++)add(platform,matWood,x,.59+.103*i,7.29+i*.022,3.4,.093,.07);
   for(let a of [-1.43,0,1.43])add(platform,iron,x+a,.2,7.06,.096,.4,.55)
  }
 }
 // Continuous ties and rails beneath both the platform and the moving train.
 add(tube,dark,0,-1.31,0,256,.12,5);
 for(let z of [-.72,.72]){
  add(tube,iron,0,-1.021,z,256,.18,.083);add(tube,steel,0,-.911,z,256,.04,.108)
 }
 for(let i=-128;i<128;i+=.68)add(tube,rubber,i,-1.192,0,.23,.13,2.41);
 for(let s of [-1,1]){
  add(tube,black,0,1.2,s*8.75,256,5.3,.3);
  for(let i=-128;i<128;i+=8){
   add(tube,iron,i,1.1,s*8.41,.31,4.66,.32);
   add(tube,bulb,i,1.49,s*8.22,.81,.087,.1)
  }
 }
 for(let i=-128;i<128;i+=8){
  add(tube,black,i,1.1,-1.85,.28,4.65,.25);
  if(i%24===0)add(tube,green,i,1.83,-1.696,.095,.131,.051)
 }
 // Stainless car shell, paired doors, aisle fittings and cab.
 for(let car=0;car<6;car++){
  const o=-18.25*car;
  add(train,black,o,-.38,0,17.89,.69,2.64);
  add(train,flooring,o,-.015,0,17.91,.09,2.91);
  add(train,white,o,2.395,0,17.9,.18,2.92);
  if(car===0){
   for(let i=-8;i<=8;i+=2){
    add(train,rubber,i,2.293,0,.018,.017,2.79);
    for(let z of [-.47,.47])for(let a=0;a<5;a++)add(train,iron,i+.65,2.29,z+Math.sign(z)*a*.028,.78,.02,.014)
   }
  }
  add(train,steel,o,2.524,0,17.92,.12,2.78);
  for(let s of [-1,1]){
   let z=s*1.421;
   add(train,steel,o,2.222,z,17.9,.35,.084);
   add(train,black,o,2.063,z,17.9,.041,.09);
   add(train,lamp,o,2.291,s*.84,17.52,.05,.19);
   pole(train,chrome,o,1.987,s*.73,.041,17.6,PI/2);
   for(let x of [-8.01,-4.4,0,4.4,8.01]){
    const w=abs(x)>7?1.878:2.97;
    add(train,steel,o+x,.484,z,w,.942,.089);
    for(let j=0;j<5;j++)add(train,chrome,o+x,.21+j*.108,z+s*.052,w,.023,.017);
    for(let u of [-1,1])add(train,steel,o+x+u*(w*.5-.138),1.5,z,.276,1.1,.091);
    for(let y of [.984,2.024])add(train,rubber,o+x,y,z,w-.55,.065,.098);
    // Window openings with a light transparent tint.
    add(train,glass,o+x,1.5,z,w-.59,.99,.07);
    if(car===0){
     add(train,blue,o+x,.458,s*1.131,w-.18,.16,.471);
     const seats=round((w-.18)/.466);
     for(let a=1;a<seats;a++){
      let sep=o+x+(w-.18)*(a/seats-.5);
      add(train,navy,sep,.46,s*1.131,.007,.166,.48);
      add(train,navy,sep,.72,s*1.313,.007,.427,.124)
     }
     add(train,blue,o+x,.72,s*1.313,w-.18,.427,.12);
     for(let u of [-1,1]){
      pole(train,chrome,o+x+u*(w/2-.09),1.163,s*.78,.042,2.29);
      add(train,steel,o+x+u*(w/2-.09),.51,s*1.099,.037,.97,.53)
     }
    }
   }
   for(let j=0;j<4;j++){
    const x=o-6.6+4.4*j;
    for(let u of [-1,1]){
     let g=s===1?doors[(u+1)/2]:train,a=x+u*.366,b=z+s*.096;
     add(g,steel,a,.551,b,.729,1.061,.055);add(g,steel,a,1.953,b,.729,.197,.055);
     for(let side of [-1,1])add(g,steel,a+side*.316,1.465,b,.097,.8,.055);
     add(g,glass,a,1.46,b,.543,.795,.039);
     add(g,rubber,a-u*.349,1.04,b+s*.03,.032,2,.02);
     add(g,gold,a,.964,b+s*.035,.45,.045,.01)
    }
   }
   panel(train,led,o,2.22,z+s*.05,2.3,.26,s>0?0:PI);
   for(let x of [-6,6])add(train,black,o+x,-.634,s*.99,2.43,.54,.42);
  }
  add(train,iron,o-8.934,1.17,0,.12,2.36,2.83);
  add(train,steel,o+8.922,1.158,0,.12,2.34,2.81);
  for(let u of [-1,1]){
   add(train,black,o+8.996,1.61,u*.92,.07,.966,.763);
   add(train,navy,o+8.992,.52,u*.86,.05,.29,1.02)
  }
  if(car===0){
   panel(train,led,8.83,2.092,0,2.37,.285,-PI/2);
   panel(train,led,-8.849,2.092,0,2.37,.285,PI/2)
  }
 }
 add(train,iron,9.015,1.156,0,.09,2.319,.84);
 add(train,black,9.076,1.512,0,.05,.979,.69);
 panel(train,route,9.131,1.555,0,.616,.616,PI/2);
 for(let s of [-1,1]){
  add(train,lamp,9.056,.683,s*1.098,.11,.178,.289);
  add(train,red,9.056,.435,s*1.098,.11,.087,.248);
  add(train,rubber,9.1,-.181,s*.58,.27,.225,1.161)
 }
 for(let {parent,geometry,material,matrices} of batches.values()){
  let b=new T.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,i)=>b.setMatrixAt(i,m));parent.add(b)
 }
 const sky=new T.HemisphereLight(0xe8f5ff,0x9d8a72,1.45);scene.add(sky);
 const key=new T.DirectionalLight(0xfff6dc,1.75);key.position.set(5,10,5);scene.add(key);
 const rim=new T.DirectionalLight(0x9dceff,.6);rim.position.set(-5,2,-2);scene.add(rim);
 for(let x of [-11,0,10,20]){
  let l=new T.PointLight(0xffefcd,14,8,1.65);l.position.set(x,2.81,3);platform.add(l)
 }
 for(let x of [-5,5]){
  let l=new T.PointLight(0xfffbec,2.6,6,1.2);l.position.set(x,2.47,0);train.add(l)
 }
 for(let s of [-1,1]){
  const light=new T.PointLight(0xffeabd,4,6,1.6);light.position.set(9.35,.65,s);train.add(light)
 }
 const wardrobe=new T.Texture(clothImage);wardrobe.colorSpace=T.SRGBColorSpace;wardrobe.flipY=false;wardrobe.needsUpdate=true;
 const poses=highModels.slice(0,21).map(({data,indices})=>{
  const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(data,12);
  for(let [k,n,i] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(k,new T.InterleavedBufferAttribute(b,n,i));
  g.setIndex(new T.BufferAttribute(indices,1));return g
 });
 // Tint the sweatshirt separately from skin and denim. Add hats, bags and hair silhouettes.
 const crowd=[],coats=[0x475c6f,0x9a3f2e,0xdad6cc,0x282d39,0x3f7454,0x756c8c,0xb67f3d,0x393331].map((color,i)=>{
  const m=mat(0xffffff,{map:wardrobe});
  m.onBeforeCompile=shader=>{
   shader.uniforms.jacket={value:new T.Color(color)};
   shader.uniforms.complexion={value:[.66,1.,.44,.96,1.06,.53,.84,.77][i]};
   shader.vertexShader='varying float localHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalHeight=position.y;');
   shader.fragmentShader='uniform vec3 jacket;uniform float complexion;varying float localHeight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 dye=diffuseColor.rgb;
    if(localHeight>.76 && localHeight<1.55 && abs(dye.r-dye.b)<.089)diffuseColor.rgb*=jacket*1.32;
    else if(dye.r>dye.b+.041)diffuseColor.rgb*=complexion;
   `)
  };
  return m
 });
 let mask=document.createElement('canvas');mask.width=mask.height=128;
 const ink=mask.getContext('2d'),falloff=ink.createRadialGradient(64,64,1,64,64,63);
 falloff.addColorStop(0,'#000c');falloff.addColorStop(1,'#0000');ink.fillStyle=falloff;ink.fillRect(0,0,128,128);
 const shade=new T.PlaneGeometry(2,2),shadeM=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,depthWrite:false});
 const ball=new T.SphereGeometry(1,18,12),felt=mat(0x2e353b),rust=mat(0x964026),denim=mat(0x243c54),hair=mat(0x331e19);
 function accessory(g,m,x,y,z,a,b,c){
  let o=new T.Mesh(ball,m);o.position.set(x,y,z);o.scale.set(a,b,c);g.add(o);return o
 }
 for(let i=0;i<42;i++){
  const g=group(i<32?platform:train),m=new T.Mesh(poses[20],coats[(i*3+floor(i/4))%8]);
  let shadow=new T.Mesh(shade,shadeM);shadow.rotation.x=-PI/2;shadow.scale.set(.65,.43,1);shadow.position.y=.012;
  g.add(m,shadow);crowd.push([g,m]);const h=.883+.151*rand(i+123);
  g.scale.set(h*(.91+.2*rand(i)),h,h*(.91+.2*rand(i)));
  const look=i%5;
  if(look===0||look===3){
   accessory(g,look?denim:rust,.018,1.731,0,.132,.111,.111);
   if(look)accessory(g,denim,.151,1.717,0,.119,.013,.105)
  }else if(look===1){
   accessory(g,hair,-.078,1.596,0,.109,.206,.114);
   accessory(g,hair,-.145,1.41,0,.091,.211,.118)
  }
  if(i%3===0){
   accessory(g,felt,-.192,1.208,0,.137,.261,.208);
   accessory(g,denim,-.279,1.132,0,.079,.15,.17)
  }
  if(i>=32&&i<38){
   g.position.set([-4.92,-3.54,-.65,1.03,3.58,5.14][i-32],.034,i%2?.66:-.66);
   g.rotation.y=(i%2?1:-1)*(1.09+.7*rand(i))
  }
 }
 let mode=0,yaw=0,pitch=0,zoom=64;
 const hands=new Map();
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  if(hands.size>=2)return;
  canvas.setPointerCapture(e.pointerId);hands.set(e.pointerId,[e.clientX,e.clientY])
 };
 canvas.onpointermove=e=>{
  if(!hands.has(e.pointerId))return;
  const [x,y]=hands.get(e.pointerId);
  if(hands.size===1){
   yaw-=(e.clientX-x)*.005;pitch=clamp(pitch-(e.clientY-y)*.004,-1.3,1.3)
  }else{
   const [a,b]=[...hands].find(([id])=>id!==e.pointerId)[1];
   zoom=clamp(zoom*max(8,hypot(x-a,y-b))/max(8,hypot(e.clientX-a,e.clientY-b)),32,96)
  }
  hands.set(e.pointerId,[e.clientX,e.clientY])
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>hands.delete(e.pointerId);
 canvas.onwheel=e=>{
  e.preventDefault();
  if(!e.ctrlKey&&abs(e.deltaX)>abs(e.deltaY))yaw-=e.deltaX*.004;
  else zoom=clamp(zoom+e.deltaY*(e.ctrlKey?.25:.03),32,96)
 };
 function view(k){hands.clear();mode=k;yaw=pitch=0;zoom=k===2?74:65}
 function draw(t,x,aperture,phase){
  const ride=mode===2,offset=ride?-x:0;
  train.position.x=x+offset;platform.position.x=offset;tube.position.x=mod(offset,24);
  doors[0].position.x=-aperture*.695;doors[1].position.x=aperture*.695;
  for(let i=0;i<32;i++){
   const [g,m]=crowd[i],dir=i%2?1:-1,walk=i<16,q=(1.19+.22*rand(i+38))*t;
   let u=walk?mod(i*3.11+dir*q,48)-40:(i-24)*2.48-10.9;
   g.position.set(u,.009,walk?(dir>0?4.17:3.32):2.35+rand(i)*.36);
   g.rotation.y=walk?(dir>0?0:PI):1.57+.33*sin(i);
   m.geometry=poses[walk?floor(mod((q+i)/1.47,1)*20):20]
  }
  // Boarding passengers cross the threshold only during a full door opening.
  for(let i=38;i<42;i++){
   const [g,m]=crowd[i],outbound=i%2===0;
   let f=clamp((phase-11.52)/2.22,0,1),u=outbound?f:1-f;
   g.visible=u<1||phase<19;
   g.position.set(-6.6+4.4*(i-38),.042,.68+2.12*u);
   if(!outbound&&phase<11.52){g.position.x-=x;g.visible=phase>0}
   if(outbound&&phase>13.74){g.position.x-=x;g.visible=phase<21;g.position.z+=min(1.13,(phase-13.74)*.94)}
   g.rotation.y=outbound?-PI/2:PI/2;
   m.geometry=f>0&&f<1?poses[floor(mod(f*1.44,1)*20)]:poses[20]
  }
  const [a,b,c,angle]=[[13.52,1.62,3.92,-.398],[10.67,1.61,6.12,1.01],[-7.58,1.59,.05,-PI/2]][mode];
  const rolling=ride?min(1,abs(x)/36):0;
  cam3.position.set(a,b+rolling*.009*sin(17*t),c+rolling*.024*sin(3.85*t));cam3.rotation.order='YXZ';cam3.rotation.set(pitch-.075,(mode===0?PI/2:0)+angle+yaw,0);
  if(canvas.clientWidth!==innerWidth||canvas.clientHeight!==innerHeight)renderer.setSize(innerWidth,innerHeight);
  cam3.aspect=innerWidth/innerHeight;cam3.fov=zoom;cam3.updateProjectionMatrix();renderer.render(scene,cam3)
 }
 return {draw,view,signs:(name,r,color,dest,next)=>{strip.print(r,color,next);sign.print(name);route.print(r,color);led.print(r+'  '+dest)}}
}
