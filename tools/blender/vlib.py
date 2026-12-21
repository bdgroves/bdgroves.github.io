from lib import *
import numpy as np, cv2
def albedo(o,name,size=1024,spp=24,q=84,gain=1.0,save=True):          # colour times sky light: the sun is added live in the browser
    s=bpy.context.scene; img=bpy.data.images.new(name,size,size,float_buffer=True)
    for m in o.data.materials:
        nt=m.node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=img; nt.nodes.active=n
    s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.max_bounces=3
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; t=time.time()
    bpy.ops.object.bake(type='COMBINED',margin=6)
    a=np.empty(size*size*4,'f4'); img.pixels.foreach_get(a); a=a.reshape(size,size,4)[::-1,:,:3]*gain; a=np.clip(a,0,1)**(1/2.2)
    if save: cv2.imwrite(OUT+name+'.webp',(a[:,:,::-1]*255+.5).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,q]); print('ALB',name,round(time.time()-t),'s',os.path.getsize(OUT+name+'.webp')//1024,'KB',flush=True)
    return a
def exportn(name,os_):
    bpy.ops.object.select_all(action='DESELECT'); pm=bpy.data.materials.get('bakedm') or bpy.data.materials.new('bakedm')
    for o in os_: o.select_set(True); o.data.materials.clear(); o.data.materials.append(pm)
    bpy.ops.export_scene.gltf(filepath=OUT+name+'.glb',use_selection=True,export_format='GLB',export_materials='NONE',export_normals=True,export_yup=True,export_apply=True)
    print('GLB',name,os.path.getsize(OUT+name+'.glb')//1024,'KB',sum(len(o.data.polygons) for o in os_),'faces',flush=True)
def white(): world('#ffffff')
def daylight(): world('#6d95c4','#d8d2c6',.9); sun(225,28,4.2,(1,.86,.66),.01)
def prof(pts,y0,y1,m,bev=.02,seg=2,smooth=False):                      # a side view pushed through its width
    n=len(pts); v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=poly(v,f,m); 
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='ANGLE'; md.angle_limit=.6
    return o
def arc(cx,cz,r,a0,a1,n=12): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def text(t,x,y,z,size,m,rx=math.pi/2,rz=0,ext=.002,align='CENTER',sp=1.0):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(rx,0,rz)); o=bpy.context.object; o.data.body=t; o.data.size=size; o.data.extrude=ext; o.data.align_x=align; o.data.align_y='CENTER'; o.data.space_line=sp; o.data.resolution_u=2; bpy.ops.object.convert(target='MESH'); return _fin2(o,m)
def _fin2(o,m): o=bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); return o
def tyre(x,y,z,R_=.39,w=.24,flat=0,rim='#c9c5bb',tread=True,rz=0):
    ob=set(objs()); rub=mat('rubber','#26231f',.95,kind='noise',scale=8,col2='#3a342c'); rm=mat('rim'+rim,rim,.5,.3,kind='noise',scale=6,col2='#8f8a80'); dk=mat('hubdk','#1c1a18',.8)
    prof_=[(R_*.60,-w*.42),(R_*.66,-w*.50),(R_*.90,-w*.52),(R_*.985,-w*.42),(R_,-w*.30),(R_,w*.30),(R_*.985,w*.42),(R_*.90,w*.52),(R_*.66,w*.50),(R_*.60,w*.42)]
    n=40; secs=[[(r*math.cos(a),yy,r*math.sin(a)) for r,yy in prof_] for a in [k*math.tau/n for k in range(n+1)]]; loft(secs,rub,caps=False)
    if tread:
        for k in range(34):
            a=k*math.tau/34
            for sg in (-1,1): o=box(R_*1.005*math.cos(a+sg*.045),sg*w*.24,R_*1.005*math.sin(a+sg*.045),.030,w*.40,R_*.11,rub,.004,ry=-a); 
    cyl(0,0,0,R_*.60,w*.55,dk,rx=math.pi/2,seg=28)
    for sg in (-1,1): torus(0,sg*w*.36,0,R_*.575,R_*.035,rm,rx=math.pi/2,seg=28,ms=6)
    cyl(0,-w*.24,0,R_*.55,.03,rm,rx=math.pi/2,seg=28); cyl(0,-w*.31,0,R_*.20,.05,rm,rx=math.pi/2,seg=16); cyl(0,-w*.38,0,R_*.12,.05,dk,rx=math.pi/2,seg=14)
    for k in range(8): a=k*math.tau/8; cyl(R_*.40*math.cos(a),-w*.26,R_*.40*math.sin(a),R_*.075,.02,dk,rx=math.pi/2,seg=10)
    for k in range(5): a=k*math.tau/5; cyl(R_*.15*math.cos(a),-w*.345,R_*.15*math.sin(a),.012,.02,rm,rx=math.pi/2,seg=6)
    new=list(set(objs())-ob); o=join('t',new)
    if flat:
        for v in o.data.vertices:
            if v.co.z<-R_*(1-flat): d=-R_*(1-flat)-v.co.z; v.co.z+=d; v.co.y*=1+d/R_*1.6; v.co.x*=1+d/R_*.25
    o.rotation_euler=(0,0,rz); o.location=(x,y,z); return o
def finish(file,groups,sizes,spp=24,P=False):                               # one texture per group
    white(); out=[]
    for n,o in groups.items(): unwrap(o,.002)
    for n,o in groups.items():
        if n in sizes:
            for k in groups.values(): k.hide_render=True
            for a in [n]+[g for g in groups if g not in sizes and g.startswith(n+'_')]: groups[a].hide_render=False
            if n in ('adit','aditw'): groups['adit'].hide_render=groups['aditw'].hide_render=False
            albedo(o,'rv_'+n,sizes[n],spp)
    exportn(file,list(groups.values()))
