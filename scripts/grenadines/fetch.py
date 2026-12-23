"""Download terrain and a cloud-free Sentinel-2 blend for one area. Needs QGIS Python.
usage: python3 fetch.py mustique      (or cays, bequia, canouan, stv, all)
Saves dem_<area>.tif and s2_<area>.tif beside this script. Saint Vincent takes about an hour."""

import json,urllib.request,os,sys,time,numpy as np
from osgeo import gdal,osr
from concurrent.futures import ThreadPoolExecutor
gdal.UseExceptions()
for k,v in dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='6',GDAL_HTTP_RETRY_DELAY='2',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MULTIPLEX='YES',VSI_CACHE='TRUE').items(): gdal.SetConfigOption(k,v)
O=os.path.dirname(os.path.abspath(__file__)); log=open(O+'/log_%s.txt'%sys.argv[1],'w',buffering=1)
def say(*a): print(*a,file=log)
ll=osr.SpatialReference(); ll.ImportFromEPSG(4326); ll.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
ut=osr.SpatialReference(); ut.ImportFromEPSG(32620); tr=osr.CoordinateTransformation(ll,ut)
def box(w,s,e,n,r):
    P=[tr.TransformPoint(x,y)[:2] for x in(w,e) for y in(s,n)]; xs=[p[0] for p in P]; ys=[p[1] for p in P]
    x0=int(min(xs)//r*r); y0=int(min(ys)//r*r); x1=int(-(-max(xs)//r)*r); y1=int(-(-max(ys)//r)*r); return (x0,y0,x1,y1)
ALL={'mustique':(-61.215,12.845,-61.150,12.912,10),'cays':(-61.475,12.565,-61.330,12.675,10),'bequia':(-61.305,12.950,-61.180,13.050,10),
   'canouan':(-61.365,12.680,-61.295,12.740,10),'stv':(-61.295,13.110,-61.105,13.395,10),'all':(-61.52,12.52,-61.07,13.42,40)}
A=sys.argv[1]; B={A:ALL[A]}
def write(n,a,b,r,t):
    d=gdal.GetDriverByName('GTiff').Create(O+'/'+n,a.shape[2],a.shape[1],a.shape[0],t,['COMPRESS=DEFLATE','PREDICTOR=2' if t!=gdal.GDT_Float32 else 'PREDICTOR=3']); d.SetGeoTransform((b[0],r,0,b[3],0,-r)); d.SetProjection(ut.ExportToWkt()); d.WriteArray(a); d=None
from osgeo import ogr
def covers(f,g):
    G=ogr.CreateGeometryFromJson(json.dumps(f['geometry'])); P=[(-61.29,13.38),(-61.11,13.38),(-61.29,13.12),(-61.16,12.85),(-61.36,12.69)] if g=='20PPV' else [(-61.47,12.57),(-61.33,12.57),(-61.33,12.66),(-61.47,12.66)]
    for x,y in P:
        q=ogr.Geometry(ogr.wkbPoint); q.AddPoint_2D(x,y)
        if not G.Contains(q): return False
    return True
try:
    dem=['/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N%d_00_W062_00_DEM/Copernicus_DSM_COG_10_N%d_00_W062_00_DEM.tif'%(k,k) for k in(12,13)]
    for n,(w,s,e,nn,r) in B.items():
        b=box(w,s,e,nn,r); a=gdal.Warp('',dem,format='MEM',outputBounds=b,xRes=r,yRes=r,dstSRS='EPSG:32620',resampleAlg='cubicspline').ReadAsArray(); write('dem_'+n+'.tif',a[None].astype('f4'),b,r,gdal.GDT_Float32); say('dem',n,a.shape,float(a.max()),b)
    items={}
    for g in('20PPV','20PPU'):
        F=[]
        for y in(2022,2023,2024,2025,2026):
            q={"collections":["sentinel-2-l2a"],"bbox":[-61.5,12.4,-61.1,13.4],"datetime":"%d-11-01T00:00:00Z/%d-04-15T00:00:00Z"%(y-1,y),"query":{"eo:cloud_cover":{"lt":30}},"limit":100}
            j=json.loads(urllib.request.urlopen(urllib.request.Request("https://earth-search.aws.element84.com/v1/search",data=json.dumps(q).encode(),headers={'Content-Type':'application/json'}),timeout=60).read()); F+=[f for f in j['features'] if g in f['id']]
        F=[f for f in F if covers(f,g)]; F.sort(key=lambda f:f['properties']['eo:cloud_cover']); seen=set(); K=[]
        for f in F:
            d=f['id'].split('_')[2]
            if d in seen: continue
            seen.add(d); K.append(f)
        items[g]=K[:12]; say(g,[(f['id'],round(f['properties']['eo:cloud_cover'],1)) for f in items[g]])
    def one(t):
        u,b,r,alg=t
        for k in range(3):
            try: return gdal.Warp('',['/vsicurl/'+u],format='MEM',outputBounds=b,xRes=r,yRes=r,dstSRS='EPSG:32620',resampleAlg=alg,dstNodata=0).ReadAsArray()
            except Exception as e: err=e; time.sleep(2)
        say('fail',u,repr(err)); return None
    for n,(w,s,e,nn,r) in B.items():
        b=box(w,s,e,nn,r); gs=['20PPV']; st=[]
        for g in gs:
            for f in items[g]:
                A=f['assets']; ts=[(A[k]['href'],b,r,'average' if r>10 else 'near') for k in('red','green','blue','nir')]+[(A['scl']['href'],b,r,'near')]
                with ThreadPoolExecutor(5) as ex: R=list(ex.map(one,ts))
                if any(x is None for x in R): continue
                boa=0
                im=np.stack(R[:4]).astype('f4'); m=(R[4]==0)|(R[4]==1)|(R[4]==3)|(R[4]>=8)|(im[0]==0); im[:,m]=np.nan; lo=float(np.nanpercentile(im[0],2)) if (~m).any() else 0; im=im-1000 if lo>900 else im; say('  ',n,f['id'],'p2 red',round(lo),'valid',round(float((~m).mean()),2)); im[:,m]=np.nan; st.append(im)
        a=np.stack(st); med=np.zeros(a.shape[1:],'f4')
        import warnings; warnings.simplefilter('ignore')
        for y in range(0,a.shape[2],200): med[:,y:y+200]=np.nanpercentile(a[:,:,y:y+200],40,axis=0)
        write('s2_'+n+'.tif',np.nan_to_num(np.clip(med,1,12000)).astype('u2'),b,r,gdal.GDT_UInt16); say('s2',n,med.shape,len(st),'gaps',int(np.isnan(med[0]).sum()))
    say('DONE')
except Exception as e:
    import traceback; say(traceback.format_exc())
