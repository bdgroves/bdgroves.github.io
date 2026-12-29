import sys; sys.path.insert(0,'.')
from relief import *
from shapely import Point
import pickle
D,tr=dem('franklin2_25'); r=25; x0,y1=tr.c,tr.f; H,W=D.shape
R=osm('rivers'); river=lambda n:[way(e) for e in R if e['tags'].get('name')==n and len(e.get('geometry') or [])>1]
ij=lambda x,y:(int((y1-y)/r),int((x-x0)/r)); mn=nd.minimum_filter(D,size=5)
F=linemerge([LineString(w) for w in river('Franklin River')]); G=linemerge([LineString(w) for w in river('Gordon River')]); 
if F.geom_type!='LineString': F=max(F.geoms,key=lambda g:g.length)
if G.distance(Point(F.coords[0]))>G.distance(Point(F.coords[-1])): F=LineString(F.coords[::-1])
sp=G.project(Point(395947.4,5284612.7)); a=G.interpolate(sp-300); b=G.interpolate(sp+300); pt=G.interpolate(sp); t=np.array([b.x-a.x,b.y-a.y]); t/=np.hypot(*t); n=np.array([-t[1],t[0]])
wall=np.zeros((H,W),bool)
for u in np.arange(-1500,1500,8):
    i,j=ij(pt.x+n[0]*u,pt.y+n[1]*u); wall[i-1:i+2,j-1:j+2]=True
def prof(L,N):
    s=np.arange(0,min(L.length,N),50); z=np.full(len(s),np.nan)
    for k,q in enumerate(s):
        p=L.interpolate(q); i,j=ij(p.x,p.y)
        if 0<=i<H and 0<=j<W: z[k]=mn[i,j]
    return s,np.fmin.accumulate(z[::-1])[::-1]
sF,zF=prof(F,60000)
# Gordon, upstream from the dam
up=1 if G.interpolate(sp+20000).x>G.interpolate(sp-min(sp,20000)).x else -1
from shapely.ops import substring
Gu=substring(G,sp,G.length) if up==1 else LineString(substring(G,0,sp).coords[::-1]); sG,zG=prof(Gu,70000)
carve=D.copy()
for L,s,z in ((F,sF,zF),(Gu,sG,zG)):
    for q,zz in zip(s,z):
        for e in range(0,50,12):
            p=L.interpolate(q+e); i,j=ij(p.x,p.y)
            if 0<=i<H and 0<=j<W and zz==zz: carve[i,j]=min(carve[i,j],zz)
q=F.interpolate(600); si,sj=ij(q.x,q.y); seeds=[(si+a,sj+b) for a in range(-6,7) for b in range(-6,7)]
lvl=np.zeros((H,W),'u1'); st=[]
for h in range(4,91):
    m=(carve<=h)&~wall; lab,_=nd.label(m,structure=np.ones((3,3))); S={lab[s] for s in seeds}-{0}; fl=np.isin(lab,list(S)) if S else np.zeros_like(m)
    fl=nd.binary_closing(fl,iterations=1)&~wall|fl; lvl[(lvl==0)&fl]=h; st.append((h,round(float((lvl>0).sum()*r*r/1e6),2),round(float(np.interp(h,zF,sF/1000)),2),round(float(np.interp(h,zG,sG/1000)),2)))
print(st[::8],st[81]); ys,xs=np.nonzero((lvl>0)&(lvl<=85)); print('extent',x0+xs.min()*r,x0+xs.max()*r,y1-ys.max()*r,y1-ys.min()*r)
pickle.dump((lvl,st,F.wkt,Gu.wkt,(pt.x,pt.y),n),open('franklin.pkl','wb'))
