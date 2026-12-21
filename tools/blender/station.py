from lib import *
P='p' in sys.argv; s=reset(); G={}
def grp(n,fn,*a):
    b=set(objs()); fn(*a); G[n]=join(n,list(set(objs())-b))
steel=mat('steel','#7d8286',.45,.5,kind='streak',scale=2,col2='#565b5e'); dsteel=mat('dst','#43484c',.5,.5,kind='streak',scale=2,col2='#2c3033'); rust=mat('rust','#8a5434',.9,kind='streak',scale=2.2,col2='#4f3626'); ochre=mat('och','#c08a35',.6,kind='streak',scale=2,col2='#7f5a26')
black=mat('blk','#17191b',.6); wht=mat('wht','#cfcdc4',.5,kind='noise',scale=3,col2='#aeaba0'); grate=mat('grate','#3a3e41',.5,.6); lit=mat('lit','#ffe3b0',.4,emit=7); litc=mat('litc','#a9e2ff',.4,emit=6); red=mat('red','#ff3a22',.4,emit=8); amber=mat('amb','#ffab3d',.4,emit=5); screen=mat('scr','#58e0b4',.4,emit=2.2); paper=mat('pap','#ddd4bd',.9); blue=mat('blu','#345266',.6,kind='noise',scale=3,col2='#26404f'); skin=mat('skin','#a87a5e',.6); hair=mat('hair','#2a211c',.8)
# ---------- OFFLINE PROTOCOL ----------
def rig():
    for z,sz in ((0,(26,17)),(6,(20,13)),(12,(11,9))):
        box(0,0,z,sz[0],sz[1],.7,rust,.05); 
        for k in range(int(sz[0]/2)+1):
            for sg in (-1,1): box(-sz[0]/2+k*2,sg*sz[1]/2,z+.9,.08,.08,1.2,ochre,0)
        for sg in (-1,1): box(0,sg*sz[1]/2,z+1.45,sz[0],.07,.07,ochre,0); box(sg*sz[0]/2,0,z+1.45,.07,sz[1],.07,ochre,0)
    for x in (-11,-3.7,3.7,11):
        for y in (-7,7): cyl(x,y,-8,.9,16,dsteel); 
        for (a,b) in (((x,-7,-15),(x,7,-2)),((x,7,-15),(x,-7,-2))): beam(a,b,.35,rust,round_=True)
    for a,b in ((-11,-3.7),(-3.7,3.7),(3.7,11)):
        for y in (-7,7): beam((a,y,-15),(b,y,-2),.35,rust,round_=True); beam((b,y,-15),(a,y,-2),.35,rust,round_=True)
    for x,y,h,r in ((-8,3,5,2.1),(-3.4,4,5,1.7),(7,-3,4.6,2.3),(1,-4,5,1.5)): cyl(x,y,.4+h/2,r,h,steel,seg=28); cyl(x,y,.4+h+.5,r,1.0,steel,seg=28,r2=.4); torus(x,y,h*.7,r+.05,.09,ochre); torus(x,y,h*.3+.4,r+.05,.09,ochre)
    for x,y,w,d,h in ((-5,0,7,5,4.4),(5,2,6,5,4)): box(x,y,6.3+h/2,w,d,h,wht,.1); 
    for k in range(6): box(-8+k*1.15,-2.53,8.6,.7,.06,.7,lit if k in (1,2) else black,.02)
    for k in range(5): box(2.8+k*1.1,-.53,8.4,.7,.06,.7,black,.02)
    for k in range(9):   # derrick
        t0,t1=k/9,(k+1)/9; w=lambda t:3.2-2.4*t; S=((-1,-1),(1,-1),(1,1),(-1,1)); q=lambda s_,t:(s_[0]*w(t),s_[1]*w(t),12.4+20*t)
        for a,b in zip(S,S[1:]+S[:1]): beam(q(a,t0),q(a,t1),.28,ochre); beam(q(a,t0),q(b,t1),.13,rust); beam(q(a,t1),q(b,t1),.15,rust)
    box(0,0,32.6,2.4,2.4,1,dsteel,.05); sph(0,0,33.8,.35,red); beam((0,0,32),(0,0,6),.35,dsteel,round_=True)
    beam((9,5,7),(24,12,19),.7,ochre); beam((24,12,19),(24,12,11),.08,black,round_=True); beam((9,5,16),(24,12,19),.12,black,round_=True); beam((9,5,6),(9,5,16),.6,ochre)
    beam((-13,-4,2),(-27,-9,-9),2.0,rust,1.0); beam((-13,-4,3.2),(-27,-9,-7.8),.1,ochre); 
    cyl(20,-7,-.2,6.2,.7,dsteel,seg=40); torus(20,-7,.2,5.4,.12,ochre,seg=48); box(20,-7,.17,3.4,.6,.02,ochre,0); box(20.0,-7,.17,.6,3.4,.02,ochre,0); box(13.2,-5,.0,3.5,2.2,.3,rust,.02); cyl(20,-7,-6,.8,11,dsteel); beam((20,-7,-10),(11,-7,-2),.5,rust,round_=True)
    for k in range(8): a=k*math.tau/8; sph(20+6*math.cos(a),-7+6*math.sin(a),.35,.13,amber if k%3 else red)
    for k in range(12): x=R.uniform(-12,12); y=R.choice((-8.6,8.6)); beam((x,y,-.3),(x+R.uniform(-.6,.6),y,-R.uniform(2,6)),.07,black,round_=True,seg=5)
    ico(0,0,-26,24,mat('ast','#8b6844',.95,kind='noise',scale=.4,col2='#4e3a29',bump=.6),(1.5,1.1,.55),sub=6,jit=.5,seed=5)
