from pathlib import Path
import subprocess as sp, concurrent.futures as cf
cache=Path(__file__).resolve().parents[3]/'work/cache/v4'
cache.mkdir(exist_ok=True,parents=True)
files={}
files['rows.csv']='https://data.ny.gov/api/views/39hk-dx4f/rows.csv?accessType=DOWNLOAD'
files['subway.zip']='https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip'
for name in ['casual-walker','yellow-taxi','city-taxi','suv','delivery-van','family-sedan']:
 files[name+'.glb']='https://tevy.dev/models/'+name+'/v1/lod1.glb'
 files[name+'.json']='https://tevy.dev/models/'+name+'.json'
for name in ['asphalt_03','pavement_03','red_brick_03','brown_brick_02','concrete_wall_006','aerial_grass_rock','metal_plate','concrete_tiles_02']:
 for kind in ('diff','nor_gl'):
  f=f'{name}_{kind}_1k.jpg';files[f]='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+name+'/'+f
for x in range(1205,1208):
 for y in range(1537,1541):files[f'{x}-{y}.png']=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png'
files['three.min.js']='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'
files['THREE-LICENSE.txt']='https://cdn.jsdelivr.net/npm/three@0.160.0/LICENSE'
def download(it):
 f,url=it;p=cache/f
 if p.exists() and p.stat().st_size>600:return
 ret=sp.run(['curl','--max-time','45','--retry','2','-fsSL',url,'-o',str(p)],stderr=sp.PIPE)
 if ret.returncode:
  p.unlink(missing_ok=True)
  raise RuntimeError(f,ret.stderr[:180])
 print(f,p.stat().st_size,flush=True)
with cf.ThreadPoolExecutor(6) as e:list(e.map(download,files.items()))
