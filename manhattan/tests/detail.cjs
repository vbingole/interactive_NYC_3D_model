const fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
const load=k=>zlib.gunzipSync(fs.readFileSync('assets/'+k+'.gz')),js=k=>fs.readFileSync('src/'+k+'.js','utf8');
let [stops,routes,patterns]=JSON.parse(load('network')),ids=new Set(),lines=new Set();
assert.equal(Object.keys(stops).length,496);
for(let [r,seq,shape] of patterns){
 assert.ok(routes[r]&&seq.length>=2&&shape.length>=2);lines.add(r);
 assert.equal(new Set(seq).size,seq.length);
 for(let k of seq){assert.ok(stops[k]);ids.add(k)}
 for(let dir of [1,-1]){
  let n=0,i=0;
  while(i<2*(seq.length-1)){
   if(!seq[n+dir])dir*=-1;
   n+=dir;assert.ok(stops[seq[n]]);i++;
  }
  assert.equal(n,0)
 }
}
assert.equal(ids.size,496);assert.equal(lines.size,Object.keys(routes).length);
const lex=patterns.find(([r])=>r==='6')[1];assert.equal(stops[lex[lex.indexOf('638')+1]][0],'Bleecker St');
let renderer=js('render'),metro=js('metro'),actors=js('actors');
const {height,train,models}=vm.runInNewContext(renderer.slice(renderer.indexOf('const {cos'),renderer.indexOf('function camera'))+metro.slice(0,metro.indexOf('let metroLoad'))+actors.slice(actors.indexOf('function readModels'),actors.indexOf('async function loadDetail'))+`
dem=grid;({height:heightAt,train:trainMotion,models:readModels(mesh)})`,{grid:load('elevation'),mesh:Uint8Array.from(load('actors')).buffer});
assert.equal(models.length,26);
for(let {data,indices} of models){
 assert.equal(data.length%12,0);assert.equal(indices.length%3,0);
 assert.ok(indices.every(i=>i<data.length/12))
}
assert.equal(height(-3450,1327),0);
assert.ok(height(4615,-11911)>height(-1447,4742));
let old=-Infinity;
for(let i=-600;i<3400;i++){
 let {doors,pos}=train(i/100);assert.ok(pos>=old);old=pos;
 assert.ok(doors>=0&&doors<=1);if(doors>0)assert.equal(pos,0);
 if(i>=1152&&i<1374)assert.equal(doors,1)
}
console.log('Pass:',lines.size,'route IDs,',patterns.length,'trip patterns,',ids.size,'stations, terrain,',models.length,'meshes, door and motion timing');
