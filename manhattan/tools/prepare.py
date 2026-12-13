"""Build the offline scene from extract.cpp's TSV. Python 3, Pillow, NumPy."""
from pathlib import Path
import sys, collections, struct, math, random, re, gzip, json, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
source=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/"assets"
out.mkdir(exist_ok=True)
def rows():
 with source.open() as f:
  for l in f:
   id,coord,*tags=l.rstrip('\n\t').split('\t')
   yield id,coord,dict(p.split('=',1) for p in tags)
def points(c):return [(int(x)*.1,int(y)*.1) for x,y in (p.split(',') for p in c.split())]
def region(x,z):
 return -13580<z<9650 and -7780<x<7860 and -4770 < (x+.46*z) < 5950
def centre(p):
 xs,zs=zip(*p);return (min(xs)+max(xs))/2,(min(zs)+max(zs))/2
def members(c):return [(role,'w'+i) for role,i in (o.split(':',1) for o in c.split())]
metadata={}; rels=[];needed=set();outlines=set()
for l in source.open():
 if not l.startswith('r'):continue
 id,c,*t=l.rstrip('\t\n').split('\t'); d=dict(p.split('=',1) for p in t);m=members(c)
 if d.get('type')=='building':
  if any(k=='part' for k,w in m):outlines.update(w for k,w in m if k=='outline')
 elif any(k in d for k in ['building','building:part','natural','leisure','landuse','tourism','historic','water','place','amenity']):
  rels.append((id,m,d));needed.update(w for k,w in m)
def assemble(lines):
 lines=list(lines)
 while lines:
  a=lines.pop()
  while a[-1]!=a[0]:
   for i,b in enumerate(lines):
    if a[-1]==b[0]:a=a+b[1:]
    elif a[-1]==b[-1]:a=a+b[-2::-1]
    elif a[0]==b[-1]:a=b[:-1]+a
    elif a[0]==b[0]:a=b[:0:-1]+a
    else:continue
    lines.pop(i);break
   else:break
  if len(a)>3 and a[0]==a[-1]:yield a
def features():
 ways={}
 for id,c,d in rows():
  if id.startswith('r'):continue
  if id in needed:ways[id]=points(c)
  if id.startswith('n') and not ('name' in d or 'traffic_sign' in d or d.get('highway')=='traffic_signals'):continue
  if any(k in d for k in ['name','highway','building','building:part','landuse','natural','leisure','man_made','water','traffic_sign']):
   yield id,points(c),d
 for id,m,d in rels:
  for poly in assemble(ways[w] for role,w in m if role in ('outer','') and w in ways):
   yield id,poly,d
W,H=4096,6144
def pix(pt):return ((pt[0]+8192)/4,(pt[1]+14336)/4)
green=Image.new('L',(W,H));gard=ImageDraw.Draw(green)
glow=Image.new('L',(W,H));gd=ImageDraw.Draw(glow)
coast=[[] for _ in range(H)]
def coastedge(a,b):
 x1,y1=pix(a);x2,y2=pix(b);side=y2>y1
 if y1>y2:x1,y1,x2,y2=x2,y2,x1,y1
 for y in range(max(0,math.ceil(y1-.5)),min(H,math.ceil(y2-.5))):
  coast[y].append((round(x1+(x2-x1)*(y+.5-y1)/(y2-y1)),side))
def number(s,default=0):
 m=re.search(r'-?[\d.]+',s or '')
 if m:
  try:return float(m[0])*(.3048 if "'" in s or 'ft' in s or 'feet' in s else 1)
  except ValueError:pass
 return default
def simplify(p,tol):
 # Remove collinear surveying vertices, keeping corners.
 out=[]
 for pt in p:
  if out and math.dist(out[-1],pt)<.3:continue
  if len(out)>1:
   a,b=out[-2:];v,w=pt[0]-a[0],pt[1]-a[1]
   if abs((b[0]-a[0])*w-(b[1]-a[1])*v)<tol*math.hypot(v,w) and (b[0]-a[0])*(b[0]-pt[0])+(b[1]-a[1])*(b[1]-pt[1])<0:out.pop()
  out.append(pt)
 return out
def routeclass(k):
 if k in ('motorway','trunk'):return 5
 if k in ('primary','secondary'):return 4
 if k in ('tertiary','primary_link','secondary_link','motorway_link','trunk_link'):return 3
 if k in ('residential','living_street','unclassified','tertiary_link','road'):return 2
 if k in ('service','pedestrian','busway'):return 1
 if k in ('footway','cycleway','path','steps','bridleway','track'):return 0
 return -1
ponds=[];piers=[];parks=[];streets=[];buildings=[];places={};signals=[];actualSigns=[]
roadnames={};stats=collections.Counter()
def note(name,x,z,kind,h):
 if not name or not kind or len(name)>100:return
 key=(name,kind,round(x/120),round(z/120))
 places[key]=[name,round(x),round(z),kind,round(h)]
