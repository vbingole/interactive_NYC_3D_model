// Geometry and motion smoke test. CPU functions run unchanged, GPU calls are stubbed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
process.chdir(__dirname+'/..');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
let printed=[];let geo=zlib.gunzipSync(fs.readFileSync('assets/geometry.gz')),data=JSON.parse(zlib.gunzipSync(fs.readFileSync('assets/places.gz')));
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getActiveUniform:()=>({name:'time'}),checkFramebufferStatus:()=>99,FRAMEBUFFER_COMPLETE:99},{get:(a,k)=>a[k]||(()=>({}))});
const src=['earcut.min','render','mesh','monuments','landmarks','navigation','signs','streets','lighting','actors','life','frontages','guide'].map(read).join('\n');

const app=read('app'),views=vm.runInNewContext(app.slice(app.indexOf('const shots='),app.indexOf('let index='))+';shots');
vm.runInNewContext(src+`
dem=terrain;book=data;parseMap(geo);CW=1440;CH=800;
assert.equal(specialPaths.size,modeledIDs.size);
for(const tile of tiles)for(const list of tile.lods)for(let i=0;i<list.length;i+=5)
 assert(!modeledIDs.has(book.info[infoAt.get(list[i])][0]));
// Test the actual triangles. Cast rays through the portal from its local front.
function probe([x,z,theta],depth){
 const c=cos(theta),s=sin(theta),faces=[];
 for(let i=0;i<used;i+=24){
  const points=[i,i+8,i+16].map(j=>{
   let dx=verts[j]-x,dz=verts[j+2]-z;
   return [dx*c+dz*s,verts[j+1],dz*c-dx*s]
  });
  if(points.every(q=>q[2]>depth)||points.every(q=>q[2]<-depth))continue;
  const area=cross(...points);
  if(abs(area)>1e-7)faces.push([...points,area])
 }
 return (u,y)=>faces.some(([a,b,c,t])=>{
  const p=[u,y],r=cross(b,c,p)/t,s=cross(c,a,p)/t,k=1-r-s;
  return min(r,s,k)>-1e-6&&abs(a[2]*r+b[2]*s+c[2]*k)<depth
 })
}
used=0;washingtonArch();
const stone=probe(washington,5);
for(let x of [-4.1,-2,0,2,4.1])for(let y of [1.7,5,8,10])assert(!stone(x,y),'blocked arch '+x+','+y);
assert(!stone(0,14)&&stone(0,14.5)&&stone(0,22.3)&&!stone(0,22.55));
for(let s of [-1,1])assert(stone(6.3*s,3)&&stone(3.8*s,13));
used=0;cityGates();
for(let gate of [[-1276.2,5519.6,-.402],[5453.9,-11720.4,-.799]]){
 const hit=probe(gate,5);assert(!hit(0,2)&&hit(0,gate[0]<0?14:8));
}
used=0;bridge(bridges[0]);
const [,x,z,X,Z,,,,,,,towers]=bridges[0],angle=atan2(Z-z,X-x);
for(let t of towers){
 const hit=probe([x+t*cos(angle),z+t*sin(angle),angle+PI/2],9);
 for(let u of [-8.43,8.43])assert(!hit(u,45)&&!hit(u,70)&&hit(u,77));
 assert(hit(0,55))
}
let openings=0;
for(const plan of Object.values(book.plans))for(const rings of plan){
 const {vertices,holes}=earcut.flatten(rings);
 const error=earcut.deviation(vertices,holes,2,earcut(vertices,holes));
 assert(error<.00001,'roof area error '+error);
 openings+=holes.length
}
assert.equal(openings,1378);
assert.equal(Object.keys(book.municipal).length,585);
console.log('Pass:',specialPaths.size,'overrides, three gates, four bridge openings,',openings,'courtyard rings and 585 roof measurements.');
visibleTiles=tiles.map(t=>{t.mesh=true;t.level=2;return [t,2]});
let checked=0;
for(const [j,[name,desc,p]] of views.entries()){
 if(![1,3,5,6,7,10,12,14,23,24,25,26,27,28,29,30,31,32].includes(j))continue;
 for(const factor of [1,1.22]){
  cam=p.slice();cam[2]*=factor;camera();let hit=pickBuilding(CW/2,CH/2);
  if(hit&&hit[7]<cam[2]*.945)console.log('Occluded:',name,factor,hit[7],book.info[infoAt.get(hit[0])].slice(0,2));
  else checked++
 }
}
assert.equal(checked,36);
console.log('Pass:',checked,'landmark camera sightlines, including portrait distances.');
`,{views,terrain:zlib.gunzipSync(fs.readFileSync('assets/elevation.gz')),geo:geo.buffer.slice(geo.byteOffset,geo.byteOffset+geo.length),data,printed,document:{querySelector:()=>({getContext:()=>gl}),createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(t){printed.push(t)}})})},assert,console});
