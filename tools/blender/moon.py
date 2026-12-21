from lib import *
P='p' in sys.argv; s=reset(); GROUPS={}
def grp(name,fn):
    b=set(objs()); fn(); GROUPS[name]=join(name,list(set(objs())-b))
hull=mat('hull','#c9c2b2',.45,.2,kind='streak',scale=2.5,col2='#8f8676'); orange=mat('or','#c1562b',.5,kind='streak',scale=3,col2='#8c3c20'); char=mat('char','#2b2724',.95,kind='noise',scale=5,col2='#171412'); metal=mat('m','#6e7072',.45,.7,kind='noise',scale=6,col2='#4b4a48')
glass=mat('g','#16242c',.05); dark=mat('dk','#1a1918',.8); glow=mat('glow','#ffb14a',.4,emit=4); rust=mat('rust','#8a4a2c',.9,kind='streak',scale=2,col2='#5a3220'); red=mat('red','#d8402a',.4,emit=5); cyan=mat('cy','#7fd7d0',.4,emit=4)
def ring(x,w,h,z,n=20,p=2.6):
    o=[]
    for i in range(n):
        t=i*math.tau/n; c,s_=math.cos(t),math.sin(t); o.append((x,w*math.copysign(abs(c)**(2/p),c),z+h*math.copysign(abs(s_)**(2/p),s_)))
    return o
def skiff(broken=True):
    b=set(objs())
    loft([ring(-5.2,1.0,.8,1.35),ring(-5.0,1.35,1.05,1.35),ring(-2.4,1.6,1.25,1.4),ring(1.2,1.5,1.15,1.35),ring(3.4,1.05,.8,1.15),ring(4.7,.55,.42,.95),ring(5.2,.12,.12,.88)],hull)
    loft([ring(1.35,.95,.55,2.1,p=2.1),ring(2.1,.98,.62,2.05,p=2.1),ring(3.2,.7,.4,1.75,p=2.1),ring(3.9,.2,.1,1.45,p=2.1)],glass)
    for x in (-4.2,-3.1,-1.9,-.7,.5): loft([ring(x-.03,1.62-.05*abs(x+1.5),1.27-.05*abs(x+1.5),1.39),ring(x+.03,1.62-.05*abs(x+1.5),1.27-.05*abs(x+1.5),1.39)],metal)
    for y in (-.62,.62):
        cyl(-5.5,y,1.5,.5,1.1,metal,ry=math.pi/2,seg=24); cyl(-6.0,y,1.5,.42,.25,char,ry=math.pi/2,seg=24,r2=.5)
        for k in range(8): a=k*math.tau/8; beam((-5.0,y+.5*math.cos(a),1.5+.5*math.sin(a)),(-6.0,y+.5*math.cos(a),1.5+.5*math.sin(a)),.05,metal)
    def wing(sg,up):
        v=[(-3.6,sg*1.45,1.2),(.6,sg*1.45,1.2),(-1.6,sg*5.0,1.05),(-3.5,sg*5.0,1.05)]; o=poly(v,[(0,1,2,3)],orange,solid=.18)
        q=[o,box(-2.6,sg*4.9,1.35,1.9,.12,.8,hull,.03)]
        for k in range(3): q.append(box(-2.4+.1*k,sg*(2.2+k*.9),1.33 if 0 else 1.16,2.6-.5*k,.04,.05,metal,0))
        if up:
            piv=Matrix.Translation((0,sg*1.45,1.25)); rot=piv@Matrix.Rotation(sg*math.radians(128),4,'X')@piv.inverted()
            for a in q: bpy.context.view_layer.update(); a.matrix_world=rot@a.matrix_world
        else:
            for a in q: bpy.context.view_layer.update(); a.matrix_world=Matrix.Rotation(sg*math.radians(-7),4,'X')@a.matrix_world
    wing(1,broken); wing(-1,False)
    box(-3.9,0,3.0,1.6,.12,1.2,orange,.03,ry=-.35)
    # cargo bay open: dark hole, bent ribs, light inside
    box(-2.2,-1.55,1.25,2.0,.35,1.35,dark,.05); box(-2.2,-1.42,1.7,1.4,.1,.1,glow,0)
    for k in range(4): beam((-3.1+.6*k,-1.68,.6),(-3.0+.6*k,-1.9-.12*(k%2),1.95),.07,metal)
    box(-2.2,-2.7,.25,2.0,2.0,.09,hull,.02,rx=.33)
    box(.4,-1.52,1.6,.9,.03,.34,orange,.01); box(1.9,-1.33,1.35,1.2,.03,.16,char,.01)
    for y in (-.5,.5): sph(4.9,y*.5,1.0,.07,glow)
    if broken:
        for k in range(9): a=R.uniform(0,6.28); r=R.uniform(3,6.5); o=box(r*math.cos(a)-1,r*math.sin(a),.08,R.uniform(.3,1.1),R.uniform(.2,.7),.05,[hull,orange,char,metal][k%4],.01,rz=a,rx=R.uniform(-.5,.5)); 
        for k in range(3): sph(-5+k*1.6,.9-.4*k,2.2,.55,char,(1.6,.7,.35))
    return set(objs())-b
