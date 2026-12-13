// MTA routes and coordinates are a static snapshot. Only the motion is simulated.
function trainMotion(phase){
 const doors=smooth(clamp((phase-10)/1.24,0,1))*smooth(clamp((18-phase)/1.24,0,1));
 const pos=phase<10?-.57*(10-phase)**2:phase>18?.57*(phase-18)**2:0;
 return {pos,doors}
}
let metroLoad;
async function openMetro(){
 stop();closePopups();
 metroLoad??=inflate('network').then(data=>subwayExplorer(...JSON.parse(new TextDecoder().decode(data))));
 const show=await metroLoad;
 if($('#metro').hidden)show()
}
$('#subway').onclick=openMetro;
function subwayExplorer(stations,routes,lines){
 const root=$('#metro'),map=$('#railMap'),context=map.getContext('2d'),scene=$('#railScene'),query=$('#railSearch'),matches=$('#railResults');
 const borough={M:'Manhattan',Bk:'Brooklyn',Bx:'The Bronx',Q:'Queens',SI:'Staten Island'};
 const routeName=r=>({GS:'S',H:'S',FS:'S',FX:'F✧','6X':'6✧','7X':'7✧'}[r]||r);
 const palette=r=>'#'+routes[r][1],name=id=>stations[id][0];
 const ids=Object.keys(stations),family=id=>lines.filter(l=>l[1].includes(id)),unique=a=>[...new Set(a)];
 const labels=id=>unique(family(id).map(l=>l[0])).map(routeName).join(' ');
 let mode=-1,selected='638',filter='',line,direction=1,scale=.09,x=-1447,z=4742;
 let t=0,phase=0,lastNow,paused=false,world,lastDraw=0,choices=[],hitList=[],frameId;
 function nextStop(){return line[1][line[1].indexOf(selected)+direction]}
 function destination(){return line[1].at(direction>0?-1:0)}
 function badge(parent,r,chosen,action){
  const b=document.createElement('button');b.className='dot';b.textContent=routeName(r);b.title=r+' · '+routes[r][0];
  b.style.background=palette(r);if('NQRW'.includes(r))b.style.color='#111';
  b.setAttribute('aria-pressed',chosen);b.onclick=action;parent.append(b)
 }
 function center(id,zoom){
  x=stations[id][1];z=stations[id][2];scale=zoom
 }
 function controls(){
  const [title,a,b,area,structure,road,normal,complex]=stations[selected];
  const r=line[0],underground=mode>=0;
  root.classList.toggle('onTrain',underground);map.hidden=underground;scene.hidden=!underground;
  $('#railBack').hidden=!underground;$('#trackView').hidden=!underground;
  $('#platformView').textContent=underground?'Platform':'Enter platform';
  ['platformView','trackView','rideView'].forEach((k,i)=>{
   const b=$('#'+k);b.classList.toggle('primary',underground?i===2&&mode!==2:i===0);
   b.setAttribute('aria-pressed',mode===i)
  });
  $('#railKicker').textContent=underground?routeName(r)+'   /   '+routes[r][0]:borough[area]+'   /   '+structure;
  $('#railName').textContent=title;
  $('#railMeta').textContent=underground?'Next stop · '+name(nextStop()):road+' · '+(normal&&normal!=='NaN'?'Daytime '+normal:routes[r][0]);
  $('#railNote').textContent=underground?'Drag to look around · Scroll to zoom · Simulated ride':'Select a stop or drag to pan · Simulated trains';
  if(underground){world.signs(title,routeName(r),palette(r),name(destination()),name(nextStop()));return}
  const tabs=$('#railLines');tabs.replaceChildren();
  for(let k of Object.keys(routes))badge(tabs,k,k===filter,()=>{
   if(filter===k){filter='';controls();return}
   filter=k;
   const group=lines.filter(l=>l[0]===k),all=unique(group.flatMap(l=>l[1]));
   const dist=id=>hypot(stations[id][1]-x,stations[id][2]-z);
   const id=all.includes(selected)?selected:all.sort((i,j)=>dist(i)-dist(j))[0];
   choose(id,k,false);
   const xs=all.map(i=>stations[i][1]),zs=all.map(i=>stations[i][2]);
   x=(max(...xs)+min(...xs))/2;z=(max(...zs)+min(...zs))/2;
   scale=clamp(min((innerWidth>730?innerWidth-430:innerWidth)*.79/(max(...xs)-min(...xs)+400),innerHeight*(innerWidth>730?.81:.39)/(max(...zs)-min(...zs)+400)),.006,.26)
  });
  $('#railAll').textContent=filter?'All lines  /  '+routes[filter][0]:'All lines · '+ids.length+' stations';
  const services=$('#services');services.replaceChildren();
  const transfers=ids.filter(k=>stations[k][7]===complex);
  const connections=unique([selected,...transfers].flatMap(k=>family(k).map(l=>l[0])));
  for(let k of connections)badge(services,k,k===r,()=>{
   let id=[selected,...transfers].find(i=>family(i).some(l=>l[0]===k));
   filter=k;choose(id,k,true)
  });
  choices=[];
  const menu=$('#towards');menu.replaceChildren();
  for(let l of family(selected).filter(l=>l[0]===r)){
   const pos=l[1].indexOf(selected);
   for(let dir of [1,-1])if(l[1][pos+dir]){
    const desc=routeName(r)+'  →  '+name(l[1].at(dir>0?-1:0))+'  ·  via '+name(l[1][pos+dir]);
    if(choices.some(v=>v.desc===desc))continue;
    const value=String(choices.length);choices.push({l,dir,desc});
    menu.add(new Option(desc,value,false,l===line&&dir===direction))
   }
  }
  $('#reverseTrain').disabled=!choices.some(c=>c.dir!==direction);
  $('#reverseTrain').style.opacity=$('#reverseTrain').disabled?.4:1
 }
 function choose(id,r='',focus=true){
  selected=id;let options=family(id);
  line=options.find(l=>l[0]===r)||options.find(l=>stations[id][6].split(' ').includes(l[0]))||options[0];
  direction=line[1].at(-1)===id?-1:1;
  if(filter&&filter!==line[0])filter='';
  if(focus)center(id,max(scale,.129));
  matches.hidden=true;query.value='';query.blur();controls()
 }
 $('#towards').onchange=e=>{let c=choices[e.target.selectedIndex];line=c.l;direction=c.dir;controls()};
 $('#reverseTrain').onclick=()=>{let c=choices.find(c=>c.dir!==direction&&c.l===line)||choices.find(c=>c.dir!==direction);if(c){line=c.l;direction=c.dir;controls()}};
 $('#railAll').onclick=()=>{filter='';x=-2100;z=5100;scale=min((innerWidth>730?innerWidth-440:innerWidth)/57500,innerHeight*(innerWidth>730?.85:.4)/55000);controls()};
 function moveTo(k){
  if(mode===k){world.view(k);return}
  if(k>=0&&!world)world=makeStation(scene);
  if(k<0)center(selected,max(.09,scale));
  else{
   world.view(k);
   if(mode===-1||mode===2&&k!==2){phase=k===2?12:4}
   else if(k===2&&(phase<10||phase>18))phase=12
  }
  mode=k;controls()
 }
 $('#platformView').onclick=()=>moveTo(0);$('#trackView').onclick=()=>moveTo(1);
 $('#rideView').onclick=()=>moveTo(2);$('#railBack').onclick=()=>moveTo(-1);
 $('#railExit').onclick=()=>{
  cancelAnimationFrame(frameId);pointers.clear();root.hidden=true;$('#hud').inert=false;dirty=true;$('#subway').focus()
 };
 $('#railPause').onclick=()=>{paused=!paused;$('#railPause').textContent=paused?'Resume':'Pause'};
 window.addEventListener('keydown',e=>{
  if(root.hidden||e.key!=='Escape')return;
  if(!matches.hidden){matches.hidden=true;query.blur()}else if(mode>=0)moveTo(-1);else $('#railExit').click()
 });
 function results(){
  const q=normalize(query.value);matches.replaceChildren();
  const hits=ids.filter(k=>normalize(name(k)+' '+borough[stations[k][3]]+' '+stations[k][5]).includes(q));
  hits.sort((i,j)=>Number(normalize(name(j)).startsWith(q))-Number(normalize(name(i)).startsWith(q)));
  for(let k of hits.slice(0,45)){
   const el=document.createElement('button'),sm=document.createElement('small');
   el.textContent=name(k);sm.textContent=borough[stations[k][3]]+'   ·   '+labels(k)+'   ·   '+stations[k][5];
   el.append(sm);el.onclick=()=>choose(k,filter);matches.append(el)
  }
  if(!hits.length)matches.textContent='No matching station';
  matches.hidden=false;matches.scrollTop=0
 }
 query.onfocus=query.oninput=results;query.onkeydown=e=>{if(e.key==='Enter')matches.querySelector('button')?.click()};
 root.addEventListener('pointerdown',e=>{if(e.target!==query&&!matches.contains(e.target))matches.hidden=true});
 const offset=()=>[innerWidth>730?innerWidth/2+180:innerWidth/2,innerHeight*(innerWidth>730?.5:.48)];
 function zoomBy(f,u,v){
  const [a,b]=offset(),old=scale;scale=clamp(old*f,.004,.94);
  if(u!=null){x+=(u-a)*(1/old-1/scale);z+=(v-b)*(1/old-1/scale)}
 }
 $('#railIn').onclick=()=>zoomBy(1.48);$('#railOut').onclick=()=>zoomBy(1/1.48);
 map.onwheel=e=>{e.preventDefault();zoomBy(exp(clamp(-e.deltaY*.002,-.5,.5)),e.clientX,e.clientY)};
 let pointers=new Map(),drag=0;
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);drag=pointers.size===1?0:10};
 map.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  let [u,v]=pointers.get(e.pointerId),dx=e.clientX-u,dy=e.clientY-v;
  if(pointers.size===1){x-=dx/scale;z-=dy/scale;drag+=hypot(dx,dy)}
  else{
   let [a,b]=[...pointers].find(([k])=>k!==e.pointerId)[1];
   zoomBy(hypot(e.clientX-a,e.clientY-b)/max(1,hypot(u-a,v-b)),(u+a)/2,(v+b)/2)
  }
  pointers.set(e.pointerId,[e.clientX,e.clientY])
 };
 map.onpointercancel=map.onlostpointercapture=e=>pointers.delete(e.pointerId);
 map.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||drag>6)return;
  let best=18,id;
  for(let [k,u,v,w] of hitList){
   let d=hypot(e.clientX-u,e.clientY-v);
   if(w&&e.clientX>=u+6&&e.clientX<u+w&&abs(e.clientY-v)<9)d=min(d,12);
   if(d<best){best=d;id=k}
  }
  if(id)choose(id,filter,false)
 };
 for(let l of lines){
  let shape=l[2],path=new Path2D(),dist=[0];path.moveTo(...shape[0]);
  for(let i=1;i<shape.length;i++){
   let [a,b]=shape[i];path.lineTo(a,b);dist.push(dist[i-1]+hypot(a-shape[i-1][0],b-shape[i-1][1]))
  }
  l.path=path;l.dist=dist
 }
 function paint(){
  let w=innerWidth,h=innerHeight,dpr=min(2,devicePixelRatio||1),[ox,oy]=offset(),g=context;
  if(map.width!==round(w*dpr)||map.height!==round(h*dpr)){
   map.width=round(w*dpr);map.height=round(h*dpr);map.style.width=w+'px';map.style.height=h+'px'
  }
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0b1521';g.fillRect(0,0,w,h);
  let u=ox-x*scale,v=oy-z*scale;
  g.save();g.translate(u,v);g.scale(scale,scale);
  let step=scale<.022?5000:scale<.13?1000:250;
  g.lineWidth=.8/scale;g.strokeStyle='#172434';g.beginPath();
  for(let i=-60000;i<=60000;i+=step){g.moveTo(i,-60000);g.lineTo(i,60000);g.moveTo(-60000,i);g.lineTo(60000,i)}
  g.stroke();g.lineCap=g.lineJoin='round';
  const showIds=new Set(),active=lines.filter(l=>!filter||l[0]===filter);
  for(let l of lines){
   g.lineWidth=2.3/scale;g.strokeStyle='#243347';g.stroke(l.path)
  }
  for(let l of active){
   g.strokeStyle=palette(l[0]);g.lineWidth=(filter?5:clamp(scale*38,2,5))/scale;g.stroke(l.path);
   l[1].forEach(id=>showIds.add(id))
  }
  function dot(a,b,r,tint){g.fillStyle=tint;g.beginPath();g.arc(a,b,r,0,2*PI);g.fill()}
  for(let [j,l] of active.entries()){
   const path=l[2],len=l.dist;
   for(let i=0;i<len.at(-1);i+=6500){
    let s=mod(t*54+j*3169+i,len.at(-1)),k=1;
    while(k<len.length-1&&len[k]<s)k++;
    const f=(s-len[k-1])/(len[k]-len[k-1]),a=mix(path[k-1][0],path[k][0],f),b=mix(path[k-1][1],path[k][1],f);
    dot(a,b,5.5/scale,palette(l[0]));dot(a,b,3.05/scale,'#fffbdc')
   }
  }
  g.restore();g.font='500 12px Helvetica,Arial';g.textBaseline='middle';
  const used=[];hitList=[];
  for(let id of unique([selected,...line[1],...showIds])){
   if(!showIds.has(id))continue;
   const [title,ax,az]=stations[id],a=u+ax*scale,b=v+az*scale,sel=id===selected;
   if(a<0||a>w||b<0||b>h)continue;
   if(sel){dot(a,b,16,'#ffd28b55');dot(a,b,9,'#ffce85')}
   dot(a,b,sel?6:clamp(scale*48,1.8,5),'#eff6ff');dot(a,b,sel?4:clamp(scale*32,1,3.1),'#111a29');
   let tw=g.measureText(title).width+15;
   if((sel||scale>.028||filter)&&!used.some(([c,d,e])=>abs(b-d)<18&&a<c+e&&a+tw>c)){
    g.fillStyle=sel?'#ffd28b':'#e1e9f3';g.lineWidth=4;g.strokeStyle='#0b1521';
    g.strokeText(title,a+11,b);g.fillText(title,a+11,b);used.push([a,b,tw])
   }else tw=0;
   hitList.push([id,a,b,tw])
  }
 }
 function advance(){
  selected=nextStop();if(!nextStop())direction*=-1;controls()
 }
 function animate(now){
  const dt=min(.1,(now-lastNow)*.001);lastNow=now;
  if(!paused){t+=dt;phase+=dt}
  if(mode<0){if(now-lastDraw>31){paint();lastDraw=now}}
  else{
   if(phase>=34){
    phase-=40;
    if(mode===2)advance()
   }
   const {pos,doors}=trainMotion(phase);
   world.draw(t,pos,doors,phase);
   let state=phase<0?'Approaching':phase<10?'Arriving':phase<11.24?'Doors opening':phase<16.76?'At platform':phase<18?'Doors closing':'Departing';
   if(mode===2&&phase>=18)state='In transit';
   const info=state+'   ·   '+(phase<10?'Toward '+name(destination()):'Next stop · '+name(nextStop()));
   const meta=$('#railMeta');if(meta.textContent!==info)meta.textContent=info
  }
  frameId=requestAnimationFrame(animate)
 }
 return ()=>{
  mode=-1;root.hidden=false;$('#hud').inert=true;filter='';lastNow=performance.now();lastDraw=0;
  const distance=k=>hypot(stations[k][1]-cam[0],stations[k][2]-cam[1]);
  let nearest=ids.reduce((a,b)=>distance(a)<distance(b)?a:b);
  scale=innerWidth>730?.092:.065;center(nearest,scale);choose(nearest,'',false);
  $('#railExit').focus();frameId=requestAnimationFrame(animate)
 }
}
