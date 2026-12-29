import json, numpy as np, rasterio
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, MultiLineString
from shapely.ops import unary_union, linemerge
from shapely import make_valid
O='/home/claude/tas/job/out/'
T=Transformer.from_crs(4326,28355,always_xy=True)
def dem(n):
    with rasterio.open(O+n+'.tif') as d: return (d.read(1).astype('f4')-1000)/10, d.transform
def osm(n): return json.load(open(O+f'osm_{n}.json'))['elements']
def way(e):
    g=e.get('geometry') or []; x,y=T.transform([p['lon'] for p in g],[p['lat'] for p in g]); return np.c_[x,y]
def relpoly(e):
    if e['type']=='way':
        w=way(e); return make_valid(Polygon(w)) if len(w)>3 else Polygon()
    from shapely.ops import polygonize
    def ring(role): 
        L=[LineString(way(m)) for m in e['members'] if m['type']=='way' and m.get('role') in role and m.get('geometry') and len(m['geometry'])>1]
        return unary_union(list(polygonize(unary_union(L)))) if L else Polygon()
    a=ring(('outer','')); b=ring(('inner',)); return a.difference(b)
def esri(f):
    rings=f['geometry'].get('rings',[]); P=[Polygon(r) for r in rings if len(r)>3]
    o=unary_union([make_valid(p) for p in P if not p.exterior.is_ccw]); h=[make_valid(p) for p in P if p.exterior.is_ccw]
    return o.difference(unary_union(h)) if h else o
