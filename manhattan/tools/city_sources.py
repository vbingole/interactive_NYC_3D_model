"""Cache the two NYC datasets used for independent spatial checks."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
cache=Path(__file__).resolve().parents[3]/'work/cache/v5'
cache.mkdir(exist_ok=True,parents=True)
def fetch(pair):
 name,url=pair
 if (cache/name).exists():return
 tmp=cache/(name+'.part')
 subprocess.run(['curl','-fsSL','--retry','2','--max-time','390',url,'-o',str(tmp)],check=True)
 tmp.replace(cache/name)
base='https://data.cityofnewyork.us/'
files={'roads.csv':base+'api/views/inkn-q76z/rows.csv?accessType=DOWNLOAD'}
for k,(n,s,w,e) in enumerate([(40.886,40.813,-74.002,-73.887),(40.814,40.785,-74.027,-73.887),(40.786,40.751,-74.037,-73.896),(40.752,40.72,-74.052,-73.917),(40.721,40.695,-74.074,-73.94),(40.696,40.676,-74.074,-73.950)]):
 files[f'nyc{k}.csv']=base+f'resource/5zhs-2jue.csv?$select=the_geom,bin,height_roof,doitt_id&$where=within_box(the_geom,{n},{w},{s},{e})&$limit=100000'
if __name__=='__main__':
 with ThreadPoolExecutor(3) as pool:list(pool.map(fetch,[(k,v)for k,v in files.items() if k!='roads.csv' or not (cache/k).exists()]))