grp('rig',rig)
def shuttle():
    box(0,0,1.55,6.4,2.6,1.9,wht,.45,seg=4); loft([[(3.0,y*1.0,z) for y,z in ((-1.2,.75),(1.2,.75),(1.2,2.35),(-1.2,2.35))],[(4.7,y,z) for y,z in ((-.7,.9),(.7,.9),(.7,1.6),(-.7,1.6))]],wht,smooth=False)
    box(3.55,0,2.05,1.1,1.9,.5,black,.08,ry=.38); 
    for sg in (-1,1): cyl(-2.4,sg*1.75,1.8,.55,2.4,dsteel,ry=math.pi/2,seg=22); cyl(-3.65,sg*1.75,1.8,.42,.12,litc,ry=math.pi/2); box(-.4,sg*1.32,1.9,1.1,.04,1.4,blue,.05); box(-1.0,sg*1.5,2.4,2,.6,.1,steel,.02)
    for x in (-2,2.2):
        for sg in (-1,1): beam((x,sg*.9,.8),(x,sg*1.3,.08),.14,dsteel); cyl(x,sg*1.3,.05,.25,.1,dsteel)
grp('shuttle',shuttle)
def corridor():
    LN=22
    for k in range(int(LN/2)+1):
        y=-LN/2+k*2; prof=[(-1.9,0),(-1.9,1.5),(-1.35,2.75),(1.35,2.75),(1.9,1.5),(1.9,0)]
        for a,b in zip(prof,prof[1:]): beam((a[0],y,a[1]),(b[0],y,b[1]),.2,dsteel,.26,bev=.02)
        if k<LN/2:
            for sg in (-1,1):
                box(sg*1.98,y+1,.75,.06,1.76,1.45,steel if (k+sg)%3 else rust,.03); box(sg*1.72,y+1,2.13,.06,1.76,1.35,steel if (k*2+sg)%3 else blue,.03,ry=sg*-.41)
                if (k*3+sg)%4==0: box(sg*1.9,y+1,1.05,.1,.8,.6,dsteel,.03); box(sg*1.84,y+.8,1.2,.03,.16,.1,screen if k%2 else black,0)
            box(0,y+1,2.82,2.7,1.8,.06,dsteel,.02)
            on=k in (0,1,2,5,6,8,10)
            box(0,y+1,2.74,.5,1.3,.06,litc if on else black,.02)
    for i in range(46): box(0,-LN/2+i*LN/46,-.0,3.0,.05,.06,grate,0)
    for x in [(-1.5+j*.3) for j in range(11)]: box(x,0,.0,.03,LN,.05,grate,0)
    box(0,0,-.35,4,LN,.05,black,0); 
    for x,z,r,m in ((-1.62,.22,.11,rust),(-1.62,.5,.07,ochre),(1.62,.25,.13,steel),(1.18,2.55,.09,rust),(.95,2.6,.05,ochre),(-1.15,2.55,.1,steel)):
        cyl(x,0,z,r,LN,m,rx=math.pi/2); 
        for k in range(7): cyl(x,-9+k*3,z,r*1.35,.12,dsteel,rx=math.pi/2)
    # the far door, fallen conduit, dropped panel
    box(0,LN/2+.05,1.35,4,.2,2.9,dsteel,.02); box(-.58,LN/2-.08,1.2,1.1,.12,2.3,ochre,.05); box(.58,LN/2-.08,1.2,1.1,.12,2.3,ochre,.05); box(1.5,LN/2-.1,1.3,.2,.06,.3,red,.01); box(0,LN/2-.12,2.48,1.2,.05,.12,amber,.01)
    box(0,-LN/2-.05,1.35,4,.2,2.9,dsteel,.02)
    beam((-.9,2.6,2.7),(.4,4.4,.1),.08,black,round_=True); beam((.95,-2,2.6),(1.2,-.4,.6),.06,rust,round_=True); box(.7,3.1,.12,.9,1.3,.05,steel,.02,rz=.5,rx=.12)
    for k in range(14): box(R.uniform(-1.3,1.3),R.uniform(-9,9),.06,R.uniform(.05,.25),R.uniform(.05,.2),.05,[rust,steel,black][k%3],.01,rz=R.uniform(0,3))
