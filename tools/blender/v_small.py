from vlib import *
from mathutils import noise
import importlib.util
P='p' in sys.argv; W=[a for a in sys.argv if a in ('cairn','dig','bits','signs','life','plane')]; reset()
src=open('v_out.py').read(); exec(src[src.index('_T={}'):src.index('from lib import _fin')])
stone=[mat('st%d'%i,c,.95,kind='noise',scale=6,col2=d) for i,(c,d) in enumerate((('#a08a72','#7c6a57'),('#8d7a67','#6b5c4d'),('#b29c84','#8d7a66'),('#7f7368','#5d544b')))]
dk=mat('dk','#191714',.95); brown=mat('brn','#5b4a37',.7,kind='noise',scale=6,col2='#46392a'); paper=mat('pap','#e4dcc6',.95,kind='noise',scale=4,col2='#d2c7ab'); ink=mat('ink','#3b3a44',.9); steel=mat('steel','#7f8486',.5,.5,kind='noise',scale=6,col2='#5b5f60'); rst=mat('rst','#8b5a3a',.95,kind='noise',scale=5,col2='#5a3825'); grey=mat('gry','#8f8475',.95,kind='woodz',scale=1.6,col2='#5f5548'); cond=mat('cond','#8b9093',.6); wht=mat('wht','#dedbd0',.6,kind='noise',scale=3,col2='#c6c1b2'); silt=mat('silt','#c3b096',.98,kind='noise',scale=3,col2='#a8957c'); bone=mat('bone','#d8cdb8',.9,kind='noise',scale=6,col2='#b9ab92'); hide=mat('hide','#8a6a4a',.95,kind='noise',scale=4,col2='#5e4631'); yel=mat('yel','#d9a32b',.6); org=mat('orgs','#c8501e',.6,kind='noise',scale=2,col2='#b4552a'); foil=mat('foil','#c9ccd0',.2,.7,kind='noise',scale=6,col2='#9a9ea4'); bag=mat('bag','#17171a',.35); jug=mat('jug','#dbe3e2',.4,kind='noise',scale=3,col2='#c2cdcc'); cap=mat('cap','#3c6fae',.5); alu=mat('alu','#bfc2c2',.4,.4); grn=mat('grn','#4d6a34',.6); feath=mat('fea','#15161a',.4); 
G={}; S={}
def grp(n,fn,*a): b=set(objs()); fn(*a); G[n]=join(n,list(set(objs())-b))
def cairn():
    rr=random.Random(4); z=0
    for lay,(n,r,h) in enumerate(((9,.52,.26),(8,.42,.22),(6,.32,.20),(5,.22,.18),(3,.12,.16),(1,0,.17))):
        for k in range(n): a=k*math.tau/n+lay*.4; 
        for k in range(n):
            a=k*math.tau/n+lay*.4
            if lay==0 and k in (6,7): continue                                              # the gap where the can lives
            rock(r*math.cos(a),r*math.sin(a),z+h/2,rr.uniform(.28,.42),rr.uniform(.24,.36),h*1.15,rr.choice(stone),rr.uniform(0,99),a+rr.uniform(-.4,.4),2)
        z+=h*.86
    for k in range(12): a=rr.uniform(0,6.28); d=rr.uniform(.8,1.8); rock(d*math.cos(a),d*math.sin(a),.03,rr.uniform(.12,.34),rr.uniform(.12,.3),rr.uniform(.08,.2),rr.choice(stone),rr.uniform(0,99),a,2)
