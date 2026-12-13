from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np, csv, gzip,json,zipfile,io,collections
root=Path(__file__).resolve().parents[1]
src=root.parents[1]/'work/cache/v4'
def pack(name,b):
 (root/'assets'/f'{name}.gz').write_bytes(gzip.compress(b,mtime=0))
atlas=Image.new('RGB',(2048,2048))
for i,material in enumerate(['asphalt_03','pavement_03','red_brick_03','brown_brick_02','concrete_wall_006','aerial_grass_rock','metal_plate','concrete_tiles_02']):
 for j,channel in enumerate(['diff','nor_gl']):
  tile=Image.open(src/f'{material}_{channel}_1k.jpg').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
  atlas.paste(tile,(512*(i%4),512*(i//4+2*j)))
  if not j: print(material, np.asarray(tile).mean(axis=(0,1)).astype(int))
atlas.save(root/'assets/surfaces.jpg',quality=92,subsampling=0)
tiles=np.vstack([np.hstack([np.asarray(Image.open(src/f'{x}-{y}.png'))[:,:,:3] for x in range(1205,1208)]) for y in range(1537,1541)])
dem=tiles.astype(float)@np.array([256,1,1/256])-32768
x=np.arange(512)*32-8176;z=np.arange(768)*32-14320
u=256*((x/84440-73.98+180)*4096/360-1205)-.5
v=256*(2048*(1-np.arcsinh(np.tan(np.radians(40.765-z/111050)))/np.pi)-1537)-.5
print('tile range',u.min(),u.max(),v.min(),v.max())
def sample(t,x,y):
 x=x.clip(0,t.shape[1]-1.01);y=y.clip(0,t.shape[0]-1.01);a=x.astype(int);b=y.astype(int)
 def row(i):return t[i,a]*(1-x+a)+t[i,a+1]*(x-a)
 return row(b)*(1-y+b)+row(b+1)*(y-b)
heights=sample(dem.clip(0,127),u[None,:],v[:,None])
land=np.asarray(Image.open(root/'assets/ground.png').convert('RGB').getchannel(0).resize((512,768),Image.Resampling.BOX))/255
hm=Image.fromarray(np.rint(heights*2*land).astype('uint8')).filter(ImageFilter.GaussianBlur(1.05))
pack('elevation',hm.tobytes())
print('peak',np.asarray(hm).max()/2)
z=zipfile.ZipFile(src/'subway.zip')
def rows(k):return csv.DictReader(io.TextIOWrapper(z.open(k+'.txt'),encoding='utf-8-sig',newline=''))
def xy(a,b):return [round((float(a)+73.98)*84440),round((40.765-float(b))*111050)]
stations={}
for r in csv.DictReader(open(src/'rows.csv',encoding='utf-8-sig')):
 stations[r['GTFS Stop ID']]=[r['Stop Name'],*xy(r['GTFS Longitude'],r['GTFS Latitude']),r['Borough'],r['Structure'],r['Line'],r['Daytime Routes'],r['Complex ID']]
routes={r['route_id']:[r['route_long_name'],r['route_color'] or '808183'] for r in rows('routes')}
stops={r['stop_id']:r['parent_station'] or r['stop_id'] for r in rows('stops')}
trips={r['trip_id']:(r['route_id'],r['shape_id'],r['direction_id']) for r in rows('trips')}
seq=collections.defaultdict(list)
for r in rows('stop_times'):
 k=stops[r['stop_id']]
 if k in stations:seq[r['trip_id']].append(k)
patterns=collections.Counter((trips[k],tuple(s)) for k,s in seq.items() if len(s)>1)
shapes=collections.defaultdict(list)
for r in rows('shapes'):
 p=xy(r['shape_pt_lon'],r['shape_pt_lat']);a=shapes[r['shape_id']]
 if not a or a[-1]!=p:a.append(p)
lines=[];total=set()
for route in routes:
 opts=[(count,sid,s if d=='0' else s[::-1],d) for ((r,sid,d),s),count in patterns.items() if r==route]
 covered=set()
 while opts:
  n,sid,s,d=max(opts,key=lambda it:len(set(it[2])-covered)*(it[0]**.24))
  if not set(s)-covered:break
  covered.update(s);total.update(s)
  shape=shapes[sid][::1 if d=='0' else -1]
  lines.append([route,s,shape])
print(len(stations),len(total),len(lines),set(stations)-total,routes)
pack('network',json.dumps([stations,routes,lines],separators=(',',':')).encode())
