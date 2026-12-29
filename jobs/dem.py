import rasterio, numpy as np, os
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
os.environ.update(AWS_NO_SIGN_REQUEST='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
src=[]
for la in range(41,45):
    for lo in range(144,149):
        n=f'Copernicus_DSM_COG_10_S{la:02d}_00_E{lo:03d}_00_DEM'
        try: src.append(rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif')); print('ok',n)
        except Exception as e: print('no',n)
def bake(name,x0,y1,x1,y0,res,how=Resampling.average):
    W=int((x1-x0)/res); H=int((y1-y0)/res); T=from_origin(x0,y1,res,res); out=np.full((H,W),np.nan,'f4')
    for s in src:
        tmp=np.full((H,W),np.nan,'f4')
        reproject(rasterio.band(s,1),tmp,dst_transform=T,dst_crs='EPSG:28355',resampling=how,dst_nodata=np.nan)
        out=np.where(np.isnan(out),tmp,out)
    q=np.clip(np.round(np.nan_to_num(out,nan=0)*10)+1000,0,65535).astype('uint16')   # decimetres + 1000
    with rasterio.open(f'out/{name}.tif','w',driver='GTiff',width=W,height=H,count=1,dtype='uint16',crs='EPSG:28355',transform=T,compress='deflate',predictor=2,tiled=True,zlevel=9) as d: d.write(q,1)
    print(name,W,H,os.path.getsize(f'out/{name}.tif')//1024,'KB',(q.max()-1000)/10)
bake('state_200',220000,5520000,630000,5140000,200)
bake('sw_60',350000,5420000,520000,5170000,60)
bake('franklin_25',385000,5330000,440000,5265000,25,Resampling.bilinear)
bake('pedder_25',415000,5275000,475000,5225000,25,Resampling.bilinear)