def can():     # .30 cal can, open, and what was in it
    box(0,0,.09,.27,.10,.175,brown,.006); box(0,0,.178,.262,.092,.004,dk,0); 
    o=box(0,.055+.085,.20,.275,.012,.17,brown,.004,rx=-.25); box(0,.132,.20,.10,.004,.075,paper,0,rx=-.25); box(.09,.131,.215,.06,.004,.09,wht,0,rx=-.25)
    for k in range(5): box(.09,.1285-.004*0,.245-k*.014,.045,.002,.0025,ink,0,rx=-.25)
    beam((-.14,-.03,.12),(-.14,.03,.12),.012,brown); box(0,-.054,.115,.05,.008,.05,brown,.003); 
    text('.30 CAL',0,-.0515,.055,.026,yel)
    # the logbook lying open
    for sg in (-1,1):
        n=8; v=[]; f=[]
        for i in range(n+1):
            t=i/n; x=sg*(.004+.115*t); z=.022+.020*math.sin(t*2.6)*(1-t*.4)
            v+= [(x+.02,-.36,z),(x+.02,-.18,z)]
        f=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]; o=poly(v,f,paper); 
        for q in range(11):
            y=-.19-q*.0145; 
            if (q+sg)%5!=3:
                for w in range(6):
                    x0=.02+sg*(.012+.0165*w); L=R.uniform(.006,.013); t=(abs(x0-.02)-.004)/.115; z=.0235+.020*math.sin(t*2.6)*(1-t*.4); box(x0+sg*L/2,y,z,L,.0018,.0008,ink,0,rz=R.uniform(-.05,.05))
    box(.02,-.27,.010,.25,.195,.018,brown,.002)
    beam((.20,-.33,.010),(.245,-.24,.010),.0075,yel,round_=True,seg=6); beam((.20,-.33,.010),(.196,-.338,.010),.004,dk,round_=True)
    for k in range(4): x,y,r=((-.20,-.20,.3),(-.215,-.225,.5),(-.19,-.245,.2),(-.225,-.262,.9))[k]; o=cyl(0,0,0,.007,.05,grn if k%2 else dk,seg=12); o.rotation_euler=(math.pi/2,0,r); o.location=(x,y,.008); o=cyl(0,0,0,.0072,.014,yel,seg=12); o.rotation_euler=(math.pi/2,0,r); o.location=(x-.018*math.sin(r),y+.018*math.cos(r),.008)
    # an army man and a quarter
    cyl(-.10,-.32,.004,.024,.006,grn,seg=18); beam((-.108,-.32,.006),(-.102,-.32,.030),.007,grn); beam((-.092,-.32,.006),(-.098,-.32,.030),.007,grn); beam((-.10,-.32,.028),(-.10,-.32,.050),.014,grn,.009); sph(-.10,-.32,.056,.0062,grn,seg=10); sph(-.10,-.32,.0585,.0078,grn,(1,1,.6),seg=10); beam((-.094,-.324,.046),(-.076,-.336,.043),.0045,grn); beam((-.112,-.330,.040),(-.066,-.340,.046),.004,grn); cyl(-.145,-.285,.002,.012,.003,steel,seg=24)
def lid():     # the hatch, open, and the shaft below
    box(0,0,-.03,1.36,1.36,.06,steel,.01); 
    b=G  # placeholder
def shaft():
    s=.50; D_=6.5
    for sg in (-1,1): box(sg*(s+.05),0,-D_/2,.10,2*s+.2,D_,cond,0); box(0,sg*(s+.05),-D_/2,2*s+.2,.10,D_,cond,0)
    for a,b,c,d in ((0,s+.10,1.36,.18),(0,-s-.10,1.36,.18),(s+.10,0,.18,1.0),(-s-.10,0,.18,1.0)): box(a,b,.005,c,d,.05,steel,.006)
    for k in range(24): z=-.18-k*.28; beam((-.20,s-.10,z),(.20,s-.10,z),.026,steel,round_=True,seg=8); beam((-.20,s-.10,z),(-.20,s,z),.022,steel); beam((.20,s-.10,z),(.20,s,z),.022,steel)
    for z in (-1.6,-3.6,-5.6): torus(0,0,z,.0001,.0001,dk,seg=4,ms=3)
    # plate thrown back on its hinge
    ob=set(objs()); box(0,.56,0,1.12,1.10,.035,steel,.006); 
    for i in range(9):
        for j in range(9):
            if (i+j)%2: box(-.48+i*.12,.10+j*.118,.021,.055,.012,.006,steel,0,rz=.78)
            else: box(-.48+i*.12,.10+j*.118,.021,.055,.012,.006,steel,0,rz=-.78)
    box(0,.98,.004,.20,.09,.05,dk,.004); beam((-.07,.98,.022),(.07,.98,.022),.014,steel,round_=True)
    for x in (-.4,0,.4): beam((x-.06,.0,0),(x+.06,.0,0),.04,rst,round_=True)
    for a,b,c in (((-.52,.05,-.03),(-.52,1.08,-.03),.03),((.52,.05,-.03),(.52,1.08,-.03),.03),((-.52,.55,-.03),(.52,.55,-.03),.03)): beam(a,b,c,rst)
    o=join('plate',list(set(objs())-ob)); o.rotation_euler=(math.radians(106),0,0); o.location=(0,.62,.05)
    rr=random.Random(3)                                                                        # silt scraped back
    v=[];n=56;m=5
    for k in range(n+1):
        a=k*math.tau/n; c=1/max(abs(math.cos(a)),abs(math.sin(a)))
        for j in range(m+1): t=j/m; r=.70*c+(t*.75)*(1+.35*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,3)))); v.append((r*math.cos(a),r*math.sin(a),(.012+.10*math.sin(t*math.pi)*(.7+.6*noise.noise(Vector((math.cos(a)*3,math.sin(a)*3,t*2))))) if j<m else -.04))
    o=poly(v,[(k*(m+1)+j,(k+1)*(m+1)+j,(k+1)*(m+1)+j+1,k*(m+1)+j+1) for k in range(n) for j in range(m)],silt); 
    for q in o.data.polygons: q.use_smooth=True
