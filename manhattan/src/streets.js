// Metres, seconds. A directed graph uses OSM way order and one-way flags.
// Cars move to the straightest legal outgoing edge. Demand is synthetic.
let junctions=new Map(),streets=[],localRoads=[],localNodes=[],cars=[],streetMesh,anchorX=Infinity,anchorZ=Infinity;
let simTime=5,accumulator=0,simRate=1,netReady=false;
const cellKey=(x,z)=>x*131072+z,mod=(a,b)=>a-b*floor(a/b);
function nodeAt(x,z){
 let key=cellKey(x,z);
 if(!junctions.has(key))junctions.set(key,{x,z,out:[],edges:[],width:0,phase:0,signal:false});
 return junctions.get(key)
}
function buildNetwork(){
 let sig=new Map();
 for(const [x,z] of book.signals){
  const k=cellKey(floor(x/22),floor(z/22));
  if(!sig.has(k))sig.set(k,[]);
  sig.get(k).push([x,z])
 }
 for(const t of tiles){
  let r=t.roads;
  for(let j=0;j<r.length;j+=4){
   const grade=r[j+2]&7,one=!!(r[j+2]&16),width=r[j+3];
   if(grade<2||r[j+2]&8)continue;
   let path=t.readPath(r[j],r[j+1]);
   for(let i=1;i<path.length;i++){
    let a=nodeAt(...path[i-1]),b=nodeAt(...path[i]),len=hypot(a.x-b.x,a.z-b.z);
    if(len<.1)continue;
    let dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,seed=rand(a.x*.17+b.z*1.3);
    let edge={a,b,dx,dz,len,width,grade,one,seed,lanes:[],id:t.roadIds[j/4]};
    streets.push(edge);
    for(let node of [a,b]){node.edges.push(edge);node.width=max(node.width,width)}
    for(let sign of one?[1]:[1,-1]){
     let from=sign===1?a:b,to=sign===1?b:a;
     let lane={edge,from,to,dx:dx*sign,dz:dz*sign,len,offset:one?(width>=7?1.51:0):min(width*.21,2.5),vehicles:[],prev:[],limit:grade===5?18:grade===4?10.7:8.4};
     from.out.push(lane);edge.lanes.push(lane)
    }
   }
  }
 }
 for(let n of junctions.values()){
  if(n.edges.length<3)continue;
  let ix=floor(n.x/22),iz=floor(n.z/22);
  for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
   const near=sig.get(cellKey(i,j));
   if(near&&near.some(([x,z])=>hypot(x-n.x,z-n.z)<20))n.signal=true
  }
  if(n.signal){
   let main=n.edges.reduce((a,b)=>a.width>b.width?a:b);
   n.axis=[main.dx,main.dz];n.phase=floor(rand(n.x+n.z)*4)*3;
   n.radius=n.width*.5+1.5
  }
 }
 for(let e of streets)for(let l of e.lanes){
  let best=.15;
  for(let m of l.to.out){
   let score=l.dx*m.dx+l.dz*m.dz;
   if(m.to!==l.from&&score>best){l.next=m;best=score}
  }
  if(l.next)l.next.prev.push(l);
  l.turn=best;
  if(l.to.signal)l.group=axisGroup(l.to,l.dx,l.dz)
 }
 netReady=true
}
function axisGroup(n,x,z){return abs(x*n.axis[0]+z*n.axis[1])>.71?0:1}
function phaseAt(n,g,t=simTime){return mod(t+n.phase+g*24,48)}
function lanePose(l,s){
 let t=s/l.len,dx=l.dx,dz=l.dz,k=l.offset;
 if(l.next){
  let f=.5*smooth(clamp(1-(l.len-s)/min(7,l.len),0,1));
  dx=mix(dx,l.next.dx,f);dz=mix(dz,l.next.dz,f);k=mix(k,l.next.offset,f)
 }
 if(l.prev.length){
  let p=l.prev[0],f=.5*smooth(clamp(1-s/min(7,l.len),0,1));
  dx=mix(dx,p.dx,f);dz=mix(dz,p.dz,f);k=mix(k,p.offset,f)
 }
 let norm=hypot(dx,dz);
 return [mix(l.from.x,l.to.x,t)-dz*k/norm,mix(l.from.z,l.to.z,t)+dx*k/norm,dx/norm,dz/norm]
}
function spawn(l,s,v,seed){
 const car={l,s,v,seed,brake:0,distance:s,cruise:.78+.22*rand(seed+12)};
 l.vehicles.push(car);cars.push(car);return car
}
function refreshStreets(){
 if(!netReady||cam[2]>1250||hypot(cam[0]-anchorX,cam[1]-anchorZ)<104)return;
 anchorX=cam[0];anchorZ=cam[1];
 let next=[],nodes=new Set();
 for(let e of streets){
  const dx=e.a.x-anchorX,dz=e.a.z-anchorZ;
  if(abs(dx)>825+e.len||abs(dz)>825+e.len)continue;
  let s=clamp(-dx*e.dx-dz*e.dz,0,e.len);
  if(hypot(dx+s*e.dx,dz+s*e.dz)>825)continue;
  next.push(e);nodes.add(e.a);nodes.add(e.b);
  for(let l of e.lanes){
   if(!l.live){
    l.live=true;l.spawnAt=simTime+e.seed*4;
    const gap=e.grade>2?34:45;
    for(let u=13+rand(l.from.x*.87+l.to.z)*gap;u<l.len-14;u+=gap){
     const red=l.to.signal&&phaseAt(l.to,l.group)>=18;
     spawn(l,u,red?0:min(6,l.limit),rand(u+e.seed))
    }
   }
   l.keep=true
  }
 }
 for(let e of localRoads)for(let l of e.lanes)if(!l.keep){l.live=false;l.vehicles=[]}
 for(let e of next)for(let l of e.lanes)l.keep=false;
 cars=cars.filter(c=>c.l.live);localRoads=next;localNodes=[...nodes].filter(n=>n.signal);
 // Avoid putting sidewalk walkers inside an overlapping carriageway at split roads.
 for(let e of next){
  if(e.len<23||e.grade>=5||hypot(e.a.x-anchorX,e.a.z-anchorZ)>e.len+375)continue;
  e.neighbors=next.filter(f=>f!==e&&abs(f.a.x-e.a.x)<f.len+e.len+19&&abs(f.a.z-e.a.z)<f.len+e.len+19)
 }
 buildFurniture();if(typeof frontages==="function")frontages()
}
// Fixed-step longitudinal motion with a speed-dependent headway and finite braking.
// Look through short connector segments so a stop line never appears too late.
function driveStep(dt){
 simTime+=dt;
 for(const c of cars){
  let l=c.l,free=l.limit*c.cruise,dist=-c.s,limit=Infinity,ahead=0;
  for(let i=0;i<12&&l&&dist<80;i++,l=l.next){
   for(let u of l.vehicles)if(u!==c&&dist+u.s>0&&dist+u.s-6.4<limit){
    limit=dist+u.s-6.4;ahead=u.v
   }
   dist+=l.len;
   if(l.to.signal){
    let phase=phaseAt(l.to,l.group),stop=dist-l.to.radius-5;
    if(phase>=18&&stop>=-.02&&stop<limit&&!(phase<21&&stop<c.v*c.v/7)){
     limit=max(0,stop);ahead=0
    }
   }
   if(l.turn<.85&&l.next)free=min(free,sqrt(14+4*max(0,dist)));
   if(limit<dist-1)break
  }
  let desired=min(free,sqrt(max(0,ahead*ahead+5.6*max(0,limit-c.v*.65))));
  let a=clamp((desired-c.v)*2.2,-4.8,1.85);
  let v=max(0,c.v+a*dt),ds=min((c.v+v)*.5*dt,max(0,limit));
  c.brake=a<-.55||v<.4?1:0;c.v=ds<.00001?0:v;c.s+=ds;c.distance+=ds;
  while(c.s>=c.l.len){
   let old=c.l;
   old.vehicles.splice(old.vehicles.indexOf(c),1);
   if(!old.next?.live){c.dead=true;break}
   c.s-=old.len;c.l=old.next;c.l.vehicles.push(c)
  }
 }
 cars=cars.filter(c=>!c.dead);
 for(let e of localRoads)for(let l of e.lanes){
  if(l.prev.some(m=>m.live)||l.len<15||simTime<l.spawnAt)continue;
  if(l.vehicles.every(c=>c.s>19)){
   let seed=rand(simTime+l.to.z);
   spawn(l,0,3,seed);l.spawnAt=simTime+3.6+seed*4
  }
 }
}
function simulate(dt){
 if(!netReady)return;
 refreshStreets();
 accumulator+=dt*simRate;
 while(accumulator>=1/30){
  if(cam[2]<1250)driveStep(1/30);else simTime+=1/30;
  accumulator-=1/30
 }
}
// Street furniture and crossing strips share the intersection geometry with the simulator.
function buildFurniture(){
 if(streetMesh){gl.deleteBuffer(streetMesh.b);gl.deleteVertexArray(streetMesh.vao)}
 used=0;
 for(let n of localNodes){
  if(hypot(n.x-anchorX,n.z-anchorZ)>425)continue;
  for(let e of n.edges){
   if(e.len<n.radius+3||e.grade>=5)continue;
   let s=e.a===n?1:-1,dx=e.dx*s,dz=e.dz*s,t=atan2(dz,dx),g=axisGroup(n,dx,dz);
   const pt=(u,v)=>[n.x+dx*u-dz*v,n.z+dz*u+dx*v];
   let r=n.radius,w=e.width*.5;
   for(let h=-w+.47;h<w;h+=.92)line(...pt(r-1.32,h),...pt(r+1.32,h),.301,.44,14,.85);
   if(!e.one||e.b===n){
    line(...pt(r+2.38,-w+.2),...pt(r+2.38,e.one?w-.2:0),.302,.34,14,.88);
    let [x,z]=pt(r,-w-.32);
    tube(x,z,.22,5.9,.114,.07,9,.3,7);
    box(...pt(r,-w+1.13),.09,3.05,5.7,.11,9,.45,t);
    let phase=n.phase+g*24;
    box(...pt(r,-w+2.4),.39,.49,4.52,1.19,12,.5,t);
    box(...pt(r+.2,-w+2.4),.05,.42,4.57,1.09,15,.5,t);
    for(let j=0;j<3;j++)box(...pt(r+.235,-w+2.4),.035,.28,5.33-j*.35,.265,16+j,phase,t)
   }
  }
 }
 for(let e of localRoads){
  if(e.len<28||e.grade>=5||hypot(e.a.x-anchorX,e.a.z-anchorZ)>340)continue;
  for(let s=15;s<e.len-12;s+=31){
   let k=(s%2?1:-1)*(e.width*.5+.36),x=e.a.x+s*e.dx-k*e.dz,z=e.a.z+s*e.dz+k*e.dx;
   tube(x,z,.16,6.8,.105,.055,9,.2,7);
   box(x,z,.67,.33,6.75,.14,8,.94,atan2(e.dz,e.dx))
  }
 }
 streetMesh=upload()
}
