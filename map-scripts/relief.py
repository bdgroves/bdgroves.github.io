from geo import *
from scipy import ndimage as nd
from PIL import Image, ImageDraw
import json
def ramp(z,stops):
    xs=[s[0] for s in stops]; cs=np.array([[int(s[1][i:i+2],16) for i in (1,3,5)] for s in stops],float)
    return np.dstack([np.interp(z,xs,cs[:,k]) for k in range(3)])
LAND=[(0,'#c9c79f'),(60,'#b7bd8f'),(200,'#a3b081'),(400,'#b0b086'),(650,'#c6b88f'),(900,'#d8c9a5'),(1150,'#e8ddc4'),(1450,'#f7f1e4')]
SEA=np.array([143,170,178.]); LAKE=np.array([96,137,152.])
def shade(z,res,zf=1.0,az=315,alt=42):
    gy,gx=np.gradient(z*zf,res); s=np.arctan(np.hypot(gx,gy)); a=np.arctan2(-gx,gy); A=np.radians(az); L=np.radians(alt)
    return np.sin(L)*np.cos(s)+np.cos(L)*np.sin(s)*np.cos(A-np.arctan2(gx*-1,gy)) if False else np.clip(np.sin(L)*np.cos(s)+np.cos(L)*np.sin(s)*np.cos(A-(np.pi/2-np.arctan2(gy,-gx))),0,1)
def render(z,res,sea=None,lakes=None,zf=1.6,smooth=0.7):
    zz=nd.gaussian_filter(z,smooth)
    h=.55*shade(zz,res,zf)+.2*shade(zz,res,zf,270,50)+.15*shade(zz,res,zf,0,50)+.1*shade(zz,res,zf,315,70)
    big=nd.gaussian_filter(zz,2200/res); h2=shade(big,res,zf*3.0,315,50)                 # broad light so ranges read as masses
    f=np.median(h[z>5]) if (z>5).any() else .7; t=np.clip((h-f)/.42,-1,1)*.82+np.clip((h2-np.median(h2))/.35,-1,1)*.18
    c=ramp(zz,LAND); hi=np.array([255,250,236.]); lo=np.array([52,58,70.])
    up=np.clip(t,0,1)[...,None]; dn=np.clip(-t,0,1)[...,None]
    c=c*(1-up*.62)+hi*up*.62; c=c*(1-dn*.74)+lo*dn*.74*.72+c*dn*.74*.28
    # valley haze
    c=c*(1-.05)+np.array([245,240,232.])*.05
    if lakes is not None:
        e=nd.gaussian_filter(lakes.astype('f4'),1.0)[...,None]; w=LAKE; c=c*(1-e)+w*e
        ed=np.clip(nd.gaussian_filter(lakes.astype('f4'),.8)-nd.gaussian_filter(nd.binary_erosion(lakes,iterations=2).astype('f4'),.8),0,1)[...,None]; c=c*(1-ed*.35)+np.array([44,78,92.])*ed*.35
    if sea is not None:
        d=nd.distance_transform_edt(sea)*res; s=(SEA*(1-np.clip(d/60000,0,1)[...,None]*.16)+np.exp(-d/2600)[...,None]*np.array([40,34,26.]))
        e=nd.gaussian_filter(sea.astype('f4'),.7)[...,None]; c=c*(1-e)+np.clip(s,0,255)*e
        ed=np.clip(nd.gaussian_filter((~sea).astype('f4'),1)*sea,0,1)[...,None]; c=c*(1-ed*.8)+np.array([58,82,90.])*ed*.8
    return np.clip(c,0,255).astype('u1')
class Frame:
    def __init__(s,box,res): s.x0,s.y0,s.x1,s.y1=box; s.res=res; s.W=round((s.x1-s.x0)/res); s.H=round((s.y1-s.y0)/res)
    def px(s,xy): xy=np.asarray(xy,float); return np.c_[(xy[:,0]-s.x0)/s.res,(s.y1-xy[:,1])/s.res]
    def crop(s,D,tr):
        r=tr.a; i=round((tr.f-s.y1)/r); j=round((s.x0-tr.c)/r); h=round((s.y1-s.y0)/r); w=round((s.x1-s.x0)/r); a=D[i:i+h,j:j+w]
        return a if r==s.res else nd.zoom(a,(s.H/a.shape[0],s.W/a.shape[1]),order=1)
    def mask(s,g,k=3):
        im=Image.new('L',(s.W*k,s.H*k)); d=ImageDraw.Draw(im)
        for p in getattr(g,'geoms',[g]):
            if p.geom_type!='Polygon' or p.is_empty: continue
            d.polygon([tuple(q) for q in s.px(p.exterior.coords)*k],fill=255)
            for h in p.interiors: d.polygon([tuple(q) for q in s.px(h.coords)*k],fill=0)
        return np.asarray(im.resize((s.W,s.H),Image.BOX))/255.
    def lines(s,rgb,L,col,wd,k=3,al=1):
        im=Image.new('L',(s.W*k,s.H*k)); d=ImageDraw.Draw(im)
        for w in L: d.line([tuple(q) for q in s.px(w)*k],fill=255,width=max(1,round(wd*k)),joint='curve')
        a=np.asarray(im.resize((s.W,s.H),Image.BOX))[...,None]/255.*al; return np.clip(rgb*(1-a)+np.array(col,float)*a,0,255).astype('u1')
def coastland(fr):
    from shapely.ops import polygonize
    L=[LineString(way(e)) for e in osm('coast') if len(e.get('geometry') or [])>1]
    P=list(polygonize(unary_union(L))); return unary_union(P)
def lakesgeom(minha=8):
    G=[]
    for e in osm('lakes'):
        n=e['tags'].get('name','')
        if 'Harbour' in n or e['tags'].get('water') in('river','stream'): continue
        try: g=relpoly(e)
        except Exception: continue
        if g.area>minha*1e4: G.append(g)
    return G
