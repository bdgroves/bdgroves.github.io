from lib import *
import sys
PREVIEW='p' in sys.argv
s=reset()
green=mat('green','#a9b89a',.6,kind='noise',scale=3,col2='#93a487'); cream=mat('cream','#e6dcc3',.5,kind='noise',scale=4,col2='#d3c6a6')
floor=mat('floor','#a87a50',.45,kind='woody',scale=1.6,col2='#7a5434',bump=.15); ceil=mat('ceil','#c39a68',.6,kind='wood',scale=1.5,col2='#a37a4b')
pine=mat('pine','#b98350',.5,kind='wood',scale=2,col2='#8d5d34'); piney=mat('piney','#b98350',.5,kind='woody',scale=2,col2='#8d5d34'); dark=mat('dark','#57381f',.5,kind='woodz',scale=2,col2='#3d2614')
iron=mat('iron','#2a2a2c',.45,.7,kind='noise',scale=9,col2='#1c1b1b'); steel=mat('steel','#9a9c9b',.35,.9); wool=mat('wool','#4b5a3b',.95,kind='noise',scale=60,col2='#3b482e'); stripe=mat('stripe','#a33b2a',.95)
sheet=mat('sheet','#ddd6c6',.9); paper=mat('paper','#efe6cd',.9); ink=mat('ink','#39424e',.9); rgreen=mat('radio','#5b6656',.5,.3,kind='noise',scale=8,col2='#49543f'); black=mat('black','#161616',.6); red=mat('red','#a5322a',.4); brassd=mat('brassd','#b98f45',.3,.9)
glass=mat('glassy','#cfe0d8',.1); enamel=mat('enamel','#30506b',.3); canvas=mat('canvas','#75704f',.95,kind='noise',scale=30,col2='#605b3f'); lampg=mat('lampg','#ffe2a8',.3)
H=2.13 # half width: 14 ft cab
SILL,HEAD,TOP=.92,2.12,2.34
# floor boards / ceiling boards
for i in range(27):
    w=2*H/27; x=-H+w*(i+.5); box(x,0,-.02,w-.006,2*H,.04,floor,.002)
for i in range(30):
    w=2*H/30; y=-H+w*(i+.5); box(0,y,TOP+.02,2*H,w-.008,.03,ceil,.003)
for y in (-.7,.7): box(0,y,TOP-.05,2*H,.09,.13,pine,.006)
# walls: beadboard under windows, posts, muntins
for side in range(4):
    a=side*math.pi/2; c,sn=math.cos(a),math.sin(a)
    def P(u,v): return (c*u-sn*v, sn*u+c*v)       # v = outward (north for side 0)
    n=36
    if True:
        for i in range(n):
            w=2*H/n; u=-H+w*(i+.5)
            if side==2 and .75<u<1.55: continue       # the door, south wall
            x,y=P(u,H); box(x,y,SILL/2,w-.005,.03,SILL,green,.004,rz=a)
    x,y=P(0,H-.02); 
    if side!=2: box(x,y,SILL+.015,2*H,.13,.035,cream,.006,rz=a); box(x,y,.06,2*H,.05,.12,cream,.004,rz=a)
    else:
        x,y=P(-.7,H-.02); box(x,y,SILL+.015,2*H-1.45,.13,.035,cream,.006,rz=a); box(x,y,.06,2*H-1.45,.05,.12,cream,.004,rz=a)
        for du in (.72,1.58): x,y=P(du,H); box(x,y,1.06,.07,.09,2.12,cream,.005,rz=a)
        for zc in (.18,.6): x,y=P(1.15,H); box(x,y,zc+.08,.78,.04,.36,cream,.012,rz=a)
        x,y=P(.86,H-.05); sph(x,y,1.02,.03,brassd)
    x,y=P(0,H); box(x,y,(HEAD+TOP)/2+.02,2*H,.09,TOP-HEAD+.04,cream,.004,rz=a)
    for k in range(4):                                  # main posts
        u=-H+2*H*k/3
        if 0<k<3: x,y=P(u,H); box(x,y,(SILL+HEAD)/2,.055,.08,HEAD-SILL,cream,.004,rz=a)
    for k in range(3):                                   # muntins, thin
        u0=-H+2*H*k/3; um=u0+H/3
        x,y=P(um,H); box(x,y,(SILL+HEAD)/2,.016,.03,HEAD-SILL,cream,.002,rz=a); box(x,y,1.62,2*H/3,.03,.016,cream,.002,rz=a)
    x,y=P(H,H); box(x,y,TOP/2,.13,.13,TOP,cream,.006)