def dig():     # a hole, a run of conduit, a box
    n=40; m=12; v=[]
    for k in range(n+1):
        a=k*math.tau/n
        for j in range(m+1):
            t=j/m; r=.02+1.75*t; z=-.66 if r<.30 else (-.66+.66*min(1,(r-.30)/.34)**.55 if r<.64 else .16*math.sin(min(1,(r-.64)/1.05)*math.pi)*(1+.9*noise.noise(Vector((math.cos(a)*1.7,math.sin(a)*1.7,r*1.5))))-.02*(r>1.6)*3); r*=1+.10*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,5))); v.append((r*1.35*math.cos(a),r*math.sin(a),z+.02*noise.noise(Vector((r*9*math.cos(a),r*9*math.sin(a),1)))))
    o=poly(v,[(k*(m+1)+j,(k+1)*(m+1)+j,(k+1)*(m+1)+j+1,k*(m+1)+j+1) for k in range(n) for j in range(m)],silt)
    for q in o.data.polygons: q.use_smooth=True
    beam((-.95,0,-.56),(.95,0,-.56),.034,cond,round_=True,seg=12); box(.02,0,-.535,.20,.13,.085,cond,.006); box(.02,0,-.490,.205,.135,.010,steel,.003); 
    for sg in (-1,1): cyl(.02+sg*.115,0,-.545,.026,.04,steel,ry=math.pi/2,seg=16)
    for a in (-1,1):
        for b in (-1,1): cyl(.02+a*.085,b*.05,-.484,.006,.006,dk,seg=8)
    cyl(.09,.035,-.44,.008,.10,dk,seg=8); text('K-0044168-19',.01,-.012,-.4845,.022,dk,rx=0); rr=random.Random(2)
    for k in range(18): a=rr.uniform(0,6.28); d=rr.uniform(.8,1.7); rock(d*1.3*math.cos(a),d*math.sin(a),.10,rr.uniform(.05,.17),rr.uniform(.05,.15),rr.uniform(.04,.09),silt,rr.uniform(0,99),a,1)
    beam((-.9,.75,.16),(.55,1.02,.12),.034,grey,round_=True); prof([(0,-.10),(.26,-.09),(.30,0),(.26,.09),(0,.10)],0,.010,rst,.002).matrix_world=Matrix.Translation((.55,1.02,.12))@Matrix.Rotation(.18,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')
def balloon():
    n=54; v=[]
    for i in range(n+1):
        for j in range(n+1):
            x,y=(i/n-.5)*2.7,(j/n-.5)*1.9; r=math.hypot(x/1.35,y/.95); f=lambda k,s:abs(noise.noise(Vector((x*k,y*k,s)))); z=.36*max(0,1-r*r)*(.35+f(1.1,1))+.17*f(2.6,2)*max(0,1.15-r)+.06*f(7,3); v.append((x*(1+.2*noise.noise(Vector((x,y,5)))),y*(1+.25*noise.noise(Vector((y,x,8)))),max(.004,z)))
    f=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n) if math.hypot((i/n-.5)*2,(j/n-.5)*2)<.93+.13*noise.noise(Vector((i*.2,j*.2,2)))]; o=poly(v,f,foil); [setattr(q,'use_smooth',True) for q in o.data.polygons]
def sonde():
    box(0,0,.075,.21,.16,.15,wht,.012,seg=2,rx=.25,rz=.4); box(.02,-.085,.085,.10,.004,.06,paper,0,rx=.25,rz=.4); beam((.05,.05,.12),(.30,.22,.02),.004,dk,round_=True); beam((-.09,0,.1),(-.35,-.22,.01),.003,wht,round_=True); 
    for k in range(5): box(-.25+k*.11,-.22-(k%2)*.13,.008,.05,.035,.012,grn if k%2 else wht,0,rz=k)
    p=[(-.35,-.22,.01),(-.7,-.05,.008),(-1.1,-.3,.008),(-1.5,.1,.008)]
    for a,b in zip(p,p[1:]): beam(a,b,.004,wht,round_=True)
