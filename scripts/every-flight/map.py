import shapefile, numpy as np, pyproj, base64, json
from shapely.geometry import shape, box
from shapely.ops import transform
L=[shape(s.__geo_interface__) for s in shapefile.Reader('ne_10m_land').shapes()]
def b64(p): return base64.b64encode(open('/home/claude/gren-clip/fonts/node_modules/@fontsource/'+p,'rb').read()).decode()
KIND=dict(live='#4a5c45',film='#8b3a2a',mini='#c8922a',wx='#3f6f8f',map='#7a7268')
def panel(proj,ext,W,simp):
    P=pyproj.Transformer.from_crs(4326,proj,always_xy=True).transform
    lo0,lo1,la0,la1,mid=ext; x0=P(lo0,mid)[0]; x1=P(lo1,mid)[0]; cm=(lo0+lo1)/2; y0=P(cm,la0)[1]; y1=P(cm,la1)[1]
    k=W/(x1-x0); H=(y1-y0)*k; f=lambda lon,lat:((P(lon,lat)[0]-x0)*k,(y1-P(lon,lat)[1])*k)
    clip=box(max(lo0-28,-179.9),max(la0-8,-59.9),lo1+28,la1+8); d=''
    for g in L:
        g=g.intersection(clip) if not g.within(clip) else g
        if g.is_empty: continue
        for q in getattr(g,'geoms',[g]):
            if q.geom_type!='Polygon' or q.area<simp[1]: continue
            for ring in [q.exterior]+[r for r in q.interiors if r.length>1]:
                c=np.array(ring.simplify(simp[0]).coords); xs,ys=P(c[:,0],c[:,1]); X=(np.array(xs)-x0)*k; Y=(y1-np.array(ys))*k
                d+='M'+'L'.join(f'{a:.1f},{b:.1f}' for a,b in zip(X,Y))+'Z'
    gr=''
    st=10 if lo1-lo0>60 else 5
    for lon in range(int(np.ceil(lo0/st)*st)-2*st,int(lo1)+1+2*st,st): gr+='M'+'L'.join('%.1f,%.1f'%f(lon,y) for y in np.linspace(la0-3,la1+3,40))
    for lat in range(int(np.ceil(la0/st)*st),int(la1)+1,st): gr+='M'+'L'.join('%.1f,%.1f'%f(x,lat) for x in np.linspace(lo0-20,lo1+20,60))
    def lines(fn):
        o=''
        for l in json.load(open(fn))['coordinates']:
            c=np.array(l); 
            if c[:,0].max()<lo0-20 or c[:,0].min()>lo1+20 or c[:,1].max()<la0-6 or c[:,1].min()>la1+6: continue
            if np.abs(np.diff(c[:,0])).max()>90: continue
            xs,ys=P(c[:,0],c[:,1]); o+='M'+'L'.join(f'{a:.1f},{b:.1f}' for a,b in zip((np.array(xs)-x0)*k,(y1-np.array(ys))*k))
        return o
    return f,d,gr,H,lines
W=1400
fw,dw,gw,Hw,lw=panel('+proj=eqearth +lon_0=-55',(-131,27,-56,57,20),W,(.05,.02))
fr,dr,grr,Hr,lr=panel('+proj=lcc +lat_1=37 +lat_2=49 +lon_0=-116.5 +lat_0=43',(-131.5,-101.5,33.6,53.4,43),W,(.01,.002))
# name, lon, lat, kind, dx, dy, anchor
WORLD=[('Rapa Nui',-109.35,-27.12,'live',22,12,'start'),('Torres del Paine',-73,-51,'film',-22,12,'end'),('Saint Lucia',-60.98,13.9,'film',24,-14,'start'),('The Grenadines',-61.25,13.0,'live',24,34,'start'),('Florida Straits',-82,23.9,'film',-20,38,'end'),('Zermatt',7.75,46,'mini',-22,8,'end'),('Amalfi',14.6,40.63,'mini',-16,44,'middle'),('The Dakar',-6.5,31.3,'mini',-22,12,'end')]
WEST=[('Athabasca Glacier',-117.25,52.2,'film',-24,-6,'end'),('Icefields Parkway',-116.5,51.75,'film',24,24,'start'),('Seattle',-122.35,47.62,'mini',-22,10,'end'),('Washington weather',-120.2,47.45,'wx',24,12,'start'),('Three Sisters',-121.77,44.1,'live',24,12,'start'),('Crater Lake',-122.1,42.94,'map',24,12,'start'),('Little Reno',-119.82,39.54,'mini',-24,-6,'end'),('Ruby Mountains',-115.42,40.6,'film',24,12,'start'),('Mono Lake',-119.0,38.0,'map',26,-12,'start'),('Mono Basin',-119.12,37.86,'film',26,34,'start'),('Yosemite',-119.57,37.74,'film',-60,70,'end'),('Sonora & Columbia',-120.39,38.0,'film',-24,6,'end'),('Humphreys Peak',-111.68,35.35,'film',-24,12,'end'),('Chaco Canyon',-107.97,36.06,'film',-24,-14,'end')]
def marks(f,PT,oy):
    s=''
    for n,lo,la,k,dx,dy,an in PT:
        x,y=f(lo,la); y+=oy; tx,ty=x+dx,y+dy
        if abs(dx)>45: s+=f'<path d="M{x:.1f},{y:.1f}L{tx+(8 if an=="end" else -8):.1f},{ty-12:.1f}" stroke="#1c1a16" stroke-width="2" fill="none"/>'
        s+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="12" fill="{KIND[k]}" stroke="#fdfaf4" stroke-width="4"/>'
        s+=f'<text x="{tx:.1f}" y="{ty:.1f}" text-anchor="{an}" class="l">{n.replace("&","&amp;")}</text>'
    return s