# cot, along the east wall south end
box(1.62,-.95,.42,.82,1.95,.05,pine,.006)
for dx in (-.37,.37):
    for dy in (-.93,.93): box(1.62+dx,-.95+dy,.24,.05,.05,.48 if dy<0 else .5,pine,.004)
box(1.62,-.95,.53,.80,1.9,.17,sheet,.05,seg=3); box(1.62,-.80,.56,.86,1.58,.17,wool,.05,seg=3)
for yy in (-.12,-.22): box(1.62,yy,.58,.868,.05,.172,stripe,.05,seg=3)
box(1.62,-1.68,.68,.56,.34,.13,sheet,.055,seg=3)
# table along the west wall with the radio
box(-1.72,.55,.76,.72,1.75,.04,piney,.008,seg=2)
for dx in (-.3,.3):
    for dy in (-.8,.8): box(-1.72+dx,.55+dy,.37,.06,.06,.74,dark,.004)
box(-1.72,.55,.66,.66,1.65,.1,dark,.004)
rx,ry=-1.86,1.06
box(rx,ry,.95,.36,.52,.32,rgreen,.02,seg=2)
for k,(dy,dz) in enumerate(((-.16,.05),(-.16,-.08),(.02,-.08))): cyl(rx+.19,ry+dy,.95+dz,.028,.03,black,ry=math.pi/2)
box(rx+.182,ry+.12,.98,.006,.18,.17,black,.004)
for k in range(7): box(rx+.187,ry+.12,.91+k*.022,.006,.17,.006,rgreen,0)
box(rx+.182,ry-.0,1.03,.006,.1,.05,lampg,.002)
cyl(rx+.3,ry+.32,.83,.03,.1,black,rx=.5); 
for k in range(16):
    t=k/15; beam((rx+.2+.1*t,ry+.05+.27*t,.86-.06*math.sin(t*3.1)),(rx+.2+.1*(t+.07),ry+.05+.27*(t+.07),.86-.06*math.sin((t+.07)*3.1)),.01,black,round_=True,seg=6)
# the lightning book, open, pencil
for sgn in (-1,1): box(-1.60,.42+sgn*.115,.795,.32,.225,.02,paper,.004,rx=sgn*.05)
for sgn in (-1,1):
    for k in range(9): box(-1.73+k*.03,.42+sgn*.115,.8065+.001,.002,.17,.001,ink,0,rx=sgn*.05)
beam((-1.45,.36,.812),(-1.38,.52,.812),.008,mat('pencil','#d99a2b',.5),round_=True,seg=6)
cyl(-1.55,-.08,.83,.042,.09,enamel); torus(-1.55,-.13,.83,.026,.006,enamel,ry=math.pi/2,seg=16)
# binoculars
for dy in (-.04,.04): cyl(-1.42,.98+dy,.81,.028,.15,black,ry=math.pi/2); cyl(-1.33,.98+dy,.81,.036,.05,black,ry=math.pi/2)
box(-1.42,.98,.82,.05,.07,.02,black,.005)
# kerosene lamp on the table
lx,ly=-1.86,.1
cyl(lx,ly,.82,.07,.07,brassd,bev=.01); cyl(lx,ly,.875,.03,.05,brassd); lampo=cyl(lx,ly,.99,.036,.19,lampg,r2=.024); sph(lx,ly,.95,.045,lampg)
# stove in the NE corner
sx,sy=1.72,1.66
box(sx,sy,.03,.8,.8,.04,mat('brick','#8a4c3a',.9,kind='noise',scale=12,col2='#6d3a2b'),.004)
box(sx,sy,.50,.46,.52,.48,iron,.02,seg=2); box(sx,sy,.76,.52,.58,.03,iron,.008)
for dx in (-.17,.17):
    for dy in (-.2,.2): box(sx+dx,sy+dy,.15,.05,.05,.24,iron,.01)
