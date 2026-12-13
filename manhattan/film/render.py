"""Serve a local film edition of the checked-in scene and save frame-accurate JPEGs."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse,re,secrets
base=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--proof',action='store_true')
parser.add_argument('--port',type=int,default=58441)
args=parser.parse_args()
out=base/'build'/('proof' if args.proof else 'frames')
out.mkdir(exist_ok=True,parents=True)
token=secrets.token_hex(20)
def page():
 s=(base.parent/'Manhattan.html').read_text()
 def change(a,b):
  nonlocal s
  if a not in s:raise ValueError(a)
  s=s.replace(a,b)
 change('CW=innerWidth;CH=innerHeight;px=min(devicePixelRatio||1,2,sqrt(1920000/(CW*CH)));','CW=1920;CH=1080;px=1.5;')
 change('renderer.setPixelRatio(min(devicePixelRatio||1,1.6,sqrt(2000000/(innerWidth*innerHeight))));','renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);')
 change('if(canvas.clientWidth!==innerWidth||canvas.clientHeight!==innerHeight)renderer.setSize(innerWidth,innerHeight);','')
 change('cam3.aspect=innerWidth/innerHeight;', 'cam3.aspect=16/9;')
 change('return {draw,view,signs:', 'return {draw,view,aim:(y,p,z)=>{yaw=y;pitch=p;zoom=z},signs:')
 change('let w=innerWidth,h=innerHeight,dpr=min(2,devicePixelRatio||1),[ox,oy]=offset(),g=context;', 'let w=1280,h=720,dpr=1.5,ox=640,oy=360,g=context;')
 change(' function advance(){',""" return (f,seconds)=>{t=seconds;selected='638';line=family(selected).find(l=>l[0]==='6');center(selected,f);paint();return map};
 function advance(){""")
 change('reach=max(1800,','reach=max(cam[0]===-5449?9000:1800,')
 change('frame%3===0','true')
 change('cost<230000','true')
 change("$('#loading').style.opacity='0';setTimeout(()=>{$('#loading').hidden=true},500);requestAnimationFrame(tick)","await film()")
 change('init().catch(report);',(base/'film.js').read_text().replace('PROOF_MODE',str(args.proof).lower()).replace('RENDER_KEY',token)+'\ninit().catch(report);')
 return s.encode()
class Capture(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path!='/':return self.send_error(404)
  data=page();self.send_response(200);self.send_header('Cache-Control','no-store');self.send_header('Content-Type','text/html;charset=utf-8')
  self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):
  m=re.fullmatch('/'+token+r'/([0-9]{1,3})',self.path)
  size=int(self.headers.get('Content-Length','0'))
  if not m or not 0<size<8000000 or self.headers.get('Content-Type')!='image/jpeg':return self.send_error(400)
  i=int(m[1]);data=self.rfile.read(size)
  if not(data.startswith(b'\xff\xd8') and data.endswith(b'\xff\xd9')):return self.send_error(400)
  (out/f'{i:04d}.jpg').write_bytes(data)
  if i%60==0 or i==719:print('Frame',i,flush=True)
  self.send_response(204);self.end_headers()
print(f'Open http://127.0.0.1:{args.port}/ in a WebGL 2 browser.',flush=True)
ThreadingHTTPServer(('127.0.0.1',args.port),Capture).serve_forever()
