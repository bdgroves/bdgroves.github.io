from vlib import *
P='p' in sys.argv; reset()
old=mat('old','#c07a6c',.75,kind='noise',scale=1.8,col2='#a5503f'); oldr=mat('oldr','#8a4a2c',.95,kind='noise',scale=5,col2='#5a3220'); whit=mat('whi','#dedcd6',.3,kind='noise',scale=1.5,col2='#cfccc4'); blk=mat('blk','#201e1c',.8,kind='noise',scale=6,col2='#322d29'); seat=mat('seat','#6b5641',.95,kind='noise',scale=9,col2='#4b3a2c'); chrome=mat('chr','#a9a59b',.4,.6,kind='noise',scale=9,col2='#7d7568'); lamp=mat('lamp','#ddd8c4',.3); red=mat('red','#7d2a20',.4); od=mat('od','#4d5136',.8,kind='noise',scale=6,col2='#3a3d29'); tarp=mat('tarp','#6f7d86',.95,kind='noise',scale=5,col2='#8f989b'); hat=mat('hat','#b79f78',.95,kind='noise',scale=8,col2='#947d5b'); wood=mat('wd','#7d6a51',.9,kind='woody',scale=2,col2='#57472f'); paper=mat('pap','#e6e0d0',.95)
def pickup(body,wreck):
    ax,bx,wr,az=1.78,-1.62,.50,.40
    bot=.52
    side=[(2.62,.60),(2.66,.98),(2.52,1.16),(1.0,1.24),(-2.78,1.24),(-2.80,.62),*arc(bx,az+.04,wr,166,14,12)[::1],(-.9,bot),(1.1,bot),*arc(ax,az+.04,wr,166,14,12)]
    for sg in (-1,1):
        if wreck and sg<0:                                                  # driver side (north side here is -y): door gone round on its hinge
            f=[(2.62,.60),(2.66,.98),(2.52,1.16),(1.0,1.24),(1.0,bot),(1.1,bot),*arc(ax,az+.04,wr,166,14,12)]; prof(f,-.98,-.90,body,.014)
            r=[(-.16,1.24),(-2.78,1.24),(-2.80,.62),*arc(bx,az+.04,wr,166,14,12),(-.9,bot),(-.16,bot)]; prof(r,-.98,-.90,body,.014); box(.42,-.94,.54,1.2,.10,.08,body,.01)
        else: prof(side,sg*.94-.04,sg*.94+.04,body,.014)
        if not (wreck and sg<0):
            for x in (1.0,-.16): box(x,sg*.985,.88,.008,.006,.70,blk,0)
            box(-.02,sg*.99,1.10,.13,.02,.03,chrome,.005)
    # hood, nose, bumper
    prof([(1.0,1.05),(1.0,1.26),(1.6,1.24),(2.50,1.16),(2.62,.98),(2.62,.62),(2.5,.62)],-.90,.90,body,.03,3)
    box(2.655,0,.90,.05,1.36,.26,blk,.01); 
    for k in range(4): box(2.68,0,.81+k*.06,.02,1.34,.022,chrome,.003)
    for sg in (-1,1): box(2.67,sg*.79,.90,.05,.24,.18,lamp,.012); box(2.665,sg*.93,.90,.05,.05,.18,mat('amb','#b4702a',.4),.005)
    box(2.80,0,.56,.12,1.98,.20,chrome if wreck else blk,.03,seg=3); box(-2.90,0,.58,.12,1.92,.18,chrome if wreck else blk,.03,seg=3)
    # bed
    box(-1.62,0,.80,2.34,1.76,.05,body if not wreck else oldr,.005); box(-.43,0,1.02,.05,1.80,.46,body,.01); box(-2.79,0,.94,.05,1.80,.60,body,.012); 
    for sg in (-1,1): box(-1.62,sg*.86,.95,2.34,.06,.50,body,.01); box(bx,sg*.72,.92,1.02,.26,.24,body,.03)
    for k in range(9): box(-1.62,-.7+k*.175,.832,2.30,.05,.014,oldr if wreck else blk,.003)
    for sg in (-1,1): box(-2.81,sg*.80,.98,.03,.13,.24,red,.008)
    # cab
    box(.40,0,.56,1.20,1.80,.06,blk,.01); box(-.24,0,.95,.10,1.84,.70,body,.01); box(1.06,0,.88,.10,1.80,.72,blk,.01)
    T=1.86; pil=[((1.02,1.25),(.46,T-.05),.075),((-.20,1.25),(-.26,T-.05),.13)]
    for sg in (-1,1):
        for (x0,z0),(x1,z1),w in pil: beam((x0,sg*.90,z0),(x1,sg*.74,z1),w,body,.055,bev=.01)
        beam((.46,sg*.74,T-.05),(-.26,sg*.74,T-.05),.05,body,.06)
        if not(wreck and sg<0): beam((.36,sg*.88,1.25),(.34,sg*.75,T-.06),.03,blk,.03)
    loft([[(x*1.0+.10,y,z) for x,y in ((-.40,-.78),(.40,-.76),(.40,.76),(-.40,.78))] for z in (T-.055,)]+[[(x+.09,y,T+.015) for x,y in ((-.34,-.70),(.33,-.68),(.33,.68),(-.34,.70))]],body,smooth=False)
    beam((1.03,-.9,1.25),(1.03,.9,1.25),.06,body,.05); beam((-.22,-.88,1.25),(-.22,.88,1.25),.06,body,.05); beam((.46,-.74,T-.05),(.46,.74,T-.05),.05,body,.05)
    box(.86,0,1.14,.36,1.70,.20,blk,.05,seg=3); box(.66,.0,1.08,.02,1.2,.10,chrome if wreck else blk,.005)
    box(.10,0,.80,.56,1.56,.18,seat,.06,seg=3); box(-.13,0,1.12,.16,1.56,.54,seat,.06,seg=3,ry=-.14)
    torus(.52,-.42,1.16,.20,.017,blk,ry=math.radians(58),seg=30); beam((.78,-.42,1.04),(.53,-.42,1.16),.05,blk,round_=True); beam((.455,-.42,1.33),(.585,-.42,1.0),.03,blk)
    for sg in (-1,1):
        if not(wreck and sg<0): box(.74,sg*1.10,1.34,.10,.18,.24,blk if not wreck else chrome,.02); beam((.80,sg*.94,1.24),(.75,sg*1.04,1.30),.02,blk,round_=True); box(.40,sg*.90,.88,1.12,.04,.66,blk,.01)
    if wreck:
        # the open door
        ob=set(objs()); prof([(0,.54),(-1.12,.54),(-1.14,1.24),(0,1.24)],-.04,.04,body,.014); box(-.56,.05,.88,1.0,.03,.58,seat,.02); beam((-.02,0,1.24),(-.52,.12,1.80),.05,body,.05); beam((-.52,.12,1.80),(-1.12,.12,1.80),.04,body,.05); beam((-1.12,0,1.24),(-1.12,.12,1.80),.05,body,.05); box(-.98,-.05,1.12,.14,.02,.035,chrome,.005); box(-.22,-.16,1.36,.10,.18,.24,chrome,.02)
        d=join('door',list(set(objs())-ob)); d.rotation_euler=(0,0,math.radians(62)); d.location=(1.0,-.94,0)
        # hat, visor and photograph, keys
        torus(.10,.42,.905,.155,.022,hat,seg=28,ms=6); cyl(.10,.42,.90,.16,.012,hat,seg=28); cyl(.10,.42,.965,.092,.12,hat,seg=20,r2=.080); cyl(.10,.42,.925,.095,.025,blk,seg=20)
        box(.40,-.42,1.73,.16,.50,.02,seat,.006,ry=-.35); box(.36,-.38,1.728,.10,.12,.003,paper,0,ry=-.35)
        beam((.66,-.30,1.10),(.62,-.30,1.03),.008,chrome,round_=True); torus(.61,-.30,1.01,.018,.003,chrome,rx=1.2,seg=14,ms=5)
        # bed load: jerry cans, spare, shovel, jack, and what is left of the tarp
        for k in range(4):
            x,y=-.72,-.50+k*.21; box(x,y,1.06,.34,.165,.46,od,.035,seg=3); box(x-.09,y,1.31,.06,.05,.06,od,.01)
            for q in (-.03,0,.03): beam((x-.02,y+q*1.7,1.325),(x+.12,y+q*1.7,1.325),.014,od,round_=True)
            for sg in (-1,1): beam((x-.11,y+sg*.084,.90),(x+.11,y+sg*.084,1.20),.012,od); beam((x+.11,y+sg*.084,.90),(x-.11,y+sg*.084,1.20),.012,od)
        o=tyre(0,0,0,.40,.25,0,'#a0522d'); o.rotation_euler=(math.pi/2,0,0); o.location=(-2.05,.28,.98)
        beam((-1.1,.70,.90),(-2.55,.62,.90),.032,wood,round_=True); box(-1.0,.70,.88,.28,.22,.02,oldr,.01); box(-1.35,.35,.90,.30,.16,.12,oldr,.01)
        import mathutils
        n=26; v=[];f=[]
        for i in range(n+1):
            for j in range(n+1):
                u,w=i/n,j/n; x=-1.02-1.65*u; y=-.86+1.45*w; z=.90+.22*mathutils.noise.noise(Vector((x*2.1,y*2.4,3)))+.07*mathutils.noise.noise(Vector((x*7,y*7,1)))+.10*max(0,1-abs(x+1.6))*(1-abs(y)) + (.30*math.exp(-((x+2.05)**2+(y-.28)**2)*5))*0
                v.append((x,y,z))
        rr=random.Random(4)
        for i in range(n):
            for j in range(n):
                e=mathutils.noise.noise(Vector((i*.23,j*.23,9)))
                if e>-.12 and not (i<2 and rr.random()<.4): f.append((i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1))
        o=poly(v,f,tarp); 
        for q in o.data.polygons: q.use_smooth=True
    for x,y in ((ax,-.86),(bx,-.86),(ax,.86),(bx,.86)):
        o=tyre(x,y,.39,.40,.25,(.42 if x>0 else .12) if wreck else .03,('#a0522d' if wreck else '#8d8f90'),rz=(0 if y<0 else math.pi)+(.10 if x>0 else 0)); 
        o.location.z=(.232 if x>0 else .352) if wreck else .388
    for x in (ax,bx): cyl(x,0,.38,.05,1.6,blk,rx=math.pi/2)
    for sg in (-1,1): box(-.1,sg*.42,.50,5.0,.07,.14,blk,0)
    box(0,0,.60,3.2,.9,.10,blk,0)
