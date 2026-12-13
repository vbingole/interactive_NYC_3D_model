const icons={
 search:'<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 overview:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M8 12l4-4 4 4-4 4Z"/>',
 reset:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
 play:'<path d="M6 3.5 20 12 6 20.5Z"/>',pause:'<path d="M5 4h4v16H5zM15 4h4v16h-4z"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
 layers:'<path d="m3 7 9-5 9 5-9 5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M20.5 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 10.5 11Z"/>',
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-30 12 12)"/><path d="m15 3 4 .4-1 4"/><circle cx="12" cy="12" r="1.2"/>',
 show:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 hide:'<path d="M3 3l18 18M6 7a22 22 0 0 0-4 5s4 7 10 7c1.8 0 3.3-.5 4.7-1.2M10 5.2a9 9 0 0 1 2-.2c6 0 10 7 10 7s-.7 1.4-2.6 3.1M10 10a3 3 0 0 0 4 4"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6q-1.5.7-1.5 2.3m0 2.9v.2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
 road:'<path d="M9 3 4 21M15 3l5 18M12 5v3m0 4v2m0 4v3"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>{
 el.innerHTML=icon(el.dataset.icon);if(el.title)el.setAttribute('aria-label',el.title);
 if(el.tagName==='I')el.style.display='contents'
});
const shots=[
 ['Lower Manhattan','New York Harbor',[-2618,5960,2150,33,13,130]],
 ['Statue of Liberty','Liberty Island',[-5449,8412,228,-34,18,46]],
 ['Brooklyn Bridge','East River',[-1401,6575,1190,-53,25,48]],
 ['One World Trade Center','Financial District',[-2802,5774,1110,71,23,238]],
 ['Spring Street','SoHo',[-1451,4742,590,24,41,20]],
 ['Washington Square Park','Greenwich Village',[-1467,3785,186,33,45,3]],
 ['Washington Square Arch','Fifth Avenue · Greenwich Village',[-1444.15,3749.65,39,32.6,3,10.1]],
 ['Empire State Building','Midtown South',[-478,1838,1100,23,24,218]],
 ['Hudson Yards','West Side',[-1704,1264,1370,81,22,157]],
 ['Times Square','Theater District',[-507,860,670,28,44,53]],
 ['Chrysler Building','Midtown East',[393,1485,870,-47,30,143]],
 ['Central Park','Upper Manhattan',[1215,-1932,4540,206,43,80]],
 ['The Met','Museum Mile',[1400,-1599,657,-62,42,23]],
 ['Harlem','Uptown',[2916,-4759,2000,18,37,35]],
 ['Yankee Stadium','The Bronx',[4527,-7178,453,64,58,6]],
 ['George Washington Bridge','Hudson River',[2261,-9644,2430,144,24,85]],
 ['Inwood Hill Park','Northern Manhattan',[4615,-11911,2290,205,38,12]],
 ['Long Island City','Queens',[2470,2140,2410,-75,23,80]],
 ['DUMBO','Brooklyn',[-853,6896,1400,-62,24,57]],
 ['Jersey City','Hudson waterfront',[-4800,4910,2850,82,23,100]],
 ['Spring & Lafayette','Street view · SoHo',[-1445.5,4742,28,16,16,1.45]],
 ['East River skyline','Brooklyn waterfront',[-2450,6210,2610,-59,9,114]],
 ['Midtown skyline','Empire State Building',[-486,1851,1880,25,12,191]],
 ['Guggenheim Museum','Museum Mile',[1774,-1988,82,117,21,12]],
 ['Flatiron Building','Madison Square',[-813,2651,153,198,18,39]],
 ['Grand Central Terminal','East 42nd Street',[205.5,1417,174,28,32,19]],
 ['Saint Patrick’s Cathedral','Fifth Avenue',[285,700,184,85,32,41]],
 ['The Oculus','World Trade Center',[-2653.3,5936.5,186,130,46,15]],
 ['9/11 Memorial','World Trade Center',[-2798,5932,318,28,63,1]],
 ['Vessel','Hudson Yards',[-1871,1243,94,45,46,21]],
 ['Manhattan Bridge Arch','Canal Street',[-1276.5,5520.5,79,157,16,7]],
 ['Seaman-Drake Arch','Inwood',[5453.9,-11720.4,52,314,46,6.6]],
 ['Brooklyn Bridge arches','East River',[-1548.25,6411,101,136.31,6,57]],
 ['Manhattan Island','New York City',[765,-1780,17300,-34,54,40]]
];
const pins=[
 ['Washington Square Arch',-1444.15,3749.65,22.4],['Vessel',-1871,1243,46],
 ['Saint Patrick’s Cathedral',313,712,101],['The Oculus',-2653,5936.5,47],
 ['One World Trade Center',-2802,5774,541],['Brooklyn Bridge',-1381,6586,70],['Empire State Building',-478,1838,443],
 ['Central Park',1224,-1946,28],['Statue of Liberty',-5449,8412,93],['The Battery',-3021,6906,16],
 ['Chrysler Building',393,1485,319],['Manhattan Bridge',-888,6432,92],['Williamsburg Bridge',596,5682,104],
 ['The Met',1400,-1599,32],['Times Square',-507,860,126],['SoHo',-1583,4677,49],['Hudson Yards',-1736,1227,395],
 ['George Washington Bridge',2261,-9644,185],['Washington Square Park',-1486,3788,18],['Harlem',2916,-4759,18],
 ['Yankee Stadium',4518,-7176,60],['The Cloisters',4060,-11090,44],['Inwood',4750,-11361,52],
 ['Queensboro Bridge',2422,1056,95],['Guggenheim Museum',1783,-1998,24],['One Vanderbilt',124,1335,427],
 ['Flatiron Building',-818,2661,86],['Central Park Tower',-83,-157,472],['9/11 Memorial',-2798,5932,19],
 ['Roosevelt Island',2467,413,22],['Ellis Island',-4982,7339,30],['Brooklyn Heights',-1238,7676,54],
 ['Long Island City',2660,2162,190],['Jersey City',-5040,4915,159],['The Bronx',5360,-6460,79],
 ['MoMA',207,376,36],['American Museum of Natural History',488,-1787,48],['Grand Central Terminal',230,1372,50]
];
let index=0,frameTime=0,tour=null,auto=false,flight=null,active=null,selectedRoad=null,customLabel='',dirty=true,lightTarget=0;
let layers={landmarks:true,museums:false,streets:true,signals:false,signs:false,traffic:true,people:true},labels=[],searchRows=[],results=[],cursor=0;
const ctx=$('#overlay').getContext('2d'),sheet=$('#sheet'),finder=$('#finder'),search=$('#search');
const fmt=n=>String(n).padStart(2,'0');
function setPlay(){
 $('#play').innerHTML=icon(tour?'pause':'play')+(tour?'Pause tour':'Play tour');
 $('#orbit').setAttribute('aria-pressed',auto);$('#progress').hidden=!tour
}
function caption(name,category){
 $('#place').textContent=name;$('#eyebrow').textContent=category;
 $('#counter').textContent=fmt(index+1)+' / '+fmt(shots.length);
 $('#enter').hidden=!['Spring Street','SoHo'].includes(name);
 $('#archView').hidden=!['Washington Square Park','Washington Square Arch'].includes(name);
 $('#archView').textContent=name==='Washington Square Arch'?'Other side':'View arch';dirty=true
}
function stop(){
 if(tour||auto){auto=false;tour=null;setPlay()}
 if(flight){flight=null;goal=[...cam]}
}
function clearPick(){active=selectedRoad=null;customLabel='';dirty=true}
function updated(){
 if($('#place').textContent==='Free view')return;
 clearPick();caption('Free view','New York City')
}
function fly(p,duration=1950){
 let delta=(p[3]-cam[3])%360;
 p=p.slice();p[3]=cam[3]+(delta+540)%360-180;
 let dist=hypot(p[0]-cam[0],p[1]-cam[1]);
 flight={from:cam.slice(),to:p,lift:min(7300,dist*.61),start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration};
 goal=p.slice()
}
function showShot(n,manual=true,immediate=false){
 if(manual)stop();clearPick();closePopups();index=(n+shots.length)%shots.length;
 let v=targetShot(index);caption(...shots[index]);
 if(immediate){cam=v;goal=v.slice();camera()}else fly(v,manual?1860:4200)
}
function toggleTour(){
 if(tour){stop();return}
 stop();closePopups();clearPick();
 if(index===shots.length-1)index=0;
 showShot(index,false);tour={start:performance.now(),age:0};setPlay()
}
function toggleOrbit(){let wanted=!auto;stop();auto=wanted;setPlay()}
function toggleDay(){
 lightTarget=1-lightTarget;$('#light').innerHTML=icon(lightTarget?'moon':'sun');
 $('#light').title=lightTarget?'Switch to night (D)':'Switch to daylight (D)';$('#light').setAttribute('aria-label',$('#light').title);
 $('#edition').textContent=lightTarget?'Daylight':'After Dark'
}
function clean(){closePopups();document.body.classList.toggle('clean');dirty=true}
function goFull(){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>clean());else clean()}
function zoom(ratio,u=CW/2,v=CH/2){
 stop();let old=goal[2];goal[2]=clamp(old*ratio,8,max(27500,overviewPose[2]));
 // Intersect the cursor ray with the plane through the focus, not the
 // ground below it. At shallow angles keep the landmark centred.
 const a=(2*u-CW)/(CH*fov),b=(CH-2*v)/(CH*fov),den=st-b*ct;
 const weight=smooth(clamp((den-.12)/.36,0,1))*smooth(clamp((st-.13)/.31,0,1));
 const scale=(old-goal[2])*weight/max(.12,den);
 goal[0]+=scale*(ch*a*st+sh*b);
 goal[1]+=scale*(sh*a*st-ch*b);
 lastInput=performance.now();
 constrain()
}
function pan(dx,dy){
 const scale=2*cam[2]/(fov*CH),forward=dy/max(.28,st);
 goal[0]+=(-ch*dx+sh*forward)*scale;goal[1]+=(-sh*dx-ch*forward)*scale;
 constrain();updated();lastInput=performance.now()
}
function constrain(){
 goal[1]=clamp(goal[1],-13350,9480);
 goal[0]=clamp(goal[0],max(-7640,-.46*goal[1]-4540),min(7630,-.46*goal[1]+5700));
 goal[4]=clamp(goal[4],2,89)
}
function focusPlace(row){
 stop();clearPick();closePopups();let [name,x,z,type,h,id]=row;
 let shot=shots.findIndex(a=>a[0]===name);
 if(shot>=0&&type!=='Street'&&(hypot(shots[shot][2][0]-x,shots[shot][2][1]-z)<1000||type==='View')){showShot(shot);return}
 if(type==='Street'){
  selectedRoad=id;let segs=roadsByName[id],dist=Infinity;
  if(segs)for(let [j,n] of segs){
   let path=tiles[0].readPath(j,n);for(let [u,v] of path){let d=hypot(u-cam[0],v-cam[1]);if(d<dist){dist=d;x=u;z=v}}
  }
 }
 active=[name,x,z,h||12];customLabel=name;
 caption(name,typeof id==="string"&&id?type+" · "+id:type);fly([x,z,typeof id==="string"?155:type==='Neighborhood'?1350:type==='Park'?900:max(465,(h||0)*2.8),cam[3],h>100?32:54,(h||0)*.46])
}
function normalize(s){return s.toLowerCase().replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)(?= (?:ave|av\b|st\b|street))/g,w=>String(1+'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ').indexOf(w))).replace(/\bsquare\b/g,'sq').replace(/\bsaint\b/g,'st').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(street|avenue|boulevard|road|west|east|north|south|drive|parkway|place)\b/g,k=>({street:'st',avenue:'ave',boulevard:'blvd',road:'rd',west:'w',east:'e',north:'n',south:'s',drive:'dr',parkway:'pkwy',place:'pl'}[k])).replace(/(\d+)(th|nd|rd|st)\b/g,'$1').replace(/[^a-z0-9 ]/g,'').trim()}
function catalogue(){
 const aliases={'Washington Square Arch':'Washington Arch WSP Arch NYU Arch','Saint Patrick’s Cathedral':'St Patricks Cathedral St Patrick','Vessel':'The Vessel Hudson Yards','The Oculus':'Oculus World Trade Center Transportation Hub','9/11 Memorial':'September 11 Memorial World Trade Center Memorial','Grand Central Terminal':'Grand Central Station','The Met':'Metropolitan Museum of Art','MoMA':'Museum of Modern Art','One World Trade Center':'1 WTC Freedom Tower','DUMBO':'Brooklyn','Statue of Liberty':'Liberty Island Lady Liberty','Empire State Building':'ESB','The Met Cloisters':'Cloisters','George Washington Bridge':'GWB','Manhattan Island':'overview full island','Spring Street':'soho subway','Guggenheim Museum':'Solomon R Guggenheim Museum'};
 searchRows=[...shots.map(([name,descr,[x,z]])=>[name,x,z,'View',0]),...pins.map(([name,x,z,h])=>[name,x,z,book.places.some(p=>p[0]===name&&p[3]==='Museum')?'Museum':'Landmark',h]),...book.places,...book.shops,...book.streets.map(([name,x,z],id)=>[name,x,z,'Street',0,id]).slice(1)];
 for(let row of searchRows){row.key=normalize(row[0]);row.alias=normalize(aliases[row[0]]||'')}
}
function showResults(){
 finder.classList.add('open');sheet.hidden=true;let q=normalize(search.value);
 let candidates=q?searchRows.filter(r=>r.key.includes(q)||r.alias.includes(q)):searchRows.slice(0,20);
 function weight(r){return matchScore(r,q,cam)+(typeof r[5]==="string"&&r.key!==q?.09:0)}
 if(q)candidates.sort((a,b)=>weight(a)-weight(b));
 let used=new Set();results=[];
 for(let r of candidates){let k=r.key+(r[3]==='Street'?'street':'');if(used.has(k))continue;used.add(k);results.push(r);if(results.length>=30)break}
 let root=$('#results');root.replaceChildren();cursor=0;
 let p=document.createElement('p');p.textContent=!q?'Featured views':results.length?'Matching places':'No matching place in this extract';root.append(p);
 results.forEach((r,j)=>{
  let b=document.createElement('button');b.innerHTML=icon(r[3]==='Street'?'road':'pin');
  let name=document.createElement('span');name.textContent=r[0];let kind=document.createElement('small');kind.textContent=r[3];b.append(name,kind);
  b.onclick=()=>focusPlace(r);if(!j)b.className='active';root.append(b)
 });root.scrollTop=0
}
function closePopups(){
 sheet.hidden=true;finder.classList.remove('open');search.blur();search.value='';$('#views').setAttribute('aria-pressed',false);$('#layers').setAttribute('aria-pressed',false)
}
function panel(which){
 const hide=!sheet.hidden&&sheet.dataset.page===which;closePopups();if(hide)return;
 sheet.dataset.page=which;sheet.hidden=false;sheet.scrollTop=0;
 sheet.innerHTML='<button class="square" id="closeSheet" aria-label="Close">'+icon('close')+'</button><h3>'+({views:'Saved views',layers:'Map layers',help:'Explore the city'})[which]+'</h3>';
 $('#closeSheet').onclick=closePopups;
 if(which==='views'){
  $('#views').setAttribute('aria-pressed',true);
  shots.forEach(([name],i)=>{
   let b=document.createElement('button');b.className='item';b.innerHTML='<span>'+fmt(i+1)+'　'+name+'</span>'+icon('next');
   b.setAttribute('aria-pressed',i===index&&!active);b.onclick=()=>showShot(i);sheet.append(b)
  })
 }else if(which==='layers'){
  $('#layers').setAttribute('aria-pressed',true);
  for(let [k,label] of Object.entries({landmarks:'Landmark names',museums:'Museums',streets:'Street names up close',traffic:'Cars and taxis',people:'Pedestrians',signals:'Signal locations',signs:'NYC DOT street signs'})){
   let b=document.createElement('button');b.className='item';b.innerHTML='<span>'+label+'</span><span class="switch"></span>';b.setAttribute('aria-pressed',layers[k]);b.onclick=()=>{layers[k]=!layers[k];b.setAttribute('aria-pressed',layers[k]);dirty=true};sheet.append(b)
  }
  signLayerInfo()
 }else{
  for(let [a,b] of [['Subway','M'],['Street view','S'],['Nearby places','I'],['Simulation speed','P'],['Inspect a building','Click its roof or façade'],['Rotate and tilt','Drag the scene'],['Pan','Pan mode, Option + drag or arrows'],['Turn left or right','Q / E or swipe sideways'],['Tilt','Shift + ↑ / ↓'],['Zoom','Scroll, pinch or + / −'],['Touch rotation','Drag or twist with two fingers'],['Search','/'],['Tour and orbit','T and A'],['Whole island and reset','1 and R'],['Daylight and interface','D and H'],['Close or stop','Esc']]){
   let row=document.createElement('div');row.className='guide';row.innerHTML='<b>'+a+'</b><span>'+b+'</span>';sheet.append(row)
  }
  sheet.insertAdjacentHTML('beforeend','<div class="guide">City rendering<b id="rate"></b></div>');
  $('#rate').textContent=renderRate||'Measuring…';
  sheet.insertAdjacentHTML('beforeend','<hr><p>Built from the December 2026 New York OpenStreetMap extract. Shapes follow mapped footprints. Heights use mapped tags, NYC Open Data Building Footprints roof measurements, floor counts or estimates. Street positions were compared with NYC Street Centerline records. Some landmarks use individually built geometry. Elevation is interpolated from Mapzen terrain tiles. Close views use Poly Haven textures and tevy.dev models. Subway routes use MTA data with simulated trains and representative interiors. Landmarks, façades, tree cover and pavement details are illustrative. Cars and walkers use a local simulation. Signal phases, traffic volumes and speeds are synthetic. Storefront names use mapped listings with approximate placement. Use Nearby for a street view in another neighborhood.</p><p>For the original cutaway model, open Views, choose Spring Street, then Enter SoHo.</p>')
 }
}
function bind(id,fn){$('#'+id).onclick=fn}
bind('archView',()=>{
 let j=shots.findIndex(p=>p[0]==='Washington Square Arch');
 if(index!==j||active){showShot(j);return}
 stop();const p=targetShot(j);p[3]=goal[3]+180;fly(p,1950)
});
bind('street',streetView);bind('guide',areaGuide);bind('speed',cycleSpeed);bind('play',toggleTour);bind('prev',()=>showShot(index-1));bind('next',()=>showShot(index+1));bind('orbit',toggleOrbit);
bind('light',toggleDay);bind('reset',()=>showShot(0));bind('overview',()=>showShot(shots.length-1));
bind('in',()=>zoom(.72));bind('out',()=>zoom(1/.72));bind('compass',()=>{stop();fly([goal[0],goal[1],goal[2],0,goal[4],goal[5]],650)});
bind('hide',clean);bind('resume',clean);bind('expand',goFull);
for(let k of ['views','layers','help'])bind(k,()=>panel(k));
search.onfocus=showResults;search.oninput=showResults;
search.onkeydown=e=>{
 e.stopPropagation();
 if(e.key==='Escape')closePopups();
 else if(e.key==='Enter'&&results[cursor])focusPlace(results[cursor]);
 else if(['ArrowDown','ArrowUp'].includes(e.key)&&results.length){
  e.preventDefault();let list=$('#results').querySelectorAll('button');list[cursor].className='';
  cursor=clamp(cursor+(e.key==='ArrowDown'?1:-1),0,results.length-1);list[cursor].className='active';list[cursor].scrollIntoView({block:'nearest'})
 }
};
installCityControls();
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!cam||!$('#detail').hidden||!$('#metro').hidden)return;
 if(e.key===' '&&e.target.tagName==='BUTTON')return;
 let k=e.key.toLowerCase();
 let keys={m:openMetro,s:streetView,i:areaGuide,p:cycleSpeed,'/':()=>search.focus(),t:toggleTour,' ':toggleTour,a:toggleOrbit,d:toggleDay,h:clean,f:goFull,'1':()=>showShot(shots.length-1),r:()=>showShot(0),v:()=>panel('views'),l:()=>panel('layers'),'?':()=>panel('help'),'[':()=>showShot(index-1),']':()=>showShot(index+1),'+':()=>zoom(.78),'=':()=>zoom(.78),'-':()=>zoom(1.28),n:()=>$('#compass').click(),escape:()=>{stop();closePopups();document.body.classList.remove('clean');dirty=true}};
 if(k==='q'||k==='e'){
  stop();turn((k==='q'?-1:1)*(e.repeat?4:15));e.preventDefault()
 }else if(k.startsWith('arrow')){
  stop();let dx=k==='arrowright'?-42:k==='arrowleft'?42:0,dy=k==='arrowup'?42:k==='arrowdown'?-42:0;
  if(e.shiftKey)turn(-dx*.24,dy*.17);else pan(dx,dy);e.preventDefault()
 }else if(keys[k]){e.preventDefault();keys[k]()}
});

