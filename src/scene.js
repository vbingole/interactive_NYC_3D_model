'use strict';
const {cos:C,sin:S,sqrt,PI,hypot:H,min,max,abs,floor:F}=Math,TAU=PI*2;
let seed=234;
function r(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
const pick=a=>a[F(r(0,a.length))],clamp=(a,l,h)=>max(l,min(a,h)),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),sub=(a,b)=>add(a,mul(b,-1)),unit=a=>mul(a,1/H(...a)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const V=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec3 tex;
layout(location=4) in float glow;
uniform mat4 vp;
uniform vec3 offset;
uniform float turn;uniform float clock;
out vec3 P,N,K,U;out float E;
void main(){
 float c=cos(turn),s=sin(turn);
 mat3 M=mat3(c,0,-s,0,1,0,s,0,c);
 vec3 pt=pos,norm=normal;
 E=glow;
 if(glow< -3.5){
   // No-slip rolling. Project centre displacement onto the direction of travel.
   float a=dot(offset,M[0])/.346;
   mat2 wheel=mat2(cos(a),-sin(a),sin(a),cos(a));
   vec2 hub=vec2(sign(pt.x)*1.46,.347);
   pt.xy=hub+wheel*(pt.xy-hub);
   norm.xy=wheel*norm.xy;
   E=-1.;
 }
 if(tex.z==36. && pos.y>0.){
    float wave=tex.x*8.-clock*2.25+tex.y*1.34;
    pt.z+=tex.x*(.24*sin(wave)+.08*sin(wave*2.1));
    pt.y+=tex.x*.12*sin(wave*.73);
    norm=normalize(vec3(-.6*tex.x*cos(wave),.1,1.));
 }
 P=M*pt+offset;N=M*norm; K=tint;U=tex;
 gl_Position=vp*vec4(P,1.);
}`;
const FS=`#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 P,N,K,U; in float E;
out vec4 frag;
uniform sampler2DArray tiles;
uniform sampler2D mirror;
uniform vec2 res;
uniform vec3 eye;
uniform bool reflection;
uniform vec4 L[40],B[40];
uniform int count;
uniform vec4 shadows[64];
uniform int nshadow;
uniform float nose;
uniform float clock;
float sq(float a){return a*a;}
void main(){
 if(abs(P.x)>28.003 || abs(P.z)>16.003 || (reflection && P.y<0.001))discard;
 vec3 n=normalize(N),v=normalize(eye-P);
 float t=U.z;
 vec3 a=K;
 if(E<-1.8){
   vec2 delta=U.xy-.5;
   float v=length(delta);
   if(E<-2.5){
    float y=1.-U.y;
    vec2 w=vec2(delta.x-.28*y+.059*sin(y*13.-clock*1.42),y-clock*.15);
    float cloud=textureLod(tiles,vec3(w*.53,4.),3.7).r+textureLod(tiles,vec3(w*vec2(.85,.44)+vec2(.1,-.05*clock),4.),2.3).r;
    float mass=(1.-smoothstep(0.,.094+.385*y,abs(w.x)))*smoothstep(0.,.051,y);
    frag=vec4(vec3(.79,.8,.86)*smoothstep(.74,1.31,cloud)*mass*pow(1.-y,1.32)*.85,1.);
   }else frag=vec4(K*(exp(-v*12.)*.72+exp(-v*v*18.)*.15)*(1.-smoothstep(.34,.5,v)),1.);
   return;
 }
 if(t>-.5){
   vec3 texel=texture(tiles,U,(t>12.5 && t<24.5) || t>38.5 ? -1.85 : -.16).rgb;
   if(abs(t-34.)<.1){if(texel.r<.46)discard;a*=.38+texel.g*.78;}
   else a*=texel;
 }
 if(t>0.5 && t<4.5)a*=1.42;
 bool road=t>-.5 && t<.5 && n.y>.5;
 bool steel=E<-.5;
 float facing=max(0.,dot(n,v));
 float sky=.61+.35*n.y+.22*dot(n,vec3(.6,.5,-.6));
 vec3 illum=vec3(.41,.54,.78)*sky;
 vec3 spec=vec3(0.);
 float occ=1.;
 if(P.y<-.26){
   float bay=smoothstep(5.8,6.4,P.z)*smoothstep(-9.8,-8.1,P.y)*(1.-smoothstep(-1.2,-.72,P.y));
   float stripe=.84+.16*cos(P.x*1.25664);
   illum=mix(vec3(.25,.34,.46)*sky,(.75+.23*n.y-.15*n.z)*stripe*vec3(.94,1.09,1.18),bay);
   if(steel){
    float shine=pow(.5+.5*cos(6.*P.y+v.x*2.),3.);
    spec+=vec3(.26,.32,.37)*(.13+shine)*stripe;
    a*=.78+.32*texture(tiles,vec3(P.x*.024,P.y*1.42,0.)).r;
   }
   illum*=.8+.23*smoothstep(-8.,-4.,P.y);
   if(P.y< -7.24 && P.z>12.)illum*=.42+.58*smoothstep(.05,1.55,max(P.x-nose,nose-37.1-P.x));
   if(t==3.)illum*=1.-.31*smoothstep(-4.2,-2.,P.y);
 }else{
   if(P.y>0. && P.z<-.2 && P.x<13.)illum*=.72+.28*smoothstep(0.,16.,P.y);
   if(P.y<.19 && P.z>-.46)occ=.72+.28*smoothstep(-.5,1.2,P.z);
   if(steel)spec+=vec3(.18,.26,.37)*(pow(1.-facing,2.)+.53*max(n.y,0.));
   for(int i=0;i<40;i++){
    if(i>=count)break;
    vec3 q=L[i].xyz-P;
    float ds=dot(q,q);
    if(ds>L[i].w*L[i].w)continue;
    vec3 l=q*inversesqrt(ds+.0001);
    float w=sq(max(0.,1.-ds/sq(L[i].w)))/(1.+ds*B[i].w);
    float dif=.16+.84*max(0.,dot(l,n));
    illum+=B[i].rgb*dif*w;
    if(steel || road || t==2.) spec+=B[i].rgb*w*pow(max(0.,dot(normalize(l+v),n)),road?14.:40.)*(road?.32:.65);
   }
 }
 if(P.y>11.)illum+=vec3(.23,.33,.44)*smoothstep(11.,22.,P.y);
 vec3 col=a*illum*occ+spec;
 if(steel && P.y>0.)col=a*(illum/(1.+.31*illum))+spec;
 if(P.y<-.26&&P.y>-8.5&&P.z>6.5&&P.x>nose){
   vec3 delta=P-vec3(nose,-6.54,13.8);
   float beam=clamp(delta.x*2.,0.,1.)*exp(-.23*delta.x-.39*delta.z*delta.z-.44*delta.y*delta.y);
   col+=vec3(1.,.8,.58)*beam*1.2;
 }
 if(E>0.)col=a*(E+.07*illum);
 if(E<-.95 && E> -1.61 && P.y>.24 && P.y<2. && P.z>2.7){
   vec3 rv=reflect(-v,n);
   vec3 glass=vec3(.14,.21,.3)*smoothstep(-.04,.69,rv.y);
   float band=pow(max(0.,1.-abs(rv.y-.36)*3.),3.);
   col+=glass*.42+vec3(.22,.22,.18)*band;
   if(E< -1.3){
    float window=texture(tiles,vec3(vec2(rv.x*1.6+P.x*.08,rv.y*.85),5.)).r;
    col=col*.67+glass*(.52+.8*window)+vec3(.22,.123,.054)*window*band;
   }
 }
 if(t==36. && P.y>0.)col*=.8+.25*n.x+.23*n.y;
 if(t==1. && abs(P.x+7.58)<.03 && P.y>14.1 && P.y<19.75 && P.z< -2.74 && P.z> -14.62){
    vec2 uv=vec2((-P.z-2.74)/11.88,(19.75-P.y)/5.65);
    float mask=texture(tiles,vec3(uv,38.)).r;
    col+=vec3(.46,.37,.25)*mask*(.35+a.r);
 }
 if(t==1. || t==4.)col*=.83+.31*texture(tiles,vec3(vec2(P.x+P.z,P.y)*vec2(.09,.025),4.)).r;
 if(t==0.)col*=vec3(.81,.89,.98);
 if(!reflection && (road|| (t>1.5&&t<2.5&&n.y>.9&&P.y>0.))){
   vec2 uv=gl_FragCoord.xy/res;
   float grain=texture(tiles,vec3(P.xz*.39,0.)).r-.57;
   float wet=smoothstep(.28,.94,texture(tiles,vec3(P.xz*.048,0.)).r);
   vec2 q=uv+vec2(grain*.004,grain*.031*(1.38-wet));
   vec3 refl=.5*texture(mirror,q).rgb+.25*(texture(mirror,q+vec2(.0006,.003)).rgb+texture(mirror,q-vec2(.0006,.003)).rgb);
   col+=refl*(road?.32+.64*wet:.12+.22*wet)*(.83+grain);
 }
 if((road||abs(P.y-.17)<.006||abs(P.y+6.99)<.006)&&n.y>.9){
   for(int j=0;j<64;j++){
    if(j>=nshadow)break;
    vec4 sh=shadows[j];
    if((P.y<-.5)!=(sh.z<0.))continue;vec2 rel=(P.xz-sh.xy)*sh.zw;
    col*=.27+.73*smoothstep(.08,1.,dot(rel,rel));
   }
 }
 if(t>4.5 && t<12.5) col+=vec3(.04,.08,.12)*(1.-facing);
 frag=vec4(col,1.);
}`;
const screen=`#version 300 es
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`;
const blur=`#version 300 es
precision highp float;
uniform sampler2D src; uniform vec2 dx;
uniform int first;
in vec2 uv;out vec4 frag;
void main(){
 vec3 sum=vec3(0.);float tot=0.;
 for(int i=-7;i<=7;i++){
  float f=float(i),w=exp(-f*f*.056);
  vec3 k=texture(src,uv+f*dx).rgb;
  if(first==1) k*=smoothstep(.61,1.,max(k.r,max(k.g,k.b)));
  sum+=w*k;tot+=w;
 }
 frag=vec4(sum/tot,1.);
}`;
const post=`#version 300 es
precision highp float;
uniform highp sampler2D depth;
uniform sampler2D src,light,wide; uniform vec2 res;uniform float scale;
in vec2 uv;out vec4 frag;
float z(vec2 u){return .45/(1.-texture(depth,u).x*.99957143);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float shade(float dz,float rad){return clamp((dz-.012)/(rad+.005),-1.,1.)*(1.-smoothstep(.38,1.6,abs(dz)));}
void main(){
 vec2 d=uv-.5;
 vec3 bg=mix(vec3(.017,.024,.043),vec3(.113,.145,.19),exp(-6.*dot(d,d)));
 float D=z(uv);
 vec3 col=texture(src,uv).rgb;
 float rnd=hash(gl_FragCoord.xy);
 if(D>1040.) col=bg;
 else{
  float ao=0.;
  for(int i=0;i<10;i++){
   float a=(float(i)+rnd)*2.4,rad=.04+.62*pow((float(i)+rnd)*.1,2.);
   vec2 off=vec2(cos(a),sin(a))*clamp(rad*scale/D,1.1,44.)/res;
   ao+=max(0.,shade(D-z(uv+off),rad)+shade(D-z(uv-off),rad));
  }
  col*=1.-min(.68,ao*.052);
  col=pow(col,vec3(1.09))*1.09;
 }
 col+=texture(light,uv).rgb*.54+texture(wide,uv).rgb*.63;
 col*=1.-.48*dot(d,d);
 frag=vec4(col+(rnd-.5)*.015,1.);
}`;
// Mesh construction, in metres. Local x is the direction of travel.
let A=[],O=[0,0,0],rot=0;
const ink=0x151a20,iron=0x30373a,stone=0xaa9d89,white=0xffffff,amber=0xffd485,red=0xff3821,green=0x17ff89,silver=0x89969b,navy=0x141e29;
const colors=new Map;
function rgb(v){if(Array.isArray(v))return v;if(!colors.has(v))colors.set(v,[v>>16,(v>>8)&255,v&255].map(c=>c/255));return colors.get(v)}
function spin([x,y,z]){return [x*C(rot)+z*S(rot),y,z*C(rot)-x*S(rot)]}
function at(x,y,z,a,fn){let o=O,b=rot;O=add(O,spin([x,y,z]));rot+=a; fn();rot=b;O=o}
function quad(p,q,u,v,c,t=-1,e=0,w=1,h=1,n){
 let l=n||unit(cross(sub(q,p),sub(v,p))),k=rgb(c);
 if(!Number.isFinite(l[0]))return;
 l=spin(l);
 const put=(a,x,y)=>{const b=add(O,spin(a));A.push(...b,...l,...k,x,y,t,e)};
 put(p,0,h);put(q,w,h);put(u,w,0);put(p,0,h);put(u,w,0);put(v,0,0)
}
function panel(x,y,z,w,h,c,t=-1,e=0,s=0){
 quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,t,e,s?w/s:1,s?h/s:1)
}
function box(x,y,z,w,h,d,c,t=-1,e=0,s=3){
 let l=x-w/2,R=x+w/2,b=y-h/2,T=y+h/2,f=z+d/2,k=z-d/2;
 const a=[l,b,f],a1=[R,b,f],b1=[R,T,f],b2=[l,T,f],m=[l,b,k],m1=[R,b,k],m2=[R,T,k],m3=[l,T,k];
 quad(a,a1,b1,b2,c,t,e,w/s,h/s);quad(m1,m,m3,m2,c,t,e,w/s,h/s);
 quad(a1,m1,m2,b1,c,t,e,d/s,h/s);quad(m,a,b2,m3,c,t,e,d/s,h/s);
 quad(b2,b1,m2,m3,c,t,e,w/s,d/s);quad(m,m1,a1,a,c,t,e,w/s,d/s)
}
function flat(x,y,z,w,d,c,t=-1,e=0,s=0){
 quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,t,e,s?w/s:1,s?d/s:1)
}
function pipe(a,b,h,c,n=8,e=0,h2=h,cap=true){
 let dir=unit(sub(b,a)),X=unit(cross(dir,abs(dir[1])>.99?[1,0,0]:[0,1,0])),Y=cross(dir,X);
 let p,q;
 for(let i=0;i<=n;i++){
  let d=add(mul(X,C(TAU*i/n)),mul(Y,S(TAU*i/n))),u=add(a,mul(d,h)),v=add(b,mul(d,h2));
  if(i){
   quad(p,u,v,q,c,-1,e);
   if(cap){quad(b,q,v,b,c,-1,e,1,1,dir);quad(a,u,p,a,c,-1,e,1,1,mul(dir,-1))}
  }p=u;q=v
 }
}
function pole(x,y,z,h,R,c,n=8,e=0,b=R){pipe([x,y,z],[x,y+h,z],R,c,n,e,b)}
function ball(x,y,z,w,h,d,c,e=0,n=8,m=5){
 function pt(i,j){let a=i*TAU/n,b=(j/m-.5)*PI;return [x+w*C(a)*C(b),y+h*S(b),z+d*S(a)*C(b)]}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),c,-1,e,1,1,unit(sub(pt(i+.5,j+.5),[x,y,z])))
}
const lamps=[];
function light(x,y,z,range,color,power=1,fall=.12){lamps.push([[x,y,z,range],[...mul(rgb(color),power),fall]])}
function mesh(fn){let a=A;A=[];fn();let data=new Float32Array(A);A=a;return data}
// Masonry, cornices, walk-ups and rooftop infrastructure
function windowBay(x,y,trim,side=false){
 const i=F(r(0,8)),lit=r()<.51;
 panel(x,y,.012,1.54,2.25,ink,-1,.13);
 panel(x,y,.035,1.26,1.94,lit?white:0x5a7b97,5+i,lit?r(.68,1.21):r(.13,.36));
 for(let dx of [-.67,0,.67])box(x+dx,y,.066,dx?.093:.044,2.01,.082,iron);
 box(x,y-.04,.075,1.4,.076,.085,ink);
 for(let k of [-1,1])box(x,y+k*1.075,.085,1.71,.17,.28,trim,4);
 if(!side){
  box(x,y+1.21,.09,1.83,.1,.35,trim);
  if(r()<.22){
   box(x+.19,y-.775,.22,.86,.48,.48,silver);
   for(let i=0;i<6;i++)box(x+.19,y-.91+i*.053,.465,.76,.023,.024,ink)
  }
 }
}
function escape(x,floors){
 for(let i=0;i<floors;i++){
  let y=4.65+3.33*i;
  for(let j=0;j<10;j++)box(x,y,.13+j*.115,5.04,.082,.058,ink);
  box(x,y,1.24,5.12,.18,.1,iron);
  box(x,y+1,1.24,5.12,.069,.062,iron);
  for(let j=-12;j<=12;j++)box(x+j*.21,y+.52,1.24,.032,1,.032,ink);
  for(let k of [-1,1]){
   box(x+2.5*k,y+1,.62,.07,.07,1.24,iron);
   for(let u=0;u<6;u++)box(x+2.5*k,y+.52,.1+u*.21,.04,1,.04,ink);
   pipe([x+2.35*k,y-.9,0],[x+2.35*k,y,1.2],.056,ink,5)
  }
  if(i<floors-1){
   for(let z of [.36,1.02])for(let h of [0,.88])pipe([x-1.86,y+h,z],[x+1.86,y+3.33+h,z],h?.033:.069,iron,5);
   for(let j=0;j<16;j++)box(x-1.86+.233*j,y+.208*j,.68,.265,.048,.77,iron)
  }
 }
 for(let x0 of [x+1.62,x+2.14])box(x0,3.47,.94,.06,2.4,.06,ink);
 for(let j=0;j<8;j++)box(x+1.88,2.4+j*.3,.94,.52,.044,.044,iron)
}
function tank(x,y,z,R){
 for(let a=0;a<4;a++)at(x,y,z,a*PI/2,()=>{
  box(R*.68,1,R*.68,.17,2,.17,iron);
  pipe([-R*.68,.08,R*.68],[R*.68,2,R*.68],.063,iron);
  box(0,2,R*.68,R*1.77,.24,.16,iron)
 });
 pole(x,y+2,z,R*2.05,R,0x935839,36);
 for(let i=0;i<57;i++)at(x,y+2,z,i*TAU/57,()=>box(0,R,R,R*.095,2*R,.022,pick([0x905b39,0x774a34,0xb3794d,0x875534])));
 for(let j=0;j<8;j++)pole(x,y+2+R*(.06+.277*j),z,.065,R+.055,ink,36);
 pole(x,y+2+2.04*R,z,.65*R,R+.22,iron,36,0,.06);
 pole(x,y+2+2.7*R,z,.24,.15,iron);
 for(let k of [-1,1])box(x+k*.28,y+1+R,z+R+.14,.05,2+2*R,.06,ink);
 for(let j=0;j<(2+2*R)*3;j++)box(x,y+j/3,z+R+.14,.59,.048,.05,ink)
}
function building(x,w,f,z,brick,trim,id,esc){
 let h=4.23+f*3.33,d=z+15.2;
 box(x,h/2,z-d/2,w,h,d,brick,1,0,3.02);
 for(let [dy,b,k] of [[-.62,.16,.19],[-.29,.27,.44],[0,.28,.63]]){
  box(x,h+dy,z-d/2,w+k,b,d+k,trim,4)
 }
 box(x,h+.15,z-d/2,w-.5,.13,d-.55,iron,4);
 for(let j=0;j<w*2;j++)box(x-w/2+.22+j*.5,h-.44,z+.16,.21,.33,.26,trim);
 for(let [u,v,a,W] of [[x,z,0,w],[x,-15.2,PI,w],[x+w/2,z-d/2,PI/2,d],[x-w/2,z-d/2,-PI/2,d]]){
  if(a===PI/2&&id!==3 || a===-PI/2&&id!==0)continue;
  at(u,0,v,a,()=>{
   let count=Math.round(W/2.6);
   for(let i=0;i<f;i++)for(let j=0;j<count;j++)windowBay(W*((j+.5)/count-.5),5.86+i*3.33,trim,a!==0);
   box(0,4.05,.06,W,.26,.48,trim,4);
   if(a===0&&esc)escape(0,f);
   if(a===0||a===PI/2){
    let width=W-.86,cc=[0x772827,0x13252a,0x24514b,0x1e493b][id];
    box(0,1.8,.04,width,3.6,.14,cc);
    let panes=Math.round(width/1.65);
    for(let j=0;j<panes;j++){
     let dx=width*((j+.5)/panes-.5);
     panel(dx,1.64,.125,width/panes-.1,2.22,white,id<2&&j!==3?59+(j+id)%5:25+id,.99+.18*C(j*3.55));
     box(dx,2.39,.14,width/panes,.073,.08,ink);
     box(dx,1.52,.147,.045,2.3,.05,iron)
    }
    box(0,3.36,.19,width,.94,.48,ink);
    panel(0,3.36,.441,width-.16,.78,white,13+id,1.15);
    box(0,2.82,.45,width,.16,1,cc);
    if(id===0||id===2){
     for(let j=0;j<28;j++){
      let a=-width/2+j*width/28,b=a+width/28,color=j%2?0xf7e6cb:cc;
      quad([a,2.66,1.19],[b,2.66,1.19],[b,2.95,.19],[a,2.95,.19],color);
      panel((a+b)/2,2.58,1.19,b-a,.18,color)
     }
    }
    panel(width*.34,2.1,.198,1.37,.57,white,37,1.62);
    for(let j of [-1,1])box(j*(W/2-.22),2,.19,.4,4,.43,trim,4);
    box(-width*.27,1.47,.18,1.24,2.66,.12,iron);
    panel(-width*.27,1.52,.26,1.07,2.35,white,id<2?61:25+id,.86);
    box(-width*.27+.37,1.26,.34,.045,.56,.075,silver)
   }else for(let j=0;j<3;j++)windowBay((j-1)*2.7,2,trim,true)
  })
 }
 for(let j=0;j<4;j++){
  let u=x+r(-w*.34,w*.34),v=r(-14,-3);
  box(u,h+.64,v,1.8,.88,1.44,0x777477,4);
  pole(u,h+1.08,v,.1,.49,ink,12);
  for(let i=-3;i<=3;i++)box(u+i*.116,h+1.19,v,.032,.036,.92,iron)
 }
 box(x-2,h+1.26,-12,3.1,2.34,3.5,brick,1);box(x-2,h+2.49,-12,3.46,.22,3.87,stone,4);
 for(let i=0;i<3;i++)pole(x+w*.39,h+.2,-10+i*.84,1.5,.215,iron);
 if(id===1||id===3)tank(x+.45,h+.21,-6.3,id===1?1.94:1.48);
 if(id===0||id===2){
  pole(x-2,h+2.5,-12,4.6,.047,silver);for(let j=0;j<4;j++)box(x-2,h+5.6+j*.4,-12,2.21,.035,.035,silver)
 }
 for(let k of [-1,1])light(x+w*.24*k,2.62,z+1.37,6.1,[0xff9b51,0xffcb87,0xffae53,0x85ffcf][id],1.32,.22)
}
function station(){
 // cut soil, utility courses, bedrock
 box(0,-5.3,-5,56,10,22,0x6d5548,4,0,5);
 box(0,-9.38,11,56,2.05,10,0x544538,4);
 box(0,-.68,11,56,1.05,10,0x706960,4);
 box(0,-10.48,0,55.92,.38,31.95,iron,4);
 for(let i=0;i<14;i++)box(0,-1.53-i*.61,-5,56.01,r(.03,.21),22.01,pick([0x382c2a,0x81624c,0x48352a]),4);
 for(let a of [-1,1])for(let i=0;i<12;i++){
  let y=-r(1.3,8.9),z=r(-15,5),R=r(.075,.39);
  pipe([a*27.9,y,z],[a*28,y,z],R,0xae6a3b,16);pipe([a*27.92,y,z],[a*28.001,y,z],R*.74,ink,16)
 }
 box(0,-4.86,6.14,55.98,7,.31,0xb4b4a7,3,0,3);
 for(let y of [-2.7,-5.96])box(0,y,6.33,56,.25,.087,0x285449);
 box(0,-7.73,9.03,56,1.48,6.11,0x979797,2,0,4);
 box(0,-6.955,11.74,56,.082,.69,0xffb82a);
 for(let i=-27;i<=27;i++)box(i,-6.912,11.74,.027,.01,.68,0x86591a);
 for(let j=0;j<4;j++)box(0,-7.21-j*.27,12.09,56,.078,.1,iron);
 for(let j=0;j<5;j++)box(0,-1.35,7+j*2.1,56,.31,.29,iron);
 for(let x=-27.5;x<=27.5;x+=5){
  box(x,-1.67,11,.26,.39,10,iron);
  let c=0x1e4a42;
  for(let dx of [-.16,.16])box(x+dx,-4.39,10.06,.067,5.17,.43,c);
  box(x,-4.39,10.06,.32,5.17,.21,c);
  for(let y of [-6.8,-2.06])box(x,y,10.06,.56,.35,.58,c);
  box(x,-4.32,10.31,.61,.64,.068,ink);panel(x,-4.32,10.35,.58,.26,white,17,.98);
  for(let z of [7.42,11.7]){
   box(x+2.5,-1.92,z,4.53,.16,.32,0x657172);
   box(x+2.5,-2.06,z,4.32,.113,.23,0xe1fff8,-1,1.7)
  }
  if((x+27.5)%10===0){
   box(x+2.44,-4.1,6.37,3.7,.94,.12,ink);
   panel(x+2.44,-4.1,6.438,3.88,1.17,white,41,1.21);
   box(x+2.5,-6.4,7,2.66,.16,.5,0x794828);
   for(let a of [-1,1])box(x+2.5+a,-6.69,7,.1,.59,.41,iron)
  }else{
   for(let j=0;j<2;j++)panel(x+1.6+j*1.62,-4.39,6.38,1.39,2.35,white,32+j,.97)
  }
 }
 for(let x=-27.6;x<28;x+=.64)box(x,-8.23,14,.24,.23,3.3,0x524336,4);
 for(let z of [13.0825,14.5175,15.62]){
  box(0,-8.04,z,56,.18,.107,silver,-1,-1);box(0,-7.96,z,56,.06,.137,0xbfc3cb)
 }
 for(let j=0;j<4;j++)pipe([-28,-.49-j*.15,15.96],[28,-.49-j*.15,15.96],.059,j===2?0xab6944:iron);
 for(let x=-27;x<28;x+=2.6)box(x,-.74,15.96,.094,.79,.079,silver);
}
function tree(x,z,size){
 pole(x,.16,z,2.8,.17,0x48392e,8,0,.089);
 flat(x,.19,z,1.43,1.3,ink);
 for(let j=-5;j<=5;j++)box(x+j*.118,.2,z,.04,.03,1.24,iron);
 for(let i=0;i<11;i++){
  let a=i*2.4,u=x+C(a)*r(.46,1.55),v=z+S(a)*r(.43,1.09),y=r(3.07,4.98)*size;
  pipe([x,1.65+i*.1,z],[u,y,v],.078,0x493b31,6,0,.019);
  for(let j=0;j<19;j++){
   let col=pick([0x415325,0x637b31,0x698332,0x475728,0x47662c,0x978431]),k=r(.64,1.23);
   at(u+r(-.89,.89),y+r(-.52,.65),v+r(-.68,.68),r(0,TAU),()=>{
    let h=.48*k,g=r(-.59,.59);
    quad([-h,-h,g],[h,-h,g],[h,h,-g],[-h,h,-g],col,34,0,1,1,unit([.27,.66,.6]));
   })
  }
 }
}
function lamp(x,z,a){
 pole(x,.15,z,6,.088,iron,10,-1,.058);
 pole(x,.15,z,.82,.207,iron,10,0,.115);
 at(x,0,z,a,()=>{
  pipe([0,5.97,0],[0,6.56,.68],.065,iron);
  pipe([0,6.56,.68],[0,6.56,1.66],.065,iron);
  box(0,6.51,1.67,.42,.18,.89,iron);
  box(0,6.395,1.67,.37,.1,.78,0xffe2a0,-1,2)
 });
 light(x+S(a)*1.67,6.14,z+C(a)*1.67,12,0xffb955,2.82,.039)
}
function entrance(){
 at(-6,.18,14.14,0,()=>{
  flat(0,.015,0,6,2.09,0x080b10);
  for(let i=0;i<10;i++)flat(-2.81+i*.31,.025,0,.28,1.95,mul(rgb(stone),.9-i*.08));
  for(let k of [-1,1]){
   for(let j=0;j<39;j++)box(j*.155-2.95,.55,k*1.08,.039,1.1,.045,0x184438);
   for(let h of [.16,.96,1.17])box(0,h,k*1.08,6.1,.075,.076,0x25604d);
   for(let j of [-1,1])pole(j*3,0,k*1.08,1.32,.103,0x174237);
   pole(-3,1,k*1.08,1.22,.083,iron);
   ball(-3,2.29,k*1.08,.254,.248,.254,green,1.5,14,8);
   pole(-3,2.08,k*1.08,.156,.237,white,16,1.32);
  }
  box(.67,1,1.12,3.96,.97,.1,ink);panel(.67,1,1.18,3.94,.92,white,18,1.12);
  box(3,.6,0,.09,1.14,2.22,0x134636)
 })
 light(-9,2.46,14,4,0x2aff93,1.23)
}
const signals=[[13.55,2.19,0],[24.98,12.98,PI],[13.54,12.94,PI/2],[25,2.2,-PI/2]];
function streets(){
 box(0,-.16,0,56,.318,32,0x5b5b5c,4);
 flat(0,0,0,56,32,0x686b73,0,0,5);
 function curb(x1,x2,z1,z2){
  box((x1+x2)/2,.085,(z1+z2)/2,x2-x1,.17,z2-z1,0xa4a19b,2,0,5.4)
 }
 for(let [x1,x2] of [[-28,14],[24.6,28]]){
  curb(x1,x2,-16,2.7);curb(x1,x2,12.5,16)
 }
 for(let x=-26;x<10;x+=5)flat(x,.014,9.28,2,.11,0xd6d0bc);
 for(let z of [5.98,6.22])flat(-9.42,.013,z,37.16,.087,0xebaa35);
 for(let z=-14;z<1;z+=4)for(let x of [17.55,21.03])flat(x,.01,z,.1,1.88,0xd8cfb4);
 for(let x of [11.92,26.24])for(let j=0;j<11;j++)flat(x,.014,3.06+j*.9,2.69,.47,0xd9d4c6);
 for(let z of [1,14.24])for(let j=0;j<11;j++)flat(14.5+j*.96,.012,z,.5,2.33,0xd6d2be);
 flat(9.77,.015,9.2,.34,6.12,white);flat(19.28,.013,-.77,10.16,.29,white);
 for(let x of [-22,-7,6,18]){
  pole(x,.01,5,.027,.47,ink,24);for(let j=-4;j<=4;j++)box(x+j*.083,.042,5,.049,.012,.76,iron)
 }
 for(let [x,z,a] of signals)at(x,.17,z,a,()=>{
  pole(0,0,0,4.53,.09,iron);
  box(0,3.51,.15,.52,1.39,.42,0xd28717);
  panel(0,3.51,.365,.43,1.31,ink);
  for(let j=0;j<3;j++)box(0,4.14-j*.42,.47,.41,.047,.34,iron);
  box(0,4.71,0,2.15,.52,.08,iron);panel(0,4.71,.05,2.11,.47,white,a%PI?20:19,1);
 });
 for(let [x,z,a] of [[-24,2.25,0],[-9,2.25,0],[7.5,2.29,0],[-16,13,PI],[5.1,13,PI],[13.59,-9,PI/2],[25,-4,-PI/2]])lamp(x,z,a);
 for(let [x,z,h] of [[-19.2,1.84,1.08],[-3.8,1.85,1.17],[10,1.9,.96],[-23,14.3,1.03],[1.5,14.55,.91],[25.92,-6,1.16]])tree(x,z,h);
 for(let x of [-20.95,3.5,11.56]){
  pole(x,.18,1.95,.85,.33,iron,12);pole(x,1.03,1.95,.1,.38,ink,12);
  for(let i=0;i<10;i++)at(x,0,1.95,i*TAU/10,()=>box(0,.59,.322,.032,.82,.05,silver))
 }
 for(let x of [-16,1.72,12.8]){
  pole(x,.17,2.17,.71,.14,0xbb2d1c);pole(x,.88,2.17,.15,.19,0xed4723,8,0,.07);pipe([x-.23,.64,2.17],[x+.23,.64,2.17],.089,iron)
 }
 entrance();
 // Street food cart
 at(-14,.17,1.72,0,()=>{
  box(0,.69,0,2.23,1.04,1.17,silver,-1,-1);box(0,1.21,0,2.36,.08,1.27,amber,-1,1);
  panel(0,.73,.59,1.98,.71,white,44,1.18);
  for(let j=0;j<3;j++){
   pole(.49+j*.17,1.25,.29,.26,.057,[0xd52716,0xffbc22,0xefe0cd][j],8,.84);
   pole(.49+j*.17,1.51,.29,.048,.037,white,8,0,.014)
  }
  for(let k of [-1,1])box(-.52+k*.44,1.52,.08,.042,.61,.042,silver,-1,-1);
  box(-.52,1.84,.08,1.02,.074,.77,silver,-1,-1);
  box(-.52,1.78,.34,.94,.054,.088,amber,-1,1.33);
  for(let j=0;j<6;j++)ball(-.88+.145*j,1.335,.26,.079,.078,.164,0xb67632,1,7,4);
  pole(0,1.13,0,1.56,.041,iron);
  for(let j=0;j<12;j++){
   let a=j*PI/6,b=a+PI/6;
   quad([C(a)*1.56,2.21,S(a)*1.21],[0,2.82,0],[0,2.82,0],[C(b)*1.56,2.21,S(b)*1.21],j%2?0xffb315:0x234dc4,-1,.9)
  }
  for(let k of [-1,1])pipe([k*.84,.22,.49],[k*.84,.22,.65],.22,ink,12)
 });
 light(-14,1.8,2.34,4.5,0xffaf48,1.8)
}
// Ornamental cast iron and illuminated blade signs
function loft(){
 at(-2.55,0,-2.22,0,()=>{
  const paint=0xe6d8b9,dark=0x8b806b;
  for(let i=0;i<3;i++){
   let y=5.87+3.33*i;
   for(let j=0;j<5;j++){
    let u=-4.91+j*2.455;
    pole(u,y-1.41,.135,2.73,.165,paint,10,0,.133);
    for(let [Y,h,w] of [[-1.53,.26,.253],[-1.32,.08,.216],[1.11,.11,.18],[1.25,.16,.24]])pole(u,y+Y,.135,h,w,paint,8);
    if(j!==4)for(let m=0;m<13;m++){
     const p=m*PI/13,q=p+PI/13;
     let pt=(a,w)=>[u+1.2275+w*C(a),y+.68+.73*w*S(a),.21];
     quad(pt(p,1.21),pt(q,1.21),pt(q,1.019),pt(p,1.019),m%2?paint:0xcdbd9f,4,0,.11,.12)
    }
   }
   for(let [Y,h,w,c] of [[-1.42,.17,.55,paint],[-1.64,.19,.43,dark],[-1.79,.09,.63,paint],[1.5,.12,.43,paint]])box(0,y+Y,.08,10.12,h,w,c,4);
  }
 });
 // The mill's painted sign is masked over brick in the material shader.
 for(let [x,z,y,id] of [[-18.33,-2.14,7.39,39],[1.91,-2.22,6.56,40]]){
  at(x,y,z,0,()=>{
   let h=id===39?6.1:4.47;
   for(let v of [-.39,.39])box(0,v*h,.73,.147,.147,1.49,iron);
   at(0,0,1.29,1.07,()=>{
    box(0,0,0,1.31,h,.34,ink);
    for(let a of [0,PI])at(0,0,0,a,()=>{
     panel(0,0,.18,1.22,h-.07,white,id,1.32);
     for(let k of [-1,1])box(.636*k,0,.186,.04,h,.04,id===39?0xff4425:0x16ef8f,-1,1.26)
    })
   })
  });
  light(x,y,z+1.75,5.7,id===39?0xff3219:0x30ffc4,2.04,.14)
 }
 // Flagstaff and a pleated cloth mesh, with the hoist fixed at the pole
 pipe([11.65,5.4,-1.9],[11.65,7.34,1.74],.049,0xb1a896,9,-1);
 ball(11.65,7.35,1.76,.1,.1,.1,amber);
 let p=(u,v)=>[11.65+u*2.8,7.2-1.63*v-.42*u,1.56-.86*v+.62*u];
 for(let i=0;i<32;i++)for(let j=0;j<9;j++){
  let u=i/32,w=(i+1)/32,v=j/9,h=(j+1)/9;
  for(let [s,b] of [[u,h],[w,h],[w,v],[u,h],[w,v],[u,v]])A.push(...p(s,b),0,.1,1,1,1,1,s,b,36,.81)
 }
}
function cycleDock(x,z){
 at(x,.17,z,0,()=>{
  box(0,.044,0,5.61,.086,.49,iron);
  for(let i=0;i<6;i++){
   const u=i*.88-2.28;
   box(u,.41,0,.217,.81,.26,0x344854,-1,-1);
   box(u,.84,0,.178,.055,.16,0x4c86b2);
   if(i===2)continue;
   at(u,0,-.12,-1.03,()=>{
    const blue=0x197fd8;
    for(let x of [0,1.1]){
     for(let j=0;j<18;j++){
      let pt=a=>[x+.329*C(a),.365+.329*S(a),0];
      pipe(pt(j*TAU/18),pt((j+1)*TAU/18),.033,ink,5,0,.033,false);
      if(!(j%3))pipe([x,.365,0],pt(j*TAU/18),.008,silver,4,0,.008,false)
     }
    }
    for(let [a,b] of [[[0,.36],[.09,.93]],[[.09,.93],[.61,.455]],[[.61,.455],[1.1,.36]],[[1.1,.36],[.79,.88]],[[.79,.88],[.61,.455]],[[.1,.8],[.75,.75]]])pipe([...a,0],[...b,0],.042,blue,6);
    box(.08,1.05,0,.11,.062,.56,iron);
    box(.83,.933,0,.26,.08,.19,ink);
    box(-.14,.84,0,.35,.31,.38,iron);
    box(1.068,.56,0,.54,.35,.14,blue);
    panel(1.068,.56,.077,.5,.33,white,48,1)
   })
  }
  box(-3.28,1.09,0,.54,2.17,.3,navy);
  panel(-3.28,1.78,.159,.51,.43,white,48,1.16);
  panel(-3.28,1.25,.159,.41,.39,white,45,.89)
 })
}
function corners(){
 cycleDock(-18.28,13.61);
 // Street-level steam vent and work lamps
 at(7.6,.17,13.46,0,()=>{
  pole(0,0,0,.32,.42,iron,16);
  for(let i=0;i<9;i++)pole(0,.32+.36*i,0,.36,.257,i%2?0xfff3d1:0xf96012,20,.77);
  pole(0,3.56,0,.03,.23,ink,20);
  for(let k of [-1,1]){
   box(.79*k,.045,0,.46,.086,.46,iron);
   pole(k*.79,.09,0,.62,.19,0xff570c,10,.97,.035);
   pole(k*.79,.36,0,.13,.128,white,10,.85,.088)
  }
 });
 for(let [x,z,a] of [[-11.6,1.95,0],[-1.5,14.13,PI-.6],[25.51,-1.84,-PI/2]]){
  at(x,.17,z,a,()=>{
   pole(0,0,0,3.21,.035,silver);
   box(0,2.72,0,.55,.89,.05,ink);
   panel(0,2.72,.034,.53,.87,white,45,.92);
   if(x<0)for(let k of [-1,1]){
    box(k*.41,.57,0,.58,1.14,.52,k>0?0x163e69:0x98291b);
    panel(k*.41,.72,.269,.53,.73,white,51,.92);
    box(k*.41,1.16,.02,.62,.082,.59,iron)
   }
  })
 }
 for(let [x,z,a] of signals)at(x,.17,z,a,()=>{
  at(0,5.19,0,PI/2,()=>{
   box(0,0,0,2.13,.47,.08,iron);
   for(let k of [0,PI])at(0,0,0,k,()=>panel(0,0,.047,2.11,.45,white,a%PI?19:20,1))
  });
  at(0,4.71,0,PI,()=>panel(0,0,.05,2.11,.47,white,a%PI?20:19,1));
  if(a%PI===0){
   box(0,5.74,0,1.66,.49,.078,ink);
   panel(0,5.74,.044,1.63,.473,white,46,.93)
  }
 });
 // Fresh produce outside the deli
 for(let i=0;i<5;i++)at(-2.75+i*.83,.17,-1.33,0,()=>{
  let c=[0xf74119,0xffc120,0xa1c444,0xf5851c,0x85a936][i];
  box(0,.38,0,.776,.75,.61,0x795034,4);
  for(let j=0;j<4;j++)box(0,.23+j*.15,.32,.78,.108,.045,0xab7844,4);
  for(let j=0;j<5;j++)for(let k=0;k<4;k++)ball(j*.139-.28,.8+r(-.026,.052),k*.143-.206,.084,.089,.086,c,.95,6,4);
  box(0,.684,.348,.26,.13,.016,amber,-1,.98)
 });
 // Street clutter
 for(let [x,z] of [[-26.3,1.72],[-25,13.66],[8.65,2.1],[25.53,-12.62]]){
  for(let j=0;j<4;j++){
   let u=x+r(-.59,.59),v=z+r(-.26,.26),h=r(.21,.35);
   ball(u,.16+h,v,.31,h,.29,0x212630,-1,7,5);
   pole(u,.17+h*1.86,v,.13,.052,iron,6,-1,.096)
  }
 }
 for(let i=0;i<164;i++){
  let x=r(-27.8,13),z=pick([2.84,12.32])+r(-.12,.12);
  at(x,.022,z,r(0,PI),()=>flat(0,0,0,r(.045,.17),r(.05,.105),pick([0x9c662e,0xbd8d42,0x91836c,0x744d28])))
 }
}
function platformSigns(){
 for(let x of [-20,-10,0,10,20]){
  for(let k of [-1,1])box(x+k*1.24,-2.28,10.81,.055,1.24,.062,ink);
  box(x,-2.87,10.81,3.57,.72,.134,ink);
  panel(x,-2.87,10.885,3.49,.66,white,x%20?42:43,1.18)
 }
 for(let x=-27.5;x<28;x+=5)for(let k of [-1,1]){
  for(let j=0;j<7;j++)box(x+k*.162,-2.42-j*.65,10.281,.062,.066,.041,0x446b61)
 }
 for(let x=-27.5;x<=27.5;x+=.5)for(let j=0;j<4;j++)flat(x,-6.91,11.5+j*.15,.045,.057,0xd58614)
}

function block(){
 station();streets();
 building(-22.8,10.2,4,-2.14,0xb75e3d,0xd7b487,0,true);
 building(-12.62,10.08,5,-2.04,0x934326,0xab7852,1,true);
 building(-2.55,10,3,-2.22,0xddaf76,0xeac597,2,false);
 building(7.54,10.12,4,-1.98,0x9a4a37,0xc29779,3,true);
 loft();corners();platformSigns()
}
function carriage(){
 const metal=0x939a9a,black=0x141c21;
 box(0,.76,0,17.95,.45,2.84,iron);
 box(0,1.48,0,18.02,.97,3.04,metal,-1,-1);
 box(0,3.25,0,18.02,.55,3.04,metal,-1,-1);
 box(0,2.44,0,17.96,1.14,2.74,0xffd48a,-1,1.18);
 box(0,3.56,0,18.02,.2,2.79,silver,-1,-1);
 for(let x of [-6,6]){
  box(x,.46,0,3,.57,2.38,ink);
  for(let k of [-1,1])pipe([x+k*.92,.38,-1.205],[x+k*.92,.38,1.205],.38,iron,16)
 }
 for(let x of [-4,0,4])box(x,.52,0,2.6,.63,2.3,iron);
 for(let a of [0,PI])at(0,0,0,a,()=>{
  for(let h of [1.18,1.28,1.38,1.48,1.58,1.68,3.11,3.21,3.31])box(0,h,1.524,18,.043,.062,0x5b656b,-1,-1);
  box(0,2.49,1.413,18,1.04,.072,black);
  for(let i=0;i<3;i++){
   let x=(i-1)*4.52;
   for(let j of [-1,1]){
    panel(x+j*.73,2.453,1.463,1.31,.87,white,53+i*2+(j>0?1:0),1.12)
   }
   if(i===1)panel(x,3.23,1.56,2.14,.38,white,21,1.12)
  }
  for(let j of [-1,1]){
   box(j*8.282,2.44,1.489,1.44,1.14,.086,metal,-1,-1);
   panel(j*8.28,2.47,1.54,.92,.9,black);panel(j*8.28,2.47,1.551,.8,.77,white,55,.89);
   pipe([j*8.41,1.51,1.553],[j*8.41,1.51,1.565],.205,0x1453ab,16,1);
   panel(j*8.41,1.51,1.571,.31,.22,white,35,1);
   panel(j*8.28,3.22,1.594,.64,.37,white,36,.94)
  }
  for(let j=0;j<4;j++){
   let x=(j-1.5)*4.52;
   panel(x,2.06,1.565,1.59,2.21,black);
   panel(x,2.07,1.571,1.4,2.1,white,30,1.2)
  }
  for(let j=0;j<6;j++)box(0,3.68,.24*j,17.61,.037,.058,metal);
  at(8.99,0,0,PI/2,()=>{
   box(0,2.17,0,2.83,2.62,.21,black,-1,-1);
   box(0,1.28,.104,2.83,.76,.1,metal,-1,-1);
   box(0,2.11,.15,.87,2.32,.08,metal);
   for(let k of [-1,1]){
    panel(k*.91,2.42,.122,.76,1.18,0x273a47,-1,-1);
    pipe([k*.88,1.37,.153],[k*.88,1.37,.213],.155,0xffefbe,16,2);
    pipe([k*1.22,1.37,.153],[k*1.22,1.37,.213],.093,red,12,1.4)
   }
   panel(0,2.42,.202,.66,.96,navy);
   panel(0,2.77,.213,.52,.51,white,24,1.35);
   box(0,.68,.21,.45,.21,.42,ink)
  })
 })
}
function doors(k){
 for(let j=0;j<4;j++){
  let x=(j-1.5)*4.52+k*.374;
  box(x,2.064,1.603,.729,2.163,.045,0x9ba4a6,-1,-1);
  panel(x,2.43,1.632,.576,.96,ink);panel(x,2.43,1.643,.495,.861,white,53+(j*2+(k>0?1:0))%6,1.03)
 }
}
function auto(c,taxi=false,suv=false){
 const L=suv?2.46:2.32,Z=.937,h=suv?1.71:1.469;
 // Body sections from sill through shoulder and greenhouse
 let sections=[[.202,L-.14,-L+.14,.85],[.38,L,-L,Z],[.743,L-.039,-L+.03,Z],[.901,L-.223,-L+.132,.889],[.991,suv?1.51:1.37,suv?-2.19:-1.64,.865],[h-.09,.577,suv?-1.966:-1.012,.733],[h,.43,suv?-1.737:-.887,.642]];
 function ring([y,x,b,z]){return [[x,y,z*.81],[x-.15,y,z],[b+.15,y,z],[b,y,z*.82],[b,y,-z*.82],[b+.15,y,-z],[x-.15,y,-z],[x,y,-z*.81]]}
 for(let i=1;i<sections.length;i++){
  let p=ring(sections[i-1]),q=ring(sections[i]);
  for(let j=0;j<8;j++){
   let k=(j+1)%8;
   quad(p[j],q[j],q[k],p[k],i===5&&j%2?0x122438:c,-1,i===5&&j%2?-1.5:-1)
  }
 }
 flat(suv?-.65:-.225,h+.002,0,suv?2.16:1.31,1.285,c,-1,-1);
 for(let a of [0,PI])at(0,0,0,a,()=>{
  let k=a?-1:1;
  for(let x of [-1.46,1.46]){
   pipe([x,.347,.8],[x,.347,.972],.346,0x0e1014,18);
   pipe([x,.347,.975],[x,.347,.989],.226,0x8b9597,16,-1);
   pipe([x,.347,.99],[x,.347,1],.189,ink,14);
   for(let j=0;j<8;j++){
    let x1=x+.19*C(j*PI/4),y1=.347+.19*S(j*PI/4);
    pipe([x,.347,1.006],[x1,y1,1.006],.019,silver,5,-4)
   }
   pipe([x,.347,1.01],[x,.347,1.034],.057,silver,9,-1)
  }
  pipe([-.22*k,.962,.889],[-.22*k,h-.055,.738],.049,ink);
  box(-.22*k,.628,.944,.016,.59,.012,iron);
  box(0,.34,.948,2.16,.044,.014,iron);
  for(let j=0;j<4;j++)box(L-.021,.53+j*.052,0,.082,.034,.854,j%2===0?ink:iron);
  for(let j of [-1,1])box(L-.037,.361,j*.73,.07,.083,.245,ink);
  box(.125,.963,.883,2.13,.028,.028,silver,-1,-1);
  for(let x of [-.93,.045])box(x*k,.843,.931,.188,.041,.056,silver);
  box(.974*k,1.011,.987,.238,.122,.158,c,-1,-1);
  for(let j of [-1,1])box(L-.049,.655,j*.613,.083,.159,.411,a?red:0xffefcf,-1,1.75);
  box(L-.011,.473,0,.043,.201,.59,ink);box(L+.021,.472,0,.026,.154,.359,amber,-1,.89);
  if(taxi){
   panel(-.524*k,.62,.957,.58,.274,white,47,.96);
   for(let j=0;j<22;j++)panel((j-10.5)*.086,.387+(j%2)*.042,.947,.083,.041,ink);
   pipe([.341*k,.623,.945],[.341*k,.623,.961],.227,0xffb200,16);
   panel(.341*k,.623,.965,.36,.36,white,31,.98)
  }
 });
 if(taxi){
  box(-.275,h+.133,0,.99,.266,.363,amber,-1,1.1);
  panel(-.275,h+.133,.185,.977,.245,white,22,1.36);
  at(-.275,h+.133,-.185,PI,()=>panel(0,0,0,.977,.245,white,22,1.36))
 }
}
function walker(id,phase,walk){
 const coat=[0x942a21,0x263039,0xd78920,0x111925,0x3a6564,0x733039,0xb9a28c,0x353947][id%8],skin=[0xd9996f,0xa56949,0xe5b892,0x7f4832][id%4],jean=id%3?0x253245:ink;
 let y=.857+.032*abs(S(phase))*walk;
 // Stance follows a fixed foot in world space. Swing foot clears the ground.
 for(let k of [-1,1]){
  let a=phase+(k<0?PI:0),f=((a/TAU)%1+1)%1,stance=f<.5,g=stance?2*f:2*f-1;
  let dx=walk*(stance?.34-.68*g:-.34+.68*g*g*(3-2*g)),lift=stance?0:.139*walk*S(g*PI),z=k*.098;
  let ankle=[dx,.103+lift,z],hip=[0,y,z],knee=[dx*.52+.058+lift,.493+lift*.53,z];
  pipe(hip,knee,.091,jean,6,0,.073,false);pipe(knee,ankle,.076,jean,6,0,.058,false);
  box(dx+.044,.056+lift,z,.245,.11,.131,ink);
  let hand=[-dx*.68+.052,y+.018,k*.248];
  pipe([0,y+.486,k*.191],[-dx*.36-.05,y+.237,k*.227],.074,coat,6,0,.062,false);
  pipe([-dx*.36-.05,y+.237,k*.227],hand,.065,coat,6,0,.051,false);
  ball(...hand,.05,.075,.052,skin,0,5,3)
 }
 pole(0,y-.072,0,.52,.161,coat,8,0,.189);
 ball(.011,y+.431,0,.168,.107,.232,coat,0,8,4);
 pole(.01,y+.456,0,.165,.084,skin,6);
 if(id%2===1)pole(.007,y+.461,0,.11,.161,id===3?0xa27246:0x25303c,8);
 if(id===4||id===1)ball(-.12,y+.593,0,.066,.16,.109,0x251d19,0,6,4);
 ball(.018,y+.679,0,.111,.152,.1,skin,0,7,5);
 ball(-.011,y+.745,0,.126,.108,.113,id%5?0x291f19:0xb23e21,0,7,4);
 if(id%3===0)ball(-.193,y+.268,0,.107,.214,.168,0x46342c,0,6,4)
}
const cycle=(t,p)=>(t%p+p)%p;
function trainPos(t){
 // Uniform service braking and traction, with a 9 second dwell.
 let a=cycle(t+6,31)-10;
 return [11-.49*min(0,a)**2+.53*max(0,a-9)**2,clamp(min(a-.6,8.4-a)/1.08,0,1)]
}
function traffic(t){
 let cars=[];
 // Time at the stop line. The leading car in each wave waits on red.
 for(let [start,dir,z,limit,slots,greenTime] of [[0,1,10.87,7.09,4,13],[0,1,7.62,7.02,3,13],[0,-1,4.41,-30.06,4,13],[17,0,19.15,-3.48,2,7]]){
  for(let i=0;i<slots;i++){
   let v=5.7,acc=2.05,b=v/acc,d=b*v/2,wait=i?0:5.6;
   let a=cycle(t-start-i*3.27-(z===7.62?1.5:0)+14,29)-14;
   let u=limit+(i?v*a:a>0?(a<b?acc*a*a*.5:v*a-d):a<-wait?(a<-wait-b?v*(a+wait)+d:-acc*(a+wait)**2*.5):0);
   if(dir?abs(u)<30.65:abs(u)<18.65)cars.push([dir?dir*u:z,dir?z:u,dir===0?-PI/2:dir===1?0:PI,(i+(dir<0?1:dir===0?2:z===7.62?4:0))%5])
  }
 }
 return cars
}
const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
if(!gl)throw Error('This scene requires WebGL 2. Please enable hardware acceleration or try another browser.');
function prog(a,b){
 let p=gl.createProgram();
 for(let [type,s] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){
  let q=gl.createShader(type);gl.shaderSource(q,s);gl.compileShader(q);
  if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));
  gl.attachShader(p,q)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
let world=prog(V,FS),bloom=prog(screen,blur),grade=prog(screen,post);
let active;
const use=p=>{active=p;gl.useProgram(p)},u=name=>gl.getUniformLocation(active,name),i1=(n,a)=>gl.uniform1i(u(n),a),f1=(n,a)=>gl.uniform1f(u(n),a),f2=(n,a,b)=>gl.uniform2f(u(n),a,b),f3=(n,v)=>gl.uniform3fv(u(n),v);
function buffer(fn){
 let b=gl.createBuffer(),d=mesh(fn);
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);
 for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===4?1:3,gl.FLOAT,false,52,i*12)}
 gl.bindVertexArray(null);return [vao,d.length/13]
}
let city=buffer(block),rail=buffer(carriage),door=[buffer(()=>doors(1)),buffer(()=>doors(-1))],autos=[buffer(()=>auto(0xffa00c,true,true)),buffer(()=>auto(0x263646)),buffer(()=>auto(0xbfc4c6,false,true)),buffer(()=>auto(0xffb012,true)),buffer(()=>auto(0x9b2020))];
let people=Array.from({length:8},(_,i)=>Array.from({length:25},(_,j)=>buffer(()=>walker(i,j*TAU/24,j===24?0:1))));
let bulbs=[red,amber,green].map(c=>buffer(()=>pipe([0,0,.365],[0,0,.4],.157,c,12,1.5)));
let fixed=lamps.length,W=0,Q=0,main,mirror,sm,sm2,bg,bg2;
function target(w,h,depth=false){
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 function make(d){
  let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,d?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,d?gl.DEPTH_COMPONENT:gl.RGBA,d?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
  for(let f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,d?gl.NEAREST:gl.LINEAR);
  for(let f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,d?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);return tex
 }
 let color=make(false),z=depth?make(true):null;
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unable to allocate scene buffer');
 return {fb,color,z,w,h}
}
let pixelBudget=3650000;
function resize(){
 let ratio=min(devicePixelRatio,2.1,sqrt(pixelBudget/(innerWidth*innerHeight)));
 W=canvas.width=max(8,F(innerWidth*ratio));Q=canvas.height=max(8,F(innerHeight*ratio));
 if(main)for(let t of [main,mirror,sm,sm2,bg,bg2]){gl.deleteTexture(t.color);if(t.z)gl.deleteTexture(t.z);gl.deleteFramebuffer(t.fb)}
 main=target(W,Q,true);mirror=target(W>>1,Q>>1,true);sm=target(W>>2,Q>>2);sm2=target(W>>2,Q>>2);bg=target(W>>3,Q>>3);bg2=target(W>>3,Q>>3)
}
function dest(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.w,t.h)}
function bind(n,j,tex){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,tex);i1(n,j)}
const crossing=[49,50].map(i=>buffer(()=>{
 box(0,0,0,.54,.57,.26,0xe59c29);
 panel(0,0,.136,.503,.524,white,i,1.45);
 box(0,.281,.185,.55,.05,.32,ink)
}));
const haze=buffer(()=>panel(0,0,0,3.5,3.5,0xffb052,-1,-2)),
 head=buffer(()=>panel(0,0,0,1.66,1.66,0xffeac8,-1,-2)),
 tail=buffer(()=>panel(0,0,0,1.15,1.15,0xff1f0f,-1,-2)),
 vapor=buffer(()=>panel(0,0,0,3.1,4.1,white,-1,-3));
let frames=[],shadows=[],halos=[];
function shadow(x,z,w,d){shadows.push(x,z,1/w,1/d)}
function place(m,x=0,y=0,z=0,a=0){frames.push([m,[x,y,z],a])}
function animate(t){
 frames=[];shadows=[];halos=[];
 let face=cam[3];
 for(let j=0;j<fixed;j++){
  let [x,y,z]=lamps[j][0];if(y>5)halos.push([haze,[x,6.34,z],face])
 }
 halos.push([vapor,[7.6,5.74,13.46],face],[vapor,[-7,2.09,5],face]);lamps.length=fixed;place(city);
 for(let [x,z] of [[-19,1.72],[-3.8,1.6],[10,1.75],[-23,14.3],[1.5,14.55],[25.92,-6]])shadow(x,z,2,1.6);
 for(let k=0;k<3;k++){place(autos[[2,4,1][k]],15.43,.006,-12.96+5.36*k,-PI/2);shadow(15.43,-12.96+5.36*k,1.53,3.48)}
 for(let [x,z,a] of signals){
  let phase=cycle(t,29),id=a%PI!==0?(phase<12?2:phase<15?1:0):(phase>=17&&phase<24?2:phase>=24&&phase<27?1:0);
  place(bulbs[id],x,4.1-id*.42,z,a);
  for(let [angle,go,flash] of [[x<20?PI/2:-PI/2,phase<8,phase>=8&&phase<13],[z<6?0:PI,phase>=16&&phase<23,phase>=23&&phase<27]]){
   if(!flash||phase%1<.55)place(crossing[+go],x+.24*S(angle),2.69,z+.24*C(angle),angle)
   else place(crossing[0],x+.24*S(angle),2.69,z+.24*C(angle),angle+PI)
  }
 }
 for(let [x,z,a,id] of traffic(t)){
  place(autos[id],x,.006,z,a);shadow(x,z,a===-PI/2?1.56:3.4,a===-PI/2?3.4:1.56);
  for(let k of [-1,1])for(let s of [-1,1]){
   let d=k*(id===0||id===2?2.53:2.39);
   halos.push([k===1?head:tail,[x+d*C(a)+s*.613*S(a),.68,z-d*S(a)+s*.613*C(a)],face])
  }
  light(x+2.93*C(a),.72,z-2.93*S(a),5,0xffe6b9,1.63,.29);
  light(x-2.46*C(a),.62,z+2.46*S(a),2.86,red,.94,.31)
 }
 let [nose,slide]=trainPos(t);
 for(let k of [-1,1])halos.push([head,[nose+.19,-6.54,13.8+k*.88],face]);
 for(let i=0;i<2;i++){
  let x=nose-9.2-i*18.65;
  if(abs(x)>37.5)continue;
  place(rail,x,-7.93,13.8);
  for(let k=0;k<2;k++)for(let a of [0,PI])place(door[k],x+(a?(2*k-1)*slide*.704:0),-7.93,13.8,a)
 }
 function human(id,x,y,z,a,s=0){shadow(x+.06,z+.08,y<0?-.54:.54,.38);place(people[id%8][s===0?24:F(cycle(s/1.36,1)*24)],x,y,z,a)}
 for(let [z,dir,speed,n] of [[.65,1,1.18,7],[-.21,-1,1.4,6],[8.33,-1,1.28,6],[9.19,1,1.06,5]]){
  for(let i=0;i<n;i++){
   let dist=speed*t+i*7.83+z*6.95,platform=z>5;
   let route=platform?57:63;
   let x=platform?dir*(cycle(dist,route)-28.5):cycle(dir*dist,route)-28.5;
   let u=dir===1?13.65:12.97;
   if(!platform&&x>u){
    if(x-u<17.5)human(i+F(z*2)+8,u,.17,z-x+u,dir*PI/2,dist+.001)
   }else human(i+F(z*2)+8,x,platform?-6.99:.17,z,dir>0?0:PI,dist+.001)
  }
 }
 // Each walker comes in from the cut edge, stops on the curb and crosses during the safe phase.
 for(let k=0;k<3;k++){
   let x=25.74+.865*k, dir=k===1?-1:1, pace=1.32+.086*k;
   let pre=dir<0?5.7:16.35;
   let elapsed=cycle(t-16.25-k*.53+pre,29)-pre;
   let s=pace*(max(0,elapsed)+min(0,elapsed+1.4));
   let z=(dir>0?2.2:13.03)+s*dir;
   if(abs(z)<16.5)human(2+k,x,.17*clamp((abs(z-7.6)-4.78)*3.7,0,1),z,-dir*PI/2,s)
 }
 for(let k=0;k<2;k++){
  let a=cycle(t-.4-k*1.23+10,29)-10,dist=1.37*(max(0,a)+min(0,a+1.85)),x=13.48+dist;
  if(x>28.5)continue;
  let z=14.41+k*.84;
  if(x<9.3){human(k+3,9.3,.17,z+9.3-x,PI/2,dist);continue}
  human(k+3,x,.17*clamp((abs(x-19.3)-5.17)*3.7,0,1),z,0,dist)
 }
 for(let i=0;i<11;i++){
  let x=-24.91+i*4.49+.41*C(i*1.73),z=10.85+.22*C(i);
  if(i%3!==0)human(i,x,-6.99,z,-1.43+.33*S(i));
  else{
   let secs=cycle(t-6.45-.24*(i%4),31);
   let toDoor=min(1,secs/1.62),wait=secs>1.62&&secs<23;
   if(!wait){
    let pos=secs>23?min(1,(secs-23)/1.9):1;
    let d=1.86*toDoor;
    let doorX=[8.58,-.46,-10.07,-19.11][i/3];
    if(secs>23)d=-2.17*(1-pos);
    human(i,doorX,-6.99+.052*clamp(d-1,0,1),10.81+d,-PI/2,(secs>25?0:d))
   }
  }
 }
 for(let [x,z,a] of [[-11,14,-.6],[-10.4,14.4,2.8],[6,14,1.32],[-15.61,1.44,0],[-5.2,-1,0],[11.9,1.4,-.4]])human(F(abs(x)),x,.17,z,a)
}
const presets=[[0,3.55,0,.57,.319,137],[-8.5,3.65,.6,.17,.15,41],[7,-4.83,12,.415,.019,30]];
let cam=presets[0].slice(),goal=cam.slice(),view=0,orbit=false,paused=false,time=0,then=0;
function camera(){
 let [x,y,z,a,b,d]=cam,look=[x,y,z],back=[S(a)*C(b),S(b),C(a)*C(b)],right=[C(a),0,-S(a)],up=cross(back,right);
 d*=max(1,(view===0?1.22:1.06)*Q/W);
 let eye=add(look,mul(back,d)),f=4.26;
 const vp=(flip)=>{
  let list=[mul(right,f*Q/W),mul(up,f),mul(back,-1050.45/1049.55),mul(back,-1)],m=[];
  for(let j=0;j<3;j++)for(let l of list)m.push(l[j]*(j===1&&flip?-1:1));
  list.forEach((l,i)=>m.push(-dot(l,eye)-(i===2?945/1049.55:0)));
  return m
 };
 return {eye,vp,f}
}
function render(){
 animate(time);
 let {eye,vp,f}=camera();
 gl.enable(gl.DEPTH_TEST);use(world);
 i1('nshadow',min(64,shadows.length/4));gl.uniform4fv(u('shadows[0]'),shadows.slice(0,256));f1('nose',trainPos(time)[0]);f1('clock',time);i1('tiles',0);f2('res',W,Q);i1('count',min(40,lamps.length));
 gl.uniform4fv(u('L[0]'),lamps.slice(0,40).flatMap(l=>l[0]));
 gl.uniform4fv(u('B[0]'),lamps.slice(0,40).flatMap(l=>l[1]));
 let offset=u('offset'),turn=u('turn');
 for(let ref of [true,false]){
  dest(ref?mirror:main);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  bind('mirror',1,ref?null:mirror.color);i1('reflection',ref?1:0);
  gl.uniformMatrix4fv(u('vp'),false,vp(ref));f3('eye',ref?[eye[0],-eye[1],eye[2]]:eye);
  for(let [[vao,count],p,angle] of frames){
   if(ref&&p[1]<0)continue;
   gl.uniform3fv(offset,p);gl.uniform1f(turn,angle);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count)
  }
  if(!ref){
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   for(let [[vao,count],p,a] of halos){
    gl.uniform3fv(offset,p);gl.uniform1f(turn,a);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count)
   }
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
 }
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);use(bloom);
 for(let [a,b,s,t] of [[main,sm,1,0],[sm,sm2,0,1],[sm2,bg,1.84,0],[bg,bg2,0,1.84]]){
  dest(b);bind('src',1,a.color);i1('first',a===main?1:0);f2('dx',s/b.w,t/b.h);gl.drawArrays(gl.TRIANGLES,0,3)
 }
 dest({fb:null,w:W,h:Q});use(grade);bind('src',1,main.color);bind('depth',2,main.z);bind('light',3,sm2.color);bind('wide',4,bg2.color);f2('res',W,Q);f1('scale',Q*f*.5);gl.drawArrays(gl.TRIANGLES,0,3)
}
async function init(){
 let imgs=await Promise.all(sources.map(s=>{let im=new Image();im.src=s;return im.decode().then(()=>im)}));
 gl.activeTexture(gl.TEXTURE0);
 const T=gl.TEXTURE_2D_ARRAY;gl.bindTexture(T,gl.createTexture());gl.texStorage3D(T,10,gl.RGBA8,512,512,imgs.length);
 imgs.forEach((im,i)=>gl.texSubImage3D(T,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,im));
 gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 resize();render();document.body.classList.add('ready');requestAnimationFrame(tick)
}
