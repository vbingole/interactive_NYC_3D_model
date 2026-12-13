"""Bundle all city data and the optional original SoHo model into one local HTML file."""
from pathlib import Path
from base64 import b64encode
import sys,gzip
base=Path(__file__).resolve().parent
source=base/'src'
if len(sys.argv)>1:
 (base/'assets/soho.gz').write_bytes(gzip.compress(Path(sys.argv[1]).read_bytes(),mtime=0))
def data(name):
 return '<script type="application/octet-stream" id="'+name.split('.')[0]+'">'+b64encode((base/'assets'/name).read_bytes()).decode()+'</script>'
content='\n'.join(data(n) for n in ['ground.png','geometry.gz','places.gz','signs.gz','soho.gz','elevation.gz','network.gz','actors.gz','surfaces.jpg','wardrobe.jpg'])
code='\n'.join((source/(n+'.js')).read_text() for n in ['render','mesh','monuments','landmarks','navigation','signs','streets','lighting','actors','life','frontages','guide','station','metro','controls','app'])
assert '</script' not in code.lower()
page=(source/'page.html').read_text().replace('<!-- SCRIPTS -->',content+'\n<script>/*\n'+(base/'THREE-LICENSE.txt').read_text()+'*/\n'+(source/'three.min.js').read_text()+'\n;/*'+(base/'EARCUT-LICENSE.txt').read_text()+'*/\n'+(source/'earcut.min.js').read_text()+'</script>\n<script>\n'+code+'\n</script>')
(base/'Manhattan.html').write_text(page)
print('Manhattan.html',len(page.encode()),'bytes')
