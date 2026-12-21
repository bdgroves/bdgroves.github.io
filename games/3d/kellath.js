/* ============================================================
   KELLATH'S DRIFT in 3D

   The seven places on the node map are seven places on one piece of
   ground, in the same arrangement the distances describe. Walk a leg
   in the text and the camera walks it. What changes each run changes
   here too: where you came down, what the gap is, and what is waiting.
   ============================================================ */
import { THREE, glb, tex, baked, puffTexture, ease, lerp } from './stage.js';

const NODE = { wreck:[0,0], scrub:[210,-250], flat:[-230,-270], bowl:[360,-480], rim:[60,-600], tubes:[-360,-700], mast:[-30,-1120] };
const D = Math.PI/180;

export default async function(api){
  const { camera, look, reduce, small } = api;
  const [G, ...T] = await Promise.all([glb('kellath'), ...['skiff','oldskiff','mast','ravik','kessin','drell','scrub','rock','cable'].map(n=> tex('k_'+n))]);
  const [tSk,tOld,tMast,tRav,tKes,tDre,tScr,tRock,tCab] = T;
  const scene = new THREE.Scene(), haze = new THREE.Color(.50,.27,.135), sun = new THREE.Vector3(-.72,.36,.52).normalize();

  /* ---------- the ground ---------- */
  const hh=(x,y)=>{ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
  const nz=(x,y)=>{ const i=Math.floor(x),j=Math.floor(y); let u=x-i,v=y-j; u=u*u*(3-2*u); v=v*v*(3-2*v); return lerp(lerp(hh(i,j),hh(i+1,j),u),lerp(hh(i,j+1),hh(i+1,j+1),u),v); };
  const fb=(x,y)=> nz(x,y)*.5+nz(x*2.1+5,y*2.1)*.26+nz(x*4.3,y*4.3+9)*.14+nz(x*8.7,y*8.7)*.10;
  const bump=(x,z,n,r)=> Math.exp(-((x-NODE[n][0])**2+(z-NODE[n][1])**2)/(r*r));
  const gapZ = x=> -735+30*Math.sin(x*.012)+14*Math.sin(x*.035+2);
  function H(x,z){
    let y=(fb(x*.0055+3,z*.0055)-.5)*56+(fb(x*.024,z*.024)-.5)*9;
    y=lerp(y, 2, Math.max(bump(x,z,'wreck',75),bump(x,z,'flat',150)));
    y+=22*bump(x,z,'rim',190); y-=26*bump(x,z,'bowl',90)-0; y=lerp(y,30,bump(x,z,'mast',85)*.95); y=lerp(y,12+(fb(x*.05,z*.05)-.5)*16,bump(x,z,'tubes',130));
    const g=Math.abs(z-gapZ(x)), w=21+5*Math.sin(x*.02+1), k=ease((x+250)/90), t=1-ease((g-w*.72)/(w*.55));      // the canyon, shallow at the lava field
    y-=t*k*(74+22*nz(x*.03,z*.03)); const st=y/7, f=Math.floor(st); return lerp(y,(f+ease((st-f-.55)/.35))*7,.34*k*t+.08);
  }
  const ground = new THREE.ShaderMaterial({ uniforms:{ sun:{value:sun}, haze:{value:haze}, salt:{value:new THREE.Vector3(NODE.flat[0],NODE.flat[1],170)}, salt2:{value:new THREE.Vector3(0,0,0)}, lava:{value:new THREE.Vector3(NODE.tubes[0],NODE.tubes[1],150)} }, side:THREE.DoubleSide,
    vertexShader:'varying vec3 P,N; void main(){ P=position; N=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform vec3 sun,haze,salt,salt2,lava; varying vec3 P,N; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }\n'+`
      void main(){ vec3 n=normalize(N); vec2 q=P.xz; float d=distance(P,cameraPosition), px=max(length(dFdx(q)),length(dFdy(q)));
        float a=nz(q*.05),b=nz(q*.31+4.),c=nz(q*1.7),e=nz(q*7.); float k1=smoothstep(3.,.4,px),k2=smoothstep(.7,.08,px);
        float band=.5+.5*sin(P.y*1.05+a*3.+b*1.2);
        vec3 dust=mix(vec3(.42,.185,.085),vec3(.60,.30,.145),a), rock=mix(vec3(.20,.082,.045),vec3(.42,.20,.10),band);
        vec3 col=mix(dust,rock,smoothstep(.90,.62,n.y+b*.10));
        float s=smoothstep(1.,.62,distance(q,salt.xy)/salt.z+(b-.5)*.22); if(salt2.z>0.) s=max(s,smoothstep(1.,.62,distance(q,salt2.xy)/salt2.z+(b-.5)*.22));
        vec2 cr=abs(fract(q*.22+vec2(nz(q*.4),nz(q*.4+9.))*.55)-.5); float crack=smoothstep(.0,.035,min(cr.x,cr.y));
        col=mix(col,vec3(.72,.60,.49)*mix(.72,1.,mix(1.,crack,k1)),s);
        float l=smoothstep(1.,.55,distance(q,lava.xy)/lava.z+(b-.5)*.35); vec3 v=normalize(cameraPosition-P);
        vec3 gl=mix(vec3(.030,.026,.028),vec3(.075,.055,.05),b); 
        col=mix(col,gl,l);
        col*=1.+(nz(q*.9+2.)-.5)*.22*k1+(c-.5)*.15*k1+(e-.5)*.16*k2; col=mix(col,vec3(dot(col,vec3(.33))),.16);
        vec3 m=normalize(n+vec3(c-.5,0.,nz(q*1.7+8.)-.5)*.42*k1);
        float sh=max(0.,dot(m,sun)); vec3 o=col*(vec3(1.95,1.32,.80)*sh+vec3(.40,.27,.25)*(.55+.45*n.y));
        o+=l*vec3(1.1,.62,.34)*pow(max(0.,dot(reflect(-v,m),sun)),26.)*.9;
        o*=mix(.35,1.,smoothstep(-52.,-4.,P.y));
        float f=1.-exp(-pow(d/720.,1.35)); vec3 dir=normalize(P-cameraPosition); vec3 hz=haze*(1.+1.0*pow(max(0.,dot(dir,sun)),4.));
        o=mix(o,hz,f); gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}` });
  { const S=2400, n=small?250:330, g=new THREE.PlaneGeometry(S,S,n,n); g.rotateX(-Math.PI/2); g.translate(0,0,-520); const p=g.attributes.position; for(let i=0;i<p.count;i++) p.setY(i,H(p.getX(i),p.getZ(i))); g.computeVertexNormals(); scene.add(new THREE.Mesh(g,ground));
    const far=new THREE.PlaneGeometry(9000,9000,60,60); far.rotateX(-Math.PI/2); far.translate(0,0,-520); const q=far.attributes.position; for(let i=0;i<q.count;i++){ const x=q.getX(i),z=q.getZ(i),r=Math.max(Math.abs(x),Math.abs(z+520)); q.setY(i,r<1150?-90:Math.pow(Math.max(0,fb(x*.0011,z*.0011)-.42)*3,1.4)*260*ease((r-1150)/900)-6); } far.computeVertexNormals(); scene.add(new THREE.Mesh(far,ground)); }

  /* ---------- the sky: a ringed giant, low, behind the dust ---------- */
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, depthTest:false, uniforms:{ sun:{value:sun}, haze:{value:haze}, t:{value:0} }, vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*500.+cameraPosition,1.); }',
    fragmentShader:'uniform vec3 sun,haze; uniform float t; varying vec3 d; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }\n'+`
      void main(){ vec3 v=normalize(d); float h=max(0.,v.y); vec3 c=mix(haze,vec3(.075,.05,.075),1.-exp(-h*3.4));
        vec2 q=floor(vec2(atan(v.x,-v.z)*90.,asin(v.y)*100.)); vec2 f=fract(vec2(atan(v.x,-v.z)*90.,asin(v.y)*100.))-.5; c+=vec3(1.,.9,.8)*smoothstep(.988,1.,hh(q))*smoothstep(.13,.0,length(f))*smoothstep(.22,.6,v.y)*.8;
        vec3 pc=normalize(vec3(.40,.34,-1.)); vec3 ax=normalize(vec3(.30,1.,.16)); vec3 X=normalize(cross(ax,pc)),Y=cross(pc,X); float r=.215; vec2 p=vec2(dot(v,X),dot(v,Y))/r;
        float front=step(0.,dot(v,pc)); float tilt=.23; float rr=length(vec2(p.x,p.y/tilt)); float ring=smoothstep(1.28,1.34,rr)*smoothstep(2.25,2.18,rr)*(.35+.65*smoothstep(.2,.8,nz(vec2(rr*22.,3.))))*(1.-.8*smoothstep(.02,.0,abs(rr-1.86)-.03));
        float b=length(p); vec3 pl=vec3(0.); float al=0.; if(b<1.){ vec3 n=vec3(p,sqrt(1.-b*b)); float lat=n.y*7.+nz(vec2(n.x*3.+t*.01,n.y*9.))*1.1; pl=mix(vec3(.62,.36,.20),vec3(.86,.66,.46),.5+.5*sin(lat*1.7)); pl=mix(pl,vec3(.40,.19,.12),smoothstep(.2,.0,length((n.xy-vec2(-.25,-.32))*vec2(1.,2.1))-.02)*.7); float lit=smoothstep(-.12,.75,dot(n,normalize(vec3(-.80,.30,.55)))); pl*=lit*1.05+.015; al=smoothstep(1.,.985,b); }
        float veil=1.-exp(-h*7.5); c=mix(c,pl+c*.35,al*veil*front);
        float behind=step(p.y,0.)<.5?1.-al:1.; c+=vec3(.80,.60,.42)*ring*behind*.55*veil*front;
        c+=vec3(1.9,1.2,.65)*(pow(max(0.,dot(v,sun)),700.)*3.+pow(max(0.,dot(v,sun)),14.)*.22);
        gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled=false; sky.renderOrder=-5; scene.add(sky);

  /* ---------- things ---------- */
  const mk=(t)=>{ const m=baked(t); m.uniforms.fogC.value.copy(haze); m.uniforms.fogD.value=.0011; return m; };
  const put=(g,m,x,z,ry=0,s=1,dy=0)=>{ const o=new THREE.Mesh(g,m); o.position.set(x,H(x,z)+dy,z); o.rotation.y=ry; o.scale.setScalar(s); scene.add(o); return o; };
  const skiff=put(G.skiff,mk(tSk),0,0,.5,1,-.55); skiff.rotation.z=-.10; skiff.rotation.x=.07;
  const old=put(G.oldskiff,mk(tOld),NODE.bowl[0],NODE.bowl[1],2.2,1,-.95); old.rotation.z=.16; old.rotation.x=-.12;
  const mast=put(G.mast,mk(tMast),NODE.mast[0],NODE.mast[1],-.5,1,.2);
  // plain rock, painted here: broken faces, light from the upper left, for the arches and slabs
  const stone=(r,g,b)=>{ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'), d=x.createImageData(256,256); for(let j=0;j<256;j++) for(let i=0;i<256;i++){ const n=fb(i*.045,j*.045)*.75+nz(i*.31,j*.31)*.25, k=(j*256+i)*4, v=.35+1.05*n; d.data[k]=r*v; d.data[k+1]=g*v; d.data[k+2]=b*v; d.data[k+3]=255; } x.putImageData(d,0,0); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  const arch=(r,k,m)=>{ const g=new THREE.TorusGeometry(r,r*k,9,30,Math.PI*1.1), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=1+(fb(x*.35+7,y*.35+z*.4)-.5)*.75; p.setXYZ(i,x*(1+(q-1)*.4),y*(1+(q-1)*.4),z*q*1.2); } return new THREE.Mesh(g,m); };
  const cx=10, cz=gapZ(cx), cable=put(G.cable,mk(tCab),cx,cz,0,2.1); cable.position.y=Math.max(H(cx,cz+32),H(cx,cz-32))-.6;
  const slabM=mk(stone(176,96,58)), slabs=new THREE.Group(); for(let i=0;i<7;i++){ if(i===3) continue; const o=new THREE.Mesh(new THREE.BoxGeometry(9,3.2,8.6),slabM); o.position.set(cx+(i%2?.7:-.5),cable.position.y+.2-(i===2||i===4?1.6:0),cz+29-i*9.7); o.rotation.set((i%3-1)*.05,(i%2)*.09,(i%3-1)*.06); slabs.add(o); } scene.add(slabs);
  const tube=new THREE.Group(); { const m=mk(stone(128,72,46)), a=arch(9,.36,m); a.rotation.z=-.19; const hole=new THREE.Mesh(new THREE.CircleGeometry(7.4,30),new THREE.MeshBasicMaterial({color:0x040203})); hole.position.z=-1.5; tube.add(a,hole); tube.position.set(cx+4,H(cx+4,cz+52)+1.5,cz+50); scene.add(tube); }
  // stand off = where you stand relative to a place; to = what you look at, relative to it
  const N=(n,dx,dz,up,tx,tz,ty,fov=52)=>({ p:[NODE[n][0]+dx,up,NODE[n][1]+dz], l:[NODE[n][0]+tx,ty,NODE[n][1]+tz], fov });
  const V={
    orbit:{orb:1,r:27,el:.24,ly:2.2,fov:44}, wreck:N('wreck',11,13,1.9,-1,0,2.0,50), bay:N('wreck',4.5,8.2,1.7,-1.2,0,1.5,52),
    scrub:N('scrub',-8,16,2.0,18,-60,5), flat:N('flat',8,20,1.9,30,-140,9,56), bowl:N('bowl',-12,13,2.6,0,0,1.6,50), rim:N('rim',-6,20,2.2,-40,-420,18,52), tubes:N('tubes',14,30,4.2,-10,-30,2,54), mast:N('mast',20,46,2.0,0,0,17,58),
    cable:{p:[cx+5,3.0,cz+45],l:[cx-1,-6,cz-26],fov:56}, slab:{p:[cx+7,4.2,cz+45],l:[cx-1,-5,cz-20],fov:56}, tube:{p:[cx+8,1.8,cz+80],l:[cx+4,3.0,cz+50],fov:48} };
  const RAND=s=>{ let q=s; return ()=>{ q=(q*16807)%2147483647; return q/2147483647; }; };
  function scatter(g,m,n,fn){ const im=new THREE.InstancedMesh(g,m,n), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(); let k=0; for(let i=0;i<n*4&&k<n;i++){ const r=fn(i); if(!r) continue; const [x,z,s,sy]=r; E.set(0,r[4]||0,0); Q.setFromEuler(E); M.compose(new THREE.Vector3(x,H(x,z)+(r[5]||0),z),Q,new THREE.Vector3(s,s*(sy||1),s)); im.setMatrixAt(k++,M); } im.count=k; im.frustumCulled=false; scene.add(im); return im; }
  const R=RAND(91), nearPath=(x,z)=> Object.values(NODE).some(n=>Math.hypot(x-n[0],z-n[1])<9)||(Math.abs(x-cx-6)<20&&z>cz&&z<cz+98)||Object.values(V).some(q=>q.p&&Math.hypot(x-q.p[0],z-q.p[2])<8);
  const okz=(x,z)=> Math.abs(z-gapZ(x))>48 || x<-250;
  scatter(G.scrub,mk(tScr),small?520:900,i=>{ const a=R()*6.283,r=Math.pow(R(),.6)*(i%4?150:560),b=i%4?NODE.scrub:[40,-400],x=b[0]+r*Math.cos(a),z=b[1]+r*Math.sin(a); return nearPath(x,z)||!okz(x,z)||Math.hypot(x-NODE.flat[0],z-NODE.flat[1])<150?null:[x,z,1.0+R()*1.3,.8+R()*.6,R()*6.28]; });
  scatter(G.rock,mk(tRock),small?420:700,i=>{ const a=R()*6.283,r=R()*900,x=r*Math.cos(a),z=-520+r*Math.sin(a),s=Math.pow(R(),3)*7+.4; return nearPath(x,z)||!okz(x,z)||Math.hypot(x-NODE.flat[0],z-NODE.flat[1])<150?null:[x,z,s,.6+R()*.5,R()*6.28,-s*.15]; });
  const siteScrub=scatter(G.scrub,mk(tScr),130,()=>{ const a=R()*6.283,r=11+Math.pow(R(),.7)*62; return [r*Math.cos(a),r*Math.sin(a),1+R()*1.1,.8+R()*.5,R()*6.28]; });
  const siteRock=scatter(G.rock,mk(tRock),60,i=>{ if(i<2) return [i?-2.5:-11.5,i?-9.5:3.5,5.6,.95,i*2,-1]; const a=R()*6.283,r=15+R()*60; if(Math.cos(a)>-.1&&Math.sin(a)>-.1&&r<34) return null; return [r*Math.cos(a),r*Math.sin(a),1+R()*4.5,.75,R()*6.28,-.4]; });
  { const m=mk(stone(66,48,42)); for(const [dx,dz,r,ry,sq] of [[-6,0,8,.35,.62],[-26,-26,12,-.25,.55],[14,-30,9,.7,.55],[-40,6,7,1.0,.7]]){ const x=NODE.tubes[0]+dx,z=NODE.tubes[1]+dz,o=arch(r,.27,m); o.position.set(x,H(x,z)-.6,z); o.rotation.set(0,ry,-.15); o.scale.set(1,sq,2.2); scene.add(o); } }
  const beasts={ RAVIK:[G.ravik,tRav,1.5,.0], KESSIN:[G.kessin,tKes,1.35,0], DRELL:[G.drell,tDre,1.7,-.25] }; for(const k in beasts){ const [g,t,s,dy]=beasts[k]; const o=new THREE.Mesh(g,mk(t)); o.scale.setScalar(s); o.userData={dy,s}; o.visible=false; scene.add(o); beasts[k]=o; }
  // dust on the wind
  const DN=small?260:460, dg=new THREE.BufferGeometry(), dp=new Float32Array(DN*3); for(let i=0;i<DN*3;i++) dp[i]=(Math.random()-.5)*60; dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xe0a06a,size:.16,transparent:true,opacity:.55,map:puffTexture(),depthWrite:false,blending:THREE.AdditiveBlending})); dust.frustumCulled=false; scene.add(dust);
  const beacon=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTexture(),color:0xff5030,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); beacon.position.set(NODE.mast[0],mast.position.y+39,NODE.mast[1]); scene.add(beacon);
  const smoke=[]; { const t=puffTexture(); for(let i=0;i<14;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:0x2a1c16,transparent:true,depthWrite:false})); smoke.push(s); scene.add(s); } }

  /* ---------- the camera ---------- */
  let key='', v=V.orbit, prev=null, t0=0, now=0, beast=null, bt=0, dead=0;
  const W={ scene, look:{yaw:0,pitch:.45,down:.4} };
  W.update=st=>{
    const b=st.badge||'', S=st.S||{}, RUN=st.RUN||{}; if(b==='CHECK') return false;
    const site=(RUN.site||{}).where||'', gap=(RUN.gap||{}).name||'', bname=(RUN.beast||{}).name||'RAVIK';
    siteScrub.visible=/scrub/.test(site); siteRock.visible=/boulder/.test(site); ground.uniforms.salt2.value.set(0,0,/salt/.test(site)?95:0);
    cable.visible=/line/.test(gap); slabs.visible=/causeway/.test(gap); tube.visible=/tube/.test(gap); mast.rotation.z=/listing/.test(RUN.tower||'')?-.19:0;
    const g=/causeway/.test(gap)?V.slab:/tube/.test(gap)?V.tube:V.cable, at=S.at||'wreck'; let nv, fight=false;
    if(/CHARGEN|BRIEFING/.test(b)) nv=V.orbit; else if(b==='SCENE 1') nv=V.wreck; else if(b==='THE CARGO BAY') nv=V.bay; else if(b==='OFF THE LINE') nv=V.bowl; else if(b==='SCENE 2') nv=g; else if(b==='SCENE 4') nv=V.mast;
    else if(b==='SCENE 3'||b==='COMBAT'){ nv=V[at]||V.rim; fight=true; } else if(/RESCUED/.test(b)) nv={orbM:1,r:62,el:.12,ly:18,fov:50}; else if(/LOST|LEFT|DEAD|COLD/.test(b)) nv=V[at]||V.wreck; else nv=V[at]||V.wreck;
    const k=b+'|'+at+'|'+gap+'|'+site+'|'+bname+'|'+(S.saj||''); if(k===key) return false; const first=!key; key=k;
    for(const q in beasts) beasts[q].visible=false; beast=null;
    if(nv!==v||first){ prev=first?null:{c:camera.position.clone(),l:W.at?W.at.clone():new THREE.Vector3(),f:camera.fov}; t0=now; W.far=prev?prev.c.distanceTo(new THREE.Vector3(...(nv.p||[0,0,0]))):0; v=nv; }
    if(fight){ beast=beasts[bname]||beasts.RAVIK; beast.visible=true; bt=now; beast.userData.near=(b==='COMBAT'?8.5:17)*(bname==='KESSIN'?1.55:1); }
    W.look.yaw=0; return true;
  };
  const P=new THREE.Vector3(), L=new THREE.Vector3(), Q=new THREE.Vector3(); W.at=L;
  W.frame=(dt,t)=>{
    now=t; if(!t0) t0=t; const orb=v.orb||v.orbM;
    if(orb){ const c=v.orbM?NODE.mast:NODE.wreck, a=(reduce?0:t*.045)+.9+look.yaw, e=Math.max(.06,v.el-look.pitch*.7), y=H(c[0],c[1]); P.set(c[0]+Math.sin(a)*v.r*Math.cos(e),0,c[1]+Math.cos(a)*v.r*Math.cos(e)); P.y=Math.max(y+Math.sin(e)*v.r+1.2,H(P.x,P.z)+1.6); L.set(c[0],y+v.ly,c[1]); }
    else { const u=v===V.cable||v===V.slab; P.set(v.p[0],0,v.p[2]); P.y=(u?Math.max(cable.position.y+.6,H(v.p[0],v.p[2])):H(v.p[0],v.p[2]))+v.p[1]; L.set(v.l[0],0,v.l[2]); L.y=(u?cable.position.y:H(v.l[0],v.l[2]))+v.l[1];
      const dx=L.x-P.x, dz=L.z-P.z, d=Math.hypot(dx,dz), a=Math.atan2(dx,dz)-look.yaw, p=Math.atan2(L.y-P.y,d)+look.pitch; L.set(P.x+Math.sin(a)*Math.cos(p)*d,P.y+Math.sin(p)*d,P.z+Math.cos(a)*Math.cos(p)*d);
      if(!reduce){ P.y+=Math.sin(t*1.1)*.035; P.x+=Math.sin(t*.7)*.03; } }
    let f=v.fov; const dur=reduce?.01:W.far>60?4.6:1.7, k=prev?Math.min(1,(t-t0)/dur):1;
    if(prev && k<1){ const e=ease(k); Q.copy(P); P.lerpVectors(prev.c,Q,e); if(W.far>60){ const gy=H(P.x,P.z)+2.2+7*Math.sin(Math.PI*e); P.y=Math.max(lerp(prev.c.y,Q.y,e),gy)+(reduce?0:Math.sin(t*7)*.05); Q.set(P.x+(L.x-prev.c.x)*.2,P.y-3,P.z+(L.z-prev.c.z)*.2); const w=Math.sin(Math.PI*e); L.lerp(prev.l,1-ease(Math.min(1,k*2.2))); } else L.lerpVectors(prev.l,L.clone(),e); f=lerp(prev.f,f,e); }
    camera.position.copy(P); camera.lookAt(L); camera.fov=f*(api.aspect<1.3?1.15:1); camera.near=.12; camera.far=9000; camera.updateProjectionMatrix();
    if(beast){ const u=beast.userData, dir=Math.atan2(L.x-P.x,L.z-P.z)-.10, near=u.near+(reduce?0:Math.sin(t*.8)*.5), a=Math.max(near,near+16*(1-ease((t-bt)/2.4))), x=v.p?v.p[0]+Math.sin(dir)*a:0, z=v.p?v.p[2]+Math.cos(dir)*a:0; beast.position.set(x,H(x,z)+u.dy*u.s+(reduce?0:Math.abs(Math.sin(t*2.2))*.05),z); beast.rotation.y=Math.atan2(-(P.z-z),P.x-x)+(reduce?0:Math.sin(t*1.3)*.09); }
    if(!reduce){ for(let i=0;i<DN;i++){ dp[i*3]+=dt*(3.2+(i%5)); dp[i*3+1]+=Math.sin(t+i)*.004; dp[i*3+2]-=dt*1.1; for(let a=0;a<3;a++){ const c=a===0?P.x:a===1?P.y:P.z; let q=dp[i*3+a]-c; if(q>30) dp[i*3+a]-=60; else if(q<-30) dp[i*3+a]+=60; } } dg.attributes.position.needsUpdate=true; }
    smoke.forEach((s,i)=>{ const u=((i/14)+(reduce?0:t*.05))%1; s.position.set(-4.5+u*u*9,2.2+H(0,0)+u*15,1.5-u*u*5); s.scale.setScalar(1.2+u*7); s.material.opacity=.5*(1-u)*Math.min(1,u*8); });
    const bl=reduce?.7:Math.pow(.5+.5*Math.sin(t*1.8),6); beacon.scale.setScalar(5+9*bl); beacon.material.opacity=.25+.7*bl; sky.material.uniforms.t.value=t;
  };
  W.debug={V,H};
  return W;
}