def stash():
    o=rock(0,0,0,1.15,.80,.16,stone[1],7,.2,3); o.rotation_euler=(.62,0,.1); o.location=(0,.32,.36); rock(-.42,.34,.12,.34,.40,.30,stone[0],2,.5,2); rock(.46,.36,.12,.30,.36,.28,stone[3],5,.2,2); rock(-.55,-.30,.07,.22,.18,.15,stone[2],9,.9,2); rock(.62,-.26,.06,.20,.17,.13,stone[0],12,.3,2)
    v=[];n=30
    for i in range(n+1):
        for j in range(n+1): x,y=(i/n-.5)*.92,(j/n-.5)*.62; v.append((x,y-.30,.012+.06*abs(noise.noise(Vector((x*6,y*6,2))))+.04*abs(noise.noise(Vector((x*14,y*14,5))))))
    poly(v,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)],bag)
    for x,y,r in ((-.14,-.36,.2),(.13,-.40,-.25)):
        ob=set(objs()); box(0,0,.12,.15,.15,.20,jug,.03,seg=3); cyl(0,0,.245,.052,.06,jug,r2=.022,seg=18); cyl(0,0,.283,.021,.022,cap,seg=16); torus(0,.055,.225,.030,.009,jug,ry=math.pi/2,seg=14,ms=6); o=join('j',list(set(objs())-ob)); o.rotation_euler=(0,0,r); o.location=(x,y,.03)
def bigtank():
    cyl(0,0,.05,1.30,.60,rst,seg=48); torus(0,0,.35,1.30,.03,rst,seg=48); cyl(0,0,.36,1.28,.03,steel,seg=48); cyl(-.35,-.35,.40,.33,.06,steel,seg=32); beam((-.47,-.35,.45),(-.23,-.35,.45),.025,rst,round_=True); beam((-.47,-.35,.43),(-.47,-.35,.40),.025,rst); beam((-.23,-.35,.43),(-.23,-.35,.40),.025,rst); cyl(.55,.45,.62,.05,.5,rst); torus(.55,.45,.88,.06,.02,rst,rx=math.pi/2,seg=16)
    beam((1.2,.2,.2),(3.6,.9,-.02),.07,rst,round_=True)
def scar():
    for k in range(3): y=-9+k*9; beam((0,y,-.1),(0,y,1.15),.09,yel); box(0,y-.05,.98,.10,.01,.22,wht,0)
    beam((.9,-12,.0),(.75,-3.4,.02),.32,rst,round_=True,seg=18); beam((.75,-3.2,.0),(.65,1.6,.03),.32,rst,round_=True,seg=18); torus(.75,-3.3,.0,.18,.03,steel,rx=math.pi/2,seg=20)
def cow():
    # dried hide over ribs, a clean skull
    n=16; secs=[]
    for i in range(n+1):
        t=i/n; x=-.75+1.35*t; h=.20+.22*math.sin(t*math.pi)**.6; w=.26+.10*math.sin(t*math.pi); rib=.022*(1+math.cos(t*n*2*math.pi*.5))*(.2<t<.92); secs.append([(x+.03*noise.noise(Vector((t*4,k,1))),(w+rib)*math.cos(a),max(.0,.02+(h+rib)*math.sin(a)*(1 if math.sin(a)>0 else .1))) for k in range(18) for a in [k*math.tau/18]])
    loft(secs,hide)
    for i in range(9): x=-.35+i*.105; pts=[(x,-.10-.33*math.sin(u),.03+.44*math.cos(u*.98)) for u in [q*math.pi/2/7 for q in range(8)]]; [beam(a,b,.022,bone,round_=True,seg=6) for a,b in zip(pts,pts[1:])]
    pts=[(-.8+i*.115,.0+.02*math.sin(i),.43-.012*(i-8)**2*.32) for i in range(15)]; [sph(*p,.040,bone,(.8,1,1.3),seg=8) for p in pts]
    for x,y,a in ((-.62,-.35,.3),(-.5,-.5,-.2),(.48,-.42,.5),(.62,-.30,.1)): beam((x,y+.15,.12),(x+.34*math.sin(a),y-.34,.05),.05,bone,round_=True); beam((x+.34*math.sin(a),y-.34,.05),(x+.2*math.sin(a),y-.68,.04),.038,bone,round_=True); box(x+.2*math.sin(a),y-.72,.04,.07,.09,.06,dk,.01)
    loft([[(1.18+x,-.30+w*math.cos(a),.14+h*math.sin(a)-d) for a in [k*math.tau/12 for k in range(12)]] for x,w,h,d in ((0,.10,.09,0),(.10,.125,.10,0),(.22,.10,.085,.01),(.40,.062,.055,.045),(.54,.055,.036,.062))],bone); 
    for sg in (-1,1): beam((1.20,-.30+sg*.10,.19),(1.13,-.30+sg*.25,.23),.045,bone,round_=True); beam((1.13,-.30+sg*.25,.23),(1.17,-.30+sg*.34,.32),.026,bone,round_=True); sph(1.33,-.30+sg*.088,.158,.026,dk,(1.2,.6,1),seg=10); sph(1.74,-.30+sg*.02,.10,.014,dk,seg=8)
