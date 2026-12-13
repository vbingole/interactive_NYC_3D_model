const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
process.chdir(__dirname+'/..');
const page=fs.readFileSync('Manhattan.html','utf8');
for(const [,script] of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script);
const data={};
for(const [,id,b64] of page.matchAll(/<script type="application\/octet-stream" id="(\w+)">([^<]+)<\/script>/g)){
 const raw=Buffer.from(b64,'base64');
 assert.deepEqual(raw,fs.readFileSync('assets/'+id+(id==='ground'?'.png':['wardrobe','surfaces'].includes(id)?'.jpg':'.gz')));
 data[id]=['ground','surfaces','wardrobe'].includes(id)?raw:zlib.gunzipSync(raw);
}
assert.equal(Object.keys(data).length,10);
const signs=JSON.parse(data.signs),places=JSON.parse(data.places);
let count=0,locations=0;
for(const [key,sites] of Object.entries(signs.cells)){
 for(const [x,z,...ids] of sites){
  assert.equal(key,[Math.floor(x/200),Math.floor(z/200)].join(','));
  assert.equal(ids.length,new Set(ids).size);
  for(const i of ids)assert.ok(signs.codes[i]);
  count+=ids.length;locations++;
 }
}
assert.equal(count,signs.records);assert.equal(locations,signs.locations);
const app=fs.readFileSync('src/app.js','utf8'),renderer=fs.readFileSync('src/render.js','utf8');
const code=fs.readFileSync('src/navigation.js','utf8')+'\n'+renderer.slice(renderer.indexOf('const {cos'),renderer.indexOf('function unproject'))+app.slice(app.indexOf('const shots='),app.indexOf('let index='))+app.slice(app.indexOf('function normalize'),app.indexOf('function showResults'));
const run=vm.runInNewContext(code+`
let searchRows=[];catalogue();
returnValue={
 top(q){q=normalize(q);return searchRows.filter(r=>r.key.includes(q)||r.alias.includes(q)).sort((a,b)=>matchScore(a,q,[0,0])-matchScore(b,q,[0,0]))[0][0]},
 check(w,h){CW=w;CH=h;cam=islandFit(w,h,2.13);camera();return [[-5449,8412],[-3021,6906],[4750,-11361],[4910,-12640],[1400,-1599]].map(([x,z])=>project(x,0,z))}
}`,{book:places});
for(const [q,name] of Object.entries({'Liberty':'Statue of Liberty','ESB':'Empire State Building','Spring St':'Spring Street','GWB':'George Washington Bridge','Central Park':'Central Park','Washington Sq Arch':'Washington Square Arch','Washington Square Park':'Washington Square Park','Vessel':'Vessel',"St Patrick's Cathedral":'Saint Patrick’s Cathedral','Oculus':'The Oculus','Manhattan Bridge Arch':'Manhattan Bridge Arch','Seaman-Drake Arch':'Seaman-Drake Arch','Brooklyn Bridge arches':'Brooklyn Bridge arches','Flatiron Building':'Flatiron Building','Guggenheim Museum':'Guggenheim Museum'}))assert.equal(run.top(q),name);
for(const [w,h] of [[1440,778],[1920,1080],[1280,720],[320,568],[390,844],[430,932],[768,1024],[1024,768],[820,1180],[1366,768],[3840,1080],[1000,1000],[844,390],[375,667]]){
 for(const [x,y,d] of run.check(w,h))assert.ok(x>0&&y>0&&x<w&&y<h&&d>0,JSON.stringify([w,h,x,y,d]));
}
console.log('Pass: 10 embedded assets, 14 viewport sizes, 15 landmark queries,',count,'sign entries across',locations,'sites.');
// Render the SoHo sign overlay with the actual camera and mock canvas measurements.
const test=fs.readFileSync('src/signs.js','utf8')+'\n'+renderer.slice(renderer.indexOf('const {cos'),renderer.indexOf('function unproject'))+app.slice(app.indexOf('function room'),app.indexOf('function paintLabels'));
const labels=vm.runInNewContext(test+`
CW=1440;CH=778;cam=[-1446,4742,180,24,68,3];camera();
const labels=[];paintSigns(180);labels`,{book:{dot:signs},ctx:new Proxy({measureText:s=>({width:7*s.length})},{get:(o,k)=>o[k]||(()=>{})})});
const text=labels.filter(a=>a[2]>14),dots=labels.filter(a=>a[2]===14);
assert.ok(text.length&&dots.length);
for(const [u,v] of dots) for(const [x,y,w,h] of text) assert.ok(Math.abs(u-x)>=w/2+3||Math.abs(v-y)>=h/2+3);
assert.ok(text.some(t=>t[4].site.slice(2).some(i=>signs.codes[i][1]==='SPRING ST')));
console.log('Spring Street sign overlay passed with',text.length,'labels and',dots.length,'dots.');
