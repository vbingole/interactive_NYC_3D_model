// Locations are grouped at decimetre precision in 200 m cells.
const sourceLink='<a style="color:#ffcd83" href="https://data.cityofnewyork.us/d/qt6m-xctn" target="_blank" rel="noopener">NYC DOT</a>';
function signLayerInfo(){
 const p=document.createElement('p');
 p.innerHTML=sourceLink+' lists '+book.dot.records.toLocaleString('en-US')+' distinct sign records at '+book.dot.locations.toLocaleString('en-US')+' Manhattan locations. Zoom to a block and tap a sign label or dot to inspect it. Positions are approximate.';
 const b=document.createElement('button');
 b.className='item';b.textContent='Explore signs on Spring Street  ↗';
 b.onclick=()=>{layers.signs=true;showShot(4);fly([-1446,4742,180,24,68,3],1400)};
 sheet.append(document.createElement('hr'),p,b)
}
function inspectSign(site){
 stop();closePopups();
 sheet.dataset.page='sign';sheet.hidden=false;sheet.scrollTop=0;
 sheet.innerHTML='<button class="square" id="closeSheet" aria-label="Close">'+icon('close')+'</button><h3>Street signs</h3>';
 $('#closeSheet').onclick=closePopups;
 const [x,z,...ids]=site;
 for(const id of ids){
  const [code,description,street,facing]=book.dot.codes[id];
  const p=document.createElement('p'),b=document.createElement('b');
  b.textContent=description||code;b.style.color='#ffda9c';
  p.append(b,document.createElement('br'),[street,code,facing&&'Facing '+facing].filter(Boolean).join(' · '));
  sheet.append(p,document.createElement('hr'))
 }
 sheet.insertAdjacentHTML('beforeend','<p>'+sourceLink+' · '+(40.765-z/111050).toFixed(5)+'° N, '+(73.98-x/84440).toFixed(5)+'° W<br>December 2026 snapshot. Check posted signs for current rules.</p>')
}
function paintSigns(d){
 const {cells,codes}=book.dot,near=[],dots=[];
 const radius=Math.min(1200,Math.max(230,d*1.45));
 for(let i=floor((cam[0]-radius)/200);i<=floor((cam[0]+radius)/200);i++){
  for(let j=floor((cam[1]-radius)/200);j<=floor((cam[1]+radius)/200);j++){
   const cell=cells[i+','+j];if(!cell)continue;
   for(const site of cell){
    const [x,z,id]=site,[u,v,w]=project(x,3,z);
    if(w<12||w>d*1.65||u<8||u>CW-8||v<75||v>CH-55)continue;
    const blade=codes[id][0].startsWith('SN');
    let dist=hypot(u-CW/2,v-CH/2);
    near.push([dist+(blade?0:CH*.24),site,u,v,blade])
   }
  }
 }
 near.sort((a,b)=>a[0]-b[0]);
 let remaining=CW<680?5:10;
 for(const [,site,u,v,blade] of near){
  let [x,z,id]=site,[code,desc]=codes[id];
  if(!remaining||(!blade&&d>510))continue;
  let name=(desc||code).split(' (')[0];
  if(name.length>27)name=name.slice(0,26)+'…';
  if(site.length>3)name+='  +'+(site.length-3);
  let before=labels.length;
  marker([name,x,z,3],blade?4:3);
  if(labels.length>before){labels[labels.length-1][4]={site};remaining--}
 }
 // Keep dots behind the text, including when other controls hide nearby labels.
 for(const [,site,u,v,blade] of near){
  if(d>=380)break;
  if(labels.some(([a,b,w,h])=>abs(u-a)<w/2+3&&abs(v-b)<h/2+3))continue;
  ctx.fillStyle=blade?'#85f6c9':'#ffb18b';
  ctx.beginPath();ctx.arc(u,v,blade?3:2,0,Math.PI*2);ctx.fill();
  dots.push([u,v,14,14,{site}])
 }
 labels.push(...dots)
}
