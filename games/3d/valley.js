/* ============================================================
   RAILROAD VALLEY in 3D

   You stand at the real coordinates. The ranges on the horizon are the
   ranges that are on that horizon, the light is where the sun is at
   that hour, and when you walk somewhere the camera goes there over the
   ground in between. The game decides everything; this only shows it.

   PLACES says what is at each of the thirty-seven, and where to stand.
   A shot is [eye x, eye y, eye z,  look x, look y, look z,  lens].
   ============================================================ */
import { THREE, tex, baked, puffTexture, ease, lerp } from './stage.js';
import { land, mesh } from './valley-land.js';
import { play } from './valley-play.js';

const D=Math.PI/180, TAU=Math.PI*2;
/* metres east and south of the Jeep, from the game's own latitudes and longitudes */
export const XZ={ jeep:[0,0],playa_n:[-2397,-9290],playa_c:[-4508,-3713],calib:[4526,-19930],playa_s:[-5455,4179],mudflat:[-8147,-1225],baj_w:[-12705,-2279],wash_w:[-14577,2071],pancake:[-18348,-5727],spring_w:[-17820,-6214],baj_e:[10040,-1031],wash_e:[12888,2256],grant:[17474,-4059],mine:[15924,-5005],headframe:[14776,-5764],homestead:[6466,5792],well:[6121,6130],corral:[7157,5116],cow:[3612,8163],trough:[1974,9962],mill_s:[-300,12300],mill_n:[-4615,-11925],tank_e:[7282,1674],pipeline:[-489,9107],balloon:[-7701,-7446],cache:[13500,-8900],sensor:[-3543,3155],boundary:[-9878,14333],knob_n:[47,-13203],knob_s:[8377,9435],saddle:[19527,-3828],twotrack_n:[1094,-15775],twotrack_s:[-2916,10915],graded:[7073,-24739],us6:[12918,-35200],truck:[-11528,-6067],nyala:[19233,27242],lid:[-3543,1155] };

const KIT={ // two ground textures, balance, brush far, plants near, stones, which plants
  playa:{g:['playa','sand'],b:.64,veg:0,n:0,s:14,sp:[1]}, crust:{g:['playa','gravel'],b:.56,veg:.13,n:190,s:40,sp:[1,1,3]}, flat:{g:['gravel','sand'],b:.50,veg:.32,n:1100,s:90,sp:[1,1,0,3]},
  baj:{g:['gravel','sand'],b:.58,veg:.44,n:1900,s:230,sp:[0,0,1,2,3]}, wash:{g:['sand','gravel'],b:.60,veg:.36,n:1100,s:420,sp:[2,2,0,3]}, ridge:{g:['rock','gravel'],b:.60,veg:.34,n:900,s:700,sp:[0,0,1,3],tree:1}, high:{g:['rock','gravel'],b:.60,veg:.40,n:900,s:700,sp:[0,3,0],tree:60} };
const FILE={ jeep:'jeep', truck:'truck', white:'truck', mill:'mill', mill_wheel:'mill', mill_vane:'mill', tank:'mill', ruin:'ruin', well:'ruin', corral:'ruin', tree:'tree', adit:'mine', headframe:'mine', calib:'calib', cairn:'cairn', can:'cairn', stash:'cairn', shaft:'dig', dig:'dig', foil:'bits', sonde:'bits', tanke:'bits', scar:'bits', cow:'bits', bsign:'signs', us6:'signs', nyala:'signs', road:'signs', snake:'life', raven:'life', bay:'life', dun:'life', steer:'life', plane:'plane' };
const GLOSS={ jeep:.42, truck:.10, white:.7, tank:.22, mill:.2, mill_vane:.3, mill_wheel:.3, foil:1.5, plane:.6, calib:.35, shaft:.22, snake:.12, raven:.07, can:.1, dig:.05 };

const PLACES={
  jeep:{k:'flat',flat:7,road:[1,20],props:[['jeep',0,0,110]],shot:[-5.6,1.65,3.9, .6,.95,-.3,50]},
  playa_n:{k:'playa',yaw:62}, playa_c:{k:'crust',yaw:88}, playa_s:{k:'crust',yaw:112}, mudflat:{k:'playa',yaw:255,wet:[3,-9,6,.0],mud:1},
  calib:{k:'playa',flat:26,props:[['calib',0,-7,0]],fence:1,shot:[-3.4,1.65,3.4, 1.2,2.7,-8,58]},
  baj_w:{k:'baj',yaw:278}, wash_w:{k:'wash',yaw:300}, pancake:{k:'high',yaw:96,p:-7}, spring_w:{k:'wash',yaw:318,flat:5,wet:[-1.5,-9,7,1],green:1,water:[-1.7,-6.3,.02],shot:[2.6,1.7,1.5, -1.4,.6,-8,54]},
  baj_e:{k:'baj',yaw:74}, wash_e:{k:'wash',yaw:58}, grant:{k:'high',yaw:275,p:-7}, saddle:{k:'high',yaw:268,p:-8},
  mine:{k:'ridge',flat:11,props:[['adit',3.4,-.85,76]],shot:[-4.46,1.7,4.41, 2.89,1.5,-.82,54]},
  headframe:{k:'ridge',flat:7,props:[['headframe',0,0,15]],shot:[4.8,1.65,6.6, -.3,2.2,0,54]},
  homestead:{k:'baj',flat:10,props:[['ruin',0,0,-12],['tree',-7.6,-6.2,0]],shot:[3.4,1.7,10.4, -2.4,3.3,-2.4,60]},
  well:{k:'baj',flat:5,props:[['well',0,0,30]],shot:[2.1,1.6,2.4, 0,.62,0,50]},
  corral:{k:'baj',flat:10,props:[['corral',0,0,0]],shot:[-6.0,1.7,11.2, .4,.9,0,54]},
  cow:{k:'baj',yaw:150,herd:['steer',6,26,150]},
  trough:{k:'baj',flat:5,props:[['tank',0,0,0]],water:[0,0,.44],shot:[-2.6,1.65,3.4, .3,.5,-.3,52]},
  mill_s:{k:'baj',flat:6,props:[['mill',0,0,0],['tank',3.7,1.2,0]],mill:1,water:[3.7,1.2,.34],shot:[10.4,1.6,8.6, .8,5.0,0,58]},
  mill_n:{k:'crust',flat:6,props:[['mill',0,0,0],['tank',3.7,1.2,0]],mill:1,water:[3.7,1.2,.3],shot:[9.4,1.6,9.8, .8,5.0,0,58]},
  tank_e:{k:'baj',flat:4,props:[['tanke',0,0,0]],shot:[-2.6,1.65,2.9, .2,.25,0,50]},
  pipeline:{k:'baj',flat:6,props:[['scar',0,0,8]],shot:[-2.2,1.65,6.5, .6,.5,-3,54]},
  balloon:{k:'crust',flat:4,props:[['foil',0,0,25],['sonde',1.9,.7,40]],shot:[1.2,1.6,3.6, .5,.12,0,50]},
  cache:{k:'ridge',flat:3.5,props:[['cairn',0,0,-30]],shot:[2.2,1.65,1.9, -.4,.62,-.2,54]},
  sensor:{k:'crust',flat:5,line:1,shot:[-.7,1.65,5.2, .1,.0,-3,54]},
  boundary:{k:'baj',flat:3,props:[['bsign',0,0,180]],shot:[-.9,1.62,-3.3, .15,1.22,0,50]},
  knob_n:{k:'crust',yaw:20,p:-5}, knob_s:{k:'ridge',yaw:318,p:-7},
  twotrack_n:{k:'flat',road:[1,18],yaw:18}, twotrack_s:{k:'flat',road:[1,200],yaw:200},
  graded:{k:'flat',road:[2,28],props:[['road',6.6,-7,28]],yaw:28}, us6:{k:'flat',road:[3,214],props:[['us6',-12.6,4.8,-146]],yaw:225,p:-3}, nyala:{k:'baj',road:[2,75],props:[['nyala',1.5,-9.0,18]],shot:[-1.2,1.65,-2.0, 2.0,1.2,-9,54]},
  truck:{k:'baj',flat:7,props:[['truck',0,0,105]],shot:[4.9,1.65,3.5, .1,.88,-.1,50]},
  lid:{k:'crust',flat:4,props:[['shaft',0,0,0]],hole:[0,0,.6],shot:[1.7,1.7,2.4, 0,.1,-.25,52]}
};