grp('corridor',corridor)
def unit(pose='stand',m1=None,m2=None,eye=red):
    m1=m1 or dsteel; m2=m2 or ochre
    seg=lambda a,b,w,m,h=None: beam(a,b,w,m,h,bev=.03)
    ob=set(objs())
    box(0,0,1.05,.44,.3,.24,black,.05,seg=2); loft([[(x*w,y*d,z) for x,y in ((-1,-.6),(-.6,-1),(.6,-1),(1,-.6),(1,.6),(.6,1),(-.6,1),(-1,.6))] for z,w,d in ((1.16,.2,.14),(1.35,.25,.18),(1.62,.36,.22),(1.78,.33,.2),(1.86,.14,.12))],m1,smooth=False)
    box(0,-.2,1.6,.36,.08,.3,m2,.03); box(0,-.25,1.62,.1,.03,.1,black,.01); box(0,.24,1.58,.4,.14,.42,black,.04)
    box(0,-.01,2.02,.22,.26,.27,m1,.07,seg=3); box(0,-.13,2.03,.19,.04,.07,black,.015); box(0,-.152,2.03,.15,.012,.022,eye,0); cyl(0,0,1.9,.07,.12,black)
    if pose=='stand':
        for sg in (-1,1):
            sph(sg*.42,0,1.74,.13,m2); seg((sg*.44,0,1.72),(sg*.52,.02,1.36),.13,m1); sph(sg*.52,.02,1.35,.075,black); seg((sg*.52,.02,1.35),(sg*.5,-.18,1.0),.13,m1,.15); box(sg*.5,-.22,.9,.09,.11,.2,black,.03); 
            seg((sg*.14,0,1.0),(sg*.19,-.05,.56),.17,m1,.2); sph(sg*.19,-.06,.55,.085,m2); seg((sg*.19,-.04,.55),(sg*.2,.03,.1),.14,m1,.18); box(sg*.2,-.05,.05,.16,.34,.1,black,.03)
        seg((.5,-.2,1.05),(.5,-.75,1.0),.1,black,.12)
    else:
        for sg in (-1,1):
            sph(sg*.42,0,1.74,.13,m2); seg((sg*.44,0,1.72),(sg*.47,-.06,1.38),.13,m1); seg((sg*.47,-.06,1.36),(sg*.34,-.36,1.12),.12,m1); box(sg*.3,-.44,1.08,.09,.18,.07,black,.02)
            seg((sg*.14,-.05,1.0),(sg*.19,-.55,1.0),.17,m1); sph(sg*.19,-.57,.98,.085,m2); seg((sg*.19,-.57,.97),(sg*.2,-.5,.5),.14,m1); box(sg*.2,-.56,.45,.16,.32,.1,black,.03)
    return set(objs())-ob
grp('legacy',unit,'stand')
def cradle():
    box(0,0,-.05,5,5,.1,dsteel,0); box(0,2.5,1.4,5,.1,2.9,rust,0); box(-2.5,0,1.4,.1,5,2.9,steel,0); box(2.5,0,1.4,.1,5,2.9,steel,0); box(0,0,2.85,5,5,.1,black,0); box(0,-2.55,1.4,5,.1,2.9,dsteel,0)
    for k in range(5): box(-2.44,-2+k,1.4,.08,.08,2.8,dsteel,0); box(2.44,-2+k,1.4,.08,.08,2.8,dsteel,0)
    for sg in (-1,1): beam((sg*.62,1.6,0),(sg*.62,1.5,2.4),.1,steel); beam((sg*.62,1.5,2.4),(sg*.3,1.0,2.55),.08,steel); beam((sg*.62,1.5,1.0),(sg*.5,.9,.9),.09,ochre)
    box(0,1.6,1.2,1.1,.12,1.9,black,.03); box(0,1.0,.85,.8,.9,.12,rust,.03); box(0,1.2,.4,.7,.6,.8,dsteel,.03)
    o=unit('sit',mat('dusty','#8a8175',.95,kind='noise',scale=5,col2='#6a6156'),mat('dusty2','#8c7347',.95,kind='noise',scale=5,col2='#695533'),black); bpy.context.view_layer.update(); 
    for q in o: q.matrix_world=Matrix.Translation((0,1.15,-.05))@q.matrix_world
    for k in range(9): a=R.uniform(-1.9,1.9); beam((a,2.4,2.8),(a+R.uniform(-.3,.3),1.7,R.uniform(.9,1.9)),.03,black,round_=True,seg=5)
    box(-1.75,1.7,.5,1.0,.9,1.0,blue,.04); box(-1.75,1.25,1.12,.6,.05,.3,screen,.01,rx=-.3); box(1.7,1.6,.35,1.1,1.0,.7,rust,.04); cyl(1.9,.6,.4,.28,.8,ochre); 
    for k in range(7): box(R.uniform(-2,2),R.uniform(-2,.3),.03,R.uniform(.1,.4),R.uniform(.1,.3),.05,[rust,steel,black][k%3],.01,rz=R.uniform(0,3))
