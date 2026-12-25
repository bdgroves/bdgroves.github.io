"""Routes, terrain and town names for the race maps (Tour Down Under and the Classics)."""
import requests,re,io,os,json,zipfile,math,time,unicodedata
import numpy as np
from PIL import Image
from pyproj import Transformer,CRS
from concurrent.futures import ThreadPoolExecutor
O='out/races2';os.makedirs(O+'/dem',exist_ok=True)
S=requests.Session();S.headers['User-Agent']='brooksgroves.com race maps (contact@brooksgroves.com)'
def get(u,**k):
    for i in range(4):
        try:
            r=S.get(u,timeout=60,**k)
            if r.status_code==200:return r
            print(r.status_code,u[:140])
            if r.status_code in(403,404):return None
        except Exception as e:print('err',e)
        time.sleep(2+3*i)
P={'tdu':CRS.from_proj4('+proj=lcc +lat_1=-34.4 +lat_2=-35.5 +lat_0=-35 +lon_0=138.8 +datum=WGS84 +units=km'),
   'classics':CRS.from_proj4('+proj=lcc +lat_1=42 +lat_2=53 +lat_0=47.5 +lon_0=6 +datum=WGS84 +units=km')}
F={k:Transformer.from_crs(4326,v,always_xy=True) for k,v in P.items()};B={k:Transformer.from_crs(v,4326,always_xy=True) for k,v in P.items()}
def xy(k,lon,lat):
    x,y=F[k].transform(np.asarray(lon),np.asarray(lat));return x,-y
NEED=['FR','IT','SM','ES','CH','LI','BE','NL','DE']
BOX={'DE':(49.7,53.8,7.5,10.6),'NL':(50.7,51.1,5.6,6.2)}
# --- towns
towns={}
for cc in (NEED if not os.environ.get('NOTOWNS') else []):
    r=get(f'https://download.geonames.org/export/dump/{cc}.zip');rows=[]
    for l in zipfile.ZipFile(io.BytesIO(r.content)).read(cc+'.txt').decode().split('\n'):
        a=l.split('\t')
        if len(a)<15:continue
        la,lo=float(a[4]),float(a[5])
        if cc in BOX and not(BOX[cc][0]<la<BOX[cc][1] and BOX[cc][2]<lo<BOX[cc][3]):continue
        rows.append([a[1],a[2],round(la,5),round(lo,5),int(a[14] or 0),a[6]+'.'+a[7],a[3]])
    towns[cc]=rows;print(cc,len(rows))
nz=lambda s:re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def find(cc,name,near,cls='P'):
    c=[t for t in towns[cc] if (nz(name) in (nz(t[0]),nz(t[1])) or (nz(name) in [nz(q) for q in t[6].split(',')])) and (t[5][0]==cls)]
    if not c:return None
    c.sort(key=lambda t:math.hypot(t[2]-near[0],(t[3]-near[1])*.7));t=c[0]
    return t if math.hypot(t[2]-near[0],(t[3]-near[1])*.7)<.35 else None
# --- terrain
cache={}
def tile(z,x,y):
    if (z,x,y) not in cache:
        r=get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png')
        a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32) if r else np.full((256,256,3),(128,0,0),np.float32)
        cache[z,x,y]=(a[...,0]*256+a[...,1]+a[...,2]/256-32768).astype(np.float32)
    return cache[z,x,y]
def dem(lon,lat,z):
    n=2**z*256;u=(lon+180)/360*n-.5;v=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n-.5
    X0,X1,Y0,Y1=int(u.min()//256),int((u.max()+1)//256),int(v.min()//256),int((v.max()+1)//256)
    need=[(z,x,y) for x in range(X0,X1+1) for y in range(Y0,Y1+1)]
    with ThreadPoolExecutor(16) as e:list(e.map(lambda q:tile(*q),need))
    M=np.block([[tile(z,x,y) for x in range(X0,X1+1)] for y in range(Y0,Y1+1)]);u=u-X0*256;v=v-Y0*256
    i=np.clip(u.astype(int),0,M.shape[1]-2);j=np.clip(v.astype(int),0,M.shape[0]-2);f=u-i;g=v-j
    from scipy.ndimage import median_filter
    md=median_filter(M,5);bad=np.abs(M-md)>120;M=np.where(bad,md,M)
    return (M[j,i]*(1-f)+M[j,i+1]*f)*(1-g)+(M[j+1,i]*(1-f)+M[j+1,i+1]*f)*g
meta={}
def bake(name,k,cx,cy,w,W=1600):
    H_=round(W*27/32);h=w*27/32
    gx,gy=np.meshgrid(cx+((np.arange(W)+.5)/W-.5)*w,cy+((np.arange(H_)+.5)/H_-.5)*h)
    lon,lat=B[k].transform(gx,-gy);px=w/W*1000
    z=int(np.clip(round(math.log2(156543*math.cos(math.radians(lat.mean()))/px)),5,13))
    a=dem(lon,lat,z);np.savez_compressed(f'{O}/dem/{name}.npz',a=np.round(a).astype(np.int16));cache.clear()
    # Blue Marble land colour
    la0,la1,lo0,lo1=lat.min()-.1,lat.max()+.1,lon.min()-.1,lon.max()+.1
    r=get('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi',params=dict(SERVICE='WMS',REQUEST='GetMap',VERSION='1.1.1',LAYERS='BlueMarble_NextGeneration',STYLES='',SRS='EPSG:4326',BBOX=f'{lo0},{la0},{lo1},{la1}',WIDTH=1200,HEIGHT=1000,FORMAT='image/jpeg'))
    if r and r.content[:2]==b'\xff\xd8':
        open(f'{O}/dem/{name}_bm.jpg','wb').write(r.content)
    meta[name]=dict(k=k,view=[cx,cy,w],bm=[lo0,la0,lo1,la1],z=z);print(name,z,round(px),'m/px',a.min(),a.max())
