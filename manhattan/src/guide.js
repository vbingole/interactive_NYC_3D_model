function streetView(){
 showShot(shots.findIndex(r=>r[0]==='Spring & Lafayette'))
}
function cycleSpeed(){
 const speeds=[1,.5,0,2];simRate=speeds[(speeds.indexOf(simRate)+1)%speeds.length];
 $('#speed').textContent=simRate?simRate+'×':'Paused';
 $('#speed').setAttribute('aria-label',(simRate?simRate+' times speed':'Traffic paused')+'. Change speed (P)')
}
function details(title,page){
 closePopups();sheet.dataset.page=page;sheet.hidden=false;sheet.scrollTop=0;
 sheet.innerHTML='<button class="square" id="closeSheet" aria-label="Close">'+icon('close')+'</button><h3></h3>';
 sheet.querySelector('h3').textContent=title;$('#closeSheet').onclick=closePopups
}
function fact(label,value){
 const r=document.createElement('div'),v=document.createElement('b');
 r.className='guide';v.textContent=value;r.append(label,v);sheet.append(r)
}
function note(text){let p=document.createElement('p');p.textContent=text;sheet.append(p)}
function nearby(x,z,count){
 let seen=new Set(),rows=[];
 for(let p of [...pins.map(([n,x,z,h])=>[n,x,z,'Landmark',h]),...book.places,...book.shops]){
  const dist=hypot(p[1]-x,p[2]-z);
  if(dist<1800&&p[3]!=='Building')rows.push([dist,p])
 }
 rows.sort((a,b)=>a[0]-b[0]);
 for(let [dist,r] of rows){
  if(seen.has(r[0]))continue;seen.add(r[0]);
  let b=document.createElement('button'),span=document.createElement('span'),m=document.createElement('small');
  b.className='near';span.textContent=r[0];m.textContent=(dist<1000?round(dist)+' m':(dist*.001).toFixed(1)+' km');
  b.title=[r[3],r[5]].filter(Boolean).join(" · ");let cat=document.createElement("div");cat.className="category";cat.textContent=r[3];span.appendChild(cat);b.append(span,m);b.onclick=()=>focusPlace(r);sheet.append(b);
  if(seen.size===count)break
 }
 if(!seen.size)note('No named places within 1.8 km of the center.')
}
function areaGuide(){
 if(!sheet.hidden&&sheet.dataset.page==='nearby'){closePopups();return}
 stop();details('Nearby','nearby');let [x,z]=cam;
 const half=500;let names=new Set(),heights=[],mapped=0;
 for(let t of tiles)if(hypot(t.x-x,t.z-z)<half+490){
  for(let r of t.labels)if(hypot(r[1]-x,r[2]-z)<half)names.add(book.streets[r[0]][0]);
  for(let a of t.lods)for(let i=0;i<a.length;i+=5){
   if(hypot(t.location(a[i])-x,t.location(a[i]+2)-z)>half)continue;
   heights.push(a[i+2]);if(!(a[i+4]&12)||(a[i+4]&12)===12)mapped++
  }
 }
 groundChoice(x,z);
 note('Within 500 m of the view center');
 fact('Building shapes',heights.length.toLocaleString('en-US'));fact('With map or city height',mapped.toLocaleString('en-US'));fact('Named routes',names.size);
 fact('Signal points',book.signals.filter(([a,b])=>hypot(a-x,b-z)<half).length);
 fact('Shops and other venues',book.shops.filter(([,a,b])=>hypot(a-x,b-z)<half).length);
 sheet.appendChild(document.createElement('hr'));
 note('Select a place to fly there. Straight-line distances use the December 2026 map snapshot. Business listings may have changed.');
 nearby(x,z,9)
}
function showBuilding(hit){
 let [off,h,b,attr,x,z,area]=hit;
 const record=book.info[infoAt.get(off)];
 if(!record){details('Building details','building');fact('Model height',Number(h.toFixed(1))+' m');note('No additional record for this shape.');return}
 let [id,name,address,usage,levels,material,tagged]=record;
 details(name||address||'Building details','building');
 if(name&&address)note(address);
 if(usage!=='yes')fact('Mapped use',usage.replaceAll('_',' '));
 fact('Model height',Number(h.toFixed(1))+' m · '+round(h*3.28084)+' ft');
 fact('Height source',['Map tag','Floor count','Estimate','NYC roof height'][(attr>>2)&3]);
 const matched=book.municipal?.[infoAt.get(off)];
 if(matched)fact('NYC building ID',matched[0]);
 if(tagged)fact('Original height tag',tagged);
 if(levels)fact('Levels',levels);
 if(material)fact('Material',material);
 if(b>0)fact('Base above ground',b.toFixed(1)+' m');
 fact(attr&16?'Part footprint':'Footprint',round(area).toLocaleString('en-US')+' m²');
 let link=document.createElement('a');
 link.href='https://www.openstreetmap.org/'+(id[0]==='w'?'way':'relation')+'/'+id.slice(1);link.target='_blank';link.rel='noopener';link.textContent='Open map record ↗';link.className='more';sheet.append(link,document.createElement('hr'));
 let orbit=document.createElement('button');orbit.className='more';orbit.textContent='Orbit this building';
 orbit.onclick=()=>{stop();clearPick();closePopups();caption(name||address||'Building','Building orbit');fly([x,z,max(45,h*1.5,sqrt(area)*2.12),cam[3],36,(b+h)/2],1000);auto=true;setPlay()};
 sheet.append(orbit);groundChoice(x,z);note('Nearby places');nearby(x,z,4)
}
// Intersect the camera ray with vertical footprint walls and horizontal roof caps.
function pickBuilding(u,v){
 const ox=cam[0]-sh*cam[2]*ct,oy=baseY+cam[5]+cam[2]*st,oz=cam[1]+ch*cam[2]*ct;
 const du=(2*u-CW)/(CH*fov),dv=(CH-2*v)/(CH*fov);
 const vx=du*ch+sh*(ct+dv*st),vy=-st+dv*ct,vz=du*sh-ch*(ct+dv*st);
 let best=vy<0?min(-oy/vy,reach):reach,hit;
 for(let [tile,l] of visibleTiles){
  if(!tile.mesh)continue;
  const q=clamp(((tile.x-ox)*vx+(tile.z-oz)*vz)/max(.0000001,vx*vx+vz*vz),0,best);
  if(hypot(tile.x-ox-vx*q,tile.z-oz-vz*q)>550)continue;
  for(let k=0;k<=min(l,tile.level);k++){
   const list=tile.lods[k];
   for(let i=0;i<list.length;i+=5){
    const off=list[i],n=list[i+1],h=list[i+2],b=list[i+3],flags=list[i+4];
    const p=tile.readPath(off,n),roof=(h+heightAt(...p[0])-oy)/vy;
    if(vy<0&&roof>best)continue;
    const x=ox+vx*roof,z=oz+vz*roof;
    let inside=false,t=best,area=0,sx=0,sz=0;
    for(let j=0;j<n;j++){
     const [a,c]=p[j],[d,e]=p[(j+1)%n];
     if((c>z)!==(e>z)&&x<(d-a)*(z-c)/(e-c)+a)inside=!inside;
     let det=vx*(e-c)-vz*(d-a),along=((a-ox)*vz-(c-oz)*vx)/det;
     let dist=((a-ox)*(e-c)-(c-oz)*(d-a))/det;
     if(along>=0&&along<=1&&dist>1.31&&dist<t&&oy+vy*dist>=b+heightAt(ox+dist*vx,oz+dist*vz)&&oy+vy*dist<=h+heightAt(ox+dist*vx,oz+dist*vz))t=dist;
     area+=a*e-c*d;sx+=a;sz+=c
    }
    const plans=book.plans?.[infoAt.get(off)];
    if(plans&&inside)inside=plans.some(rings=>rings.reduce((odd,ring)=>{
     for(let j=0;j<ring.length;j++){
      const [a,c]=ring[j],[d,e]=ring[(j+1)%ring.length];
      if((c>z)!==(e>z)&&x<(d-a)*(z-c)/(e-c)+a)odd=!odd
     }
     return odd
    },false));
    if(inside&&roof>1.31)t=min(t,roof);
    if(t<best){best=t;hit=[off,h,b,flags,sx/n,sz/n,abs(area)*.5,t]}
   }
  }
 }
 return hit
}
function inspectAt(u,v){
 let hit=pickBuilding(u,v);
 if(hit)showBuilding(hit)
}
function closestJunction(x,z){
 let best=1000,choice;
 for(let n of junctions.values()){
  if(!n.signal)continue;
  let d=hypot(n.x-x,n.z-z);
  if(d>=best)continue;
  const e=n.edges.find(e=>e.b===n&&e.id&&e.len>32&&e.grade<=4);
  if(!e)continue;
  let other=n.edges.find(r=>r.id&&r.id!==e.id&&r.grade<=4);
  if(!other)continue;
  choice={n,e,other,d};best=d
 }
 return choice
}
function groundChoice(x,z){
 const found=closestJunction(x,z);if(!found)return;
 const {n,e,other,d}=found;
 let name=book.streets[e.id][0]+' & '+book.streets[other.id][0];
 let button=document.createElement('button');button.className='near';button.textContent='Street view · '+name+' ↗';
 button.onclick=()=>{
  stop();clearPick();closePopups();caption(name,'Street view');
  fly([n.x,n.z,25,atan2(e.dx,-e.dz)/rad,12,1.54],1250)
 };
 sheet.append(button)
}
