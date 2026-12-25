"""Routes, terrain and town names for the race maps (Tour Down Under and the Classics)."""
import requests,re,io,os,json,zipfile,math,time,unicodedata
import numpy as np
from PIL import Image
from pyproj import Transformer,CRS
from concurrent.futures import ThreadPoolExecutor
O='out/races';os.makedirs(O+'/dem',exist_ok=True)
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
# --- towns
towns={}
for cc in ['AU','IT','FR','BE']:
    r=get(f'https://download.geonames.org/export/dump/{cc}.zip');rows=[]
    for l in zipfile.ZipFile(io.BytesIO(r.content)).read(cc+'.txt').decode().split('\n'):
        a=l.split('\t')
        if len(a)<15:continue
        la,lo=float(a[4]),float(a[5])
        if cc=='AU' and not(-36.2<la<-33.8 and 137.5<lo<140.2):continue
        if cc=='IT' and not la>42.4:continue
        if cc=='FR' and not(la>49 and 1.3<lo<4.6):continue
        rows.append([a[1],a[2],round(la,5),round(lo,5),int(a[14] or 0),a[6]+'.'+a[7],a[3]])
    towns[cc]=rows;print(cc,len(rows))
nz=lambda s:re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def find(cc,name,near,cls='P'):
    c=[t for t in towns[cc] if (nz(name) in (nz(t[0]),nz(t[1])) or (nz(name) in [nz(q) for q in t[6].split(',')])) and (t[5][0]==cls)]
    if not c:return None
    c.sort(key=lambda t:math.hypot(t[2]-near[0],(t[3]-near[1])*.7));t=c[0]
    return t if math.hypot(t[2]-near[0],(t[3]-near[1])*.7)<.35 else None
# --- Tour Down Under: the organiser's own files
base='https://tourdownunder.com.au/race/stages/';tdu={}
slugs=['race-day-1-henley-beach-to-gumeracha','race-day-2-angaston-to-angaston','race-day-3-lobethal-to-campbelltown','race-day-4-glenelg-to-victor-harbor','race-day-5-christies-beach-to-willunga-hill','race-day-6-norwood-to-stirling']
alt=['race-day-1-henley-beach-to-gumeracha','vanguard-race-day-2-angaston-to-angaston','race-day-3-lobethal-to-campbelltown','race-day-4-glenelg-to-victor-harbor','mywhoosh-race-day-5-christies-beach-to-willunga-hill','bmw-race-day-6-norwood-to-stirling']
import html as H
for i in range(6):
    r=None
    for u in [base+slugs[i],'https://tourdownunder.com.au/race/mens/stages/'+alt[i],base+alt[i]]:
        r=get(u)
        if r is not None:break
    if r is None:print('no page',i+1);continue
    t=r.text;txt=re.sub(r'\s*\n\s*','\n',H.unescape(re.sub('<[^>]+>','\n',re.sub(r'(?s)<(script|style).*?</\1>','',t))))
    open(f'{O}/tdu{i+1}.txt','w').write(txt)
    for m in dict.fromkeys(re.findall(r'file-(?:download|preview)/\?key=[0-9a-f-]+',t)):
        q=get('https://tourdownunder.com.au/'+m)
        if q is None:continue
        print(i+1,m,len(q.content),q.content[:60])
        if b'<gpx' in q.content[:3000]:
            open(f'{O}/tdu{i+1}.gpx','wb').write(q.content)
            p=[(float(b),float(a)) for a,b in re.findall(r'<(?:trkpt|rtept)[^>]*?lat="([-\d.]+)"[^>]*?lon="([-\d.]+)"',q.text)] or [(float(a),float(b)) for a,b in re.findall(r'<(?:trkpt|rtept)[^>]*?lon="([-\d.]+)"[^>]*?lat="([-\d.]+)"',q.text)]
            print('  gpx points',len(p));
            if len(p)>50:tdu.setdefault(i+1,p)
