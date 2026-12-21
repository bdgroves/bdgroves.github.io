from lib import *
P='p' in sys.argv; s=reset()
wood=mat('w','#8b7a63',.8,kind='woodz',scale=2,col2='#6a5a46'); woodh=mat('wh','#93816a',.8,kind='wood',scale=2,col2='#6d5c48'); white=mat('white','#e9e3d3',.6,kind='noise',scale=3,col2='#d2c9b2'); green=mat('g','#51664a',.6); roof=mat('roof','#6d5038',.85,kind='noise',scale=14,col2='#4c3626')
rock=mat('rock','#a39a8b',.95,kind='noise',scale=1.2,col2='#6f675b',bump=.4); steel=mat('st','#8d9191',.4,.8); glass=mat('gl','#28323a',.08); dirt=mat('d','#8f7a58',1,kind='noise',scale=2,col2='#75633f')
B=6.0; h=2.2; f=2.13
# timber legs, cross-bracing, three lifts
def L(sx,sy,t): return (sx*(3.0-(3.0-h)*t),sy*(3.0-(3.0-h)*t),B*t)
for sx in (-1,1):
    for sy in (-1,1): beam(L(sx,sy,0),L(sx,sy,1),.30,wood); box(sx*3,sy*3,.1,.7,.7,.4,rock,.03)
N=2
for (a,b) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))):
    for k in range(N):
        t0,t1=k/N,(k+1)/N; beam(L(*a,t0),L(*b,t1),.10,wood,.16); beam(L(*b,t0),L(*a,t1),.10,wood,.16)
        beam(L(*a,t1),L(*b,t1),.16,woodh,.22)
# deck, joists, railing
D=3.2
for i in range(40): w=2*D/40; box(-D+w*(i+.5),0,B+.12,w-.02,2*D,.05,woodh,.004)
for i in range(9): box(0,-D+2*D*i/8,B+.02,2*D,.07,.18,wood,.003)
for side in range(4):
    a=side*math.pi/2; c,sn=math.cos(a),math.sin(a); X=lambda u,v:(c*u-sn*v,sn*u+c*v)
    for k in range(6): x,y=X(-D+2*D*k/5,D-.05); box(x,y,B+.68,.09,.09,1.08,white,.004)
    if side!=2 or True:
        for z in (.55,.88,1.2): x,y=X(0,D-.05); box(x,y,B+z,2*D,.05,.09,white,.004,rz=a)
    # cab wall, frame, glass
    x,y=X(0,f); box(x,y,B+.62,2*f,.08,.95,white,.003,rz=a); box(x,y,B+2.38,2*f,.1,.25,white,.004,rz=a); x,y=X(0,f-.02); box(x,y,B+1.7,2*f-.1,.012,1.25,glass,0,rz=a)
    for k in range(13): x,y=X(-f+.02+(2*f-.04)*k/12,f+.015); box(x,y,B+.62,.02,.07,.93,white,0,rz=a)
    for k in range(7): x,y=X(-f+2*f*k/6,f+.01); box(x,y,B+1.7,.07 if k%2==0 else .03,.07,1.25,white,.003,rz=a)
    x,y=X(0,f+.01); box(x,y,B+1.72,2*f,.05,.03,white,0,rz=a)
# hipped roof with overhang, finial, lightning rod & ground wire, stovepipe, antenna
e=3.0; zt=B+2.48; poly([(-e,-e,zt),(e,-e,zt),(e,e,zt),(-e,e,zt),(0,0,zt+1.25)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)],roof)
for sx in (-1,1):
    for sy in (-1,1): beam((sx*e,sy*e,zt+.02),(0,0,zt+1.28),.09,white)
    
for k in range(1,9):
    t=k/9; q=e*(1-t); z=zt+1.25*t+.015
    for (ax,ay,bx,by) in ((-q,-q,q,-q),(q,-q,q,q),(q,q,-q,q),(-q,q,-q,-q)): beam((ax,ay,z),(bx,by,z),.02,roof,bev=0)
beam((0,0,zt+1.2),(0,0,zt+2.3),.03,steel,round_=True); cyl(1.5,1.5,zt+1.0,.09,1.2,steel); cyl(1.5,1.5,zt+1.66,.15,.1,steel,r2=.02); beam((-1.7,1.3,zt+.4),(-1.7,1.3,zt+3.2),.035,steel,round_=True)
pts=[(0,0,zt+1.3),(e+.05,0,zt+.05),(D+.05,0,B+.1),(3.05,0,.2),(5,-1,-.4)]
for a,b in zip(pts,pts[1:]): beam(a,b,.02,steel,round_=True,seg=5)
# stairs up the south face in two flights
def flight(p,q,n):
    p,q=Vector(p),Vector(q)
    for k in range(n): v=p.lerp(q,(k+.5)/n); box(v.x,v.y,v.z,.26,.85,.045,woodh,.003)
    for dy in (-.42,.42): beam(p+Vector((0,dy,-.05)),q+Vector((0,dy,-.05)),.06,wood,.22); beam(p+Vector((0,dy,.95)),q+Vector((0,dy,.95)),.05,white,.08)
    for dy in (-.42,.42):
        for k in range(4): v=p.lerp(q,k/3); box(v.x,v.y+dy,v.z+.45,.05,.05,1.0,white,.002)
flight((3.6,-4.3,.1),(-1.6,-4.3,3.1),17); box(-2.4,-3.95,3.1,1.5,1.7,.07,woodh,.004); flight((-1.9,-3.55,3.1),(2.4,-3.55,6.05),16)
for x in (-3.0,-1.8): beam((x,-4.6,-.5),(x,-4.6,3.1),.14,wood); beam((x,-3.3,0),(x,-3.3,3.1),.14,wood)
box(2.7,-3.5,B+.1,.9,.9,.06,woodh,.004)
# sign-less outhouse, wood pile, drum
box(-7.5,-5,.8,1.2,1.2,2.4,green,.01); box(-7.5,-5.1,2.15,1.6,1.7,.08,roof,.004,rx=.15); box(-7.5,-5.61,.75,.7,.03,1.8,white,.01)
for k in range(26): cyl(-4.8+(k%9)*.21,-6.4,.1+.18*(k//9),.09,.45,mat('log','#8c6a45',.9,kind='noise',scale=9,col2='#5c4429'),rx=math.pi/2,seg=9)
cyl(4.9,2.2,.4,.3,.9,mat('drum','#7b3b2b',.6,kind='noise',scale=6,col2='#4a3a2e'))
# summit rock
for k in range(34):
    a=R.uniform(0,6.28); r=R.uniform(4.4,10.5); q=R.uniform(.5,1.9)
    if -5.6<r*math.sin(a)<-2.6 and abs(r*math.cos(a))<5: continue
    ico(r*math.cos(a),r*math.sin(a),-.35-.08*r,q,rock,(1.3,1,.62),sub=3,jit=.45,seed=k)
base=loft([[(r*(1+.12*math.sin(5*t+r))*math.cos(t),r*(1+.1*math.sin(3*t+1))*math.sin(t),z+.12*math.sin(7*t+r)) for t in [i*math.tau/64 for i in range(64)]] for r,z in ((13,-4.4),(11,-2.1),(8.5,-.9),(6,-.12),(3,0),(.3,.02))],dirt)
t=join('tower'); unwrap(t,.001)
def day(): clear_lights(); world('#7fa9d8','#efe0c6',1); sun(248,34,5,(1,.84,.62))
day()
if P: shot('tower_p',(15,-17,3),(0,0,4.4),32)
else: bake(t,'tower_day',2048,20); export('tower',[t])
