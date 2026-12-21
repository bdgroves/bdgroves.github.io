from vlib import *
P='p' in sys.argv; reset()
org=mat('org','#c4571c',.35,kind='noise',scale=2.2,col2='#a84614'); blk=mat('blk','#1d1c1a',.7,kind='noise',scale=6,col2='#2b2825'); seat=mat('seat','#4a4034',.9,kind='noise',scale=9,col2='#38302a'); chrome=mat('chr','#b9b6ae',.3,.6); eng=mat('eng','#5d5a55',.7,.3,kind='noise',scale=14,col2='#34322f'); dust=mat('dust','#a98f70',.95,kind='noise',scale=3,col2='#8a7155'); lamp=mat('lamp','#e9e4d2',.2); red=mat('red','#8e1a12',.3); amb=mat('amb','#d07a1a',.3); jug=mat('jug','#c7d3d6',.4,kind='noise',scale=3,col2='#a9bbc2'); jblue=mat('jb','#2f5f95',.5); wood=mat('wd','#7b6549',.8); cool=mat('cool','#d8d5cc',.5); coolr=mat('coolr','#7d2620',.5)
def jeep():
    # front is -x... facing west would hide the engine: front points +x
    ax,bx,wr,az=1.20,-1.18,.52,.40
    low=[(-1.72,.50),*arc(bx,az+.02,wr,170,10,12),*[(-.60,.46),(.62,.46)],*arc(ax,az+.02,wr,170,60,8),(1.42,.98),(.78,1.02),(.74,1.10),(.52,1.10),(.50,.98),(.30,.80),(-.02,.72),(-.42,.80),(-.55,1.02),(-1.72,1.08)]
    for sg in (-1,1): prof(low,sg*.76-.03,sg*.76+.03,org,.012)
    for sg in (-1,1):                                                      # half doors, shut
        prof([(.495,1.075),(.495,.965),(.31,.785),(-.02,.705),(-.42,.785),(-.552,1.0),(-.552,1.075)],sg*.775-.028,sg*.775+.028,org,.012); box(-.03,sg*.775,1.085,1.06,.075,.035,blk,.012); box(-.44,sg*.812,.985,.13,.02,.035,chrome,.006); 
        for z in (.99,): box(.47,sg*.812,z,.10,.02,.05,blk,.004)
    box(-.35,0,.47,2.5,1.50,.05,blk,.01); box(-1.70,0,.80,.05,1.52,.56,org,.012); box(.72,0,.80,.06,1.50,.60,org,.01)       # floor, tailgate, firewall
    for sg in (-1,1): box(bx,sg*.60,.76,1.06,.30,.05,org,.01); box(bx,sg*.62,.62,.98,.26,.24,blk,.01)
    # nose and fenders
    for sg in (-1,1):
        box(1.30,sg*.49,.86,1.12,.03,.30,org,.01); 
        f=[(1.90,.74),(1.86,.98),(1.62,1.03),(.80,1.03),(.66,.80),(.62,.58),(.68,.58),(.73,.78),(.84,.98),(1.60,.98),(1.80,.94),(1.85,.72)]; prof(f,sg*.52,sg*.86,blk,.012)
        g=[(-.62,.62),(-.70,.86),(-.86,1.0),(-1.50,1.0),(-1.68,.86),(-1.74,.62),(-1.69,.62),(-1.63,.84),(-1.48,.95),(-.88,.95),(-.75,.84),(-.67,.62)]; prof(g,sg*.76,sg*.88,blk,.008)
    box(1.88,0,.80,.06,1.02,.56,org,.03,seg=3)
    for k in range(5): box(1.915,0,.66+k*.072,.02,.50,.036,blk,.006)
    for sg in (-1,1): cyl(1.91,sg*.38,.84,.105,.05,chrome,ry=math.pi/2,seg=28); cyl(1.93,sg*.38,.84,.090,.04,lamp,ry=math.pi/2,seg=28,r2=.075); cyl(1.92,sg*.38,.66,.035,.03,amb,ry=math.pi/2)
    box(2.02,0,.50,.12,1.56,.14,blk,.02); box(1.92,-.35,.50,.2,.06,.10,blk,.005); box(1.92,.35,.50,.2,.06,.10,blk,.005); box(-1.82,0,.52,.10,1.50,.12,blk,.02)
    for sg in (-1,1): torus(2.09,sg*.45,.50,.045,.014,red,ry=0,rx=math.pi/2,seg=16,ms=6)
    # engine bay
    box(1.25,0,.74,.62,.30,.34,eng,.03); box(1.22,.0,.95,.50,.18,.08,eng,.02); cyl(1.22,0,1.03,.15,.09,blk,seg=28); cyl(1.22,0,1.09,.03,.03,chrome); box(1.72,0,.80,.05,.66,.42,eng,.005); cyl(1.62,0,.78,.17,.03,blk,ry=math.pi/2,seg=24)
    for a,b in (((1.68,-.18,.98),(1.45,-.14,.94)),((1.45,-.14,.94),(1.38,-.02,.92)),((1.70,.2,.62),(1.42,.17,.60))): beam(a,b,.045,blk,round_=True)
    for z,y,r in ((.62,0,.09),(.86,-.13,.05),(.82,.14,.06)): cyl(1.585,y,z,r,.04,chrome,ry=math.pi/2)
    beam((1.60,-.04,.53),(1.60,.10,.40),.012,blk,.03); box(1.02,.36,.86,.24,.17,.19,blk,.01); 
    for y in (.31,.41): cyl(1.02,y,.965,.012,.03,red)
    beam((1.02,.31,.97),(1.2,.1,.98),.014,red,round_=True); box(1.05,-.36,.86,.20,.14,.20,cool,.02); cyl(.86,-.3,.98,.05,.10,blk)
    for k in range(4): beam((1.05+k*.10,.10,.93),(1.05+k*.10,.24,.80),.012,red,round_=True)
    # hood, up on its rod
    hd=prof([(0,0),(1.10,0),(1.16,-.03),(1.16,-.05),(0,-.03)],-.56,.56,org,.012); hd.rotation_euler=(0,math.radians(-62),0); hd.location=(.76,0,1.09); beam((1.55,.42,.98),(1.24,.42,1.72),.012,chrome,round_=True)
    # cowl, folded-back windscreen frame, dash
    box(.60,0,1.03,.30,1.50,.10,org,.02); 
    A=[(.58,-.72,1.08),(.58,.72,1.08),(.34,.68,1.62),(.34,-.68,1.62)]
    for i in range(4): beam(A[i],A[(i+1)%4],.05,org,.04)
    box(.36,0,1.63,.06,1.40,.05,org,.01); beam((.55,-.35,1.10),(.45,-.1,1.32),.012,blk,round_=True); beam((.55,.3,1.10),(.45,.5,1.32),.012,blk,round_=True)
    box(.42,0,.98,.16,1.40,.18,blk,.02); 
    for y in (.36,.24): cyl(.33,y,1.0,.05,.02,cool,ry=math.pi/2)
    torus(.16,.36,1.06,.19,.016,blk,ry=math.radians(62),seg=28); beam((.42,.36,.95),(.17,.36,1.06),.04,blk,round_=True); beam((.10,.36,1.21),(.22,.36,.90),.022,blk); 
    beam((.10,.0,.5),(.16,.02,.92),.022,blk,round_=True); sph(.16,.02,.94,.032,blk)
    for y in (.36,-.36): box(-.30,y,.70,.50,.48,.16,seat,.05,seg=3); o=box(-.60,y,1.02,.14,.46,.58,seat,.05,seg=3,ry=-.18); box(-.72,y,1.37,.10,.26,.16,seat,.04,seg=2,ry=-.18)
    box(-1.02,0,.76,.36,.86,.14,seat,.04,seg=2); box(-1.22,0,1.0,.12,.86,.42,seat,.04,seg=2,ry=-.12)
    # cage and a rolled canvas top
    for sg in (-1,1):
        beam((-.62,sg*.66,.78),(-.62,sg*.62,1.66),.055,blk,round_=True); beam((-.62,sg*.62,1.66),(.34,sg*.62,1.64),.05,blk,round_=True); beam((-.62,sg*.62,1.66),(-1.62,sg*.64,1.06),.05,blk,round_=True); sph(-.62,sg*.62,1.66,.03,blk)
    beam((-.62,-.62,1.66),(-.62,.62,1.66),.055,blk,round_=True); cyl(-1.50,0,1.18,.10,1.34,seat,rx=math.pi/2,seg=18); 
    for y in (-.4,0,.4): cyl(-1.50,y,1.18,.105,.03,blk,rx=math.pi/2,seg=18)
    for sg in (-1,1): box(.50,sg*.92,1.16,.05,.16,.22,blk,.03,seg=2); beam((.55,sg*.76,1.05),(.50,sg*.88,1.12),.02,blk,round_=True); box(.473,sg*.92,1.16,.006,.13,.18,chrome,.0)
    for sg in (-1,1): box(-1.735,sg*.62,.78,.03,.11,.16,red,.01)
    beam((.62,-.70,1.08),(.50,-.74,2.15),.008,blk,round_=True)
    tyre(-1.90,.16,.98,.39,.24).rotation_euler=(0,0,-math.pi/2)
    for x,y,r in ((ax,-.70,0),(bx,-.70,0),(ax,.70,math.pi),(bx,.70,math.pi)): tyre(x,y,.39,.39,.25,rz=r+(.12 if x>0 else 0))
    for x in (ax,bx): cyl(x,0,.38,.05,1.3,blk,rx=math.pi/2); sph(x,.12,.38,.13,blk)
    box(0,0,.40,2.9,.10,.09,blk,0); 
    for sg in (-1,1): box(0,sg*.36,.44,3.4,.07,.10,blk,0)
    # skirts of dust
    # the camp beside it: cooler, water, tool roll
    box(-2.75,-.55,.20,.62,.38,.36,cool,.03,seg=2); box(-2.75,-.55,.42,.64,.40,.07,coolr,.02,seg=2)
    for x,y,r in ((-2.72,.12,.2),(-2.42,.30,-.3),(-2.95,.42,.8)): box(x,y,.17,.24,.24,.34,jug if r!=.8 else jblue,.045,seg=3,rz=r); cyl(x+.05,y,.37,.035,.05,jblue)
    box(2.72,-.70,.02,.62,.40,.02,seat,.008,rz=.3); 
    for k in range(6): beam((2.50+k*.08,-.80+k*.02,.04),(2.46+k*.08,-.62+k*.02,.04),.016+.004*(k%3),chrome,round_=True)
    box(2.30,-1.12,.10,.42,.20,.20,red,.015); beam((2.12,-1.12,.23),(2.48,-1.12,.23),.02,blk,round_=True)
jeep(); G={'jeep':join('jeep')}
gl=[poly([(.585,-.68,1.11),(.585,.68,1.11),(.35,.645,1.60),(.35,-.645,1.60)],[(0,1,2,3)],blk)]; G['jeep_glass']=join('jeep_glass',gl)
if P: daylight(); box(0,0,-.05,30,30,.1,mat('gnd','#b59f85',.95,kind='noise',scale=2,col2='#9b866d')); shot('jeep',(5.2,-4.6,1.7),(-.1,0,.75),34); shot('jeep2',(-5.6,-3.4,1.6),(-.4,0,.7),34)
else: finish('rv-jeep',G,{'jeep':1536})