# --- the Classics: roads through the published key places
IT,FR,BE='IT','FR','BE'
FIX={'Pavia':(45.1860,9.1550),'Binasco':(45.3340,9.1000),'Certosa di Pavia':(45.2570,9.1470),'Casteggio':(45.0120,9.1240),'Voghera':(44.9930,9.0090),'Tortona':(44.8970,8.8650),
'Brugge':(51.2086,3.2242),'Torhout':(51.0660,3.1000),'Compiègne':(49.4180,2.8260),'Noyon':(49.5810,3.0000),'Guiscard':(49.6560,3.0510),'Saint-Quentin':(49.8480,3.2870),'Remouchamps':(50.4800,5.7120),'Monte Sante Marie':(43.2620,11.5610)}
R={
'strade':(IT,(43.2,11.45),['Siena','Costalpino','Rosia','Radi','Murlo','Buonconvento','Montalcino','Torrenieri',"San Giovanni d'Asso",'Buonconvento',"Monteroni d'Arbia",'Asciano','Monte Sante Marie','Castelnuovo Berardenga','Monteaperti','Pianella','Vagliagli','Pontignano','Siena']),
'sanremo':(IT,(44.5,8.6),['Pavia','Certosa di Pavia','Casteggio','Voghera','Tortona','Basaluzzo',"Capriata d'Orba",'Ovada','Campo Ligure','Voltri','Arenzano','Varazze','Savona','Spotorno','Noli','Finale Ligure','Loano','Albenga','Alassio','Laigueglia','Cervo','Diano Marina','Imperia','San Lorenzo al Mare','Cipressa','Santo Stefano al Mare','Arma di Taggia','Poggio','Sanremo']),
'flanders':(BE,(50.85,3.5),['Brugge','Torhout','Roeselare','Izegem','Waregem','Oudenaarde','Kwaremont','Maarke-Kerkem','Zottegem','Brakel','Ronse','Kwaremont','Paterberg','Koppenberg','Etikhove','Ronse','Kwaremont','Paterberg','Oudenaarde']),
'roubaix':(FR,(50.2,3.2),['Compiègne','Noyon','Guiscard','Saint-Quentin','Bohain-en-Vermandois','Busigny','Troisvilles','Viesly','Quiévy','Saint-Python','Haspres','Haveluy','Wallers','Hornaing','Warlaing','Beuvry-la-Forêt','Orchies','Bersée','Mons-en-Pévèle','Mérignies','Ennevelin','Templeuve-en-Pévèle','Cysoing','Wannehain','Camphin-en-Pévèle','Gruson','Willems','Hem','Roubaix']),
'liege':(BE,(50.3,5.7),['Liège','Beaufays','Aywaille','Manhay','Houffalize','Bastogne','La Roche-en-Ardenne','Samrée','Vielsalm','Grand-Halleux','Wanne','Stavelot','Francorchamps','Spa','Theux','Desnié','Remouchamps','Sprimont','Esneux','Boncelles','Liège']),
'lombardia':(IT,(45.8,9.5),['Como','Erba','Asso','Magreglio','Bellagio','Lecco','Brivio','Almenno San Salvatore','Roncola','Berbenno','Zogno','Serina','Oltre il Colle','Ponte Nossa','Gazzaniga','Ganda','Selvino','Nembro','Bergamo']),
}
routes={'tdu%d'%k:v for k,v in tdu.items()};keys={}
for k,(cc,near,names) in R.items():
    pts=[];last=near
    for n in names:
        t=[n,n,*FIX[n]] if n in FIX else find(cc,n,last if pts else near) or find(cc,n,near)
        if t is None:print(k,'NOT FOUND',n);continue
        pts.append((t[3],t[2],n));last=(t[2],t[3])
    keys[k]=pts
    co=';'.join(f'{a:.5f},{b:.5f}' for a,b,_ in pts)
    r=get(f'https://routing.openstreetmap.de/routed-bike/route/v1/driving/{co}?overview=full&geometries=geojson&continue_straight=true')
    if r is None:print('no route',k);continue
    d=r.json()['routes'][0];routes[k]=d['geometry']['coordinates'];print(k,round(d['distance']/1000,1),'km',[ (n,round(l['distance']/1000,1)) for (_,_,n),l in zip(pts[1:],d['legs'])]);time.sleep(1.5)
json.dump({'routes':routes,'keys':keys},open(O+'/routes.json','w'))
json.dump(towns,open(O+'/towns_all.json','w'),ensure_ascii=False) if 0 else None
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
prof={}
for n,c in routes.items():
    k='tdu' if n.startswith('tdu') else 'classics';c=np.array(c)[:,:2];x,y=xy(k,c[:,0],c[:,1])
    w=max((x.max()-x.min())*1.42,(y.max()-y.min())*32/27*1.5);bake(n,k,float((x.max()+x.min())/2),float((y.max()+y.min())/2),float(w))
    s=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))];q=np.linspace(0,s[-1],900)
    e=dem(np.interp(q,s,c[:,0]),np.interp(q,s,c[:,1]),12);cache.clear();prof[n]=dict(km=float(s[-1]),e=np.round(e,1).tolist())
bake('base_tdu','tdu',0,0,230,2048)
x,y=xy('classics',[1.6,12.4],[53.0,42.6]);bake('base_classics','classics',float(x.mean()),float(y.mean()),float((y[1]-y[0])*32/27*1.04),2048)
json.dump(dict(meta=meta,prof=prof),open(O+'/meta.json','w'))
# towns inside each map only
out={}
for n,m in meta.items():
    if n.startswith('base'):continue
    k=m['k'];cx,cy,w=m['view'];L=[]
    for cc in (['AU'] if k=='tdu' else ['IT','FR','BE']):
        t=[t for t in towns[cc] if t[5][0]=='P' and not t[5].endswith(('PPLX','PPLH','PPLQ'))];x,y=xy(k,[a[3] for a in t],[a[2] for a in t])
        L+=[[a[0],round(float(p),3),round(float(q),3),a[4]] for a,p,q in zip(t,x,y) if abs(p-cx)<w/2 and abs(q-cy)<w*.42 and (a[4]>400 or k=='tdu')]
    L.sort(key=lambda a:-a[3]);out[n]=L[:260]
json.dump(out,open(O+'/labels.json','w'),ensure_ascii=False)
hills=['Checker Hill','Mengler Hill','Menglers Hill','Willunga Hill','Corkscrew Hill','Norton Summit','Ashton','Nettle Hill','Chandlers Hill','Athelstone','Gumeracha','Montacute','Cudlee Creek']
print([t[:6] for t in towns['AU'] if t[0] in hills])
print([t[:6] for t in towns['BE'] if re.search('Redoute|Faucons|Paterberg|Koppenberg|Kwaremont|Taaienberg|Kruisberg|Stockeu',t[0]+t[6])][:30])
print([t[:6] for t in towns['IT'] if re.search('Turchino|Ghisallo|Passo di Ganda|Sante Marie|Pinzuto|Tolfe|Poggio di San|Poggio Di San',t[0]+t[6])][:30])
