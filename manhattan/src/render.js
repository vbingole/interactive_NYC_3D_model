// Metric camera with a local tangent plane at 40.765 N, 73.980 W.
// X points east, Y up, Z south. All application distances are in metres.
const $=s=>document.querySelector(s), cvs=$('#view');
const gl=cvs.getContext('webgl2',{antialias:false,preserveDrawingBuffer:false,alpha:false,powerPreference:'high-performance'});
if(!gl)throw Error('WebGL 2 is unavailable. Enable graphics acceleration and reopen this file.');
const {cos,sin,sqrt,abs,max,min,floor,ceil,round,PI,atan2,hypot,exp}=Math, rad=PI/180;
const clamp=(v,a,b)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
let W,H,CW,CH,px=1,clock=0,day=0,fov=2.13,heading=0,tilt=0,sh,ch,st,ct,reach,cam,goal;
let dem,baseY=0;
function heightAt(x,z){
 if(!dem)return 0;
 const u=clamp((x+8192)/32-.5,0,510.999),v=clamp((z+14336)/32-.5,0,766.999);
 let i=floor(v)*512+floor(u),t=u%1;
 return .5*mix(mix(dem[i],dem[i+1],t),mix(dem[i+512],dem[i+513],t),v%1)
}
function camera(){
 baseY=heightAt(cam[0],cam[1]);
 heading=cam[3]*rad;tilt=cam[4]*rad;sh=sin(heading);ch=cos(heading);st=sin(tilt);ct=cos(tilt);
 reach=max(1800,min(max(23500,cam[2]*2.25),cam[2]*4.8+1580));
}
function project(x,y,z){
 const dx=x-cam[0],dy=y+heightAt(x,z)-baseY-cam[5],dz=z-cam[1],f=sh*dx-ch*dz;
 const d=cam[2]+f*ct-dy*st,k=CH*.5*fov/d;
 return [CW*.5+(dx*ch+dz*sh)*k,CH*.5-(f*st+dy*ct)*k,d]
}
function unproject(u,v){
 const a=(2*u-CW)/(CH*fov),b=(1-2*v/CH)/fov;
 let k=(cam[2]*st+cam[5])/max(.02,st-b*ct),f=k*(ct+b*st)-cam[2]*ct;
 return [cam[0]+ch*a*k+sh*f,cam[1]+sh*a*k-ch*f]
}
const shared=`
precision highp float;
uniform vec3 focus;
uniform vec4 axis;
uniform vec4 lens;
uniform float time,day,reach;
uniform vec3 sunBounds;
uniform sampler2D depthSun;
uniform float sim;
uniform highp sampler2D relief,surfaces;
float groundY(vec2 p){return 127.5*textureLod(relief,(p+vec2(8192.,14336.))/vec2(16384.,24576.),0.).r;}
vec3 elevated(vec3 p){p.y+=groundY(p.xz);return p;}

vec3 sunPoint(vec3 p){
 return vec3((p.xz-sunBounds.xy+vec2(.97,-.575)*p.y)/sunBounds.z+.5,.89-p.y/640.);
}
float sunlight(vec3 p){
 if(day<.005)return 1.;
 vec3 pt=sunPoint(elevated(p));
 float fade=smoothstep(.38,.49,max(abs(pt.x-.5),abs(pt.y-.5)));
 if(fade>=1.)return 1.;
 float shadow=0.,bias=(.045+sunBounds.z*.00062)/640.;
 for(int i=0;i<4;i++){
  vec2 uv=pt.xy+(vec2(float(i%2),float(i/2))-.5)/2048.;
  shadow+=step(texture(depthSun,uv).r+bias,pt.z);
 }
 return 1.-.116*shadow*(1.-fade);
}
#define right axis.xy
#define dir vec2(axis.y,-axis.x)
#define sn axis.z
#define cs axis.w
#define distanceToTarget lens.x
#define fov lens.y
#define aspect lens.z
vec4 absoluteProject(vec3 pos){
 vec3 p=pos-focus;float f=dot(p.xz,dir);
 float w=distanceToTarget+f*cs-p.y*sn;
 return vec4(dot(p.xz,right)*fov/aspect,(p.y*cs+f*sn)*fov,w*1.000026-2.6,w);
}
vec4 project(vec3 pos){return absoluteProject(elevated(pos));}
float hash(vec2 a){
 vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
vec3 haze(float far){return mix(mix(vec3(.103,.146,.209),vec3(.066,.089,.145),far),mix(vec3(.89,.864,.802),vec3(.78,.831,.88),far),day);}
vec3 mist(vec3 col,float d){
 float wide=smoothstep(6000.,15400.,distanceToTarget);float t=smoothstep(.0,reach*1.02,d);
 float fog=1.-exp(-max(0.,d-distanceToTarget*.66)/(3750.+distanceToTarget*.46));
 return mix(col,haze(t),max((.83-.51*wide)*fog,t*t));
}`;
const quadVert=`out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
function program(v,f,common=true){
 const p=gl.createProgram();
 for(let [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  let s=gl.createShader(type);
  gl.shaderSource(s,'#version 300 es\n'+(common?shared:'precision highp float;\n')+'\n'+code);
  gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 let u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let key=gl.getActiveUniform(p,i).name;u[key]=gl.getUniformLocation(p,key)}
 return {p,u}
}
function use({p,u}){
 gl.useProgram(p);
 if(u.focus)gl.uniform3f(u.focus,cam[0],cam[5]+baseY,cam[1]);
 if(u.axis)gl.uniform4f(u.axis,ch,sh,st,ct);
 if(u.lens)gl.uniform4f(u.lens,cam[2],fov,W/H,H);
 if(u.reach)gl.uniform1f(u.reach,reach);
 if(u.day)gl.uniform1f(u.day,day);
 if(u.time)gl.uniform1f(u.time,clock);
 if(u.sunBounds)gl.uniform3fv(u.sunBounds,sunBounds);
 if(u.depthSun)gl.uniform1i(u.depthSun,1);
 if(u.reflected)gl.uniform1i(u.reflected,2);
 if(u.invertY)gl.uniform1f(u.invertY,1);
 if(u.relief)gl.uniform1i(u.relief,3);
 if(u.surfaces)gl.uniform1i(u.surfaces,4);
 if(u.inscription)gl.uniform1i(u.inscription,6);
 if(u.cloth)gl.uniform1i(u.cloth,5);
 if(u.sim)gl.uniform1f(u.sim,simTime);
 return u
}
// Each strip joins the next via a degenerate triangle at the row boundary.
const surfaceShader=`
vec3 detail(vec3 base,float tile,vec2 uv,float d){
 vec2 at=(vec2(mod(tile,4.),floor(tile*.25))+.003+.994*fract(uv))*.25;
 vec2 du=dFdx(uv)*.25,dv=dFdy(uv)*.25;
 vec3 albedo=textureGrad(surfaces,at,du,dv).rgb;
 vec3 bump=textureGrad(surfaces,at+vec2(0,.5),du,dv).rgb*2.-1.;
 float gray=dot(albedo,vec3(.25,.62,.13));
 float avg=tile==0.?.276:tile==1.?.44:tile==2.?.34:tile==3.?.59:tile==4.?.32:tile==5.?.367:.39;
 vec3 grain=(mix(vec3(gray),albedo,.34)/avg)*clamp(1.+dot(bump.xy,vec2(-.55,.48)),.58,1.46);
 return base*mix(vec3(1.),clamp(grain,.32,1.92),.88*(1.-smoothstep(85.,520.,d)));
}`;
const groundP=program(`out vec3 point;uniform bool skyPass;
void main(){
 if(skyPass){point=vec3(0);gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);return;}
 int row=gl_VertexID/1026,t=clamp(gl_VertexID%1026-1,0,1023);
 vec2 xz=(vec2(t/2,row+t%2)+.5)*32.-vec2(8192.,14336.);
 point=elevated(vec3(xz.x,0,xz.y));gl_Position=absoluteProject(point);
}`,surfaceShader+`
in vec3 point;uniform bool skyPass;out vec4 color;uniform sampler2D ground,reflected;
void main(){
 vec2 uv=gl_FragCoord.xy/vec2(aspect*lens.w,lens.w);
 vec2 v=(uv*2.-1.)*vec2(aspect,1.)/fov;
 float down=sn-v.y*cs;
 float d=1./gl_FragCoord.w;
 vec2 p=point.xz;
 if(skyPass||d>=reach*1.03){
  float s=exp(-max(0.,-down)*6.);
  vec3 sky=mix(mix(vec3(.008,.018,.055),vec3(.16,.44,.75),day),haze(1.),s);
  sky+=vec3(.092,.035,.024)*exp(-abs(down)*21.)*(1.-day);
  vec2 cloudUV=(dir+right*v.x)*1.83/(.15+abs(down))+vec2(time*.004,1.8);
  float cloud=noise(cloudUV)*.51+noise(cloudUV*2.25)*.28+noise(cloudUV*5.65)*.14+noise(cloudUV*13.)*.07;
  sky=mix(sky,mix(vec3(.127,.134,.166),vec3(.995,.974,.931),day),smoothstep(.43,.76,cloud)*smoothstep(.0,.19,-down)*.69);
  vec2 cell=vec2(atan(dir.x,dir.y)+v.x,-down)*750.;
  if(down<-.025 && hash(floor(cell))>.998)sky+=.44*(1.-day)*(1.-smoothstep(.05,.46,length(fract(cell)-.5)));
  color=vec4(sky,1);return;
 }
 vec2 mapuv=(p+vec2(8192.,14336.))/vec2(16384.,24576.);
 vec3 g=texture(ground,mapuv).rgb;
 float soft=textureLod(ground,mapuv,2.5).b;
 float veg=g.g;
 vec3 land=mix(mix(vec3(.052,.070,.104),vec3(.026,.118,.103),veg),mix(vec3(.53,.53,.5),vec3(.293,.402,.181),veg),day);
 if(d<520.)land=detail(land,veg>.42?5.:7.,p/5.,d);
 vec3 hill=normalize(cross(dFdx(point),dFdy(point)));
 land*=1.+day*dot(hill.xz,vec2(-.58,.35))*sign(hill.y);
 float grit=hash(floor(p*.7));
 land+=vec3(.018)*(grit-.5)+.02*noise(p*.015);
 vec3 lamps=mix(vec3(1.,.51,.162),vec3(.047,.046,.04),day);
 land+=lamps*(g.b*.61+soft*.42)*mix(.36,1.,smoothstep(400.,1650.,distanceToTarget));
 land*=mix(1.,sunlight(vec3(p.x,0.,p.y)),day);
 land+=veg*(noise(p*.21)-.5)*vec3(.076,.108,.057);
 float w=noise(vec2(dot(p,right)*.056,dot(p,dir)*.48+time*.63));
 float w2=noise(vec2(dot(p,right)*.012+time*.14,dot(p,dir)*.24-time*.34));
 float slope=clamp(down,0.,1.);
 vec3 water=mix(mix(vec3(.068,.139,.226),vec3(.014,.061,.108),slope),mix(vec3(.39,.59,.70),vec3(.085,.286,.37),slope),day);
 water*=mix(vec3(.68,.74,.77),vec3(.49,.627,.64),day)*(.83+.19*w+.13*w2);
 float lights=.0;
 for(int i=0;i<5;i++){
  float j=float(i);
  vec2 o=(dir*(40.+j*j*32.)+right*(w-.5)*(24.+12.*j))/vec2(16384.,24576.);
  lights+=textureLod(ground,mapuv+o,3.+j*.58).b*(1.-j*.115);
 }
 float spark=pow(w*w2,3.)*3.8+pow(w2,3.)*.36;
 water+=mix(vec3(.94,.57,.25),vec3(.29,.43,.58),noise(floor(p*.014)))*lights*(.105+spark*.5)*(1.-day*.9);
 water+=mix(vec3(.068,.124,.215),vec3(.17,.22,.21),day)*pow(w,6.)*.44;
 if(g.r<.82&&distanceToTarget<7000.){
  float wave=(noise(vec2(dot(p,right)*.3,dot(p,dir)*1.46-time*.91))-.5);
  vec2 off=vec2(.008*(w-.5)+wave*.003,(w2-.5)*.041+wave*.028);
  vec4 a=texture(reflected,uv+off),b=texture(reflected,uv+off*1.73);
  vec4 refl=mix(a,b,.41);
  water=mix(water,water*.58+refl.rgb*mix(.9,.51,day),refl.a*(1.-smoothstep(.38,.98,slope))*(1.-smoothstep(4700.,7000.,distanceToTarget)));
  water+=vec3(1.,.865,.675)*day*pow(max(0.,dot(normalize(vec3(dir+right*v.x,down)),normalize(vec3(-.97,.575,1.)))+.14*wave),85.)*.43;
 }
 vec3 col=mix(water,land,smoothstep(.23,.77,g.r));
 float edge=max(abs(p.x)/8192.,abs(p.y+2048.)/12288.);
 col+=vec3(.014,.027,.042)*g.r*smoothstep(6500.,14000.,distanceToTarget)*(1.-day);col=mix(col,haze(.94),smoothstep(.92,1.,edge));
 color=vec4(mist(col,d),1.);
}`);
const cityP=program(`
layout(location=0)in vec3 pos;layout(location=1)in vec2 n;layout(location=2)in vec3 attr;
uniform float invertY;out vec3 P;flat out vec2 N;out vec2 localUV;flat out vec3 K;
void main(){P=pos;N=n;localUV=n;K=attr;gl_Position=absoluteProject(vec3(pos.x,(pos.y+groundY(pos.xz))*invertY,pos.z));}
`,surfaceShader+`
uniform sampler2D inscription,terrainMask;in vec3 P;flat in vec2 N;in vec2 localUV;flat in vec3 K;out vec4 color;
void main(){
 float d=1./gl_FragCoord.w;
 float seed=K.y;float kind=K.x;float h=K.z;
 float light=dot(N,vec2(-.86,.51))*.5+.5;
 bool roof=length(N)<.1;
 vec3 col;
 if(kind<3.5){
  bool glass=kind>1.5;
  vec3 base=mix(vec3(.235,.14,.104),vec3(.486,.397,.306),seed);
  if(kind>.5)base=mix(vec3(.236,.235,.239),vec3(.42,.386,.338),seed);
  if(glass)base=mix(vec3(.058,.147,.197),vec3(.21,.32,.44),seed);
  vec3 dim=vec3(.026,.039,.071)+base*(.105+.25*light);
  if(kind<.5&&seed>.73)base=mix(vec3(.31,.29,.27),vec3(.63,.594,.53),seed);
  float direct=max(0.,light*2.-1.);
  col=mix(dim,base*vec3(.93,1.,1.09)+vec3(.31,.227,.13)*direct+.049,day);
  if(roof){
   vec2 r=fract((P.xz+seed*11.)*.134);
   float plant=step(.72,r.x)*step(.6,r.y)*step(.36,hash(floor((P.xz+seed*11.)*.134)));
   col=mix(vec3(.116,.146,.185),vec3(.61,.615,.624),day)*(.69+.52*seed);
   col+=.037*hash(floor(P.xz*.44));
   if(d<520.)col=detail(col,4.,P.xz/6.,d);col*=1.-.38*plant;
   if(h>148.&&length(r-.5)<.105 && seed>.79)col+=vec3(.47,.035,.004)*smoothstep(.45,.65,sin(time*2.+seed*8.));
  }else{
   float across=dot(P.xz,vec2(N.y,-N.x))+seed*100.;
   float ww=glass?1.76:2.96+seed*.48,fl=glass?3.91:3.22;
   vec2 win=vec2(across/ww,P.y/fl);
   vec2 cut=abs(fract(win)-.5);
   float rnd=hash(floor(win)+seed*318.);
   float near=1.-smoothstep(1480.,4700.,d);
   float fade=1.-smoothstep(4800.,12500.,d);
   float farPane=smoothstep(.61,2.1,max(fwidth(win.x),fwidth(win.y)));

   vec2 bounds=glass?vec2(.451,.411):vec2(.218+seed*.10,.316);
   if(P.y<4.2&&h>8.)bounds=vec2(.437,.414);
   vec2 pane=1.-smoothstep(bounds-.04,bounds+.03,cut);
   float area=pane.x*pane.y;
   float row=hash(vec2(floor(win.y),seed*313.));
   float band=step(.444,cut.y);
   float on=step(.81-.17*row+.072*seed,rnd);
   if(glass)on=step(.92-.47*row,rnd);
   vec3 lamp=mix(vec3(1.,.476,.14),vec3(1.,.842,.59),hash(vec2(seed,floor(win.y))));
   if(seed>.64||glass&&row>.61)lamp=mix(vec3(.42,.69,.98),vec3(.97,.961,.843),row);
   float bright=.46+.72*hash(vec2(floor(win.x),floor(win.y*1.06)));
   if(glass){
    float refl=noise(vec2(across*.038+seed*1.7,P.y*.014));
    col+=vec3(.045,.114,.167)*refl*(.4+day);
    col+=vec3(.078,.104,.124)*smoothstep(45.,344.,P.y);
   }
   vec3 windowColor=col*.42+vec3(.007,.02,.04);
   if(day>0.)windowColor+=day*vec3(.02,.065,.108)*(1.+row);
   vec3 eye=vec3(focus.x-dir.x*distanceToTarget*cs,focus.y+distanceToTarget*sn,focus.z-dir.y*distanceToTarget*cs);
   vec3 V=normalize(eye-elevated(P)),R=reflect(-V,vec3(N.x,0.,N.y));
   float fres=pow(clamp(1.-abs(dot(V.xz,N)),0.,1.),3.);
   float env=noise(vec2(floor((R.x+R.z)*24.)+seed*39.,P.y*.004));
   vec3 skyglint=mix(vec3(.084,.17,.255),vec3(.81,.862,.883),smoothstep(-.28,.34,R.y+P.y*.00086+env*.31-.2));
   float film=step(.45,hash(vec2(floor(win.x*.25),floor(win.y))))*.075;
   windowColor=mix(windowColor,skyglint*(.67+.2*env+film)+vec3(.093,.099,.095)*fres,day*(glass?.86:.5));
   windowColor+=vec3(1.,.9,.74)*day*pow(max(0.,dot(R,normalize(vec3(-.97,1.,.575)))),95.);
   if(glass)col=mix(col,windowColor,.45);
   if(d<550.){
    if(kind<.5&&seed<.73){
     vec2 brick=vec2(across/.27+mod(floor(P.y/.092),2.)*.5,P.y/.092);
     float mortar=smoothstep(.8,1.,max(fract(brick.x),fract(brick.y)));
     col+=(.048*mortar+.054*(hash(floor(brick))-.5))*(1.-smoothstep(56.,225.,d));
    }
    if(!glass){
     float tile=kind<.5&&seed<.73?(seed<.4?2.:3.):4.;
     col=detail(col,tile,vec2(across,-P.y)/(tile==4.?4.5:2.45),d);
     col*=1.-.19*step(.397,cut.x)-.11*step(.43,cut.y);
     if(cut.y>.315&&cut.y<.36&&cut.x<bounds.x+.065)col+=vec3(.111,.105,.092);
    }
    if(P.y<4.1&&h>8.){
     col*=.7;
     if(P.y>3.22&&P.y<3.96)col=mix(vec3(.058,.14,.119),vec3(.203,.078,.049),seed);
     windowColor+=vec3(.45,.291,.125)*(.55+.45*noise(vec2(across*2.,P.y*1.6)))*(1.-.54*day);
    }
   }
   col=mix(col,windowColor,area*near);
   col+=lamp*bright*(area*on*fade*.93+(.04+.16*row)*(1.-near)*.34)*(1.-day*.95);
   col+=lamp*on*area*.24*near*(1.-day);
   col+=lamp*(.055+.12*row)*smoothstep(6000.,14000.,distanceToTarget)*(1.-day);
   if(d<450.){
    float frame=step(cut.x,.016)+step(cut.y,.012);
    col*=1.-.55*min(1.,frame)*area*(1.-smoothstep(140.,390.,d));
    if(h-P.y<.39)col*=.69;
   }
   col*=1.-band*.13*near;
   col+=vec3(.31,.145,.039)*exp(-P.y*.157)*(.44+noise(P.xz*.12))*(1.-day);
   if(P.y<4.2&&h>8.){
    float floorLight=hash(vec2(floor(across*.13),seed));
    float panel=step(.055,fract(across*.785))*step(.175,P.y)*step(P.y,3.14);
    float clutter=noise(vec2(across*3.,P.y*.96))*.55+noise(vec2(across*.5,P.y*8.))*.45;
    vec3 shop=mix(vec3(.19,.147,.105),vec3(1.,.737,.399),floorLight)*(.21+clutter*.8);
    shop+=vec3(.52,.41,.295)*step(2.81,P.y)*step(.51,fract(across*.45));
    shop*=.55+.4*smoothstep(.15,1.95,P.y);
    vec3 outer=mix(vec3(.07,.078,.096),vec3(.32,.281,.23),day);
    col=mix(outer,mix(shop,vec3(.195,.253,.288)*(.79+env),day*.62),panel);
    if(P.y>3.18&&P.y<3.91)col=mix(vec3(.07,.15,.15),vec3(.26,.113,.08),seed)*(.68+day*.58);
   }else{
    vec3 average=mix(dim+lamp*(glass?.192:.085),col*.42+skyglint*.33,day);
    col=mix(col,average,farPane*.7);
    if(!glass&&P.y>4.3&&d<160.)col*=1.-.26*step(.37,cut.y)*step(cut.y,.4);
   }
   if(h-P.y<.48&&h>65.)col+=mix(vec3(.21,.142,.083),vec3(.09,.16,.25),seed)*(1.-day);
  }
  col*=.77+.23*smoothstep(-2.,11.,P.y);
  col+=vec3(.042,.045,.054)*(1.-day)*smoothstep(270.,1360.,d);
 }else if(kind<4.5){
   if(h<.3&&textureLod(terrainMask,(P.xz+vec2(8192.,14336.))/vec2(16384.,24576.),0.).r<.16)discard;
   col=mix(vec3(.079,.086,.105),vec3(.315,.321,.329),day);
   if(d<520.)col=detail(col,0.,P.xz/3.6,d);
   col+=.027*(hash(floor(P.xz*14.))-.5)+.043*(noise(P.xz*.7)-.5);
   col+=vec3(.18,.11,.048)*(1.-day)*noise(P.xz*.087);
   col+=mix(vec3(.8,.38,.10),vec3(.21,.218,.23),day)*(.05+.16*seed);
 }else if(kind<5.5){
   vec2 leaf=localUV+seed*43.;
   float lobes=noise(leaf*4.7)*.21+noise(leaf*14.)*.12;
   float fine=noise(leaf*62.);
   if(length(localUV)>.598+lobes+.19*fine||fine<.11)discard;
   float tone=clamp(.26+.38*localUV.y-.17*localUV.x+.33*fine+lobes,0.,1.);
   col=mix(vec3(.043,.109,.066),vec3(.34,.441,.167),tone)*(.71+seed*.39);
   col*=mix(vec3(.26,.32,.38),vec3(1.),day);
 }else if(kind<6.5){
   col=mix(vec3(.335,.312,.28),vec3(.77,.735,.676),day)*(.56+light*.72);
 }else if(kind<7.5){
   col=mix(vec3(.096,.414,.368),vec3(.23,.655,.511),day)*(.53+light*.8);
 }else if(kind<8.5){
   col=mix(vec3(1.,.63,.255),vec3(1.,.935,.754),seed)*mix(1.,.83,day);
 }else if(kind<9.5){
   col=mix(vec3(.142,.211,.297),vec3(.44,.495,.568),day)*(.85+.32*light);
 }else if(kind<10.5){col=vec3(1.,.048,.021);}
 else if(kind<11.5){col=vec3(.52,.785,1.);}
 else if(kind<12.5){col=vec3(.93,.65,.172);}
 else if(kind<13.5){col=vec3(.85,.88,.93);}
 else if(kind<14.5){col=mix(vec3(.58,.536,.45),vec3(.879,.855,.794),day)*(.85+.13*noise(P.xz*7.));}
 else if(kind<15.5){col=vec3(.045,.048,.058);}
 else if(kind<18.5){
  float t=mod(sim+seed,48.);
  float current=t<18.?18.:t<21.?17.:16.;
  col=kind==current?(kind==16.?vec3(1.,.045,.012):kind==17.?vec3(1.,.65,.012):vec3(.04,1.,.59)):vec3(.1,.09,.09);
 }else if(kind>20.5){
   // Sculpted limestone, carved mouldings and custom landmark finishes.
   vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
   float diffuse=max(0.,dot(normal,normalize(vec3(-.97,1.,.575))));
   float sky=.77+.14*normal.y+.24*diffuse;
   vec2 uv=vec2(length(N)>.1?dot(P.xz,vec2(N.y,-N.x)):P.x,P.y+P.z*step(length(N),.1));
   vec3 marble=vec3(.91,.889,.83)*(.87+.16*seed);
   vec2 arch=mat2(.844,-.536,.536,.844)*(P.xz-vec2(-1444.15,3749.65));
   if(kind==22.)marble*=1.1;
   if(kind==23.)marble*=.71;
   if(kind==29.)marble=vec3(.65,.597,.515);
   if(kind==24.)marble=vec3(.112,.176,.232);
   if(kind==25.)marble=vec3(.752,.397,.219);
   if(kind==27.)marble=vec3(.225,.492,.197)*(.91+step(.5,fract(P.x*.094+P.z*.041))*.12);
   if(kind==28.)marble=vec3(.742,.447,.28);
   if(kind==31.)marble=vec3(.072,.114,.153);
   if(kind==32.)marble=vec3(.11,.22,.343)*(.7+.49*hash(floor(P.xz*1.8)));
   if(kind==33.)marble=vec3(.181,.331,.46);
   if(kind==35.)marble=vec3(.74,.12,.144);
   if(kind==34.)marble=vec3(.78,.746,.61);
   if(d<440.){
    float grain=(noise(uv*1.41+seed)-.5)*.07+(noise(uv*21.)-.5)*.06;
    marble*=1.+grain;
    if(kind==21.||kind==29.||kind==34.){
     vec2 cell=vec2(uv.x/1.42+floor(uv.y/.61)*.5,uv.y/.61);
     marble*=.982+.047*hash(floor(cell));
     float gap=min(fract(cell.x),fract(cell.y));
     marble*=1.-.129*(1.-smoothstep(.002,.018,gap))*(1.-smoothstep(34.,110.,d));
    }
    if(kind==30.){
     vec2 cell=abs(fract(vec2(atan(P.y-9.754,arch.x)*9.55,arch.y*2.08))-.5);
     float edge=max(cell.x,cell.y);
     marble*=.54+.52*smoothstep(.24,.36,edge)+.13*step(.388,edge);
    }
   }
   float night=.36+seed*.21+.18*normal.y;
   if(abs(arch.x)<10.&&abs(arch.y)<4.5&&P.y<23.){
    night+=.42*exp(-abs(P.y-9.7)*1.86)+.34*exp(-abs(P.y-18.84)*1.8);
    night+=.19*(1.-smoothstep(.3,3.8,abs(abs(arch.x)-6.8)));
    if(kind==30.)night=1.1;
    if(kind==21.&&P.y>19.54&&P.y<21.55&&abs(arch.x)<4.95&&arch.y>3.29){
     vec2 letters=vec2(arch.x/9.9+.5,(21.55-P.y)/2.01);
     marble*=texture(inscription,letters).r;
    }
   }
   col=marble*mix(vec3(1.,.91,.727)*night,vec3(.999,1.,1.031)*sky,day);
   if(kind==26.){
    float water=noise(P.xz*1.8+vec2(time*.58,-time*.26));
    col=mix(vec3(.046,.147,.172),vec3(.22,.476,.535),day)*(.79+.57*water);
    if(P.y>.73)col+=vec3(.51,.57,.6)*(.42+water);
   }
   if(kind==33.)col+=vec3(.33,.24,.12)*(1.-day);
 }else if(kind>19.5){col=mix(vec3(.085,.068,.052),vec3(.263,.211,.17),day);}
 else{
  col=mix(vec3(.225,.203,.186),vec3(.616,.589,.543),day);
  if(d<520.)col=detail(col,1.,P.xz/3.,d);
  col*=.93+.07*noise(P.xz*5.);
  if(min(fract(P.x*.55),fract(P.z*.55))<.021)col*=.73;
 }
 if(kind<7.5||kind==9.||kind==14.||kind>=19.)col*=mix(vec3(1.),vec3(.89,.958,1.)*sunlight(P)+.048,day);
 color=vec4(mist(col,d),1.);
}`);
const postP=program(quadVert,`
in vec2 uv;out vec4 color;uniform sampler2D scene;
void main(){
 vec3 c=textureLod(scene,uv,0.).rgb;
 vec3 a=textureLod(scene,uv,1.8).rgb;
 vec3 b=textureLod(scene,uv,3.6).rgb;
 vec3 glow=max(vec3(0.),a-.22)*.47+max(vec3(0.),b-.128)*.52;
 float aerial=smoothstep(200.,1800.,distanceToTarget);
 c=mix(c,a,.185*aerial+.058);
 c+=(glow+max(vec3(0.),a-.104)*.28*aerial)*(1.-day*.96);
 c=mix(c,1.11*c-.027, .65);
 c*=1.-.285*dot(uv-.5,uv-.5);
 c+=(hash(gl_FragCoord.xy)*.012-.006);
 color=vec4(c,1.);
}`);
function texture(){
 let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 return t
}
const groundTexture=texture(),screenTexture=texture(),fb=gl.createFramebuffer(),depthBuffer=gl.createRenderbuffer();
function resize(){
 CW=innerWidth;CH=innerHeight;px=min(devicePixelRatio||1,2,sqrt(1920000/(CW*CH)));
 W=cvs.width=round(CW*px);H=cvs.height=round(CH*px);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindTexture(gl.TEXTURE_2D,screenTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,screenTexture,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unable to allocate the city framebuffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
}
function render(){
 camera();prepareTiles();gl.bindTexture(gl.TEXTURE_2D,groundTexture);passes();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
 gl.bindTexture(gl.TEXTURE_2D,groundTexture);const groundU=use(groundP);gl.uniform1i(groundU.skyPass,1);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.uniform1i(groundU.skyPass,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,1026*767);
 gl.enable(gl.DEPTH_TEST);use(cityP);drawTiles();drawMesh(heroes);drawTraffic();drawLife();
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.bindTexture(gl.TEXTURE_2D,screenTexture);gl.generateMipmap(gl.TEXTURE_2D);
 use(postP);gl.drawArrays(gl.TRIANGLES,0,3);
}
