// Authored silhouettes anchored to the extract. Architectural details are illustrative.
const bridges=[
 ['Brooklyn Bridge',-1817,6152,-973,7022,29,41,82.9,486,.515,0],
 ['Manhattan Bridge',-1188,5733,-584,7164,35,41,102,448,.484,1],
 ['Williamsburg Bridge',-362,5296,1546,6054,35,41,94,488,.514,1],
 ['Queensboro Bridge',1540,548,3307,1544,31,40,110,710,.46,2],
 ['George Washington Bridge',1470,-9858,3079,-9430,40,65,184,1067,.50,1]
];
// Fit each crossing to the centres of the mapped tower foundations. Project
// the approaches onto that axis so the animated lane paths use it too.
function alignBridges(){
 towerPaths.forEach((ids,i)=>{
  const centers=ids.map(id=>{
   const ring=specialPaths.get(id);
   return [0,1].map(j=>{const v=ring.map(p=>p[j]);return (min(...v)+max(...v))*.5})
  });
  const b=bridges[i],[x,z]=centers[0],[X,Z]=centers.at(-1),span=hypot(X-x,Z-z);
  const dx=(X-x)/span,dz=(Z-z)/span,project=(u,v)=>(u-x)*dx+(v-z)*dz;
  const from=project(b[1],b[2]),to=project(b[3],b[4]);
  b[1]=x+dx*from;b[2]=z+dz*from;b[3]=x+dx*to;b[4]=z+dz*to;
  b[8]=span;b[9]=(span*.5-from)/(to-from);b[11]=centers.map(p=>project(...p)-from);
 })
}
function bridgeDeck(b,s){
 const [,x,z,X,Z,w,h,,span,at]=b,l=hypot(X-x,Z-z),center=at*l;
 const edge=(s<center?center:l-center)-span*.42;
 return h-(h-7)*Math.pow(max(0,abs(s-center)-span*.42)/edge,1.45)
}
function nearBridge(x,z){
 return bridges.some(([,a,b,c,d,width])=>{
  let u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
  return hypot(x-a-t*u,z-b-t*v)<width*1.8
 })
}
function bridge(spec){
 const [name,x,z,X,Z,w,h,high,span,at,style,towers]=spec;
 let l=hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l,angle=atan2(dz,dx);
 const pt=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
 const block=(u,v,du,dv,y,H,k=9)=>box(...pt(u,v),du,dv,y,H,k,.52,angle);
 let left=l*at-span/2,right=left+span;
 const deck=u=>bridgeDeck(spec,u);
 function beam(u,v,y,a,b,t,r,k){
  let [xx,zz]=pt(u,v),[aa,bb]=pt(a,b);
  line(xx,zz,aa,bb,y,r,k,.6,t);
  start(k,.65,max(t,y));let nx=dz,nz=-dx;
  function V(x,y,z){vertex(x,y,z,nx,nz)}
  const thickness=r===w?2.4:r;
  V(xx,y,zz);V(aa,t,bb);V(aa,t-thickness,bb);V(aa,t-thickness,bb);V(xx,y-thickness,zz);V(xx,y,zz)
 }
 for(let i=0;i<64;i++){
  let u=l*i/64,v=l*(i+1)/64;
  beam(u,0,deck(u),v,0,deck(v),w,9);
  if(style===0){
   for(const sign of [-1,1]){
    for(const offset of [6.92,10.1]){
     const a=pt(u,sign*offset),b=pt(mix(u,v,.26),sign*offset);
     line(...a,...b,deck(u)+.09,.16,14,.45,deck(mix(u,v,.26))+.09)
    }
    beam(u,sign*3.39,deck(u)+.65,v,sign*3.39,deck(v)+.65,.46,29)
   }
  }
  for(let s of [-1,1]){
   beam(u,s*w*.47,deck(u)+.8,v,s*w*.47,deck(v)+.8,1.25,6);
   block(u,s*w*.465,1.25,1.25,deck(u)+1,2.4,8)
  }
 }
 for(let side of [-1,1]){
  for(let i=0;i<24;i++){
   let u=l*i/24,v=l*(i+1)/24,a=pt(u,side*w*.24),b=pt(v,side*w*.24);
   if(side===1)headlight(...a,deck(u)+1.6,...b,deck(v)+1.6,i*.34,.1);
   else headlight(...b,deck(v)+1.6,...a,deck(u)+1.6,i*.34,.85)
  }
 }
 if(name==='Williamsburg Bridge'){
  // The western anchorage sits beneath the roadway.
  const u=left-201.5;
  block(u,0,38,49,0,deck(u)-2.6,29)
 }
 for(let u of towers||[left,right]){
  let stone=style===0;block(u,0,21,w+13,0,10,stone?29:6);
  if(stone){
   const arch=studio(...pt(u,0),angle+PI/2);
   // Each tower has two pointed through-openings and three masonry piers.
   arch.block(0,0,40.37,16.85,8,30.8,29);
   for(let i of [-1,0,1]){
    arch.block(i*16.86,0,6.56,13.18,38.8,41.4,29);
    arch.block(i*16.86,0,6.78,13.61,58.55,.66,21);
    arch.block(i*16.86,0,6.72,13.66,79.15,3.62,29)
   }
   for(let i of [-1,1])arch.vault(i*8.43,0,5.15,63.21,11.64,79.9,13.16,29,true);
   arch.block(0,0,40.3,13.3,79.88,3.02,29);
   arch.block(0,0,40.8,13.84,82.89,.29,21);
   arch.post(0,0,83.12,9,.17,.09,6);
   for(let i=0;i<13;i++)arch.block(2.16,0,4.32,.08,89.51+i*.175,.174,i%2?22:35);
   arch.block(.864,0,1.728,.1,90.56,1.225,24);
   for(let row=0;row<9;row++)for(let j=0;j<6-row%2;j++)
    arch.block(.14+.288*j+.144*(row%2),0,.059,.12,90.642+row*.13,.059,22);
   continue
  }
  for(let s of [-1,1]){
   block(u,s*w*.497,7,5,8,high-8,9);
   block(u,s*w*.497,2,2,high,2,10)
  }
  block(u,0,6,w+6,high-8,8,9);
  block(u,0,12,w+6,h-7,6,6);
  if(!stone)for(let j=0;j<3;j++){
   let a=h+11+(high-h-18)*j/3,b=h+11+(high-h-18)*(j+1)/3;
   for(let s of [-1,1])beam(u,-s*w*.5,a,u,s*w*.5,b,2.5,6)
  }
 }
 if(style===2){
  // Queensboro carries a continuous cantilever truss, without suspension cables.
  for(let side of [-1,1]){
   let v=side*w*.48;
   function truss(u){
    let slope=max(0,1-min(...towers.map(t=>abs(u-t)))/195);
    return deck(u)+11+(high-h-11)*slope**1.48
   }
   for(let i=0;i<96;i++){
    let a=l*i/96,b=l*(i+1)/96;
    beam(a,v,truss(a),b,v,truss(b),2,9);
    beam(a,v,deck(a),b,v,truss(b),1.38,9);
    beam(a,v,truss(a),b,v,deck(b),1.07,9);
    block(a,v,1.28,1.28,deck(a),truss(a)-deck(a),9)
   }
  }
  return
 }
 for(let s of [-1,1]){
  let v=s*w*.456;
  for(let [a,b,ya,yb] of [[0,left,deck(0)+3,high-1],[left,right,high-1,high-1],[right,l,high-1,deck(l)+3]]){
   function cable(t){
    return mix(ya,yb,t)-4*t*(1-t)*(a===left?high-h-6:(high-h)*.32)
   }
   for(let j=0;j<44;j++){
    let u=mix(a,b,j/44),q=mix(a,b,(j+1)/44),y=cable(j/44),t=cable((j+1)/44);
    beam(u,v,y,q,v,t,style===0?.49:1.1,style===0?29:6);
    if(y>deck(u)+1)block(u,v,.196,.196,deck(u),y-deck(u),6);
    if(style===0&&j%4===0)beam(abs(u-left)<abs(u-right)?left:right,v,high-6,u,v,deck(u),.162,6);
   }
  }
 }
}
function createHeroes(){
 used=0;
 // One World Trade Center. The square plan changes into a rotated upper square.
 let x=-2802,z=5774,t=.47;
 box(x,z,63.5,63.5,0,57,2,.72,t);
 const base=rect(x,z,63.5,63.5,t),roof=rect(x,z,45,45,t+PI/4);
 for(let j=0;j<4;j++){
  let a=base[j],b=base[(j+1)%4],c=roof[j],d=roof[(j+1)%4];
  function panel(u,v,w,lo,hi,s){
   let dx=v[0]-u[0],dz=v[1]-u[1],len=hypot(dx,dz);
   start(2,s,417);for(let [p,h] of [[u,lo],[v,lo],[w,hi]])vertex(p[0],h,p[1],dz/len,-dx/len)
  }
  panel(a,b,c,57,417,.55);panel(c,d,b,417,57,.85)
 }
 solid(roof,417,419,11);tube(x,z,419,425,16,15,9);tube(x,z,425,513,2.6,1.51,6);
 tube(x,z,513,540,1.5,.94,11);tube(x,z,540,541.3,1,1,10);
 for(let yy of [430,437,446])tube(x,z,yy,yy+1.65,13,13,6);
 // Art Deco massing and setbacks.
 x=-478;z=1838;t=.507;
 for(let [w,d,y,h,k] of [[129,59,0,22,1],[112,51,22,27,1],[87,46,49,28,1],[69,42,77,13,1],[57,36,90,158,1],[50,33,248,31,1],[43,32,279,25,1],[35,29,304,13,8],[32,25,317,9,6],[28,23,326,9,8],[23,21,335,9,6]])
  box(x,z,w,d,y,h,k,.32,t);
 for(let j=-3;j<4;j++)for(let s of [-1,1]){
  let a=j*7.4,b=s*18.15;box(x+a*cos(t)-b*sin(t),z+a*sin(t)+b*cos(t),1.8,.8,88,161,6,.3,t)
 }
 for(let [a,b,c,d,k] of [[344,352,11,7,8],[352,376,6,4.3,6],[376,381,6,6,8],[381,408,2,1.4,6],[408,438,1.25,.81,11],[438,443,.88,.84,10]])tube(x,z,a,b,c,d,k);
 x=393;z=1485;
 for(let [w,l,y,h] of [[69,61,0,45],[53,50,45,34],[39,39,79,94],[33,33,173,39]])box(x,z,w,l,y,h,1,.79,t);
 for(let j=0;j<7;j++){
  let y=212+j*9.9,r=22-j*2.7;
  tube(x,z,y,y+8.5,r,r-3.8,6,.4,16);tube(x,z,y+8.5,y+9.9,r-3.8,r-3.8,11,.9,16)
 }
 tube(x,z,281,316,2,.47,6);tube(x,z,316,319,.8,.8,10);
 // The Guggenheim rotunda and its rear annex.
 x=1773.1;z=-1987.6;box(1790,-2014,29,24,0,41.6,1,.59,t);
 tube(x,z,0,5,13,13,6,.5,32);
 for(let j=0;j<6;j++){let y=5+2.85*j,r=13+j*.72;tube(x,z,y,y+2.1,r,r+.72,6,.42,40);tube(x,z,y+2.1,y+2.85,r+.3,r+.3,2,.8,40)}
 tube(x,z,22.1,22.5,10,10,22,.7,48);
 tube(x,z,22.5,23.77,9.48,2.1,33,.7,48);
 const museum=studio(x,z,.507);
 for(let i=0;i<12;i++){
  const a=i*PI/6;
  museum.rod([0,0,24.22],[9.51*cos(a),9.51*sin(a),22.61],.19,22)
 }
 tube(x,z,23.76,24.03,2.13,2.13,22,.7,24);
 museum.block(-12,-9,7,21,.17,4.28,24);
 museum.block(-14.4,-7,5,25,4.43,.52,22);
 for(let i=0;i<10;i++)museum.block(-15.57,-17.22+2.18*i,.21,.23,.17,4.28,22);
 // Liberty Island. A terraced pedestal, draped copper forms, raised arm, crown and torch.
 x=-5449;z=8412;
 for(let [y,h,w,w2] of [[10,8,28,23],[18,5,23,20],[23,15,18.8,15],[38,4,17,19],[42,3,19,19],[45,2,16,16]])
  solid(rect(x,z,w,w,.57),y,y+h,6,.31,rect(x,z,w2,w2,.57));
 for(let [y,h,r,r2,dx,dz,ax,az] of [[47,10,8.6,6.8,0,0,-.5,0],[57,9,6.8,4.6,-.5,0,0,0],[66,7,4.6,6.6,0,0,0,.4],[73,3,6.6,2,0,.4,0,0],[76,5,2.55,2.75,0,0,0,0],[69,9,2.2,1.86,-3,4,-5,6],[78,8,1.91,1.12,-5,6,-5.5,6.5],[67,5,2.3,2.2,5,0,6,3]])
   tube(x+dx,z+dz,y,y+h,r,r2,7,.67,12,x+ax,z+az,.78);
 for(let j=0;j<12;j++){
  let a=j*PI/6;tube(x+cos(a)*7.7,z+sin(a)*5.8,47,69,1.22,.53,7,.46,5,x+cos(a+.4)*4.8,z+sin(a+.4)*3.8)
 }
 box(x+5,z+3,3.4,1.5,65,8,7,.4,.55);
 for(let j=0;j<7;j++){let a=j*2*PI/7;tube(x+cos(a)*2.2,z+sin(a)*2.2,80,82.5,.68,.06,7,.6,5,x+cos(a)*5.65,z+sin(a)*5.65)}
 tube(x,z,80,82,2.91,1.77,7);
 tube(x-5.5,z+6.5,85,89,.68,1.25,7);tube(x-5.5,z+6.5,89,90,2.05,2.05,6);
 tube(x-5.5,z+6.5,90,93,1.45,.13,8,.33,9,x-4.8,z+7);
 cityMonuments();
 for(let b of bridges)bridge(b);
 heroes=upload()
}
