// All lengths are in metres. Tangent coordinates u,v run across and through a landmark.
function studio(x,z,theta){
 const c=cos(theta),s=sin(theta);
 const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
 const block=(u,v,w,d,y,h,m=21,t=.5)=>box(...at(u,v),w,d,y,h,m,t,theta);
 const post=(u,v,y,h,a,b,m=21,n=16)=>tube(...at(u,v),y,y+h,a,b,m,.51,n);
 function quad(m,p,q,r,t,shade=.5){
  let a=at(p[0],p[1]),b=at(q[0],q[1]),l=hypot(a[0]-b[0],a[1]-b[1])||1;
  start(m,shade,0);
  for(let pt of [p,q,r,r,t,p]){
   let [X,Z]=at(pt[0],pt[1]);
   vertex(X,pt[2],Z,(b[1]-a[1])/l,(a[0]-b[0])/l)
  }
 }
 function rod(a,b,w,m=21){
  let [X,Z]=at(...a),[U,V]=at(...b),l=hypot(U-X,V-Z);
  if(l<.0001)return block(a[0],a[1],w,w,min(a[2],b[2]),abs(a[2]-b[2]),m);
  const p=(v,h)=>[a[0]-(b[1]-a[1])*v/l,a[1]+(b[0]-a[0])*v/l,a[2]+h];
  const q=(v,h)=>[b[0]-(b[1]-a[1])*v/l,b[1]+(b[0]-a[0])*v/l,b[2]+h];
  let d=w*.5;
  for(let s of [-d,d]){
   quad(m,p(s,d),q(s,d),q(s,-d),p(s,-d));
   quad(m,p(-d,s),q(-d,s),q(d,s),p(d,s))
  }
 }
 // A continuous soffit with real clearance. Each face runs from the curve to the same lintel.
 function vault(u,v,r,spring,rise,top,depth,m=21,gothic=false){
  const h=a=>spring+rise*(gothic?sqrt(max(0,1-(.5+.5*abs(cos(a)))**2)/.75):sin(a));
  for(let i=0;i<48;i++){
   const a=i*PI/48,b=(i+1)*PI/48,U=u+r*cos(a),V=u+r*cos(b),A=h(a),B=h(b),f=v-depth/2,k=v+depth/2;
   quad(m,[U,f,A],[V,f,B],[V,f,top],[U,f,top]);
   quad(m,[V,k,B],[U,k,A],[U,k,top],[V,k,top]);
   quad(m===21?30:m,[V,f,B],[U,f,A],[U,k,A],[V,k,B],.37);
   for(let side of [-1,1]){
    const y=v+side*(depth*.5+.07);
    for(let [d,e,mat] of [[0,.12,22],[.12,.39,m],[.39,.51,22]]){
     const pt=(a,k)=>[u+(r+k)*cos(a),y+side*(mat===22?.124:.01),h(a)+k*sin(a)];
     quad(mat,pt(a,d),pt(b,d),pt(b,e),pt(a,e),.8);
     if(mat===22)quad(m,pt(a,e),pt(b,e),[pt(b,e)[0],y-side*.078,pt(b,e)[2]],[pt(a,e)[0],y-side*.078,pt(a,e)[2]])
    }
   }
  }
 }
 return {at,block,post,quad,rod,vault}
}
const washington=[-1444.15,3749.65,.566];
function washingtonArch(){
 const {at,block,post,quad,rod,vault}=studio(...washington);
 const R=4.572,spring=9.754,D=6.7,pier=4.115,center=R+pier*.5;
 // Footway and plaza along the Fifth Avenue axis.
 block(0,12.1,14,46,.194,.086,19);
 block(0,0,26,14,.21,.075,19);
 for(let s of [-1,1]){
  const u=s*center;
  block(u,0,pier,D,0,15.82);
  for(let [y,h,offset,m] of [[.23,.36,.34,22],[.59,.26,.26,21],[.85,.12,.32,22],[.97,.22,.14,21],[1.19,.12,.18,22],[8.92,.13,.08,22],[9.12,.35,.14,21],[9.49,.14,.24,22],[9.63,.124,.36,22]]){
   block(u,0,pier+offset*2,D+offset*2,y,h,m)
  }
  for(let side of [-1,1]){
   block(u,side*3.386,3.28,.095,10.01,5.46,21,.2);
   for(let a of [-1,1])block(u+a*1.66,side*3.47,.112,.13,9.99,5.52,22);
   // Concentric carved medallions and floral relief.
   for(let j=0;j<40;j++){
    const pt=(a,r,v)=>[u+r*cos(a),side*v,12.78+r*sin(a)];
    let a=j*PI/20,b=(j+1)*PI/20;
    for(let [r,v,m] of [[1.12,3.48,23],[1.02,3.51,22],[.79,3.52,22]])
     quad(m,pt(a,r,v),pt(b,r,v),pt(b,r-.088,v),pt(a,r-.088,v));
    if(j%2===0)rod(pt(a,.17,3.51),pt(a,.69,3.51),.063,22)
   }
   for(let y of [10.27,14.96])for(let d of [-1,1]){
    rod([u,side*3.47,y],[u+d*1.3,side*3.47,y+.34],.132,22)
   }
  }
  // Plinth and carved figure groups on the north elevation.
  block(u,-3.69,2.97,1.32,.28,2.09);
  block(u,-3.74,3.13,1.49,2.37,.19,22);
  block(u,-3.7,2.86,1.32,2.56,.16,22);
  block(u,-3.486,2.73,.33,2.72,4.99,21);
  for(let j of [-1,1]){
   post(u+j*.28,-4.04,2.7,1.98,.153,.26,22,9);
   block(u+j*.26,-4.12,.34,.55,2.72,.21,22);
   post(u+j*.87,-3.67,4.92,2.02,.39,.26,21,9);
   post(u+j*.87,-3.68,6.94,.45,.23,.19,22,10);
   rod([u+j*.6,-4.03,6.31],[u+j*.76,-4.21,4.88],.29,22)
  }
  post(u,-3.96,3.98,1.35,.76,.49,21,11);
  post(u,-4.07,5.23,1.25,.5,.711,22,11);
  post(u,-4.09,6.48,.22,.46,.22,22,11);
  post(u,-4.12,6.7,.56,.246,.318,22,11);
  post(u,-4.12,7.26,.17,.33,.18,21,11)
 }
 vault(0,0,R,spring,R,15.82,D);
 // Projecting cornice, dentils, recessed attic and capstone.
 for(let [y,h,w,d,m] of [[15.76,.18,17.73,7,22],[15.94,1.65,17.45,6.87,21],[17.59,.23,17.93,7.13,22],[17.82,.35,18.13,7.39,21],[18.17,.18,18.49,7.77,22],[18.35,.32,18.88,8.13,22],[18.67,.21,17.82,7.19,21],[18.88,3.12,17.27,6.63,21],[22,.22,17.69,7.06,22],[22.22,.18,17.95,7.32,21]]){
  block(0,0,w,d,y,h,m)
 }
 for(let side of [-1,1]){
  for(let i=-23;i<=23;i++)block(i*.382,3.75*side,.217,.296,17.83,.343,22);
  for(let u of [-8.41,-5.23,5.23,8.41])block(u,side*3.39,.28,.21,19.33,2.53,22);
  for(let y of [19.34,21.7])block(0,side*3.395,17.12,.194,y,.143,22);
  for(let j=-6;j<=6;j++){
   let u=j*1.319,v=3.47*side;
   for(let k=0;k<10;k++){
    let star=t=>[u+(t%2?.205:.47)*sin(t*.2*PI),v,16.74+(t%2?.205:.47)*cos(t*.2*PI)];
    quad(22,star(k),star(k+1),[u,v,16.74],[u,v,16.74])
   }
  }
  block(0,side*3.56,.81,.48,14.21,1.72,22);
  for(let j of [-1,1])for(let k=0;k<6;k++)
   rod([0,side*3.75,15.84],[j*(1.39-k*.109),side*3.81,17.44-k*.21],.202,22);
  for(let i of [-5,-4,4,5])block(i*1.13,side*6,.352,.35,.29,.72,29)
 }
 // Leave the central walkway unobstructed.
 const [fx,fz]=at(0,54.33);
 tube(fx,fz,.06,.245,22,22,19,.57,64);
 tube(fx,fz,.2,.68,11.79,11.79,29,.55,72);
 tube(fx,fz,.68,.716,11.02,11.02,26,.66,72);
 for(let i=0;i<24;i++){
  let a=i*PI/12;
  for(let j=0;j<9;j++){
   let pt=t=>[cos(a)*(8.4-5*t),54.33+sin(a)*(8.4-5*t),.73+5.9*t*(1-t)];
   rod(pt(j/9),pt((j+1)/9),.078,26)
  }
 }
 for(let i=0;i<9;i++)post(cos(i*.698)*.48,54.33+sin(i*.698)*.48,.7,3.4+.64*sin(i*56),.125,.047,26)
}
function memorialPlaza(){
 for(let [x,z] of [[-2801.35,5870.2],[-2793.35,5993.4]]){
  const {block}=studio(x,z,.507);
  block(0,0,54.2,54.2,0,.26,26);
  block(0,0,10.65,10.65,.25,.06,31);
  for(let s of [-1,1])for(let a of [0,1]){
   for(let [offset,w,y,h,k] of [[27.1,1.41,.03,1.13,31],[27.1,1.56,1.16,.09,25],[26.23,.32,.28,.69,26],[5.43,.32,.3,.29,31]]){
    const u=s*offset,l=offset*2+.2;
    block(a?0:u,a?u:0,a?l:w,a?w:l,y,h,k)
   }
  }
 }
 const {rod,quad,block}=studio(-2653.3,5936.5,.713);
 block(0,0,96,7,.03,.47,21);
 // An elliptical skylight flanked by paired, swept ribs.
 function pt(t,s,i){
  let b=sqrt(max(0,1-t*t)),u=49*t;
  return [[u,s*(1+13.6*b),.22],[u,s*(2+12*b),6.5*b],[u,s*(1.9+8.7*b),16*b],[u,s*1.28,22*b],[u*1.16,s*(4+24*b),10+36*b]][i]
 }
 for(let s of [-1,1])for(let j=0;j<49;j++){
  const a=j/24-1,b=(j+1)/24-1;
  if(j<48){
   for(let i=0;i<3;i++)quad(33,pt(a,s,i),pt(b,s,i),pt(b,s,i+1),pt(a,s,i+1));
   rod(pt(a,s,3),pt(b,s,3),.71,22)
  }
  for(let i=0;i<3;i++)rod(pt(a,s,i),pt(a,s,i+1),.86,22);
  let root=pt(a,s,2),tip=pt(a,s,4);
  for(let d of [-1,1]){
   let p=(t,w)=>[mix(root[0],tip[0],t)+d*w,mix(root[1],tip[1],t),mix(root[2],tip[2],t)];
   quad(22,p(0,.77),p(.3,.62),p(1,.079),[root[0],root[1],root[2]-1.22]);
   quad(21,p(0,.77),p(.3,.62),p(1,.079),[root[0],root[1],root[2]+1.6])
  }
 }
}
function hudsonVessel(){
 let {rod,post}=studio(-1871.05,1243.15,.16);
 const point=(i,j,off=0,y=0)=>{
  const a=2*PI*j/10,r=7.7+15.27*Math.pow(i/16,.69)+off;
  return [r*cos(a),r*sin(a),.39+i*2.78+y]
 };
 for(let i=0;i<16;i++)for(let j=0;j<10;j++){
  let a=j+(i%2)/2;
  for(let d of [-.5,.5]){
   for(let v of [-.62,.62])rod(point(i,a,v),point(i+1,a+d,v),.96,25);
   rod(point(i,a,1.1,1.12),point(i+1,a+d,1.1,1.12),.13,24)
  }
  post(...point(i,a),.47,1.54,1.58,25,8)
 }
}
function fifthAvenue(){
 const {block,post,rod,quad,vault}=studio(279.36,696.4,2.077);
 // Cathedral nave, aisles and the cathedral's Fifth Avenue towers.
 solid(specialPaths.get('w266010379'),0,19,21,.47);
 block(0,-36,18,72,18,13,21);
 for(let s of [-1,1]){
  quad(24,[s*10,-73,30],[s*10,0,30],[0,0,43],[0,-73,43]);
  let u=s*14.95;
  block(u,0,9.32,9.32,.2,38,21);
  for(let y of [10,20,31,38,48,55,60])block(u,0,9.83,9.83,y,.64,22);
  post(u,0,38,22.5,5.13,4.86,21,8);
  post(u,0,60.5,39,5.04,.145,21,8);
  for(let k=0;k<8;k++){
   let a=k*PI/4,c=cos(a),v=sin(a);
   rod([u+c*5.06,v*5.06,60.5],[u,v,99.5],.28,23);
   rod([u+c*5.09,v*5.09,40],[u+c*4.93,v*4.93,58],.64,24)
  }
  for(let x of [-3.98,3.98])for(let z of [-3.98,3.98]){
   block(u+x,z,1.18,1.18,0,54,22);
   post(u+x,z,54,16,.965,.05,22,8)
  }
  for(let y of [13,24,39,50])for(let q of [-1.48,1.48]){
   block(u+q,4.697,1.66,.19,y,6.36,24);
   post(u+q,4.697,y+6.36,2.39,.84,0,24,6)
  }
  post(u,0,99.5,1.05,.161,.12,22);
  for(let j=0;j<7;j++){
   let z=-9-j*6;
   block(s*16,z,1.55,1.82,0,25,22);
   rod([s*16,z,22],[s*9,z,29],1.29,21);
   post(s*16,z,25,5,.92,.08,21,8)
  }
 }
 block(0,1,21.1,6.4,0,32,21);
 for(let s of [-1,1]){
  quad(21,[0,4.21,32],[s*10.55,4.21,32],[0,4.21,44],[0,4.21,44]);
  rod([s*10.55,4.38,32],[0,4.38,44],.83,22)
 }
 block(0,4.3,9.7,.28,.28,9.7,24);
 vault(0,4.85,4.85,9.88,7.3,17.5,.91,21,true);
 for(let s of [-1,1])block(3.2*s,4.83,3.05,.6,9.89,3.1,24);
 for(let j=0;j<32;j++){
  let p=(i,r,v)=>[r*cos(i*PI/16),v,25.4+r*sin(i*PI/16)];
  quad(33,p(j,5.68,4.44),p(j+1,5.68,4.44),p(0,0,4.44),p(0,0,4.44));
  if(!(j%2))rod(p(j,0,4.61),p(j,5.7,4.61),.18,22);
  for(let r of [1.41,4.03,5.76])rod(p(j,r,4.63),p(j+1,r,4.63),.29,22)
 }
 const terminal=studio(205.38,1416.8,.507);
 solid(specialPaths.get('w265947358'),0,30.2,21,.62);
 terminal.block(0,-62,86,84,30.2,7.2,34);
 for(let s of [-1,1])terminal.quad(24,[s*43,-104,37.4],[s*43,-20,37.4],[0,-20,44.8],[0,-104,44.8]);
 for(let y of [4.2,7.9,27.5,30.3])terminal.block(0,.33,116,1.23,y,.69,22);
 for(let x of [-21,0,21]){
  terminal.block(x,.51,14,.39,8,11.3,24);
  terminal.vault(x,1,7,19,7,27.5,1.08,21);
  for(let j=-15;j<15;j++){
   let a=j*PI/30,b=(j+1)*PI/30;
   terminal.quad(24,[x+7*sin(a),.7,19],[x+7*sin(b),.7,19],[x+7*sin(b),.7,19+7*cos(b)],[x+7*sin(a),.7,19+7*cos(a)])
  }
  for(let j=-3;j<=3;j++)terminal.block(x+j*1.85,.97,.18,.22,8,11+sqrt(49-(j*1.85)**2),23);
  for(let s of [-1,1])terminal.post(x+s*8.55,1.1,7.91,19.62,1.17,.982,22,16)
 }
 for(let u of [-49,-42,-35,35,42,49])for(let j=0;j<3;j++)terminal.block(u,.15,4,.78,9+j*6,4.4,33);
 for(let j=0;j<32;j++){
  let pt=(i,r)=>[r*cos(i*PI/16),1.6,32.67+r*sin(i*PI/16)];
  terminal.quad(22,pt(j,2.12),pt(j+1,2.12),pt(j,0),pt(j,0));
  terminal.rod(pt(j,2.12),pt(j+1,2.12),.26,25)
 }
 terminal.rod([0,1.88,32.67],[0,1.88,34.46],.14,31);
 terminal.rod([0,1.88,32.67],[1.16,1.88,32.01],.14,31);
}
function ballpark(){
 let [opening,field]=book.ballpark;
 const center=[4532,-7178],scaleAround=(p,k)=>p.map(([x,z])=>[mix(center[0],x,k),mix(center[1],z,k)]);
 solid(opening,.04,.35,28);solid(field,.35,.47,27);
 let {rod,at,block,post}=studio(4478,-7158,-.983);
 let diamond=[[0,0],[27.43,0],[27.43,27.43],[0,27.43]];
 solid(diamond.map(p=>at(...p)),.49,.61,28);
 block(13.71,13.71,21,21,.61,.05,27);
 for(let p of diamond)block(...p,.68,.68,.65,.08,22);
 for(let p of [[0,97],[95,0]])rod([0,0,.68],[...p,.68],.35,22);
 post(13.03,13.03,.65,.4,3,2.44,28,28);

 for(let i=0;i<opening.length;i++){
  const a=opening[i],b=opening[(i+1)%opening.length],outfield=a[0]>4583||a[1]<-7232;
  for(let j=0;j<(outfield?5:14);j++){
   let d=1+j*.032;
   let [A,B]=scaleAround([a,b],d),[C,D]=scaleAround([a,b],d+.032);
   const h=1.54+2.13*j;
   start(j%5===4?22:32,.42,h+2.13);side(...A,...B,...D,...C,h,h+2.13);
   if(!outfield&&j===13){
    start(22,.52,h+4.5);side(...C,...D,...D,...C,h+2.13,h+5.25);
    line(...C,...D,h+5.31,6.9,22)
   }
  }
 }
 box(4596,-7210,47,3,11,26,24,.5,1.1);
 box(4594,-7209,44,1,13,21,33,.5,1.1)
}
function cityMonuments(){
 washingtonArch();cityGates();memorialPlaza();hudsonVessel();fifthAvenue();ballpark();
 const p=specialPaths.get('w264768896'),grow=k=>p.map(([x,z])=>[mix(-818,x,k),mix(2662,z,k)]);
 solid(p,.04,86,1,.77);
 for(let [y,w] of [[5,1.015],[12,1.028],[16,1.018],[69,1.025],[78,1.023],[84,1.045],[85,1.051]])solid(grow(w),y,y+.9,34,.54);
 for(let u of [0,1,2,3,4,5,6])tube(...p[u],.25,84,.33,.33,34);
}

