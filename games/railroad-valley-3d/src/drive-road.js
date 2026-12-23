/* The Drive In: everything beside the track. Scrub, stones, the old pole line,
   a fence and cattle guard, a county road marker, horses, and one slab.
   Built once and left alone: nothing streams in while you are moving. */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {geometries,assetURL} from '../../3d/mesh.js';
import {roadX,roadHeading,across,START,GUARD} from './drive-line.js';
import {SLAB} from './drive-slab.js';
const random=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);

/* ---------- plants: the same dice as desert.js, so the ones around the
   breakdown are the ones you find there when you get out ---------- */
function plants(data,x0,x1,z0,z1){
 const out=[];
 for(let j=Math.floor(z0/12);j<Math.ceil(z1/12);j++){
  const mid=roadX(j*12+6);
  for(let i=Math.floor((mid+x0)/12);i<=Math.floor((mid+x1)/12);i++){
   const r=random((i*731219)^Math.imul(j,923411)^58351);
   for(let n=0;n<14;n++){
    const X=(i+r())*12,Z=(j+r())*12,Y=data.height(X,Z);
    const cover=.13+.17*(.5+.5*Math.sin(.36*X+Math.sin(Z*.24)*3))+Math.max(0,Math.min(.54,Y*.049));
    const clear=Math.abs(Z)<130?Math.abs(X-.6*Math.sin(Z*.018))<1.62:Math.abs(across(X,Z))<1.7;
    if(r()>cover||clear)continue;
    const v=r(),h=v<.37?.11+r()*.27:.18+r()**2*.68;
    out.push({X,Y,Z,h,a:r()*3,k:v<.37?3:v<.68?0:v<.90?1:2});
   }
  }
 }
 // Runoff collects along the edges of a road, and so does everything that drinks it.
 const r=random((z0|0)^90211);
 for(let n=0,N=(Math.min(z1,-140)-z0)*1.05*(x0<0&&x1>0&&x1<200?1:0);n<N;n++){
  const Z=z0+r()*(Math.min(z1,-140)-z0),u=r(),s=r()<.5?-1:1,d=s*(1.75+u*u*7.5),X=roadX(Z)+d,k=r(),a=r()*3,h=k<.72?.13+r()*.24:.2+r()**2*.5;
  if(Math.abs(Z-GUARD)<2.2||Math.sin(Z*.031+s)*.5+.5<r()*.75)continue;
  out.push({X,Y:data.height(X,Z),Z,h,a,k:k<.72?3:k<.88?0:k<.95?1:2});
 }
 // and a thin mohawk down the middle
 for(let n=0,N=(Math.min(z1,-140)-z0)*.42*(x0<0&&x1>0&&x1<200?1:0);n<N;n++){
  const Z=z0+r()*(Math.min(z1,-140)-z0),X=roadX(Z)+(r()-.5)*.62,h=.07+r()*.12,a=r()*3;if(Math.abs(Z-GUARD)>1.6&&Math.sin(Z*.05)>-.3)out.push({X,Y:data.height(X,Z),Z,h,a,k:3});
 }
 return out;
}
const NEARJEEP=[[-3.14,4.76,.52,0],[-3.41,4.01,.29,3],[-2.87,4.12,.32,3],[-2.8,1.3,.31,1],[-3.57,2.11,.39,3],[-1.09,4.74,.41,0],[-1.67,4.99,.28,1],[-2.06,4.55,.17,1],[-3.98,1.46,.32,2],[-4.22,1.7,.17,0],[2.4,3.97,.57,1],[2.9,4.11,.33,0]];
function bake(list,planes){
 const n=list.length*planes,P=new Float32Array(n*12),N=new Float32Array(n*12),U=new Float32Array(n*8),S=new Float32Array(n*8),I=new Uint32Array(n*6);let q=0;
 for(const p of list)for(let b=0;b<planes;b++){
  const a=p.a+Math.PI*b/planes,c=Math.cos(a)*.75*p.h,s=-Math.sin(a)*.75*p.h,lean=.12*p.h;
  const u0=.006+.5*(p.k%2),v0=.006+(p.k<2?.5:0);
  const lx=Math.sin(a)*lean,lz=Math.cos(a)*lean;
  [[-1,-.01,0,0],[1,-.01,1,0],[1,.99,1,1],[-1,.99,0,1]].forEach(([m,y,u,v],i)=>{
   const e=q*4+i;P.set([p.X+c*m+lx*v,p.Y-.018+y*p.h,p.Z+s*m+lz*v],e*3);
   N.set([Math.sin(a)*.55,.8,Math.cos(a)*.55],e*3);U.set([u0+.487*u,v0+.487*v],e*2);S.set([v*p.h,p.X*.35+p.Z*.11],e*2);
  });
  I.set([0,1,2,0,2,3].map(k=>q*4+k),q*6);q++;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('sway',new T.BufferAttribute(S,2));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();return g;
}
function blobs(list,grow){
 const n=list.length,P=new Float32Array(n*12),U=new Float32Array(n*8),I=new Uint32Array(n*6);
 list.forEach((p,q)=>{const w=p.h*grow/2;
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{P.set([p.X+a*w,p.Y+.014,p.Z+b*w],(q*4+i)*3);U.set([a*.5+.5,b*.5+.5],(q*4+i)*2)});
  I.set([0,2,1,0,3,2].map(k=>q*4+k),q*6)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();return g;
}
export function puffTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#fffffffa');g.addColorStop(.32,'#ffffff92');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
export async function scrub(scene,data,csm,full){
 const atlas=await new T.TextureLoader().loadAsync(new URL('../assets/scrub.webp',import.meta.url).href);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 const time={value:0},m=new T.MeshStandardMaterial({map:atlas,alphaTest:.44,alphaToCoverage:true,side:T.DoubleSide,roughness:1,emissive:0x615942,emissiveMap:atlas,emissiveIntensity:.45});
 csm?.setupMaterial(m);const before=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{before.call(m,s,r);s.uniforms.windTime=time;
  s.vertexShader='attribute vec2 sway;uniform float windTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float gust=.067*sin(windTime*2.25+sway.y)+.03;transformed.xz+=sway.x*gust*vec2(1.,.35);')};
 m.customProgramCacheKey=()=>'rvDriveScrub1';
 const shade=new T.MeshBasicMaterial({map:puffTexture(),color:0x352718,transparent:true,opacity:.56,depthWrite:false});
 const chunks=[],reach=full?116:84,LEN=180;
 for(let z=START-120;z<120;z+=LEN){
  const list=plants(data,-reach,reach,z,Math.min(z+LEN,120));
  if(z+LEN>=0&&z<=0)for(const [X,Z,h,k] of NEARJEEP)list.push({X,Y:data.height(X,Z),Z,h,a:X,k});
  const g=new T.Mesh(bake(list,full?3:2),m),s=new T.Mesh(blobs(list,2.4),shade);
  g.castShadow=g.receiveShadow=true;s.renderOrder=1;scene.add(g,s);chunks.push({z0:z,z1:z+LEN,g,s});
  // Bigger bushes a long way out, so the near band has no visible edge.
  const far=[];for(const [a,b] of [[-420,-reach],[reach,420]])for(const p of plants(data,a,b,z,Math.min(z+LEN,120)))if(p.h>.42&&(p.a*97|0)%2===0)far.push(p);
  const w=new T.Mesh(bake(far,2),m);w.receiveShadow=false;scene.add(w);chunks.push({z0:z,z1:z+LEN,g:w,s:null,far:true});
 }
 return {material:m,update(t,x,z,minutes){time.value=t;
  m.emissiveIntensity=.5*Math.max(0,Math.min(1,(minutes-345)/75,(1200-minutes)/60));
  for(const c of chunks){const d=Math.max(c.z0-z,z-c.z1,0);c.g.visible=d<(c.far?900:520);if(c.s)c.s.visible=d<130;if(!c.far)c.g.castShadow=d<80}
 }};
}
export function stones(scene,data,csm){
 const R=random(121),near=[],road=[],c=new T.Color(),o=new T.Object3D();
 for(let j=0;j<86;j++){const ax=R()*16-8,az=R()*16-8;if(Math.abs(ax)<1.22)continue;
  for(let n=0;n<9;n++){const X=ax+(R()-.5)*1.34,Z=az+(R()-.5)*.98,w=.012+R()**4*.067;near.push([X,Z,w,.21+R()*.32,.76,R()*.21,R()*6,R()*.29,.08+R()*.23])}}
 const q=random(4411);
 for(let i=0;i<15000;i++){const z=START-40+q()*(-START+60),d=(q()-.5)*2,s=Math.sign(d)*(Math.abs(d)**1.4)*13;
  if(Math.abs(Math.abs(s)-.83)<.3)continue;
  const w=.016+q()**5*.085;road.push([roadX(z)+s,z,w,.48,.71,q()*.53,q()*6,q()*.24,.12+q()*.29])}
 const m=new T.MeshStandardMaterial({roughness:1});csm?.setupMaterial(m);const chunks=[],LEN=100,geo=new T.IcosahedronGeometry(1,0);
 const make=(list,g)=>{const s=new T.InstancedMesh(g,m,list.length);list.forEach(([X,Z,w,a,b,rx,ry,rz,k],i)=>{o.position.set(X,data.height(X,Z)+.24*w,Z);o.scale.set(w,w*a,w*b);o.rotation.set(rx,ry,rz);o.updateMatrix();s.setMatrixAt(i,o.matrix);s.setColorAt(i,c.setScalar(k).multiply(new T.Color(1,.85,.7)))});s.castShadow=s.receiveShadow=true;s.computeBoundingSphere();scene.add(s);return s};
 for(let z=START-40;z<20;z+=LEN){const l=road.filter(p=>p[1]>=z&&p[1]<z+LEN);if(l.length)chunks.push({z0:z,z1:z+LEN,s:make(l,geo)})}
 chunks.push({z0:-10,z1:10,s:make(near,new T.IcosahedronGeometry(1,1))});
 return z=>{for(const k of chunks)k.s.visible=Math.max(k.z0-z,z-k.z1,0)<70};
}

/* ---------- things people put there ---------- */
export function hardware(scene,data,csm){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});csm?.setupMaterial(m);
 const oak=0x86603f,grey=0x7d7468,metal=0x615247,glass=0x6c9996,rust=0x7c452a,pipe=0x8b8779;
 const up=new T.Vector3(0,1,0),V=(...a)=>new T.Vector3(...a);let bits=[];
 const add=(g,color)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)c.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));bits.push(g)};
 const flush=(name,shadow=true)=>{const o=new T.Mesh(mergeGeometries(bits),m);o.name=name;o.castShadow=shadow;o.receiveShadow=true;scene.add(o);bits=[];return o};
 const bar=(a,b,r,color,n=6,r2=r)=>{const s=V(...a),e=V(...b),d=e.clone().sub(s);add(new T.CylinderGeometry(r2,r,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...s.add(e).multiplyScalar(.5).toArray()),color)};
 const wires=[],wire=(a,b,sag)=>{for(let i=0;i<12;i++)for(const t of [i/12,(i+1)/12])wires.push(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t)};
 // The line. Whole at the start, coming apart as it goes; the last one is the
 // pole you can walk to from the Jeep.
 const r=random(9071);let last=null,k=0;
 for(let z=START-150;z<-70;z+=62,k++){
  const x=roadX(z)-15.5-7.5*T.MathUtils.smoothstep(z,-700,-70),y=data.height(x,z),wear=T.MathUtils.clamp((z-START)/2700,0,1);
  const lean=(r()-.5)*(.03+.17*wear*wear),tilt=(r()-.5)*(.02+.1*wear),stub=r()<wear*.34,h=stub?1.1+r()*1.6:6.6;
  const top=[x+Math.sin(lean)*h,y+Math.cos(lean)*h,z+Math.sin(tilt)*h],at=t=>[x+(top[0]-x)*t,y+(top[1]-y)*t,z+(top[2]-z)*t];
  bar([x,y-.4,z],top,.15,r()<.5?oak:grey,9,.118);
  if(stub){last=null;continue}
  const a=roadHeading(z),cx=Math.cos(a),cz=-Math.sin(a),hang=r()<wear*.5?(r()-.5)*1.1:0,arm=at(.93),half=1.75;
  const end=s=>[arm[0]+cx*half*s,arm[1]+Math.sin(hang)*half*s,arm[2]+cz*half*s],pins=[];
  if(!(r()<wear*.22)){
   const e0=end(-1),e1=end(1);bar(e0,e1,.075,grey,4);
   for(const s of [-.92,-.55,.55,.92]){if(r()<wear*.55)continue;const p=end(s);bar(p,[p[0],p[1]+.2,p[2]],.02,metal,5);bar([p[0],p[1]+.17,p[2]],[p[0],p[1]+.3,p[2]],.062,glass,7,.04);pins.push([p[0],p[1]+.27,p[2],s])}
   for(const s of [-1,1])bar(at(.82),end(s*.42),.018,metal,4);
  }
  if(last)for(const p of pins){const q=last.find(o=>o[3]===p[3]);if(!q)continue;if(r()<1-wear*1.5)wire(q,p,.9+wear*1.4);else if(r()<.5){const gx=(q[0]*.55+p[0]*.45),gz=(q[2]*.55+p[2]*.45);wire(q,[gx,data.height(gx,gz)+.03,gz],1.1)}}
  last=pins;
  if(k%9===8)flush('Pole line');
 }
 if(bits.length)flush('Pole line');
 const lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(wires,3)),new T.LineBasicMaterial({color:0x4d443c,transparent:true,opacity:.62}));scene.add(lines);
 // Fence line and cattle guard.
 {const z=GUARD,a=roadHeading(z),x=roadX(z),c=Math.cos(a),s=-Math.sin(a),P=(d,f=0)=>[x+c*d+Math.sin(a)*f,z+s*d+Math.cos(a)*f],G=(d,f=0,h=0)=>{const [X,Z]=P(d,f);return [X,data.height(X,Z)+h,Z]};
  const y=data.height(x,z);
  for(const side of [-1,1]){
   let prev=null;
   for(let d=2.55;d<190;d+=d<6?1.7:3.7){
    const brace=d<6,h=brace?1.55:1.22+.12*Math.sin(d*7),t=.05*Math.sin(d*3.1),b=G(side*d,0,-.3),e=G(side*d,t,h);
    if(d>75&&Math.sin(d*12.3)>.93){prev=null;continue}
    bar(b,e,brace?.085:.047,brace?oak:Math.sin(d*5)>.2?grey:metal,brace?8:5);
    if(prev)for(const w of [.36,.66,.96,1.2])bar(G(side*prev.d,0,w),G(side*d,0,w),.0065,rust,3);
    prev=Object.assign([...e],{d});
   }
   bar(G(side*2.55,0,1.36),G(side*5.95,0,1.36),.055,grey,6);bar(G(side*2.6,0,1.3),G(side*5.9,0,.25),.012,metal,4);
   // painted wings
   for(const [f0,h0,f1,h1] of [[-1.05,.06,-1.05,1.0],[1.05,.06,1.05,1.0],[-1.05,1.0,1.05,1.0],[-1.05,.06,1.05,1.0],[-1.05,1.0,1.05,.06]])bar(G(side*2.36,f0,h0),G(side*2.36,f1,h1),.028,0xb9a25c,6);
  }
  for(let i=0;i<9;i++){const f=-.96+i*.24;bar(G(-2.3,f,.035),G(2.3,f,.035),.048,pipe,8)}
  flush('Cattle guard');
  const pit=new T.Mesh(new T.PlaneGeometry(4.6,2.1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x120d09}));pit.position.set(x,y+.016,z);pit.rotation.y=a;pit.renderOrder=1;scene.add(pit);
 }
 return {};
}
/* The slab. Lying too flat, sixty metres back off the left-hand rut. */
export function slab(scene,data,csm){
 const g=new T.Group(),{x,z}=SLAB,y=data.height(x,z);g.position.set(x,y,z);g.rotation.y=.35;g.name='Slab';scene.add(g);
 const std=(o)=>{const m=new T.MeshStandardMaterial(o);csm?.setupMaterial(m);return m},r=random(604);
 const geo=new T.IcosahedronGeometry(1,11),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),e=1/Math.max(Math.abs(a),Math.abs(c)*1.02,.55),n=.06*Math.sin(a*5.1+c*3)+.04*Math.sin(c*9+a*2);p.setXYZ(i,a*Math.min(e,1.25)*.56*(1+n),Math.max(-.5,Math.min(.5,b*1.5))*.13+.012*Math.sin(a*9)*Math.cos(c*7)+.005*Math.sin(a*31+c*19)*Math.sin(c*37-a*11)+.003*Math.sin(a*83)*Math.sin(c*71),c*Math.min(e,1.25)*.4*(1-n))}
 geo.computeVertexNormals();
 {const c=new T.Color(),d=new T.Color(0x5d4836),a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),stain=Math.max(0,Math.sin(x*13+z*5+2*Math.sin(z*11))*Math.sin(z*15-x*4)-.35)*1.1,k=.86+.09*Math.sin(x*47+z*21)*Math.sin(z*39)+.08*Math.sin(x*113+z*67);c.set(0x907c66).lerp(d,Math.min(.7,stain)).multiplyScalar(k);c.toArray(a,i*3)}geo.setAttribute('color',new T.BufferAttribute(a,3))}
 const lid=new T.Mesh(geo,std({vertexColors:true,roughness:.95,flatShading:true}));lid.position.y=.1;lid.castShadow=lid.receiveShadow=true;g.add(lid);
 const under=new T.Mesh(new T.CircleGeometry(.62,28).rotateX(-Math.PI/2).scale(1,1,.78),std({color:0x57422f,roughness:1}));under.position.y=.022;g.add(under);
 // the edge of the bag, showing
 const bag=new T.Mesh(new T.PlaneGeometry(.34,.16,8,4),std({color:0x26282b,roughness:.34,side:T.DoubleSide}));{const q=bag.geometry.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,.02*Math.sin(q.getX(i)*40)+.012*Math.sin(q.getY(i)*60));bag.geometry.computeVertexNormals()}bag.rotation.x=-1.35;bag.position.set(.2,.035,.42);g.add(bag);
 // what is under it
 const open=new T.Group();open.visible=false;g.add(open);
 const jugM=std({color:0xd8d2bf,roughness:.5,transparent:true,opacity:.82,side:T.DoubleSide}),jug=new T.Group();
 const body=new T.Mesh(new T.CylinderGeometry(.075,.08,.2,14,1),jugM);body.position.y=.1;const neck=new T.Mesh(new T.CylinderGeometry(.021,.07,.07,14),jugM);neck.position.y=.235;const seam=new T.Mesh(new T.BoxGeometry(.006,.17,.03),std({color:0x2b2019}));seam.position.set(.077,.11,0);seam.rotation.x=.12;
 const grip=new T.Mesh(new T.TorusGeometry(.045,.012,6,14,Math.PI),jugM);grip.position.set(-.07,.19,0);grip.rotation.set(0,0,Math.PI/2);jug.add(body,neck,seam,grip);jug.rotation.set(0,.5,1.38);jug.position.set(.02,.10,.02);jug.scale.setScalar(1.25);
 const card=document.createElement('canvas');card.width=512;card.height=96;const c=card.getContext('2d');c.fillStyle='#c9ab79';c.fillRect(0,0,512,96);for(let i=0;i<70;i++){c.fillStyle=r()<.5?'#a8875522':'#e6cd9d33';c.fillRect(0,r()*96,512,r()*3)}c.fillStyle='#35302b';c.font='italic 44px "Comic Sans MS","Bradley Hand",cursive';c.fillText('R.H. 4/04  REPLACE',26,63);
 const lt=new T.CanvasTexture(card);lt.colorSpace=T.SRGBColorSpace;const lath=new T.Mesh(new T.BoxGeometry(.36,.006,.066),std({map:lt,roughness:.9}));lath.position.set(.17,.115,.27);lath.rotation.set(.16,-.45,.05);
 for(const o of [body,neck,lath])o.castShadow=true;open.add(jug,lath);
 return ()=>{lid.position.set(-.16,.17,-.62);lid.rotation.set(.62,.12,.05);bag.position.set(.10,.075,.10);bag.rotation.set(-1.5,0,.3);bag.scale.set(2.3,3.1,1);open.visible=true};
}
export async function props(scene,data,csm){
 const load=n=>new T.TextureLoader().loadAsync(assetURL('rv_'+n+'.webp')).then(t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t});
 const [G,L,road,bay,dun]=await Promise.all([geometries(T,'rv-signs'),geometries(T,'rv-life'),load('road'),load('bay'),load('dun')]);
 const mat=map=>{const m=new T.MeshStandardMaterial({map,roughness:.86,side:T.DoubleSide});csm?.setupMaterial(m);return m};
 const put=(geo,m,x,z,turn,s=1)=>{const o=new T.Mesh(geo,m);o.position.set(x,data.height(x,z)-.02,z);o.rotation.y=turn;o.scale.setScalar(s);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
 const zs=START+26;put(G.road,mat(road),roadX(zs)-3.4,zs,0);
 const B=mat(bay),D=mat(dun),herd=[];
 for(const [d,z,h,k] of [[-34,-1652,1.2,0],[-39,-1645,.7,1],[-43,-1659,1.9,0],[-47,-1640,1.35,0],[-52,-1650,.2,1],[-41,-1634,1.5,0]])herd.push(put(k?L.dun:L.bay,k?D:B,roadX(z)+d,z,h));
 return {herd};
}
