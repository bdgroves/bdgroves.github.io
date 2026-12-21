/* ============================================================
   JAWBONE RIDGE in 3D

   You are inside a fourteen-foot cab on Smith Peak and the country is
   all the way round you. Everything is laid out by true bearing and
   distance from the tower, so the smoke stands where the game's own
   geometry says it stands, and the number the ring gives you is a
   number you can see.

   THE GROUND. East of about 12 km it is real elevation: the same
   terrain the California by Decibel map of Yosemite uses, so the crest
   on the skyline is the actual crest. West of that it is modelled, from
   the real positions and heights of the towers, towns, ridges and
   rivers with drainage worn into it. It is a portrait, not a survey.
   Distant ground drops with the curve of the earth the way it should.
   ============================================================ */
import { THREE, glb, tex, heights, json, baked, puffTexture, ease, lerp, angDiff } from './stage.js';

const D = Math.PI/180, EYE = 1.62, FLOOR = 6.2, MI = 1609.34, SUMMIT = 1175;

export default async function(api){
  const { camera, renderer, look, reduce, small } = api;
  const [info, L] = await Promise.all([json('land'), Promise.all([glb('lookout'), glb('tower'), tex('cab_day'), tex('cab_night'), tex('osborne_day'), tex('osborne_night'), tex('sight_day'), tex('sight_night'), tex('tower_day')])]);
  const [mid, far] = await Promise.all([heights('land-mid', info.mid), heights('land-far', info.far)]);

  /* ---------- the ground ---------- */
  function sample(g, G, e, n){
    const x = (e+G.half)/G.cell, y = (G.half-n)/G.cell, i = Math.max(0, Math.min(G.n-2, Math.floor(x))), j = Math.max(0, Math.min(G.n-2, Math.floor(y))), u = Math.min(1,Math.max(0,x-i)), v = Math.min(1,Math.max(0,y-j)), k = j*G.n+i;
    return (g[k]*(1-u)+g[k+1]*u)*(1-v) + (g[k+G.n]*(1-u)+g[k+G.n+1]*u)*v;
  }
  function elev(e, n){                                            // metres above the sea
    const m = Math.max(Math.abs(e), Math.abs(n));
    if(m > 31500) return sample(far, info.far, e, n);
    if(m < 28000) return sample(mid, info.mid, e, n);
    const t = ease((m-28000)/3500); return lerp(sample(mid, info.mid, e, n), sample(far, info.far, e, n), t);
  }
  const drop = r => r*r/(2*6371000)*.87;                          // earth curve, less refraction
  const Y = (e, n)=> elev(e, n) - SUMMIT - drop(Math.hypot(e, n));

  const outside = new THREE.Scene(), inside = new THREE.Scene();
  const U = { sun:{value:new THREE.Vector3(0,1,0)}, sunC:{value:new THREE.Color()}, skyC:{value:new THREE.Color()}, haze:{value:new THREE.Color()}, hazeSun:{value:new THREE.Color()}, hazeD:{value:1/42000},
    zen:{value:new THREE.Color()}, night:{value:0}, storm:{value:0}, pall:{value:0}, time:{value:0}, flash:{value:0}, flashP:{value:new THREE.Vector3(0,2000,-9000)}, fires:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,0,0))}, stars:{value:0} };
  const NOISE = 'float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return nz(p)*.5+nz(p*2.03+7.)*.27+nz(p*4.1+3.)*.15+nz(p*8.3)*.08; }\n';
  const HAZE = 'vec3 hazeAt(vec3 dir){ float s=pow(max(0.,dot(normalize(vec3(dir.x,0.,dir.z)),normalize(vec3(sun.x,0.,sun.z)))),3.); return mix(haze,hazeSun,s*(1.-night)); }\n';
  const ground = new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: 'attribute vec3 nrm; varying vec3 P,N; varying float alt; attribute float el; void main(){ P=position; N=nrm; alt=el; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 sun,sunC,skyC,haze,hazeSun,flashP; uniform float hazeD,night,flash,time,pall; uniform vec4 fires[8]; varying vec3 P,N; varying float alt;\n' + NOISE + HAZE + `
      void main(){
        vec3 n=normalize(N); float r=length(P.xz); vec2 q=P.xz;
        float px=max(length(dFdx(q)),length(dFdy(q)));                       // how much ground one pixel covers
        float big=fb(q/900.), med=fb(q/190.+4.);
        float t1=nz(q/11.), t2=nz(q/27.+9.), t3=nz(q/70.+2.);
        float k1=smoothstep(14.,3.,px), k2=smoothstep(40.,9.,px), k3=smoothstep(110.,24.,px);
        float crowns=(t1-.5)*k1*1.1+(t2-.5)*k2*.9+(t3-.5)*k3*.8;
        float south=dot(n.xz,vec2(.25,.97));                                  // +z is south
        float cover=smoothstep(430.,1050.,alt+med*420.-190.-south*330.) * (1.-smoothstep(2350.,2950.,alt+big*500.-250.));
        cover*=mix(1.,smoothstep(.34,.52,med+.12-south*.2),.55);
        vec3 grass=mix(vec3(.40,.30,.135),vec3(.30,.235,.11),med), brush=vec3(.115,.115,.052), wood=mix(vec3(.022,.040,.021),vec3(.044,.060,.028),big*.8+.1), rock=mix(vec3(.30,.285,.26),vec3(.43,.41,.385),med);
        vec3 c=mix(grass,brush,smoothstep(.42,.66,med+.12-south*.12)*.75);
        c=mix(c,wood,cover);
        c=mix(c,rock,smoothstep(.62,.36,n.y+med*.12)*(.25+.5*(1.-cover)));
        c=mix(c,rock,smoothstep(2350.,3000.,alt+big*500.-250.));
        c=mix(c,vec3(.93,.95,1.),smoothstep(3250.,3600.,alt+med*500.-180.+dot(n.xz,vec2(0.,-1.))*260.)*.8);
        c=mix(mix(vec3(.23,.185,.095),vec3(.13,.115,.055),nz(q/3.)*.7),c,smoothstep(45.,190.,r));
        c*=max(.42,1.+crowns*(.35+.95*cover));
        n=normalize(n+vec3(t1-.5,0.,t2-.5)*.5*k2*cover);
        float sh=max(0.,dot(n,sun)), up=.55+.45*n.y;
        vec3 l=sunC*sh+skyC*up;
        vec3 fd=flashP-P; float f2=dot(fd,fd); l+=vec3(.72,.80,1.)*flash*(.10+max(0.,dot(n,normalize(fd)))*1.3)*(7.e7/(f2+4.e7));
        vec3 o=c*l;
        for(int i=0;i<8;i++){ vec3 d=fires[i].xyz-P; float w=fires[i].w; if(w>0.) { float g=exp(-dot(d,d)/8.e5); o+=w*g*(vec3(.62,.17,.03)*.30+vec3(1.9,.62,.10)*smoothstep(.56,.80,nz(q/85.+float(i)*3.)*.6+nz(q/23.)*.4)*(.8+.2*sin(time*2.3+q.x*.02))); } }
        vec3 dir=P/length(P); float a=1.-exp(-r*hazeD*(1.+.6*exp(-max(0.,alt-300.)/700.)));
        o=mix(o,hazeAt(dir)+vec3(.30,.36,.5)*flash*.10,a);
        gl_FragColor=vec4(o,1.);
        #include <colorspace_fragment>
      }` });
  // A polar grid: fine at your feet and at the horizon, because you never leave the middle of it.
  { const AZ = small ? 1080 : 1440, SEC = 24, per = AZ/SEC, rad = []; let r = 7; while(r < 105000){ rad.push(r); r *= r<60 ? 1.16 : r<30000 ? 1.037 : 1.045; } rad.push(108000);
    const H = Float32Array.from({length:rad.length*(AZ+1)}); 
    for(let i=0;i<rad.length;i++) for(let a=0;a<=AZ;a++){ const t=a/AZ*2*Math.PI, e=rad[i]*Math.sin(t), n=rad[i]*Math.cos(t); H[i*(AZ+1)+a]=elev(e,n); }
    for(let s=0;s<SEC;s++){ const nv=rad.length*(per+1), pos=new Float32Array(nv*3), nr=new Float32Array(nv*3), el=new Float32Array(nv), idx=[]; let k=0;
      for(let i=0;i<rad.length;i++) for(let j=0;j<=per;j++,k++){ const a=s*per+j, t=a/AZ*2*Math.PI, R=rad[i], e=R*Math.sin(t), n=R*Math.cos(t), h=H[i*(AZ+1)+a];
        pos[k*3]=e; pos[k*3+1]=h-SUMMIT-drop(R)-(R<14?.5:0); pos[k*3+2]=-n; el[k]=h; const q=Math.max(32,Math.min(430,R*.006)), gx=(elev(e+q,n)-elev(e-q,n))/(2*q), gn=(elev(e,n+q)-elev(e,n-q))/(2*q), l=1/Math.hypot(gx,gn,1); nr[k*3]=-gx*l; nr[k*3+1]=l; nr[k*3+2]=gn*l;
        if(i<rad.length-1 && j<per){ const p=k, u=k+per+1; idx.push(p,p+1,u, p+1,u+1,u); } }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('nrm',new THREE.BufferAttribute(nr,3)); g.setAttribute('el',new THREE.BufferAttribute(el,1)); g.setIndex(idx); outside.add(new THREE.Mesh(g,ground)); ground.side = THREE.DoubleSide; }
  }

  /* ---------- the sky ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1,48,32), new THREE.ShaderMaterial({ uniforms:U, side:THREE.BackSide, depthWrite:false, depthTest:false,
    vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*viewMatrix*vec4(position*1000.+cameraPosition,1.)); }',
    fragmentShader:'uniform vec3 sun,sunC,haze,hazeSun,zen,flashP; uniform float night,storm,flash,time,stars,pall; varying vec3 d;\n'+NOISE+HAZE+`
      void main(){ vec3 v=normalize(d); float h=max(0.,v.y);
        vec3 c=mix(hazeAt(v),zen,1.-exp(-h*5.2));
        float s=max(0.,dot(v,sun)); c+=sunC*(pow(s,900.)*3.+pow(s,60.)*.22+pow(s,8.)*.05)*(1.-storm);
        if(stars>0. && v.y>0.){ vec2 q=vec2(atan(v.x,-v.z)*70.,asin(v.y)*82.); vec2 i=floor(q); float r=hh(i); vec2 f=fract(q)-.5-(vec2(hh(i+3.),hh(i+9.))-.5)*.7; c+=vec3(.9,.95,1.)*stars*smoothstep(.985,1.,r)*smoothstep(.11,.0,length(f))*smoothstep(.02,.25,v.y)*(.6+.4*sin(time*1.7+r*900.)); }
        if(v.y>.004){ vec2 p=v.xz/(v.y+.09); float w=time*.012;
          float cl=fb(p*.55+w)*.65+fb(p*1.7-w*1.4+3.)*.35;
          float fair=smoothstep(.56,.80,cl)*.55*(1.-storm)*(1.-night*.7), lid=smoothstep(.16,.50,cl)*storm;
          vec3 fc=mix(hazeAt(v)*1.05+sunC*.16,vec3(1.),.15*(1.-night));
          c=mix(c,fc,fair*smoothstep(.0,.16,v.y));
          vec3 fd=normalize(flashP); float g=pow(max(0.,dot(normalize(vec3(v.x,v.y*.6,v.z)),normalize(vec3(fd.x,.16,fd.z)))),14.);
          vec3 lc=mix(vec3(.018,.022,.034),vec3(.055,.06,.08),cl)*(1.+2.*(1.-night))+vec3(.60,.68,1.)*flash*(g*1.5+.05)*(.35+cl*1.1)+vec3(.80,.27,.06)*pall*exp(-h*5.)*(cl+.15);
          c=mix(c,lc,lid*smoothstep(.0,.05,v.y)); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -5; outside.add(sky);

  /* ---------- the timber round the foot of the tower ---------- */
  { const prof=[[0,1.0],[.16,.62],[.17,.72],[.13,.40],[.14,.50],[.07,.18],[.0,.0]].map(p=>p), pts=[new THREE.Vector2(.02,0),new THREE.Vector2(.022,.12),new THREE.Vector2(.19,.13),new THREE.Vector2(.09,.40),new THREE.Vector2(.145,.41),new THREE.Vector2(.06,.68),new THREE.Vector2(.095,.69),new THREE.Vector2(0,1)];
    const g=new THREE.LatheGeometry(pts,7), M=small?1500:2600, im=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,
      vertexShader:'varying vec3 P; varying float y,k; attribute float shade; varying vec3 N; void main(){ y=position.y; k=shade; vec4 w=instanceMatrix*vec4(position,1.); P=w.xyz; N=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader:'uniform vec3 sun,sunC,skyC,haze,hazeSun,flashP; uniform float hazeD,night,flash,pall; varying vec3 P,N; varying float y,k;\n'+NOISE+HAZE+'void main(){ vec3 c=mix(vec3(.020,.038,.020),vec3(.055,.075,.032),k)*(.45+.8*y)*(.75+.5*nz(vec2(atan(N.x,N.z)*5.,P.y*2.5))); if(y<.125) c=vec3(.045,.028,.018); vec3 l=sunC*(.25+.75*max(0.,dot(normalize(N),sun)))+skyC; l+=vec3(.7,.8,1.)*flash*.35; float r=length(P); vec3 o=mix(c*l,hazeAt(P/r),1.-exp(-r*hazeD)); gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}'}),M);
    let s=77; const R=()=>{ s=(s*16807)%2147483647; return s/2147483647; }, m=new THREE.Matrix4(), q=new THREE.Quaternion(), sh=new Float32Array(M); let k=0, guard=0;
    while(k<M && guard++<M*12){ const r=34+Math.pow(R(),1.7)*820, t=R()*6.283, e=r*Math.sin(t), n=r*Math.cos(t), y=Y(e,n); let h=9+R()*17; const cap=FLOOR+EYE-r*Math.tan((1.6+R()*2.5)*D)-y; if(cap<5) continue; h=Math.min(h,cap);
      q.setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6.28); m.compose(new THREE.Vector3(e,y-.4,-n),q,new THREE.Vector3(h*(.9+R()*.35),h,h*(.9+R()*.35))); im.setMatrixAt(k,m); sh[k]=R(); k++; }
    im.count=k; g.setAttribute('shade',new THREE.InstancedBufferAttribute(sh,1)); im.frustumCulled=false; outside.add(im); }

  /* ---------- smoke, mist, fire ---------- */
  const puff = puffTexture(), MAXP = 720;
  const pg = new THREE.InstancedBufferGeometry(); { const q=new THREE.PlaneGeometry(1,1); pg.index=q.index; pg.setAttribute('position',q.attributes.position); pg.setAttribute('uv',q.attributes.uv); }
  const pPos=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*4),4), pCol=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*4),4); pPos.setUsage(THREE.DynamicDrawUsage); pCol.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('ip',pPos); pg.setAttribute('ic',pCol);
  const puffs = new THREE.Mesh(pg,new THREE.ShaderMaterial({ uniforms:{map:{value:puff}}, transparent:true, depthWrite:false,
    vertexShader:'attribute vec4 ip,ic; varying vec2 u; varying vec4 c; void main(){ c=ic; float a=ip.x*7.+ip.y*.01; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; u=uv; vec4 p=viewMatrix*vec4(ip.xyz,1.); p.xy+=q*ip.w; gl_Position=projectionMatrix*p; }',
    fragmentShader:'uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ float a=texture2D(map,u).a; gl_FragColor=vec4(c.rgb,a*c.a);\n#include <colorspace_fragment>\n}' })); puffs.frustumCulled=false; puffs.renderOrder=5; outside.add(puffs);
  let plumes = [];
  /* The lowest angle at which the ground lets you see anything on that line. */
  function sightline(e, n){
    const d=Math.hypot(e,n), eye=FLOOR+EYE; let best=-9; for(let k=1;k<260;k++){ const r=40*Math.pow(d/40,k/260); if(r>=d*.985) break; best=Math.max(best,(Y(e*r/d,n*r/d)+3-eye)/r); } return { d, clear: best*d+eye };
  }
  function plume(brg, mi, o={}){
    const d=mi*MI, e=d*Math.sin(brg*D), n=d*Math.cos(brg*D), y=Y(e,n), s=sightline(e,n), hidden=Math.max(0,s.clear-y), w=Math.max(18,d*Math.tan(.16*D))*(o.wide||1);
    return Object.assign({ e, n, y, d, brg, hidden, w, h:hidden+Math.max(300,d*Math.tan(1.9*D))*(o.tall||1), wind:62*D, kind:'smoke', glow:0, seed:brg*13.7, base:Math.atan2(Math.max(y,s.clear)-FLOOR-EYE,d) }, o);
  }
  const tmpC = new THREE.Color();
  function drawPuffs(t){
    let k=0; const lit = tmpC.copy(U.sunC.value).multiplyScalar(.42).add(U.skyC.value).clone();
    for(const p of plumes){ const N = p.kind==='mist' ? 46 : p.small ? 30 : 84;
      const hz=1-Math.exp(-p.d*U.hazeD.value*1.1);
      for(let i=0;i<N && k<MAXP;i++){ const r1=Math.abs(Math.sin(i*127.1+p.seed))%1, r2=Math.abs(Math.sin(i*311.7+p.seed*2))%1, r3=Math.abs(Math.sin(i*74.7+p.seed*3))%1;
        let x,y,z,s,a,c=.62; 
        if(p.kind==='mist'){ const f=(i/N+t*.004)%1, off=(r1-.5)*p.w*26; x=p.e+Math.cos(p.brg*D)*off; z=-(p.n-Math.sin(p.brg*D)*off); y=Math.max(Y(x,-z), p.y+p.hidden*.96)+p.w*(.2+1.4*f*r2); s=p.w*(3.2+3*r3); a=.20*Math.sin(f*Math.PI); c=.95; }
        else { const f=(i/N+t*(.016+.004*r1))%1, hh=p.h*Math.pow(f,.86), free=Math.max(0,hh-p.hidden-p.h*.16), lean=free*(.35+free/p.h*1.5);                 // straight up until it clears the ridge, then the wind has it
          const sw=p.w*(.45+2.6*f+.9*f*f), jx=(r1-.5)*sw*.8, jz=(r2-.5)*sw*.8; x=p.e+Math.sin(p.wind)*lean+jx; z=-p.n-Math.cos(p.wind)*lean+jz; y=p.y+hh+(r3-.5)*sw*.3; s=sw*(1.5+.7*r3); a=(p.dense||.66)*Math.pow(1-f,1.15)*Math.min(1,f*20+.3); c=lerp(.42,.72,f); }
        pPos.setXYZW(k,x,y,z,s); const hC=U.haze.value, g=p.glow*Math.max(0,1-((y-p.y)/(p.h*.42)));
        pCol.setXYZW(k, lerp(lit.r*c,hC.r,hz)+g*1.0, lerp(lit.g*c,hC.g,hz)+g*.33, lerp(lit.b*c,hC.b,hz)+g*.06, a); k++; } }
    pg.instanceCount=k; puffs.visible=k>0; pPos.needsUpdate=pCol.needsUpdate=true;
  }

  /* ---------- lightning ---------- */
  const bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms:{ k:{value:0} }, transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, vertexShader:'attribute float w; varying float v; void main(){ v=w; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader:'uniform float k; varying float v; void main(){ float e=1.-abs(v); gl_FragColor=vec4((vec3(.75,.84,1.)*pow(e,2.)*1.2+vec3(1.)*pow(e,9.)*2.)*k,1.); }' })); bolt.frustumCulled=false; bolt.renderOrder=6; outside.add(bolt);
  function strike(brg, mi, seed){
    const d=mi*MI, e=d*Math.sin(brg*D), n=d*Math.cos(brg*D), y0=Y(e,n), top=Math.max(y0+900,1500+d*.05), rx=Math.cos(brg*D), rz=Math.sin(brg*D), pos=[], wv=[], idx=[]; let s=seed||Math.random()*1e4; const R=()=>{ s=Math.sin(s*12.9898+4.1)*43758.5453; s-=Math.floor(s); return s; };
    const seg=(x0,y0_,x1,y1,w)=>{ const k=pos.length/3, dx=x1-x0, dy=y1-y0_, l=Math.hypot(dx,dy)||1, ox=-dy/l*w, oy=dx/l*w; for(const [x,y,v] of [[x0+ox,y0_+oy,1],[x0-ox,y0_-oy,-1],[x1+ox,y1+oy,1],[x1-ox,y1-oy,-1]]){ pos.push(e+rx*x,y,-n+rz*x); wv.push(v); } idx.push(k,k+1,k+2,k+1,k+3,k+2); };
    const path=(x,y,yEnd,w,dep,bias)=>{ const n_=dep?9:26, st=(yEnd-y)/n_; for(let i=0;i<n_;i++){ const nx=x+(R()-.5)*Math.abs(st)*1.5+bias*Math.abs(st)*.5, ny=y+st; seg(x,y,nx,ny,w*(dep?1-i/n_*.8:1)); if(!dep && R()<.3) path(nx,ny,ny-(ny-yEnd)*(.2+R()*.4),w*.42,1,(R()-.5)*3); x=nx; y=ny; } return x; };
    const xe=path(0,top,y0,d*.0011,0,0); for(let i=0;i<pos.length;i+=3){ const f=1-(pos[i+1]-y0)/(top-y0), q=Math.max(0,f); pos[i]-=rx*xe*q; pos[i+2]-=rz*xe*q; }          // it lands exactly on its bearing
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('w',new THREE.Float32BufferAttribute(wv,1)); g.setIndex(idx); bolt.geometry.dispose(); bolt.geometry=g; U.flashP.value.set(e,Math.max(700,y0+900),-n);
  }

  /* ---------- the cab, the instrument, the tower ---------- */
  const [LG, TG, cd, cn, od, on_, sd, sn, td] = L;
  const mC=baked(cd,cn), mO=baked(od,on_), mS=baked(sd,sn), mT=baked(td,td), cab=new THREE.Group(), tower=new THREE.Mesh(TG.tower,mT);
  const sight=new THREE.Mesh(LG.sight,mS); cab.add(new THREE.Mesh(LG.cab,mC), new THREE.Mesh(LG.osborne,mO), sight); cab.position.y=FLOOR; inside.add(cab, tower);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color:0xffa040,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); glow.position.set(-1.86,FLOOR+1.0,-.1); glow.scale.setScalar(.9); inside.add(glow);

  /* ---------- light by the clock ---------- */
  const C=(r,g,b)=>new THREE.Color(r,g,b), mixC=(o,a,b,t)=>o.copy(a).lerp(b,t);
  function clock(hour, o){
    const dec=(o.dec===undefined?20:o.dec)*D, lat=37.8*D, H=(hour-13.1)*15*D, sel=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H)), az=Math.atan2(-Math.cos(dec)*Math.sin(H),Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(H));
    U.sun.value.set(Math.sin(az)*Math.cos(sel),Math.sin(sel),-Math.cos(az)*Math.cos(sel)); const el=sel/D, day=ease((el+5)/13), low=ease(1-(el-2)/26), n=1-day; U.night.value=n;
    mixC(U.sunC.value,C(1.75,1.62,1.36),C(1.9,1.02,.46),low).multiplyScalar(ease((el+1.5)/7)); mixC(U.skyC.value,C(.40,.50,.68),C(.46,.40,.44),low).multiplyScalar(.12+.88*day);
    if(n>.5) U.skyC.value.set(.035,.048,.085);
    mixC(U.zen.value,C(.13,.29,.60),C(.17,.26,.47),low); mixC(U.haze.value,C(.56,.66,.76),C(.66,.55,.50),low); mixC(U.hazeSun.value,C(.80,.79,.74),C(1.15,.66,.32),low);
    if(n>0){ U.zen.value.lerp(C(.006,.010,.026),n); U.haze.value.lerp(C(.022,.032,.060),n); U.hazeSun.value.lerp(C(.03,.035,.06),n); }
    U.stars.value=n*(o.storm?0:1); U.storm.value=o.storm||0; U.pall.value=o.pall||0; U.hazeD.value=o.haze||1/52000;
    if(o.storm){ U.haze.value.multiplyScalar(lerp(1,.6,o.storm)); }
    if(o.pall){ const p=o.pall; U.haze.value.lerp(C(.40,.155,.050),p*.86); U.hazeSun.value.lerp(C(.75,.27,.06),p*.7); U.zen.value.lerp(C(.10,.050,.036),p*.85); U.sunC.value.lerp(C(1.0,.36,.12),p*.7); U.skyC.value.lerp(C(.30,.17,.11),p*.65); }
    const lamp=Math.max(n,o.lamp||0); for(const m of [mC,mO,mS]){ m.uniforms.mixv.value=lamp; m.uniforms.ta.value.copy(C(1,1,1).lerp(C(1.08,.80,.60),low*.75)).lerp(C(.95,.50,.28),(o.pall||0)*.8).multiplyScalar(lerp(.5,1,day)*(1-.35*(o.pall||0))); }
    mT.uniforms.ta.value.copy(C(1,1,1).lerp(C(1.15,.72,.48),low*.8)).lerp(C(1.0,.42,.2),(o.pall||0)*.8).multiplyScalar(lerp(.10,1,day)); mT.uniforms.fogC.value.copy(U.haze.value); mT.uniforms.fogD.value=.0008; glow.material.opacity=lamp*.5;
  }

  /* ---------- where the camera is ---------- */
  let V={}, key='', cur={h:0,p:0,fov:58,x:0,y:FLOOR+EYE,z:0}, from=null, moveT=1, sightOn=null, bolts=null, nextBolt=0, flashT=9;
  const W = { look:{ yaw:0, pitch:.5, down:.75 }, scene:outside };
  /* Stand on the far side of the Firefinder from whatever you are looking at,
     so the instrument is always between you and the country. */
  function pose(v, yaw, pitch, t){
    if(v.out){ const a=(v.az+yaw/D+(reduce?0:t*1.1))*D, el=(v.el||6)*D-pitch*.8, r=v.r; return { x:r*Math.sin(a)*Math.cos(el), y:Math.max(-1.2,4.5+r*Math.sin(el)), z:r*Math.cos(a)*Math.cos(el), lx:0, ly:v.ly||5.2, lz:0, fov:v.fov||38 }; }
    const h=v.h*D+yaw, back=v.back===undefined?1.12:v.back, p=(v.p||0)*D+pitch; const x=-Math.sin(h)*back, z=Math.cos(h)*back, y=FLOOR+(v.eye||EYE);
    return { x, y, z, lx:x+Math.sin(h)*Math.cos(p), ly:y+Math.sin(p), lz:z-Math.cos(h)*Math.cos(p), fov:v.fov||60 };
  }
  const HOUR = s=> s ? parseInt(s.slice(0,2),10)+parseInt(s.slice(2),10)/60 : 14;

  W.update = st=>{
    const b=st.badge||'', S=st.S||{}, sm=S.smoke, now=S.now||{}, part=b.split(' \u00b7 ')[1]||'';
    if(b==='CHECK') return false;
    const k=b+'|'+(sm?sm.i:'')+'|'+(S.stormIdx||0)+'|'+(S.wroteThrough||''); if(k===key) return false; const first=!key; key=k;
    const fire = sm && sm.fire ? { brg:st.G.bearing(st.G.TOWERS.smith,sm.fire), mi:Math.max(.6,st.G.distance(st.G.TOWERS.smith,sm.fire)) } : null;
    bolts=null; plumes=[]; let v={h:20,p:-9}, hr=14, env={};
    const smokes=()=>{ if(!fire) return; plumes=[ sm.real===false ? plume(sm.brg,sm.mi,{kind:'mist'}) : plume(fire.brg,fire.mi) ]; };
    if(b==='JUNE'){ v={out:1,az:152,el:4,r:23,fov:42,ly:5.6}; hr=17.6; }
    else if(b==='THE THREE THINGS'){ v={h:38,p:-13,fov:64}; hr=17; }
    else if(b==='WHO YOU ARE'){ v={h:285,p:-15,fov:66}; hr=18.2; }
    else if(b==='FIRST LIGHT'){ v={h:354.8,p:-21,fov:56}; hr=6.9; }
    else if(b==='A WORD FROM DUCKWALL'){ v={h:354.8,p:-5,fov:46}; hr=10.5; }
    else if(/DRY LIGHTNING|STRIKE|AFTER/.test(part)){ const list=S.stormStrikes||[], i=Math.min(S.stormIdx||0,list.length-1); hr=22.5; env={storm:part==='AFTER'?.35:1,haze:1/60000};
      if(/STRIKE/.test(part) && list[i]){ const q=st.G.bearing(st.G.TOWERS.smith,list[i]), m=Math.max(1.6,st.G.distance(st.G.TOWERS.smith,list[i])); v={h:q-7,p:-7,fov:46}; bolts=[{brg:q,mi:m}]; nextBolt=.35; }
      else if(part==='AFTER') v={h:300,p:-17,fov:64};
      else { v={h:62,p:-8,fov:52}; bolts=[0,1,2,3,4].map(j=>({brg:30+j*17+(j*37%11),mi:5+(j*3.7)%9})); nextBolt=.8; } }
    else if(b==='29 AUGUST'){ hr=20.05; env={storm:.72,pall:.75,haze:1/24000,dec:9,lamp:.8}; v={h:S.wroteThrough?300:12,p:S.wroteThrough?-16:-8,fov:S.wroteThrough?62:50};
      plumes=[[-24,6.2],[8,4.4],[31,8.5],[58,11],[-52,9.5],[92,7],[336,12.5]].map(([a,m],i)=>plume((a+360)%360,m,{wide:2.6,dense:.62,glow:1.7,small:i>3,tall:2.6})); bolts=[-18,14,40,75].map((a,i)=>({brg:(a+360)%360,mi:7+i*2})); nextBolt=3; }
    else if(b==='SEPTEMBER'){ v={out:1,az:205,el:1.5,r:27,fov:42,ly:6}; hr=18.2; env={pall:.85,haze:1/9000,dec:4}; plumes=[[20,3.0],[340,3.6],[60,4.4]].map(([a,m])=>plume(a,m,{wide:4,dense:.5,glow:1.1,tall:4.2})); }
    else if(now.day){ hr=HOUR(now.time); env={dec:now.day.startsWith('AUG')?13:22}; smokes(); const p0=plumes[0], a=p0?p0.base/D:-3;
      if(part==='THE RADIO') v={h:262,p:-19,fov:62};
      else if(part==='THE TAPE') v={h:fire?fire.brg:0,p:-26,fov:58};
      else if(part==='SIZE') v={h:fire.brg,p:a+1.0,fov:9,back:0,glass:1};
      else if(part==='CROSS-SHOT'||part==='NO GOOD') v={h:part==='NO GOOD'?57:354.8,p:-8,fov:44};
      else if(part==='THE FIREFINDER') v={h:fire?fire.brg:0,p:-14,fov:56};
      else v={h:(sm&&sm.real===false?sm.brg:fire?fire.brg:0)+((sm&&sm.i||0)%2?13:-13),p:Math.max(-10,a-6),fov:44}; }
    else return first;
    clock(hr,env); from=first?null:cur; moveT=0; V=v; W.look.yaw=0; tower.visible=!!v.out; cab.visible=!v.out&&!v.glass; glow.visible=cab.visible; mask.style.display=v.glass&&!sightOn?'block':'none'; flashT=9; U.flash.value=0; bolt.visible=false;
    return true;
  };
  W.dock = o=>{ sightOn=o; if(o){ mask.style.display='none'; } };
  W.send = m=>{ if(sightOn) Object.assign(sightOn,m); };

  const mask=document.createElement('div'); mask.className='stageGlass'; mask.style.display='none'; W.overlay=mask;
  let needle=0;
  W.frame = (dt,t)=>{
    U.time.value=t; let c;
    if(sightOn){ const p0=plumes[0]; const hF=sightOn.fov||22, vF=2*Math.atan(Math.tan(hF*D/2)/api.aspect)/D, sway=reduce?0:1; c={ x:0,y:FLOOR+EYE,z:0,h:sightOn.heading+Math.sin(t*1.3)*.012*sway, p:(p0?p0.base/D:-2)+vF*.10+Math.sin(t*.9)*.02*sway, fov:vF }; const h=c.h*D,p=c.p*D; c.lx=c.x+Math.sin(h)*Math.cos(p); c.ly=c.y+Math.sin(p); c.lz=c.z-Math.cos(h)*Math.cos(p); cab.visible=false; tower.visible=false; glow.visible=false; }
    else { cab.visible=!V.out&&!V.glass; glow.visible=cab.visible; tower.visible=!!V.out; c=pose(V,look.yaw,look.pitch,t); moveT=Math.min(1,moveT+dt/(reduce?.01:1.6));
      if(from && moveT<1 && !V.out && !from.out){ const k=ease(moveT), h0=Math.atan2(from.lx-from.x,-(from.lz-from.z))/D, h1=Math.atan2(c.lx-c.x,-(c.lz-c.z))/D, p0=Math.asin(Math.max(-1,Math.min(1,from.ly-from.y))), p1=Math.asin(Math.max(-1,Math.min(1,c.ly-c.y))), h=(h0+angDiff(h1,h0)*k)*D, p=lerp(p0,p1,k), b=V.back===undefined?1.12:V.back, x=-Math.sin(h)*b, z=Math.cos(h)*b;
        c={ x, y:c.y, z, lx:x+Math.sin(h)*Math.cos(p), ly:c.y+Math.sin(p), lz:z-Math.cos(h)*Math.cos(p), fov:lerp(from.fov,c.fov,k) }; }
      c.out=!!V.out; if(api.aspect<1.3 && !V.out && !V.glass) c.fov*=1.12; if(moveT>=1||!from) cur=c; else if(moveT<1) { cur=Object.assign({},from); if(moveT>.98) cur=c; } }
    camera.position.set(c.x,c.y,c.z); camera.up.set(0,1,0); camera.lookAt(c.lx,c.ly,c.lz); W.fov=c.fov;
    needle+=angDiff(V.h===undefined?0:V.h+look.yaw/D,needle)*(1-Math.exp(-dt*3)); sight.rotation.y=-needle*D;
    // weather. One soft flash at a time with seconds between them, never a strobe.
    if(bolts && !reduce){ nextBolt-=dt; if(nextBolt<=0){ const q=bolts[Math.floor(Math.random()*bolts.length)]; strike(q.brg,q.mi); flashT=0; bolt.visible=true; nextBolt=4.5+Math.random()*4; } }
    if(bolts && reduce && !bolt.visible){ strike(bolts[0].brg,bolts[0].mi,3); bolt.visible=true; flashT=.35; }
    if(!reduce) flashT+=dt; const f=flashT<.06?flashT/.06:Math.exp(-(flashT-.06)*2.3); U.flash.value=flashT<4?f*1.1:0; bolt.material.uniforms.k.value=flashT<1.6?Math.exp(-flashT*2.6)*1.5:0; const fl=U.flash.value; for(const m of [mC,mO,mS]) m.uniforms.add.value.setRGB(.10*fl,.12*fl,.18*fl); mT.uniforms.add.value.setRGB(.2*fl,.24*fl,.33*fl);
    for(let i=0;i<8;i++){ const p=plumes[i], q=U.fires.value[i]; if(p&&p.glow) q.set(p.e,p.y+60,-p.n,p.glow*1.1*(1+.12*Math.sin(t*2.1+i*2))); else q.w=0; }
    glow.material.opacity=Math.min(.6,mC.uniforms.mixv.value*(.42+(reduce?0:.05*Math.sin(t*9)+.04*Math.sin(t*23))));
    drawPuffs(reduce?40:t);
  };
  W.draw = ()=>{ camera.fov=W.fov; camera.near=3; camera.far=140000; camera.updateProjectionMatrix(); renderer.render(outside,camera); if(!sightOn && !V.glass){ renderer.clearDepth(); camera.near=.05; camera.far=120; camera.updateProjectionMatrix(); renderer.render(inside,camera); } };
  W.debug = { plume, Y, elev, get plumes(){ return plumes; }, U, strike };
  return W;
}
