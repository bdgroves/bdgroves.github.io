import numpy as np, cv2, rasterio, json
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS=None
O='site/vol/'; OX,OY=690000.,1430000.
X0,X1,Y0,Y1=690500,703500,1470400,1481400; AZ=228.
r=rasterio.open('demd/dsm2014.tif'); a=r.read(1).astype('f4')/10; a[a<-100]=np.nan
a=a[:(1481400-Y0)//2]                       # 2 m, top left 690500,1481400
# existing 10 m land mask and 40 m terrain from the page
J=json.load(open(O+'data.json'))['areas']['stv']; ax=np.asarray(Image.open(O+'stv-aux.png').convert('RGB')).astype('f4'); hp=np.asarray(Image.open(O+'stv-h.png').convert('RGB')).astype('f4')
sh=(hp[...,0]*256+hp[...,1])/10-10; sd=(ax[...,1]-128)*2
H,W=a.shape
def samp(img,px):      # picture given on stv grid -> our 2 m grid
    px_m=J['w']*1000/img.shape[1]; x=(X0-OX)-J['x0']*1000; y=(OY-Y1)-J['z0']*1000
    M=np.array([[2/px_m,0,(x+1)/px_m-.5],[0,2/px_m,(y+1)/px_m-.5]],'f4')
    return cv2.warpAffine(img,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
SD=cv2.GaussianBlur(samp(sd,10),(0,0),4); SH=samp(sh,40)
ok=np.isfinite(a); land=SD>120
off=np.nanmedian((SH-a)[land&ok&(SH>100)]); print('datum shift',off, 'iqr',np.nanpercentile((SH-a)[land&ok&(SH>100)],[25,75]))
sea=np.nanmedian(a[(SD<-200)&ok]); print('sea level in file',sea)
h=np.where(ok,a-sea,SH); 
# spikes: photogrammetry blunders
m=cv2.medianBlur(h.astype('f4'),5); d=h-m; h=np.where(np.abs(d)>7,m,h)
m2=cv2.resize(ndi.median_filter(cv2.resize(h,(W//6,H//6),interpolation=cv2.INTER_AREA),7),(W,H),interpolation=cv2.INTER_LINEAR); bad=(np.abs(h-m2)>70)&(cv2.GaussianBlur(np.abs(h-m2),(0,0),6)>30)
print('blunder px',bad.mean())
# hole-filled (soft) areas: where 2 m texture is missing, add faint roughness so they do not look like wax
hf=cv2.GaussianBlur(np.abs(h-cv2.GaussianBlur(h,(0,0),2)),(0,0),7); soft=np.clip(1-(hf-.05)/.16,0,1); soft=cv2.GaussianBlur(soft.astype('f4'),(0,0),6); print('soft share on land',soft[SD>0].mean())
rs=np.random.RandomState(3); nz=sum(cv2.resize(rs.randn(H//k,W//k).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*w for k,w in((2,.35),(4,.55),(9,.9),(22,1.5)))
gy,gx=np.gradient(cv2.GaussianBlur(h,(0,0),6),2); sl=np.hypot(gx,gy)
h=h+nz*soft*np.clip(.35+sl*1.3,0,1.6)*np.clip(SD/60,0,1)
# feather to the page terrain along the south edge
yy=np.arange(H)[:,None]; t=np.clip((H-yy)*2/400.,0,1); t=t*t*(3-2*t); h=h*t+SH*(1-t)
h=np.where(SD>0,np.maximum(h*np.clip(SD/18,0,1),np.minimum(.25+SD*.04,2)),np.clip(SD*.2,-8,0)).astype('f4')
print('max',h.max(),np.unravel_index(h.argmax(),h.shape)); np.save('h2.npy',h)
def pack(tag,x0,x1,y0,y1,res,step):
    c=h[(Y1-y1)//2:(Y1-y0)//2,(x0-X0)//2:(x1-X0)//2]; w,hh=int((x1-x0)/res),int((y1-y0)/res)
    n=cv2.resize(c,(w,hh),interpolation=cv2.INTER_AREA if res>2 else cv2.INTER_LINEAR); n=cv2.GaussianBlur(n,(0,0),.7)
    gy,gx=np.gradient(n,res); k=1/np.sqrt(1+gx*gx+gy*gy); nx,nz_=-gx*k,-gy*k
    u,v=(x0-X0)/5.,(Y1-y1)/5.; M=np.array([[res/5,0,u+res/10-.5],[0,res/5,v+res/10-.5]],'f4')
    g=lambda q:cv2.warpAffine(q,M,(w,hh),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    fine=np.clip(.5+(n-cv2.GaussianBlur(n,(0,0),5/res*2))*.09,0,1)
    ao=g(AO)*np.clip(.55+.9*fine,.4,1.05)
    Image.fromarray(np.dstack([nx*127.5+127.5,nz_*127.5+127.5,np.clip(g(HZ)*4,0,255)]).round().clip(0,255).astype('u1')).save(O+f'{tag}-n.png',compress_level=3)
    Image.fromarray(np.dstack([np.clip(ao,0,1)*255,fine*255,g(cv2.resize(soft,(HZ.shape[1],HZ.shape[0]),interpolation=cv2.INTER_AREA))*255]).round().astype('u1')).save(O+f'{tag}-x.png',compress_level=3)
    m=cv2.resize(c,(int((x1-x0)/step),int((y1-y0)/step)),interpolation=cv2.INTER_AREA).astype('<f4'); m.tofile(O+f'{tag}-h.f32'); print(tag,n.shape,m.shape)
    return dict(x0=(x0-OX)/1000,z0=(OY-y1)/1000,w=(x1-x0)/1000,d=(y1-y0)/1000,nx=m.shape[1],nz=m.shape[0],step=step/1000)
h5=cv2.resize(h,(W*2//5,H*2//5),interpolation=cv2.INTER_AREA)
def horizon(az,far=4500):
    a_=np.radians(az); ux,uy=np.sin(a_),-np.cos(a_); out=np.zeros_like(h5); d=7.
    while d<far:
        s=cv2.warpAffine(h5,np.array([[1,0,ux*d/5],[0,1,uy*d/5]],'f4'),(h5.shape[1],h5.shape[0]),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=0)
        out=np.maximum(out,(s-h5)/d); d=d*1.06+2
    return out
HZ=np.degrees(np.arctan(horizon(AZ))); AO=np.mean([1-np.sin(np.arctan(horizon(z,1500))) for z in range(0,360,24)],0).astype('f4'); print('AO',np.percentile(AO,[1,10,50,90]))
meta=dict(az=AZ,cone=pack('cone',X0,X1,Y0,Y1,2.5,8),crater=pack('crater',695500,699500,1472800,1476800,2,4))
json.dump(meta,open(O+'vol.json','w')); print(meta)