bx=[fw(-129,53),fw(-104,53),fw(-104,33.5),fw(-129,33.5)]
CSS=f'''<style>
@font-face{{font-family:CG;font-weight:600;src:url(data:font/woff2;base64,{b64('cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2')})}}
@font-face{{font-family:J;font-weight:500;src:url(data:font/woff2;base64,{b64('jost/files/jost-latin-500-normal.woff2')})}}
.l{{font:500 42px J;fill:#1c1a16;paint-order:stroke;stroke:#f5f0e8;stroke-width:9px;stroke-linejoin:round}}.k{{font:500 36px J;fill:#1c1a16}}.h{{font:600 92px CG;fill:#1c1a16;letter-spacing:-.01em}}</style>'''
def sheet(fn,title,Hp,d,g,extra,f,PT,leg,borders):
    T=168; H=int(T+Hp+104); lx=52; L_=''
    for k,n in leg: L_+=f'<circle cx="{lx+12}" cy="{H-52}" r="12" fill="{KIND[k]}"/><text x="{lx+36}" y="{H-39}" class="k">{n}</text>'; lx+=78+len(n)*17
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{CSS}<rect width="100%" height="100%" fill="#f5f0e8"/><text x="50" y="112" class="h">{title}</text>
<clipPath id="a"><rect x="0" y="{T}" width="{W}" height="{Hp:.0f}"/></clipPath><g clip-path="url(#a)"><rect y="{T}" width="{W}" height="{Hp:.0f}" fill="#dbe4e1"/><g transform="translate(0,{T})"><path d="{g}" fill="none" stroke="#c6d1cd" stroke-width="1.5"/><path d="{d}" fill="#fdfaf4" stroke="#a79f90" stroke-width="1.6"/><path d="{borders}" fill="none" stroke="#cfc7b8" stroke-width="2.2" stroke-linejoin="round"/>{extra}</g>{marks(f,PT,T)}</g>{L_}</svg>'''
    open(fn,'w').write(svg); print(fn,W,H,len(svg)//1024,'KB')
ex=f'<path d="M{"L".join("%.1f,%.1f"%p for p in bx)}Z" fill="#c8922a22" stroke="#8b3a2a" stroke-width="3" stroke-dasharray="12 8"/><text x="{(bx[0][0]+bx[1][0])/2:.0f}" y="{(bx[0][1]+bx[2][1])/2-8:.0f}" class="l" text-anchor="middle">The West</text><text x="{(bx[0][0]+bx[1][0])/2:.0f}" y="{(bx[0][1]+bx[2][1])/2+40:.0f}" class="l" text-anchor="middle">(next map)</text>'
sheet('world.svg','Every flight so far',Hw,dw,gw,ex,fw,WORLD,[('live','Fly it yourself'),('film','Film'),('mini','Miniature')],lw('ct.json'))
sheet('west.svg','The West, up close',Hr,dr,grr,'',fr,WEST,[('live','Fly it yourself'),('film','Film'),('mini','Miniature'),('wx','Weather'),('map','3D map')],lr('ct.json')+lr('st.json'))
