"""Bake the Mono Basin map layers.
In : USGS 3DEP 40 m terrain, USGS MF-2393 lake floor (10 m), USGS imagery, TIGER US 395. All UTM 11N NAD83.
Out: height.png (ground, ft), join.png (extra ft before a cell joins the lake), ground.jpg, data.js
"""
import sys, json, heapq, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from pyproj import Transformer
from scipy import ndimage as ndi
from PIL import Image
S,BATH,OUT=sys.argv[1:4]
OFF=3.3      # ft, 3DEP (NAVD88) minus lake gauge datum, measured on shore where both grids overlap
CAP=7150.0   # ft, highest level that stays inside this map extent
d=rasterio.open(S+'/dem40b.tif'); T=d.transform; dem=d.read(1)/.3048-OFF; H,W=dem.shape
b=rasterio.open(BATH); ba=np.full(dem.shape,np.nan,'f4')
reproject(b.read(1,masked=True).filled(np.nan).astype('f4'),ba,src_transform=b.transform,src_crs='EPSG:26911',dst_transform=T,dst_crs='EPSG:26911',resampling=Resampling.average,src_nodata=np.nan,dst_nodata=np.nan)
w=np.clip((6389.5-ba)/3,0,1); w[np.isnan(ba)]=0
z=np.where(w>0,w*np.nan_to_num(ba)+(1-w)*dem,dem)
flat=(np.abs(dem-(1945.39/.3048-OFF))<.15)&np.isnan(ba)
if flat.any():
    ix=ndi.distance_transform_edt(flat,return_distances=False,return_indices=True); z=np.where(flat,z[tuple(ix)],z)
z=z.astype('f4')
s=tuple(int(v) for v in np.unravel_index(np.nanargmin(ba),ba.shape))
fill=np.full(z.shape,np.inf,'f4'); par=np.full(z.shape,-1,'i4'); fill[s]=z[s]; pq=[(float(z[s]),s[0],s[1])]
N8=[(1,0),(-1,0),(0,1),(0,-1)]
while pq:
    l,y,x=heapq.heappop(pq)
    if l>fill[y,x]: continue
    for dy,dx in N8:
        a,c=y+dy,x+dx
        if 0<=a<H and 0<=c<W:
            n=max(l,float(z[a,c]))
            if n<fill[a,c]: fill[a,c]=n; par[a,c]=y*W+x; heapq.heappush(pq,(n,a,c))
A=1600/4046.8564
def stats(L): m=fill<=L; return m.sum()*A,(L-z[m]).sum()*A
m=fill<=CAP; e=m[0].any(),m[-1].any(),m[:,0].any(),m[:,-1].any(); print('cap touches edge N,S,W,E',e,'first at',float(fill[0].min()),'cells',int(m[0].sum()),[int((fill[0]<=q).sum()) for q in (7070,7100,7150)])
hyp=[[L,*map(round,stats(L))] for L in list(range(6380,7141,20))+[int(CAP)]]
for L in (6382,6417,6428): print(L,[round(v) for v in stats(L)])
# landbridge check
ll=Transformer.from_crs('EPSG:4269','EPSG:26911',always_xy=True)
def px(la,lo): e,n=ll.transform(lo,la); return (e-T.c)/40,(T.f-n)/40
places=dict(leevining=('Lee Vining',37.9574,-119.1221),southtufa=('South Tufa',37.9386,-119.0270),negit=('Negit Island',38.0205,-119.0530),paoha=('Paoha Island',37.9960,-119.0290),blackpoint=('Black Point',38.0300,-119.0930),panum=('Panum Crater',37.9285,-119.0490),monocraters=('Mono Craters',37.8780,-119.0070),dana=('Mount Dana',37.9000,-119.2211),grant=('Grant Lake',37.8370,-119.1080),bodie=('Bodie',38.2120,-119.0120))
P=[]
for k,(n,la,lo) in places.items():
    x,y=px(la,lo); xi,yi=int(x),int(y); P.append(dict(id=k,name=n,x=round(x,1),y=round(y,1))); win=z[yi-12:yi+13,xi-12:xi+13]; print(n,xi,yi,'ft',round(float(z[yi,xi])),'max near',round(float(win.max())),'join',round(float(fill[yi,xi]),1))
