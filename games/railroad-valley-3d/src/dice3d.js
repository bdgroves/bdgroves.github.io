// Railroad Valley dice, shared by every version of the game and by the trailer renders.
//   d10 The Prospector (copper) · d12 The Basin (sandstone) · d20 The Obsidian (volcanic glass, brass numerals) · d8 The Signal (smoky amber)
// buildDie(sides) makes the Three.js model. roll(host, {die, face}) plays a short 3D roll in a small canvas
// inside `host` and resolves when the die has landed on `face` (the face is decided by the game, never by physics).
// One WebGL renderer is shared by every roll, so a page never runs out of contexts.
import * as THREE from '../vendor/three.module.js';

export const DICE={
 10:{name:'The Prospector',skill:'Mechanical',look:'copper',   font:.37,dy:.06},
 12:{name:'The Basin',     skill:'Fieldcraft',look:'sandstone',font:.34,dy:0,  r:.62},
 20:{name:'The Obsidian',  skill:'Endurance', look:'obsidian', font:.30,dy:.07,r:.66},
 8: {name:'The Signal',    skill:'Improvise', look:'amber',    font:.36,dy:.08,r:.66}};

// Dice for the other games on the page. A set gives each die a name and a plain recipe instead of one of the
// four hand-painted looks: body colours, numeral colour, metal or not, and an optional inner light.
const R_=(c1,c2,ink,o={})=>Object.assign({c1,c2,ink,metal:0,rough:.5,glow:null,grain:.5},o);
const F={4:{font:.30,dy:-.04,r:.74},6:{font:.46,dy:0,r:.58},8:{font:.36,dy:.08,r:.66},10:{font:.37,dy:.06},12:{font:.34,dy:0,r:.62},20:{font:.30,dy:.07,r:.66}};
const SETS={
 lookout:{12:['The Glass',R_('#5f7350','#33422c','#f3ead0',{rough:.42})],10:['The Osborne',R_('#d0a450','#7d5a20','#22170a',{metal:1,rough:.24})],8:['The Mic',R_('#8c2f22','#551911','#f6dcae',{rough:.3})],20:['The Ridge',R_('#8d8779','#5a554b','#1d1b17',{rough:.9,grain:1.2})],6:['The Pine',R_('#b98350','#7b4f2a','#2a170a',{rough:.6})]},
 moon:{10:['Scout Percentile',R_('#c9643a','#7a2f1c','#ffe9c8',{rough:.55,grain:1.1})]},
 rig:{6:['Relay',R_('#43525c','#232c33','#9fe7ff',{metal:.7,rough:.35,glow:'#2aa6d8'})],8:['Social',R_('#d8d4c8','#98948a','#23303a',{rough:.35})],10:['Analysis',R_('#2f5a68','#152e38','#bff6ff',{rough:.25,glow:'#2aa6d8'})],12:['Sensors',R_('#c08a35','#6d4a17','#1b1408',{metal:.8,rough:.35})],20:['Combat',R_('#2a2d30','#101214','#ff6a4a',{metal:.8,rough:.3,glow:'#e03a1c'})]},
 case:{8:['Interview',R_('#7c2f2a','#45161a','#f2dcb4',{rough:.25})],10:['Procedure',R_('#1f3a4d','#0f2230','#e8d9b0',{rough:.3})],12:['Observation',R_('#dcd2ba','#a8997a','#231d14',{rough:.6})],20:['Composure',R_('#23242a','#0d0d11','#d8b76a',{metal:.6,rough:.18})]}};
export function theme(name){const t=SETS[name];if(!t)return;for(const k in DICE)delete DICE[k];for(const k in t)DICE[k]=Object.assign({name:t[k][0],skill:'',look:t[k][1]},F[k])}

function polysFromGeometry(geo){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,groups=[];
 for(let i=0;i<p.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),c=new THREE.Vector3().fromBufferAttribute(p,i+2);
  const n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();
  let grp=groups.find(G=>G.n.dot(n)>0.999);if(!grp){grp={n,pts:[]};groups.push(grp)}
  for(const v of [a,b,c])if(!grp.pts.some(q=>q.distanceTo(v)<1e-4))grp.pts.push(v)}
 return groups.map(G=>{const ctr=G.pts.reduce((s,v)=>s.add(v),new THREE.Vector3()).multiplyScalar(1/G.pts.length);
  const e1=G.pts[0].clone().sub(ctr).normalize(),e2=new THREE.Vector3().crossVectors(G.n,e1),ang=u=>{const q=u.clone().sub(ctr);return Math.atan2(q.dot(e2),q.dot(e1))};
  return {v:G.pts.slice().sort((u,w)=>ang(u)-ang(w))}})}

