import sys; sys.path.insert(0,'.')
from relief import *
import pickle
from shapely import simplify
L=pickle.load(open('layers.pkl','rb')); land,LK=pickle.load(open('geom.pkl','rb'))
out={}
def path(g,fr,vw,tol,minA=0):
    k=vw/fr.W; d=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.area<minA: continue
        for r in [p.exterior]+[h for h in p.interiors if Polygon(h).area>minA]:
            q=fr.px(np.array(simplify(LineString(r.coords),tol).coords))*k
            if len(q)<4: continue
            d.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q[:-1])+'Z')
    return ''.join(d)
def line(c,fr,vw,tol=60):
    q=fr.px(np.array(simplify(LineString(c),tol).coords))*vw/fr.W; return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q)
A=Frame((290000,5155000,625000,5505000),200); B=Frame((355000,5195000,480000,5335000),60)
Wl=L['W'].intersection(land.buffer(300))
out['A']=dict(wha=path(Wl,A,1000,260,1.5e6),new=path(L['new'],A,1000,200,1.5e6),**{'f'+y:path(g,A,1000,160,4e5) for y,g in L['fires'].items()})
out['B']=dict(wha=path(Wl,B,1000,130,8e5),new=path(L['new'],B,1000,110,8e5))
R=osm('rivers'); nm=lambda k:linemerge([LineString(way(e)) for e in R if e['tags'].get('name')==k and len(e.get('geometry') or [])>1])
from shapely import wkt, Point
from shapely.ops import substring
_,_,Fw,Gw,pt,n=pickle.load(open('franklin.pkl','rb')); F=wkt.loads(Fw); G=nm('Gordon River'); sp=G.project(Point(pt))
ends=[G.interpolate(0),G.interpolate(G.length)]; print('gordon ends',[(int(e.x),int(e.y)) for e in ends])
dn=substring(G,sp,G.length) if ends[1].x<ends[0].x else LineString(substring(G,0,sp).coords[::-1])
print('dam to mouth km',dn.length/1000)
wx=T.transform(145.69,-42.56861); w=dn.project(Point(wx)); print('Warners is',round(w/1000,1),'km below dam, off river by',Point(wx).distance(dn)); 
# boat route: Strahan down Macquarie Harbour to the river mouth, drawn by hand in the water, then up the Gordon
mouth=dn.interpolate(dn.length); route=[(361700,5331300),(361000,5328000),(362600,5323600),(367000,5314800),(374300,5304700),(377300,5301500),(381000,5300350),(386000,5300500),(mouth.x,mouth.y)]
up=LineString(dn.coords[::-1]); upW=substring(up,0,up.length-w)
from scipy.interpolate import splprep,splev
P=np.array(route); tck,_=splprep(P.T,s=0,k=3); hb=np.c_[tuple(splev(np.linspace(0,1,40),tck))]; ok=all(not land.contains(Point(p)) for p in hb[2:-2]); print('harbour route in water',ok,[tuple(p.astype(int)) for p in hb if land.contains(Point(p))][:5],'km',round((LineString(hb).length+upW.length)/1000))
out['B']['route']=line(np.vstack([hb,np.array(upW.coords)]),B,1000,40); out['B']['franklin']=line(F.coords,B,1000,50); out['B']['gordon']=line(np.array(G.coords),B,1000,60)
k=lambda fr,x,y:[round(v,1) for v in (fr.px([(x,y)])[0]*1000/fr.W)]
pl={}
for n_,lo,la in (('Hobart',147.3281,-42.8825),('Launceston',147.1373,-41.4341),('Strahan',145.3282,-42.1525),('Queenstown',145.5554,-42.0801),('Warners',145.69,-42.56861),('Cradle',145.9513,-41.6846),('Strathgordon',146.0458,-42.7666),('Pedder',146.18,-42.95),('Anne',146.424,-42.9428),('Frenchmans',145.8303,-42.2692),('Styx',146.62,-42.83),('Florentine',146.44,-42.62),('Weld',146.6,-43.0),('Picton',146.65,-43.22),('Mackenzie',146.38,-41.68)):
    x,y=T.transform(lo,la); pl[n_]=dict(A=k(A,x,y),B=k(B,x,y))
pl['dam']=dict(A=k(A,*pt),B=k(B,*pt)); out['places']=pl
out['dams']=[dict(n=e['tags']['name'],p=k(A,*T.transform(e.get('lon') or e['center']['lon'],e.get('lat') or e['center']['lat']))) for e in osm('dams') if e['tags']['name'] in ('Scotts Peak Dam','Edgar Dam','Serpentine Dam','Gordon Dam','Crotty Dam','Darwin Dam','Reece Dam','Bastyan Dam','Mackenzie Dam','Rowallan Dam','Parangana Dam','Cethana Dam','Devils Gate Dam','Paloona Dam','Wilmot Dam','Clark Dam','Pine Tier Dam','Tungatinah Dam','Catagunya Dam','Meadowbank Dam','Miena Dam','Lake Augusta Dam','Arthurs Dam','Henty Dam','Lake Echo','Wentworth Dam','Mossy Marsh Dam','Shannon Lagoon Dam')]
print(len(out['dams']),'dams'); json.dump(out,open('maps/overlay.json','w'),separators=(',',':')); print({a:{b:len(c) for b,c in v.items()} for a,v in out.items() if a in 'AB'}); print(pl)
