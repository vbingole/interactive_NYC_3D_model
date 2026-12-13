import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const base=new URL('../../../work/cache/v4/',import.meta.url),stage=new URL('staging/',base);
const lib=new URL('node_modules/three/examples/jsm/',stage);
const T=await import(new URL('node_modules/three/build/three.module.js',stage));
const {GLTFLoader}=await import(new URL('loaders/GLTFLoader.js',lib));
const {MeshoptDecoder}=await import(new URL('libs/meshopt_decoder.module.js',lib));
globalThis.self=globalThis;globalThis.ProgressEvent=class{};
async function diffuse(j,bin){
 const img=j.images[j.textures[0].extensions.KHR_texture_basisu.source],v=j.bufferViews[img.bufferView];
 fs.copyFileSync(new URL('libs/basis/basis_transcoder.js',lib),new URL('basis.cjs',stage));
 const B=await createRequire(stage.href+'convert.js')('./basis.cjs')({wasmBinary:fs.readFileSync(new URL('libs/basis/basis_transcoder.wasm',lib))});
 B.initializeBasis();
 const k=new B.KTX2File(new Uint8Array(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)));
 if(!k.startTranscoding())throw Error('basis');
 const rgba=new Uint8Array(k.getImageTranscodedSizeInBytes(0,0,0,13));
 if(!k.transcodeImage(rgba,0,0,0,13,0,-1,-1))throw Error('transcode');
 execFileSync('python3',['-c',`from PIL import Image; import sys;Image.frombytes("RGBA",(${k.getWidth()},${k.getHeight()}),sys.stdin.buffer.read()).convert("RGB").save("assets/wardrobe.jpg",quality=95)`],{input:rgba});
 k.close();k.delete()
}
let out=[];
for(const name of ['casual-walker','yellow-taxi','city-taxi','suv','delivery-van','family-sedan']){
 const human=name==='casual-walker',file=fs.readFileSync(new URL(name+'.glb',base)),len=file.readUInt32LE(12),j=JSON.parse(file.subarray(20,20+len)),bin=file.subarray(28+len);
 if(human)await diffuse(j,bin);
 for(const prop of ['extensionsRequired','extensionsUsed'])j[prop]=j[prop].filter(x=>x!=='KHR_texture_basisu');
 delete j.images;delete j.textures;
 j.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64');
 const scene=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(j,(k,v)=>/texture/i.test(k)?undefined:v),'');
 const mixer=new T.AnimationMixer(scene.scene);
 if(human)mixer.clipAction(T.AnimationClip.findByName(scene.animations,'walk')).play();
 const obj=scene.scene;obj.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(obj,true);console.log(name,box.min.toArray(),box.max.toArray());
 for(let frame=0;frame<(human?21:1);frame++){
  if(human){
   const clip=T.AnimationClip.findByName(scene.animations,frame===20?'idle':'walk');
   if(frame===20){mixer.stopAllAction();mixer.clipAction(clip).play()}
   mixer.setTime(frame/20*clip.duration);obj.updateMatrixWorld(true)
  }
  const vertices=[],idx=[];
  obj.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,a=g.attributes,mat=m.material,key=mat.name,offset=vertices.length/12;
   const nmat=new T.Matrix3().getNormalMatrix(m.matrixWorld),p=new T.Vector3(),n=new T.Vector3();
   const tint=mat.color.clone().convertLinearToSRGB().toArray();
   let wheel=m;while(wheel&&!/^wheel_/i.test(wheel.name))wheel=wheel.parent;
   const code=human?7:/^paint/.test(key)&&name!=='yellow-taxi'?1:/glass|lens/.test(key)?2:/light_front|projector|sign_glow/.test(key)?3:/lamp_red|light_rear/.test(key)?4:/chrome|rim/.test(key)?5:0;
   const pivot=wheel?new T.Box3().setFromObject(wheel,true).getCenter(new T.Vector3()):new T.Vector3();
   const before=vertices.length;
   for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i);
    if(m.isSkinnedMesh)m.applyBoneTransform(i,p);
    p.applyMatrix4(m.matrixWorld);
    n.fromBufferAttribute(a.normal,i).applyNormalMatrix(nmat);
    vertices.push(p.z,p.y,-p.x,n.z,n.y,-n.x,...(human?[a.uv.getX(i),a.uv.getY(i),0]:tint),code,pivot.z,pivot.y)
   }
   if(human){
    const temp=new T.BufferGeometry(),pos=[];
    for(let i=before;i<vertices.length;i+=12)pos.push(...vertices.slice(i,i+3));
    temp.setAttribute('position',new T.Float32BufferAttribute(pos,3));temp.setIndex(g.index);temp.computeVertexNormals();
    const norm=temp.attributes.normal.array;
    for(let i=0;i<norm.length;i++)vertices[before+12*Math.floor(i/3)+3+i%3]=norm[i]
   }
   for(let i=0;i<(g.index?.count??a.position.count);i++)idx.push(offset+(g.index?.getX(i)??i))
  });
  if(vertices.some(x=>!Number.isFinite(x)||Math.abs(x)>=8))throw Error('range');
  out.push(Buffer.from(new Uint32Array([vertices.length,idx.length]).buffer),Buffer.from(Int16Array.from(vertices,x=>Math.round(x*4096)).buffer),Buffer.from(new Uint32Array(idx).buffer))
 }
}
fs.writeFileSync('assets/actors.gz',gzipSync(Buffer.concat(out),{level:9}))
