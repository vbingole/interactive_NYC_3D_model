from ctypes import *
import os,glob
candidates = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-mac-*/')))
path = os.environ.get('ANGLE_DIR') or (candidates[-1] if candidates else None)
if not path:
 raise SystemExit('Set ANGLE_DIR to the folder containing libEGL.dylib, libGLESv2.dylib and vk_swiftshader_icd.json')
path = os.path.join(path, '')
os.environ['RECORD_FRAMES'] = '1'
os.environ['VK_ICD_FILENAMES']=path+'vk_swiftshader_icd.json'
e=CDLL(path+'libEGL.dylib')
g=CDLL(path+'libGLESv2.dylib')
p=c_void_p
I=c_int
def arr(*a):return (I*len(a))(*a)
def ptr(a,*args):
 a.restype=p
 return p(a(*args))
d=ptr(e.eglGetPlatformDisplay,0x3202,None,(c_longlong*5)(0x3203,0x3450,0x3209,0x3487,0x3038))
print(d,e.eglInitialize(d,None,None),hex(e.eglGetError()))
cc=p()
print(e.eglChooseConfig(d,arr(0x3033,1,0x3040,64,0x3025,24,0x3024,8,0x3023,8,0x3022,8,0x3038),byref(cc),1,byref(I())),cc)
c=ptr(e.eglCreateContext,d,cc,None,arr(0x3098,3,0x3038))
s=ptr(e.eglCreatePbufferSurface,d,cc,arr(0x3057,2500,0x3056,1700,0x3038))
print(c,s,e.eglMakeCurrent(d,s,s,c),hex(e.eglGetError()))
g.glGetString.restype=c_char_p
print(g.glGetString(0x1f01))
from PIL import Image
import json,io,base64,sys
ids={None:0}
consts=dict(ARRAY_BUFFER=34962,STATIC_DRAW=35044,FLOAT=5126,FRAMEBUFFER=36160,TEXTURE_2D=3553,RGBA8=32856,RGBA=6408,UNSIGNED_BYTE=5121,DEPTH_COMPONENT24=33190,DEPTH_COMPONENT=6402,UNSIGNED_INT=5125,TEXTURE_MIN_FILTER=10241,TEXTURE_MAG_FILTER=10240,LINEAR=9729,NEAREST=9728,TEXTURE_WRAP_S=10242,TEXTURE_WRAP_T=10243,CLAMP_TO_EDGE=33071,COLOR_ATTACHMENT0=36064,DEPTH_ATTACHMENT=36096,FRAGMENT_SHADER=35632,VERTEX_SHADER=35633,TRIANGLES=4,DEPTH_TEST=2929,ONE=1,BLEND=3042)
tex=I()
g.glGenTextures(1,byref(tex));g.glBindTexture(35866,tex)
sources=json.loads(open('assets.js').read().split('=',1)[1].strip()[:-1])
g.glTexStorage3D(35866,10,32856,512,512,len(sources))
for j,v in enumerate(sources):
 raw=Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA').tobytes()
 g.glTexSubImage3D(35866,0,0,0,j,512,512,1,6408,5121,raw)
g.glGenerateMipmap(35866)
def execute(ops):
 global w,h
 for k,*a,ret in ops:
  a=[ids.get(v,consts.get(v,v)) if not isinstance(v,list) else v for v in a]
  name=k[0].upper()+k[1:]
  if k.startswith('create') and k not in ['createProgram','createShader']:
   x=I();getattr(g,'glGen'+k[6:]+'s')(1,byref(x));ids[ret]=x.value;continue
  if k=='bufferData':
   data=open(a[1],'rb').read();a=[a[0],len(data),data,a[2]]
  if k=='shaderSource':a=[a[0],1,byref(c_char_p(a[1].encode())),None]
  if k=='getUniformLocation':a[1]=a[1].encode()
  if k=='activeTexture':a=[33984+int(a[0][-1])]
  if k=='clear':a=[16640]
  if k=='vertexAttribPointer':a[-1]=p(a[-1])
  if k in ('uniform1f','uniform2f'):a=[a[0]]+list(map(c_float,a[1:]))
  if k in ('uniform3fv','uniform4fv','uniformMatrix4fv'):
   data=a[-1];a=[a[0],1 if len(a)==3 else len(data)//int(k[7])]+a[1:-1]+[(c_float*len(data))(*data)]
  if k=='viewport':w,h=a[-2:]
  val=getattr(g,'gl'+name)(*a)
  if k in ('compileShader','linkProgram'):
   log=create_string_buffer(4096);getattr(g,'glGet'+('Shader' if k=='compileShader' else 'Program')+'InfoLog')(a[0],4096,None,log)
   if log.value:print(log.value)
  if ret:ids[ret]=val
  err=g.glGetError()
  if err: print(k,err);sys.exit(1)
import subprocess,time
from pathlib import Path
root=Path('reel')
root.mkdir(exist_ok=True)
proc=subprocess.Popen(['node','shot.cjs',*sys.argv[1:]],stdout=subprocess.PIPE,bufsize=2**20)
execute(json.loads(proc.stdout.readline())); w=int(sys.argv[3]); h=int(sys.argv[4])
buf=create_string_buffer(w*h*4)
start=time.time()
for count,line in enumerate(proc.stdout):
 idx,commands=json.loads(line)
 execute(commands)
 g.glReadPixels(0,0,w,h,6408,5121,buf)
 img=Image.frombytes('RGBA',(w,h),buf.raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
 img.save(root/('%05d.jpg'%idx),quality=97,subsampling=0)
 if count<4 or count%12==11:print(idx,count+1,round(time.time()-start,3),flush=True)
assert proc.wait()==0