def place(d,x,z,h=0):
 kind=''
 if d.get('tourism')=='museum' or d.get('building')=='museum':kind='Museum'
 elif d.get('place') in ('neighbourhood','suburb','quarter','island','borough','city'):kind='Neighborhood'
 elif d.get('railway')=='station':kind='Station'
 elif d.get('leisure') in ('park','garden','stadium'):kind=d['leisure'].title()
 elif d.get('tourism') in ('attraction','viewpoint','gallery') or d.get('historic') in ('memorial','monument'):kind='Landmark'
 elif d.get('amenity') in ('theatre','university','library','arts_centre'):kind='Culture'
 elif h>54 or (h and d.get('building') in ('cathedral','church','synagogue','civic','public','stadium','university')):kind='Building'
 note(d.get('name:en') or d.get('name'),x,z,kind,h)
for id,p,d in features():
 if not p:continue
 if d.get('natural')=='coastline':
  for a,b in zip(p,p[1:]):coastedge(a,b)
 x,z=centre(p);inside=region(x,z)
 if id[0]=='n':
  if inside:
   if d.get('highway')=='traffic_signals':signals.append((round(x),round(z)))
   if d.get('traffic_sign'):actualSigns.append([round(x),round(z),d['traffic_sign']])
   if 'name' in d:place(d,x,z)
  continue
 closed=len(p)>3 and p[0]==p[-1]
 if closed:
  if d.get('natural')=='water' or d.get('water') in ('pond','lake','reservoir','basin'):
   if d.get('water') not in ('river','canal','tidal'):ponds.append(list(map(pix,p)))
  if d.get('leisure') in ('garden','park','playground','pitch','golf_course','nature_reserve','recreation_ground') or d.get('natural') in ('grassland','wood','scrub') or d.get('landuse') in ('grass','forest','cemetery','recreation_ground','village_green','meadow'):
   poly=list(map(pix,p));gard.polygon(poly,190 if d.get('leisure') in ('pitch','playground') else 255)
  if d.get('man_made')=='pier':piers.append(list(map(pix,p)))
 if not inside and not (d.get('highway') and any(region(*pt) for pt in p)):continue
 if d.get('highway') and d.get('area')!='yes' and d.get('tunnel') not in ['yes','building_passage'] and d.get('location')!='underground':
  k=routeclass(d['highway'])
  if k>=0:
   path=simplify(p,.4)
   if len(path)>1:
    bridge=d.get('bridge','no')!='no'
    name=d.get('name:en') or d.get('name','')
    width=[1.9,4.2,8.4,10.5,13,14][k]
    if d.get('lanes') and k>1:width=max(width*.72,min(24,number(d['lanes'])*3.35+2))
    gd.line(list(map(pix,path)),[38,75,158,204,241,255][k],max(1,round(width/4)))
    if bridge and k<2 and not name:continue
    if k==0 and not name and math.dist(path[0],path[-1])<18:continue
    if d.get('oneway')=='-1':path.reverse()
    streets.append((path,k,width,bridge,d.get('oneway') in ('1','yes','-1'),name))
    if name:
     length=sum(math.dist(a,b) for a,b in zip(path,path[1:]))
     if name not in roadnames or roadnames[name][0]<length:roadnames[name]=(length,x,z)
  continue
 building=d.get('building') or d.get('building:part')
 if not building or not closed or building in ['no','roof','underground','construction'] or d.get('location')=='underground':
  if 'name' in d:place(d,x,z)
  continue
 name=d.get('name:en') or d.get('name','')
 address=' '.join(d.get(k,'') for k in ('addr:housenumber','addr:street')).strip()
 metadata[id]=[id,name,address,building,d.get("building:levels",""),d.get("building:material",""),d.get("height","")]
 base=max(0,number(d.get('min_height'),number(d.get('building:min_level'))*3.2))
 h=number(d.get('height'));lv=number(d.get('building:levels'));accuracy=0
 if h<=0:
  if lv>0:h=lv*(3.7 if building in ['commercial','office'] else 3.1);accuracy=1
  else:
   accuracy=2
   h=3.6 if building in ['garage','shed','garages','service','kiosk'] else 13 if building in ['commercial','apartments','office','hotel','school'] else 9.5
 if h<=base or h>570 or h<1:continue
 if 'name' in d:place(d,x,z,h)
 if id in outlines:continue
 p=simplify(p[:-1],.19)
 if len(p)<3:continue
 area=abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1]))*.5)
 if area<9 and h<30:continue
 mat=2 if d.get('building:material')=='glass' or (h>105 and d.get('building:material') not in ['brick','stone','concrete']) else 1 if d.get('building:material') in ('concrete','stone','limestone') or h>49 or building in ['museum','church','hospital','university'] else 0
 part=d.get('building:part','no')!='no'
 buildings.append((p,x,z,h,base,accuracy,mat,part,id,area))
print('Initial solids',len(buildings),'roads',len(streets),'points of interest',len(places),flush=True)
land=np.full((H,W),255,dtype=np.uint8)
for row,events in enumerate(coast):
 for x,solid in sorted(events):
  land[row,max(0,x):]=255 if solid else 0
