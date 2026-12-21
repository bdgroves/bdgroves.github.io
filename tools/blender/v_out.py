from vlib import *
from mathutils import noise
P='p' in sys.argv; W=[a for a in sys.argv if a in ('mill','ruin','tree','mine','calib')]; reset()
galv=mat('galv','#a9aca8',.5,.4,kind='streak',scale=2.4,col2='#7f827c'); rst=mat('rst','#8b5a3a',.95,kind='noise',scale=5,col2='#5a3825'); grey=mat('gry','#8f8475',.95,kind='woodz',scale=1.6,col2='#5f5548'); greyx=mat('gryx','#8f8475',.95,kind='wood',scale=1.6,col2='#5f5548'); dk=mat('dk','#191714',.95); wht=mat('wht','#d9d7cf',.5,kind='noise',scale=3,col2='#c2beb2'); pnl=mat('pnl','#1b2a48',.2,kind='noise',scale=12,col2='#131f38'); alu=mat('alu','#bfc2c2',.4,.4); stone=[mat('st%d'%i,c,.95,kind='noise',scale=6,col2=d) for i,(c,d) in enumerate((('#a08a72','#7c6a57'),('#8d7a67','#6b5c4d'),('#b29c84','#8d7a66'),('#7f7368','#5d544b')))]; ply=mat('ply','#8a6f4d',.9,kind='woodz',scale=2,col2='#6d563a')
G={}; S={}
def grp(n,fn,*a): b=set(objs()); fn(*a); G[n]=join(n,list(set(objs())-b))
_T={}
def _tmpl(sub):
    if sub not in _T:
        n=2**sub; idx={}; v=[]; f=[]
        def vid(p):
            k=tuple(round(c*n) for c in p)
            if k not in idx: idx[k]=len(v); v.append(p)
            return idx[k]
        for ax in range(3):
            for s in (-1,1):
                for i in range(n):
                    for j in range(n):
                        q=[]
                        for a_,b_ in ((0,0),(1,0),(1,1),(0,1)):
                            p=[0,0,0]; p[ax]=s; p[(ax+1)%3]=-1+2*(i+a_)/n; p[(ax+2)%3]=-1+2*(j+b_)/n; q.append(vid(tuple(p)))
                        f.append(tuple(q if s>0 else q[::-1]))
        _T[sub]=(v,f)
    return _T[sub]
