setImmediate(()=>{
 assert.equal(sources.length,64);assert.equal(W,1300);assert.equal(Q,930)
 assert.ok(cmds.some(a=>a[0]==='drawArrays'));
 let t=0;
 tick(1);tick(17);assert(time>0);let before=time;
 $('#pause').onclick();tick(34);assert.equal(time,before);play();
 tabs[2].onclick();assert.equal(view,2);assert.equal(goal[1],-4.83);
 $('#orbit').onclick();tick(58);assert(orbit);
 const old=goal[3];canvas.onpointerdown({pointerId:1,clientX:30,clientY:10});canvas.onpointermove({pointerId:1,clientX:90,clientY:5});assert(!orbit);assert.notEqual(goal[3],old)
 let d=goal[5];events.wheel({preventDefault(){},deltaY:-120});assert(goal[5]<d);
 $('#reset').onclick();assert.deepEqual(goal,presets[2]);
 for(let t=0;t<31;t+=.01){let a=trainPos(t),b=trainPos(t+.01);if(a[1]>0)assert.equal(a[0],11);if(a[0]>-28&&a[0]<66)assert(b[0]>=a[0]);}
 for(let t=0;t<30;t+=.2){animate(t);for(let [[vao,n],p,a] of [...frames,...halos])assert([...p,a,n].every(Number.isFinite))}
 console.log('PASS initialization, camera, zoom, pause, orbit, reset, train state and dynamic transforms')
})