terrain=Image.fromarray(land);td=ImageDraw.Draw(terrain)
for p in ponds:td.polygon(p,0)
for p in piers:td.polygon(p,250)
# City cover RGB: land, vegetation, lighting from the road network.
ground=Image.merge('RGB',(terrain,green,glow))
ground.save(out/'ground.png',compress_level=7)
# Accounting for building parts avoids filling stepped courtyards with the parent extrusion.
def grid(x,z):return math.floor(x/45),math.floor(z/45)
partgrid=collections.defaultdict(list)
for p,x,z,h,b,a,m,part,id,area in buildings:
 if part and h>7:partgrid[grid(x,z)].append((x,z,h,b,area))
def contains(p,x,z):
 inside=False
 for (ax,az),(bx,bz) in zip(p,p[1:]+p[:1]):
  if (az>z)!=(bz>z) and x<(bx-ax)*(z-az)/(bz-az)+ax:inside=not inside
 return inside
tiles=collections.defaultdict(lambda:[[],[],[]])
def tile(x,z):return math.floor(x/512),math.floor(z/512)
def quant(v):return min(32767,max(-32768,round(v*2)))
def pathbin(p):return struct.pack('<'+'h'*len(p)*2,*(quant(v) for pair in p for v in pair))
# Three tower silhouettes and the statue are modeled separately at their mapped coordinates.
special=[(-2802,5774,36,36),(-478,1838,55,38),(394,1485,35,34),(-5449,8412,24,24)]
buildingInfo=collections.defaultdict(list)
for p,x,z,h,b,a,m,part,id,area in buildings:
 if any(abs(x-u)<w and abs(z-v)<l for u,v,w,l in special) and id!='w32965412':continue
 if id=='w170149134':continue
 if not part and area>85:
  ix,iz=grid(x,z)
  found=[(hh,bb,ar) for tx in range(ix-1,ix+2) for tz in range(iz-1,iz+2) for xx,zz,hh,bb,ar in partgrid.get((tx,tz),[]) if ar>area*.12 and hh>h*.76 and contains(p,xx,zz)]
  if found:
   bottom=min(bb for hh,bb,ar in found)
   if bottom<2 and sum(ar for hh,bb,ar in found)>area*.78:continue
   h=min(h,max(5,bottom))
 if h<=b:continue
 stats[['tagged_height','from_levels','fallback'][a]]+=1
 if part:stats['building_parts']+=1
 buildingInfo[tile(x,z)].append(metadata[id])
 tiles[tile(x,z)][0].append(struct.pack('<HHHB',len(p),round(h*10),round(b*10),m+a*4+int(part)*16)+pathbin(p))
names=['']+sorted(roadnames);ids=dict(zip(names,range(len(names))))
for path,k,width,br,one,name in streets:
 x,z=centre(path)
 if not (-8100<x<8100 and -14100<z<10100):continue
 tiles[tile(x,z)][1].append(struct.pack('<HHBB',len(path),ids[name],k+int(br)*8+int(one)*16,round(width*10))+pathbin(path))
 stats['road_segments' if k>0 else 'paths']+=1
# Trees are decorative instances, deterministically distributed within green areas.
rng=random.Random(118);vegetation=np.array(green);pavement=np.array(glow)
for py,px in zip(*np.where((vegetation[::3,::3]>200)&(np.asarray(terrain)[::3,::3]>0)&(pavement[::3,::3]<20))):
 x,z=px*12-8192+rng.uniform(-5,5),py*12-14336+rng.uniform(-5,5)
 if region(x,z) and rng.random()<.56:
  tiles[tile(x,z)][2].append(struct.pack('<hh',quant(x),quant(z)));stats['canopies']+=1
buf=io.BytesIO()
for (tx,tz),groups in sorted(tiles.items()):
 buf.write(struct.pack('<hhIII',tx,tz,*(len(g) for g in groups)))
 for group in groups:buf.write(b''.join(group))
(out/'geometry.gz').write_bytes(gzip.compress(buf.getvalue(),compresslevel=6,mtime=0))
stats.update({'tiles':len(tiles),'named_routes':len(roadnames),'signals':len(signals),'tagged_sign_nodes':len(actualSigns),'museums':sum(v[3]=='Museum' for v in places.values()),'named_places':len(places)})
details=[row for cell in sorted(tiles) for row in buildingInfo[cell]]
print('Addresses',sum(bool(r[2]) for r in details),'Names',sum(bool(r[1]) for r in details))
catalog={'info':details,'stats' :stats,'streets':[[name,round(x),round(z)] for name in names for _,x,z in [roadnames.get(name,(0,0,0))]],'places':list(places.values()),'signals':signals,'signs':actualSigns}
(out/'places.gz').write_bytes(gzip.compress(json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
(out/'counts.json').write_text(json.dumps(stats,indent=2)+'\n')
print(stats,flush=True)