box(sx-.235,sy,.5,.02,.28,.26,iron,.01); cyl(sx-.26,sy+.1,.5,.01,.08,steel,ry=math.pi/2)
cyl(sx+.08,sy,1.5,.065,1.66,iron); torus(sx+.08,sy,2.28,.09,.012,steel)
cyl(sx-.1,sy-.1,.86,.075,.15,enamel,r2=.06); cyl(sx-.1,sy-.1,.95,.02,.03,black); beam((sx-.17,sy-.1,.86),(sx-.24,sy-.1,.92),.018,enamel,round_=True)
# lightning stool: glass insulator feet
qx,qy=.62,-.72
box(qx,qy,.44,.34,.34,.035,pine,.012,seg=2)
for dx in (-.12,.12):
    for dy in (-.12,.12): beam((qx+dx,qy+dy,.43),(qx+dx*1.25,qy+dy*1.25,.08),.035,pine); cyl(qx+dx*1.27,qy+dy*1.27,.04,.032,.08,glass,r2=.022)
# shelf & supplies along the south wall, duffel, water, calendar, mop
box(-1.0,-1.93,.45,1.5,.3,.03,pine,.004); box(-1.0,-1.93,.05,1.5,.3,.03,pine,.004)
for x in (-1.74,-1.0,-.26): box(x,-1.93,.26,.03,.3,.5,pine,.004)
cols=['#7a2f24','#2f4a5e','#5d6b3b','#8a6b2f','#444','#6e5a44']
xx=-1.66
for k in range(17):
    w=R.uniform(.022,.05); h=R.uniform(.17,.24); hexc=cols[k%6]; hexc=hexc if len(hexc)==7 else '#444444'
    box(xx+w/2,-1.93,.065+h/2,w-.003,.17,h,mat('bk'+str(k%6),hexc,.8),.003); xx+=w
for k,(x,cn) in enumerate(((-.85,'#b23b2b'),(-.73,'#d8c9a0'),(-.61,'#3f6a4a'),(-.85,'#d8c9a0'))): cyl(x,-1.9-.1*(k==3),.14,.05,.13,mat('can'+cn,cn,.4))
for x in (-1.5,-1.15): box(x,-1.92,.62,.26,.2,.32,canvas,.03,seg=2); cyl(x+.06,-1.92,.80,.025,.05,black)
loft([[(-.62+.16*math.cos(t),-1.45+u,.17+.15*math.sin(t)) if abs(u)<.33 else (-.62+.1*math.cos(t),-1.45+u,.16+.09*math.sin(t)) for t in [k*math.tau/14 for k in range(14)]] for u in (-.4,-.3,-.1,.1,.3,.4)],canvas)
box(-.05,-2.10,1.27-.62,.26,.01,.36,paper,0); box(-.05,-2.092,.74,.26,.01,.12,mat('calpic','#4f7a8c',.8,kind='noise',scale=9,col2='#d9a45a'),0)
for i in range(6):
    for j in range(4): box(-.155+i*.042,-2.093,.49+j*.045,.034,.004,.036,mat('calg','#cfc4a6',.9),0)
# coat on a hook by the door, broom, lantern hook, plumb string
box(.55,-2.05,1.35,.03,.05,.03,brassd,.004); beam((.42,-2.02,.02),(.46,-2.07,1.35),.025,pine,round_=True); box(.42,-2.0,.12,.24,.05,.2,mat('straw','#c9a85a',.95,kind='woodz',scale=9,col2='#97793a'),.01)
beam((0,2.06,2.1),(0,2.06,1.02),.004,paper,round_=True,seg=5); cyl(0,2.06,1.0,.012,.05,brassd,r2=.002,rx=math.pi)
for side in range(4):
    a=side*math.pi/2; c,sn=math.cos(a),math.sin(a)
    if side!=2: box(-sn*(H+.03),c*(H+.03),SILL/2,2*H+.1,.02,SILL+.02,green,0,rz=a)
    else:
        box(.7*-1,-(H+.03),SILL/2,2*H-1.35,.02,SILL+.02,green,0); box(1.85,-(H+.03),SILL/2,.6,.02,SILL+.02,green,0); box(1.15,-(H+.02),.46,.84,.02,.92,cream,0)