// Two other city gates in the scene were mapped as single building polygons.
function cityGates(){
 const gate=studio(-1276.2,5519.6,-.402);
 const {vault,block,post,rod}=gate;
 vault(0,0,5.486,6.706,5.486,13.7,6.25);
 for(let s of [-1,1]){
  block(8.68*s,0,6.39,6.28,0,13.7);
  for(let v of [-1,1])for(let u of [6.56,10.64]){
   post(s*u,3.33*v,.33,10.91,.725,.615,21,16);
   for(const y of [.25,1,10.99,11.53])block(s*u,3.31*v,1.73,1.73,y,.35,22)
  }
  block(s*8.68,0,6.85,7.46,.08,.52);
  block(s*8.68,0,6.85,7.46,11.83,.6);
  // Follow the curved footprint of each wing.
  const curve=t=>[s*(11.67+16.8*t-1.88*t*t),-.54-5.2*t-17.91*t*t];
  for(let j=0;j<=14;j++){
   let [u,v]=curve(j/14);
   post(u,v,.25,10.97,.72,.54,21,14);
   for(let y of [.2,.8,10.59])block(u,v,1.64,1.64,y,.45);
   if(j<14){
    let [x,z]=curve((j+1)/14);
    for(let [y,d] of [[.43,.86],[11.34,1.25],[12.19,.54]])rod([u,v,y],[x,z,y],d,21)
   }else block(u,v,3.24,3.94,0,12.76)
  }
 }
 for(let [h,d,w] of [[13.7,.65,24.49],[14.35,1.42,23.7],[15.77,.39,24.7],[16.16,3.71,23.61],[19.87,.38,24.19],[20.25,.75,23.5]])block(0,0,w,7.35,h,d);
 const inwood=studio(5453.9,-11720.4,-.799);
 inwood.vault(0,0,2.62,4.66,2.62,9.23,6.1,29);
 for(let s of [-1,1]){
  inwood.block(s*4.36,0,3.48,6.1,.02,9.21,29);
  for(let t of [-1,1]){
   inwood.block(s*4.43,t*3.073,1.18,.09,5.49,1.87,31);
   inwood.block(s*4.43,t*3.12,1.42,.24,5.38,.13,21)
  }
  for(let y of [.1,4.44,8.45])inwood.block(s*4.36,0,3.78,6.39,y,.24,29)
 }
 inwood.block(0,0,12.64,6.59,9.23,.33,21);
 inwood.block(0,0,12.19,6.1,9.56,1.11,29)
}
