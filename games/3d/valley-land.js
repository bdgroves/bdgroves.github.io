/* ============================================================
   valley-land.js: Railroad Valley itself

   The ground is the real one: USGS 3DEP elevation for 72 km by 72 km
   round the Jeep (31 m cells inside 32 km, 62 m outside it) with NAIP
   aerial photography over it. The photograph has had its own sunlight
   divided out, so the light here can come from wherever the sun really
   is at that hour on a late-August day at 38.3 north. Mountains throw
   real shadows across the valley floor.

   One thing is not real: there are centre-pivot farm fields about six
   kilometres south of where the Jeep stops. They are painted out.

   x is east, z is south, in metres from the Jeep. `at` is the place you
   are standing; everything drawn is relative to it, y = 0 at your feet.
   ============================================================ */
import { THREE, tex, json, ease, lerp } from './stage.js';
import { geometries } from './mesh.js';

const D = Math.PI/180, ASSET = new URL('./assets/', import.meta.url).href, VER = '?v=1';
const clamp = (x,a,b)=> x<a?a:x>b?b:x;

async function dem(name, I){
  const r = await fetch(ASSET+'rv-'+name+'.dem.gz'+VER); if(!r.ok) throw new Error(name);
  let b = await r.arrayBuffer(); const h = new Uint8Array(b,0,2);
  if(h[0]===0x1f && h[1]===0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = I.n, u = new Uint8Array(b), q = new Int32Array(n*n), f = new Float32Array(n*n), N = n*n;
  for(let j=0,k=0;j<n;j++) for(let i=0;i<n;i++,k++){ const z=u[k]|(u[k+N]<<8), d=(z>>1)^-(z&1); q[k]=d+(i?q[k-1]:0)+(j?q[k-n]:0)-(i&&j?q[k-n-1]:0); f[k]=q[k]*I.step; }
  return f;                                                                  // metres above 1430
}

export const mesh = name=> geometries(THREE, name);

/* The brighter stars, right ascension in hours, declination in degrees, magnitude. */
const STARS = [[11.06,61.75,1.8],[11.03,56.38,2.4],[11.90,53.69,2.4],[12.26,57.03,3.3],[12.90,55.96,1.8],[13.40,54.93,2.2],[13.79,49.31,1.9],
 [2.53,89.26,2.0],[14.85,74.16,2.1],[15.35,71.83,3.0],[0.15,59.15,2.3],[0.68,56.54,2.2],[0.95,60.72,2.4],[1.43,60.24,2.7],[1.91,63.67,3.4],
 [18.62,38.78,0.0],[20.69,45.28,1.3],[19.85,8.87,.8],[20.37,40.26,2.2],[19.51,27.96,3.1],[20.77,33.97,2.5],[19.75,45.13,2.9],[18.83,33.36,3.5],[18.98,32.69,3.2],
 [14.26,19.18,0.0],[16.49,-26.43,1.0],[13.42,-11.16,1.0],[15.58,26.71,2.2],[14.75,27.07,2.4],[13.91,18.40,2.7],[16.09,-19.81,2.6],[16.01,-22.62,2.3],[15.98,-26.11,2.9],[16.84,-34.29,2.3],[17.56,-37.10,1.6],[17.62,-43.0,1.9],[17.71,-39.03,2.4],
 [18.40,-34.38,1.8],[18.92,-26.30,2.0],[19.04,-29.88,2.6],[18.35,-29.83,2.7],[18.47,-25.42,2.8],[18.10,-30.42,3.0],[18.76,-26.99,3.2],[19.12,-27.67,3.3],[17.58,12.56,2.1],[17.17,-15.72,2.4],[16.50,21.49,2.8],[16.69,31.60,2.8],[17.94,51.49,2.2],[17.51,52.30,2.8],
 [23.06,15.21,2.5],[23.08,28.08,2.4],[0.22,15.18,2.8],[0.14,29.09,2.1],[21.74,9.88,2.4],[1.16,35.62,2.1],[2.06,42.33,2.1],[2.12,23.46,2.0],[1.91,20.81,2.6],[22.96,-29.62,1.2],[0.73,-17.99,2.0],[21.31,62.59,2.4],[22.14,-46.96,1.7],[21.53,-5.57,2.9],[22.10,-0.32,2.9],[20.35,-14.78,3.1],[21.78,-16.13,2.9],
 [3.41,49.86,1.8],[3.14,40.96,2.1],[3.96,40.01,2.9],[3.79,24.11,2.9],[3.75,24.05,3.7],[3.77,24.37,3.9],[3.78,23.95,4.1],[3.82,24.05,3.6],[4.60,16.51,.9],[5.44,28.61,1.7],[5.28,46.0,.1],[5.99,44.95,1.9],[5.92,7.41,.5],[5.24,-8.20,.1],[5.42,6.35,1.6],[5.68,-1.94,1.7],[5.60,-1.20,1.7],[5.53,-.30,2.2],[5.80,-9.67,2.1],[6.75,-16.72,-1.4],[7.66,5.22,.4],[7.58,31.89,1.6],[7.76,28.03,1.1],[10.14,11.97,1.4],[11.82,14.57,2.1],[10.33,19.84,2.0]];

export async function land(api){
  const { renderer, small, reduce } = api;
  const I = await json('rv-land'), [mid, far, aerial] = await Promise.all([dem('mid',I.mid), dem('far',I.far), tex('rv-land')]);

  /* ---------- heights, on both sides of the fence ---------- */
  function samp(a, g, x, z){ const n=g.n, u=clamp((x/g.size+.5)*n-.5,0,n-1.001), v=clamp((z/g.size+.5)*n-.5,0,n-1.001), i=u|0, j=v|0, s=u-i, t=v-j, k=j*n+i; return (a[k]*(1-s)+a[k+1]*s)*(1-t)+(a[k+n]*(1-s)+a[k+n+1]*s)*t; }
  const H = (x, z)=>{ const m=Math.max(Math.abs(x),Math.abs(z)); if(m<15200) return samp(mid,I.mid,x,z); const f=samp(far,I.far,x,z); if(m>15900) return f; const t=(m-15200)/700; return lerp(samp(mid,I.mid,x,z),f,t*t*(3-2*t)); };
  function gpu(a, n, size){
    const h=new Uint16Array(n*n*2), nr=new Uint8Array(n*n*2), hf=THREE.DataUtils.toHalfFloat, c=size/n, lut={};
    for(let k=0;k<n*n;k++){ const hi=Math.floor(a[k]/16)*16; h[k*2]=lut[hi]??(lut[hi]=hf(hi)); h[k*2+1]=hf(a[k]-hi); }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i, gx=(a[j*n+Math.min(n-1,i+1)]-a[j*n+Math.max(0,i-1)])/(2*c), gz=(a[Math.min(n-1,j+1)*n+i]-a[Math.max(0,j-1)*n+i])/(2*c), l=1/Math.hypot(gx,gz,1); nr[k*2]=127.5-gx*l*127; nr[k*2+1]=127.5-gz*l*127; }
    const t=new THREE.DataTexture(h,n,n,THREE.RGFormat,THREE.HalfFloatType); t.minFilter=t.magFilter=THREE.LinearFilter; t.needsUpdate=true;
    const m=new THREE.DataTexture(nr,n,n,THREE.RGFormat,THREE.UnsignedByteType); m.minFilter=THREE.LinearMipmapLinearFilter; m.magFilter=THREE.LinearFilter; m.generateMipmaps=true; m.anisotropy=4; m.unpackAlignment=2; m.needsUpdate=true; return [t,m];
  }
  const [hM,nM]=gpu(mid,I.mid.n,I.mid.size), [hF,nF]=gpu(far,I.far.n,I.far.size);
  aerial.anisotropy = 8; aerial.wrapS=aerial.wrapT=THREE.ClampToEdgeWrapping;

  const v3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)}), v4=(x=0,y=0,z=0,w=0)=>({value:new THREE.Vector4(x,y,z,w)}), f1=(x=0)=>({value:x}), blank=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1); blank.needsUpdate=true;
  const SM = small?512:768;
  const sunRT = new THREE.WebGLRenderTarget(SM,SM,{ depthBuffer:false, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, type:THREE.UnsignedByteType });
  const GR = 70, grRT = new THREE.WebGLRenderTarget(small?768:1024,small?768:1024,{ depthBuffer:false, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
  const PS = small?1024:1536, prRT = new THREE.WebGLRenderTarget(PS,PS,{ minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter }); prRT.depthTexture=new THREE.DepthTexture(PS,PS,THREE.UnsignedIntType);

  const U = {
    hM:{value:hM}, hF:{value:hF}, nM:{value:nM}, nF:{value:nF}, aer:{value:aerial}, sunT:{value:sunRT.texture}, grT:{value:grRT.texture}, prT:{value:prRT.depthTexture}, prM:{value:new THREE.Matrix4()}, prK:f1(0),
    at:v3(), h0:f1(), eye:v3(0,1.62,0), flat:v4(0,0,6,0),
    sun:v3(0,1,0), sunC:v3(), skyC:v3(), haze:v3(), hazeSun:v3(), zen:v3(), venus:v3(), hazeD:f1(1/70000), night:f1(), expo:f1(1), time:f1(), heat:f1(), storm:f1(), stormD:v3(1,0,0), sid:f1(), wash:f1(0),
    da_:{value:blank}, da:{value:blank}, dan:{value:blank}, db:{value:blank}, dbn:{value:blank}, dA:v3(.4,.35,.3), dB:v3(.4,.35,.3), dS:v4(2.4,2.4,.5,0), veg:f1(.3), road:v4(0,0,0,1), roadK:f1(0), roadW:f1(1), lamp:f1(0), lampD:v3(0,0,-1), fire:v4(), wet:v4(), hole:v4()
  };
  const NOISE = `float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
   float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
   float fb(vec2 p){ return nz(p)*.5+nz(p*2.03+7.)*.27+nz(p*4.1+3.)*.15+nz(p*8.3)*.08; }\n`;
  const LIGHT = `uniform vec3 sun,sunC,skyC,haze,hazeSun,zen,venus,eye,lampD; uniform float hazeD,night,expo,time,heat,lamp,wash; uniform vec4 fire;
   vec3 hazeAt(vec3 d){ vec2 a=normalize(d.xz+1e-5),b=normalize(sun.xz+1e-5); float c=dot(a,b); float s=pow(max(0.,c),4.)*.8+pow(max(0.,c),40.)*.5; vec3 h=mix(haze,hazeSun,min(1.,s)*(1.-night)); return mix(h,venus,max(0.,-c)*(1.-night)*smoothstep(.30,.02,sun.y)*.8); }
   vec3 air(vec3 c,vec3 p){ vec3 q=p-eye; float r=length(q); float a=1.-exp(-r*hazeD*(1.+.5*exp(-max(0.,p.y)/260.))); return mix(c,hazeAt(q/r),a); }
   vec3 fin(vec3 x){ x*=expo; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=clamp(x,0.,1.); float l=dot(x,vec3(.3,.6,.1)); return mix(x,vec3(l)*1.06+.05,wash); }
   vec3 torch(vec3 p,vec3 n){ if(lamp<=0.) return vec3(0.); vec3 o=eye+vec3(0.,.06,0.), q=p-o; float r=length(q); vec3 d=q/r; float c=dot(d,lampD); float cone=smoothstep(.86,.985,c)*.85+smoothstep(.55,1.,c)*.10; return vec3(1.,.86,.66)*lamp*cone*(.25+.75*max(0.,dot(n,-d)))*9./(2.6+r*r*.33); }
   vec3 ember(vec3 p,vec3 n){ if(fire.w<=0.) return vec3(0.); vec3 q=fire.xyz-p; float r=length(q); return vec3(1.,.40,.12)*fire.w*(.35+.65*max(0.,dot(n,q/r)))/(0.3+r*r); }\n`;
  const PSHADOW = `uniform sampler2D prT; uniform mat4 prM; uniform float prK;
   float propShade(vec3 p,vec3 n){ if(prK<=0.) return 1.; vec4 q=prM*vec4(p+n*.03,1.); vec3 s=q.xyz*.5+.5; if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.) return 1.; float w=0.,e=1./${PS}.; for(int i=0;i<9;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*e*1.2; w+=step(s.z-.0012,texture2D(prT,s.xy+o).r); } return mix(1.,w/9.,prK); }\n`;
  const HGT = `uniform sampler2D hM,hF; uniform vec3 at; uniform float h0; uniform vec4 flat_;
   float hA(vec2 p){ float m=max(abs(p.x),abs(p.y)); vec2 b=texture2D(hF,p/${I.far.size.toFixed(1)}+.5).rg; float f=b.r+b.g; if(m>15900.) return f; vec2 a=texture2D(hM,p/${I.mid.size.toFixed(1)}+.5).rg; return mix(a.r+a.g,f,smoothstep(15200.,15900.,m)); }\n`.replace('flat_','flt');
  U.flt=U.flat;

  /* ---------- the ground ---------- */
  const groundMat = new THREE.ShaderMaterial({ uniforms:U,
    vertexShader: HGT+`uniform vec3 eye; varying vec3 P; void main(){ vec2 q=position.xz+eye.xz; float r=length(position.xz), y=hA(at.xz+q)-h0; float d=length(q-flt.xy); y=mix(flt.w,y,smoothstep(flt.z,flt.z*3.,d)); y-=r*r*6.8e-8; P=vec3(q.x,y,q.y); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    fragmentShader: `precision highp sampler2D; uniform sampler2D aer,nM,nF,sunT,grT,da,dan,db,dbn; uniform vec3 at,dA,dB; uniform vec4 dS,road,wet,hole; uniform float veg,roadK,roadW,storm; varying vec3 P;\n`+NOISE+LIGHT+PSHADOW+`
     float dash(float s){ return step(fract(s/12.2),.25); }
     void main(){
       if(hole.w>0.){ vec2 hq=abs(P.xz-hole.xy); if(hole.w<1.5?max(hq.x,hq.y)<hole.z:length(hq*vec2(.74,1.))<hole.z) discard; }
       vec2 a=at.xz+P.xz, uf=a/${I.far.size.toFixed(1)}+.5; float r=length(P-eye), m=max(abs(a.x),abs(a.y));
       vec2 nn=mix(texture2D(nM,a/${I.mid.size.toFixed(1)}+.5).rg,texture2D(nF,uf).rg,smoothstep(15200.,15900.,m))*2.-1.; nn*=smoothstep(6.,60.,length(P.xz)); vec3 n=normalize(vec3(nn.x*1.15,sqrt(max(.05,1.-dot(nn,nn))),nn.y*1.15));
       vec3 ph=texture2D(aer,uf).rgb; float pl=dot(ph,vec3(.3,.6,.1)); ph=pow(ph,vec3(1.45))*1.02; ph=mix(vec3(dot(ph,vec3(.3,.6,.1))),ph,1.45);
       float px=r*.0021*max(1.,min(30.,r/max(.4,eye.y-P.y)*.12));
       // underfoot: two real ground textures, broken up so they never tile
       vec2 g=P.xz+mod(at.xz,vec2(64.)); float bl=fb(a/23.); bl=smoothstep(.38,.62,bl+dS.z-.5);
       float near=smoothstep(300.,34.,r); vec3 c=ph;
       if(near>0.){ vec2 q1=g/dS.x, q2=mat2(.8,.6,-.6,.8)*g/(dS.x*5.3); vec3 A=texture2D(da,q1).rgb/dA*mix(vec3(1.),texture2D(da,q2).rgb/dA,.55); vec2 q3=mat2(.6,-.8,.8,.6)*g/dS.y; vec3 B=texture2D(db,q3).rgb/dB*mix(vec3(1.),texture2D(db,q3*.21).rgb/dB,.55);
         A=pow(A,vec3(.78)); B=pow(B,vec3(.78)); vec3 dt=mix(B*dB,A*dA,bl)*.76*(.80+.4*fb(a/7.)), gl=mix(vec3(1.),ph/max(.05,pl*pl*1.2),.5); float dl=dot(dt,vec3(.3,.6,.1)); c=mix(ph,mix(dt,ph*dl/max(.02,dot(mix(dB,dA,bl),vec3(.3,.6,.1))),.42),near);
         float nk=smoothstep(70.,3.,r); if(nk>0.){ vec3 dn=mix(texture2D(dbn,q3).rgb,texture2D(dan,q1).rgb,bl)*2.-1.; n=normalize(n+vec3(dn.x,0.,-dn.y)*nk*mix(.34,.72,smoothstep(.05,.45,sun.y))); } }
       // brush, seen from too far off to be separate plants
       float dens=veg*smoothstep(.66,.50,pl)*(.35+1.3*fb(a/90.)); { float s1=smoothstep(7.,1.2,px), s2=smoothstep(26.,6.,px); float d1=smoothstep(.60,.78,nz(a/1.7)*.7+nz(a/5.)*.4+dens*.22), d2=smoothstep(.45,.8,nz(a/9.)); float k=mix(mix(.42,d2*.8,s2),d1,s1)*smoothstep(35.,140.,r)*min(1.,dens*2.1); c=mix(c,mix(vec3(.115,.115,.078),vec3(.19,.185,.13),nz(a/4.)),k*.62); }
       if(wet.w>0.){ float w=length(P.xz-wet.xy+vec2(nz(a/3.)-.5,nz(a/3.+9.)-.5)*wet.z*.7); c=mix(c,vec3(.075,.105,.032)*(.7+.6*nz(a*1.7)),wet.w*smoothstep(wet.z*1.2,wet.z*.55,w)); }
       // a road runs out to the horizon
       float rs=1.,rg=0.; if(roadK>0.){ vec2 q=P.xz-road.xy; float s=dot(q,road.zw), t=dot(q,vec2(-road.w,road.z))+sin(s/420.+1.)*min(9.,s*s/90000.)*(roadK>2.5?0.:1.); float f=smoothstep(5200.,900.,abs(s)); float aw=max(.04,px*1.4);
         if(roadK<1.5){ float ru=smoothstep(.36+aw,.20,abs(abs(t)-.78)); vec3 rt=mix(mix(dA,dB,.6)*(.86+.22*nz(g*2.3)),c,.18); c=mix(c,rt*1.08,ru*f*.92); c*=1.-.22*smoothstep(.10,.0,abs(abs(abs(t)-.78)-.36))*f*smoothstep(30.,8.,r); n=normalize(mix(n,vec3(0.,1.,0.),ru*f*.6)); }
         else if(roadK<2.5){ float w=smoothstep(4.2+aw,3.6,abs(t)), be=smoothstep(.9,.0,abs(abs(t)-4.6)); c=mix(c,vec3(.36,.315,.262)*(.8+.4*nz(vec2(t*2.4,s*.10))+.12*nz(g*5.)),w*f*.92); c*=1.-.20*be*f; c*=1.-.10*w*smoothstep(.42,.1,abs(abs(t)-1.0))*f; rs=1.-w*f; }
         else { float w=smoothstep(4.0+aw,3.8,abs(t)); vec3 as=vec3(.082,.079,.076)*(.75+.35*nz(g*9.)+.25*nz(vec2(t*1.4,s*.05))); float cr=smoothstep(.006,.0,abs(fract(s/14.+nz(vec2(t*.9,3.))*.10)-.5))*smoothstep(24.,5.,r); as*=1.-.5*cr; as=mix(as,vec3(.62,.44,.07),smoothstep(.07+aw*.7,.04,abs(t))*dash(s)*.9); as=mix(as,vec3(.58),smoothstep(.07+aw*.7,.04,abs(abs(t)-3.55))*.8); c=mix(c,as,w); c=mix(c,vec3(.35,.31,.26)*(.7+.5*nz(g*4.)),smoothstep(6.4,5.4,abs(t))*(1.-w)*.8); n=normalize(mix(n,vec3(0.,1.,0.),w*.7)); rs=1.-w; rg=w; } }
       // light
       float cs=texture2D(sunT,uf).r; if(length(P.xz)<${GR}.) { vec4 q=texture2D(grT,P.xz/${2*GR}.+.5); cs*=1.-q.r*.86*smoothstep(${GR}.,${GR-14}.,length(P.xz)); }
       cs*=propShade(P,vec3(0.,1.,0.)); cs*=1.-storm*.75*smoothstep(.45,.6,fb(a/2600.+time*.004));
       float nd=max(0.,dot(n,sun)); vec3 l=sunC*nd*cs+skyC*(.62+.38*n.y)+sunC*.05;
       vec3 o=c*(l+torch(P,n)+ember(P,n));
       vec3 dir=(P-eye)/r; o=air(o,P);
       // the inferior mirage: hot flats near the horizon are a mirror for the sky
       if(heat>0.){ float gz=(eye.y-P.y)/r; float w=smoothstep(.0062,.0016,gz+(nz(vec2(atan(dir.x,-dir.z)*240.,time*1.1))-.5)*.0016)*smoothstep(.9995,.99995,n.y+.0002)*smoothstep(260.,900.,r)*smoothstep(9000.,5200.,r); o=mix(o,hazeAt(dir)*1.02,w*heat); }
       gl_FragColor=vec4(fin(o),1.);
       #include <colorspace_fragment>
     }` });
  const farScene=new THREE.Scene(), nearScene=new THREE.Scene(), secs=[], AZ=small?1056:1440, SEC=24, per=AZ/SEC;
  { const R=[]; let r=.5; while(r<112000){ R.push(r); r*= r<9?1.30 : r<2000?1.105 : r<40000?(small?1.044:1.034) : 1.07; } const cut=R.findIndex(x=>x>52), cut2=R.findIndex(x=>x>40);
    const mk=(i0,i1,sc)=>{ for(let s=0;s<SEC;s++){ const pos=[], idx=[]; for(let i=i0;i<=i1;i++) for(let j=0;j<=per;j++){ const a=(s*per+j)/AZ*2*Math.PI; pos.push(R[i]*Math.sin(a),0,-R[i]*Math.cos(a)); if(i<i1&&j<per){ const p=(i-i0)*(per+1)+j, u=p+per+1; idx.push(p,p+1,u,p+1,u+1,u); } }
      if(i0===0){ const b=pos.length/3; pos.push(0,0,0); for(let j=0;j<per;j++) idx.push(b,j+1,j); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const m=new THREE.Mesh(g,groundMat); m.frustumCulled=false; m.userData.a=(s+.5)/SEC*360; m.userData.n=i0===0; sc.add(m); secs.push(m); } };
    mk(0,cut,nearScene); mk(cut2,R.length-1,farScene); groundMat.side=THREE.DoubleSide; }

  /* ---------- where the mountains put their shadows ---------- */
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)), qs=new THREE.Scene(), qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1); quad.frustumCulled=false; qs.add(quad);
  const sunMat=new THREE.ShaderMaterial({ uniforms:U, depthTest:false, depthWrite:false, vertexShader:'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`varying vec2 u; uniform vec3 sun;\n`+HGT+`float h1(vec2 p){ vec2 b=texture2D(hF,p/${I.far.size.toFixed(1)}+.5).rg; return b.r+b.g; } void main(){ vec2 p=(u-.5)*${I.far.size.toFixed(1)}; float y=h1(p)+4., k=1., t=90.; vec2 d=normalize(sun.xz+1e-6); float tn=sun.y/max(.001,length(sun.xz)); for(int i=0;i<44;i++){ float c=y+t*tn-h1(p+d*t); k=min(k,.5+c/(t*.014+6.)); t*=1.125; } gl_FragColor=vec4(vec3(clamp(k,0.,1.)),1.); }` });
  function sunShade(){ quad.material=sunMat; const o=renderer.getRenderTarget(); renderer.setRenderTarget(sunRT); renderer.render(qs,qc); renderer.setRenderTarget(o); }

  /* ---------- the sky ---------- */
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.ShaderMaterial({ uniforms:U, side:THREE.BackSide, depthWrite:false, depthTest:false,
    vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*1000.+cameraPosition,1.); }',
    fragmentShader:'uniform float storm,sid; uniform vec3 stormD; varying vec3 d;\n'+NOISE+LIGHT+`
     void main(){ vec3 v=normalize(d); float h=max(0.,v.y+.004);
       vec3 c=mix(hazeAt(v),zen,1.-exp(-h*4.6)); float s=max(0.,dot(v,sun));
       float up=smoothstep(-.03,.01,sun.y); c+=sunC*(pow(s,2200.)*9.+pow(s,350.)*.55+pow(s,28.)*.13+pow(s,5.)*.035)*up*(1.-storm*.7);
       if(night>.02 && v.y>-.02){ // fixed to the stars, so it turns with them: rotate by latitude, then by sidereal time
         float la=${(38.318*D).toFixed(5)}; float dec=asin(clamp(v.y*sin(la)+(-v.z)*cos(la),-1.,1.)); float ha=atan(-v.x,v.y*cos(la)-(-v.z)*sin(la)); float ra=sid-ha;
         vec3 q=vec3(cos(dec)*cos(ra),cos(dec)*sin(ra),sin(dec)); float b=dot(q,vec3(-.8676,-.1981,.4560)), gc=max(0.,dot(q,vec3(-.0549,-.8734,-.4838)));
         float gl=atan(dot(q,vec3(.4941,-.4448,.7470)),dot(q,vec3(-.0549,-.8734,-.4838))); vec2 m=vec2(gl*1.7+4.,b*3.4); float cl=fb(m*3.+fb(m*7.)*1.3), dk=smoothstep(.42,.70,fb(m*4.6+5.))*exp(-b*b*160.);
         float mw=exp(-b*b*26.)*(.30+.9*gc*gc)*(.45+cl)*(1.-.80*dk); float dome=smoothstep(.0,.35,v.y);
         c+=night*dome*vec3(.030,.031,.036)*mw*1.5; c+=night*dome*vec3(.034,.024,.017)*mw*gc*1.0;
         for(int i=0;i<2;i++){ float sc=i==0?150.:300.; vec2 g=vec2(ra*cos(dec),dec)*sc; vec2 id=floor(g); float r=hh(id+float(i)*17.); vec2 f=fract(g)-.5-(vec2(hh(id+3.),hh(id+9.))-.5)*.7; float th=i==0?.965:.93-.10*min(1.,mw*1.4); float k=smoothstep(th,1.,r); c+=night*dome*mix(vec3(1.,.87,.72),vec3(.78,.88,1.),hh(id+21.))*k*k*(i==0?.32:.11)*smoothstep(.16,.02,length(f)); } }
       if(v.y>.003){ vec2 p=v.xz/(v.y+.075); float ci=smoothstep(.52,.86,fb(vec2(p.x*.32+p.y*.10,p.y*.95-p.x*.2)+time*.0012+4.)*.8+fb(p*2.6)*.24); float cu=smoothstep(.60,.76,fb(p*.62+vec2(time*.0022,11.))*.8+nz(p*3.4)*.16)*smoothstep(.02,.10,v.y)*smoothstep(.75,.25,v.y);
         float thick=smoothstep(.60,.90,fb(p*.62+vec2(time*.0022,11.)+normalize(sun.xz+1e-4)*.10)*.8+nz(p*3.4)*.16);
         vec3 lit=hazeAt(v)*.55+sunC*(.42+.5*pow(s,6.))*up+skyC*.9; c=mix(c,lit*.92,ci*.34*smoothstep(.0,.16,v.y)*(1.-night*.93)); c=mix(c,mix(lit*1.12,lit*.52+skyC*.25,thick*.8),cu*.80*(1.-night*.96));
         if(storm>0.){ vec2 q=normalize(v.xz+1e-5); float a=dot(q,stormD.xz), t=atan(q.x*stormD.z-q.y*stormD.x,a); float edge=(fb(vec2(t*3.2,v.y*5.+2.))-.5); float wd=.62+.55*smoothstep(.22,.62,v.y); float w=smoothstep(wd+.16,wd-.22,abs(t)+edge*.55); float base=smoothstep(.115,.150,v.y+(fb(vec2(t*7.,3.))-.5)*.05); float top=smoothstep(.95,.60,v.y+edge*.35);
           float bil=fb(vec2(t*4.6,v.y*7.))*.65+fb(vec2(t*11.,v.y*15.+time*.004))*.35; float side=smoothstep(-.8,.9,dot(q,normalize(sun.xz+1e-5))*-1.+bil-.5); float dayk=.22+1.05*max(0.,sun.y+.2); vec3 dk=mix(vec3(.075,.088,.115),vec3(.20,.215,.25),smoothstep(.30,.70,bil)); dk=mix(dk,vec3(.62,.63,.66)+sunC*.10,smoothstep(.30,.80,v.y+bil*.35-.12)*(.35+.65*side)); dk*=dayk; c=mix(c,dk,w*base*top*storm*.97);
           float vg=w*(1.-base)*smoothstep(.004,.03,v.y)*(.30+.70*nz(vec2(t*38.+v.y*11.,v.y*1.3)))*smoothstep(.75,.35,abs(t)); c=mix(c,vec3(.17,.185,.215)*dayk*1.25,vg*storm*.80); } }
       gl_FragColor=vec4(fin(c),1.);
       #include <colorspace_fragment>
     }` })); sky.frustumCulled=false; sky.renderOrder=-9; farScene.add(sky);
  const sg=new THREE.BufferGeometry(), sp=new Float32Array(STARS.length*3), sm=new Float32Array(STARS.length); STARS.forEach((s,i)=>{ sm[i]=s[2]; }); sg.setAttribute('position',new THREE.BufferAttribute(sp,3)); sg.setAttribute('mg',new THREE.BufferAttribute(sm,1));
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({ uniforms:Object.assign({ px:{value:2}, hi:{value:0} },U), transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending,
    vertexShader:'attribute float mg; uniform float px; varying float b; varying float y; void main(){ y=position.y; b=pow(10.,-.18*(mg-1.)); gl_PointSize=px*(2.2+5.2*min(1.6,b)); gl_Position=projectionMatrix*viewMatrix*vec4(position*900.+cameraPosition,1.); }',
    fragmentShader:'uniform float night; varying float b,y; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*9.)*1.2+exp(-r*r*2.6)*.16; gl_FragColor=vec4(vec3(.92,.96,1.)*a*min(1.3,.45+b*.6)*smoothstep(.35,1.,night)*smoothstep(-.005,.10,y),1.); }' })); stars.frustumCulled=false; stars.renderOrder=-8; farScene.add(stars);
  const altaz=(ra,dec,lst)=>{ const ha=lst-ra*15*D, d=dec*D, la=38.318*D; return [-Math.cos(d)*Math.sin(ha), Math.sin(la)*Math.sin(d)+Math.cos(la)*Math.cos(d)*Math.cos(ha), -(Math.sin(d)*Math.cos(la)-Math.cos(d)*Math.sin(la)*Math.cos(ha))]; };   // [east, up, south]

  /* ---------- light by the clock: 29 August ---------- */
  const C=(r,g,b)=>new THREE.Vector3(r,g,b), mx=(o,a,b,t)=>o.copy(a).lerp(b,t);
  let sunEl=0;
  function clock(hour, o={}){
    const dec=9.3*D, la=38.318*D, Hh=(hour-12.72)*15*D, sel=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(Hh)), az=Math.atan2(-Math.cos(dec)*Math.sin(Hh),Math.sin(dec)*Math.cos(la)-Math.cos(dec)*Math.sin(la)*Math.cos(Hh)), el=sel/D; sunEl=el;
    U.sun.value.set(Math.sin(az)*Math.cos(sel),Math.sin(sel),-Math.cos(az)*Math.cos(sel));
    const day=ease((el+7)/13), n=ease((-el-2)/11), low=1-ease((el-1)/24), red=1-ease(el/9);
    U.night.value=n; mx(U.sunC.value,C(2.35,2.16,1.86),C(2.55,1.42,.62),low*.9).lerp(C(2.1,.72,.20),red*.6).multiplyScalar(ease((el+.9)/5.5));
    mx(U.skyC.value,C(.30,.42,.64),C(.36,.37,.47),low).multiplyScalar(.10+.90*ease((el+8)/18)); if(n>0) U.skyC.value.lerp(C(.0068,.0090,.0150),n);
    mx(U.zen.value,C(.072,.185,.46),C(.078,.160,.34),low); mx(U.haze.value,C(.46,.57,.70),C(.52,.49,.49),low); mx(U.hazeSun.value,C(.74,.76,.76),C(1.25,.68,.30),low); mx(U.venus.value,C(.46,.57,.70),C(.42,.31,.40),low);
    const tw=1-ease((el+1)/8); if(tw>0){ const g=ease((el+14)/14); U.zen.value.lerp(C(.030,.052,.130),tw).multiplyScalar(lerp(.05,1,g)); U.haze.value.lerp(C(.21,.20,.27),tw).multiplyScalar(lerp(.05,1,g)); U.hazeSun.value.lerp(C(1.0,.42,.13),tw).multiplyScalar(lerp(.02,1,g*g)); U.venus.value.lerp(C(.22,.17,.26),tw).multiplyScalar(lerp(.05,1,g)); }
    if(n>0){ U.zen.value.lerp(C(.0022,.0034,.0078),n); U.haze.value.lerp(C(.0068,.0092,.0150),n); U.venus.value.lerp(C(.0068,.0092,.0150),n); }
    U.expo.value=lerp(lerp(.66,.90,low),7.2,ease((-el-1)/9)); U.storm.value=o.storm||0; if(o.storm){ U.haze.value.multiplyScalar(lerp(1,.74,o.storm)); U.sunC.value.multiplyScalar(lerp(1,.75,o.storm)); }
    U.hazeD.value=o.haze||(1/95000); const lst=(22.53*15+(hour-0)*15.041-10.74)*D; U.sid.value=lst;   // sidereal time at local midnight PDT, late August
    STARS.forEach((s,i)=>{ const p=altaz(s[0],s[1],lst); sp[i*3]=p[0]; sp[i*3+1]=p[1]; sp[i*3+2]=p[2]; }); sg.attributes.position.needsUpdate=true; stars.visible=n>.1;
    return el;
  }
  const lst=()=>U.sid.value;

  /* ---------- what grows and what lies about ---------- */
  const card=new THREE.PlaneGeometry(1,1); card.translate(0,.5,0);
  const SPR=`uniform sampler2D map; uniform vec2 grid;\n`;
  function sprites(map, cols, rows, max){
    const g=new THREE.InstancedBufferGeometry(); g.index=card.index; g.setAttribute('position',card.attributes.position); g.setAttribute('uv',card.attributes.uv);
    const ip=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4), iq=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute('ip',ip); g.setAttribute('iq',iq); g.instanceCount=0;
    const un=Object.assign({ map:{value:map}, grid:{value:new THREE.Vector2(cols,rows)} },U);
    const vs='attribute vec4 ip,iq; varying vec2 u; varying vec3 P; varying float k,sd,vy; uniform vec2 grid; uniform vec3 eye,sun; varying float gn;\n', uvs='gn=iq.w; float c=mod(iq.x,grid.x), w=floor(iq.x/grid.x); vec2 q=uv; if(iq.y<0.) q.x=1.-q.x; u=(vec2(c,w)+vec2(.015)+vec2(q.x,1.-q.y)*.97)/grid; k=iq.z; vy=uv.y;';
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:un, side:THREE.DoubleSide, alphaToCoverage:true,
      vertexShader:vs+`void main(){ ${uvs} vec2 t=normalize(eye.xz-ip.xz+1e-4); vec3 p=ip.xyz+vec3(t.y,0.,-t.x)*position.x*ip.w*abs(iq.y)+vec3(0.,position.y*ip.w,0.); P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader:SPR+'varying vec2 u; varying vec3 P; varying float k,vy,gn;\n'+LIGHT+PSHADOW+`void main(){ vec4 t=texture2D(map,u); float w=fwidth(t.a); float a=clamp((t.a-.42)/max(w,.0001)+.5,0.,1.); if(a<.08) discard; vec3 c=t.rgb*(.62+.5*k)*1.15; { float g=dot(c,vec3(.3,.6,.1)); c=mix(c,(.05+g*.42)*mix(vec3(.62,.95,.24),vec3(.86,.98,.34),k),gn); } vec3 v=normalize(eye-P); float back=max(0.,dot(-v,sun)); vec3 n=normalize(v*.6+vec3(0.,.8,0.)); float sh=propShade(P,vec3(0.)); vec3 l=sunC*sh*(.16+.62*max(0.,dot(n,sun))*(.45+.75*vy)+.40*pow(back,3.)*vy)+skyC*(.45+.7*vy); vec3 o=air(c*(l+torch(P,v)*1.2+ember(P,v)),P); gl_FragColor=vec4(fin(o),a);\n#include <colorspace_fragment>\n}` }));
    m.frustumCulled=false;
    const sh=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:un, side:THREE.DoubleSide, transparent:true, depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor,
      vertexShader:vs+`void main(){ ${uvs} vec2 s=-normalize(sun.xz+1e-5); float L=min(11.,length(sun.xz)/max(.02,sun.y)); vec2 p=ip.xz+vec2(-s.y,s.x)*position.x*ip.w*abs(iq.y)*(1.+0.*L)+s*(position.y*ip.w*L-.04*ip.w); P=vec3(p.x,0.,p.y); gl_Position=vec4(p.x/${GR}.,p.y/${GR}.,0.,1.); }`,
      fragmentShader:SPR+'varying vec2 u; varying float vy; void main(){ float a=smoothstep(.2,.7,texture2D(map,u).a)*(1.-.45*vy); gl_FragColor=vec4(a,0.,0.,1.); }' })); sh.frustumCulled=false;
    return { mesh:m, shade:sh, ip, iq, set(list){ const n=Math.min(max,list.length); for(let i=0;i<n;i++){ const s=list[i]; ip.setXYZW(i,s[0],s[1],s[2],s[3]); iq.setXYZW(i,s[4],s[5],s[6],s[7]||0); } g.instanceCount=n; ip.needsUpdate=iq.needsUpdate=true; m.visible=n>0; } };
  }
  const grS=new THREE.Scene(), grCam=new THREE.Camera();
  function groundShade(){ const o=renderer.getRenderTarget(), c=renderer.getClearColor(new THREE.Color()), a=renderer.getClearAlpha(); renderer.setClearColor(0,1); renderer.setRenderTarget(grRT); renderer.clear(true,false,false); if(U.sun.value.y>.01) renderer.render(grS,grCam); renderer.setRenderTarget(o); renderer.setClearColor(c,a); }

  /* stones: one lump, many sizes */
  const rockG=new THREE.IcosahedronGeometry(1,2); { const p=rockG.attributes.position, v=new THREE.Vector3(); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const k=1+.22*Math.sin(v.x*3.1+1)*Math.sin(v.y*2.7+2)*Math.sin(v.z*3.7)+.10*Math.sin(v.x*8+v.z*5)*Math.sin(v.y*7); v.multiplyScalar(k); v.x=Math.max(-.82,Math.min(.88,v.x)); v.y*=.72; v.z=Math.max(-.86,v.z); p.setXYZ(i,v.x,v.y,v.z); } rockG.computeVertexNormals(); const n=rockG.attributes.normal, K={}, k=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join(); for(let i=0;i<p.count;i++){ const q=K[k(i)]||(K[k(i)]=[0,0,0]); q[0]+=n.getX(i); q[1]+=n.getY(i); q[2]+=n.getZ(i); } for(let i=0;i<p.count;i++){ const q=K[k(i)], l=Math.hypot(...q)||1; n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l); } }
  const NROCK=small?420:700, rocks=new THREE.InstancedMesh(rockG,new THREE.ShaderMaterial({ uniforms:U, vertexShader:'varying vec3 P,N,L; varying float k; void main(){ vec4 w=instanceMatrix*vec4(position,1.); P=w.xyz; L=position*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz; k=fract(instanceMatrix[3].x*7.31+instanceMatrix[3].z*3.17); N=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform sampler2D db; uniform vec3 dB; varying vec3 P,N,L; varying float k;\n'+NOISE+LIGHT+PSHADOW+`void main(){ vec3 a=abs(N); a/=a.x+a.y+a.z; float g=nz(L.xy*9.)*a.z+nz(L.zy*9.)*a.x+nz(L.xz*9.)*a.y; float f=nz(L.xy*40.)*a.z+nz(L.zy*40.)*a.x+nz(L.xz*40.)*a.y; vec3 n=normalize(N+vec3(f-.5,0.,g-.5)*.5); vec3 c=mix(vec3(.17,.145,.125),mix(vec3(.36,.30,.25),dB,.45),k*.7+.3*g)*(.62+.5*g+.3*f); vec3 l=sunC*max(0.,dot(n,sun))*propShade(P,n)+skyC*(.42+.5*n.y)+sunC*.10*max(0.,-n.y+.3); gl_FragColor=vec4(fin(air(c*(l+torch(P,n)+ember(P,n)),P)),1.);\n#include <colorspace_fragment>\n}` }),NROCK); rocks.frustumCulled=false; rocks.count=0; nearScene.add(rocks);

  /* ---------- baked models, lit by the real sun ---------- */
  function lit(t, o={}){
    const u=Object.assign({ map:{value:t}, gloss:{value:o.gloss||0}, tint:{value:new THREE.Color(o.tint||0xffffff)}, glow:{value:o.glow||0}, rock:{value:o.rock||0}, sway:{value:o.sway||0}, rkT:U.da_, shim:{value:0} },U);
    return new THREE.ShaderMaterial({ uniforms:u, side:THREE.DoubleSide,
      vertexShader:'uniform float sway,shim,time; varying vec2 u; varying vec3 P,N; void main(){ u=uv; vec4 q=vec4(position,1.); vec3 nq=normal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q; nq=mat3(instanceMatrix)*nq;\n#endif\nvec4 w=modelMatrix*q; if(sway>0.){ float k=max(0.,position.y-1.5)*sway; w.x+=sin(time*1.1+position.y*.6+position.x)*k*.02; w.z+=sin(time*1.7+position.x*2.+position.z)*k*.014; } if(shim>0.) w.x+=sin(time*7.+position.y*5.)*shim+sin(time*11.+position.y*13.)*shim*.5; P=w.xyz; N=normalize(mat3(modelMatrix)*nq); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader:'uniform sampler2D map,rkT; uniform float gloss,glow,rock; uniform vec3 tint; varying vec2 u; varying vec3 P,N;\n'+LIGHT+PSHADOW+`void main(){ vec3 c=texture2D(map,u).rgb*tint; vec3 v=normalize(eye-P), n=normalize(N); if(dot(n,v)<0.) n=-n; if(rock>0.){ vec3 w=pow(abs(n),vec3(3.)); w/=w.x+w.y+w.z; vec3 k=texture2D(rkT,P.zy*.42).rgb*w.x+texture2D(rkT,P.xz*.42).rgb*w.y+texture2D(rkT,P.xy*.42).rgb*w.z; vec3 k2=texture2D(rkT,P.zy*.11+.3).rgb*w.x+texture2D(rkT,P.xz*.11+.3).rgb*w.y+texture2D(rkT,P.xy*.11+.3).rgb*w.z; float h=dot(k,vec3(.3,.6,.1))/.27, h2=dot(k2,vec3(.3,.6,.1))/.27; c*=mix(1.,h*mix(1.,h2,.7),rock); vec3 gx=dFdx(P), gy=dFdy(P); vec3 r1=cross(gy,n), r2=cross(n,gx); float dt=dot(gx,r1); vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); n=normalize(abs(dt)*n-gr*.045*rock); } float nd=max(0.,dot(n,sun)), sh=nd>0.?propShade(P,n):0.;
        vec3 l=sunC*nd*sh+skyC*(.55+.45*n.y)+(sunC*max(0.,sun.y)*.34+skyC*.3)*vec3(.46,.40,.34)*(.5-.5*n.y); vec3 o=c*(l+torch(P,n)+ember(P,n)+glow);
        if(gloss>0.){ vec3 r=reflect(-v,n), h=normalize(v+sun); float fr=.04+.96*pow(1.-max(0.,dot(n,v)),5.); vec3 e=r.y>0.?mix(hazeAt(r),zen,1.-exp(-r.y*4.)):vec3(.30,.26,.21)*(sunC*max(0.,sun.y)*.4+skyC); o+=gloss*(e*fr*.8+sunC*pow(max(0.,dot(n,h)),160.)*sh*4.+sunC*pow(max(0.,dot(n,h)),18.)*sh*.12); }
        gl_FragColor=vec4(fin(air(o,P)),1.);\n#include <colorspace_fragment>\n}` });
  }
  const glassMat=new THREE.ShaderMaterial({ uniforms:Object.assign({ body:{value:new THREE.Color(.05,.06,.06)}, op:{value:.55} },U), side:THREE.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:'varying vec3 P,N; void main(){ vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; N=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform vec3 body; uniform float op; varying vec3 P,N;\n'+NOISE+LIGHT+`void main(){ vec3 v=normalize(eye-P), n=normalize(N); if(dot(n,v)<0.) n=-n; vec3 r=reflect(-v,n); float fr=.05+.95*pow(1.-max(0.,dot(n,v)),4.); vec3 e=r.y>0.?mix(hazeAt(r),zen,1.-exp(-r.y*4.)):vec3(.30,.26,.21)*(sunC*max(0.,sun.y)*.4+skyC); float dust=.35+.65*nz(P.xy*6.+P.z*4.); vec3 o=body*(skyC+sunC*.1)+e*fr+vec3(.42,.36,.29)*dust*.22*(skyC+sunC*.25)+sunC*pow(max(0.,dot(r,sun)),900.)*8.; gl_FragColor=vec4(fin(air(o,P)),mix(op,1.,fr));\n#include <colorspace_fragment>\n}` });
  const depthMat=new THREE.ShaderMaterial({ side:THREE.DoubleSide, vertexShader:'void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p; }', fragmentShader:'void main(){ gl_FragColor=vec4(1.); }', colorWrite:false });
  const prCam=new THREE.OrthographicCamera(), casters=new THREE.Scene(); casters.matrixAutoUpdate=false;
  function propShadeMap(groups, c, R){
    const s=U.sun.value; if(s.y<.012||!groups.length){ U.prK.value=0; return; } U.prK.value=ease((s.y-.012)/.03);
    const sh=Math.min(R*7,R/Math.max(.05,s.y)); prCam.left=-R; prCam.right=R; prCam.top=R; prCam.bottom=-R; prCam.near=.1; prCam.far=sh+R*5; prCam.up.set(0,1,0); prCam.position.set(c[0]+s.x*(R*3),c[1]+s.y*(R*3),c[2]+s.z*(R*3)); prCam.lookAt(c[0],c[1],c[2]); prCam.updateProjectionMatrix(); prCam.updateMatrixWorld(); U.prM.value.multiplyMatrices(prCam.projectionMatrix,prCam.matrixWorldInverse);
    const o=renderer.getRenderTarget(); renderer.setRenderTarget(prRT); renderer.clear(); const back=[]; for(const g of groups) if(g.visible){ back.push([g,g.parent]); casters.add(g); } casters.overrideMaterial=depthMat; U.prT.value=null; renderer.render(casters,prCam); U.prT.value=prRT.depthTexture; for(const [g,p] of back) if(p) p.add(g); renderer.setRenderTarget(o);
  }

  /* ---------- standing somewhere ---------- */
  function stand(x, z, flat){ U.at.value.set(x,0,z); U.h0.value=H(x,z); if(flat) U.flat.value.set(flat[0]||0,flat[1]||0,flat[2]||6,0); }
  const Y=(x,z)=>{ const f=U.flat.value, d=Math.hypot(x-f.x,z-f.y), y=H(U.at.value.x+x,U.at.value.z+z)-U.h0.value, t=clamp((d-f.z)/(f.z*2),0,1), k=t*t*(3-2*t); return f.w+(y-f.w)*k; };
  /* can a thing `up` metres tall at (x,z) be seen from here? */
  function clear(x, z, up=3, eye=1.7){ const a=U.at.value, dx=x-a.x, dz=z-a.z, d=Math.hypot(dx,dz), y0=U.h0.value+eye, y1=H(x,z)+up-d*d*6.8e-8; for(let k=1;k<160;k++){ const t=Math.pow(k/160,1.6); if(t*d<60) continue; if(H(a.x+dx*t,a.z+dz*t)-(d*t)*(d*t)*6.8e-8>y0+(y1-y0)*t) return false; } return true; }
  function cull(yawDeg, half, all){ for(const m of secs){ if(all||m.userData.n){ m.visible=true; continue; } const q=((m.userData.a-yawDeg+540)%360)-180; m.visible=Math.abs(q)<half+9; } }
  return { U, H, Y, stand, clear, clock, cull, farScene, nearScene, grS, sprites, lit, glassMat, rocks, NROCK, sunShade, groundShade, propShadeMap, stars, altaz, lst, STARS, NOISE, LIGHT, PSHADOW, get sunEl(){ return sunEl; }, info:I };
}
