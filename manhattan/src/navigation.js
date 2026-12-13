// Project the harbor and island perimeter inside the usable area of the screen.
function islandFit(width,height,fov){
 const points=[[-5540,8530],[-5370,8240],[-3130,7100],[-2250,6940],[-3650,5030],[-3080,2230],[-2400,1050],[-1410,-1850],[225,-5380],[3380,-11350],[4250,-12680],[5020,-12640],[5750,-12050],[5890,-11500],[4570,-8050],[4510,-5300],[3210,-3090],[2040,330],[700,3520],[140,5480]];
 const wide=width/height>1.13;
 const az=wide?-60:25, pitch=wide?49:74, a=az*Math.PI/180, e=pitch*Math.PI/180;
 const sh=Math.sin(a),ch=Math.cos(a),st=Math.sin(e),ct=Math.cos(e);
 const focusU=wide?.48:.46;
 const focusV=wide?.475:height<660?.38:.42;
 const margin=Math.min(.15,94/width);
 const right=1-Math.min(.235,82/width), bottom=1-Math.min(wide?.22:.367,(wide?152:223)/height);
 const top=Math.min(.23,(wide?87:72)/height);
 const coords=points.map(([x,z])=>[x*ch+z*sh,x*sh-z*ch]);
 const mid=j=>.5*(Math.min(...coords.map(p=>p[j]))+Math.max(...coords.map(p=>p[j])));
 const centerU=mid(0),centerV=mid(1),fl=height*fov*.5;
 let d=6400,u,v;
 for(;d<52500;d+=80){
   u=centerU-(focusU-.5)*width*d/fl;
   v=centerV-(.5-focusV)*height*d/(fl*st);
   if(coords.every(([s,t])=>{
     let k=fl/(d+(t-v)*ct);
     let x=.5+(s-u)*k/width,y=.5-(t-v)*st*k/height;
     return k>0&&x>margin&&x<right&&y>top&&y<bottom
   }))break
 }
 return [u*ch+v*sh,u*sh-v*ch,d,az,pitch,0]
}
function matchScore(row,q,camera){
 const featured=row[3]==='View',numbered=/\d/.test(q);
 const exact=row.key===q||row.alias===q;
 const prefix=row.key.startsWith(q)||row.alias.startsWith(q);
 const value=exact?0:featured&&!numbered?1:prefix?2:3;
 const distance=Math.hypot(row[1]-camera[0],row[2]-camera[1]);
 return value+(featured?0:.16)+(row[3]==='Station'?.15:0)+Math.min(1,distance/25000)*.08
}
let overviewPose;
function targetShot(n){
 if(n===shots.length-1)return overviewPose.slice();
 let v=shots[n][2].slice();
 if(CW/CH<1.05)v[2]*=1.22;
 return v
}