def glass(name,wreck):
    q=[]; T=1.86
    if not wreck: q.append(poly([(1.0,-.86,1.28),(1.0,.86,1.28),(.47,.72,T-.07),(.47,-.72,T-.07)],[(0,1,2,3)],blk))
    q.append(poly([(-.225,-.80,1.28),(-.225,.80,1.28),(-.27,.70,T-.08),(-.27,-.70,T-.08)],[(0,1,2,3)],blk))
    for sg in ((1,) if wreck else (-1,1)): q.append(poly([(.95,sg*.90,1.27),(-.15,sg*.90,1.27),(-.20,sg*.745,T-.07),(.48,sg*.745,T-.07)],[(0,1,2,3)],blk))
    return join(name,q)
pickup(old,True); G={'truck':join('truck')}; b=set(objs()); G['truck_glass']=glass('truck_glass',True)
b=set(objs()); pickup(whit,False); G['white']=join('white',list(set(objs())-b)); G['white_glass']=glass('white_glass',False)
if P:
    daylight(); box(0,0,-.05,60,30,.1,mat('gnd','#b59f85',.95,kind='noise',scale=2,col2='#9b866d'))
    for n in ('white','white_glass'): G[n].location=(0,7,0)
    shot('truck',(4.8,-5.6,1.8),(-.2,0,.8),32); shot('truck2',(-4.6,-4.2,2.4),(-.6,0,.9),32); shot('truck3',(.9,-2.2,1.6),(-.2,.1,1.0),24); shot('white',(6,1.4,1.7),(0,7,.8),34)
else: finish('rv-truck',G,{'truck':1280,'white':640})