def rock(x,y,z,sx,sy,sz,m,seed,rz=0,sub=2):
    v,f=_tmpl(sub); from mathutils import Euler; M=Euler((R.uniform(-.12,.12),R.uniform(-.12,.12),rz)).to_matrix(); o_=[]; sd=Vector((seed*3.1,seed*1.7,seed)); p=5 if sub>1 else 9
    for c in v: k=(abs(c[0])**p+abs(c[1])**p+abs(c[2])**p)**(1/p); q=Vector(c)/k*.5; n=noise.noise(q*1.9+sd); o_.append(tuple(M@(Vector((q.x*sx,q.y*sy,q.z*sz))*(1+.30*n))+Vector((x,y,z))))
    me=bpy.data.meshes.new('r'); me.from_pydata(o_,[],f); o=bpy.data.objects.new('r',me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if sub>1:
        for q in me.polygons: q.use_smooth=True
    return o
from lib import _fin
def tower():
    H=9.2; b,t=1.45,.30; S4=((-1,-1),(1,-1),(1,1),(-1,1)); q=lambda s,k:(s[0]*(b+(t-b)*k),s[1]*(b+(t-b)*k),H*k)
    for s in S4: beam(q(s,0),q(s,1),.075,galv,.075)
    n=6
    for i in range(n):
        k0,k1=(i/n)**.92,((i+1)/n)**.92
        for a,c in zip(S4,S4[1:]+S4[:1]): beam(q(a,k1),q(c,k1),.05,galv,.05); beam(q(a,k0),q(c,k1),.018,galv,round_=True,seg=5); beam(q(c,k0),q(a,k1),.018,galv,round_=True,seg=5)
    for i in range(26): z=.4+i*.33; k=z/H; w=b+(t-b)*k; beam((w-.02,-w+.10,z),(w-.02,-w+.42,z),.022,galv,round_=True,seg=5)
    box(0,0,H-.55,1.2,1.2,.05,greyx,.005); cyl(0,0,H/2,.028,H,rst,seg=8); cyl(0,0,.5,.075,1.0,rst); beam((0,0,.85),(1.9,.55,.80),.05,rst,round_=True); beam((1.9,.55,.80),(2.15,.62,.62),.05,rst,round_=True)
    for s in S4: box(s[0]*b,s[1]*b,.04,.35,.35,.16,mat('conc','#b3aa9b',.95,kind='noise',scale=5,col2='#8f8677'),.02)
def tank():
    r=1.55; n=64; secs=[]
    for z in [i*.62/28 for i in range(29)]: rr=r+.012*math.sin(z*70); secs.append([(rr*math.cos(a),rr*math.sin(a),z) for a in [k*math.tau/n for k in range(n)]])
    loft(secs,galv,caps=False); torus(0,0,.62,r,.028,galv,seg=64); cyl(0,0,.03,r-.02,.04,rst,seg=64); loft([[((r-.03)*math.cos(k*math.tau/n),(r-.03)*math.sin(k*math.tau/n),z) for k in range(n)] for z in (.02,.60)],rst,caps=False)
    box(-1.1,.9,.55,.30,.22,.16,rst,.01); beam((-1.1,.9,.55),(-1.9,1.5,.02),.04,rst,round_=True)
def wheel():   # about the origin, facing +x
    n=18
    for k in range(n):
        a=k*math.tau/n; secs=[]
        for i in range(5):
            rr=.48+1.0*i/4; w=.13+.20*i/4; tw=.62-.12*i/4; c=[]
            for j in range(4): u=(j/3-.5)*w; c.append((u*math.sin(tw)+.05*(1-(2*j/3-1)**2), u*math.cos(tw), rr))
            secs.append(c+[(p[0]+.006,p[1],p[2]) for p in c[::-1]])
        o=loft(secs,galv); o.rotation_euler=(a,0,0)
    for rr in (.62,1.34): torus(-.04,0,0,rr,.012,rst,ry=math.pi/2,seg=48,ms=5)
    for k in range(6): a=k*math.tau/6; beam((-.04,0,0),(-.04,1.36*math.sin(a),1.36*math.cos(a)),.022,rst,round_=True,seg=6)
    cyl(0,0,0,.09,.34,rst,ry=math.pi/2)
def vane():
    box(-.42,0,.02,.62,.30,.34,galv,.04,seg=2); beam((-.6,0,.0),(-2.1,0,.12),.035,galv); beam((-.6,0,.2),(-2.1,0,.20),.03,galv); prof([(-1.75,-.30),(-2.9,-.48),(-3.0,.0),(-2.8,.40),(-2.72,.70),(-1.75,.50)],-.008,.008,galv,0); cyl(-.35,0,-.35,.06,.5,rst)
def homestead():
    rr=random.Random(11)
    def wall(x0,y0,x1,y1,h,gap=None):
        L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); z=0
        while z<max(h(0),h(1),h(.5)):
            ch=rr.uniform(.13,.21); s=-rr.uniform(0,.2)
            while s<L:
                w=rr.uniform(.20,.46); c=(s+w/2)/L
                if 0<=c<=1 and z<h(c)-.05 and not(gap and gap[0]<c<gap[1] and gap[2]<z+ch/2<gap[3]):
                    for d in (-.13,.13): rock(x0+(x1-x0)*c-math.sin(a)*(d+rr.uniform(-.02,.02)),y0+(y1-y0)*c+math.cos(a)*(d+rr.uniform(-.02,.02)),z+ch/2,w*1.05,.29,ch*1.12,rr.choice(stone),rr.uniform(0,99),a+rr.uniform(-.05,.05),2 if d<0 and False else 1)
                s+=w
            z+=ch*.96
    n=lambda c,s:noise.noise(Vector((c*4,s,2)))
    wall(-3.2,-2.4,3.2,-2.4,lambda c:2.0+.5*n(c,1)-(.9 if c>.86 else 0),(.38,.56,-1,1.95)); wall(3.2,-2.4,3.2,2.4,lambda c:1.7-1.0*c+.4*n(c,5)); wall(-3.2,2.4,3.2,2.4,lambda c:2.2-1.3*c+.4*n(c,9),(.2,.36,.9,1.7)); wall(-3.2,-2.4,-3.2,2.4,lambda c:2.3+.35*n(c,13))
    beam((-.95,-2.4,2.05),(.55,-2.4,2.0),.17,greyx,.17,bev=.02); beam((-2.4,-1.8,.1),(1.4,.9,.45),.14,greyx,round_=True); beam((-1.0,1.9,.1),(2.4,-.2,.35),.12,greyx,round_=True)
    for k in range(34): a=rr.uniform(0,6.28); d=rr.uniform(3.2,6.2); rock(d*math.cos(a)*1.05,d*math.sin(a)*.85,.05,rr.uniform(.15,.42),rr.uniform(.15,.36),rr.uniform(.10,.24),rr.choice(stone),rr.uniform(0,99),rr.uniform(0,3),1)
    for k in range(3): o=cyl(0,0,0,.09,.62,rst,seg=20,rz=0); o.rotation_euler=(math.pi/2-.10*k,0,.5+.35*k); o.location=(2.2+k*.42,-1.55+k*.30,.12)
    box(-2.2,1.5,.32,.75,.55,.50,rst,.03); box(-2.2,1.5,.60,.82,.62,.05,rst,.01); cyl(-2.2,1.5,.63,.11,.03,dk); box(-2.2,1.21,.32,.34,.02,.24,dk,.01)