def snake():
    secs=[]; N=150; sk=mat('snk','#a58a62',.8,kind='noise',scale=34,col2='#4d3c28'); rat=mat('rat','#c9b48c',.7)
    for i in range(N+1):
        t=i/N; a=t*math.tau*2.7; r=.24-.155*t+.012*math.sin(a*3); z=.030+.085*t+.010*math.sin(a*2.0); rad=.004+.030*math.sin(min(1,t*1.5+.10)*math.pi/2)*(1-.45*max(0,(t-.86)/.14))
        if t>.90: u=(t-.90)/.10; z+=.085*u; r+=.075*u*u
        c=Vector((r*math.cos(a),r*math.sin(a),z)); d=Vector((-math.sin(a),math.cos(a),.1)).normalized(); u_=Vector((math.cos(a),math.sin(a),0)); w_=d.cross(u_); secs.append([tuple(c+(u_*math.cos(b)+w_*math.sin(b))*rad*(1 if math.sin(b)>0 else .8)) for b in [k*math.tau/9 for k in range(9)]])
        e=c; ed=d
    o=loft(secs,sk); o.data.materials.append(mat('blo','#3a2a1c',.8,kind='noise',scale=40,col2='#5a432c'))
    for i in range(N):
        for j in range(9):
            if (i%11) in (1,2,3,4,5) and j in ((1,2,3) if (i%11) in (2,3,4) else (2,)): o.data.polygons[i*9+j].material_index=1
    h=Matrix.Translation(e)@ed.to_track_quat('X','Z').to_matrix().to_4x4(); ob=set(objs()); loft([[(x,w*math.cos(b),hh*math.sin(b)) for b in [k*math.tau/10 for k in range(10)]] for x,w,hh in ((-.02,.020,.016),(.015,.036,.021),(.045,.036,.020),(.075,.022,.014),(.090,.010,.008))],sk); 
    for sg in (-1,1): sph(.050,sg*.0275,.010,.0042,dk,seg=8)
    beam((.088,0,-.002),(.125,.0,-.004),.003,dk); o=join('hd',list(set(objs())-ob)); o.matrix_world=h
    for k in range(9): sph(.241+.004*k,-.004-.007*k,.030+.0105*k,.0100-.0005*k,rat,(1,1,.78),seg=10)
def raven():
    grs=mat('grs','#9c8a63',.95,kind='woodz',scale=3,col2='#6d5f42')
    beam((0,0,0),(.06,.02,1.65),.055,grs,round_=True); 
    for k in range(20): z=1.0+k*.034; a=k*2.4; o=ico(.04+.10*math.cos(a),.015+.10*math.sin(a),z,.035,grs,(1,1,1.5),1,.2,k); beam((.035,.012,z),(.04+.10*math.cos(a),.015+.10*math.sin(a),z),.008,grs)
    for k in range(70): a=k*2.4; el=.15+1.25*(k/70); L=.55; beam((0,0,.05),(L*math.cos(a)*math.cos(el),L*math.sin(a)*math.cos(el),.05+L*math.sin(el)),.018,mat('yuc','#6f7a4c',.9,kind='noise',scale=4,col2='#8d8a5a'),.006)
    ob=set(objs()); S_=[(-.36,.012,.030,-.075),(-.24,.030,.040,-.055),(-.16,.055,.055,-.030),(-.06,.085,.090,.0),(.05,.092,.100,.030),(.13,.075,.078,.068),(.18,.052,.056,.110),(.225,.052,.052,.140),(.265,.042,.043,.147),(.295,.024,.026,.143),(.335,.014,.018,.136),(.385,.004,.005,.122)]
    loft([[(x,w*math.cos(b),z+h*math.sin(b)) for b in [k*math.tau/14 for k in range(14)]] for x,w,h,z in S_],feath,sub=1)
    for sg in (-1,1): prof([(.09,.05),(-.10,-.02),(-.30,-.09),(-.34,-.11),(-.18,-.09),(.02,-.05),(.10,.0)],sg*.080,sg*.094,feath,.004); beam((.0,sg*.035,-.06),(.015,sg*.03,-.19),.012,feath,round_=True); beam((-.02,sg*.03,-.19),(.06,sg*.03,-.19),.010,feath); sph(.262,sg*.040,.160,.0065,mat('eye','#5a4a3a',.1),seg=8)
    o=join('bird',list(set(objs())-ob)); o.rotation_euler=(0,-.12,.5); o.location=(.06,.02,1.85)
