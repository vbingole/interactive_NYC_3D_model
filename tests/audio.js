let tones=0;
function param(){return {setTargetAtTime(v){assert(Number.isFinite(v))},setValueAtTime(){},exponentialRampToValueAtTime(v){assert(v>0)}}}
function part(){return {connect(){},start(){},stop(){tones++},gain:param(),frequency:param(),Q:param()}}
window.AudioContext=class {currentTime=0;sampleRate=44100;createBuffer(){return {getChannelData:()=>new Float32Array(15000)}}createBufferSource(){return part()}createOscillator(){return part()}createGain(){return part()}createBiquadFilter(){return part()}async resume(){}};
setImmediate(async()=>{await toggleSound();assert(enabled);for(time=0;time<62;time+=.05)mix.update();assert(tones===16);await toggleSound();assert(!enabled);console.log('Audio event schedule OK')})