def well():
    rr=random.Random(5)
    for ring in range(4):
        n=13
        for k in range(n): a=(k+.5*(ring%2))*math.tau/n+rr.uniform(-.04,.04); 
        for k in range(n):
            a=(k+.5*(ring%2))*math.tau/n; rock(.78*math.cos(a),.78*math.sin(a),.09+ring*.155,.34,.42,.18,rr.choice(stone),rr.uniform(0,99),a,1)
    cyl(0,0,.35,.075,.95,rst); cyl(0,0,.92,.10,.42,rst); beam((0,0,.98),(.34,0,.90),.055,rst,round_=True); beam((.34,0,.90),(.36,0,.80),.05,rst,round_=True); cyl(0,0,1.16,.11,.05,rst); beam((0,0,1.18),(0,0,1.34),.022,rst,round_=True); box(-.06,0,1.24,.14,.05,.09,rst,.01)
    cyl(0,0,-.30,.62,.5,dk); 
    for y in (-.42,.36): beam((-.95,y,.68),(.95,y+.05,.70),.16,greyx,.05)
def corral():
    rr=random.Random(8); P_=[]
    for k in range(17):
        a=k*math.tau/17; r=7.2+rr.uniform(-.2,.2); x,y=r*math.cos(a),r*math.sin(a); h=rr.uniform(1.2,1.9); tx,ty=rr.uniform(-.14,.14),rr.uniform(-.14,.14); P_.append((x,y,h,tx,ty)); beam((x,y,-.2),(x+tx*h,y+ty*h,h),rr.uniform(.12,.19),grey,round_=True,seg=8)
    for k in range(17):
        if k in (3,4,9,13): continue
        a,b=P_[k],P_[(k+1)%17]
        for z in (.55,1.05): 
            if rr.random()<.78: d=rr.random()<.25; beam((a[0],a[1],z),(b[0],b[1],.06 if d else z+rr.uniform(-.08,.08)),.085,greyx,round_=True,seg=7)
def tree():
    rr=random.Random(21); LV=[]
    def limb(p,d,L,r,dep):
        n=5; pts=[]; q=Vector(p); d=Vector(d).normalized()
        for i in range(n+1): pts.append((q.copy(),r*(1-.42*i/n))); d=(d+Vector((rr.uniform(-.16,.16),rr.uniform(-.16,.16),rr.uniform(-.05,.12))) ).normalized(); q=q+d*L/n
        k=10 if dep<2 else 6 if dep<4 else 4; secs=[]
        for c,rad in pts:
            u=d.orthogonal().normalized(); w=d.cross(u); secs.append([tuple(c+(u*math.cos(t)+w*math.sin(t))*rad*(1+.13*noise.noise(Vector((t*2,c.z*1.7,dep))))) for t in [j*math.tau/k for j in range(k)]])
        loft(secs,bark,caps=False); e=pts[-1][0]
        if dep>=3:
            for i in range(7 if dep==3 else 11): t=rr.uniform(.25,1); c=pts[int(t*n)][0]; LV.append((c+Vector((rr.gauss(0,.40),rr.gauss(0,.40),rr.gauss(0,.34))),rr.uniform(.42,.78)))
        if dep<5:
            m=3 if dep in (0,1,2) else 2
            for i in range(m):
                a=rr.uniform(0,6.28); s=rr.uniform(.45,.95) if dep else rr.uniform(.35,.7); u=d.orthogonal().normalized(); w=d.cross(u); nd=(d+(u*math.cos(a+i*2.1)+w*math.sin(a+i*2.1))*s+Vector((0,0,.12))).normalized(); limb(pts[-1-(i%2)][0],nd,L*rr.uniform(.66,.84),r*.58*rr.uniform(.85,1.1),dep+1)
    bark=mat('bark','#8a7a66',.98,kind='woodz',scale=2.6,col2='#54483a'); limb((0,0,-.2),(.06,.02,1),3.2,.52,0)
    b=set(objs()); v=[];f=[];uv=[]; C=Vector((0,0,7.2))
    for c,s in LV:
        n=((c-C).normalized()+Vector((rr.uniform(-.7,.7),rr.uniform(-.7,.7),rr.uniform(-.5,.8)))).normalized(); u=n.orthogonal().normalized(); a=rr.uniform(0,6.28); w=n.cross(u); u,w=u*math.cos(a)+w*math.sin(a),w*math.cos(a)-u*math.sin(a); k=len(v); v+= [tuple(c+(u*x+w*y)*s) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]; f.append((k,k+1,k+2,k+3))
    global LEAF; LEAF=(v,f); print('leaf cards',len(f))