export default async function(api){
  const { camera, renderer, look, reduce, small }=api, L=await land(api), U=L.U, near=L.nearScene, farS=L.farScene;
  near.add(new THREE.Group()); const props=new THREE.Group(), extra=new THREE.Group(), distant=new THREE.Group(); near.add(props,extra); farS.add(distant);

  /* ---------- textures underfoot, loaded as the ground calls for them ---------- */
  const TX={}, AVG={ playa:[.230,.199,.151], gravel:[.277,.195,.145], sand:[.312,.230,.173], rock:[.301,.267,.220] };
  const ground=n=> TX[n]||(TX[n]=Promise.all([tex('rv-'+n),tex('rv-'+n+'-n')]).then(([a,b])=>{ for(const t of [a,b]){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; } b.colorSpace=THREE.NoColorSpace; return [a,b]; }));
  /* ---------- models, likewise ---------- */
  const files={}, made={}, texs={}; const file=f=> files[f]||(files[f]=mesh('rv-'+f)); const tx=n=> texs[n]||(texs[n]=tex('rv_'+n));
  const canvasTex=(w,h,fn,rep)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; if(rep) t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  let leafT=null; const leafTex=()=> leafT||(leafT=canvasTex(256,256,(x)=>{ let s=5; const R=()=>{ s=(s*16807)%2147483647; return s/2147483647; }; for(let i=0;i<46;i++){ const a=R()*TAU, r=Math.sqrt(R())*100, z=15+R()*11, g=80+R()*70|0; x.save(); x.translate(128+r*Math.cos(a),128+r*Math.sin(a)); x.rotate(R()*TAU); x.fillStyle=`rgb(${g*.86|0},${g+18|0},${g*.36|0})`; x.beginPath(); x.moveTo(0,z); x.bezierCurveTo(z*1.05,z*.1,z*.6,-z*.8,0,-z*.62); x.bezierCurveTo(-z*.6,-z*.8,-z*1.05,z*.1,0,z); x.fill(); x.strokeStyle='rgba(225,230,150,.5)'; x.lineWidth=1; x.beginPath(); x.moveTo(0,z); x.lineTo(0,-z*.5); x.stroke(); x.restore(); } }));
  const leafMat=()=> new THREE.ShaderMaterial({ uniforms:Object.assign({ map:{value:leafTex()} },U), side:THREE.DoubleSide, alphaToCoverage:true,
    vertexShader:'uniform float time; varying vec2 u; varying vec3 P,N; varying float k; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); float g=sin(time*.9+w.x*.5)*.5+.5; w.x+=(sin(time*3.1+w.y*3.+w.x*2.)*.035+sin(time*1.2+w.x)*.05)*g; w.y+=sin(time*4.3+w.z*4.)*.02*g; k=fract(sin(floor(position.x*7.)+floor(position.z*5.)*3.)*437.); P=w.xyz; N=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform sampler2D map; varying vec2 u; varying vec3 P,N; varying float k;\n'+L.LIGHT+L.PSHADOW+'void main(){ vec4 t=texture2D(map,u); float a=clamp((t.a-.45)/max(fwidth(t.a),.0001)+.5,0.,1.); if(a<.1) discard; vec3 v=normalize(eye-P), n=normalize(N); float s=dot(n,sun), sh=mix(.35,1.,propShade(P,v)); vec3 l=sunC*sh*(.18+.55*abs(s)+.45*max(0.,-s*sign(dot(n,v))))+skyC*(.55+.3*n.y); float g=dot(t.rgb,vec3(.3,.6,.1)); vec3 o=mix(vec3(g)*vec3(.98,1.02,.62),t.rgb,.38)*.62*(.70+.6*k)*(l+torch(P,v)); gl_FragColor=vec4(fin(air(o,P)),a);\n#include <colorspace_fragment>\n}' });
  async function make(name){
    const G=await file(FILE[name]), t=await tx(name), g=new THREE.Group(), m=new THREE.Mesh(G[name],L.lit(t,{gloss:GLOSS[name]||0, rock:name==='adit'?.5:0})); m.frustumCulled=false; g.add(m); g.userData.m=m;
    if(G[name+'_glass']){ const q=new THREE.Mesh(G[name+'_glass'],L.glassMat); if(!q.geometry.attributes.normal) q.geometry.computeVertexNormals(); q.renderOrder=3; g.add(q); }
    if(name==='truck') for(const c of g.children) c.scale.z=-1;            // driver on the left
    if(G[name+'w']) g.add(new THREE.Mesh(G[name+'w'],L.lit(await tx(name+'w'))));
    if(name==='tree'){ const q=new THREE.Mesh(G.leaves,leafMat()); g.add(q); g.scale.setScalar(1.32); }
    if(name==='mill'){ const w=new THREE.Mesh(G.mill_wheel,L.lit(await tx('mill_wheel'),{gloss:.3})), v=new THREE.Mesh(G.mill_vane,L.lit(await tx('mill_vane'),{gloss:.3})), h=new THREE.Group(); h.position.y=9.25; w.position.x=.35; h.add(w,v); g.add(h); g.userData.head=h; g.userData.wheel=w; }
    return g;
  }
  const prop=n=> made[n]||(made[n]=make(n));

  /* ---------- water, chain link, the line in the crust ---------- */
  const waterM=new THREE.ShaderMaterial({ uniforms:Object.assign({ foul:{value:1} },U), vertexShader:'varying vec3 P; void main(){ vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform float foul; varying vec3 P;\n'+L.NOISE+L.LIGHT+'void main(){ vec3 v=normalize(eye-P); vec2 q=P.xz*5.; vec3 n=normalize(vec3((nz(q+time*.7)-.5)*.09,1.,(nz(q.yx*1.3-time*.6)-.5)*.09)); vec3 r=reflect(-v,n); float f=.04+.96*pow(1.-max(0.,dot(n,v)),5.); vec3 s=mix(hazeAt(r),zen,1.-exp(-max(0.,r.y)*4.6)); vec3 b=mix(vec3(.02,.045,.05),mix(vec3(.022,.034,.012),vec3(.060,.080,.022),smoothstep(.45,.7,nz(P.xz*3.)*.7+nz(P.xz*14.)*.4)),foul)*(sunC*max(0.,sun.y)*.5+skyC); vec3 o=mix(b,s,f)+sunC*pow(max(0.,dot(r,sun)),700.)*7.; gl_FragColor=vec4(fin(o),1.);\n#include <colorspace_fragment>\n}' });
  const water=new THREE.Mesh(new THREE.CircleGeometry(1.5,40).rotateX(-Math.PI/2),waterM); water.visible=false; near.add(water);
  const linkT=canvasTex(64,64,x=>{ x.strokeStyle='#c9cbc8'; x.lineWidth=3.2; for(const [a,b,c,d] of [[-8,24,40,72],[24,-8,72,40],[40,-8,-8,40],[72,24,24,72]]){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); } },true);
  const link=new THREE.Mesh(new THREE.PlaneGeometry(24,2.4),new THREE.ShaderMaterial({ uniforms:Object.assign({ map:{value:linkT} },U), side:THREE.DoubleSide, transparent:true, depthWrite:false, vertexShader:'varying vec2 u; varying vec3 P; void main(){ u=uv*vec2(400.,40.); vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader:'uniform sampler2D map; varying vec2 u; varying vec3 P;\n'+L.LIGHT+'void main(){ float a=texture2D(map,u).a; float r=length(P-eye); a=mix(a,.18,smoothstep(3.,14.,r)); gl_FragColor=vec4(fin(vec3(.42,.43,.42)*(sunC*.35+skyC)+torch(P,normalize(eye-P))*.5),a);\n#include <colorspace_fragment>\n}' })); link.position.set(0,1.22,-7); link.visible=false; link.renderOrder=4; near.add(link);
  const seam=new THREE.Mesh(new THREE.PlaneGeometry(1.5,46,1,90).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:U, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8, vertexShader:'varying vec3 P; varying vec2 u; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader:'varying vec3 P; varying vec2 u;\n'+L.NOISE+L.LIGHT+'void main(){ float x=(u.x-.5)*1.5+(nz(vec2(P.z*1.4,2.))-.5)*.10; float e=abs(x); float d=smoothstep(.30,.16,e)*(.45+.55*nz(P.xz*7.)); float lip=smoothstep(.10,.0,abs(e-.31)); float k=smoothstep(0.,.10,u.y)*smoothstep(1.,.82,u.y); vec3 c=mix(vec3(.10,.085,.065),vec3(.46,.40,.31),lip); gl_FragColor=vec4(fin(air(c*(sunC*max(0.,sun.y)+skyC),P)),max(d*.62,lip*.55*nz(P.xz*4.))*k);\n#include <colorspace_fragment>\n}' })); seam.position.y=.012; seam.visible=false; near.add(seam);

  /* ---------- brush, trees, greens ---------- */
  const scrub=L.sprites(await tex('rv-scrub'),2,2,2000); near.add(scrub.mesh); L.grS.add(scrub.shade); let trees=null, reeds=null;
  const treesReady=()=> trees?Promise.resolve():tex('rv-juniper').then(t=>{ trees=L.sprites(t,2,1,130); near.add(trees.mesh); L.grS.add(trees.shade); });
  function rng(s){ return ()=>{ s=(s*16807)%2147483647; return s/2147483647; }; }
  let nowPlace='', S0=null;
  const camPath=[];
  function scatter(id, P, K){
    const R=rng(1+[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)%99991>>>0||7), out=[], shots=[P.shot||[0,0,0]], fl=P.flat||0, rd=P.road&&[Math.sin(P.road[1]*D),-Math.cos(P.road[1]*D),P.road[0]===1?1.7:P.road[0]===2?5.6:7.4];
    const bad=(x,z,s)=>{ if(id==='mine'&&x*.97-z*.242>2.2&&Math.abs(x*.242+z*.97)<13&&x<16) return true; if(rd && Math.abs(-x*rd[1]+z*rd[0])<rd[2]) return true; if(fl && Math.hypot(x,z)<fl*(id==='calib'?1.4:.80)) return true; for(const q of shots) if(Math.hypot(x-q[0],z-q[2])<1.7+s) return true; if(P.shot && s>.2){ const a=[P.shot[3]-P.shot[0],P.shot[5]-P.shot[2]], l=Math.hypot(...a), t=((x-P.shot[0])*a[0]+(z-P.shot[2])*a[1])/l, o=Math.abs((x-P.shot[0])*a[1]-(z-P.shot[2])*a[0])/l; if(t>0&&t<l&&o<1.4+s) return true; } return false; };
    const n=small?K.n*.7:K.n; for(let i=0,g=0;i<n&&g<n*4;g++){ const r=3.2+Math.pow(R(),1.55)*235, a=R()*TAU, x=r*Math.sin(a), z=r*Math.cos(a), sp=K.sp[(R()*K.sp.length)|0], h=(sp===3?.30:.38)+R()*(sp===2?.55:sp===0?.62:.42); if(bad(x,z,h*.6)) continue; out.push([x,L.Y(x,z)-.03,z,h*1.18,sp,(R()<.5?-1:1)*(sp===3?1.0:1.55),R()]); i++; }
    if(id==='spring_w') for(let i=0;i<150;i++){ const a=R()*TAU, r=Math.sqrt(R())*6.6, x=-1.5+r*Math.sin(a), z=-9+r*Math.cos(a); out.push([x,L.Y(x,z)-.03,z,.55+R()*.8,R()<.35?1:3,1.2*(R()<.5?-1:1),.3+R()*.5,Math.hypot(x+1.7,z+6.3)<1.7?-1:.85]); }
    scrub.set(out.filter(q=>q[7]!==-1));
    const T=[]; if(K.tree){ const m=K.tree>10?120:26; for(let i=0,g=0;i<m&&g<900;g++){ const r=13+Math.pow(R(),1.3)*280, a=R()*TAU, x=r*Math.sin(a), z=r*Math.cos(a), h=2.4+R()*3.2; if(bad(x,z,h*.5)) continue; if(P.yaw!==undefined && r<60){ const dd=Math.abs(((Math.atan2(x,-z)/D-P.yaw+540)%360)-180); if(dd<26) continue; } T.push([x,L.Y(x,z)-.1,z,h,R()*2|0,(R()<.5?-1:1)*1.0,R()]); i++; } }
    if(T.length) treesReady().then(()=>{ if(nowPlace===id){ trees.set(T); shade(); } }); else if(trees) trees.set([]);
    const M=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), v=new THREE.Vector3(), sc=new THREE.Vector3(); let c=0; const lim=Math.min(L.NROCK,small?K.s*.6:K.s); for(let g=0;c<lim&&g<lim*5;g++){ const r=1.6+Math.pow(R(),1.9)*120, a=R()*TAU, x=r*Math.sin(a), z=r*Math.cos(a), big=R()<.06, s=(big?.22:.035)+Math.pow(R(),2.4)*(big?.55:.16)*(K===KIT.ridge||K===KIT.high||K===KIT.wash?1.5:1); if(bad(x,z,s)) continue; e.set(R()*.5,R()*TAU,R()*.5); M.compose(v.set(x,L.Y(x,z)+s*.10,z),q.setFromEuler(e),sc.set(s*(.8+R()*.6),s*(.6+R()*.4),s)); L.rocks.setMatrixAt(c++,M); } L.rocks.count=c; L.rocks.instanceMatrix.needsUpdate=true;
  }

  /* ---------- dust, bees, smoke, lights ---------- */
  const puff=puffTexture(), MX=460, pg=new THREE.InstancedBufferGeometry(); { const q=new THREE.PlaneGeometry(1,1); pg.index=q.index; pg.setAttribute('position',q.attributes.position); pg.setAttribute('uv',q.attributes.uv); }
  const ip=new THREE.InstancedBufferAttribute(new Float32Array(MX*4),4), ic=new THREE.InstancedBufferAttribute(new Float32Array(MX*4),4); pg.setAttribute('ip',ip); pg.setAttribute('ic',ic);
  const puffs=new THREE.Mesh(pg,new THREE.ShaderMaterial({ uniforms:Object.assign({ map:{value:puff} },U), transparent:true, depthWrite:false, vertexShader:'attribute vec4 ip,ic; varying vec2 u; varying vec4 c; varying vec3 P; void main(){ c=ic; u=uv; P=ip.xyz; float a=ip.x*7.+ip.y; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; vec4 p=viewMatrix*vec4(ip.xyz,1.); p.xy+=q*ip.w; gl_Position=projectionMatrix*p; }',
    fragmentShader:'uniform sampler2D map; varying vec2 u; varying vec4 c; varying vec3 P;\n'+L.LIGHT+'void main(){ float a=texture2D(map,u).a; vec3 l=c.r<0.?vec3(-c.r*60.,-c.g*60.,-c.b*60.):c.rgb*(sunC*.5+skyC); gl_FragColor=vec4(fin(c.r<0.?l/expo:air(l,P)),a*c.a);\n#include <colorspace_fragment>\n}' })); puffs.frustumCulled=false; puffs.renderOrder=6; puffs.visible=false;
  const setPuffs=(list,sc)=>{ const n=Math.min(MX,list.length); for(let i=0;i<n;i++){ const p=list[i]; ip.setXYZW(i,p[0],p[1],p[2],p[3]); ic.setXYZW(i,p[4],p[5],p[6],p[7]); } pg.instanceCount=n; puffs.visible=n>0; if(puffs.parent!==sc) sc.add(puffs); ip.needsUpdate=ic.needsUpdate=true; };

  /* ---------- below ground ---------- */
  const under=new THREE.Scene(), UG={};
  const bottle=(o)=> new THREE.ShaderMaterial({ uniforms:Object.assign({ mine:{value:o.mine}, s1:{value:o.s1}, s0:{value:o.s0}, per:{value:o.per||0} },U), side:THREE.DoubleSide, vertexShader:'varying vec2 u; varying vec3 P,N; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; N=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform float mine,s1,s0,per; varying vec2 u; varying vec3 P,N;\n'+L.NOISE+L.LIGHT+`void main(){ float s=u.x*32., side=step(.5,u.y), z=fract(u.y*2.)*16.; vec3 n=normalize(N), v=normalize(eye-P); if(dot(n,v)<0.) n=-n; vec3 tx=normalize(dFdx(P)*dFdy(u).x-dFdy(P)*dFdx(u).x), up=vec3(0.,1.,0.); tx=normalize(vec3(n.z,0.,-n.x));
      float first=mine*step(side,.5)*step(s,3.35)*step(2.42,s); float jit=mix(.010,.05,mine)+first*.22; float ph=mix(.0745,.080,mine), pw=mix(.082,.088,mine); float row=floor(z/ph); vec2 g=vec2(s/pw+.5*mod(row,2.),z/ph); vec2 id=floor(g); if(per>0.) id.x=mod(id.x,per); vec2 f=(fract(g)-.5)*vec2(pw,ph); float h1=hh(id+side*31.), h2=hh(id+7.3), h3=hh(id+19.1); f-=(vec2(h2,h3)-.5)*mix(.004,.013,mine+first);
      float zz=(row+.5)*ph, zc=zz+(h1-.5)*jit; float r=mix(.0355,.0365,mine)*(1.-.12*h2*mine);
      vec3 brown=mix(vec3(.30,.105,.018),vec3(.17,.055,.012),h2), green=mix(vec3(.045,.20,.055),vec3(.10,.26,.06),h2), clr=mix(vec3(.42,.52,.48),vec3(.55,.60,.56),h2), cob=vec3(.012,.045,.42);
      vec3 gl=zc<.62?brown:zc<1.08?green:zc<1.60?clr:cob; if(first>.5) gl=h1<.5?brown:green;
      float top=first>.5?.42:1.745, bot=first>.5?.10:.06; float on=step(bot,zz)*step(zz,top)*step(s0,s)*step(s,s1-.18*floor(zz*3.)*hh(vec2(row,3.)))*step(mix(.012,.035,mine)+first*.10,h3); if(mine>.5&&s<4.4&&first<.5) on=0.;
      float shard=mine*step(.986,hh(id+43.))*step(1.,zz)*on;
      vec3 bed=mix(vec3(.36,.37,.355),vec3(.30,.255,.20),mine)*(.85+.3*nz(vec2(s,z)*mix(5.,16.,mine)))*(.92+.16*nz(vec2(s,z)*70.)); if(mine<.5) bed*=z<1.80?1.:1.12;
      float d=length(f)/r, dk=smoothstep(1.28,1.0,d); bed*=1.-.45*dk*on*(1.-smoothstep(.98,1.,d));
      float in_=on*smoothstep(1.02,.97,d); vec2 fd=f/r;
      // the underside of a bottle: a heavy rim, then the push-up in the middle
      float slope=d>.80?mix(-.2,1.25,(d-.80)/.20):(d>.66?-.55*(d-.66)/.14:-.38*sin(d*4.7)); vec3 gn=normalize(n+(tx*fd.x+up*fd.y)/max(d,.05)*slope);
      vec3 o; vec3 q=P-(eye+vec3(0.,.06,0.)); float R=length(q); vec3 ld=-q/R;
      if(mine>.5){ float c=dot(-ld,lampD); float cone=smoothstep(.86,.985,c)*.85+smoothstep(.45,1.,c)*.13; float I=lamp*cone*9./(2.6+R*R*.33); vec3 Lc=vec3(1.,.86,.66)*I; vec3 h=normalize(ld+v); float sp=pow(max(0.,dot(gn,h)),90.)*2.6+pow(max(0.,dot(gn,h)),14.)*.16; float caus=pow(max(0.,dot(normalize(tx*fd.x+up*fd.y+n*.35),-normalize(ld-n*dot(ld,n)+n*.3)))*.5+.5,3.);
        vec3 G=gl*(.16+1.5*caus*(1.-d*.35)+.8*smoothstep(.45,.0,d))*Lc+Lc*sp*(.35+gl*1.4); if(shard>.5){ float a=pow(max(0.,dot(normalize(n+(vec3(h1,h2,h3)-.5)*.16),h)),420.); G=vec3(.05)*Lc+vec3(1.,.93,.80)*lamp*(a*9.+pow(max(0.,c),60.)*.35); in_=on*step(abs(f.x+f.y*.3)+abs(f.y)*.8,r*.95); }
        o=mix(bed*Lc*(.3+.7*max(0.,dot(n,ld))),G,in_); o+=bed*.0016; }
      else { // strip light overhead, running the way you are looking
        float amb=.40+.30*smoothstep(0.,2.4,z); vec3 l=normalize(up*.80+n*.60), h=normalize(l+v); float sp=pow(max(0.,dot(gn,h)),70.); vec3 r2=reflect(-v,gn); float strip=smoothstep(.70,.86,r2.y); float body=smoothstep(1.,.25,d), low=smoothstep(.30,-.75,fd.y)*smoothstep(.98,.55,d);
        float ring=smoothstep(.05,.0,abs(d-.80))*.55+smoothstep(.035,.0,abs(d-.60))*.28; float ao=mix(.42,1.,smoothstep(1.0,.72,d));
        vec3 G=gl*(.16+1.05*low+.30*body*(.6+.8*h2)+ring*(.35+.65*max(0.,-fd.y+.3)))*ao*(amb*1.9)+vec3(.93,1.,.95)*(sp*.95+strip*.30*(.4+.6*smoothstep(.0,.6,fd.y)))*.62; float und=smoothstep(1.34,1.0,d)*(1.-smoothstep(.98,1.,d))*on;
        o=mix(bed*amb*.62*(1.-.5*und),G,in_); o=1.-exp(-o*1.5); float fg=1.-exp(-R*.013); o=mix(o,vec3(.040,.046,.043),fg); }
      gl_FragColor=vec4(mine>.5?fin(o):o,1.);\n#include <colorspace_fragment>\n}` });
  const UGp={}; const below=w=> UGp[w]||(UGp[w]=w==='st'?chamber():corridor()).catch(e=>{ delete UGp[w]; throw e; });
  /* the corridor under the playa. South to north: the ladder, the bay on the west side, then the long run */
  async function corridor(){
    const [G,th,tf,ta,tr]=await Promise.all([mesh('rv-hall'),tx('hall'),tx('foot'),tx('alcove'),tx('relics')]), lift=m=>{ m.uniforms.ta.value.setRGB(1.0,1.01,.985); m.uniforms.fogC.value.setRGB(.040,.046,.043); m.uniforms.fogD.value=.013; return m; };
    const hall=new THREE.InstancedMesh(G.hall,lift(baked(th)),17), M=new THREE.Matrix4(); for(let i=0;i<17;i++){ M.makeTranslation(0,0,-21-i*9); hall.setMatrixAt(i,M); } hall.frustumCulled=false;
    const foot=new THREE.Mesh(G.foot,lift(baked(tf))), alcove=new THREE.Mesh(G.alcove,lift(baked(ta))); alcove.position.z=-12; const relics=new THREE.Mesh(G.relics,lift(baked(tr))); relics.position.set(-.55,0,-88.6);
    const wall=new THREE.Mesh(new THREE.PlaneGeometry(60,1.80,60,1),bottle({mine:0,s0:.3,s1:59.3})); { const uv=wall.geometry.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*60/32,uv.getY(i)*1.80/32); } wall.rotation.y=Math.PI/2; wall.position.set(-1.472,.90,-28-30);
    const deep=new THREE.Group(); const end=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({color:0x353a37})); end.position.set(0,1.3,-172); deep.add(hall,foot,alcove,relics,wall,end); under.add(deep); UG.deep=deep; return UG;
  }
  /* the chamber in the mine: no light but yours */
  async function chamber(){
    const [rk,H,ts,tw]=await Promise.all([ground('rock'),mesh('rv-stope'),tx('stope'),tx('stopew')]); U.da_.value=rk[0]; { const u=H.stope_glass.attributes.uv; for(let i=0;i<u.count;i++) u.setY(i,1-u.getY(i)); }
    const st=new THREE.Group(), rock=new THREE.Mesh(H.stope,L.lit(ts,{rock:.55})), gls=new THREE.Mesh(H.stope_glass,bottle({mine:1,s0:0,s1:23.4})); st.add(rock,gls,new THREE.Mesh(H.stopew,L.lit(tw,{gloss:.05})));
    const mir=new THREE.Group(), mt=new THREE.SpriteMaterial({ map:puff, color:0xffe2b0, blending:THREE.AdditiveBlending, transparent:true, depthWrite:false }); for(let i=0;i<6;i++){ const s=new THREE.Sprite(mt.clone()); const t=.26+i*.105, side=i%2?1:-1; s.position.set(1.1*Math.sin(t*1.9)+side*3.9,1.30+.16*(i%3),-t*26); mir.add(s); } st.add(mir);
    const chalk=canvasTex(512,200,x=>{ x.fillStyle='rgba(38,34,30,.88)'; x.font='600 46px "Courier New",monospace'; x.save(); x.rotate(-.02); x.fillText('FIRST TRY \u2014 2002',8,78); x.font='600 33px "Courier New",monospace'; x.fillText('BETTER NEXT TIME',22,140); x.restore(); });
    const pc=new THREE.Mesh(new THREE.PlaneGeometry(.62,.242),new THREE.ShaderMaterial({ uniforms:Object.assign({ map:{value:chalk} },U), transparent:true, depthWrite:false, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-20, vertexShader:'varying vec2 u; varying vec3 P; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader:'uniform sampler2D map; varying vec2 u; varying vec3 P;\n'+L.LIGHT+'void main(){ vec4 t=texture2D(map,u); gl_FragColor=vec4(fin(t.rgb*torch(P,normalize(eye-P))),t.a*.9);\n#include <colorspace_fragment>\n}' })); st.add(pc);
    under.add(st); Object.assign(UG,{ st, rock, mir, pc }); { const gp=H.stope_glass.attributes.position, gu=H.stope_glass.attributes.uv; let b=null, bd=9; for(let i=0;i<gp.count;i++){ if(gu.getY(i)>=.5) continue; const s=gu.getX(i)*32, z=gu.getY(i)*32, d=Math.abs(s-3.0)+Math.abs(z-.62); if(d<bd){ bd=d; b=i; } } { let c=null, cd=9; for(let i=0;i<gp.count;i++){ if(gu.getY(i)>=.5) continue; const s=gu.getX(i)*32, z=gu.getY(i)*32, d=Math.abs(s-3.9)+Math.abs(z-.62); if(d<cd){ cd=d; c=i; } } const dx=gp.getX(c)-gp.getX(b), dz=gp.getZ(c)-gp.getZ(b), l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l, f=nx>0?1:-1; pc.position.set((gp.getX(b)+gp.getX(c))/2+nx*f*.045-dx*.36,.60,(gp.getZ(b)+gp.getZ(c))/2+nz*f*.045-dz*.36); pc.rotation.y=Math.atan2(nx*f,nz*f); } UG.first=[gp.getX(b),.3,-2.9]; }
    return UG;
  }
  const IN={ // rooms, and what you go and look at in each
    stope:{g:'st',shot:[.55,1.66,-1.7, 1.2,1.45,-12,62],bands:[1.5,1.62,-8.4, -3.2,1.0,-10.4,46],mirrors:[1.2,1.62,-12, 4.9,1.32,-14.3,58],frames:[.6,1.55,-8.2, 1.6,1.15,-13.5,48],bench:[.55,1.50,-6.8, -1.12,.50,-7.7,42],firsttry:null,far:[1.0,1.6,-18.6, 1.4,1.25,-25.6,52]},
    shaftfoot:{g:'deep',shot:[.75,1.62,-1.5, -.1,1.42,-14,62],trays:[.1,1.55,-3.2, .95,2.35,-7.6,46],floor:[.2,1.5,-2.2, -.1,.0,-5.6,52],air:[.25,1.6,-4, 0,1.45,-30,40]},
    alcove:{g:'deep',shot:[-1.0,1.66,-17.2, -6.0,1.05,-13.7,62],standpipe:[-3.35,1.45,-16.2, -2.92,.98,-18,46],desk:[-4.45,1.50,-13.85, -4.5,.77,-12.45,46],calendar:[-4.55,1.62,-13.25, -4.6,1.64,-12.0,38],door:[-4.7,1.62,-15.4, -8.0,1.22,-14.2,46]},
    bottlerun:{g:'deep',shot:[.72,1.62,-28.4, -1.05,1.16,-36,60],same:[.35,1.45,-42, -1.47,1.02,-43.6,46],paint:[-.35,1.25,-47, -1.47,1.70,-47.8,36],graffiti:[-.62,1.35,-52, -1.47,1.24,-52.5,30]},
    theend:{g:'deep',shot:[.75,1.62,-83.9, -.75,.92,-90,60],kit:[.25,1.25,-87.35, -.5,.05,-88.7,42],book:[-.62,.80,-87.95, -.97,.02,-88.38,34],onward:[.05,1.6,-90, 0,1.4,-120,38]},
    onward:{g:'deep',shot:[.05,1.6,-94, 0,1.42,-130,34]}
  };

  /* ---------- the interface over the picture ---------- */
  const over=document.createElement('div'); over.className='stageOver rvOver'; const veil=document.createElement('div'); veil.className='stageVeil'; const tape=document.createElement('div'); tape.className='rvTape'; const tags=document.createElement('div'); tags.className='rvTags'; const vig=document.createElement('div'); vig.className='rvVig'; over.append(vig,tape,tags,veil);
  { const names=['N','NE','E','SE','S','SW','W','NW']; let h=''; for(let i=0;i<72;i++) h+= i%9===0?`<b data-a="${i*5}">${names[i/9]}</b>`:`<i data-a="${i*5}"></i>`; tape.innerHTML=h+'<u></u>'; }
  const ticks=[...tape.querySelectorAll('[data-a]')].map(e=>[e,+e.dataset.a]);
  let T=[]; const v3=new THREE.Vector3();
  function label(list){ tags.innerHTML=''; T=(list||[]).map(q=>{ const [x,z]=[q.x-U.at.value.x,q.z-U.at.value.z], d=Math.hypot(x,z), az=Math.atan2(x,-z); let el=(L.H(q.x,q.z)-U.h0.value+(q.tall||2)-d*d*6.8e-8-1.65)/d, sky=-1; for(let k=1;k<90;k++){ const r=80*Math.pow(d/80,k/90); const e=(L.H(U.at.value.x+Math.sin(az)*r,U.at.value.z-Math.cos(az)*r)-U.h0.value-r*r*6.8e-8-1.65)/r; if(r<d*.985) sky=Math.max(sky,e); } const hid=sky>el+.0008; const b=document.createElement('button'); b.type='button'; b.className='rvTag'+(q.go?' go':'')+(hid?' hid':'')+(q.known?'':' unk'); b.innerHTML='<span>'+q.name+'</span><em>'+q.dist+'</em>'; if(q.go) b.onclick=e=>{ e.stopPropagation(); for(const o of tags.children) if(o!==b&&o.dataset.d){ o.lastChild.textContent=o.dataset.d; o.classList.remove('arm'); } b.dataset.d=q.dist; b.lastChild.textContent='tap again to walk'; b.classList.add('arm'); window.dispatchEvent(new CustomEvent('stage-pick',{detail:q.id})); }; else b.disabled=true; tags.append(b); return { b, az, el:Math.max(el,sky), d, id:q.id }; }).sort((a,b)=>a.d-b.d); }
  function hud(yaw, pitch, fov, asp){
    const w=over.clientWidth||600, h=over.clientHeight||300, hf=2*Math.atan(Math.tan(fov*D/2)*asp)/D, y=((yaw/D)%360+360)%360;
    for(const [e,a] of ticks){ let q=((a-y+540)%360)-180; const on=Math.abs(q)<hf*.5; e.style.display=on?'':'none'; if(on) e.style.left=(50+Math.tan(q*D)/Math.tan(hf*D/2)*50)+'%'; }
    const rows=[]; for(const t of T){ v3.set(Math.sin(t.az),t.el,-Math.cos(t.az)).multiplyScalar(100).add(camera.position).project(camera); const on=v3.z<1&&Math.abs(v3.x)<1.02; t.b.style.display=on?'':'none'; if(!on) continue; const px=(v3.x*.5+.5)*w, py=Math.max(30,Math.min(h*.82,(-v3.y*.5+.5)*h)); let r=0; while(rows.some(q=>q.r===r&&Math.abs(q.x-px)<(w<460?104:124))) r++; rows.push({x:px,r}); const lift=16+r*27; t.b.style.transform=`translate(${Math.max(46,Math.min(w-46,px)).toFixed(1)}px,${Math.max(52+0,py-lift).toFixed(1)}px) translate(-50%,-100%)`; t.b.style.setProperty('--stem',Math.max(4,Math.min(lift,py-52)).toFixed(0)+'px'); }
  }

  /* ---------- state of the shot ---------- */
  let mode='', hour=14.5, hour0=14.5, hour1=14.5, clockT=1, clockDur=1, env={}, cur=null, goal=null, from=null, moveT=1, moveDur=1.4, flight=null, key='', live=null, now=0, t0=0, lucid=100, spin=0, turning=0, sunStep=-9, orbit=0, room=null, blind=0, dock=null, headYaw=0;
  const shotOf=(P)=>{ if(P.shot) return P.shot; const y=(P.yaw||0)*D, p=(P.p===undefined?-3.4:P.p)*D; return [0,1.65,0,Math.sin(y)*Math.cos(p),1.65+Math.sin(p),-Math.cos(y)*Math.cos(p),58]; };
  const toPose=s=>{ const dx=s[3]-s[0],dy=s[4]-s[1],dz=s[5]-s[2],h=Math.hypot(dx,dz); return { x:s[0],y:s[1],z:s[2],yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,h),fov:s[6]||56 }; };
  const groundAt=(x,z)=>L.Y(x,z);
  function shade(force){ L.sunShade(); L.groundShade(); const g=[...props.children,...extra.children].filter(o=>o.userData.cast!==false); const P=PLACES[nowPlace]||{}; L.propShadeMap(g,[P.home?P.home[0]:0,1.5,0],nowPlace==='homestead'?15:nowPlace==='mill_s'||nowPlace==='mill_n'?11:nowPlace==='calib'?17:nowPlace==='corral'?10:nowPlace==='mine'?11:nowPlace==='boundary'?9:nowPlace==='nyala'?14:6.5); }
  async function stand(id, S){
    const P=PLACES[id]||PLACES.jeep, K=KIT[P.k], xz=XZ[id]; nowPlace=id; L.stand(xz[0],xz[1],P.flat?[0,0,P.flat]:null); if(!P.flat) U.flat.value.set(0,0,2.2,0);
    U.veg.value=K.veg; U.dS.value.set(2.3,2.1,K.b,0); U.roadK.value=P.road?P.road[0]:0; if(P.road) U.road.value.set(0,0,Math.sin(P.road[1]*D),-Math.cos(P.road[1]*D)); if(P.wet) U.wet.value.set(...P.wet); else U.wet.value.w=0; U.hole.value.set(...(P.hole||[0,0,0]),P.hole?1:0);
    props.clear(); extra.clear(); water.visible=false; link.visible=!!P.fence; seam.visible=!!P.line&&!(S&&S.dug); turning=0;
    const list=(P.props||[]).slice(); if(id==='sensor'&&S&&S.dug){ list.push(['dig',0,0,0]); U.hole.value.set(0,0,.82,2); }
    const got=await Promise.all([ground(K.g[0]),ground(K.g[1]),...list.map(p=>prop(p[0]))]); if(nowPlace!==id) return false;
    U.da.value=got[0][0]; if(K.g[0]==='rock') U.da_.value=got[0][0]; U.dan.value=got[0][1]; U.db.value=got[1][0]; U.dbn.value=got[1][1]; U.dA.value.set(...AVG[K.g[0]]); U.dB.value.set(...AVG[K.g[1]]);
    list.forEach((p,i)=>{ const g=got[i+2]; g.position.set(p[1],(p[4]||0)+(P.flat?0:groundAt(p[1],p[2])),p[2]); g.rotation.y=-p[3]*D; props.add(g); if(g.userData.head){ g.userData.head.rotation.y=-.35; } });
    if(P.water&&S&&S.water&&!S.drank){ water.visible=true; water.position.set(P.water[0],P.water[2],P.water[1]); } waterM.uniforms.foul.value=S&&S.foul?1:0; turning=P.mill&&S&&S.water?1:0;
    scatter(id,P,K); herd(P.herd); return true;
  }
  /* animals, a long way off */
  let herdM=[]; async function herd(h){ for(const m of herdM) distant.remove(m); herdM=[]; if(!h) return; const [name,n,d,brg]=h, id=nowPlace, G=await file('life'); const kinds=name==='steer'?['steer']:['bay','dun','bay']; const R=rng(77); const q=new THREE.Quaternion(), M=new THREE.Matrix4(), up=new THREE.Vector3(0,1,0); const lists=kinds.map(()=>[]); for(let i=0;i<n;i++){ const a=(brg+(i/(n-1)-.5)*(name==='steer'?46:3.0)+(R()-.5)*(name==='steer'?2:.3))*D, r=d*(.92+R()*.22), x=Math.sin(a)*r, z=-Math.cos(a)*r, s=name==='steer'?1:.92+R()*.14; q.setFromAxisAngle(up,name==='steer'?R()*TAU:-(a)+(i===4?Math.PI*.5:Math.PI*.5+(R()-.5)*1.7)); lists[i%kinds.length].push(new THREE.Matrix4().compose(new THREE.Vector3(x,groundAt(x,z)-.02,z),q.clone(),new THREE.Vector3(s,s,s))); }
    for(let k=0;k<kinds.length;k++){ const mt=L.lit(await tx(kinds[k])); mt.uniforms.shim.value=name==='steer'?0:.016; const im=new THREE.InstancedMesh(G[kinds[k]],mt,lists[k].length); lists[k].forEach((m,i)=>im.setMatrixAt(i,m)); im.frustumCulled=false; if(nowPlace!==id) return; (d<200?near:distant).add(im); herdM.push(im); im.userData.p=1; } }

  /* the radio dial, lit, with the needle where you put it */
  const dialC=document.createElement('canvas'); dialC.width=512; dialC.height=144; const dialT=new THREE.CanvasTexture(dialC); dialT.colorSpace=THREE.SRGBColorSpace; const dial=new THREE.Mesh(new THREE.PlaneGeometry(.215,.060),new THREE.MeshBasicMaterial({ map:dialT, side:THREE.DoubleSide, toneMapped:false })); dial.visible=false; near.add(dial);
  function dialShow(st){ const khz=+((st.view||'').split(':')[1]||0)||1000, x=dialC.getContext('2d'), X=f=>30+452*(Math.log(f/530)/Math.log(1700/530)); x.fillStyle='#140a03'; x.fillRect(0,0,512,144); const g=x.createLinearGradient(0,0,0,144); g.addColorStop(0,'#5a2c08'); g.addColorStop(.5,'#c9741c'); g.addColorStop(1,'#4a2406'); x.globalAlpha=.55; x.fillStyle=g; x.fillRect(8,8,496,128); x.globalAlpha=1; x.fillStyle='#ffd28a'; x.font='600 25px "DM Mono",monospace'; x.textAlign='center'; for(const f of [540,700,900,1100,1400,1700]) x.fillText(f===540?'54':String(f/10),X(f),54); for(let f=540;f<=1700;f+=f<1000?20:50){ x.fillRect(X(f)-1,70,2,f%100?12:22); } x.font='500 17px "DM Mono",monospace'; x.fillText('AM  kHz \u00d7 10',256,124); x.fillStyle='#ff3b1e'; x.fillRect(X(khz)-2.5,14,5,112); dialT.needsUpdate=true; dial.position.set(-.1605,1.035,.295); dial.rotation.set(0,Math.PI-.349,0); dial.visible=true; const d=1-.72*Math.min(1,U.night.value+.15); dial.material.color.setScalar(L.sunEl<-4?1:.75); U.fire.value.set(-.09,1.10,.10,L.sunEl<0?.05:.0); }

  const E={}; // things that happen, each: async(st)=>shot, and may set `live`
  const placeShot=()=>toPose(shotOf(PLACES[nowPlace]));
  const away=(brg,el,fov)=>({ x:cur?goalEye()[0]:0, y:1.65, z:cur?goalEye()[1]:0, yaw:brg*D, pitch:el*D, fov });
  const goalEye=()=>{ const s=shotOf(PLACES[nowPlace]); return [s[0],s[2]]; };
  async function add(name,x,z,ry,o={}){ const g=await prop(name); g.position.set(x,o.y===undefined?groundAt(x,z):o.y,z); g.rotation.set(0,-(ry||0)*D,0); g.scale.setScalar(o.s||1); g.userData.cast=o.cast; (o.far?distant:extra).add(g); return g; }
  /* a clear spot a little way off to one side of whatever is here */
  function spot(d, turn=0){ const p=placeShot(), a=p.yaw+turn*D; return [p.x+Math.sin(a)*d, p.z-Math.cos(a)*d, a]; }
  const side=()=>{ const P=PLACES[nowPlace]; return P.flat?118:14; };
  E['HORSES']=async()=>{ const b=placeShot().yaw/D+18; await herd(['horse',11,400,b]); return away(b,-.06,3.3); };
  E['A RAVEN']=async()=>{ const [x,z,a]=spot(3.4,side()); await add('raven',x,z,a/D-105); const p=placeShot(); return toPose([p.x,1.72,p.z,x,groundAt(x,z)+1.72,z,26]); };
  E['BONES']=async()=>{ const [x,z,a]=spot(3.6,side()); await add('cow',x,z,a/D+60); const p=placeShot(); return toPose([p.x,1.65,p.z,x,groundAt(x,z)+.22,z,44]); };
  E['CAREFUL']=async()=>{ const [x,z,a]=spot(1.9,side()); await add('snake',x,z,a/D-60); const p=placeShot(); return toPose([p.x,1.30,p.z,x,groundAt(x,z)+.07,z,17]); };
  E['A STASH']=async()=>{ const [x,z,a]=spot(2.5,side()); await add('stash',x,z,a/D); const p=placeShot(); return toPose([p.x,1.55,p.z,x+0,groundAt(x,z)+.16,z,40]); };
  E['DUST']=async()=>{ const b=placeShot().yaw/D+side()*.4, p=goalEye(); live=(dt,t,s)=>{ const k=reduce?.4:Math.min(1,s/26), a=(b-13+26*k)*D, cx=p[0]+Math.sin(a)*100, cz=p[1]-Math.cos(a)*100, o=[]; for(let i=0;i<190;i++){ const f=(i/190+t*.05*(1+(i%7)*.05))%1, h=18.5*f, r=(1.0+3.4*Math.pow(f,1.5))*(.65+.5*((i*37)%11)/11), q=i*2.4+t*(3.4-1.6*f)+f*9, ln=f*f*3; o.push([cx+Math.cos(q)*r+ln,h+.2,cz+Math.sin(q)*r,1.6+3.6*f,.56,.46,.35,.34*(1-f)*Math.min(1,f*14+.4)]); } for(let i=0;i<34;i++){ const q=i*1.7+t*2.6,r=2.6+((i*29)%13)*.24; o.push([cx+Math.cos(q)*r,.5,cz+Math.sin(q)*r,3.1,.58,.48,.37,.22]); } const q=t*4; o.push([cx+Math.cos(q)*2,7+s*.7%9,cz+Math.sin(q)*2,.55,-.05,-.05,-.05,.9]); setPuffs(o,near); }; return away(b,3.5,34); };
  E['BEES']=async()=>{ const P=PLACES[nowPlace], s=shotOf(P), c=P.water?[P.water[0]-.2,P.water[2]+.40,P.water[1]+.2]:[s[3],s[4],s[5]]; live=(dt,t)=>{ const o=[]; for(let i=0;i<130;i++){ const w=reduce?0:t, q=i*2.399, r=.5+((i*53)%17)/17*1.5; o.push([c[0]+Math.sin(w*(1.7+(i%5)*.3)+q)*r,c[1]+.15+Math.sin(w*2.3+q*3)*.35+((i*31)%9)*.05,c[2]+Math.cos(w*(1.9+(i%4)*.35)+q*1.3)*r,.032,.10,.065,.02,1]); } setPuffs(o,near); }; const d=Math.hypot(s[0]-c[0],s[2]-c[2])||1, k=Math.min(1,4.4/d); return toPose([lerp(c[0],s[0],k),1.6,lerp(c[2],s[2],k),c[0],c[1],c[2],46]); };
  E['WEATHER']=async()=>{ env={storm:1}; const b=nowPlace==='knob_s'||nowPlace==='mill_s'||nowPlace==='trough'?195:150; U.stormD.value.set(Math.sin(b*D),0,-Math.cos(b*D)); return away(b,7,64); };
  E['OVERHEAD']=async()=>away(200,38,70);
  const planeAt=(b,r,el)=>[Math.sin(b*D)*r*Math.cos(el*D),r*Math.sin(el*D),-Math.cos(b*D)*r*Math.cos(el*D)];
  E['AIRCRAFT']=async()=>{ const b0=placeShot().yaw/D-30, g=await add('plane',0,0,0,{far:1,cast:false}); g.scale.setScalar(1); live=(dt,t,s)=>{ const k=reduce?.5:(s/60)%1, b=b0+60*k, q=planeAt(b,1500,17+3*Math.sin(k*3)); g.position.set(...q); g.rotation.set(0,-(b+90-90)*D+0,-.06); g.rotation.y=-(b)*D; g.userData.m.material.uniforms.gloss.value=.6; if(!look.touched){ goal.yaw=b*D; goal.pitch=(17+3*Math.sin(k*3))*D; } }; return { ...away(b0,17,9.5), track:1 }; };
  E['ON THE RISE']=async st=>{ const n=(st.S||{}).trucks||1, b=[190,232,205][Math.min(2,n-1)], p=goalEye(), G=await file('truck'), t=await tx('white'); const put=(bb,ry)=>{ const x=p[0]+Math.sin(bb*D)*1000, z=p[1]-Math.cos(bb*D)*1000; const m=new THREE.Mesh(G.white,L.lit(t,{gloss:.9})); m.material.uniforms.shim.value=.035; m.position.set(x,groundAt(x,z)+.02,z); m.rotation.y=-(bb+ry)*D; m.frustumCulled=false; distant.add(m); herdM.push(m); return m; }; put(b,90+180-14); if(n>=3) put(b+1.5,90+180+12); const x=Math.sin(b*D), y=groundAt(p[0]+x*1000,p[1]-Math.cos(b*D)*1000); return { x:p[0],y:1.65,z:p[1],yaw:(b+(n>=3?.75:0))*D,pitch:Math.atan2(y+1.2-1.65,1000),fov:n>=3?2.6:1.9 }; };
  E['NIGHT']=async()=>{ const b=183; let gone=0, second=0; live=(dt,t,s)=>{ const o=[], on1=s<15, y=placeShot(); if(!on1&&!gone){ const d=Math.abs(((goal.yaw+look.yaw)/D-b+540)%360-180); if(d>32) second=1; if(s>40) second=1; if(second) gone=1; } const at=(bb,el,k)=>{ const q=planeAt(bb,6000,el); o.push([q[0],q[1],q[2],210*k,-.9,-.66,-.36,.9],[q[0],q[1],q[2],70*k,-1.6,-1.4,-1.1,1]); }; if(on1) at(b-1.6,1.5,1); if(!gone) at(b+1.9,1.7,.9); setPuffs(o,farS); }; return away(b,3,30); };
  E['THE RADIO']=async st=>{ if(nowPlace!=='jeep') return placeShot(); dialShow(st); return toPose([.45,1.40,-.24, -.10,1.00,.44,48]); };
  E['THE JEEP']=async()=>nowPlace==='jeep'?toPose([-2.25,1.74,2.62, -.36,.86,1.02,50]):placeShot();
  E['THE CAIRN']=async()=>{ await add('can',-1.25,1.05,42); return toPose([-1.98,.90,1.66, -1.36,.03,1.13,42]); };
  E['THE VEHICLE']=async st=>{ const v=(st.view||'').split(':')[1]; return toPose(v==='cans'?[2.33,1.95,-1.34, .38,1.0,-.64,44]:v==='glove'?[.93,1.42,.40, -.55,1.08,.55,46]:v==='cab'?[1.19,1.50,.37, .31,1.66,.48,34]:[3.6,1.62,-.35, .10,1.02,.10,46]); };
  E['THE ADIT']=async()=>toPose([-1.04,1.65,.78, 5.82,1.25,-1.45,50]);
  E['THE LID']=async()=>toPose([1.15,1.75,1.55, 0,-.5,-.05,50]);
  E['THE PLAYA']=async st=>st.dug?toPose([.95,1.55,1.65, .05,-.35,0,42]):toPose([.35,1.4,3.2, 0,.0,-1.5,50]);
  E['THE MASTS']=async()=>toPose([-1.0,1.62,-5.25, -1.46,1.54,-7.1,36]);
  E['THE HOMESTEAD']=async()=>toPose([1.6,1.7,8.6, -5.0,4.9,-4.6,64]);
  E['THE BOUNDARY']=async()=>toPose([-.25,1.55,-1.55, 0,1.32,0,44]);
  E['WATER']=async()=>{ const c={ mill_s:[5.6,1.6,3.5, 3.6,.3,1.1,48], mill_n:[5.6,1.6,3.5, 3.6,.3,1.1,48], trough:[-1.5,1.6,2.1, .1,.30,-.1,50], tank_e:[-1.5,1.55,1.35, -.2,.32,.2,44], well:[.95,1.65,1.15, 0,.25,0,46], spring_w:[.4,1.5,-3.6, -1.6,.0,-7.6,48] }[nowPlace]; return c?toPose(c):placeShot(); };
  E['BEFORE YOU LEFT']=async()=>({ x:0,y:1.65,z:0,yaw:28*D,pitch:-3*D,fov:58 }); E['BEFORE YOU GO']=E['BEFORE YOU LEFT'];
  E['FOUND']=async st=>{ const S=st.S||{}; if(S.saved==='drove'){ return placeShot(); }
    if(nowPlace==='jeep'){ const g=await add('plane',0,0,0,{far:1,cast:false}); live=(dt,t,s)=>{ const k=reduce?1.1:s*.17, a=-1.15+k; const R=230; g.position.set(Math.sin(a+Math.PI)*R*.4+Math.sin(a)*R, 120+18*Math.sin(k*2), -Math.cos(a)*R-40); g.rotation.set(0,0,0); g.rotation.order='YXZ'; g.rotation.y=-a-0; g.rotation.x=0; g.rotation.z=0; g.rotateX(-.42+.22*Math.sin(s*2.1)*(s%14<4&&!reduce?1:0)); }; return toPose([-6.0,1.5,4.4, 4,9,-14,60]); }
    const road=PLACES[nowPlace].road; if(road){ const d=[Math.sin(road[1]*D),-Math.cos(road[1]*D)], g=await add('white',0,0,road[1]-90+180,{}); live=(dt,t,s)=>{ const k=reduce?1:ease(s/9), r=lerp(150,9,k), off=1.6; const x=d[0]*r-d[1]*off, z=d[1]*r+d[0]*off; g.position.set(x,groundAt(x,z),z); const o=[]; for(let i=0;i<60;i++){ const f=i/60, q=r+4+f*70*(1-k*.85); o.push([d[0]*q-d[1]*off+Math.sin(i*9)*2.4*f,.6+3.2*f,d[1]*q+d[0]*off+Math.cos(i*7)*2.4*f,2+7*f,.56,.47,.37,.30*(1-f)*(1-k*.7)]); } setPuffs(o,near); }; return { x:0,y:1.6,z:0,yaw:road[1]*D+.05,pitch:-1.2*D,fov:44 }; }
    const p=placeShot(), a=p.yaw+side()*D*.6, x=p.x+Math.sin(a)*13, z=p.z-Math.cos(a)*13; await add('white',x,z,a/D+90+42); return toPose([p.x,1.62,p.z,x,1.0,z,44]); };
  E['END']=async()=>{ const p=placeShot(); return { x:p.x,y:groundAt(p.x,p.z)+.34,z:p.z,yaw:p.yaw,pitch:11*D,fov:62,slow:1 }; };

  /* ---------- the scene changes ---------- */
  const W={ scene:near, overlay:over, look:{ yaw:0, pitch:1.1, down:1.2 } }; let seq=0, first=true;
  U.hole=U.hole||{value:new THREE.Vector4()};
  function setClock(h, e){ L.clock(h,e||env); const m=L.sunEl, hot=Math.max(0,Math.min(1,((26-12*Math.cos(((h%24)-4)/12*Math.PI))-27)/8)); U.heat.value=hot*(m>8?1:0); const nightLamp=m<-5&&S0&&S0.lampOn?1:0; U.lamp.value=0; }
  W.update=st=>{
    const b=st.badge||'', S=st.S||{}, RUN=st.RUN||{}; S0=st; lucid=st.lucid===undefined?100:st.lucid; if(b==='CHECK') return false;
    const inside=/^(THE STOPE|BELOW|NORTH)$/.test(b), rm=b==='NORTH'?'onward':(st.view||'').split(':')[0], it=(st.view||'').split(':')[1]||'';
    const dawn=/^BEFORE YOU/.test(b); if(dawn) st.hour=7.6; if(b==='FOUND'&&S.saved==='drove') st.hour=Math.floor(st.hour/24)*24+18.75;
    let id=b==='THE LID'?'lid':S.at||'jeep'; if(dawn) id='graded'; if(b==='FOUND'&&S.saved==='drove') id='graded'; 
    const arriveish=/^(DAY \d+|THE JEEP)$/.test(b)&&!st.sub; const hr=st.hour, k=[b,id,inside?rm+':'+it:st.view||'',S.trucks,st.dug,Math.round(hr*20),arriveish?(st.near||[]).map(n=>n.id+n.known).join():'',S.drank&&S.drank[id]].join('|');
    if(k===key){ if(T.length&&!arriveish) label([]); return false; } key=k; walk=null; const me=++seq;
    const go=async()=>{
      if(inside){ if(mode!=='under') veil.classList.add('on'); const R=IN[rm]||IN.shaftfoot, ug=await below(R.g); if(me!==seq) return; label([]); tape.style.display='none'; let s=R[it]||R.shot; if(rm==='stope'&&it==='firsttry') s=[ug.first[0]+1.55,1.05,-2.5, ug.first[0],.42,-2.95,40]; const wasIn=mode==='under'&&room&&room.g===R.g; room={g:R.g,rm}; if(ug.deep) ug.deep.visible=R.g==='deep'; if(ug.st) ug.st.visible=R.g==='st'; blind=!S.batteries;
        const start=()=>{ mode='under'; setPuffs([],near); live=null; goal=toPose(s); from=wasIn?cur:null; moveT=wasIn?0:1; moveDur=1.6; cur=from||goal; look.yaw=look.pitch=look.vy=look.vp=0; veil.classList.remove('on'); t0=now; }; if(wasIn||reduce) start(); else setTimeout(()=>{ if(me===seq) start(); },260); return; }
      tape.style.display=''; const wasUnder=mode==='under'; const src=RUN.water&&RUN.water[id], info={ water:!!src, foul:src&&src.foul, drank:S.drank&&S.drank[id], dug:st.dug };
      const prevId=nowPlace, changed=prevId!==id||(id==='sensor'&&W._dug!==st.dug); W._dug=st.dug; const a=XZ[prevId]; label([]); setPuffs([],near); live=null; env={}; U.fire.value.w=0; dial.visible=false; distant.clear(); herdM.forEach(m=>m.parent&&m.parent.remove(m)); herdM=[]; extra.clear();
      const far=changed&&prevId&&!wasUnder&&!first?Math.hypot(XZ[id][0]-a[0],XZ[id][1]-a[1]):0; const fly=far>700&&!reduce&&S.kit&&!dawn&&cur; const cut=(wasUnder||(changed&&!fly))&&!first&&!reduce;
      if(cut){ veil.classList.add('on'); await new Promise(r=>setTimeout(r,260)); if(me!==seq) return; }
      const here=cur?{...cur,yaw:cur.yaw+look.yaw,pitch:cur.pitch+look.pitch}:null, y0=prevId?U.h0.value:0;
      if(changed||wasUnder||!prevId){ if(!(await stand(id,info))) return; if(me!==seq) return; } else { const P=PLACES[id]; water.visible=!!(P.water&&info.water&&!info.drank); herd(P.herd); }
      const pose=E[b]&&!(b==='THE JEEP'&&!st.sub)?await E[b](st):placeShot(); if(me!==seq) return;
      mode='out'; goal=pose; hour0=first?hr:hour; hour1=hr; { let d=hour1-hour0; if(d<-1e-3||d>34||first||dawn) hour0=hour1; } clockT=0; const dh=hour1-hour0; clockDur=reduce?.01:fly?4.6:Math.min(3.4,dh>.2?.9+dh*.42:.01); if(dh<=.01) clockT=1;
      if(fly){ flight={ a:[a[0]-XZ[id][0]+here.x,a[1]-XZ[id][1]+here.z], ya:here.y+y0-U.h0.value, yaw0:here.yaw, p0:here.pitch, f0:here.fov, t:0, dur:Math.min(6.2,3.4+far/6500), up:Math.max(90,Math.min(620,far*.055)), far }; moveT=1; }
      else { flight=null; from=(changed||wasUnder||first)?null:here; moveT=from?0:1; moveDur=pose.fov<14||(from&&from.fov<14)?2.0:1.5; cur=from||pose; }
      if(b==='THE RADIO') dialShow(st); look.yaw=look.pitch=look.vy=look.vp=0; look.touched=0; setClock(hour0); hour=hour0; shade(); veil.classList.remove('on'); t0=now; first=false;
      if(arriveish) { const list=(st.near||[]).map(n=>({ ...n, x:XZ[n.id][0], z:XZ[n.id][1] })); if(fly) flight.then=list; else label(list); }
      orbit=b==='DAY 1'&&!S.kit?1:0; ahead(st);
    }; go().catch(e=>console.warn('valley',e)); return false;
  };
  /* have the next places' models ready before anybody walks there */
  function ahead(st){ const l=(st.near||[]).map(n=>n.id); clearTimeout(ahead.t); ahead.t=setTimeout(async()=>{ for(const id of l){ const P=PLACES[id]; if(!P) continue; for(const p of P.props||[]) await prop(p[0]); await ground(KIT[P.k].g[0]); } },2500); }

  /* ---------- a few steps of your own ----------
     Tap the ground and you walk over there. It costs nothing in the game:
     this is having a look round, not setting off. */
  const SOLID={ jeep:[[-.45,1.25,1.25],[0,0,1.2],[.42,-1.2,1.3],[.75,-2.75,.8]], truck:[[-.4,1.6,1.3],[0,0,1.25],[.45,-1.7,1.35]], calib:[[0,-14,9.6]], well:[[0,0,1.25]], trough:[[0,0,1.95]], tank_e:[[0,0,1.6]], mill_s:[[3.7,1.2,1.95],[0,0,.7]], mill_n:[[3.7,1.2,1.95],[0,0,.7]], homestead:[[0,0,4.6],[-7.6,-6.2,1.2]], cache:[[0,0,1.05]], balloon:[[0,0,1.5]], lid:[[0,0,1.15]], headframe:[[0,0,3.4]], boundary:[[0,0,.45]], nyala:[[1.5,-9,1.6]], spring_w:[[-1.7,-6.3,1.7]] }; let walk=null;
  W.hint='DRAG TO LOOK \u00b7 TAP TO STEP';
  function allowed(x,z){ if(mode==='under'){ if(room.g==='deep') return (Math.abs(x)<1.12&&z<-.95&&z>-150)||(x>-6.9&&x<-1.0&&z<-12.5&&z>-17.4&&!(x<-3.6&&x>-5.6&&z>-13.35)&&!(x<-5.6&&z<-16.9)); const t=Math.min(1,Math.max(0,-z/26)), c=1.1*Math.sin(t*1.9), w=(1.1+3.5*Math.pow(Math.min(1,t/.16),.7))*(1-.25*Math.max(0,(t-.86)/.14))-.75; return z<-1.2&&z>-24.8&&Math.abs(x-c)<w&&!(x<c-1.35&&z<-6.3&&z>-9.0); }
    if(Math.hypot(x,z)>46) return false; if(nowPlace==='mine'&&x*.97-z*.242>3.0) return Math.abs(x*.242+z*.97)<.62&&x<9.2; for(const s of SOLID[nowPlace]||[]) if(Math.hypot(x-s[0],z-s[1])<s[2]+.35) return false; return true; }
  W.tap=(nx,ny)=>{ if(!goal||flight||dock||(cur&&cur.fov<22)||orbit) return; const d=new THREE.Vector3(nx,ny,.5).unproject(camera).sub(camera.position).normalize(), o=camera.position; if(d.y>-.012) return; let hit=null; for(let r=.6;r<60;r+=.25){ const x=o.x+d.x*r, z=o.z+d.z*r, y=mode==='under'?0:groundAt(x,z); if(o.y+d.y*r<=y){ hit=[x,z]; break; } } if(!hit){ const l=Math.hypot(d.x,d.z); hit=[o.x+d.x/l*14,o.z+d.z/l*14]; }
    const dx=hit[0]-o.x, dz=hit[1]-o.z, L0=Math.hypot(dx,dz), far=Math.min(14,Math.max(0,L0-(L0<2.4?0:.5))); let ok=0; for(let r=.15;r<=far;r+=.15){ if(!allowed(o.x+dx/L0*r,o.z+dz/L0*r)) break; ok=r; } if(ok<.3) return; walk={ x0:goal.x,z0:goal.z,y0:goal.y,x1:o.x+dx/L0*ok,z1:o.z+dz/L0*ok,t:0,dur:reduce?.01:Math.max(.5,ok/2.7),n:ok }; };
  function stepOn(dt){ if(!walk) return 0; if(moveT<1){ from=null; moveT=1; } walk.t=Math.min(1,walk.t+dt/walk.dur); const k=walk.t , q=Math.min(1,Math.max(0,k>=1?1:k<.12?k*k/.24/.88:k>.88?1-(1-k)*(1-k)/.24/.88:(k-.06)/.88)); goal={ ...goal, x:lerp(walk.x0,walk.x1,q), z:lerp(walk.z0,walk.z1,q) }; goal.y=lerp(walk.y0,(mode==='under'?0:groundAt(goal.x,goal.z))+1.64,Math.min(1,k*3)); const bob=Math.sin(q*walk.n*4.3)*.024*Math.sin(Math.PI*k); if(k>=1) walk=null; return bob; }

  /* ---------- lending the picture to a scene ---------- */
  W.dock=o=>{ if(dock&&dock.stop) dock.stop(); dock=null; if(!o){ setPuffs([],near); return; } if(!o.play) return; live=null; flight=null; distant.clear(); const p=placeShot(); if(goal&&o.play!=='glass') goal=p;
    dock=play(W,o,{ L, reduce, prop, distant, eye:()=>[p.x,p.y,p.z], puffs:l=>setPuffs(l,farS) }); }; W.send=m=>{ if(dock) Object.assign(dock,m); };
  let lastSun=0;
  W.frame=(dt,t)=>{
    now=t; U.time.value=reduce?20:t; if(!goal) return false; const bob=stepOn(dt);
    if(mode==='under'){ moveT=Math.min(1,moveT+dt/moveDur); const k=ease(moveT); let c=goal; if(from&&moveT<1){ let dy=((goal.yaw-from.yaw+Math.PI*3)%TAU)-Math.PI; c={ x:lerp(from.x,goal.x,k),y:lerp(from.y,goal.y,k),z:lerp(from.z,goal.z,k),yaw:from.yaw+dy*k,pitch:lerp(from.pitch,goal.pitch,k),fov:lerp(from.fov,goal.fov,k) }; } cur=c;
      const sway=reduce?0:1, y=c.yaw+look.yaw+Math.sin(t*.5)*.006*sway, p=Math.max(-1.3,Math.min(1.2,c.pitch+look.pitch))+Math.sin(t*.8)*.004*sway; camera.position.set(c.x,c.y+bob+Math.sin(t*1.1)*.008*sway,c.z); aim(y,p,c.fov); U.eye.value.copy(camera.position);
      if(room.g==='st'){ U.sunC.value.set(0,0,0); U.skyC.value.setScalar(blind?.0012:.0022); U.haze.value.set(0,0,0); U.hazeSun.value.set(0,0,0); U.venus.value.set(0,0,0); U.hazeD.value=.012; U.night.value=1; U.expo.value=1.15; U.lamp.value=(blind?.16:1)*(reduce?1:1-.03*Math.sin(t*13)*Math.sin(t*7.1)-(blind?.14*Math.sin(t*9)*Math.sin(t*5.3):0)); U.heat.value=0; U.storm.value=0; U.prK.value=0; U.fire.value.w=0;
        U.lampD.value.set(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)); UG.rock.material.uniforms.glow.value=0; for(const s of UG.mir.children){ v3.copy(s.position).sub(camera.position); const d=v3.length(), c2=v3.normalize().dot(U.lampD.value), k2=Math.pow(Math.max(0,(c2-.80)/.20),2.2)*U.lamp.value; s.material.opacity=Math.min(1,k2*.9); s.scale.setScalar(.25+k2*(.5+d*.05)); } }
      U.wash.value=0; vig.style.opacity=lucid<70?Math.min(.75,(70-lucid)/70):0; return; }
    // the clock runs on when you wait, and the shadows go with it
    if(clockT<1){ clockT=Math.min(1,clockT+dt/clockDur); hour=lerp(hour0,hour1,ease(clockT)); setClock(hour); if(t-lastSun>(small?.12:.07)||clockT>=1){ lastSun=t; shade(); } }
    let c;
    if(flight){ const f=flight; f.t=Math.min(1,f.t+dt/f.dur); const k=ease(f.t), kk=k*k*(3-2*k), x=lerp(f.a[0],goal.x,kk), z=lerp(f.a[1],goal.z,kk), g=groundAt(x,z); let y=lerp(f.ya,goal.y,kk)+f.up*Math.pow(Math.sin(Math.PI*Math.min(1,k)),1.15); y=Math.max(y,g+1.6+Math.min(70,f.up*.5)*Math.min(1,Math.sin(Math.PI*k)*3)); const hd=Math.atan2(goal.x-f.a[0],-(goal.z-f.a[1])), w1=ease(f.t/.22), w2=ease((f.t-.72)/.28); const ang=(a,b,q)=>a+(((b-a+Math.PI*3)%TAU+TAU)%TAU-Math.PI)*q; const yy=ang(ang(f.yaw0,hd,w1),goal.yaw,w2), pp=lerp(lerp(f.p0,-.17,w1),goal.pitch,w2), ff=lerp(lerp(f.f0,62,w1),goal.fov,w2); c={x,y,z,yaw:yy,pitch:pp,fov:ff}; if(f.t>=1){ const l=f.then; flight=null; if(l) label(l); t0=now; } }
    else { moveT=Math.min(1,moveT+dt/moveDur); c=goal; if(from&&moveT<1){ const k=ease(moveT); let dy=((goal.yaw-from.yaw+Math.PI*3)%TAU+TAU)%TAU-Math.PI; c={ x:lerp(from.x,goal.x,k),y:lerp(from.y,goal.y,k),z:lerp(from.z,goal.z,k),yaw:from.yaw+dy*k,pitch:lerp(from.pitch,goal.pitch,k),fov:Math.exp(lerp(Math.log(from.fov),Math.log(goal.fov),k)) }; } }
    cur=c; const sway=reduce?0:1, bad=Math.max(0,(62-lucid)/62), fs=Math.min(1,c.fov/40);
    let y=c.yaw+look.yaw+(Math.sin(t*.43)*.005+Math.sin(t*.9)*.05*bad)*sway*fs, p=Math.max(-1.35,Math.min(1.3,c.pitch+look.pitch))+(Math.sin(t*.71)*.0035+Math.sin(t*.63)*.028*bad)*sway*fs, x=c.x, yy=c.y+bob+Math.sin(t*1.3)*.010*sway, z=c.z, fov=c.fov;
    if(orbit&&!flight){ const a=(reduce?.6:.6+t*.05)+look.yaw, r=7.3; x=-Math.sin(a+1.0)*r; z=Math.cos(a+1.0)*r; yy=1.75; y=Math.atan2(-x,z)+0; p=-.09+look.pitch; fov=50; }
    if(dock&&dock.pose){ const d=dock.pose(c,t,dt,W); x=d.x??x; yy=d.y??yy; z=d.z??z; y=d.yaw; p=d.pitch; fov=d.fov; }
    camera.position.set(x,yy,z); aim(y,p,fov,!!dock); U.eye.value.copy(camera.position); headYaw=y;
    const lamp=L.sunEl<-5&&S0&&S0.lampOn&&!dial.visible; U.lamp.value=lamp&&!flight?.62*(L.sunEl<-9?1:.5):0; U.lampD.value.set(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));
    if(turning||W.testSpin) for(const g of props.children) if(g.userData.wheel) g.userData.wheel.rotation.x-=dt*(reduce?0:1.9+.7*Math.sin(t*.31));
    if(live&&!flight) live(dt,t,now-t0);
    U.hazeD.value=(1/95000)*(c.fov<14?1+1.6*(14-c.fov)/14:1); U.wash.value=Math.min(.55,bad*.62)*(L.sunEl>0?1:.4); vig.style.opacity=Math.min(.85,bad*1.05).toFixed(2); const bl=bad>.35?(bad*1.6).toFixed(1):0; if(bl!==W.bl){ W.bl=bl; renderer.domElement.style.filter=bl?'blur('+bl+'px)':''; }
    tags.style.opacity=flight||clockT<1?0:1; hud(y,p,camera.fov,api.aspect||2);
  };
  function aim(y,p,fov,raw){ camera.up.set(0,1,0); camera.lookAt(camera.position.x+Math.sin(y)*Math.cos(p),camera.position.y+Math.sin(p),camera.position.z-Math.cos(y)*Math.cos(p)); W.pitch=p; W.fov=raw?fov:fov>20&&api.aspect<1.3?fov*1.13:fov; W.yaw=y; camera.fov=W.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  W.draw=()=>{ if(!goal) return; if(mode==='under'){ camera.near=.04; camera.far=260; camera.updateProjectionMatrix(); renderer.render(under,camera); return; }
    const hf=Math.atan(Math.tan(W.fov*D/2)*Math.max(1,api.aspect||2))/D; L.cull(W.yaw/D,hf,Math.abs(W.pitch)>.55||flight); L.stars.material.uniforms.px.value=Math.max(1,renderer.domElement.height/420);
    camera.near=flight?20:6; camera.far=150000; camera.updateProjectionMatrix(); renderer.render(farS,camera); if(dock) return; renderer.clearDepth(); camera.near=flight?.6:.06; camera.far=flight?1600:420; camera.updateProjectionMatrix(); renderer.render(near,camera); };
  W.L=L; W.XZ=XZ; W.PLACES=PLACES; W.debug={ get cur(){return cur}, get goal(){return goal}, get flight(){return flight}, get T(){return T}, get dock(){return dock}, get mode(){return mode}, below, prop, bottle };
  await stand('jeep',{}); nowPlace='jeep'; goal=placeShot(); cur=goal; setClock(14.5); shade();
  return W;
}
