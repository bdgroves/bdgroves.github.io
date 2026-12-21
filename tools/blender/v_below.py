from vlib import *
from mathutils import noise
import lib
P='p' in sys.argv; W=[a for a in sys.argv if a in ('hall','stope')]; reset()
src=open('v_out.py').read(); exec(src[src.index('_T={}'):src.index('from lib import _fin')])
conc=mat('conc','#a7a79f',.8,kind='noise',scale=1.3,col2='#8d8e87'); wal=mat('wal','#b9bbb2',.7,kind='noise',scale=.9,col2='#a4a69d'); dado=mat('dado','#7f8b86',.6,kind='noise',scale=1.2,col2='#6f7b77'); galv=mat('galv','#a3a7a6',.5,.4,kind='streak',scale=3,col2='#82878a'); dk=mat('dk','#1b1c1d',.8); lit=mat('lit','#f3f7ee',.4,emit=7.5); box_=mat('bx','#8f989b',.5); stk=mat('stk','#eae6d6',.7); org=mat('orgc','#a5562a',.6); blu=mat('bluc','#3c5a78',.6); wht=mat('wht','#dcdcd2',.5); steel=mat('steel','#767c7e',.4,.6); red=mat('red','#a5281c',.4); green=mat('gs','#5d6a62',.5,kind='noise',scale=2,col2='#525e57'); paper=mat('pap','#e9e4d2',.9); rst=mat('rst','#8b5a3a',.95,kind='noise',scale=5,col2='#5a3825'); hose=mat('hose','#4a6b4e',.6); yel=mat('yel','#cfa02c',.6)
X=1.5; Hh=2.55
G={}; S={}
def grp(n,fn,*a): b=set(objs()); fn(*a); G[n]=join(n,[o for o in objs() if o not in b])
def seg(L=9,wl=True,wr=True,y0=0):
    c=y0+L/2
    box(0,c,-.05,2*X+.4,L,.1,conc,0); box(0,c,Hh+.05,2*X+.4,L,.1,wal,0)
    for sg,on in ((-1,wl),(1,wr)):
        if on: box(sg*(X+.06),c,Hh/2+.45,.12,L,Hh-.9,wal,0); box(sg*(X+.055),c,.45,.13,L,.9,dado,0); box(sg*(X-.012),c,.905,.02,L,.035,dk,0); box(sg*(X-.01),c,.06,.03,L,.12,dk,0)
    for k in range(int(L/3)):
        y=y0+1.5+k*3; box(0,y,Hh-.03,.20,2.72,.05,wht,.004); box(0,y,Hh-.062,.13,2.62,.02,lit,0)
        for x in (-.95,.95): beam((x,y,Hh-.02),(x,y,Hh-.30),.018,steel,round_=True,seg=6)
        box(.95,y,Hh-.31,.44,.05,.03,steel,0); box(-.95,y,Hh-.31,.30,.05,.03,steel,0)
        if wr: box(X-.05,y+.8,1.55,.10,.30,.38,box_,.008); box(X-.103,y+.8,1.66,.006,.16,.055,stk,0); cyl(X-.06,y+.8,2.05,.022,.62,steel,seg=10); text('K-00%d-%02d'%(44168+k*7+int(y0),(19,22,24)[k%3]),X-.108,y+.8,1.66,.024,dk,rz=-math.pi/2)
    for sg in (-1,1): 
        x=sg*.95; w=.40 if sg>0 else .27
        for e in (-1,1): box(x+e*w/2,c,Hh-.25,.015,L,.10,galv,0)
        box(x,c,Hh-.295,w,L,.008,galv,0)
        for j in range(5 if sg>0 else 3): cyl(x-w/2+.06+j*.07,c,Hh-.262,.028-.004*(j%2),L,(dk,org,dk,blu,box_)[j],rx=math.pi/2,seg=8,smooth=True)