def hill(prof_fn,nx,ny,x0,x1,y0,y1,m):
    v=[(x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny) for i in range(nx+1) for j in range(ny+1)]; V=[prof_fn(x,y) for x,y in v]; f=[(i*(ny+1)+j,(i+1)*(ny+1)+j,(i+1)*(ny+1)+j+1,i*(ny+1)+j+1) for i in range(nx) for j in range(ny)]; o=poly(V,f,m); [setattr(q,'use_smooth',True) for q in o.data.polygons]; return o
def adit():   # you stand south of it looking north (+y)
    rk=mat('rk','#8c7763',.97,kind='noise',scale=1.4,col2='#5f5145',bump=.4)
    def face(x,y):       # y is height up the face here
        z=y; r=math.hypot(x*.85,(z-.9)); d=1.2+.50*z+.35*abs(x)*.5; d+=1.0*noise.noise(Vector((x*.45,z*.5,3)))+.45*noise.noise(Vector((x*1.3,z*1.4,7)))+.16*noise.noise(Vector((x*3.6,z*3.6,1)))+.10*abs(noise.noise(Vector((x*2.2+z*.6,z*6.5,4))))+.05*noise.noise(Vector((x*9,z*9,2)))
        if abs(x)<1.02 and z<2.12: d=1.15
        return (x,d,z)
    o=hill(face,110,72,-11,11,-.4,8.2,rk); bm=bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm,geom=[q for q in bm.faces if all(abs(v.co.x)<1.05 and v.co.z<2.1 for v in q.verts)],context='FACES'); bm.to_mesh(o.data); bm.free()
    def tun(s,t): a=math.pi*s; x=-1.0*math.cos(a)*(1+.08*noise.noise(Vector((t*2,s*5,1)))); z=(2.05 if s>.12 and s<.88 else 0)*1.0; return x
    secs=[]
    for k in range(9):
        y=1.05+k*.95; c=[(-1.02,0),(-1.05,1.0),(-.92,1.75),(-.45,2.10),(.45,2.12),(.92,1.75),(1.05,1.0),(1.02,0)]; secs.append([(x*(1+.12*noise.noise(Vector((x,z,y*1.7)))),y+.15*noise.noise(Vector((x*2,z*2,y))),z*(1+.07*noise.noise(Vector((z,x,y*1.3+4))))) for x,z in c])
    loft(secs,rk,caps=False,smooth=False); box(0,7.4,1.1,2.5,.1,2.6,dk,0); box(0,4.8,-.02,2.4,8,.05,rk,0); [box(sg*1.35,6.4,1.1,.05,4.4,2.7,dk,0) for sg in (-1,1)]; box(0,6.4,2.45,2.8,4.4,.05,dk,0)
    for y in (.95,2.9,4.9):
        for sg in (-1,1): beam((sg*.92,y,-.1),(sg*.84,y,1.95),.20,grey,round_=True)
        beam((-1.15,y,2.03),(1.15,y,1.98),.22,greyx,round_=True)
    for sg in (-1,1):
        for z in (.4,.75,1.1,1.45): beam((sg*1.05,.9,z),(sg*1.0,3.0,z+.02),.04,greyx,.16)
        beam((sg*.30,-3.4,.07),(sg*.30,6,.05),.045,rst,.06)
    for k in range(13): beam((-.52,-3.2+k*.62,.0),(.52+R.uniform(-.05,.05),-3.2+k*.62,.0),.14,greyx,.08)
    beam((.30,-3.4,.07),(.52,-3.95,.24),.045,rst,.06)
    rr=random.Random(3)
    for k in range(46): x=rr.uniform(-7,7); y=rr.uniform(-1.8,1.1); 
    for k in range(60):
        x=rr.choice((-1,1))*rr.uniform(1.4,8); y=rr.uniform(-1.6,1.3); s=rr.uniform(.14,.75)*(1 if y>0 else .6); rock(x,y,s*.22,s,s*rr.uniform(.7,1),s*rr.uniform(.5,.8),rr.choice(stone),rr.uniform(0,99),rr.uniform(0,3),2)
    box(-1.95,.35,1.25,.62,.03,.42,ply,.004); beam((-1.95,.38,-.1),(-1.95,.38,1.4),.07,grey); text('DANGER\nBAD AIR',-1.95,.33,1.26,.13,mat('rd','#8c2f22',.9))