grp('cradle',cradle)
def bay():
    W=6
    box(0,0,-.05,2*W,2*W,.1,dsteel,0); box(0,W,2.5,2*W,.1,5.2,steel,0); box(-W,0,2.5,.1,2*W,5.2,rust,0); box(W,0,2.5,.1,2*W,5.2,rust,0); box(0,0,5.1,2*W,2*W,.1,black,0); box(0,-W-.05,2.5,2*W,.1,5.2,dsteel,0)
    for i in range(13): box(-W+i,0,.01,.03,2*W,.01,black,0); box(0,-W+i,.01,2*W,.03,.01,black,0)
    for x in (-5,-1.7,1.7,5): beam((x,-W,4.8),(x,W,4.8),.25,ochre,.4); beam((x,W-.2,0),(x,W-.2,5),.3,dsteel)
    for sg in (-1,1):
        for y in (-3.5,.5,4): beam((sg*(W-.2),y,0),(sg*(W-.2),y,5),.3,dsteel); box(sg*(W-.9),y-1.6,.9,1.3,2.2,1.8,[blue,ochre,rust][int(y)%3],.05); box(sg*(W-1.58),y-1.6,1.2,.03,.7,.4,screen if y>0 else black,0)
    box(0,W-.12,2,3.4,.1,3.8,ochre,.05); 
    for k in range(7): box(-1.5+k*.5,W-.2,.35,.22,.04,.5,black,0,ry=.6)
    beam((-3,1,4.6),(-3,1,2.2),.06,black,round_=True); box(-3,1,2.0,.5,.3,.4,rust,.04); box(3.4,3.6,.45,2,1.1,.9,steel,.04); box(3.4,3.6,1.0,1.7,.8,.2,dsteel,.03)
    for x,y in ((-3.6,4.4),(-2.7,4.7),(4.6,-4.6)): cyl(x,y,.45,.32,.9,rust); torus(x,y,.6,.33,.025,dsteel)
    for x in (-3.3,3.3): box(x,0,4.95,.4,5,.08,litc if x>0 else black,.02)
    box(-5.88,-.8,3.3,.08,.5,.25,red,.02)
    beam((-1.9,-4,.3),(1.3,-2.6,.15),.16,rust,round_=True)
grp('bay',bay)
def column(): 
    beam((0,0,0),(.25,0,6),.6,rust,.6); 
    for k in range(5): box(.05*k,0,.6+k*1.1,.85,.85,.12,dsteel,.02)
    for k in range(6): a=R.uniform(0,6.28); beam((.25,0,5.6),(2.6*math.cos(a),2.6*math.sin(a),R.uniform(3.6,5.6)),.16,steel)
grp('column',column)
# ---------- ADJUSTER'S REPORT ----------
def relay():
    cyl(0,0,0,2.2,22,wht,seg=28); 
    for z in (-9,-5,5,9): torus(0,0,z,2.3,.25,dsteel)
    torus(0,0,1.5,12,1.35,steel,seg=72,ms=14); torus(0,0,1.5,12,1.42,blue,seg=72,ms=4)
    for k in range(6): a=k*math.tau/6; beam((2*math.cos(a),2*math.sin(a),1.5),(11*math.cos(a),11*math.sin(a),1.5),.7,wht,round_=True)
    for k in range(60): a=k*math.tau/60; box(13.3*math.cos(a),13.3*math.sin(a),1.7,.12,.5,.32,lit if (k*7)%5<2 else black,0,rz=a)
    for k in range(9): box(2.2*math.cos(k*.7),2.2*math.sin(k*.7),-7+k*1.6,.2,.6,.3,lit if k%2 else black,0,rz=k*.7)
    o=loft([[(r*math.cos(t),r*math.sin(t),.055*r*r) for t in [i*math.tau/48 for i in range(48)]] for r in (.2,2,4,6,7.4)],wht,caps=False); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.14; o.location=(0,0,13.5); o.rotation_euler=(.55,.25,0)
    beam((0,0,11),(0,0,13.6),.8,dsteel,round_=True); beam((0,0,13.6),(1.6,-3.2,18.8),.14,dsteel,round_=True); sph(1.6,-3.2,18.9,.35,red)
    for sg in (-1,1):
        beam((0,0,-8),(sg*15,0,-8),.4,dsteel)
        for k in range(3): box(sg*(6+k*4.2),0,-8,3.8,8,.1,blue,.02); 
        for k in range(3):
            for j in range(4): box(sg*(6+k*4.2),-3+2*j,-7.93,3.6,.06,.02,steel,0)
    cyl(0,0,-13.4,3.2,4.2,rust,seg=24); 
    for k in range(8): a=k*math.tau/8; beam((3.2*math.cos(a),3.2*math.sin(a),-11.5),(3.9*math.cos(a),3.9*math.sin(a),-16),.3,dsteel)
    sph(0,0,-15.6,1.1,amber); box(4.2,-1.5,-5,3.4,2.2,2.2,ochre,.15); sph(12,0,3.1,.2,red); sph(-12,0,3.1,.2,litc)