def quad_(name,sc,neck,head,tail,col,mane):                                    # four legs, seen from a long way off
    m=mat(name,col[0],.85,kind='noise',scale=2.5,col2=col[1]); me=bpy.data.meshes.new('q'); bm=bmesh.new(); L=bm.verts.layers.skin.verify(); 
    def ch(pts,start=None):
        p=start
        for x,y,z,r in pts:
            v=bm.verts.new((x,y,z)); v[L].radius=(r,r); 
            if p: bm.edges.new((p,v))
            p=v
        return p
    root=bm.verts.new((0,0,1.18*sc)); root[L].radius=(.27*sc,.29*sc); root[L].use_root=True
    sh=ch([(.42*sc,0,1.20*sc,.27*sc)],root); hp=ch([(-.45*sc,0,1.23*sc,.26*sc)],root); ch([(x*sc,0,z*sc,r*sc) for x,z,r in neck],sh)
    ch([(x*sc,0,z*sc,r*sc) for x,z,r in tail],hp)
    for sg in (-1,1):
        o1,o2=(.05,-.06) if sg>0 else (-.04,.08)
        ch([(.44*sc,sg*.15*sc,.92*sc,.12*sc),((.45+o1)*sc,sg*.15*sc,.55*sc,.068*sc),((.44+o1*1.3)*sc,sg*.15*sc,.16*sc,.045*sc),((.47+o1*1.3)*sc,sg*.15*sc,.04*sc,.062*sc)],sh)
        ch([(-.50*sc,sg*.15*sc,.95*sc,.16*sc),((-.60+o2)*sc,sg*.15*sc,.60*sc,.078*sc),((-.52+o2)*sc,sg*.15*sc,.18*sc,.048*sc),((-.49+o2)*sc,sg*.15*sc,.04*sc,.064*sc)],hp)
    bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); k=o.modifiers.new('s','SKIN'); u=o.modifiers.new('u','SUBSURF'); u.levels=u.render_levels=2; r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.028; r.use_smooth_shade=True; w=o.modifiers.new('w','SMOOTH'); w.factor=.6; w.iterations=9; d=o.modifiers.new('d','DECIMATE'); d.ratio=.16; me.materials.append(m)
    if mane:
        for k in range(16): t=k/15; x,z=(.52+.44*t)*sc,(1.56+.36*t)*sc; beam((x,0,z),(x-.14*sc,(.05 if k%2 else -.05)*sc,z-.12*sc),.05*sc,dk,.02)
        for sg in (-1,1): beam((1.00*sc,sg*.05*sc,1.88*sc),(1.02*sc,sg*.07*sc,2.03*sc),.05*sc,m,.02)
    else:
        for sg in (-1,1): beam((1.04*sc,sg*.10*sc,1.40*sc),(1.0*sc,sg*.30*sc,1.36*sc),.09*sc,m,.03); beam((1.08*sc,sg*.08*sc,1.46*sc),(1.10*sc,sg*.24*sc,1.56*sc),.05*sc,bone,round_=True)