def shaftend():
    box(0,-.06,Hh/2,2*X+.4,.12,Hh+.3,wal,0); s=.5
    # the shaft up, cut through the ceiling
    for a,b,sx,sy in ((-s-.04,.62,.08,1.08),(s+.04,.62,.08,1.08),(0,.62-s-.04,1.16,.08),(0,.62+s+.04,1.16,.08)): box(a,b,Hh+1.6,sx,sy,3.4,box_,0)
    box(0,.62,Hh+3.2,1.1,1.1,.05,dk,0)
    for sg in (-1,1): beam((sg*.20,.17,.0),(sg*.20,.17,Hh+3.1),.045,steel)
    for k in range(20): beam((-.20,.17,.18+k*.28),(.20,.17,.18+k*.28),.026,steel,round_=True,seg=8)
    text('N \u2192' if False else 'N',0,2.2,.004,.55,yel,rx=0); poly([(-.10,2.62,.004),(.10,2.62,.004),(0,2.92,.004)],[(0,1,2)],yel)
def ceil_hole(): pass
def alcove():
    # a six metre bay opening west off the corridor; x from -7.5 to -1.5, y 0 to 6
    x0,x1=-7.5,-1.5; cx=(x0+x1)/2
    box(cx,3,-.05,6,6,.1,conc,0); box(cx,3,2.95,6,6,.1,wal,0)
    box(cx-.06,6.06,1.45,6.12,.12,3,wal,0); box(cx-.06,-.06,1.45,6.12,.12,3,wal,0); box(x0-.06,.94,1.45,.12,1.88,3,wal,0); box(x0-.06,5.5,1.45,.12,1.0,3,wal,0); box(x0-.06,3.44,2.725,.12,3.12,.45,wal,0); box(x0-.06,2.46,2.31,.12,1.16,.38,wal,0)
    for y,sg in ((5.985,1),(.015,-1)): box(cx,y,.45,6,.03,.9,dado,0); box(cx,y-sg*.015,.905,6,.02,.035,dk,0)
    # the roller door, shut, and a personnel door beside it, propped open
    for k in range(18): box(-7.44,4.05-.0,.08+k*.139,.06,1.9,.128,galv,.012)
    for y in (3.07,5.03): box(-7.42,y,1.28,.14,.08,2.56,steel,.004)
    box(-7.42,4.05,2.62,.30,2.1,.30,steel,.02); box(-7.36,4.05,.35,.05,.30,.05,dk,.005)
    for y in (1.92,3.0): box(-7.47,y,1.05,.14,.07,2.12,steel,.004)
    box(-7.47,2.46,2.10,.14,1.1,.07,steel,.004)
    d=box(0,.49,1.03,.05,.98,2.04,green,.004); s_=box(.030,.49,1.55,.006,.46,.20,yel,.002); t_=text('AUTHORIZED\nPERSONNEL ONLY',.036,.49,1.55,.052,dk,rz=math.pi/2,sp=1.05); h_=box(.06,.90,1.02,.08,.13,.025,steel,.004); s2=box(-.030,.49,1.55,.006,.46,.20,yel,.002); t2=text('AUTHORIZED\nPERSONNEL ONLY',-.036,.49,1.55,.052,dk,rz=-math.pi/2,sp=1.05); h2=box(-.06,.90,1.02,.08,.13,.025,steel,.004); o=join('dr',[d,s_,t_,h_,s2,t2,h2]); o.rotation_euler=(0,0,math.radians(-78)); o.location=(-7.40,1.97,0)
    # beyond it: landing, a stair down, and lit corridor both ways
    box(-9.1,2.46,-.05,3.2,1.6,.1,conc,0); box(-9.1,2.46,2.5,3.2,1.6,.1,wal,0); box(-9.1,1.66,1.2,3.2,.1,2.6,wal,0); box(-9.1,3.26,1.2,3.2,.1,2.6,wal,0); box(-9.0,2.46,2.44,1.6,.12,.03,lit,0)
    for k in range(9): box(-10.8-k*.27,2.46,-.18*(k+1),.27,1.6,.05,conc,0)
    box(-13.4,2.46,.2,.1,1.8,5.4,wal,0); box(-12.6,2.46,.55,1.0,.12,.03,lit,0); box(-12,1.62,0,2.8,.1,4.7,wal,0); box(-12,3.30,0,2.8,.1,4.7,wal,0); box(-12,2.46,2.3,2.8,1.7,.1,wal,0)
    for sg in (-1,1): beam((-10.7,2.46+sg*.74,.95),(-13.1,2.46+sg*.74,-.68),.04,steel,round_=True)
    # extinguisher
    cyl(-6.72,2.98,.24,.082,.42,red,seg=20); sph(-6.72,2.98,.45,.082,red,seg=16); cyl(-6.72,2.98,.55,.022,.08,steel); beam((-6.78,2.98,.58),(-6.64,2.98,.60),.02,dk); beam((-6.72,2.98,.54),(-6.80,2.90,.28),.018,dk,round_=True); box(-6.638,2.98,.27,.004,.09,.12,wht,0)
    # standpipe on the north wall
    cyl(-3.0,5.88,1.45,.042,2.9,galv,seg=14); cyl(-3.0,5.84,1.30,.058,.13,rst,seg=14); torus(-3.0,5.72,1.30,.080,.014,red,rx=math.pi/2,seg=24); beam((-3.0,5.84,1.30),(-3.0,5.72,1.30),.022,steel,round_=True)
    for a in range(3): beam((-3.0,5.72,1.30),(-3.0+.08*math.cos(a*2.09),5.72,1.30+.08*math.sin(a*2.09)),.012,red)
    beam((-3.0,5.86,.92),(-3.0,5.66,.92),.036,rst,round_=True); beam((-3.0,5.67,.93),(-3.0,5.64,.82),.034,rst,round_=True); beam((-3.05,5.70,1.0),(-2.95,5.70,1.0),.018,rst); beam((-3.0,5.70,.93),(-3.0,5.70,1.0),.016,rst)
    box(-3.0,5.62,.012,.52,.52,.03,dk,.004); [box(-3.2+k*.08,5.62,.030,.03,.46,.014,steel,0) for k in range(6)]
    for k in range(7): torus(-2.42+.006*k,5.90-.034*k,1.32-.012*k,.21-.006*(k%3),.017,hose,rx=math.pi/2,seg=30,ms=6)
    beam((-2.42,5.98,1.56),(-2.42,5.70,1.56),.03,steel); beam((-2.42,5.72,1.12),(-2.62,5.60,.40),.034,hose,round_=True)
    # desk against the south wall
    box(-4.6,.48,.73,1.55,.76,.04,green,.008); box(-5.12,.48,.36,.44,.70,.70,green,.006); box(-3.86,.48,.36,.04,.70,.70,green,.004); box(-4.5,.14,.45,1.2,.03,.50,green,0)
    for k in range(3): box(-5.12,.835,.18+k*.225,.40,.012,.20,green,.006); box(-5.12,.848,.22+k*.225,.12,.015,.018,steel,0)
    cyl(-4.3,1.22,.06,.03,.10,steel); [beam((-4.3,1.22,.09),(-4.3+.28*math.cos(a),1.22+.28*math.sin(a),.05),.035,steel) for a in [k*math.tau/5 for k in range(5)]]; cyl(-4.3,1.22,.28,.026,.40,steel); box(-4.3,1.22,.48,.44,.44,.07,dk,.03,seg=3); box(-4.3,1.44,.86,.40,.06,.34,dk,.03,seg=3,rx=-.08); beam((-4.3,1.40,.50),(-4.3,1.46,.80),.04,steel)
    box(-4.95,.36,.785,.22,.20,.075,dk,.02,seg=2,rx=.12); cyl(-4.95,.44,.835,.052,.012,stk,seg=20,rx=.12); beam((-5.05,.30,.865),(-4.85,.30,.865),.034,dk,round_=True); [sph(x,.30,.855,.030,dk) for x in (-5.06,-4.84)]
    cyl(-4.05,.36,.80,.042,.095,wht,seg=20); cyl(-4.05,.36,.846,.036,.004,mat('cof','#5a4029',.9),seg=20); torus(-4.0,.36,.80,.026,.007,wht,rx=math.pi/2,seg=14,ms=6)
    box(-4.52,.56,.757,.235,.33,.008,mat('clp','#7b5a38',.7),.002,rz=.12); box(-4.515,.55,.7625,.212,.29,.003,paper,0,rz=.12); box(-4.495,.405,.768,.10,.03,.014,steel,.003,rz=.12)
    for k in range(9): box(-4.515+.003*k*.12*-1,.65-k*.026,.7645,.19,.0016,.0008,dk,0,rz=.12)
    for k in range(5): box(-4.585+k*.040,.55+.0048*k,.7645,.0014,.235,.0008,dk,0,rz=.12)
    for k in range(7):
        for j in range(3): box(-4.555+j*.040+.003*k,.637-k*.026+.0048*j,.7648,.020,.0065,.0008,mat('ink','#2b3a6b',.9),0,rz=.12+R.uniform(-.2,.2))
    box(-4.27,.62,.768,.15,.055,.028,yel,.004,rz=-.3); [beam((-4.33+k*.012,.68,.785),(-4.30+k*.012,.60,.785),.007,yel,round_=True,seg=6) for k in range(4)]
    # calendar, turned to August and left there
    box(-4.6,.022,1.62,.42,.012,.62,paper,.0); box(-4.6,.030,1.79,.40,.004,.24,mat('photo','#6f8ea0',.6,kind='noise',scale=6,col2='#a58f6d'),0); text('TRUCKEE VALVE & FITTING  \u00b7  SPARKS, NEVADA',-4.6,.034,1.645,.0145,dk,rz=math.pi); text('AUGUST  1987',-4.6,.034,1.600,.036,red,rz=math.pi)
    import calendar
    for w,row in enumerate(calendar.Calendar(6).monthdayscalendar(1987,8)):
        for q,dn in enumerate(row):
            if dn: text(str(dn),-4.6+.168-q*.056,.034,1.550-w*.036,.021,dk,rz=math.pi)
    for y in (1.6,4.4):
        box(cx,y,2.86,3.6,.16,.05,wht,.004); box(cx,y,2.832,3.5,.10,.012,lit,0)
    box(-6.3,5.6,.4,.9,.5,.8,box_,.02)