grp('relay',relay)
def room(w,d,h,wall,floor,ceil=black,skip=()):
    box(0,0,-.05,w,d,.1,floor,0); box(0,0,h+.05,w,d,.1,ceil,0)
    if 'n' not in skip: box(0,d/2,h/2,w,.1,h+.1,wall,0)
    if 's' not in skip: box(0,-d/2,h/2,w,.1,h+.1,wall,0)
    if 'w' not in skip: box(-w/2,0,h/2,.1,d,h+.1,wall,0)
    if 'e' not in skip: box(w/2,0,h/2,.1,d,h+.1,wall,0)
tile=mat('tile','#8f979a',.35,.1,kind='noise',scale=1.4,col2='#7b8386')
def annex():
    room(8,8,3.4,wht,tile)
    for i in range(9): box(-4+i,0,.005,.02,8,.01,dsteel,0); box(0,-4+i,.005,8,.02,.01,dsteel,0)
    # reactor hatch, north wall
    cyl(0,3.93,1.55,1.45,.2,dsteel,rx=math.pi/2,seg=40); cyl(0,3.8,1.55,1.15,.16,ochre,rx=math.pi/2,seg=40,bev=.03); torus(0,3.7,1.55,.45,.045,steel,rx=math.pi/2); cyl(0,3.74,1.55,.16,.2,steel,rx=math.pi/2); cyl(0,3.7,2.25,.2,.06,litc,rx=math.pi/2)
    for k in range(4): a=k*math.pi/2+.4; beam((0,3.7,1.55),(.45*math.cos(a),3.7,1.55+.45*math.sin(a)),.05,steel,round_=True)
    for k in range(16): a=k*math.tau/16; cyl(1.3*math.cos(a),3.8,1.55+1.3*math.sin(a),.06,.08,steel,rx=math.pi/2,seg=8)
    for k in range(13): box(-1.5+k*.25,3.35,.012,.12,.35,.012,ochre if k%2 else black,0)
    box(1.95,3.88,1.5,.4,.12,.6,dsteel,.02); box(1.95,3.81,1.62,.3,.02,.2,screen,0); box(1.95,3.81,1.35,.1,.03,.1,red,.01)
    # suit locker with the suit
    lx=-2.9; box(lx,3.6,1.25,1.3,.1,2.5,dsteel,.02); 
    for sg in (-1,1): box(lx+sg*.65,3.25,1.25,.08,.75,2.5,blue,.02)
    box(lx,3.25,2.5,1.4,.8,.08,blue,.02); box(lx,3.2,2.42,1.0,.1,.05,lit,0)
    for z,rx_,m in ((1.95,.17,wht),): sph(lx,3.25,z,.18,m); sph(lx,3.15,z+.01,.145,black); torus(lx,3.25,1.76,.15,.03,steel)
    loft([[(lx+w*math.cos(t),3.25+dd*math.sin(t),z) for t in [i*math.tau/16 for i in range(16)]] for z,w,dd in ((.98,.2,.14),(1.2,.22,.15),(1.5,.29,.18),(1.7,.24,.15),(1.78,.1,.1))],wht)
    for sg in (-1,1): beam((lx+sg*.28,3.25,1.62),(lx+sg*.36,3.2,1.05),.15,wht,round_=True); sph(lx+sg*.36,3.2,.98,.08,ochre); beam((lx+sg*.11,3.25,1.0),(lx+sg*.13,3.2,.2),.2,wht,round_=True); box(lx+sg*.13,3.1,.1,.17,.34,.2,dsteel,.04)
    box(lx,3.07,1.42,.26,.08,.2,dsteel,.02); box(lx+.12,3.03,1.65,.09,.01,.12,mat('tag','#d8b02d',.8),0)
    # pipes, bench, wet floor, bucket
    for k,(z,m) in enumerate(((2.9,rust),(2.65,steel),(3.1,ochre))): cyl(3.6+.12*k,0,z,.08,8,m,rx=math.pi/2)
    for y in (-2.4,.4): cyl(3.55,y,1.4,.42,2.8,steel,seg=24); torus(3.55,y,2.1,.43,.04,ochre); torus(3.55,y,.6,.43,.04,ochre)
    box(-3.4,-.6,.45,.7,2.4,.08,steel,.02); 
    for y in (-1.6,.4): box(-3.4,y,.22,.6,.06,.42,dsteel,0)
    cyl(1.4,2.5,.16,.17,.32,ochre,r2=.2); beam((1.5,2.55,.1),(2.3,3.8,1.6),.03,dsteel,round_=True); box(.2,1.7,.012,1.5,.9,.006,mat('wet','#5d666a',.03),.0)
    for x in (-1.6,1.6): box(x,0,3.33,.3,4.5,.05,litc,.01)
