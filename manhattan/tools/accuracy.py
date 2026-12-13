"""Compare the offline scene to NYC planimetric polygons and street segments.
Run after prepare.py and shops.py. Requires NumPy and Shapely 2."""
import csv, gzip, struct, re, json, collections, os, math, sys
from pathlib import Path
from city_sources import cache
import numpy as np
import shapely as geo
from shapely.geometry import Polygon,LineString
root=Path(__file__).resolve().parents[1]
out=root/'assets'
src=Path(sys.argv[1]) if len(sys.argv)>1 else out
data=json.load(gzip.open(src/'places.gz'));buf=bytearray(gzip.open(src/'geometry.gz').read())
stats=collections.Counter()
def read(fmt):
 global i
 result=struct.unpack_from('<'+fmt,buf,i);i+=struct.calcsize('<'+fmt);return result
def points(n):return [(x*.5,z*.5) for x,z in (read('hh')for _ in range(n))]
def local(a):return geo.transform(geo.from_wkt(a),lambda xy:(xy+[73.98,-40.765])*[84440,-111050])
def clean(p):
 if not p.is_valid:p=p.buffer(0)
 return p
def seq(r):return [[round(v,2)for v in pt]for pt in list(r.coords)[:-1]]
def metric(name):
 s=re.sub('([0-9]+)(ST|ND|RD|TH)\\b',r'\1',name.upper())
 lut=dict(zip('FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH'.split(),map(str,range(1,13))))
 lut.update(dict(zip('AVENUE AV STREET BOULEVARD ROAD DRIVE COURT LANE PLACE WEST NORTH SOUTH EAST PARKWAY HIGHWAY TERRACE CIRCLE EXPRESSWAY SQUARE'.split(),'AVE AVE ST BLVD RD DR CT LN PL W N S E PKWY HWY TER CIR EXPY SQ'.split())))
 return ' '.join(lut.get(w,w) for w in re.findall('[A-Z0-9]+',s))
i=0;rows=[];streets=[];roadIndex=[];roads=[];featureNames=[]
while i<len(buf):
 tx,tz,B,R,T=read('hhIII')
 for j in range(B):
  k=i;n,h,b,attr=read('HHHB');p=Polygon(points(n))
  if not p.is_valid:stats['invalid_source_outlines']+=1
  rows.append([k,h,b,attr,clean(p)])
 for j in range(R):
  k=i;n,label,flags,width=read('HHBB');p=points(n)
  if flags&7>=2 and label and not flags&8 and len(set(p))>=2:
   streets.append((k,metric(data['streets'][label][0]),flags,LineString(p)))
 i+=T*4
assert i==len(buf) and len(rows)==len(data['info'])
print('Parsed source',len(rows),len(streets),flush=True)
# Recover enclosed courts from relation members. Never subtract a ring from
# the wrong member of a multi-building relation.
relations={r[0] for r in data['info'] if r[0][0]=='r'};holes={};needed={'w182916837','w122477872'}
tsv=cache.parent/'city.tsv'
for row in tsv.open():
 if row[0]!='r' or 'inner:' not in row:continue
 Id,coord,*tags=row.split('\t')
 if Id in relations:
  holes[Id]=['w'+v[6:]for v in coord.split() if v.startswith('inner:')]
  needed.update(holes[Id])
ways={}
for row in tsv.open():
 if row[0]!='w':continue
 Id,coord,*tags=row.split('\t')
 if Id in needed:ways[Id]=[(int(x)*.1,int(z)*.1)for x,z in [v.split(',') for v in coord.split()]]
courts={};plans={}
for Id,ids in holes.items():
 ls=[LineString(ways[q]) for q in ids if q in ways and len(ways[q])>=2]
 if ls:courts[Id]=list(geo.get_parts(geo.polygonize(ls)))
for idx,((k,h,b,attr,p),meta) in enumerate(zip(rows,data['info'])):
 shape=meta[0]
 if shape not in courts and p.geom_type=='Polygon' and not p.is_empty and len(p.exterior.coords)-1==struct.unpack_from('<H',buf,k)[0]:continue
 if p.is_empty:continue
 for hole in courts.get(shape,[]):
  if hole.is_valid and hole.area>1 and p.contains(hole):
   p=p.difference(hole);stats['interior_rings']+=1
 rows[idx][-1]=p
 plans[idx]=[[seq(poly.exterior),*[seq(r) for r in poly.interiors]]for poly in geo.get_parts(p)if poly.geom_type=='Polygon' and poly.area>0]
