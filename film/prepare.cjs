// Use the same simulation and spline as the self-contained WebGL page.
const fs = require('node:fs');
const path = require('node:path');
const {read, embeddedTextures} = require('../build.cjs');
const build = path.join(__dirname, 'build');
fs.mkdirSync(build, {recursive: true});
const scene = read('src/scene.js');
const controls = read('src/tour-controls.js');
const start = controls.indexOf('const keys=');
const end = controls.indexOf('function showTour(');
if (start < 0 || end <= start) throw Error('Could not locate tour keyframes');
const shot = controls.slice(start, end);
const prefix = read('film/probe.js') + scene;
const frames = "resize();fs.writeSync(1,JSON.stringify(cmds)+'\\n');cmds=[];\n";
fs.writeFileSync(path.join(build, 'assets.js'), embeddedTextures());
fs.writeFileSync(path.join(build, 'shot.cjs'), prefix + frames + shot + read('film/frames.js'));
fs.writeFileSync(path.join(build, 'clock.cjs'), prefix + shot + read('film/timeline.js'));