def relics():
    cv=mat('cv','#8a7348',.95,kind='noise',scale=9,col2='#6c5936'); 
    for k,(sx,sy,z) in enumerate(((.46,.34,.03),(.44,.33,.075),(.43,.31,.115))): 
        n=14; v=[(( i/n-.5)*sx*(1+.02*noise.noise(Vector((i,j,k)))),(j/n-.5)*sy,z+.018*noise.noise(Vector((i*.6,j*.6,k)))-.018*((abs(i/n-.5)*2)**6+(abs(j/n-.5)*2)**6)) for i in range(n+1) for j in range(n+1)]; o=poly(v,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)],cv,solid=.030); o.rotation_euler=(0,0,.12+.03*k)
        for q in o.data.polygons: q.use_smooth=True
    box(.02,-.06,.146,.40,.050,.022,mat('col','#5c4a30',.95),.010,rz=.18); box(.13,-.17,.10,.10,.012,.07,paper,0,rz=.12,rx=.5)
    torus(.52,.05,.018,.085,.012,dk,seg=30,ms=6).scale=(1,1.25,1); box(.52,-.075,.035,.075,.055,.055,dk,.012,seg=2,rz=.1); cyl(.52,-.107,.035,.022,.014,stk,rx=math.pi/2,seg=16)
    box(-.42,-.22,.012,.15,.20,.016,mat('nbk','#7a2f2a',.7),.003,rz=-.35); box(-.42,-.22,.0215,.142,.19,.003,paper,0,rz=-.35)
    for k in range(3): box(-.425+.009*k*.35,-.165-k*.020,.0235,.105,.0024,.0006,dk,0,rz=-.35)
    for k in range(11): torus(-.480+.0010*k-.0,-.150-.0155*k*.94+.0,.016,.006,.0011,steel,ry=math.pi/2,rz=-.35,seg=10,ms=4)
