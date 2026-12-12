const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('nav button')];
// Locally synthesized soundscape. All sources follow the scene clock and camera.
let mix=null,enabled=false;
function soundscape(){
 const ctx=new (window.AudioContext||window.webkitAudioContext)();
 let output=ctx.createGain();output.gain.value=0;output.connect(ctx.destination);
 const noise=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate),y=noise.getChannelData(0);
 for(let i=0;i<y.length;i++)y[i]=2*Math.random()-1;
 function layer(f,q,level,kind='noise'){
  let amp=ctx.createGain(),source;
  amp.gain.value=level; amp.connect(output);
  if(kind==='noise'){
   source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q;
   source.connect(filter);filter.connect(amp);
   source.start(0,Math.random()*2)
  }else{
   source=ctx.createOscillator();source.frequency.value=f;source.type=kind;
   source.connect(amp);source.start()
  }
  return {amp:amp.gain,hz:source.frequency}
 }
 const wheels=layer(139,.87,0),hiss=layer(1330,.88,0),track=layer(387,3.1,0),street=layer(537,.5,0),rubber=layer(2060,.84,0),whine=layer(150,0,0,'sine');
 const motors=[layer(62,0,.011,'sine'),layer(118,0,.005,'sine')];
 layer(104,.68,.16);layer(1230,1.1,.016);
 let prev=time;
 function bell(hz,vol,dur,when=0,type='sine'){
  const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=hz;o.type=type;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.014);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(output);o.start(t);o.stop(t+dur+.05)
 }
 function target(param,v,s=.092){param.setTargetAtTime(v,ctx.currentTime,s)}
 function update(){
  let on=enabled&&!paused&&!document.hidden;
  target(output.gain,on?.43:0,.048);
  if(!on){prev=time;return}
  let [x,d]=trainPos(time),elapsed=cycle(time+6,31)-10;
  let speed=max(0,-elapsed*.98,(elapsed-9)*1.06);
  let focus=touring?(cam[1]<-1?2:cam[5]<65?1:0):view;
  let amp=(focus===2?1.2:focus===0?.77:.42)*clamp(min(1,(x+45)/24,(84-x)/28),0,1);
  let cars=traffic(time),near=cars.reduce((acc,[u,v])=>acc+1/(1+((u-cam[0])**2+(v-7)**2)*.026),0);
  let road=(focus===1?1.17:focus===2?.19:.76);
  target(street.amp,road*(.047+.021*min(3,near)));
  target(rubber.amp,road*(.012+.016*min(3,near)));
  target(motors[0].hz,63+near*5,.28);target(motors[1].hz,120+near*7,.24);
  target(wheels.amp,amp*min(1,speed*.19)*.72);
  target(track.amp,amp*min(1,speed*.24)*(.105+.23*Math.pow(abs(S(x*1.18)),12)),.026);
  target(whine.hz,147+speed*46,.067);target(whine.amp,amp*min(1,speed*.41)*.016);
  target(hiss.amp,amp*(elapsed>-.48&&elapsed<.34||d>0&&d<1?.088:.008),.11);
  function passed(period,at){return time-prev<.4&&F((time-at)/period)>F((prev-at)/period)}
  if(passed(31,10.92)){
   bell(988,.104*amp,.94);bell(1976,.015*amp,.55);bell(784,.103*amp,1.06,.31);bell(1568,.015*amp,.44,.31)
  }
  if(passed(29,24.1))for(let f of [392,494]){bell(f,road*.031,.52,0,'triangle');bell(f,road*.017,.34,.33,'triangle')}
  prev=time
 }
 return {ctx,update}
}
async function toggleSound(){
 let el=$('#audio');
 try {
  mix??=soundscape();enabled=!enabled;
  if(enabled)await mix.ctx.resume();
  mix.update();el.setAttribute('aria-pressed',String(enabled));
  el.title=enabled?'Mute city sounds (M)':'Play city sounds (M)';
  el.setAttribute('aria-label',el.title);
  el.querySelector('path:last-child').setAttribute('d',enabled?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
 }catch{enabled=false;el.title='Audio unavailable';el.disabled=true}
}
$('#audio').onclick=toggleSound;
document.addEventListener('visibilitychange',()=>mix?.update());

let touring=false,tourTime=0;
const keys=[
 [0,0,3.55,0,.68,.315,140],
 [1.9,0,3.8,0,.53,.339,133],
 [4.8,-4.7,13.8,-3.6,.247,.284,68],
 [6.7,-8.45,7.84,-1,.105,.161,49],
 [8.6,-8.7,3.73,1.5,.132,.119,35.3],
 [10.2,-6.4,2.31,6.4,.24,.089,27.8],
 [11.45,-3.6,.95,10.6,.342,.043,30.4],
 [13.45,6.1,-4.83,12.6,.455,.012,26.2],
 [15.3,12.2,-4.95,12.6,.351,.016,22.1],
 [17.9,14.05,-4.81,12,.08,.026,21.7],
 [19.9,10.3,-4.56,11.7,-.112,.027,25.8],
 [21.8,2.9,-4.38,11.8,-.251,.061,40.4],
 [23.5,-1,-3.32,10.4,-.112,.126,61],
 [26.5,0,3.53,0,.39,.317,134],
 [28.5,0,3.55,0,.573,.32,136]
];
const ease=x=>clamp(x,0,1)**2*(3-2*clamp(x,0,1));
function shot(t){
 time=t+.48+2.45*ease((t-20.3)/3.12);
 let i=keys.findIndex(q=>q[0]>t)-1;
 if(i<0)i=keys.length-2;
 const a=keys[max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[min(i+2,keys.length-1)],h=c[0]-b[0],u=(t-b[0])/h;
 cam=b.slice(1).map((v,k)=>{
  let j=k+1;
  const left=h*(c[j]-a[j])/(c[0]-a[0]),right=h*(d[j]-b[j])/(d[0]-b[0]);
  return v+(c[j]-v)*(3-2*u)*u*u+left*u*(1-u)**2+right*u*u*(u-1)
 })
}

function showTour(on){
 touring=on;
 const b=$('#tour');
 document.body.classList.toggle('touring',on);
 b.setAttribute('aria-pressed',on);
 b.querySelector('span').textContent=on?'End tour':'Play tour';
 b.title=on?'End tour and explore (T)':'Play the 28-second camera tour (T)';
 b.querySelector('path').setAttribute('d',on?'M3 3H13V13H3Z':'M3 2L14 8L3 14Z');
}
function endTour(){
 if(!touring)return;
 showTour(false);
 const n=tourTime<5.8||tourTime>24.8?0:tourTime<12?1:2;
 const factor=max(1,1.22*Q/W)/max(1,(n===0?1.22:1.06)*Q/W);
 cam[5]*=factor;view=n;goal=cam.slice();
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===view))
}
function startTour(){
 if(touring){endTour();return}
 if(paused)play();
 toggleOrbit(false);document.body.classList.remove('hidden');
 tourTime=0;showTour(true);view=0;
 shot(0);goal=cam.slice();then=0;
}
$('#tour').onclick=startTour;
function advanceTour(dt){
 if(!touring)return;
 tourTime=min(28.5,tourTime+dt);
 shot(tourTime);
 goal=cam.slice();
 if(tourTime>=28.5)endTour()
}
function toggleOrbit(v){endTour();orbit=v;$('#orbit').setAttribute('aria-pressed',v)}
function select(n){
 toggleOrbit(false);view=n;goal=presets[n].slice();
 cam[3]=goal[3]+cycle(cam[3]-goal[3]+PI,TAU)-PI;
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',n===i))
}
tabs.forEach((b,i)=>b.onclick=()=>select(i));
function play(){
 paused=!paused;
 let b=$('#pause'),title=paused?'Play motion':'Pause motion';
 b.title=title+' (Space)';b.setAttribute('aria-label',title);
 b.querySelector('path').setAttribute('d',paused?'M7 5l11 7-11 7Z':'M8 5v14M16 5v14')
}
function hide(){document.body.classList.toggle('hidden')}
function zoom(factor){endTour();goal[5]=clamp(goal[5]*factor,8,255)}
function drag(dx,dy,pan){
 toggleOrbit(false);
 let a=goal[3],b=goal[4];
 if(pan){
  let k=goal[5]*max(1,(view===0?1.22:1.06)*Q/W)/(innerHeight*2.13);
  goal[0]=clamp(goal[0]-k*(dx*C(a)+dy*S(a)*S(b)),-27,27);
  goal[2]=clamp(goal[2]+k*(dx*S(a)-dy*C(a)*S(b)),-15,15);
  goal[1]=clamp(goal[1]+k*dy*C(b),-8,24)
 }else{
  goal[3]-=dx*.006;
  goal[4]=clamp(goal[4]+dy*.005,-.25,1.49)
 }
}
const points=new Map;
function pinch(){
 let [a,b]=points.values();return [H(a.x-b.x,a.y-b.y),(a.x+b.x)/2,(a.y+b.y)/2]
}
canvas.onpointerdown=e=>{
 endTour();canvas.setPointerCapture(e.pointerId);
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
};
canvas.onpointermove=e=>{
 let a=points.get(e.pointerId);if(!a)return;
 let p=points.size===2?pinch():null;
 let dx=e.clientX-a.x,dy=e.clientY-a.y;
 a.x=e.clientX;a.y=e.clientY;
 if(p){
  let [d,x,y]=pinch();if(d>1&&p[0]>1)zoom(p[0]/d);
  drag(x-p[1],y-p[2],true)
 }else if(points.size===1)drag(dx,dy,e.shiftKey||e.buttons===2||e.buttons===4)
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.ondblclick=e=>select(view);
canvas.addEventListener('wheel',e=>{
 e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?17:1)*(e.ctrlKey?.009:.00155),-.36,.36)))
},{passive:false});
$('#pause').onclick=play;$('#orbit').onclick=()=>toggleOrbit(!orbit);
$('#in').onclick=()=>zoom(.78);$('#out').onclick=()=>zoom(1/.78);$('#reset').onclick=()=>select(view);
$('#clean').onclick=$('#restore').onclick=hide;
async function fullscreen(){
 if(!document.fullscreenEnabled)return;
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{ $('#full').style.display='none' }
}
if(!document.fullscreenEnabled)$('#full').style.display='none';
$('#full').onclick=fullscreen;
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(k===' '&&e.target.tagName==='BUTTON')return;
 if(k===' '){e.preventDefault();if(!e.repeat)play()}
 if(k==='h')hide();
 if(k==='m'&&!e.repeat)toggleSound();
 if(k==='a')toggleOrbit(!orbit);
 if(k==='f')fullscreen();
 if(k==='r')select(view);
 if(k==='t'&&!e.repeat)startTour();
 if(k==='escape'){endTour();document.body.classList.remove('hidden')}
 if(['1','2','3'].includes(k))select(Number(k)-1);
 if(k==='='||k==='+')zoom(.9);
 if(k==='-')zoom(1/.9);
 if(k.startsWith('arrow')){
  e.preventDefault();drag(k==='arrowleft'?12:k==='arrowright'?-12:0,k==='arrowup'?12:k==='arrowdown'?-12:0,e.shiftKey)
 }
});
window.addEventListener('resize',()=>{resize();render()});
document.addEventListener('visibilitychange',()=>then=0);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();report(Error('Graphics paused. Restoring the scene…'))});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
let timing=0,samples=0;
function tick(now){
 let elapsed=then?min(.18,(now-then)*.001):0;then=now;
 if(!paused){if(touring)advanceTour(elapsed);else time+=elapsed;timing+=elapsed;samples++;
  if(samples>=80){if(timing>3.2&&W*Q>990000){pixelBudget=max(900000,W*Q*.67);resize()}samples=0;timing=0}
 }
 if(orbit)goal[3]+=elapsed*.087;
 let moving=false;
 cam=cam.map((v,i)=>{
  let gap=goal[i]-v;
  if(abs(gap)<.00002)return goal[i];
  moving=true;
  return v+gap*(1-Math.exp(-elapsed*(points.size?26:9)))
 });
 if(!paused||moving||orbit)render();
 if(mix&&(enabled||paused))mix.update();
 requestAnimationFrame(tick)
}
init().catch(report)