grp('annex',annex)
def office():
    room(7,7,3.1,blue,dsteel); 
    for sg in (-1,1):
        for k in range(4): box(sg*3.2,-2+k*1.35,1.3,.5,1.25,2.5,dsteel,.02); 
        for k in range(4):
            for z in (.35,.95,1.55,2.15):
                yy=-2.5+k*1.35
                while yy<-1.55+k*1.35: 
                    w=R.uniform(.04,.09); box(sg*2.98,yy+w/2,z+.06,.2,w-.006,R.uniform(.28,.4),R.choice([paper,ochre,rust,wht,black]),.004); yy+=w
    box(0,1.3,.76,2.6,1.1,.07,steel,.02,seg=2); box(-1.05,1.3,.36,.45,1.0,.72,dsteel,.02); box(1.05,1.3,.36,.45,1.0,.72,dsteel,.02)
    box(-.05,1.62,1.17,.78,.08,.52,black,.03); box(-.05,1.575,1.17,.7,.01,.44,screen,0); box(-.05,1.65,.85,.2,.16,.14,black,.02)
    for k in range(8): box(-.05-R.uniform(-.02,.14),1.565,1.33-k*.045,R.uniform(.2,.5),.006,.016,black,0)
    box(-.05,1.12,.805,.62,.2,.03,black,.01); 
    for k,(x,y,r) in enumerate(((.72,1.1,.12),(.76,1.13,.02),(-.8,1.05,-.2))): box(x,y,.80+.012*k,.24,.33,.01,paper,0,rz=r)
    for k in range(9): box(.76,.98+k*.03,.832,.18,.006,.001,black,0,rz=.02)
    cyl(1.05,1.5,.85,.045,.1,ochre); beam((-1.1,1.6,.8),(-1.1,1.6,1.25),.03,dsteel,round_=True); beam((-1.1,1.6,1.25),(-.75,1.35,1.35),.03,dsteel,round_=True); cyl(-.73,1.33,1.31,.1,.1,ochre,r2=.05); sph(-.73,1.33,1.27,.04,lit)
    box(0,3.42,1.7,3.0,.05,1.2,black,.02); box(0,3.40,1.7,2.9,.02,1.1,mat('void','#0c1420',.1),0)
    for k in range(40): sph(R.uniform(-1.4,1.4),3.385,R.uniform(1.2,2.2),R.uniform(.003,.009),lit,seg=6)
    for x in (-1,0,1): box(x*.98,3.38,1.7,.05,.05,1.2,steel,.01)
    box(0,.2,.5,.5,.5,.08,black,.03); box(0,-.02,.85,.5,.08,.6,black,.04); cyl(0,.2,.25,.04,.5,steel)
grp('office',office)
def interview():
    room(6.4,7,3.0,mat('wall2','#59636a',.8,kind='noise',scale=1.2,col2='#434c52'),dsteel)
    for k in range(7): box(0,3.42,.2+k*.42,6.4,.05,.03,dsteel,0)
    box(0,.3,.75,2.3,1.15,.06,steel,.02,seg=2); 
    for sg in (-1,1): box(sg*.95,.3,.37,.08,.9,.72,dsteel,.01)
    box(.0,.05,.795,.32,.42,.012,paper,0,rz=.08); box(-.5,.0,.80,.26,.36,.02,ochre,.004,rz=-.14); beam((.25,-.1,.8),(.33,.06,.8),.012,black,round_=True,seg=6); box(.78,.45,.83,.16,.22,.07,black,.015); box(.78,.34,.85,.1,.01,.02,red,0); cyl(-.8,.5,.84,.04,.1,wht)
    beam((0,.3,3.0),(0,.3,2.15),.02,black,round_=True); cyl(0,.3,2.08,.32,.16,dsteel,r2=.08); sph(0,.3,2.02,.07,lit)
    box(-2.2,3.42,1.3,1.1,.06,2.4,dsteel,.04); box(1.6,3.41,1.7,1.5,.04,.8,black,.02); box(2.9,2.9,.9,.4,.5,1.8,blue,.03)