def headframe():
    rr=random.Random(6)
    for sg in (-1,1): beam((sg*1.3,-1.2,-.2),(sg*.9,.2,5.8 if sg>0 else 3.1),.26,grey,.26,bev=.02); beam((sg*1.4,3.4,-.2),(sg*(.95 if sg>0 else 2.6),.5,5.6 if sg>0 else .9),.24,grey,.24,bev=.02)
    beam((-2.4,-.4,3.2),(1.3,.2,5.5),.22,greyx,.22); beam((1.25,-1.0,1.6),(1.35,3.0,1.7),.18,grey); beam((1.1,-.5,3.6),(1.1,1.7,3.7),.18,grey); beam((1.3,-1.1,.2),(1.05,1.6,3.6),.12,grey)
    torus(-1.7,-1.9,.42,.62,.05,rst,rx=1.2,ry=.3,seg=36); 
    for k in range(6): a=k*math.pi/6; beam((-1.7+.6*math.cos(a),-1.9+.22*math.sin(a),.42+.56*math.sin(a)),(-1.7-.6*math.cos(a),-1.9-.22*math.sin(a),.42-.56*math.sin(a)),.03,rst)
    for k in range(26): a=rr.uniform(0,3.14); x,y,L=rr.uniform(-4,3.5),rr.uniform(-2.6,4),rr.uniform(1.2,3.8); beam((x,y,rr.uniform(.05,.5)),(x+L*math.cos(a),y+L*math.sin(a),rr.uniform(.05,.8)),rr.choice((.10,.16,.20)),greyx,rr.choice((.05,.14,.20)))
    for k in range(7): x,y=rr.uniform(-3,3),rr.uniform(-2,3); box(x,y,.12+k*.02,1.2,.7,.012,rst,0,rz=rr.uniform(0,3),rx=rr.uniform(-.2,.2))
    box(0,1.2,.25,2.6,2.6,.3,greyx,.02); box(0,1.2,.42,1.6,1.6,.04,dk,0)
def calib():
    P4=[(-9,7),(-3.2,11),(4,8.6),(9.5,12)]
    for i,(x,y) in enumerate(P4):
        h=(8.6,5.2,10.2,6.4)[i]; 
        for k in range(3): a=k*2.094+.4; beam((x+1.5*math.cos(a),y+1.5*math.sin(a),0),(x,y,h*.42),.045,alu,round_=True); box(x+1.5*math.cos(a),y+1.5*math.sin(a),.03,.25,.25,.06,wht,.01)
        cyl(x,y,h/2,.055,h,alu,seg=10); beam((x-1.1,y,h*.96),(x+1.1,y,h*.96),.045,alu,round_=True); 
        for sg in (-1,1): cyl(x+sg*1.05,y,h*.96+.12,.075,.16,wht,seg=14); sph(x+sg*1.05,y,h*.96+.22,.07,wht)
        box(x,y-.10,1.5,.36,.20,.48,wht,.02); 
        for q in range(5): cyl(x,y,h*.70+q*.035,.12,.014,wht,seg=16)
        if i%2==0:
            for q in range(3): a=q*2.094; beam((x,y,h),(x+.16*math.cos(a),y+.16*math.sin(a),h+.06),.012,dk); sph(x+.18*math.cos(a),y+.18*math.sin(a),h+.06,.045,dk)
    box(6.2,4.2,1.15,2.6,2.0,2.3,wht,.02); box(6.2,4.2,2.36,2.9,2.3,.10,alu,.02); box(5.9,3.19,1.0,.86,.04,1.95,mat('dr','#8c9791',.6),.01); box(6.22,3.16,1.0,.05,.05,.12,dk,.005); box(6.95,3.18,1.55,.22,.02,.12,mat('stk','#e8e4d6',.7),0); text('K-0044171-19',6.95,3.165,1.55,.028,dk); box(7.6,4.2,1.7,.3,.8,.6,alu,.02)
    for k in range(4):
        x=-4.6+k*2.0; o=box(x,3.0,1.0,1.86,1.2,.05,pnl,.006,rx=.62); beam((x,3.35,0),(x,3.35,1.2),.06,alu); beam((x,2.6,0),(x,2.6,.72),.06,alu)
        for j in range(1,4): beam((x-.93+j*.465,2.51,.70),(x-.93+j*.465,3.49,1.40),.012,alu)
    for x in [-12+i*3 for i in range(9)]: cyl(x,0,1.25,.035,2.5,alu,seg=8); beam((x,0,2.5),(x,-.28,2.78),.03,alu)
    beam((-12,0,2.42),(12,0,2.42),.035,alu,round_=True)
    for d in (.08,.17,.26): beam((-12,-d,2.5+d),(12,-d,2.5+d),.008,alu,round_=True,seg=4)
    box(-1.5,-.06,1.52,.62,.02,.44,mat('plc','#e6e2d2',.6),.004); box(-1.5,-.075,1.68,.56,.005,.07,mat('plg','#2f5a48',.6),0); text('RADIOMETRIC CALIBRATION SITE',-1.5,-.079,1.68,.030,wht); text('Satellites are pointed at this ground\nto check that their instruments\nstill tell the truth.\n\nPlease do not disturb the surface.',-1.5,-.074,1.50,.030,dk,sp=1.2)