def inward(o,c):                                                     # a room is seen, and lit, from the inside
    bm=bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        if f.normal.dot(Vector(c(f.calc_center_median()))-f.calc_center_median())<0: f.normal_flip()
    bm.to_mesh(o.data); bm.free(); return o
def stope():
    rk=mat('rkb','#7d6a59',.97,kind='noise',scale=1.1,col2='#54473c',bump=.4); L=26
    def cx(t): return 1.1*math.sin(t*1.9)
    secs=[]; n=64; m=26
    def ring(t,off=0):
        w=(1.1+3.5*min(1,t/.16)**.7)*(1-.25*max(0,(t-.86)/.14)); h=2.2+2.7*min(1,t/.18)**.8; return w,h
    for i in range(n+1):
        t=i/n; w,h=ring(t); s=[]
        for k in range(m+1):
            a=k/m; x=-w*math.cos(a*math.pi); z=h*math.sin(a*math.pi)**.42 if 0<a<1 else 0; q=Vector((x*.5,t*L*.5,z*.6)); d=.42*noise.noise(q)+.20*noise.noise(q*2.7)+.09*noise.noise(q*6.1); lo=min(1,max(0,(z-1.9)/.9)); d*=lo*.9+.10; s.append((cx(t)+x*(1+d*.25),t*L,max(-.05,z*(1+d*.18))))
        secs.append(s)
    v=[p for s in secs for p in s]; k_=m+1; o=inward(poly(v,[(i*k_+j,(i+1)*k_+j,(i+1)*k_+j+1,i*k_+j+1) for i in range(n) for j in range(m)],rk),lambda p:(cx(p.y/L),p.y,1.5)); [setattr(q,'use_smooth',True) for q in o.data.polygons]
    end=secs[-1]; c=(cx(1),L+.5,1.6); inward(poly(end+[c],[(j,j+1,len(end)) for j in range(m)]+[(m,0,len(end))],rk),lambda p:(cx(1),L-9,1.5))
    fl=mat('flr','#6d5d4d',.98,kind='noise',scale=1.6,col2='#4f4338'); fv=[(cx(i/n)+(j/20-.5)*2*(ring(i/n)[0]+.3),i/n*L,.03+.07*noise.noise(Vector((i*.4,j*.5,2)))) for i in range(n+1) for j in range(21)]; o=poly(fv,[(i*21+j,(i+1)*21+j,(i+1)*21+j+1,i*21+j+1) for i in range(n) for j in range(20)],fl); inward(o,lambda p:(p.x,p.y,3))
    for q in o.data.polygons: q.use_smooth=True
    rr=random.Random(4); st=[mat('ss%d'%i,c,.95,kind='noise',scale=5,col2=d) for i,(c,d) in enumerate((('#7d6b5a','#5b4d41'),('#6f6052','#4c4137')))]
    for k in range(70): t=rr.uniform(.02,1); w=ring(t)[0]; sg=rr.choice((-1,1)); rock(cx(t)+sg*(w-rr.uniform(.35,1.1)),t*L,.05,rr.uniform(.1,.45),rr.uniform(.1,.4),rr.uniform(.08,.3),rr.choice(st),rr.uniform(0,99),rr.uniform(0,3),2)
    # his armatures: rebar, not figures
    for k in range(6):
        y=6.4+k*3.0; sg=-1 if k%2 else 1; x=cx(y/L)+sg*(1.15+.35*(k%3)); hh=1.62+.14*((k*7)%3); J=lambda a,b,c:(x+a,y+b,c); lean=.05*((k*5)%3-1)
        P0=[J(-.17,.03,0),J(-.10+lean,.0,.82),J(-.19+lean,.02,1.30),J(-.07+lean*2,.0,hh-.20),J(-.09+lean*2,0,hh-.04),J(lean*2,0,hh+.05),J(.09+lean*2,0,hh-.04),J(.07+lean*2,0,hh-.20),J(.19+lean,.02,1.30),J(.10+lean,0,.82),J(.17,-.03,0)]
        for a,b in zip(P0,P0[1:]): beam(a,b,.020,rst,round_=True,seg=6)
        beam(J(-.19+lean,.02,1.30),J(-.30+lean,-.10,.86 if k!=2 else 1.55),.018,rst,round_=True,seg=6); beam(J(.19+lean,.02,1.30),J(.28+lean,-.14,.90 if k!=4 else 1.62),.018,rst,round_=True,seg=6); beam(J(-.10+lean,0,.82),J(.10+lean,0,.82),.018,rst,round_=True,seg=6); beam(J(-.19+lean,.02,1.30),J(.19+lean,.02,1.30),.018,rst,round_=True,seg=6)
        for z in (.82,1.30,hh-.20): torus(x+lean,y,z,.105 if z<1.4 else .06,.006,steel,seg=18,ms=4)
        cyl(x,y,.03,.22,.08,conc,seg=14)
    # workbench
    wd=mat('wdb','#8a7252',.9,kind='woody',scale=2,col2='#5f4c35'); bk=mat('bkt','#c9c6b8',.6,kind='noise',scale=4,col2='#a59f8d'); bx_,by=-2.55,4.6+3
    def at(x,y): return (cx((by)/L)-2.05+x, by+y)
    for y in (-.7,.7): q=at(0,y); cyl(q[0],q[1],.20,.155,.40,bk,seg=22,r2=.175); torus(q[0],q[1],.39,.172,.010,bk,seg=22,ms=5)
    q=at(0,0); box(q[0],q[1],.425,.32,2.1,.045,wd,.006,rz=.03)
    q=at(.02,.35); cyl(q[0],q[1],.53,.075,.16,mat('cofc','#8f3026',.5,kind='noise',scale=5,col2='#6f251d'),seg=22); cyl(q[0],q[1],.612,.069,.004,dk,seg=22)
    for k,(a,b,c) in enumerate(((.02,.33,'#6b3f1e'),(-.02,.38,'#3e6b44'),(.05,.38,'#a9c1b8'),(.0,.35,'#27408a'))): p=at(a,b); cyl(p[0],p[1],.622,.022,.016,mat('gls%d'%k,c,.15),seg=14)
    for a,b,rz in ((-.03,-.10,.4),(.05,-.22,-.6)): p=at(a,b); beam((p[0]-.09*math.cos(rz),p[1]-.09*math.sin(rz),.462),(p[0]+.09*math.cos(rz),p[1]+.09*math.sin(rz),.462),.017,red,round_=True); beam((p[0]+.09*math.cos(rz),p[1]+.09*math.sin(rz),.462),(p[0]+.15*math.cos(rz),p[1]+.15*math.sin(rz),.462),.012,steel)
    p=at(0,-.62); box(p[0],p[1],.475,.10,.24,.055,mat('nit','#3f5f9a',.7),.004,rz=.1); p=at(-.02,.82); cyl(p[0],p[1],.53,.12,.18,bk,seg=22,r2=.135); cyl(p[0],p[1],.60,.118,.012,conc,seg=22); p=at(.03,.12); box(p[0],p[1],.470,.05,.17,.03,wd,.004,rz=-.3); box(p[0],p[1],.488,.045,.15,.018,steel,0,rz=-.3); p=at(.42,-.4); beam((p[0],p[1],.05),(p[0]-.28,p[1]+.1,1.0),.016,steel,round_=True)
    p=at(.0,-.40); box(p[0],p[1],.455,.20,.10,.006,steel,.002,rz=.8); beam((p[0],p[1],.458),(p[0]+.14,p[1]+.1,.475),.018,wd,round_=True)
