import sys; sys.path.insert(0,'.')
from relief import *
import pickle, datetime
from shapely import simplify, affinity, Point
land,LK=pickle.load(open('geom.pkl','rb'))
W=[esri(f) for f in json.load(open(O+'wha.json')) if f['attributes']['NAME']=='Tasmanian Wilderness'][0]
print('WHA',W.area/1e4,'on land',W.intersection(land).area/1e4)
C=json.load(open(O+'capad.json')); by={}
for f in C:
    a=f['attributes']; by.setdefault((a['NAME'],a['TYPE']),[]).append(esri(f))
U=lambda *k: unary_union([g for q in k for g in by.get(q,[])])
NP='National Park'; CA='Conservation Area'
old=U(('Southwest',NP),('Franklin-Gordon Wild Rivers',NP),('Cradle Mountain-Lake St Clair',NP),('Walls of Jerusalem',NP),('Hartz Mountains',NP),('Central Plateau',CA),('Macquarie Harbour','Historic Site'),('Adamsfield',CA),('Devils Gullet','State Reserve'),('Southwest',CA),('Southport Lagoon',CA),('Recherche Bay','Nature Recreation Area'),('Drys Bluff',CA),('Liffey',CA),('Meander',CA))
new=W.difference(old.buffer(120)).buffer(-150).buffer(300).buffer(-150).intersection(W); new=new.difference(Polygon([(395000,5228000),(446500,5228000),(446500,5292000),(395000,5292000)])); new=unary_union([p for p in getattr(new,'geoms',[new]) if p.area>3e6 and p.centroid.x>398000]); print('fringe ha',new.area/1e4)
fires={}
for y,n in (('2016','2015b'),('2019','2018b'),('2025','2024')):
    F=[f for f in json.load(open(O+f'fire_{n}.json')) if f['attributes']['FIRE_TYPE']=='Bushfire' and f['attributes']['IGN_CAUSE1']!='Planned Burn']
    t0={'2016':1451606400000,'2019':1545600000000,'2025':1735689600000}[y]; t1=t0+110*86400000
    F=[f for f in F if t0<=f['attributes']['IGN_DATE']<=t1 and f['geometry'].get('rings')]; g=unary_union([esri(f) for f in F]); 
    west=g.intersection(Polygon([(290000,5155000),(520000,5155000),(520000,5420000),(290000,5505000)])); fires[y]=west
    print(y,len(F),'burned total ha',round(g.area/1e4),'in WHA',round(g.intersection(W).area/1e4), 'west',round(west.area/1e4))
pickle.dump(dict(W=W,new=new,fires=fires,old=old),open('layers.pkl','wb'))
