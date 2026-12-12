setImmediate(()=>{
 const poses=JSON.parse(fs.readFileSync('tests/camera.json'));
 startTour();assert(touring);assert(!paused);assert.equal(view,0);
 for(let i=0;i<=684;i++){
  if(i)advanceTour(1/24);
  for(let k=0;k<7;k++)assert(Math.abs([time,...cam][k]-poses[i][k])<1e-8);
 }
 advanceTour(.001);assert.equal(touring,false);
 startTour();advanceTour(14.9);let before=cam.slice();
 drag(10,0,false);assert(!touring);assert.equal(view,2);assert.deepEqual(cam,before);
 startTour();advanceTour(7.02);zoom(.8);assert(!touring);assert.equal(view,1);
 startTour();advanceTour(7.4);select(2);assert(!touring);assert.equal(view,2);
 startTour();advanceTour(1);play();assert(paused);
 tick(230);assert.equal(tourTime,1);play();tick(245);assert(tourTime>1);endTour()
 console.log('PASS 685 reference poses, playback end, pause/resume, camera handoff, touch zoom, shortcuts');
})