grp('interview',interview)
def person(cloth,cl2,hairm,w=1,h=1,look=0,style=0):
    # seated, facing -y, hands on the table. Faces are left mostly to the shadow of the overhead lamp.
    loft([[(a*w*math.copysign(abs(math.cos(t))**.8,math.cos(t)),dd*math.sin(t)+oy,z*h) for t in [i*math.tau/20 for i in range(20)]] for z,a,dd,oy in ((.46,.2,.15,.06),(.62,.185,.14,.05),(.85,.185,.13,.04),(1.0,.208,.135,.04),(1.10,.215,.12,.05),(1.155,.17,.10,.06),(1.19,.085,.075,.07),(1.215,.062,.062,.07))],cloth,sub=1)
    b0=set(objs()); H=1.375*h
    sph(0,.075,H+.012,.095,skin,(.84,1.02,1.1),28); loft([[(a*math.cos(t),d*math.sin(t)+y,H+z) for t in [i*math.tau/16 for i in range(16)]] for z,a,d,y in ((.03,.076,.075,.055),(-.03,.071,.07,.045),(-.075,.055,.056,.032),(-.105,.032,.036,.015))],skin,sub=1)
    loft([[(a*math.cos(t),d*math.sin(t)+y,H+z) for t in [i*math.tau/8 for i in range(8)]] for z,a,d,y in ((.035,.008,.012,-.018),(.0,.011,.02,-.030),(-.02,.015,.016,-.022))],skin,sub=1)
    box(0,-.012,H+.044,.105,.022,.014,skin,.006,rx=.2,seg=2)
    for sg in (-1,1): sph(sg*.03,-.010,H+.022,.014,mat('sock','#3a2820',.9),(1.25,.5,.75)); sph(sg*.082,.075,H,.02,skin,(.45,1,1.5))
    box(0,-.018,H-.055,.04,.006,.004,mat('lip','#5c3a2f',.8),.001)
    if style==0: loft([[(a*math.cos(t),d*math.sin(t)+y,H+z) for t in [i*math.tau/24 for i in range(24)]] for z,a,d,y in ((-.03,.080,.055,.115),(.03,.090,.085,.095),(.075,.084,.095,.078),(.108,.055,.07,.075),(.12,.015,.02,.075))],hairm,sub=1)
    if style==1: loft([[(a*math.cos(t),d*math.sin(t)+y,H+z) for t in [i*math.tau/24 for i in range(24)]] for z,a,d,y in ((-.10,.07,.03,.135),(-.03,.090,.062,.118),(.03,.093,.092,.092),(.08,.086,.1,.078),(.115,.055,.07,.075),(.127,.015,.02,.075))],hairm,sub=1); sph(0,.185,H+.02,.042,hairm)
    if style==3: ico(0,.09,H+.052,.098,hairm,(.93,1.0,.82),sub=4,jit=.5,seed=4)
    hd=set(objs())-b0; bpy.context.view_layer.update(); M=Matrix.Translation((0,.08,1.24*h))@Matrix.Rotation(look,4,'X')@Matrix.Scale(1.17,4)@Matrix.Translation((0,-.08,-1.24*h))
    for o in hd: o.matrix_world=M@o.matrix_world
    cyl(0,.075,1.25*h,.05,.14,skin); torus(0,.07,1.195*h,.068,.016,cl2,seg=24)
    for sg in (-1,1):
        loft([[tuple(Vector(p)+Vector((r*math.cos(t),0,r*math.sin(t)))) for t in [i*math.tau/12 for i in range(12)]] for p,r in (((sg*.205*w,.06,1.085*h),.052),((sg*.268*w,.05,1.02*h),.058))],cloth) if 0 else None
        P=[(sg*.19*w,.05,1.09*h,.055),(sg*.262*w,.045,1.03*h,.058),(sg*.285*w,.0,.94*h,.05),(sg*.29*w,-.05,.86*h,.047),(sg*.215*w,-.19,.838,.04),(sg*.105,-.34,.828,.031)]
        secs=[]
        for i,(x,y,z,r) in enumerate(P):
            q0=Vector(P[max(0,i-1)][:3]); q1=Vector(P[min(len(P)-1,i+1)][:3]); d=(q1-q0).normalized(); u=d.orthogonal().normalized() if i==0 else (up-up.dot(d)*d).normalized(); up=u; v=d.cross(u)
            secs.append([tuple(Vector((x,y,z))+u*r*w*math.cos(t)+v*r*w*math.sin(t)) for t in [j*math.tau/12 for j in range(12)]])
        loft(secs,cloth,sub=1); sph(sg*.088,-.375,.823,.036,skin,(1,1.35,.55))
        for f in range(4): beam((sg*(.066+.014*f),-.40,.822),(sg*(.05+.013*f),-.445,.81),.013,skin,round_=True,seg=7)
        beam((sg*.1,.0,.5),(sg*.13,-.42,.5),.15*w,cl2,round_=True,seg=12); beam((sg*.13,-.42,.5),(sg*.13,-.42,.05),.11,cl2,round_=True,seg=12)
    beam((0,-.112,1.15*h),(0,-.108,.7),.012,cl2,bev=0); box(.11*w,-.098,1.02*h,.055,.01,.03,paper,0,rx=-.1)
    box(0,.05,.42,.44,.44,.05,dsteel,.02); box(0,.27,.75,.42,.04,.5,dsteel,.02); cyl(0,.05,.2,.03,.4,dsteel)