def horse(c): quad_('hr'+c[0],1.0,[(.64,1.42,.19),(.80,1.62,.135),(.94,1.79,.105),(1.05,1.83,.095),(1.20,1.68,.080),(1.35,1.48,.055),(1.41,1.40,.052)],None,[(-.70,1.30,.05),(-.80,1.05,.075),(-.82,.72,.075),(-.80,.50,.03)],c,True)
def bossy(c): quad_('cw'+c[0],1.0,[(.68,1.28,.24),(.90,1.32,.18),(1.08,1.36,.135),(1.26,1.18,.105),(1.38,1.02,.080)],None,[(-.68,1.34,.05),(-.76,1.0,.03),(-.76,.62,.03),(-.76,.52,.055)],c,False)
def plane():
    b=mat('pl','#e6e4dc',.3); bl=mat('pb','#2c4f86',.4); 
    loft([[(x,w*math.cos(a)*(1 if abs(math.cos(a))<.8 else .95),z+h*math.sin(a)) for a in [k*math.tau/16 for k in range(16)]] for x,w,h,z in ((3.0,.16,.18,.0),(2.7,.42,.42,.02),(1.7,.54,.58,.05),(.8,.58,.78,.18),(-.6,.56,.76,.20),(-1.8,.36,.46,.16),(-3.4,.17,.24,.20),(-4.6,.07,.12,.24))],b)
    prof([(1.0,.92),(.2,1.02),(-.5,.98),(-.5,.90),(1.0,.88)],-5.4,5.4,b,.02); prof([(-3.7,.30),(-4.5,.33),(-4.5,.29),(-3.7,.26)],-1.7,1.7,b,.01); prof([(-3.4,.36),(-4.3,1.75),(-4.75,1.75),(-4.7,.30)],-.03,.03,bl,.01)
    for sg in (-1,1): beam((.35,sg*.50,-.35),(.35,sg*2.7,.90),.06,b,.12); beam((.1,sg*.40,-.45),(-.1,sg*1.25,-1.05),.05,b,.10); cyl(-.1,sg*1.30,-1.12,.22,.12,dk,rx=math.pi/2); box(.4,sg*.565,.42,1.5,.03,.42,dk,.02); box(-1.0,sg*.46,.10,4.0,.02,.12,bl,0)
    beam((2.3,0,-.35),(2.3,0,-1.05),.05,b); cyl(2.3,0,-1.15,.19,.10,dk,rx=math.pi/2); cyl(3.06,0,0,.14,.22,bl,ry=math.pi/2,r2=.02); prof([(1.42,.52),(.85,.98),(.80,.90),(1.30,.50)],-.50,.50,dk,.01)
def bsign():
    beam((0,0,-.2),(0,0,1.72),.055,steel); box(0,-.045,1.32,.62,.012,.80,wht,.01); box(0,-.053,1.62,.58,.004,.15,org,0); text('WARNING',0,-.057,1.62,.115,wht); 
    text('RESTRICTED AREA',0,-.053,1.47,.056,dk); text('PHOTOGRAPHY\nPROHIBITED',0,-.053,1.345,.052,dk,sp=1.0); text('USE OF DEADLY FORCE\nAUTHORIZED',0,-.053,1.16,.044,mat('rdd','#a33524',.6),sp=1.05); 
    for x,z in ((0,1.70),(0,.95)): cyl(x,-.055,z,.012,.01,rst,rx=math.pi/2,seg=8)
    rr=random.Random(2); P_=[(k*3.1-15.5+rr.uniform(-.2,.2),1.1+rr.uniform(-.1,.1),rr.uniform(1.05,1.4),rr.uniform(-.16,.16)) for k in range(11)]
    for x,y,h,t in P_: beam((x,y,-.2),(x+t*h,y+rr.uniform(-.08,.08),h),rr.uniform(.09,.14),grey,round_=True,seg=8)
    for a,b in zip(P_,P_[1:]):
        for z in (.38,.70,1.0):
            pr=None; sag=rr.uniform(.05,.26)
            for i in range(9):
                t=i/8; q=(a[0]+a[3]*z+(b[0]+b[3]*z-a[0]-a[3]*z)*t,a[1]+(b[1]-a[1])*t-.06,z-sag*4*t*(1-t)); 
                if pr: beam(pr,q,.007,rst,round_=True,seg=4)
                if i%2==1: beam((q[0]-.02,q[1],q[2]-.025),(q[0]+.02,q[1],q[2]+.025),.006,rst); beam((q[0]+.02,q[1],q[2]-.025),(q[0]-.02,q[1],q[2]+.025),.006,rst)
                pr=q
def us6():
    beam((0,0,-.2),(0,0,2.5),.07,steel); box(0,-.05,2.15,.62,.012,.62,dk,.01); prof([(0,-.28),(.13,-.22),(.245,-.08),(.25,.06),(.20,.15),(.24,.23),(.15,.25),(0,.21),(-.15,.25),(-.24,.23),(-.20,.15),(-.25,.06),(-.245,-.08),(-.13,-.22)],-.066,-.058,wht,0).location=(0,0,2.15); text('6',0,-.068,2.14,.36,dk)
    for k in range(7): x=-.6; y=-26+k*9; beam((x,y,0),(x,y,.95),.06,wht); box(x-.035,y,.86,.012,.05,.10,yel,0)
