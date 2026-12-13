"""Add nearby places from the very same map snapshot used for the geometry."""
from pathlib import Path
import json,gzip,sys
path=Path(__file__).resolve().parents[1]/'assets'/'places.gz'
data=json.load(gzip.open(path))
spots={}
for l in open(sys.argv[1]):
 if l[0]!='n' or 'name=' not in l or not ('shop=' in l or 'amenity=' in l):continue
 i,c,*t=l.rstrip('\t\n').split('\t')
 d=dict(k.split('=',1) for k in t);name=d.get('name:en') or d.get('name','')
 kind=d.get('shop') or d.get('amenity')
 if not name or not kind or kind not in ('cafe','restaurant','bakery','fast_food','bookstore','books','theatre','cinema','deli','clothes','pharmacy','supermarket','department_store','art','florist','ice_cream','convenience','shoes','pastry','jewelry','sports','cosmetics','coffee','bag','music','furniture','hotel','electronics'):continue
 x,z=[int(u)/10 for u in c.split(',')]
 if not (-13580<z<9650 and -7780<x<7860 and -4770 < x+.46*z < 5950): continue
 addr=' '.join(d.get(k,'') for k in ('addr:housenumber','addr:street')).strip()
 key=(name,addr or (round(x/25),round(z/25)))
 spots[key]=[name,x,z,kind.replace('_',' ').title(),3,addr]
data['shops']=list(spots.values());data['stats']['shop_and_dining_points']=len(spots)
print(len(spots),'shop and dining points')
path.write_bytes(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
(path.parent/'counts.json').write_text(json.dumps(data['stats'],indent=2)+'\n')
