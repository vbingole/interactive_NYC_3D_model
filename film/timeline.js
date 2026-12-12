let timeline=[];
for(let frame=0;frame<=684;frame++){
 shot(frame/24);timeline.push([time,...cam,...trainPos(time),traffic(time)])
}
require('fs').writeFileSync('timeline.json',JSON.stringify(timeline));