if 'mill' in W: grp('mill',tower); grp('mill_wheel',wheel); grp('mill_vane',vane); grp('tank',tank); S={'mill':1024,'tank':512,'mill_wheel':256,'mill_vane':256}
if 'ruin' in W: grp('ruin',homestead); grp('well',well); grp('corral',corral); S={'ruin':1024,'well':512,'corral':512}
if 'tree' in W: grp('tree',tree); S={'tree':512}
if 'mine' in W:
    b=set(objs()); adit(); new=list(set(objs())-b); rk_=[o for o in new if o.data.materials[0].name[:2] in ('rk','st')]; G['adit']=join('adit',rk_); G['aditw']=join('aditw',[o for o in new if o not in rk_]); grp('headframe',headframe); S={'adit':1024,'aditw':640,'headframe':768}
if 'calib' in W: grp('calib',calib); S={'calib':1024}
if P:
    daylight(); box(0,0,-.05,90,90,.1,mat('gnd','#b59f85',.95,kind='noise',scale=2,col2='#9b866d')); sh=[]
    if 'mill' in W: G['mill_wheel'].location=(.35,0,9.25); G['mill_vane'].location=(0,0,9.25); G['tank'].location=(3.6,1.2,0); shot('mill',(11,-8,2.2),(.6,0,4.9),30,640,800); shot('mill2',(5,-5,6.6),(0,0,8.6),34,640,800)
    if 'ruin' in W: G['well'].location=(7,-3,0); G['corral'].location=(0,24,0); shot('ruin',(5,-9.5,1.9),(.6,0,.9),28); shot('well',(9.0,-5.2,1.6),(7,-3,.5),30); shot('corral',(7,10,2.0),(0,24,.6),28)
    if 'tree' in W: shot('tree',(13,-13,1.8),(0,0,5.6),26,640,760)
    if 'mine' in W: G['headframe'].location=(26,0,0); shot('adit',(2.6,-7.5,1.7),(0,.5,1.5),24); shot('headframe',(31,-8,1.8),(26,0,2),26)
    if 'calib' in W: shot('calib',(-3.6,-5.5,1.7),(1,6,2.6),22); shot('calib2',(-1.2,-1.5,1.6),(-1.5,0,1.52),40)
elif 'tree' in W:
    white(); o=G['tree']; unwrap(o); albedo(o,'rv_tree',512,24); v,f=LEAF; pm=mat('leaf','#7d9a4e'); L=poly([p for p in v],f,pm); 
    me=L.data; bm=bmesh.new(); bm.from_mesh(me); bm.free(); uvl=me.uv_layers.new(name='UVMap'); 
    for p in me.polygons:
        for j,li in enumerate(p.loop_indices): uvl.data[li].uv=((0,0),(1,0),(1,1),(0,1))[j]
    L.name='leaves'; exportn('rv-tree',[o,L])
else: finish('rv-'+W[0],G,S,20)
