const assert=require('node:assert/strict');
const events={},elements={};
function mockEl(){return {onpointerdown:null,setPointerCapture(){},addEventListener(k,fn){events[k]=fn},getContext(){return proxy},setAttribute(){},querySelector:()=>mockEl(),style:{},classList:{add(){},remove(){},toggle(){}}}}
let document={querySelector:k=>elements[k]??=mockEl(),querySelectorAll:()=>[mockEl(),mockEl(),mockEl()],addEventListener(k,fn){events[k]=fn},body:mockEl()};
let window=document;
let Image=class {decode(){return Promise.resolve()}};
let report=e=>{throw e};
let requestAnimationFrame=()=>{};
