import bpy, bmesh, math, random, sys, time, os
from mathutils import Vector, Matrix
R=random.Random(7); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')+'/'; os.makedirs(OUT,exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.max_bounces=5
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; MATS.clear(); return s
MATS={}
def mat(name,col,rough=.7,metal=0,kind=None,scale=6,col2=None,emit=0,bump=0):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    c=lambda h:(*[((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5)],1)
    b.inputs['Base Color'].default_value=c(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=c(col); b.inputs['Emission Strength'].default_value=emit
    if kind:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Object'],mp.inputs[0])
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=8
        if kind=='wood': mp.inputs['Scale'].default_value=(1,12,12)
        if kind=='woody': mp.inputs['Scale'].default_value=(12,1,12)
        if kind=='woodz': mp.inputs['Scale'].default_value=(12,12,1)
        if kind=='streak': mp.inputs['Scale'].default_value=(5,5,.7)
        nt.links.new(mp.outputs[0],n.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.33; r.color_ramp.elements[1].position=.68
        r.color_ramp.elements[0].color=c(col2 or col); r.color_ramp.elements[1].color=c(col)
        nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
        if emit: nt.links.new(r.outputs[0],b.inputs['Emission Color'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    MATS[name]=m; return m
def _fin(o,m,bev=0,seg=2,smooth=False):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bev:
        md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(x,y,z,sx,sy,sz,m,bev=.004,rz=0,rx=0,ry=0,seg=1):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(rx,ry,rz)); o=bpy.context.object; o.scale=(sx,sy,sz)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return _fin(o,m,bev,seg)
def cyl(x,y,z,r,h,m,seg=20,r2=None,bev=0,rx=0,ry=0,rz=0,smooth=True):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=seg,location=(x,y,z),rotation=(rx,ry,rz))
    else: bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=h,vertices=seg,location=(x,y,z),rotation=(rx,ry,rz))
    o=bpy.context.object
    if smooth:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return _fin(o,m,bev)
def beam(a,b,w,m,h=None,bev=.004,round_=False,seg=10):
    a,b=Vector(a),Vector(b); d=b-a
    o=cyl(0,0,0,w/2,d.length,m,seg=seg) if round_ else box(0,0,0,w,h or w,d.length,m,bev)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.location=(a+b)/2; return o
def sph(x,y,z,r,m,s=(1,1,1),seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=seg,ring_count=max(6,seg//2),location=(x,y,z)); o=bpy.context.object; o.scale=s; return _fin(o,m,smooth=True)
def ico(x,y,z,r,m,s=(1,1,1),sub=3,jit=0,seed=0,smooth=False):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r,subdivisions=sub,location=(x,y,z)); o=bpy.context.object; o.scale=s
    from mathutils import noise
    for v in o.data.vertices: v.co*=1+jit*noise.noise(v.co/r*1.4+Vector((seed*7.1,seed,3)))+jit*.35*noise.noise(v.co/r*4+Vector((seed,9,seed)))
    return _fin(o,m,smooth=smooth)
def torus(x,y,z,R_,r,m,rx=0,ry=0,rz=0,seg=48,ms=8):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=r,major_segments=seg,minor_segments=ms,location=(x,y,z),rotation=(rx,ry,rz)); return _fin(bpy.context.object,m,smooth=True)
def poly(verts,faces,m,bev=0,solid=0):
    me=bpy.data.meshes.new('p'); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if solid: md=o.modifiers.new('s','SOLIDIFY'); md.thickness=solid
    return _fin(o,m,bev)
def loft(secs,m,smooth=True,sub=0,caps=True):
    n=len(secs[0]); v=[p for s in secs for p in s]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(secs)-1) for j in range(n)]
    if caps: f+= [tuple(range(n))[::-1],tuple((len(secs)-1)*n+j for j in range(n))]
    o=poly(v,f,m); 
    if sub: md=o.modifiers.new('ss','SUBSURF'); md.levels=md.render_levels=sub
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def objs(): return [o for o in bpy.context.scene.objects if o.type=='MESH']
def join(name,os_=None):
    os_=os_ or objs(); bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]; bpy.ops.object.convert(target='MESH')
    if len(os_)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); o.rotation_mode='XYZ'; return o