function size(){
 resize();overviewPose=islandFit(CW,CH,fov);let q=min(2,devicePixelRatio||1);ctx.canvas.width=CW*q;ctx.canvas.height=CH*q;ctx.setTransform(q,0,0,q,0,0);
 search.placeholder=CW<680?'Find a place':'Find a street or landmark';dirty=true
}
function room(u,v,w,h,pad=9){
 if(u<w/2+12||v<91||u>CW-w/2-15||v>CH-(CW<680?208:95)||u>CW-74-w/2&&abs(v-CH*.47)<150||u<CW*.43&&v>CH-205)return false;
 return !labels.some(([x,y,a,b])=>abs(u-x)<(w+a)/2+pad&&abs(v-y)<(h+b)/2+pad)
}
function marker(row,style=0){
 let [name,x,z,h]=row,[u,v,d]=project(x,h,z);
 if(d<12||d>min(reach*.87,max(1800,cam[2]*1.97))||u<0||u>CW||v<0||v>CH)return;
 let road=style===2||style===4,t=road?12:style===1?11:13;
 if(CW<650)t-=1;
 ctx.font='550 '+t+'px -apple-system, BlinkMacSystemFont, Helvetica, Arial';
 const w=ctx.measureText(name).width+18,H=t+12,y=v-(style>=3?23:road?4:32);
 if(!room(u,y,w,H,road?11:19))return;
 const tint=style===1?'#aee3fa':road?'#d1f6eb':style===3?'#ffb8a3':'#ffd490';
 if(!road||style===4){
  ctx.strokeStyle=tint;ctx.lineWidth=.95;ctx.beginPath();ctx.moveTo(u,y+H/2);ctx.lineTo(u,v);ctx.stroke();
  ctx.fillStyle=tint;ctx.beginPath();ctx.arc(u,v,2.6,0,2*PI);ctx.fill()
 }
 ctx.fillStyle=road?'rgba(10,69,62,.94)':'rgba(8,16,27,.86)';
 ctx.strokeStyle=road?'#d4ffebac':'#f9edd333';ctx.beginPath();ctx.roundRect(u-w/2,y-H/2,w,H,road?4:7);ctx.fill();ctx.stroke();
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=style===1?tint:'#f3f4f3';ctx.fillText(name,u,y+.5);
 labels.push([u,y,w,H,style===3?null:[name,x,z,road?'Street':style===1?'Museum':'Landmark',h,row[4]]])
}
function paintLabels(){
 ctx.clearRect(0,0,CW,CH);labels=[];
 if(document.body.classList.contains('clean'))return;
 let d=cam[2];
 if(selectedRoad&&roadsByName[selectedRoad]){
  ctx.lineWidth=3;ctx.lineCap='round';ctx.strokeStyle='#ffce78';ctx.beginPath();
  for(let [off,n] of roadsByName[selectedRoad]){
   let move=true;
   for(let [x,z] of tiles[0].readPath(off,n)){
    let [u,v,zv]=project(x,1,z);if(zv<8){move=true;continue}
    if(move)ctx.moveTo(u,v);else ctx.lineTo(u,v);move=false
   }
  }
  ctx.stroke()
 }
 if(active)marker(active);
 if(layers.signs&&d<950)paintSigns(d);
 if(layers.signals&&d<2600){
  ctx.fillStyle='#ff7f54';
  for(let [x,z] of book.signals){
   if(abs(x-cam[0])+abs(z-cam[1])>d*2.4)continue;
   let [u,v,a]=project(x,4,z);if(a>0&&a<d*2.6&&u>=0&&u<CW&&v>=0&&v<CH){
    ctx.beginPath();ctx.arc(u,v,2.3,0,2*PI);ctx.fill()
   }
  }
 }
 // Keep floating place and street labels off the selected façade.
 const [title,,pose]=shots[index];
 if(!active&&pose[2]<490&&d<=pose[2]*1.25&&hypot(cam[0]-pose[0],cam[1]-pose[1])<12&&title!=='Washington Square Park'&&title!=='Spring & Lafayette')return;
 if(layers.museums)for(let [name,x,z,k,h] of museums){if(labels.length>15)break;marker([name,x,z,h||17],1)}
 if(layers.landmarks&&d>80){
  if(index===5&&!active)marker(pins[0]);
  for(let p of pins){
   if(labels.length>=(CW<680?3:cam[2]>9000?10:5))break;
   if((active&&p[0]===active[0])||p[0]===shots[index][0]&&d<235)continue;
   marker(p)
  }
 }
 if(layers.streets&&d>86&&d<1550&&(!layers.signs||d>=950||labels.length<2)){
  let close=[];
  for(let tile of tiles)if(abs(tile.x-cam[0])+abs(tile.z-cam[1])<d*2.8+512){
   for(let r of tile.labels)if(r[7]>0&&r[0]!==selectedRoad)close.push(r)
  }
  const rating=p=>hypot(p[1]-cam[0],p[2]-cam[1])-p[7]*d*.05;
  close.sort((a,b)=>rating(a)-rating(b));let seen=new Set();
  for(let r of close){
   if(seen.has(r[0]))continue;if(labels.length>=(CW<680?6:11))break;
   let n=labels.length;marker([book.streets[r[0]][0],r[1],r[2],r[8]?42:4,r[0]],2);
   if(labels.length>n)seen.add(r[0])
  }
 }
}
let last=0,lastLabels=0,museums=[];
let renderRate='',meterStart=0,drawn=0;
function recordFrame(now){
 if(!meterStart||now-meterStart>3000){meterStart=now;drawn=0;return}
 drawn++;
 if(now-meterStart<1250)return;
 renderRate=round(1000*drawn/(now-meterStart))+' fps · '+W+' × '+H;
 const out=$('#rate');if(out)out.textContent=renderRate;
 meterStart=now;drawn=0
}
function tick(now){
 const dt=min(.1,(now-last)*.001);last=now;
 if(!$('#detail').hidden||!$('#metro').hidden){meterStart=0;requestAnimationFrame(tick);return}
 clock+=dt;simulate(dt);
 if(tour){
  tour.age+=dt;
  if(tour.age>=9){tour.age=0;showShot(index+1,false)}
  if(!flight&&cam[2]>80)goal[3]+=dt*2.2;
  $('#progress').style.width=(index+tour.age/9)/shots.length*100+'%'
 }
 if(auto&&!flight)goal[3]+=dt*7.5;
 if(flight){
  let t=flight.duration?clamp((now-flight.start)/flight.duration,0,1):1;
  cam=flight.from.map((val,i)=>mix(val,flight.to[i],smooth(t)));
  cam[2]+=flight.lift*sin(PI*t)**2;
  if(t>=1){flight=null;cam=goal.slice()}dirty=true
 }else{
  let s=1-exp(-dt*(fingers.size?25:10.5));
  cam=cam.map((v,i)=>{if(abs(goal[i]-v)>.0005){dirty=true;return mix(v,goal[i],s)}return goal[i]})
 }
 day=mix(day,lightTarget,1-exp(-dt*5.6));if(abs(day-lightTarget)<.001)day=lightTarget;
 if(dirty||now-frameTime>31||day!==lightTarget||frame<14){
  frameTime=now;render();recordFrame(now);
  if(dirty&&now-lastLabels>24){
   lastLabels=now;dirty=false;
   $('#compass svg').style.transform='rotate('+(-cam[3])+'deg)';
   const az=round((cam[3]%360+360)%360)%360;
   $('#location').textContent=String(az).padStart(3,'0')+'°   ·   '+(40.765-cam[1]/111050).toFixed(4)+'° N    '+(73.98-cam[0]/84440).toFixed(4)+'° W';
   paintLabels()
  }
 }
 requestAnimationFrame(tick)
}
function raw(id){
 let node=$('#'+id),str=node.textContent.trim();node.remove();
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str);
 let bin=atob(str),bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return bytes
}
async function inflate(id){
 let stream=new Blob([raw(id)]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer()
}
let originalUrl;
bind('enter',async()=>{
 stop();closePopups();
 if(!originalUrl)originalUrl=URL.createObjectURL(new Blob([await inflate('soho')],{type:'text/html;charset=utf-8'}));
 let f=document.createElement('iframe');f.title='Original Spring Street diorama';f.allowFullscreen=true;
 f.src=originalUrl;$('#detail').append(f);$('#detail').hidden=false;f.focus()
});
bind('exitDetail',()=>{$('#detail iframe')?.remove();$('#detail').hidden=true;dirty=true;cvs.focus()});
async function init(){
 let image=new Image();let blob=URL.createObjectURL(new Blob([raw('ground')],{type:'image/png'}));image.src=blob;
 let [geometry,places,signs]=await Promise.all([inflate('geometry'),inflate('places'),inflate('signs'),image.decode(),loadDetail()]);URL.revokeObjectURL(blob);
 book=JSON.parse(new TextDecoder().decode(places));book.dot=JSON.parse(new TextDecoder().decode(signs));museums=book.places.filter(p=>p[3]==='Museum');
 $('#status').textContent='Lighting the streets…';
 await new Promise(requestAnimationFrame);
 gl.bindTexture(gl.TEXTURE_2D,groundTexture);
 if(image.height>gl.getParameter(gl.MAX_TEXTURE_SIZE)){
  let small=document.createElement('canvas');small.width=2048;small.height=3072;small.getContext('2d').drawImage(image,0,0,2048,3072);image=small
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
 parseMap(geometry);createHeroes();makeLights();makeModels();buildNetwork();catalogue();size();showShot(0,true,true);setPlay();
 window.addEventListener('resize',()=>{const fit=index===shots.length-1&&!active&&!tour&&!auto&&abs(goal[2]-overviewPose[2])<1;size();if(fit)showShot(index,true,true)});cvs.addEventListener('webglcontextlost',e=>{e.preventDefault();report(Error('Graphics paused. Restoring the map…'))});cvs.addEventListener('webglcontextrestored',()=>location.reload());
 for(let i=0;i<3;i++)render();
 $('#loading').style.opacity='0';setTimeout(()=>{$('#loading').hidden=true},500);requestAnimationFrame(tick)
}
init().catch(report);
