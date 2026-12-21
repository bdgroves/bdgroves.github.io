import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..')
from vlib import *
from mathutils import noise
s=reset(); white(); s.render.film_transparent=True; out=[]
bark=mat('bk','#7a6650',.95,kind='woodz',scale=4,col2='#4c3e30'); 
for t in range(2):
    for o in list(objs()): bpy.data.objects.remove(o)
    rr=random.Random(5+t); gr=[mat('j%d%d'%(t,i),c,.95,kind='noise',scale=9,col2=d) for i,(c,d) in enumerate((('#5d6a3e','#39452a'),('#6b7546','#454f2f'),('#4d5b38','#2f3a25')))]
    for k in range(4): a=rr.uniform(0,6.28); beam((0,0,-.1),(.5*math.cos(a),.5*math.sin(a),1.3),.18,bark,round_=True)
    V=[[],[],[]];F=[[],[],[]]
    for i in range(5200):
        a=rr.uniform(0,6.28); z=rr.uniform(.22,3.1); rm=(1.45 if t==0 else 1.15)*math.sin(min(1,(z-.05)/1.0)*math.pi/2)*(1-((z-.6)/2.75)**1.7 if z>.6 else 1); rm=max(.05,rm)*(1+.32*noise.noise(Vector((math.cos(a)*1.6,math.sin(a)*1.6,z*1.3+t*9)))); r=rm*rr.uniform(.55,1)**.5; c=Vector((r*math.cos(a),r*math.sin(a),z)); g=rr.randrange(3); d=(Vector((math.cos(a),math.sin(a),.9))+Vector((rr.gauss(0,.4),rr.gauss(0,.4),rr.gauss(0,.4)))).normalized(); u=d.orthogonal().normalized(); L=rr.uniform(.10,.22); w=.030
        k=len(V[g]); q=d.cross(u); V[g]+=[tuple(c-u*w),tuple(c+u*w),tuple(c+d*L),tuple(c-q*w),tuple(c+q*w)]; F[g]+=[(k,k+1,k+2),(k+3,k+4,k+2)]
    for g in range(3): poly(V[g],F[g],gr[g])
    cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=3.4; o=bpy.data.objects.new('c',cd); bpy.context.collection.objects.link(o); o.location=(0,-10,1.62); o.rotation_euler=(math.pi/2,0,0); s.camera=o; s.render.resolution_x=s.render.resolution_y=512; s.cycles.samples=48; s.view_settings.view_transform='Standard'; s.render.filepath=HERE+'/out/jun%d.png'%t; bpy.ops.render.render(write_still=True)
import cv2,numpy as np
im=[cv2.imread(HERE+'/out/jun%d.png'%t,-1) for t in range(2)]; a=np.concatenate(im,1); al=a[:,:,3:]/255.; rgb=np.where(al>.02,a[:,:,:3],(40,58,52)).astype('u1'); a=np.dstack([rgb,a[:,:,3]]); cv2.imwrite(OUT+'rv-juniper.webp',a,[cv2.IMWRITE_WEBP_QUALITY,82]); print(os.path.getsize(OUT+'rv-juniper.webp')//1024,'KB')
