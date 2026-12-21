/* ============================================================
   rooms.js: two games' worth of interiors, one after another

   Offline Protocol and Adjuster's Report happen in rooms, so a view is
   just which models are out, where you stand and what you look at. The
   rooms were lit and baked in Blender; what moves here is the bad
   light, the person across the table, and the unit in the bay.
   ============================================================ */
import { THREE, glb, tex, baked, puffTexture, ease, lerp } from './stage.js';

export async function rooms(api, file, names, views, opt){
  const { camera, look, reduce } = api;
  const scene=new THREE.Scene(), G=await glb(file), M={}, tx=await Promise.all(names.map(n=> tex('s_'+n)));
  names.forEach((n,i)=>{ const o=new THREE.Mesh(G[n],baked(tx[i])); o.visible=false; o.frustumCulled=false; M[n]=o; scene.add(o); });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, depthTest:false, uniforms:{ a:{value:new THREE.Color()}, b:{value:new THREE.Color()}, sp:{value:0} }, vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*400.+cameraPosition,1.); }',
    fragmentShader:'uniform vec3 a,b; uniform float sp; varying vec3 d; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return nz(p)*.5+nz(p*2.03+7.)*.27+nz(p*4.1+3.)*.15+nz(p*8.3)*.08; }\n'+`
      void main(){ vec3 v=normalize(d); vec2 q=vec2(atan(v.x,-v.z),asin(v.y)); float n=fb(q*2.2+3.),m=fb(q*4.+n*2.);
        vec3 c=mix(b,a,clamp(v.y*1.1+.45+(m-.5)*.5,0.,1.));
        c+=sp*(vec3(.36,.19,.075)*pow(smoothstep(.40,.80,n*.6+m*.4),2.)*.62+vec3(.05,.07,.15)*.8*smoothstep(.5,.9,fb(q*3.+11.)));
        vec2 g=q*vec2(95.,105.); vec2 i=floor(g),f=fract(g)-.5; float s=hh(i); c+=sp*vec3(1.,.94,.86)*smoothstep(.975,1.,s)*smoothstep(.16*s,.0,length(f-(hh(i+5.)-.5)*.6))*(.5+s*.5);
        gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled=false; sky.renderOrder=-5; scene.add(sky);
  const veil=document.createElement('div'); veil.className='stageVeil'; const hud=document.createElement('div'); hud.className='stageHud'; const over=document.createElement('div'); over.className='stageOver'; over.append(veil,hud);
  const DN=170, dg=new THREE.BufferGeometry(), dp=new Float32Array(DN*3); for(let i=0;i<DN*3;i++) dp[i]=(Math.random()-.5)*(i%3===1?3.4:9); dg.setAttribute('position',new THREE.BufferAttribute(dp,3)); const motes=new THREE.Points(dg,new THREE.PointsMaterial({color:0xc8d8e0,size:.028,transparent:true,opacity:.35,map:puffTexture(),depthWrite:false,blending:THREE.AdditiveBlending})); motes.frustumCulled=false; scene.add(motes);
  let key='', v=null, t0=0, now=0, pend=null, st0={};
  const W={ scene, overlay:over, look:{yaw:.9,pitch:.35,down:.35}, M };
  function set(n){ v=typeof n==='string'?views[n]:n; for(const k in M){ const s=v.show[k]; M[k].visible=!!s; if(s){ const [x=0,y=0,z=0,ry=0]=Array.isArray(s)?s:[]; M[k].position.set(x,y,z); M[k].rotation.set(0,ry,0); M[k].userData.b=[x,y,z,ry]; } M[k].material.uniforms.fogD.value=v.fog||0; if(v.fogC) M[k].material.uniforms.fogC.value.set(...v.fogC); }
    const s=v.sky||[[.01,.012,.018],[.02,.022,.03],0]; sky.material.uniforms.a.value.setRGB(...s[0]); sky.material.uniforms.b.value.setRGB(...s[1]); sky.material.uniforms.sp.value=s[2]; W.look.yaw=v.orb?0:(v.yaw||.9); motes.visible=!!v.motes; t0=now; look.yaw=look.pitch=look.vy=look.vp=0; }
  W.update=st=>{ if(st.badge==='CHECK') return false; st0=st; if(opt.hud) opt.hud(hud,st); const n=opt.pick(st); if(!n) return !v&&(set(Object.keys(views)[0]),true); const id=typeof n==='string'?n:n.id; if(id===key) return false; key=id; if(!v){ set(n); return true; } pend=n; veil.classList.add('on'); W.cut=now+(reduce?0:.28); return false; };
  W.frame=(dt,t)=>{ now=t; if(!t0) t0=t; if(pend&&t>=(W.cut||0)){ set(pend); pend=null; veil.classList.remove('on'); } if(!v) return false;
    const e=reduce?1:ease((t-t0)/(v.push||9)), P=v.cam, L=v.at; let x,y,z,lx,ly,lz;
    if(v.orb){ const a=v.orb.a+(reduce?0:t*(v.orb.s||.04))+look.yaw, el=Math.max(-.2,v.orb.el-look.pitch), r=v.orb.r*lerp(1.12,1,e); lx=L[0];ly=L[1];lz=L[2]; x=lx+Math.sin(a)*Math.cos(el)*r; y=ly+Math.sin(el)*r; z=lz+Math.cos(a)*Math.cos(el)*r; }
    else { const k=v.dolly===undefined?.12:v.dolly; x=lerp(P[0],L[0],k*e); y=lerp(P[1],L[1],k*e); z=lerp(P[2],L[2],k*e); const dx=L[0]-x,dy=L[1]-y,dz=L[2]-z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-look.yaw,p=Math.atan2(dy,d)+look.pitch; if(!reduce){ y+=Math.sin(t*.9)*.008; x+=Math.sin(t*.53)*.008; } lx=x+Math.sin(a)*Math.cos(p); ly=y+Math.sin(p); lz=z+Math.cos(a)*Math.cos(p); }
    camera.position.set(x,y,z); camera.lookAt(lx,ly,lz); camera.fov=v.fov*(api.aspect<1.3?1.18:1); camera.near=.05; camera.far=900; camera.updateProjectionMatrix();
    // the light: a slow failing tube, never a strobe
    const f=v.flick&&!reduce?1-v.flick*Math.pow(Math.max(0,Math.sin(t*.9)*Math.sin(t*2.3+1)*Math.sin(t*3.1)),.6):1, c=v.tint||[1,1,1]; for(const k in M) if(M[k].visible) M[k].material.uniforms.ta.value.setRGB(c[0]*f,c[1]*f,c[2]*f);
    if(motes.visible&&!reduce){ for(let i=0;i<DN;i++){ dp[i*3]+=Math.sin(t*.3+i)*.0009; dp[i*3+1]-=dt*.02; if(dp[i*3+1]<-1.7) dp[i*3+1]+=3.4; } dg.attributes.position.needsUpdate=true; } motes.position.set(x,y,z);
    if(v.frame) v.frame(M,t,t-t0,reduce,st0);
  };
  return W;
}
