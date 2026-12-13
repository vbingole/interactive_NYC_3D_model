// Film edition. The frame clock and cameras are independent of display refresh.
// Each shot is [first frame, last frame exclusive, pose A, pose B, light A, light B].
const edit=[
 [0,90,[-2570,6030,2950,19,13,140],[-2608,5968,1990,41,14.5,138],0,0],
 [90,150,[-5449,8412,177,10,12,49],[-5449,8412,143,33,9,53],1,1],
 [150,210,[-1548.25,6411,151,136.3,6,57],[-1548.25,6411,84,136.3,3,57],1,1],
 [210,270,[-1444.15,3749.65,52,54,11,9],[-1444.15,3749.65,38,31,3,10.4],1,1],
 [270,360,[-1445.5,4742,34,21,9,1.75],[-1445.5,4742,14.7,13,4.6,1.48],1,0],
 [360,390,'network'],
 [390,450,'platform'],
 [450,510,'ride'],
 [510,570,[1215,-1932,4640,192,44,80],[1170,-1810,3360,213,33,70],1,1],
 [570,630,[-478,1838,966,12,18,209],[-478,1838,845,32,15,214],1,0],
 [630,720,[-2450,6210,2280,-61,11,108],[-2470,6130,3180,-43,10,138],0,0]
];
async function film(){
 const proof=PROOF_MODE,output=document.createElement('canvas');
 output.width=1920;output.height=1080;
 const g=output.getContext('2d',{alpha:false}),trainCanvas=document.createElement('canvas');
 g.imageSmoothingQuality='high';
 const drawMap=subwayExplorer(...JSON.parse(new TextDecoder().decode(await inflate('network'))));
 const frames=proof?edit.flatMap(([a,b])=>[a,Math.floor((a+b)/2),b-1]):Array.from({length:720},(_,i)=>i);
 let station,lastCut=-1;
 for(const n of frames){
  const [cut,end,a,b,d0,d1]=edit.find(row=>row[0]<=n&&n<row[1]),t=(n-cut)/(end-cut),u=mix(t,smooth(t),.18);
  clock=n/24;let source=cvs;
  if(a==='network'){
   source=drawMap(.047*5.8**u,clock)
  }else if(typeof a==='string'){
   if(!station){
    station=makeStation(trainCanvas);
    station.signs('Spring St','6','#00933c','Pelham Bay Park','Bleecker St')
   }
   const ride=a==='ride',phase=ride?19.2+t*7:4.7+t*7.3;
   if(cut!==lastCut)station.view(ride?2:0);
   if(ride)station.aim(-.31+.63*u,.025,76-7*u);
   else station.aim(-.095+.2*u,.023,65-8*u);
   const {pos,doors}=trainMotion(phase);station.draw(clock,pos,doors,phase);
   source=trainCanvas
  }else{
   cam=a.map((v,j)=>mix(v,b[j],u));goal=cam.slice();
   day=mix(d0,d1,smooth(clamp((t-.18)/.63,0,1)));
   if(lastCut!==cut)for(let i=0;i<12;i++)simulate(1/30);
   simulate(1/24);render()
  }
  lastCut=cut;
  g.drawImage(source,0,0,1920,1080);
  const data=await new Promise(done=>output.toBlob(done,'image/jpeg',.97));
  if(!data||!(await fetch('/RENDER_KEY/'+n,{method:'POST',body:data})).ok)throw Error('Frame '+n+' failed');
  if(n%6===0||proof)$('#status').textContent='Rendering frame '+(n+1)+' of 720';
 }
 $('#status').textContent=proof?'Storyboard complete':'720 frames complete'
}