grp('skiff',lambda:skiff(True))
def old(): skiff(False)
hs=(MATS['hull'],MATS['or']); 
hull=mat('hull2','#9c7a5a',.9,kind='streak',scale=2,col2='#5f4431'); orange=mat('or2','#6d5a4a',.9,kind='streak',scale=3,col2='#4a3a2e')
grp('oldskiff',old)
hull,orange=hs
def mast():
    Hh=34; w0,w1=2.2,.55; n=11
    c=lambda sx,sy,t:(sx*(w0+(w1-w0)*t),sy*(w0+(w1-w0)*t),Hh*t)
    S=((-1,-1),(1,-1),(1,1),(-1,1))
    for q in S: beam(c(*q,0),c(*q,1),.16,orange)
    for k in range(n):
        t0,t1=k/n,(k+1)/n; m=orange if k%2 else hull
        for a,b in zip(S,S[1:]+S[:1]): beam(c(*a,t0),c(*b,t1),.07,m); beam(c(*b,t0),c(*a,t1),.07,m); beam(c(*a,t1),c(*b,t1),.08,m)
    for z,r,a in ((24,1.5,.4),(28,1.1,2.4),(19,1.0,4.2)):
        cx,cy=1.3*math.cos(a),1.3*math.sin(a); d=Vector((math.cos(a),math.sin(a),.12)); q=d.to_track_quat('Z','Y')
        o=loft([[(rr*math.cos(t),rr*math.sin(t),.38*(rr/r)**2*r) for t in [i*math.tau/28 for i in range(28)]] for rr in (.05,r*.35,r*.7,r)],hull,caps=False); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05
        o.rotation_mode='QUATERNION'; o.rotation_quaternion=q; o.location=(cx,cy,z); beam((cx,cy,z),Vector((cx,cy,z))+d*r*.8,.05,metal,round_=True); beam((0,0,z-.5),(cx,cy,z),.12,metal)
    beam((0,0,Hh),(0,0,Hh+5),.09,metal,round_=True); sph(0,0,Hh+5,.22,red); sph(.6,.6,Hh*.6,.16,red)
    for a in (.8,2.9,5.0): beam((0,0,Hh*.86),(17*math.cos(a),17*math.sin(a),-1),.04,metal,round_=True,seg=5); box(17*math.cos(a),17*math.sin(a),-.2,1,1,.9,metal,.05)
    box(4.4,0,1.35,4.2,3.4,2.9,hull,.12,seg=3); box(4.4,0,2.95,4.6,3.8,.25,metal,.05); box(4.4,-1.72,1.2,1.0,.08,2.1,orange,.05); box(5.9,-1.72,1.7,.7,.06,.5,glow,.02); box(6.53,.4,1.8,.06,1.3,.5,glow,.02)
    cyl(4.0,1.0,3.5,.5,.9,metal); box(5.4,.8,3.35,1.1,1.1,.6,hull,.06); loft([[(9*math.cos(t),9*math.sin(t),-.6),][0] for t in [i*math.tau/40 for i in range(40)]] and [[(r*math.cos(t),r*math.sin(t),z) for t in [i*math.tau/40 for i in range(40)]] for r,z in ((9,-1.4),(7.6,-.1),(.2,0))],mat('pad','#8b7360',.95,kind='noise',scale=1.5,col2='#6d5646'))
