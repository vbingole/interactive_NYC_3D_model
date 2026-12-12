const fs=require('fs'),args=process.argv.slice(2),innerWidth=+args[2]||1300,innerHeight=+args[3]||930,devicePixelRatio=1;
let cmds=[],idx=0;
const proxy=new Proxy({},{get(o,k){
 if(k===k.toUpperCase())return k;
 return (...a)=>{
 if(k==='getShaderParameter'||k==='getProgramParameter')return true;
 if(k==='checkFramebufferStatus')return 'FRAMEBUFFER_COMPLETE';
 if(k==='bufferData'&&process.env.RECORD_FRAMES==='1'){let name='b'+idx+'.bin'; fs.writeFileSync(name,Buffer.from(a[1].buffer));a[1]=name}
 let result=(k.startsWith('create')||k==='getUniformLocation')?'$'+(++idx):undefined;
 cmds.push([k,...a,result]);return result
 }
}})
let document={querySelector(){return {getContext(){return proxy}}}};
