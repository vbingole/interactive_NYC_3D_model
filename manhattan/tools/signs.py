"""Import NYC DOT Street Sign Work Orders, dataset qt6m-xctn, Current Manhattan.
Usage: python3 tools/signs.py ../../work/cache/qt6m-xctn.csv
"""
import csv, gzip, json, sys
from pathlib import Path
from math import atan, atan2, cos, degrees, hypot, log, pi, radians, sin, sqrt, tan

# Inverse New York Long Island State Plane (EPSG:2263, GRS80, US survey feet).
f = 1 / 298.257222101
e = sqrt(2*f - f*f)
def m(phi):
    return cos(phi) / sqrt(1 - (e*sin(phi))**2)
def t(phi):
    return tan(pi/4 - phi/2) / ((1-e*sin(phi))/(1+e*sin(phi)))**(e/2)
p1, p2, origin = map(radians, [41+2/60, 40+40/60, 40+10/60])
n = log(m(p1)/m(p2)) / log(t(p1)/t(p2))
af = 6378137 * m(p1)/(n*t(p1)**n)
rho = af*t(origin)**n
def project(x,y):
    dx,dy = x*1200/3937-300000, rho-y*1200/3937
    q = (hypot(dx,dy)/af)**(1/n)
    lat = pi/2 - 2*atan(q)
    for _ in range(5):
        v = e*sin(lat)
        lat = pi/2 - 2*atan(q*((1-v)/(1+v))**(e/2))
    return round((degrees(atan2(dx,dy)/n)-.02)*844400),round((40.765-degrees(lat))*1110500)

def build(path):
    kinds, locations = {}, {}
    total = 0
    with open(path,encoding='utf-8-sig') as src:
        for r in csv.DictReader(src):
            if r['record_type']!='Current' or r['borough']!='Manhattan': continue
            total+=1
            try: pos=project(float(r['sign_x_coord']),float(r['sign_y_coord']))
            except ValueError: continue
            if not (-81920<pos[0]<81920 and -143360<pos[1]<102400): continue
            info=tuple(' '.join(r[k].split()) for k in ('sign_code','sign_description','on_street','facing_direction'))
            idx=kinds.setdefault(info,len(kinds))
            locations.setdefault(pos,set()).add(idx)
    codes=list(kinds)
    cells={}
    for (x,z),ids in locations.items():
        key=f'{x//2000},{z//2000}'
        cells.setdefault(key,[]).append([x/10,z/10,*sorted(ids,key=lambda i:(not codes[i][0].startswith('SN'),codes[i][0].startswith('P'),i))])
    count=sum(map(len,locations.values()))
    print(total,'rows,',len(locations),'locations,',count,'distinct sign records')
    assert len(locations)>10000 and total<300000
    # Spring St at Lafayette St, SoHo. Guard against swapped axes and units.
    x,z=project(985047,202430)
    print('Spring / Lafayette',73.98-x/844400,40.765-z/1110500)
    assert abs(x/10+1446)<150 and abs(z/10-4725)<150
    dest=Path(__file__).resolve().parents[1]/'assets'/'signs.gz'
    data=dict(codes=codes,cells=cells,locations=len(locations),records=count,rows=total)
    dest.write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
if __name__=='__main__': build(sys.argv[1])