box(0,0,-.05,2*H+.1,2*H+.1,.01,dark,0); box(0,0,TOP+.045,2*H+.1,2*H+.1,.01,pine,0)
cab=join('cab')
# ---- the Osborne, on its cabinet: baked separately at higher density ----
before=set(objs())
mapm=mat('mapm','#e9dfc0',.8); nt=mapm.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
tc=nt.nodes.new('ShaderNodeTexCoord'); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=5; no.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Object'],no.inputs['Vector'])
mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=26; fr=nt.nodes.new('ShaderNodeMath'); fr.operation='FRACT'; nt.links.new(no.outputs[0],mu.inputs[0]); nt.links.new(mu.outputs[0],fr.inputs[0])
rp=nt.nodes.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e[0].position=0; e[0].color=(.33,.17,.07,1); e[1].position=.16; e[1].color=(.80,.72,.50,1); nt.links.new(fr.outputs[0],rp.inputs[0])
gr=nt.nodes.new('ShaderNodeValToRGB'); g=gr.color_ramp.elements; g[0].position=.42; g[0].color=(.50,.68,.38,1); g[1].position=.55; g[1].color=(1,1,1,1); nt.links.new(no.outputs[0],gr.inputs[0])
mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(rp.outputs[0],mx.inputs[6]); nt.links.new(gr.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],b.inputs['Base Color'])
brass=mat('brass','#c79a4a',.28,.85,kind='noise',scale=14,col2='#a87c36'); Z=1.0
box(0,0,.46,.62,.62,.92,green,.008); box(0,0,.93,.72,.72,.035,pine,.01,seg=2)
for k in (0,1): box(-.315,-.15+.3*k,.45,.02,.27,.74,cream,.008); sph(-.335,-.03+.06*k,.5,.014,brassd)
for k in range(4): a=k*math.pi/2+.785; cyl(.31*math.cos(a),.31*math.sin(a),.965,.014,.05,steel)
cyl(0,0,Z,.335,.03,iron,seg=72,bev=.004); cyl(0,0,Z+.017,.262,.004,mapm,seg=72,smooth=False); torus(0,0,Z+.02,.264,.004,brass,seg=72)
for d in range(0,360):
    a=math.radians(90-d); L=.022 if d%10==0 else .015 if d%5==0 else .009; r=.325-L/2
    o=box(r*math.cos(a),r*math.sin(a),Z+.0162,L,.0012 if d%10 else .0022,.0012,paper,0,rz=a)
base=join('osborne',list(set(objs())-before))
before=set(objs())
# rotating sight assembly, pointing north (+y)
ring=torus(0,0,Z+.032,.285,.011,brass,seg=80,ms=10); ring.scale=(1,1,.6)
box(0,.285,Z+.05,.13,.03,.02,brass,.004); box(0,-.285,Z+.05,.13,.03,.02,brass,.004)
for sx_ in (-1,1): box(sx_*.042,.285,Z+.14,.012,.014,.17,brass,.003)
box(0,.285,Z+.227,.096,.014,.012,brass,.003); box(0,.285,Z+.14,.0022,.002,.17,black,0)
box(0,-.285,Z+.13,.05,.012,.15,brass,.004); box(0,-.279,Z+.13,.006,.004,.12,black,0); cyl(0,-.30,Z+.16,.022,.02,brass,rx=math.pi/2); cyl(0,-.312,Z+.16,.006,.004,black,rx=math.pi/2)
box(0,0,Z+.036,.016,.55,.003,steel,0)
box(.0,.335,Z+.03,.10,.03,.012,brass,.002)
for k in range(-6,7): box(k*.007,.338,Z+.0365,.001,.018,.001,black,0)
for sg in (-1,1): cyl(sg*.30,0,Z+.05,.018,.03,black)
sight=join('sight',list(set(objs())-before))
for o in (cab,base,sight): unwrap(o,.001 if o is cab else .002)
def day():
    next(n for n in lampg.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Emission Strength'].default_value=0
    clear_lights(); world('#8fb4dc','#f0dcc0',1.0); sun(248,38,5.5,(1,.86,.66))
def night():
    b=next(n for n in lampg.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value=(1,.55,.2,1); b.inputs['Emission Strength'].default_value=5
    clear_lights(); world('#1b2a44','#263654',.8); point(lx+.02,ly,1.16,34,(1,.56,.24),.04); point(lx+.16,ly,.98,14,(1,.56,.24),.04); sun(160,50,.05,(.6,.75,1))
if PREVIEW:
    night(); shot('cab_night',(1.3,-1.6,1.6),(-1.2,.8,1.05),18)
else:
    o_l=lampo
    for nm,o,sz in (('cab',cab,2048),('osborne',base,1024),('sight',sight,512)):
        day(); bake(o,nm+'_day',sz,24)
        night(); bake(o,nm+'_night',sz,36,1.15)
    export('lookout',[cab,base,sight])