def glasswall():   # smooth panels just inside the rock, uv in metres
    L=26; n=60; out=[]
    def cx(t): return 1.1*math.sin(t*1.9)
    def w(t): return (1.1+3.5*min(1,t/.16)**.7)*(1-.25*max(0,(t-.86)/.14))
    def h(t): return 2.2+2.7*min(1,t/.18)**.8
    for sg in (-1,1):
        v=[];uv=[]
        for i in range(n+1):
            t=.035+(.925-.035)*i/n
            for j in range(11):
                z=.02+2.03*j/10; a=(z/h(t)); a=min(1,a)**(1/.42); x=w(t)*math.sqrt(max(0,1-a*a))-.10; v.append((cx(t)+sg*x,t*L,z)); uv.append((t*L,z))
        o=poly(v,[(i*11+j,(i+1)*11+j,(i+1)*11+j+1,i*11+j+1) for i in range(n) for j in range(10)],conc); o['uvm']=1; u=o.data.uv_layers.new(name='UVMap')
        for li,l in enumerate(o.data.loops): u.data[li].uv=(uv[l.vertex_index][0]/32,uv[l.vertex_index][1]/32+ (0.5 if sg>0 else 0))
        for q in o.data.polygons: q.use_smooth=True
        out.append(o)
    return join('stope_glass',out)
