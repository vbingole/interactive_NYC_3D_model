// Run each group with a fresh simulation. Browser and WebGL calls are mocked.
const {read, embeddedTextures, assemble} = require('../build.cjs');
const assert = require('node:assert/strict');
process.chdir(require('node:path').join(__dirname, '..'));
delete process.env.RECORD_FRAMES;
assert(assemble() === read('index.html'), 'Run node build.cjs to refresh index.html');
const preamble = read('film/probe.js').split('let document=')[0] + read('tests/mocks.js');
const code = preamble + embeddedTextures() + read('src/scene.js') + read('src/tour-controls.js');
for (const group of ['controls', 'tour', 'audio']) {
  new Function('require', code + '\n' + read('tests/' + group + '.js'))(require);
}