grp('mast',mast)
hide=mat('hide','#7a4a33',.8,kind='noise',scale=4,col2='#4b2a1e',bump=.3); plate=mat('plate','#3c332f',.5,kind='noise',scale=3,col2='#231c1a'); pale=mat('pale','#b5a08a',.8,kind='noise',scale=6,col2='#7c6452'); eye=mat('eye','#ffd24a',.3,emit=6)
def circ(c,ry,rz,n=14): return [(c[0],c[1]+ry*math.cos(i*math.tau/n),c[2]+rz*math.sin(i*math.tau/n)) for i in range(n)]
def limb(pts,ws,m): loft([[ (Vector(p)+Vector((w*math.cos(t),w*math.sin(t),0))) [:] for t in [i*math.tau/9 for i in range(9)]] for p,w in zip(pts,ws)],m,sub=1)
def ravik():
    loft([circ((-3.6,0,.75),.05,.05),circ((-2.6,.15,.72),.16,.15),circ((-1.6,0,.8),.42,.36),circ((-.4,0,.92),.62,.5),circ((.7,0,1.0),.58,.5),circ((1.4,0,1.05),.36,.34),circ((1.8,0,1.05),.3,.26)],hide,sub=1)
    for k in range(9): x=-2.0+k*.42; box(x,0,.86+.5*math.sin((k+1)/10*3.1),.36,.55,.1,plate,.04,ry=-.18,seg=2)
    loft([circ((1.6,0,1.08),.38,.3),circ((2.0,0,1.12),.5,.36),circ((2.5,0,.98),.34,.2),circ((2.95,0,.85),.12,.08)],plate,sub=1); 
    for y in (-.3,.3): sph(2.28,y,1.22,.05,eye)
    for x in (1.0,-.1,-1.2):
        for sg in (-1,1): limb([(x,sg*.4,.95),(x+.2,sg*1.15,1.25),(x+.35,sg*1.45,.5),(x+.6,sg*1.5,.02)],[.2,.14,.1,.07],hide); 
    beam((2.9,0,.84),(3.4,.1,.8),.03,mat('tg','#b04050',.4),round_=True)
def kessin():
    for (dx,dy) in ((.35,.5),(.35,-.5),(-.45,.55),(-.45,-.55)): limb([(dx*.4,dy*.4,2.5),(dx*2.2,dy*1.8,3.7),(dx*3.0,dy*2.3,1.6),(dx*3.3,dy*2.5,.0)],[.14,.1,.07,.05],pale)
    loft([circ((-.5,0,2.45),.12,.2),circ((-.2,0,2.55),.3,.5),circ((.3,0,2.8),.34,.62),circ((.7,0,3.2),.2,.3)],pale,sub=1); limb([(.6,0,3.1),(1.0,0,3.9),(1.45,0,4.35),(1.75,0,4.3)],[.17,.1,.09,.08],pale)
    loft([circ((1.55,0,4.35),.12,.14),circ((1.85,0,4.38),.17,.17),circ((2.5,0,4.1),.05,.05)],plate,sub=1)
    for y in (-.13,.13): sph(1.95,y,4.45,.045,eye)
    for k in range(6): a=-1.2+k*.48; beam((.0,0,2.95),(-.9,1.7*math.sin(a),3.0+1.7*math.cos(a)),.03,plate); 
