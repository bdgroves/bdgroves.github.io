import sys; sys.path.insert(0,'.')
from relief import *
import pickle
from shapely import affinity
fr=Frame((415400,5231000,455400,5266000),20)   # 44 x 39 km
D,tr=dem('pedder_25'); D,tr2=(D,tr)
def grab(D,tr,fr):
    r=tr.a; yy=(tr.f-(fr.y1-(np.arange(fr.H)+.5)*fr.res))/r-.5; xx=((fr.x0+(np.arange(fr.W)+.5)*fr.res)-tr.c)/r-.5
    return nd.map_coordinates(D,np.meshgrid(yy,xx,indexing='ij'),order=1,mode='nearest')
z=grab(D,tr,fr)
P=[relpoly(e) for e in osm('pedder') if e['type']=='relation']; names=[e['tags']['name'] for e in osm('pedder') if e['type']=='relation']; ped=P[names.index('Lake Pedder')]; gor=P[names.index('Lake Gordon')]
land,LK=pickle.load(open('geom.pkl','rb'))
other=unary_union([g for g in LK if not g.intersects(ped) and not g.intersects(gor)])
mp=fr.mask(ped)>.5; mg=fr.mask(gor)>.5; mo=fr.mask(other)>.4
after=render(z,20,None,mp|mg|mo,zf=1.6,smooth=1.2)
lv=np.median(z[mp]); print('reservoir surface',lv,'gordon',np.median(z[mg]))
# before: the valley floors, smoothed in under the reservoirs (no public depth data)
zb=z.copy(); d=nd.distance_transform_edt(mp)*20; zb[mp]=lv-15*(1-np.exp(-d[mp]/260))-.0; 
# Lake Gordon also shows a drawn-down shore on the terrain data
mg2=nd.binary_dilation(mg,iterations=3); d=nd.distance_transform_edt(mg2)*20; lg=np.median(z[mg]); zb[mg2]=lg-60*(1-np.exp(-d[mg2]/1100))
zb=np.where(mp|mg2,nd.gaussian_filter(zb,4),zb)
before=render(zb,20,None,mo,zf=1.6,smooth=1.2).astype('f4')
floor=nd.gaussian_filter((mp|mg2).astype('f4'),2)[...,None]; plain=np.array([196,176,122.]); 
rng=np.random.default_rng(3); tex=nd.gaussian_filter(rng.standard_normal(mp.shape),3); tex/=tex.std(); tex2=nd.gaussian_filter(rng.standard_normal(mp.shape),14); tex2/=tex2.std()
before=before*(1-floor*.62)+(plain+tex[...,None]*3.2+tex2[...,None]*6)*floor*.62
old,A,x,sk=pickle.load(open('oldpedder.pkl','rb')); lake=old[0]; edgar=old[1] 
# rivers: follow the thin traced lines, smoothed
import networkx
G=networkx.Graph(); pts=set(map(tuple,np.argwhere(sk)))
for (i,j) in pts:
    for a,b in ((0,1),(1,0),(1,1),(1,-1)):
        if (i+a,j+b) in pts: G.add_edge((i,j),(i+a,j+b),weight=np.hypot(a,b))
fr50=Frame((410000,5225000,465000,5272000),50)
tm=lambda ij: (lambda q: np.c_[fr50.x0+q[:,0]*50,fr50.y1-q[:,1]*50])(np.array([[j,i] for i,j in ij],float)@A.T+x[4:6])
L=[]
for c in networkx.connected_components(G):
    g=G.subgraph(c); 
    if len(c)<12: continue
    ends=[n for n in g if g.degree(n)!=2]; g2=networkx.minimum_spanning_tree(g); key=[n for n in g2 if g2.degree(n)!=2]; seen=set()
    for s in key:
        for nb in g2[s]:
            if (s,nb) in seen: continue
            path=[s,nb]; seen.add((s,nb))
            while g2.degree(path[-1])==2: path.append([n for n in g2[path[-1]] if n!=path[-2]][0])
            seen.add((path[-1],path[-2]))
            if len(path)<7 and (g2.degree(path[-1])==1 or g2.degree(s)==1): continue
            q=tm(path); n=max(2,len(q)); 
            k=min(9,len(q)//2*2+1); pad=np.vstack([np.repeat(q[:1],k,0),q,np.repeat(q[-1:],k,0)]); q2=np.c_[nd.gaussian_filter1d(pad[:,0],2.2),nd.gaussian_filter1d(pad[:,1],2.2)][k:-k]; q2[0]=q[0]; q2[-1]=q[-1]; L.append(q2)
print('river pieces',len(L))
in_=unary_union([ped,gor]).buffer(500)
L=[l for l in L if LineString(l).intersects(in_)]
b=before
R=osm('rivers'); names_=('Serpentine River','Huon River','Gordon River','Anne River')
RL=[LineString(way(e)).difference(unary_union([ped,gor])) for e in R if e['tags'].get('name') in names_ and len(e.get('geometry') or [])>1]; RR0=[np.array(g.coords) for l in RL for g in getattr(l,'geoms',[l]) if not g.is_empty]
b=fr.lines(b,RR0,(78,120,134),2.4,2,.9); b=fr.lines(b,L,(78,120,134),2.6,2,.95).astype('f4')
# the beach along the old lake's eastern shore, and the lake itself
sm=lake.buffer(260).buffer(-520).buffer(260); cx=sm.centroid.x; ea=sm.buffer(330).difference(sm).intersection(Polygon([(cx+500,sm.bounds[1]-400),(cx+4000,sm.bounds[1]-400),(cx+4000,sm.bounds[3]+100),(cx+500,sm.bounds[3]+100)])).buffer(-60).buffer(60)
m=nd.gaussian_filter(fr.mask(ea),1.2)[...,None]; b=b*(1-m)+np.array([243,222,208.])*m
wl=[sm,edgar.buffer(60).buffer(-60)]; m=nd.gaussian_filter(fr.mask(unary_union(wl)),.8)[...,None]; b=b*(1-m)+np.array([62,110,134.])*m
Image.fromarray(np.clip(b,0,255).astype('u1')).save('maps/pedder_before.png'); 
R=osm('rivers'); names_=('Serpentine River','Huon River','Gordon River','Anne River')
RL=[LineString(way(e)).difference(unary_union([ped,gor])) for e in R if e['tags'].get('name') in names_ and len(e.get('geometry') or [])>1]; RR=[np.array(g.coords) for l in RL for g in getattr(l,'geoms',[l]) if not g.is_empty]
a=fr.lines(after,RR,(74,118,136),2.4,2,.9); Image.fromarray(a).save('maps/pedder_after.png'); print(a.shape,'old lake',sm.area/1e6,'km2; reservoir',ped.area/1e6)
json.dump(dict(lake=[list(p) for p in fr.px(sm.exterior.coords)],now=[[list(q) for q in fr.px(p.exterior.simplify(20).coords)] for p in getattr(ped,'geoms',[ped]) if p.area>1e5]),open('maps/pedder.json','w'))
S=Image.new('RGB',(a.shape[1],a.shape[0]*2)); S.paste(Image.open('maps/pedder_before.png'),(0,0)); S.paste(Image.open('maps/pedder_after.png'),(0,a.shape[0])); S.resize((1000,int(1000*S.size[1]/S.size[0]))).save('/tmp/ped.png')