function facesFor(sides){
 if(sides===10){ // pentagonal trapezohedron: apex 1, ring radius .9, ring height .10557 (planar kites), scaled .55
  const HT=1,R=0.9,C=0.10557280900008414,k5=.55,T=new THREE.Vector3(0,HT,0),B=new THREE.Vector3(0,-HT,0),U=[],L=[],F=[];
  for(let k=0;k<5;k++){const a=2*Math.PI*k/5,b=2*Math.PI*(k+.5)/5;U.push(new THREE.Vector3(R*Math.cos(a),C,R*Math.sin(a)));L.push(new THREE.Vector3(R*Math.cos(b),-C,R*Math.sin(b)))}
  for(let k=0;k<5;k++)F.push({v:[T,U[k],L[k],U[(k+1)%5]].map(v=>v.clone().multiplyScalar(k5)),apex:T.clone().multiplyScalar(k5),n:2*k+1});            // 1 3 5 7 9
  for(let j=0;j<5;j++)F.push({v:[B,L[j],U[(j+1)%5],L[(j+1)%5]].map(v=>v.clone().multiplyScalar(k5)),apex:B.clone().multiplyScalar(k5),n:10-2*((j+3)%5)}); // opposite sums to 11
  return F}
 const r=DICE[sides].r,F=polysFromGeometry({4:()=>new THREE.TetrahedronGeometry(r),6:()=>new THREE.BoxGeometry(r*1.5,r*1.5,r*1.5),8:()=>new THREE.OctahedronGeometry(r),12:()=>new THREE.DodecahedronGeometry(r),20:()=>new THREE.IcosahedronGeometry(r)}[sides]());
 // number like a real die: walk faces outward from a pole, pairing each with its opposite (sum = sides+1), alternating low and high
 const pole=new THREE.Vector3(0.15,1,0.32).normalize();
 F.forEach(f=>{f.nn=f.v.reduce((s,v)=>s.add(v),new THREE.Vector3()).normalize()});
 let i=1;for(const f of F.slice().sort((a,b)=>b.nn.dot(pole)-a.nn.dot(pole))){if(f.n)continue;const opp=F.reduce((m,g)=>g.nn.dot(f.nn)<m.nn.dot(f.nn)?g:m);
  f.n=i%2?i:sides+1-i;opp.n=sides+1-f.n;i++}
 return F}