if 'hall' in W:
    white(); world('#0b0d0e')
    grp('hall',seg); 
    # the end of the corridor with the ladder: its own ceiling, with a hole in it
    def endseg():
        b=set(objs()); seg(9); 
        for o in list(set(objs())-b):
            if abs(o.location.z-(Hh+.05))<.01: bpy.data.objects.remove(o)
        box(0,5.08,Hh+.05,2*X+.4,7.84,.1,wal,0); box(-1.1,.6,Hh+.05,1.2,1.2,.1,wal,0); box(1.1,.6,Hh+.05,1.2,1.2,.1,wal,0); shaftend()
    grp('foot',endseg)
    def alc():
        seg(3,True,True,-3); seg(6,False,True,0); seg(3,True,True,6); box(-1.56,3,2.76,.12,6,.42,wal,0); alcove()
    grp('alcove',alc); grp('relics',relics); S={'hall':1024,'foot':1024,'alcove':1536,'relics':512}
    # neighbours, so light arrives from up and down the corridor
    G['foot'].location=(20,0,0); G['alcove'].location=(-30,0,0); G['relics'].location=(0,4.2,0)
    def dup(o,x,y): c=o.copy(); c.data=o.data.copy(); c.name='dup'; bpy.context.collection.objects.link(c); c.location=(x,y,0); return c
    D_=[dup(G['hall'],0,9),dup(G['hall'],0,-9),dup(G['hall'],20,9),dup(G['hall'],-30,9),dup(G['hall'],-30,-12)]; bpy.context.view_layer.update()
    if P:
        shot('hall',(-.4,.6,1.6),(.1,9,1.3),20); shot('foot',(20.7,5.4,1.6),(20,0,1.5),20); shot('alcove',(-32.2,5.2,1.65),(-35.4,1.6,1.05),18); shot('desk',(-34.4,1.75,1.55),(-34.6,.3,1.0),28); shot('tap',(-33.6,3.9,1.5),(-32.8,5.9,1.05),30); shot('relics',(.15,3.35,.95),(0,4.2,.05),32)
    else:
        for o in list(G.values()): bpy.ops.object.select_all(action='DESELECT'); unwrap(o,.002)
        for n in S: 
            G['relics'].hide_render=(n=='hall'); bake(G[n],'rv_'+n,S[n],26,1.8,86)
        for d in D_: bpy.data.objects.remove(d)
        for o in G.values(): o.location=(0,0,0)
        exportn('rv-hall',list(G.values()))
