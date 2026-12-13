// Exercise production camera and event handlers using a minimal input surface.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
const load=id=>fs.readFileSync('src/'+id+'.js','utf8');
const events=()=>({dataset:{},classList:{contains:()=>false},hidden:true,addEventListener(k,fn){this[k]=fn},setAttribute(k,v){this[k]=v},setPointerCapture(){}});
const window=events(),document={...events(),body:events()},nodes={};
const $=s=>nodes[s]??=events();
const app=load('app'),render=load('render');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
vm.runInNewContext([
 section(render,'const {cos','const shared='),
 section(app,'const shots=','const ctx='),
 section(app,'function caption','function toggleTour'),
 section(app,'function zoom','function focusPlace'),
 load('controls'),section(app,'installCityControls();','function size()'),
 `
 CW=1280;CH=720;overviewPose=[0,0,28000];
 function initial(){cam=shots[6][2].slice();goal=cam.slice();camera();flight=null;auto=false}
 const openMetro=0,streetView=0,areaGuide=0,cycleSpeed=0,toggleTour=0,toggleOrbit=0,toggleDay=0,clean=0,goFull=0;function setPlay(){}function closePopups(){}function inspectAt(){inspections++}
 let inspections=0;
 const pointer=(type,x,y,id=1,button=0,mods={})=>cvs['onpointer'+type]({pointerId:id,clientX:x,clientY:y,button,...mods});
 const drag=(dx,dy,btn=0,mods={})=>{
  pointer('down',100,100,1,btn,mods);pointer('move',100+dx,100+dy);pointer('up',100+dx,100+dy)
 };
 const wheel=(deltaX,deltaY,ctrlKey=false)=>cvs.wheel({deltaX,deltaY,clientX:640,clientY:360,ctrlKey,preventDefault(){}});
 const key=(key,shiftKey=false)=>window.keydown({key,shiftKey,target:cvs,preventDefault(){}});
 initial();
 for(let [name,_,p] of shots){
  cam=p.slice();goal=p.slice();camera();
  drag(150,0);assert(goal[3]<p[3],name);assert.deepEqual(goal.slice(0,3),p.slice(0,3));
  drag(-150,0);assert(abs(goal[3]-p[3])<1e-7);assert.equal(goal[4],p[4]);
  zoom(.8);assert.equal(goal[0],p[0],name);assert.equal(goal[1],p[1],name);
  assert(goal[2]<p[2]);assert(goal.every(Number.isFinite))
 }
 initial();drag(0,500);assert.equal(goal[4],89);drag(0,-500);assert.equal(goal[4],2);
 initial();$('#panMode').onclick();drag(90,15);assert.notEqual(goal[0],cam[0]);assert.equal(goal[3],cam[3]);
 drag(50,0,2);assert.notEqual(goal[3],cam[3]);let a=goal[3];drag(-50,0,0,{shiftKey:true});assert(goal[3]>a);
 $('#rotateMode').onclick();initial();drag(112,0,0,{altKey:true});assert.equal(goal[3],cam[3]);assert.notEqual(goal[0],cam[0]);
 initial();wheel(115,2);assert(goal[3]<cam[3]);assert.equal(goal[2],cam[2]);wheel(0,-20,true);assert(goal[2]<cam[2]);assert.equal(goal[1],cam[1]);
 initial();key('q');assert.equal(goal[3],cam[3]-15);key('e');assert.equal(goal[3],cam[3]);key('ArrowUp',true);assert(goal[4]>cam[4]);
 initial();pointer('down',30,100);pointer('down',130,100,2);pointer('move',150,132,2);
 assert(goal[2]<cam[2]);assert(goal[3]<cam[3]);assert(goal[4]>cam[4]);pointer('up',150,132,2);pointer('up',30,100);assert.equal(inspections,0);
 initial();pointer('down',100,100);pointer('move',0,101,2);
 pointer('down',0,101,2);pointer('move',0,99,2);assert(abs(goal[3]-cam[3])<2);window.blur();assert.equal(fingers.size,0);
 pointer('down',20,20);cvs.onlostpointercapture({pointerId:1});pointer('up',24,24);assert.equal(inspections,0);
 pointer('down',20,20);pointer('up',21,21);assert.equal(inspections,1);
 initial();auto=true;flight={};pointer('down',20,20);pointer('up',120,20);assert(!auto&&!flight);assert(goal[3]!==cam[3]);
 console.log('Pass:',shots.length,'view pivots, rotate, pan, tilt limits, mouse, trackpad, pinch, twist, keyboard, lost capture and interrupted flight.');
 `
].join('\n'),{fmt:String,assert,console,window,document,$,cvs:$('#view'),performance,sheet:$('#sheet'),finder:$('#finder')});