data['plans']=plans;data['ballpark']=[seq(Polygon(ways[k]).simplify(.7).exterior)for k in ['w122477872','w182916837']]
print('Recovered rings',stats,flush=True)
ids={};csv.field_size_limit(1000000)
for n in range(6):
 with (cache/f'nyc{n}.csv').open() as f:
  for r in csv.DictReader(f):
   if r['the_geom']:ids[r['doitt_id']]=(r['the_geom'],r['bin'],r['height_roof'])
srcGeom,bins,heights=zip(*ids.values());buildings=local(srcGeom)
invalid=~geo.is_valid(buildings)
buildings[invalid]=geo.buffer(buildings[invalid],0)
tree=geo.STRtree(buildings)
bounds=np.array([r[4] for r in rows],dtype=object)
stats['scene_footprints']=len(rows)
stats['municipal_footprints']=len(buildings)
areas=geo.area(bounds);refArea=geo.area(buildings)
matches={};check=[];changed={}
# Limit the candidate set by area before computing polygon intersections.
for start in range(0,len(rows),8000):
 a,b=tree.query(bounds[start:start+8000]);a+=start
 good=(areas[a]>.72*refArea[b])&(refArea[b]>.72*areas[a])&(areas[a]>5)
 a,b=a[good],b[good]
 overlap=geo.area(geo.intersection(bounds[a],buildings[b]))
 iou=overlap/(areas[a]+refArea[b]-overlap)
 for idx,j,s in zip(a,b,iou):
  if s>=.72 and (idx not in matches or matches[idx][0]<s):matches[int(idx)]=(float(s),int(j))
stats['footprints_iou_72']=len(matches)
for idx,(s,j) in matches.items():
 k,h,b,attr,p=rows[idx];id,name,*_=data['info'][idx]
 try:official=round(float(heights[j])*.3048,1)
 except ValueError:continue
 if not 2.4<=official<=530:continue
 if attr&16 or b or h==50 or id in {'w248166269','w278033606','w266010379','w265947358','w161156112','w161156113','r2435389','r16231018'}:continue
 if s>=.84 and (attr&12) in (4,8):
  struct.pack_into('<H',buf,k+2,round(official*10));buf[k+6]=(attr&~12)|12
  changed[idx]=[bins[j],round(s,3)]
  stats['updated_estimates' if attr&8 else 'updated_floor_counts']+=1
 elif attr&12==0 and abs(h*.1-official)>max(8,official*.24):
  check.append([id,name,round(h*.1,1),official,round(s,3)])
stats['tagged_height_differences']=len(check)
print('Buildings',stats,flush=True)
data['municipal']=changed
with (root/'height-review.csv').open('w')as f:
 writer=csv.writer(f);writer.writerow(['osm_id','name','mapped_m','city_roof_m','footprint_iou']);writer.writerows(check)
# Only compare surface, named drivable roads to same-name city centerlines.
lines=[];streetsByName=collections.defaultdict(list)
for r in csv.DictReader((cache/'roads.csv').open()):
 if not r['the_geom']:continue
 for s in {metric(r[n]) for n in ['Full Street Name','Street Name Label']}:
  if s:streetsByName[s].append(len(lines))
 lines.append(r['the_geom'])
city=local(lines)
stats['named_surface_street_paths']=len(streets)
stats['city_centerlines']=len(city)
byname=collections.defaultdict(list)
for k,label,flags,p in streets:byname[label].append(p)
summary=[]
for name,paths in byname.items():
 if name not in streetsByName:
  summary.append([name,len(paths),0,'']);continue
 ref=geo.STRtree(city[streetsByName[name]])
 samples=geo.line_interpolate_point(np.array(paths)[:,None],[.15,.5,.85],normalized=True)
 dists=geo.distance(samples,ref.geometries[ref.nearest(samples.ravel()).reshape(samples.shape)])
 matches=int((np.max(dists,axis=1)<=12).sum());stats['street_paths_same_name_within_12m']+=matches
 summary.append([name,len(paths),matches,round(float(np.median(dists)),2)])
with (root/'street-review.csv').open('w') as f:
 writer=csv.writer(f);writer.writerow(['normalized_name','paths','three_samples_within_12m','median_sample_offset_m']);writer.writerows(sorted(summary))
for key,stat in [('tagged_height',''),('from_levels','updated_floor_counts'),('fallback','updated_estimates')]:
 if stat:data['stats'][key]-=stats[stat]
data['stats']['nyc_roof']=len(changed)
for k,v in [('geometry',buf),('places',json.dumps(data,separators=(',',':'),ensure_ascii=False).encode())]:
 (out/(k+'.gz')).write_bytes(gzip.compress(v,mtime=0))
(out/'counts.json').write_text(json.dumps(data['stats'],indent=2)+'\n')
(root/'accuracy.json').write_text(json.dumps(stats,indent=2)+'\n')
print(stats)