def unwrap(o,margin=.0015):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=margin,area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
def world(top,hor=None,strength=1):
    nt=bpy.context.scene.world.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputWorld'); b=nt.nodes.new('ShaderNodeBackground'); nt.links.new(b.outputs[0],o.inputs[0])
    b.inputs[1].default_value=strength; c=lambda h:(*[((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5)],1)
    if not hor: b.inputs[0].default_value=c(top); return
    g=nt.nodes.new('ShaderNodeTexGradient'); t=nt.nodes.new('ShaderNodeTexCoord'); m=nt.nodes.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,math.pi/2,0); r=nt.nodes.new('ShaderNodeValToRGB')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(t.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs[2],r.inputs[0])
    r.color_ramp.elements[0].color=c(hor); r.color_ramp.elements[1].color=c(top); r.color_ramp.elements[1].position=.6; nt.links.new(r.outputs[0],b.inputs[0])
LAMPS=[]
def clear_lights():
    for o in list(bpy.context.scene.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
def sun(az,el,power,col=(1,.9,.75),ang=.01):   # az = compass bearing the light comes FROM
    d=bpy.data.lights.new('s','SUN'); d.energy=power; d.color=col; d.angle=ang; o=bpy.data.objects.new('s',d); bpy.context.collection.objects.link(o)
    a,e=math.radians(az),math.radians(el); v=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y')
def point(x,y,z,power,col=(1,.6,.3),r=.05):
    d=bpy.data.lights.new('p','POINT'); d.energy=power; d.color=col; d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=(x,y,z); bpy.context.collection.objects.link(o)
def area(x,y,z,power,sx,sy,col=(1,1,1),look=(0,0,0)):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.color=col; d.shape='RECTANGLE'; d.size=sx; d.size_y=sy; o=bpy.data.objects.new('a',d); o.location=(x,y,z); bpy.context.collection.objects.link(o)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=(o.location-Vector(look)).to_track_quat('Z','Y')
def bake(o,name,size=1024,spp=48,exposure=1.0,q=86):
    s=bpy.context.scene; img=bpy.data.images.new(name,size,size,float_buffer=True)
    for m in o.data.materials:
        nt=m.node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=img; nt.nodes.active=n
    s.cycles.samples=spp; s.cycles.use_denoising=True
    try: s.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception: pass
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; t=time.time()
    bpy.ops.object.bake(type='COMBINED',margin=6); 
    import numpy as np, cv2
    a=np.empty(size*size*4,'f4'); img.pixels.foreach_get(a); a=a.reshape(size,size,4)[::-1,:,:3]*exposure
    m=cv2.medianBlur(a.astype('f4'),3); hot=(a>m*2.5+.05); a=np.where(hot,m,a)
    a=1-np.exp(-a*1.25); a=np.clip(a,0,1)**(1/2.2)
    cv2.imwrite(OUT+name+'.webp',(a[:,:,::-1]*255+.5).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,q]); print('BAKED',name,round(time.time()-t),'s',os.path.getsize(OUT+name+'.webp')//1024,'KB',flush=True)
def export(name,os_):
    bpy.ops.object.select_all(action='DESELECT')
    pm=bpy.data.materials.new('baked')
    for o in os_: o.select_set(True); o.data.materials.clear(); o.data.materials.append(pm)
    bpy.ops.export_scene.gltf(filepath=OUT+name+'.glb',use_selection=True,export_format='GLB',export_materials='NONE',export_normals=False,export_yup=True,export_apply=True)
    print('GLB',name,os.path.getsize(OUT+name+'.glb')//1024,'KB',sum(len(o.data.polygons) for o in os_),'faces',flush=True)
def shot(name,cam,look,lens=24,w=960,h=540,spp=24):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=cam
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(cam)-Vector(look)).to_track_quat('Z','Y'); s.camera=o; s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=spp; s.cycles.use_denoising=True; s.render.filepath=OUT+'preview_'+name+'.png'; bpy.ops.render.render(write_still=True)