def drell():
    for k in range(7): x=-1.8+k*.6; r=1.15*math.sin((k+1)/8*3.14)**.6; o=sph(x,0,.05,1,plate if k%2 else hide,(.5,r*1.25,r*.75),seg=24)
    for k in range(22): a=R.uniform(-1.1,1.1); x=R.uniform(-1.6,1.7); r=1.15*math.sin((x+2.4)/4.8*3.14)**.6; cyl(x,r*1.2*math.sin(a),.05+r*.74*math.cos(a),.09,.3,pale,r2=.01,rx=-a,seg=7)
    box(2.1,0,.42,.5,1.1,.24,plate,.08,ry=.2,seg=3)
    for y in (-.3,.3): sph(2.33,y,.33,.05,eye)
    for sg in (-1,1): limb([(1.4,sg*.9,.4),(2.0,sg*1.5,.35),(2.5,sg*1.4,.05)],[.3,.26,.16],hide)
for n,fn in (('ravik',ravik),('kessin',kessin),('drell',drell)): grp(n,fn)
def scrub():
    m=mat('scr','#a8432c',.9,kind='noise',scale=8,col2='#5e221b')
    for k in range(26):
        a=R.uniform(0,6.28); l=R.uniform(.6,1.25); t=R.uniform(.15,.8); p=(0,0,0); q=(l*math.sin(t)*math.cos(a)*.6,l*math.sin(t)*math.sin(a)*.6,l*math.cos(t)*.6); e=(q[0]*1.9,q[1]*1.9,q[2]*1.75)
        beam(p,q,.045,m,bev=0); beam(q,e,.03,m,bev=0); 
        ico(*e,R.uniform(.05,.11),m,sub=1)
grp('scrub',scrub)
def rocks(): ico(0,0,0,1,mat('rk','#9a6a4a',.95,kind='noise',scale=1.6,col2='#5d3b2a',bump=.5),(1.2,1,.8),sub=4,jit=.55,seed=3)
grp('rock',rocks)
def cable():
    for y in (-1,1): beam((0,y*15,-.5),(0,y*15,2.6),.35,rust); beam((0,y*15,2.4),(1.1,y*15.6,-.2),.16,rust)
    N=24; sag=lambda t:2.2-3.0*4*t*(1-t)
    for dx in (0,): 
        for k in range(N): a,b=k/N,(k+1)/N; beam((dx,-15+30*a,sag(a)),(dx,-15+30*b,sag(b)),.09,metal,round_=True,seg=6)
grp('cable',cable)
X=0
for n,o in GROUPS.items():
    o.location.x=X; X+=45
bpy.context.view_layer.update()
clear_lights(); world('#8c6a55','#d99a62',1.0); sun(235,24,5.5,(1,.74,.48))
if P:
    for n,cam,look,l in (('skiff',(9,-11,4.5),(-.8,0,1.4),32),('ravik',(5.5,-4.5,2.2),(0,0,.8),32),('kessin',(7,-6,3),(0,0,2.6),32),('drell',(5.5,-4.5,2.2),(0,0,.4),32),('mast',(26,-36,9),(0,0,17),26)):
        o=GROUPS[n]; v=o.location; shot('m_'+n,(cam[0]+v.x,cam[1],cam[2]),(look[0]+v.x,look[1],look[2]),l,640,400,16)
else:
    szs=dict(skiff=1024,oldskiff=512,mast=1024,ravik=512,kessin=512,drell=512,scrub=256,rock=512,cable=256)
    for n,o in GROUPS.items(): unwrap(o,.003); bake(o,'k_'+n,szs[n],24)
    for o in GROUPS.values(): o.location.x=0
    export('kellath',list(GROUPS.values()))