def nyala():
    beam((-.75,0,-.2),(-.75,0,2.1),.10,grey); beam((.75,0,-.2),(.75,0,2.1),.10,grey); g=mat('sg','#2d5a3d',.6,kind='noise',scale=2,col2='#3d6a4b'); box(0,-.07,1.72,1.9,.02,.58,g,.01); text('NYALA      16\nCURRANT   46',0,-.085,1.72,.20,wht,sp=1.05); 
    for x,z in ((-.42,1.62),(.35,1.82),(.62,1.55)): cyl(x,-.083,z,.022,.006,rst,rx=math.pi/2,seg=10)
    for k in range(9): beam((3.0,-1.6+k*.38,.02),(8.2,-1.6+k*.38,.02),.09,rst,round_=True)
    for x in (2.8,8.4): beam((x,-1.9,0),(x,-1.9,1.3),.14,grey); beam((x,1.7,0),(x,1.7,1.3),.14,grey); beam((x,-1.9,1.2),(x,1.7,1.2) if False else (x+.01,-1.89,.6),.05,grey)
    for sg in (-1,1):
        for k in range(4): x=2.8-2.6*(k+1) if sg<0 else 8.4+2.6*(k+1); beam((x,-1.9,-.1),(x,-1.9,1.25),.10,grey,round_=True)
def road():
    beam((0,0,-.2),(0,0,1.3),.09,grey); box(0,-.06,1.12,.34,.015,.30,mat('brnn','#6b4a2c',.7),.01); text('NYE CO\nROAD',0,-.072,1.12,.075,wht)
if 'cairn' in W: grp('cairn',cairn); grp('can',can); grp('stash',stash); S={'cairn':640,'can':768,'stash':512}
if 'dig' in W: grp('shaft',shaft); grp('dig',dig); S={'shaft':768,'dig':640}
if 'bits' in W: grp('foil',balloon); grp('sonde',sonde); grp('tanke',bigtank); grp('scar',scar); grp('cow',cow); S={'foil':384,'sonde':256,'tanke':384,'scar':256,'cow':640}
if 'signs' in W: grp('bsign',bsign); grp('us6',us6); grp('nyala',nyala); grp('road',road); S={'bsign':1024,'us6':512,'nyala':768,'road':256}
if 'life' in W: grp('snake',snake); grp('raven',raven); grp('bay',horse,('#7a4a2a','#55311b')); grp('dun',horse,('#b3946a','#8a6d48')); grp('steer',bossy,('#5a2f1d','#3d2116')); S={'snake':640,'raven':384,'bay':256,'dun':256,'steer':256}
if 'plane' in W: grp('plane',plane); S={'plane':512}
if P:
    daylight(); gd=mat('gnd','#b59f85',.95,kind='noise',scale=2,col2='#9b866d'); 
    if 'dig' not in W: box(0,0,-.05,90,90,.1,gd)
    if 'cairn' in W: G['can'].location=(0,-1.1,0); G['stash'].location=(3,0,0); shot('cairn',(1.5,-3.2,1.3),(0,-.2,.5),32); shot('can',(.30,-1.95,.62),(.01,-1.25,.05),32); shot('stash',(3.5,-1.7,1.0),(3,-.05,.2),32)
    if 'dig' in W: G['dig'].location=(6,0,0); [box(x,0,-.05,w,12,.1,gd,0) for x,w in ((-6,9.0),)]; shot('shaft',(1.6,-2.4,1.7),(0,.05,-.1),28); shot('dig',(6.9,-1.9,1.5),(6,0,-.2),30)
    if 'bits' in W: 
        for i,n in enumerate(('foil','sonde','tanke','scar','cow')): G[n].location=(i*9,0,0)
        shot('foil',(1.8,-3.2,1.3),(.2,0,.1),28); shot('tanke',(20,-4,1.6),(18.6,0,.2),28); shot('cow',(37.6,-2.8,1.2),(36.3,-.1,.2),30); shot('sonde',(9.7,-1,.6),(8.8,0,.05),35)
    if 'signs' in W:
        for i,n in enumerate(('bsign','us6','nyala','road')): G[n].location=(i*32,0,0)
        shot('bsign',(1.2,-2.6,1.5),(.2,0,1.2),30); shot('us6',(33,-3,1.6),(32,0,1.7),30); shot('nyala',(65,-6,1.7),(66,0,1.0),24); shot('road',(97,-3,1.5),(96,0,1),35)
    if 'life' in W:
        for i,n in enumerate(('snake','raven','bay','dun','steer')): G[n].location=(i*5,0,0)
        shot('snake',(.35,-.85,.45),(0,0,.08),40); shot('raven',(5.6,-1.9,1.8),(5.05,0,1.6),50); shot('bay',(11.5,-5.5,1.6),(10.2,0,1.1),40); shot('steer',(21.5,-5.5,1.6),(20.2,0,1.0),40)
    if 'plane' in W: G['plane'].location=(0,0,6); shot('plane',(9,-12,1.5),(0,0,6),40)
else: finish('rv-'+W[0],G,S,20)
