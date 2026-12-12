// Rebuild the offline page with Node alone. Use --textures for freshly generated artwork.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');

function embeddedTextures() {
  const page = read('index.html');
  const line = page.split('\n').find(s => s.startsWith('const sources='));
  assert(line, 'Missing embedded assets. Run python3 src/textures.py and node build.cjs --textures');
  return line + '\n';
}

function assemble(assets = embeddedTextures()) {
  const images = JSON.parse(assets.trim().slice('const sources='.length, -1));
  assert.equal(images.length, 64);
  assert(images.every(uri => uri.startsWith('data:image/jpeg;base64,')));
  const js = assets + read('src/scene.js') + read('src/tour-controls.js');
  new (require('node:vm').Script)(js);
  const template = read('src/page.html');
  assert(template.includes('/* INSERT_SCENE */'));
  return template.replace('/* INSERT_SCENE */', () => js);
}

if (require.main === module) {
  const output = assemble(process.argv.includes('--textures') ? read('build/assets.js') : undefined);
  if (process.argv.includes('--check')) {
    assert(output === read('index.html'), 'The offline page is out of sync. Run node build.cjs');
    console.log('index.html matches the source and contains 64 embedded textures');
  } else {
    fs.writeFileSync(path.join(__dirname, 'index.html'), output);
    console.log('Built index.html');
  }
}
module.exports = {read, embeddedTextures, assemble};