if 'stope' in W:
    b=set(objs()); stope(); new=list(set(objs())-b); rkk=[o for o in new if o.data.materials[0].name[:2] in ('rk','ss','fl')]; G['stope']=join('stope',rkk); G['stopew']=join('stopew',[o for o in new if o not in rkk]); G['stope_glass']=glasswall()
    if P: world('#8a8a8a'); shot('stope',(0,1.2,1.65),(.9,14,1.3),18); shot('bench',(.4,5.6,1.5),(-1.3,7.7,.4),30)
    else:
        white(); unwrap(G['stope']); G['stope_glass'].hide_render=True; s=bpy.context.scene; 
        # inside a closed chamber the sky never arrives, so light it evenly from within
        world('#000000'); 
        for y in range(1,26,3): point(1.1*math.sin(y/26*1.9),y,2.6,150,(1,1,1),1.2)
        unwrap(G['stopew'])
        for nm,sz in (('stope',1536),('stopew',512)):
            a=albedo(G[nm],'rv_'+nm,sz,24,save=False); lum=a[a.max(2)>.02]; g=np.percentile(lum,97); a=np.clip(a/g*.72,0,1); cv2.imwrite(OUT+'rv_'+nm+'.webp',(a[:,:,::-1]*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,84]); print(nm,g,flush=True)
        exportn('rv-stope',list(G.values()))
