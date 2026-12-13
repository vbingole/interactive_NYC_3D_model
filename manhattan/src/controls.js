// The camera orbits a fixed point. Drag mode applies to primary mouse, pen
// and one-finger gestures. Capture a mode once so releasing Shift mid-drag
// cannot change the gesture into a pan.
const fingers=new Map();
let dragMode='rotate',lastInput=-Infinity;
function turn(yaw,pitch=0){
 goal[3]+=yaw;goal[4]=clamp(goal[4]+pitch,2,89);
 lastInput=performance.now();dirty=true
}
function dragAs(mode){
 dragMode=mode;
 $('#rotateMode').setAttribute('aria-pressed',mode==='rotate');
 $('#panMode').setAttribute('aria-pressed',mode==='pan');
 cvs.dataset.mode=mode
}
function installCityControls(){
 let start=null,dragging=false,action,webGesture=null;
 const point=e=>[e.clientX,e.clientY];
 function pair(){
  const [[x,y],[u,v]]=[...fingers.values()];
  return [(x+u)/2,(y+v)/2,hypot(u-x,v-y),atan2(v-y,u-x)]
 }
 function cancel(){
  fingers.clear();start=null;webGesture=null;dragging=false
 }
 function lost(e){
  if(fingers.delete(e.pointerId))start=null
 }
 $('#rotateMode').onclick=()=>{stop();closePopups();dragAs('rotate')};
 $('#panMode').onclick=()=>{stop();closePopups();dragAs('pan')};
 dragAs('rotate');
 cvs.oncontextmenu=e=>e.preventDefault();
 cvs.onpointerdown=e=>{
  if(!cam||fingers.size>=2||e.button>2)return;
  stop();closePopups();
  cvs.setPointerCapture(e.pointerId);fingers.set(e.pointerId,point(e));
  if(fingers.size===2){start=null;dragging=true;return}
  start=[...point(e),e.button];dragging=false;
  action=e.button===2||e.shiftKey||e.ctrlKey?'rotate':e.button===1||e.altKey?'pan':dragMode
 };
 cvs.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const [a,b]=fingers.get(e.pointerId),dx=e.clientX-a,dy=e.clientY-b;
  if(!dx&&!dy)return;
  if(!dragging&&hypot(dx,dy)<4)return;
  const old=fingers.size===2?pair():null;
  dragging=true;start=null;lastInput=performance.now();
  fingers.set(e.pointerId,point(e));
  if(old){
   const g=pair(),angle=g[3]-old[3];
   if(min(old[2],g[2])>10){
    zoom(old[2]/g[2]);
    turn(-atan2(sin(angle),cos(angle))/rad,(g[1]-old[1])*.22)
   }
  }else if(action==='rotate')turn(-dx*clamp(340/CW,.24,.5),dy*.24);
  else pan(dx,dy)
 };
 cvs.onpointerup=e=>{
  if(!fingers.has(e.pointerId))return;
  // Some trackpads coalesce the final movement into pointerup.
  cvs.onpointermove(e);fingers.delete(e.pointerId);
  const click=start&&start[2]===0&&!dragging;
  start=null;
  if(!click||document.body.classList.contains('clean'))return;
  const hit=labels.find(([x,y,w,h])=>abs(e.clientX-x)<=w/2&&abs(e.clientY-y)<=h/2);
  if(hit&&hit[4])hit[4].site?inspectSign(hit[4].site):focusPlace(hit[4]);
  else if(!flight)inspectAt(e.clientX,e.clientY)
 };
 cvs.onpointercancel=lost;cvs.onlostpointercapture=lost;
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',cancel);
 cvs.ondblclick=e=>{if(!dragging){closePopups();zoom(.53,e.clientX,e.clientY)}};
 // Mac trackpads deliver two-finger swipes as wheel events, not touches.
 // Use the dominant axis, keeping diagonal swipes from also changing scale.
 cvs.addEventListener('wheel',e=>{
  if(!cam)return;
  e.preventDefault();
  if(webGesture)return;
  stop();if(!sheet.hidden||finder.classList.contains('open'))closePopups();
  const units=e.deltaMode===1?18:e.deltaMode===2?CH:1;
  const dx=e.deltaX*units,dy=e.deltaY*units;
  if(!e.ctrlKey&&(abs(dx)>abs(dy)||e.shiftKey)){
   const delta=abs(dx)>abs(dy)?dx:dy;
   if(dragMode==='pan'&&!e.shiftKey)pan(-delta,0);
   else turn(-delta*.21);
  }else if(dy)zoom(exp(clamp(dy*(e.ctrlKey?.009:.00165),-.6,.6)),e.clientX,e.clientY)
 },{passive:false});
 // Safari has separate trackpad pinch and rotation events.
 cvs.addEventListener('gesturestart',e=>{
  if(!cam||fingers.size>1)return;
  e.preventDefault();stop();webGesture=[e.scale||1,e.rotation||0]
 });
 cvs.addEventListener('gesturechange',e=>{
  if(!webGesture||fingers.size>1)return;
  e.preventDefault();const scale=e.scale||1,angle=e.rotation||0;
  zoom(webGesture[0]/scale);turn(webGesture[1]-angle);webGesture=[scale,angle]
 });
 cvs.addEventListener('gestureend',()=>{webGesture=null})
}