grp('holt',person,mat('suit','#3f4754',.9),mat('suit2','#232832',.9),mat('grey','#77736d',.9),1.06,1.02,.04,0)
grp('marek',person,mat('over','#b56a2a',.9,kind='noise',scale=9,col2='#8f5222'),mat('over2','#4b4234',.9),hair,1.16,1.03,.34,3)
grp('vann',person,mat('med','#c9d6d4',.9),mat('med2','#5d8a88',.9),mat('auburn','#5e2f1f',.85),.88,.97,-.03,1)
X=0; bpy.context.view_layer.update()
POS={}
for k,(n,o) in enumerate(G.items()): POS[n]=o.location.copy()
SET=dict(  # name: (texture, spp, lights)
 rig=(1536,20,lambda:(world('#7a5a34','#c8924c',.9),sun(250,18,5,(1,.72,.42)))), shuttle=(512,20,None), column=(512,32,None),
 corridor=(1536,32,lambda:world('#000000',strength=0)), legacy=(1024,32,lambda:(world('#33383c',strength=.5),area(2.4,-2.5,3.4,170,1.4,1.4,(.75,.9,1),(0,0,1.1)),area(-2.5,1.6,2.4,140,1,1,(1,.35,.15),(0,0,1.2)))),
 cradle=(1024,32,lambda:(world('#000000',strength=0),area(-1.0,-1.9,2.6,55,.5,.5,(.8,.92,1),(0,1.2,.9)),point(-1.7,.95,1.3,5,(.4,1,.8)))), bay=(1024,32,lambda:(world('#000000',strength=0),point(-5.5,-.8,3.2,28,(1,.25,.1),.1))),
 relay=(1536,20,lambda:(world('#10182a','#1a2030',.6),sun(230,25,6,(1,.93,.82)))), annex=(1536,32,lambda:world('#000000',strength=0)),
 office=(1536,40,lambda:(world('#000000',strength=0),point(-.7,1.28,1.2,16,(1,.72,.42),.05),area(0,-.6,3.0,16,1.5,1.5,(.6,.75,1),(0,0,0)),area(0,1.5,1.2,3,.7,.4,(.4,1,.8),(0,.3,1)))),
 interview=(1024,40,lambda:(world('#000000',strength=0),point(0,.3,1.93,75,(1,.83,.6),.1),area(-3,-2.6,2.9,8,1,1,(.5,.65,1),(0,0,1)))))
def person_l(): world('#1a2028',strength=.35); point(0,-.30,2.05,17,(1,.80,.55),.08); area(-1.5,1.3,2.2,70,.6,.6,(.5,.68,1),(0,0,1.1)); area(1.4,1.2,1.9,34,.6,.6,(.6,.75,1),(0,0,1.1))
for n in ('holt','marek','vann'): SET[n]=(512,40,person_l)
only=[a for a in sys.argv if a in SET]
def solo(n):
    for m,o in G.items(): o.hide_render=(m!=n)
if P:
    cams=dict(rig=((42,-46,16),(2,0,7),30),shuttle=((8,-8,4),(0,0,1.3),30),corridor=((0,-9.5,1.6),(0,8,1.3),20),legacy=((1.6,-3.2,1.7),(0,0,1.15),32),cradle=((.9,-2.1,1.6),(-.1,1.4,1.05),20),bay=((0,-5.4,1.6),(0,3,1.6),17),relay=((24,-34,12),(0,0,0),28),annex=((1.4,-3.4,1.65),(-.5,3,1.35),18),office=((1.1,-2.6,1.75),(-.2,2,1.1),20),interview=((0,-2.1,1.45),(0,1.5,1.1),22),holt=((.5,-1.7,1.35),(0,0,1.05),40),marek=((.5,-1.7,1.35),(0,0,1.05),40),vann=((.5,-1.7,1.35),(0,0,1.05),40))
    for n in only or cams:
        solo(n); clear_lights(); l=SET[n][2]; 
        (l or SET['rig'][2])(); c=cams[n]; shot('s_'+n,c[0],c[1],c[2],512,320,24)
else:
    for n in only or SET:
        solo(n); clear_lights(); (SET[n][2] or SET['rig'][2])(); o=G[n]; o.hide_render=False; unwrap(o,.0015); bake(o,'s_'+n,SET[n][0],SET[n][1],dict(corridor=2.0,bay=2.4,office=2.2,interview=2.0,cradle=1.5,annex=1.15).get(n,1))
    if not only or 'glb' in sys.argv:
        export('offline',[G[n] for n in ('rig','shuttle','column','corridor','legacy','cradle','bay')]); 
        export('adjuster',[G[n] for n in ('relay','annex','office','interview','holt','marek','vann')])
