import json,numpy as np,cv2,sys,re,base64
from pyproj import Transformer,CRS
D='/home/claude/flightdata/out/races/'
M=json.load(open(D+'meta.json'))['meta']
P={'tdu':'+proj=lcc +lat_1=-34.4 +lat_2=-35.5 +lat_0=-35 +lon_0=138.8 +datum=WGS84 +units=km','classics':'+proj=lcc +lat_1=42 +lat_2=53 +lat_0=47.5 +lon_0=6 +datum=WGS84 +units=km'}
F={k:Transformer.from_crs(4326,CRS.from_proj4(v),always_xy=True) for k,v in P.items()};B={k:Transformer.from_crs(CRS.from_proj4(v),4326,always_xy=True) for k,v in P.items()}
def polys(fn,bb):
    for f in json.load(open(fn))['features']:
        g=f['geometry']
        if not g:continue
        for p in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            a=np.array(p[0])[:,:2]
            if a[:,0].max()<bb[0] or a[:,0].min()>bb[2] or a[:,1].max()<bb[1] or a[:,1].min()>bb[3]:continue
            yield [np.array(r)[:,:2] for r in p]
def raster(fn,k,v,W,H,bb):
    m=np.zeros((H,W),np.uint8)
    for rings in polys(fn,bb):
        for i,r in enumerate(rings):
            q=r.copy();q[:,0]=np.clip(q[:,0],bb[0]-12,bb[2]+12);q[:,1]=np.clip(q[:,1],max(-80,bb[1]-10),min(80,bb[3]+10))
            if len(q)<4000:   # densify long clipped edges
                pass
            x,y=F[k].transform(q[:,0],q[:,1]);y=-y
            px=np.c_[(x-v[0])/v[2]*W+W/2,(y-v[1])/v[2]*W+H/2]
            cv2.fillPoly(m,[np.round(np.clip(px,-1e5,1e5)*16).astype(np.int32)],255 if i==0 else 0,cv2.LINE_AA,4)
    return m.astype(np.float32)/255
def bake(n):
    m=M[n];k=m['k'];v=m['view'];a=np.load(D+f'dem/{n}.npz')['a'].astype(np.float32);H,W=a.shape;px=v[2]*1000/W
    bb=[m['bm'][0],m['bm'][1],m['bm'][2],m['bm'][3]]
    if k in('tdu','quebec'):
        sea=(a<=(0.5 if k=='tdu' else 6)).astype(np.uint8);c,l,s,_=cv2.connectedComponentsWithStats(sea);keep=np.zeros_like(sea)
        for i in range(1,c):
            if s[i,4]*px*px/1e6>(6 if k=='tdu' else 1.5):keep[l==i]=1
        land=1-cv2.GaussianBlur(keep.astype(np.float32),(0,0),.8)
    else:
        land=raster('ne_10m_land.geojson',k,v,W,H,bb)
        if n=='base_classics' or 1:pass
    lake=np.zeros_like(a)
    for f in ['ne_10m_lakes.geojson','ne_10m_lakes_europe.geojson']:lake=np.maximum(lake,raster(f,k,v,W,H,bb))
    if n=='sanremo' or n=='lombardia' or k=='classics' or n in('tdu4','base_tdu'):land=land*(1-lake)
    e=np.where(land>.5,np.maximum(a,0),0)
    e=cv2.GaussianBlur(e,(0,0),.9 if px>25 else 2.0 if px>15 else 2.6)
    # light from the northwest, more vertical stretch on gentle ground
    gy,gx=np.gradient(e,px);rel=np.percentile(np.hypot(gx,gy)[land>.5],92);z=np.clip(.62/max(rel,.01),1.2,9)
    gx*=z;gy*=z;nz=1/np.sqrt(1+gx*gx+gy*gy)
    sh=0
    for az,w in((315,.62),(270,.2),(0,.18)):
        t=np.radians(az);lx,ly=np.sin(t),-np.cos(t);al=np.radians(42)
        sh=sh+w*np.clip((-gx*lx-gy*ly)*nz*np.cos(al)+nz*np.sin(al),0,1)
    sh=sh/np.sin(np.radians(42))
    # soft broad shading gives the big ridges weight
    b=cv2.GaussianBlur(e,(0,0),9);ridge=np.clip((e-b)/max(np.percentile(np.abs(e-b),97),1),-1,1)
    bm=cv2.imread(D+f'dem/{n}_bm.jpg').astype(np.float32)/255
    gxg,gyg=np.meshgrid(v[0]+((np.arange(W)+.5)/W-.5)*v[2],v[1]+((np.arange(H)+.5)/H-.5)*v[2]*H/W)
    lo,la=B[k].transform(gxg,-gyg)
    u=((lo-bb[0])/(bb[2]-bb[0])*bm.shape[1]-.5).astype(np.float32);w=((bb[3]-la)/(bb[3]-bb[1])*bm.shape[0]-.5).astype(np.float32)
    c=cv2.remap(bm,u,w,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);c=cv2.GaussianBlur(c,(0,0),float(np.clip(1500/px,2.2,60)))
    L=c.mean(2,keepdims=True);c=L+(c-L)*.55
    snow=np.clip((L-.45)/.3,0,1)
    gr=np.clip((c[...,1:2]-c[...,2:3])/.045,0,1)*.75+.12;tone=np.array([.34,.555,.60],np.float32)*(1-gr)+np.array([.31,.50,.44],np.float32)*gr
    hi=np.clip(e/max(np.percentile(e[land>.5],98),60),0,1)[...,None]
    ld=np.clip(L/.27,.72,1.35)*tone*(1-.0*hi)+np.array([.12,.08,.07],np.float32)*hi
    ld=ld*.86+np.clip(c*1.7,0,1)*.14;ld=ld*(1-snow)+np.array([.74,.74,.73],np.float32)*snow
    s=np.clip(sh,.0,1.55)[...,None];ld=ld*(.16+.92*s**1.35)*(1+.13*ridge[...,None])
    # water: deeper away from the shore
    dist=cv2.distanceTransform((land<.5).astype(np.uint8),cv2.DIST_L2,5)*px/1000
    q=np.clip(dist/(.05*v[2]),0,1)[...,None]**.6
    sea=np.array([.58,.50,.09],np.float32)*(1-q)+np.array([.46,.36,.055],np.float32)*q
    lnd=land[...,None];o=ld*lnd+sea*(1-lnd)
    glow=np.exp(-dist/(.0022*v[2]))[...,None]*(1-lnd);o=o+glow*np.array([.10,.09,.03],np.float32)
    rng=np.random.default_rng(3);o=o+rng.normal(0,.006,(H,W,1))
    o=(np.clip(o,0,1)*255).astype(np.uint8);cv2.imwrite(f'{n}.png',o);cv2.imwrite(f'{n}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,80]);return o
if __name__=='__main__':
    for n in sys.argv[1:] or M:bake(n);print(n)