nx,ny=[int(v) for v in px(*places['negit'][1:])]
for L in (6380,6379,6378,6377,6376,6375,6374,6373,6372):
    lab,_=ndi.label(~(fill<=L)); a=z[ny-12:ny+13,nx-12:nx+13]; k=np.unravel_index(a.argmax(),a.shape); print(L,'Negit joined to shore',lab[ny-12+k[0],nx-12+k[1]]==lab[0,0])
def rdp(p,t):
    if len(p)<3: return p
    p=np.asarray(p,float); a,c=p[0],p[-1]; v=c-a; q=p-a; dd=np.abs(v[0]*q[:,1]-v[1]*q[:,0])/(np.hypot(*v) or 1) if np.hypot(*v)>0 else np.hypot(*q.T); i=dd.argmax()
    return np.vstack([rdp(p[:i+1],t)[:-1],rdp(p[i:],t)]) if dd[i]>t else np.array([a,c])
heads={'Lee Vining Creek':(37.9360,-119.2330),'Mill Creek':(38.0320,-119.2220),'Rush Creek':(37.7830,-119.1260),'Parker Creek':(37.8330,-119.1540),'Walker Creek':(37.8740,-119.1650)}
C=[]
for n,(la,lo) in heads.items():
    x,y=[int(v) for v in px(la,lo)]; i=y*W+x; p=[]
    while i>=0 and z.flat[i]>6370: p.append((i%W+.5,i//W+.5)); i=par.flat[i]
    q=ndi.uniform_filter1d(np.array(p),5,axis=0,mode='nearest'); q=rdp(q,.8); print(n,len(p),len(q)); C.append(dict(name=n,p=[round(float(v),1) for v in q.ravel()]))
R=[]
for f in json.load(open(S+'/roads3.json'))['features']:
    for path in f['geometry']['paths']:
        q=rdp([((e-T.c)/40,(T.f-n)/40) for e,n in path],.8); q=np.asarray(q)
        q=q[(q[:,0]>1)&(q[:,0]<W-1)&(q[:,1]>1)&(q[:,1]<H-1)]
        if len(q)>1: R.append([round(float(v),1) for v in q.ravel()])
# ground texture
im=np.asarray(Image.open(S+'/imageryb.jpg').convert('RGB')).astype('f4'); h,wd=im.shape[:2]
yy,xx=np.mgrid[:h,:wd]; dist=((xx-1108)*810-(yy)*(1980-1108))/np.hypot(810,872)  # px NE of the photo seam
A1=(dist>12)&(dist<220); B1=(dist<-12)&(dist>-220)
t=np.clip(dist/6+.5,0,1)[...,None]
fix=(im-im[A1].mean(0))/im[A1].std(0)*(im[B1].std(0)*1.05)+im[B1].mean(0); im=im*(1-t)+fix*t
up=lambda a,o=1: ndi.zoom(a,(h/H,wd/W),order=o)[:h,:wd]
F=up(np.minimum(fill,9000)); Z=up(z)
lake=ndi.gaussian_filter(ndi.binary_dilation(F<=6383,iterations=5).astype('f4'),1.5)*(Z<6386)
dep=np.clip((6384-Z)/150,0,1)[...,None]; bed=np.array([205,199,187.])*(1-dep)+np.array([112,116,108.])*dep
im=im*(1-lake[...,None])+bed*lake[...,None]
g=ndi.gaussian_filter(Z,.8)*.3048*2.6; cs=58000/wd; gx,gy=ndi.sobel(g,1)/8/cs,ndi.sobel(g,0)/8/cs
nn=np.sqrt(gx**2+gy**2+1); sh=(gx*.52+gy*.52+.68)/nn
flatv=.68; shade=np.clip(1+(sh-flatv)*.75,.45,1.45)
occ=np.clip((Z-ndi.gaussian_filter(Z,28))/900,-.22,.12)
im=((im/255)**.88)*255*1.06*(shade+occ)[...,None]
Image.fromarray(np.clip(im,0,255).astype('u1')).save(OUT+'/ground.jpg',quality=86)
def enc(v,n):
    v=np.clip(np.round(v),0,65535).astype('u4'); Image.fromarray(np.dstack([v>>8,v&255,v*0]).astype('u1')).save(OUT+'/'+n,optimize=True)
enc((z-6200)*8,'height.png'); dl=(fill-z); dl[fill>CAP]=8000; dl[fill>CAP]=np.maximum(8000-0*z[fill>CAP],0); enc(dl*8,'join.png')
json.dump(dict(W=W,H=H,places=P,creeks=C,road=R,hyp=hyp),open(OUT+'/geo.json','w'),separators=(',',':'))