const rnd=Math.random;
function paint(sides,n,poly,s,pct){const spec=DICE[sides],kind=spec.look,cv=()=>{const c=document.createElement('canvas');c.width=c.height=s;return c};
 const col=cv(),met=cv(),bmp=cv(),emi=cv(),x=col.getContext('2d'),m=met.getContext('2d'),b=bmp.getContext('2d'),e=emi.getContext('2d'),k=s/512;
 const path=ctx=>{ctx.beginPath();poly.forEach(([u,v],i)=>{const px=u*s,py=(1-v)*s;i?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.closePath()};
 const rim=(ctx,strokes)=>{ctx.save();path(ctx);ctx.clip();ctx.lineJoin='round';ctx.filter=`blur(${16*k}px)`;for(const [w,c] of strokes){ctx.lineWidth=w*k;ctx.strokeStyle=c;path(ctx);ctx.stroke()}ctx.filter='none';ctx.restore()};
 const label=sides===10&&pct&&n===10?'0':String(n),fs=Math.round(s*spec.font*(label.length>1?0.78:1)),cy=s*(0.5+spec.dy);
 const numeral=(ctx,fill,dx=0,dy=0)=>{ctx.font=`700 ${fs}px Georgia, "Times New Roman", serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fill;ctx.fillText(label,s/2+dx*k,cy+dy*k);
  if(n===6||n===9)ctx.fillRect(s/2-fs*0.2+dx*k,cy+fs*0.48+dy*k,fs*0.4,fs*0.065)};
 m.fillStyle='#000';m.fillRect(0,0,s,s);e.fillStyle='#000';e.fillRect(0,0,s,s);
 b.fillStyle='#fff';b.fillRect(0,0,s,s);for(let i=0;i<1500*k*k;i++){b.fillStyle=`rgba(0,0,0,${rnd()*0.06})`;b.fillRect(rnd()*s,rnd()*s,2*k,2*k)}
 if(typeof kind==='object'){const q=kind;
  const g=x.createRadialGradient(s/2,s*.5,s*.05,s/2,s*.5,s*.66);g.addColorStop(0,q.c1);g.addColorStop(1,q.c2);x.fillStyle=g;x.fillRect(0,0,s,s);
  x.filter=`blur(${16*k}px)`;for(let i=0;i<16;i++){x.globalAlpha=.10+rnd()*.14;x.fillStyle=i%2?q.c2:q.c1;x.beginPath();x.ellipse(rnd()*s,rnd()*s,(40+rnd()*110)*k,(16+rnd()*50)*k,rnd()*3,0,7);x.fill()}x.globalAlpha=1;x.filter='none';
  for(let i=0;i<900*q.grain*k;i++){x.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*.13})`;x.fillRect(rnd()*s,rnd()*s,(1+rnd()*2)*k,(1+rnd())*k)}
  rim(x,[[60,'rgba(0,0,0,.22)'],[14,'rgba(255,255,255,.16)'],[6,'rgba(0,0,0,.4)']]);
  numeral(x,'rgba(0,0,0,.35)',2,3);numeral(x,q.ink);numeral(b,'#000');m.fillStyle='#fff';m.fillRect(0,0,s,s);
  if(q.glow){e.filter=`blur(${7*k}px)`;numeral(e,q.glow);e.filter='none';numeral(e,q.glow)}
 }else if(kind==='copper'){
  const g=x.createRadialGradient(s/2,s*0.55,s*0.05,s/2,s*0.55,s*0.62);g.addColorStop(0,'#c98a5a');g.addColorStop(0.6,'#b0703f');g.addColorStop(1,'#6e4a32');x.fillStyle=g;x.fillRect(0,0,s,s);
  for(let i=0;i<260;i++){const r=(rnd()*18+4)*k,px=rnd()*s,py=rnd()*s,edge=Math.min(px,py,s-px,s-py)/s;x.fillStyle=`rgba(${60+rnd()*30},${120+rnd()*40},${105+rnd()*30},${0.22*(1-Math.min(1,edge*3.2))})`;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  for(let i=0;i<900*k;i++){x.fillStyle=`rgba(40,22,12,${rnd()*0.18})`;x.fillRect(rnd()*s,rnd()*s,(1+rnd()*2)*k,k)}
  rim(x,[[90,'rgba(70,40,22,.22)'],[46,'rgba(60,118,100,.18)'],[16,'rgba(35,22,14,.5)']]);
  x.save();path(x);x.clip();for(let i=0;i<120;i++){const j=Math.floor(rnd()*poly.length),[u1,v1]=poly[j],[u2,v2]=poly[(j+1)%poly.length],f=rnd();x.fillStyle=`rgba(${70+rnd()*30},${130+rnd()*40},${110+rnd()*30},${0.05+rnd()*0.12})`;x.beginPath();x.arc((u1+(u2-u1)*f)*s,(1-(v1+(v2-v1)*f))*s,(4+rnd()*16)*k,0,7);x.fill()}x.restore();
  numeral(x,'rgba(255,214,170,.35)',3,3);numeral(x,'#2a160c');m.fillStyle='#fff';m.fillRect(0,0,s,s);numeral(b,'#000');
 }else if(kind==='sandstone'){
  x.fillStyle='#c4835a';x.fillRect(0,0,s,s);
  x.filter=`blur(${22*k}px)`;for(let i=0;i<14;i++){const c=[[208,150,104],[176,98,64],[220,176,132],[160,84,56]][Math.floor(rnd()*4)];x.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${0.35+rnd()*0.35})`;x.beginPath();x.ellipse(rnd()*s,rnd()*s,(60+rnd()*140)*k,(40+rnd()*90)*k,rnd()*3,0,7);x.fill()}
  x.save();x.translate(s/2,s/2);x.rotate((rnd()-.5)*0.6);x.filter=`blur(${5*k}px)`;
  for(let yb=-s;yb<s;yb+=(26+rnd()*40)*k){x.fillStyle=`rgba(${rnd()<.5?'232,190,140':'140,72,44'},${0.12+rnd()*0.12})`;x.fillRect(-s,yb,2*s,(6+rnd()*16)*k)}x.restore();x.filter='none';
  const d=x.getImageData(0,0,s,s);for(let i=0;i<d.data.length;i+=4){const g=(rnd()-.5)*46;d.data[i]+=g;d.data[i+1]+=g*.85;d.data[i+2]+=g*.7}x.putImageData(d,0,0);
  for(let i=0;i<260;i++){x.fillStyle=`rgba(70,36,20,${0.25+rnd()*0.4})`;x.beginPath();x.arc(rnd()*s,rnd()*s,(0.8+rnd()*2.4)*k,0,7);x.fill()}
  rim(x,[[80,'rgba(110,60,34,.25)'],[22,'rgba(70,38,24,.45)']]);
  numeral(x,'rgba(255,230,190,.45)',2,3);numeral(x,'#4a2414');
  {const d=b.getImageData(0,0,s,s);for(let i=0;i<d.data.length;i+=4){const v=200+rnd()*55;d.data[i]=d.data[i+1]=d.data[i+2]=v}b.putImageData(d,0,0)}numeral(b,'#000');
 }else if(kind==='obsidian'){
  x.fillStyle='#0b0a0c';x.fillRect(0,0,s,s);x.save();x.translate(s*(0.3+rnd()*0.4),s*(0.3+rnd()*0.4));
  for(let r=20*k;r<s*1.2;r+=(10+rnd()*14)*k){x.strokeStyle=`rgba(${60+rnd()*30},${55+rnd()*25},${70+rnd()*30},${0.05+rnd()*0.07})`;x.lineWidth=(2+rnd()*4)*k;x.beginPath();x.ellipse(0,0,r,r*0.7,0.4,0,7);x.stroke()}x.restore();
  for(let i=0;i<40;i++){x.fillStyle=`rgba(120,110,140,${rnd()*0.05})`;x.beginPath();x.arc(rnd()*s,rnd()*s,rnd()*40*k,0,7);x.fill()}
  numeral(x,'#3a2a10',2,2);numeral(x,'#c9a14a');numeral(m,'#fff');numeral(b,'#000');
 }else{ // amber
  const g=x.createRadialGradient(s/2,cy,s*0.05,s/2,s/2,s*0.7);g.addColorStop(0,'#e0a040');g.addColorStop(0.7,'#a2621c');g.addColorStop(1,'#5a3410');x.fillStyle=g;x.fillRect(0,0,s,s);
  x.filter=`blur(${18*k}px)`;for(let i=0;i<16;i++){x.fillStyle=`rgba(40,22,10,${0.10+rnd()*0.18})`;x.beginPath();x.ellipse(rnd()*s,rnd()*s,(40+rnd()*120)*k,(14+rnd()*40)*k,rnd()*3,0,7);x.fill()}x.filter='none';
  rim(x,[[60,'rgba(50,28,10,.35)']]);
  numeral(x,'#ffe2a0');const ge=e.createRadialGradient(s/2,cy,0,s/2,cy,s*0.5);ge.addColorStop(0,'#7a4512');ge.addColorStop(0.65,'#3c1f08');ge.addColorStop(1,'#140803');e.fillStyle=ge;e.fillRect(0,0,s,s);
  e.filter=`blur(${6*k}px)`;numeral(e,'#ffb040');e.filter='none';numeral(e,'#ffd890');numeral(b,'#000');
 }
 const T=c=>new THREE.CanvasTexture(c),ct=T(col),et=T(emi);ct.colorSpace=et.colorSpace=THREE.SRGBColorSpace;
 return {map:ct,metal:T(met),bump:T(bmp),emi:et}}

function material(look,L){
 if(typeof look==='object')return new THREE.MeshPhysicalMaterial({map:L.map,metalness:look.metal,roughness:look.rough,clearcoat:look.rough<.45?.6:.15,clearcoatRoughness:.2,envMapIntensity:look.metal?1.7:1,bumpMap:L.bump,bumpScale:1.8,emissive:new THREE.Color(look.glow?0xffffff:0),emissiveMap:look.glow?L.emi:null,emissiveIntensity:1.1});
 switch(look){
  case 'copper':return new THREE.MeshPhysicalMaterial({map:L.map,metalness:1,roughness:.26,envMapIntensity:2,clearcoat:.25,clearcoatRoughness:.35,bumpMap:L.bump,bumpScale:2.2});
  case 'sandstone':return new THREE.MeshStandardMaterial({map:L.map,metalness:0,roughness:.9,envMapIntensity:.8,bumpMap:L.bump,bumpScale:3.5});
  case 'obsidian':return new THREE.MeshPhysicalMaterial({map:L.map,metalness:1,metalnessMap:L.metal,roughness:.05,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.0,bumpMap:L.bump,bumpScale:1.2,ior:1.49});
  default:return new THREE.MeshPhysicalMaterial({map:L.map,metalness:0,roughness:.18,clearcoat:.8,clearcoatRoughness:.1,transmission:.25,thickness:.8,ior:1.54,attenuationColor:new THREE.Color(0x8a4a10),attenuationDistance:.6,
   emissive:new THREE.Color(0xffffff),emissiveMap:L.emi,emissiveIntensity:2.2,envMapIntensity:1.2,bumpMap:L.bump,bumpScale:.8});
 }}

// The model. tex = face texture size (512 for film, 256 in the game).
export function buildDie(sides,{tex=512,transmission=true,pct=false}={}){
 const spec=DICE[sides];if(!spec)throw new Error('this set has no d'+sides);
 const faces=facesFor(sides);
 const got=faces.map(f=>f.n).sort((a,b)=>a-b).join();if(got!==Array.from({length:sides},(_,i)=>i+1).join())throw new Error('numbering '+got);
 const group=new THREE.Group(),normals={},ups={};
 for(const f of faces){const vs=f.v,ctr=vs.reduce((s,v)=>s.add(v),new THREE.Vector3()).multiplyScalar(1/vs.length);
  const n=new THREE.Vector3().subVectors(vs[1],vs[0]).cross(new THREE.Vector3().subVectors(vs[2],vs[0])).normalize();if(n.dot(ctr)<0)n.negate();
  const up=new THREE.Vector3().subVectors(f.apex||vs[0],ctr);up.sub(n.clone().multiplyScalar(up.dot(n))).normalize();const right=new THREE.Vector3().crossVectors(up,n).normalize();
  const pts=vs.map(p=>{const q=p.clone().sub(ctr);return [q.dot(right),q.dot(up)]}),ext=Math.max(...pts.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))))*1.02;
  const tri=[];for(let i=1;i<vs.length-1;i++)tri.push(vs[0],vs[i],vs[i+1]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(tri.flatMap(p=>[p.x,p.y,p.z]),3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(tri.flatMap(p=>{const q=p.clone().sub(ctr);return [0.5+q.dot(right)/(2*ext),0.5+q.dot(up)/(2*ext)]}),2));g.computeVertexNormals();
  const mat=material(spec.look,paint(sides,f.n,pts.map(([u,v])=>[0.5+u/(2*ext),0.5+v/(2*ext)]),tex,pct));if(!transmission&&mat.transmission)mat.transmission=0;if(sides===10)mat.side=THREE.DoubleSide;   // the kites' winding varies; double-siding keeps every face solid
  const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;group.add(mesh);normals[f.n]=n;ups[f.n]=up}
 group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(faces.flatMap(f=>f.v.flatMap((v,i)=>[v,f.v[(i+1)%f.v.length]]))),
  new THREE.LineBasicMaterial({color:{copper:0x3b2416,sandstone:0x5a3220,obsidian:0x8a7040,amber:0x3a200a}[spec.look]||0x120e0a,transparent:true,opacity:spec.look==='obsidian'?.35:.5})));
 const inr=faces[0].v[0].dot(normals[faces[0].n]),size=Math.max(...faces.flatMap(f=>f.v.map(v=>v.length())));
 // orientation with `face` up and its numeral upright for a camera looking toward −z, plus `yaw`
 const landing=(face,yaw=0.18)=>{const q=new THREE.Quaternion().setFromUnitVectors(normals[face].clone(),new THREE.Vector3(0,1,0));
  const u=ups[face].clone().applyQuaternion(q);q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(u.x,-u.z)+yaw));return q};
 return {group,normals,ups,inr,size,spec,landing}}

// A daylight sky for the metal and glass to reflect.
export function skyEnvironment(renderer,night=false){const s=new THREE.Scene(),g=new THREE.SphereGeometry(50,48,24),c=[],pos=g.attributes.position;
 const hz=new THREE.Color(night?0x1c2638:0xffc98e),zen=new THREE.Color(night?0x070a14:0xb9c4d6),gr=new THREE.Color(night?0x0c0b0a:0x7a6248);
 for(let i=0;i<pos.count;i++){const y=pos.getY(i)/50,col=y>0?hz.clone().lerp(zen,Math.pow(Math.max(0,y),0.6)):gr;c.push(col.r,col.g,col.b)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const sun=new THREE.Mesh(new THREE.SphereGeometry(5,16,8),new THREE.MeshBasicMaterial({color:night?new THREE.Color(3,3.4,4.2):new THREE.Color(22,15,9)}));sun.position.set(-30,12,-25);s.add(sun);
 const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(s,0.02).texture;pm.dispose();return t}

// ---- the in-game roll -------------------------------------------------------------------------------
let R=null;const models={};
function stage(){if(R)return R;
 const canvas=document.createElement('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setClearColor(0x000000,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.environment=skyEnvironment(renderer);
 const sun=new THREE.DirectionalLight(0xffd6a0,2.6);sun.position.set(-3,4,2);scene.add(sun);scene.add(new THREE.HemisphereLight(0x8fa3c0,0x4a3422,0.5));
 const rim=new THREE.DirectionalLight(0x9fb8ff,1.0);rim.position.set(3,2,-2);scene.add(rim);
 const glow=new THREE.PointLight(0xffa040,0,2,1.6);scene.add(glow);
 const camera=new THREE.PerspectiveCamera(28,1,.1,30);
 return R={renderer,scene,camera,glow}}
export function supported(){try{const c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){return false}}

// roll(host, {die:10, face:2, ms:1500, px:96, onHit}) → Promise. Replaces host's children with the canvas.
export function roll(host,{die,face,ms=1500,px=96,onHit,slot=''}={}){
 const st=stage(),mk=slot+die,M=models[mk]||(models[mk]=buildDie(die,{tex:256,pct:!!slot}));
 for(const k in models)models[k].group.visible=false;if(!M.group.parent)st.scene.add(M.group);M.group.visible=true;
 const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(px*dpr);
 const out=document.createElement('canvas');out.width=out.height=W;out.style.width=out.style.height=px+'px';out.className='die3d';out.setAttribute('role','img');
 out.setAttribute('aria-label',`${M.spec.name} d${die} rolling`);host.replaceChildren(out);const ctx=out.getContext('2d');
 const qEnd=M.landing(face),axis=new THREE.Vector3(0.8,0.35,0.5).normalize(),SPIN=5*Math.PI,ease=t=>1-Math.pow(1-t,3);
 const hops=[[0,.34,.55],[.34,.58,.25],[.58,.74,.09],[.74,.84,.02]];const hits=hops.map(h=>h[1]);let hit=0;
 const d=M.size*5.3;
 const glowing=M.spec.look==='amber';
 const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const draw=t=>{const tr=Math.min(1,t/0.9);let y=0;for(const [a,b,h] of hops)if(t>=a&&t<b){const u=(t-a)/(b-a);y=4*h*u*(1-u)}
  for(const k in models)models[k].group.visible=models[k]===M;   // one renderer, several dice: show only this one
  st.camera.position.set(0.15*d,0.86*d,0.5*d);st.camera.lookAt(0,M.inr,0);st.glow.intensity=glowing?2.2:0;
  M.group.position.set(-0.6*M.size*(1-ease(tr)),M.inr+y,0);st.glow.position.set(M.group.position.x,M.inr+y+0.05,0);
  M.group.quaternion.copy(qEnd).multiply(new THREE.Quaternion().setFromAxisAngle(axis,SPIN*Math.pow(1-ease(tr),1.6)));
  if(st.renderer.domElement.width!==W)st.renderer.setSize(W,W,false);
  st.renderer.render(st.scene,st.camera);ctx.clearRect(0,0,W,W);
  ctx.fillStyle='rgba(40,28,16,.22)';ctx.beginPath();ctx.ellipse(W/2,W*0.64,W*0.3*(1-y*0.6),W*0.06*(1-y*0.6),0,0,7);ctx.fill();   // contact shadow
  ctx.drawImage(st.renderer.domElement,0,0)};
 return new Promise(res=>{if(reduce){draw(1);out.setAttribute('aria-label',`${M.spec.name} d${die}: ${face}`);res(face);return}
  const t0=performance.now();const step=now=>{if(!out.isConnected){res(face);return}const t=Math.min(1,(now-t0)/ms);
   while(hit<hits.length&&t>=hits[hit]){hit++;onHit&&onHit(hit)}draw(t);
   if(t<1)requestAnimationFrame(step);else{out.setAttribute('aria-label',`${M.spec.name} d${die}: ${face}`);res(face)}};requestAnimationFrame(step)})}
