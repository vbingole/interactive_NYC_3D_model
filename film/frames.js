let tag=+args[0],n=+args[1],fps=+args[4]||24;
let list=args[5]?args[5].split(',').map(Number):Array.from({length:n},(_,k)=>k+tag);
for(let j of list){
 shot(j/fps);
 render();
 fs.writeSync(1,JSON.stringify([j,cmds])+'\n');cmds=[];
}
