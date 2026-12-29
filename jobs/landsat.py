# Lake Pedder from space: the first Landsat passes, a clear 1980s one, and today. Public domain (USGS), Copernicus Sentinel-2.
import requests, rasterio, numpy as np, json, os
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
S=requests.Session()
def tok(c): return S.get(f'https://planetarycomputer.microsoft.com/api/sas/v1/token/{c}',timeout=60).json()['token']
def grab(href,t,box,res,how=Resampling.bilinear):
    x0,y0,x1,y1=box; W=int((x1-x0)/res); H=int((y1-y0)/res); T=from_origin(x0,y1,res,res); out=np.zeros((H,W),'float32')
    with rasterio.open('/vsicurl/'+href+'?'+t) as d: reproject(rasterio.band(d,1),out,dst_transform=T,dst_crs='EPSG:28355',resampling=how,src_nodata=0,dst_nodata=0)
    return out
BOX=(415000,5225000,475000,5275000); WIDE=(375000,5215000,485000,5335000)
t=tok('landsat-c2-l1'); F=json.load(open('out/mss.json'))
want=['LM01_L1GS_096090_19721106_02_T2','LM01_L1GS_097090_19730205_02_T2','LM01_L1TP_097090_19730822_02_T2','LM03_L1TP_097090_19820212_02_T2','LM02_L1TP_097090_19810226_02_T2']
for f in F:
    if f['id'] not in want: continue
    b={}
    for k in ['green','red','nir08','nir09']:
        if k in f['assets']:
            try: b[k]=grab(f['assets'][k]['href'],t,WIDE,60)
            except Exception as e: print(f['id'],k,repr(e)[:200])
    if b: np.savez_compressed('out/mss_'+f['properties']['datetime'][:10]+'.npz',**{k:np.clip(v,0,65535).astype('uint16') for k,v in b.items()}); print(f['id'],{k:(float(v.min()),float(v.max())) for k,v in b.items()})
# today: least cloudy Sentinel-2 per tile
c='sentinel-2-l2a'; t=tok(c)
r=S.post('https://planetarycomputer.microsoft.com/api/stac/v1/search',json=dict(collections=[c],bbox=[145.4,-43.2,146.8,-42.2],datetime='2019-11-01T00:00:00Z/2026-12-20T00:00:00Z',limit=1000,query={'eo:cloud_cover':{'lt':4}}),timeout=90).json()
G=r.get('features',[]); print('s2 scenes',len(G)); best={}
for f in G:
    m=int(f['properties']['datetime'][5:7])
    if m not in (11,12,1,2,3): continue
    k=f['properties']['s2:mgrs_tile']; best.setdefault(k,[]).append((f['properties']['eo:cloud_cover']+f['properties'].get('s2:nodata_pixel_percentage',0)*.5,f))
print({k:len(v) for k,v in best.items()})
for name,box,res in [('pedder',BOX,15),('wide',WIDE,40)]:
    x0,y0,x1,y1=box; H=int((y1-y0)/res); W=int((x1-x0)/res); acc=np.zeros((3,H,W),'float32'); used=[]
    for k,v in sorted(best.items()):
        for sc,f in sorted(v,key=lambda a:a[0])[:2]:
            try:
                a=np.stack([grab(f['assets'][b]['href'],t,box,res,Resampling.average) for b in ('B04','B03','B02')])
                if f['properties']['datetime']>'2022-01-25': a=np.where(a>0,np.maximum(a-1000,1),0)
                m=(acc[0]==0)&(a.min(0)>0); acc[:,m]=a[:,m]; used.append((k,f['properties']['datetime'][:10],round(f['properties']['eo:cloud_cover'],2)))
            except Exception as e: print('s2',k,repr(e)[:160])
    print(name,used,'filled',float((acc[0]>0).mean()))
    np.savez_compressed(f'out/s2_{name}.npz',rgb=np.clip(acc,0,65535).astype('uint16'))
