// Geometry and motion smoke test. CPU functions run unchanged, GPU calls are stubbed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
process.chdir(__dirname+'/..');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
let printed=[];let geo=zlib.gunzipSync(fs.readFileSync('assets/geometry.gz')),data=JSON.parse(zlib.gunzipSync(fs.readFileSync('assets/places.gz')));
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getActiveUniform:()=>({name:'time'}),checkFramebufferStatus:()=>99,FRAMEBUFFER_COMPLETE:99},{get:(a,k)=>a[k]||(()=>({}))});
const src=['earcut.min','render','mesh','monuments','landmarks','navigation','signs','streets','lighting','actors','life','frontages','guide'].map(read).join('\n');
vm.runInNewContext(src+`
book=data;parseMap(geo);assert.equal(infoAt.size,book.info.length);createHeroes();makeLights();makeModels();buildNetwork();
CW=W=1440;CH=H=778;let layers={traffic:true,people:true};
cam=[-1445.5,4742,28,16,16,1.45];camera();refreshStreets();
assert(streets.every(e=>book.streets[e.id]));
assert(printed.includes("Spring St"),printed.join(","));
console.log('Board texture',printed.length,printed.slice(0,5));
for(const xy of [[-2618,5960],[-478,1838],[2916,-4759],[2470,2140],[-4800,4910]]){
 const spot=closestJunction(...xy);assert(spot);
 console.log(xy,book.streets[spot.e.id][0],book.streets[spot.other.id][0]);
}
let n=junctions.get(cellKey(cam[0],cam[1]));assert(n.signal);
console.log('graph',streets.length,'edges,',localNodes.length,'active signals');
let stopped=0,moved=0,redCross=0,passesAtCenter=0,overlaps=0,tracked=0;
for(let i=0;i<3601;i++){
 if(i%300===0){
  render();
  console.log('t',Math.round(simTime),cars.length,'vehicles. Visible',models.auto.items.length/8,'cars,',models.walker.items.length/8,'pedestrians');
  let hit=pickBuilding(130,255);
  if(hit)tracked++;
  assert(models.walker.items.length);
  for(let m of Object.values(models))assert(m.items.every(Number.isFinite))
 }
 for(let c of cars){
  assert(Number.isFinite(c.v)&&c.v>=0&&c.v<=19);
  if(c.l.to===n){
   if(c.v<.15)stopped++;
   if(c.v>3)moved++;
   if(c.l.len-c.s<c.v/30){
    passesAtCenter++;if(phaseAt(n,c.l.group)>24){redCross++;console.log("red",simTime,c.l.len,c.l.group,phaseAt(n,c.l.group),c.v,c.l.from.signal)}
   }
  }
 }
 driveStep(1/30);
 if(i%30===0)for(let c of cars)if(c.l.vehicles.some(b=>b!==c&&Math.abs(b.s-c.s)<4.5))overlaps++;
}
console.log({moved,stopped,passesAtCenter,redCross,overlaps,tracked});
assert(moved>0&&stopped>0&&passesAtCenter>0);assert.equal(redCross,0);assert.equal(overlaps,0);assert(tracked>0);
const before=simTime;simRate=0;simulate(.1);assert.equal(simTime,before);
for(const shot of [[-2605,6020,2750,32,15,118],[-486,1851,1880,25,12,191],[-1445.5,4742,128,20,60,2]]){
 cam=shot;day=1;
 for(let i=0;i<8;i++)render();
 let hits=0;
 for(let x=140;x<CW;x+=235)for(let y=72;y<CH;y+=177)if(pickBuilding(x,y))hits++;
 console.log('Simulated building picks',hits);assert(hits>0)
}
`,{geo:geo.buffer.slice(geo.byteOffset,geo.byteOffset+geo.length),data,printed,document:{querySelector:()=>({getContext:()=>gl}),createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(t){printed.push(t)}})})},assert,console});
