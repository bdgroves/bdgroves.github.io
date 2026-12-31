{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(screen.width,screen.height)<700;
const W=235,D=150,M=.1,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=v=>v*v*(3-2*v),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const pix=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);ok(x.getImageData(0,0,i.width,i.height))};i.onerror=no;i.src=s});
const LIB=`uniform float night,time,tide;
vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);vec3 a=mix(vec3(.80,.87,.89),vec3(.33,.56,.76),pow(h,.55)),b=mix(vec3(.13,.17,.29),vec3(.018,.03,.085),pow(h,.45));
 float du=night*(1.-night)*4.;return mix(a,b,night)+du*vec3(.36,.14,.02)*exp(-h*7.);}
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float edge(vec3 p){vec2 q=vec2(${(W/2).toFixed(1)}-abs(p.x),${(D/2).toFixed(1)}-p.z);return smoothstep(0.,9.,q.x)*smoothstep(0.,9.,q.y);}
vec3 dark(vec3 c){float g=dot(c,vec3(.3,.55,.15));return mix(c,mix(vec3(g),c,.45)*vec3(.27,.34,.56),night);}
`;
const start=async()=>{
const [J,im]=await Promise.all([fetch('town.json').then(r=>r.json()),pix('ground.png')]),raw=atob(J.bin),B=new ArrayBuffer(raw.length),b8=new Uint8Array(B);for(let i=0;i<b8.length;i++)b8[i]=raw.charCodeAt(i);J.bin='';
const arr=(k,T)=>new T(B,J[k][0],J[k][1]),w=J.xs.length,h=J.zs.length,n=w*h;
const rn=new THREE.WebGLRenderer({canvas:$('c'),antialias:true}),sc=new THREE.Scene,cam=new THREE.PerspectiveCamera(38,1,.3,1500),oc=new THREE.OrbitControls(cam,$('c'));
rn.setPixelRatio(Math.min(devicePixelRatio,small?1.75:2));
let dirty=1;const tex=s=>{const t=new THREE.TextureLoader().load(s,()=>dirty=1);t.flipY=false;t.anisotropy=8;return t};
const U={night:{value:0},time:{value:0},tide:{value:2.9},hi:{value:0},lamp:{value:0},P:{value:tex(small?'photo-2048.webp':'photo-4096.webp')},S:{value:tex('strip.webp')},A:{value:tex('eastside.webp')},H:{value:null}};
// ---- photograph, with two sharper pictures laid in
const PHOTO=`uniform sampler2D P,S,A;vec3 lay(vec3 c,sampler2D t,vec2 q){vec2 e=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(0.),vec2(.05),1.-q);return mix(c,texture2D(t,clamp(q,0.,1.)).rgb,e.x*e.y);}
vec3 photo(vec2 p){vec3 c=texture2D(P,p/vec2(${W}.,${D}.)+.5).rgb;c=lay(c,A,(p-vec2(-47.5,10.))/vec2(60.,45.));return lay(c,S,(p-vec2(-17.5,-4.))/vec2(37.,20.));}
`;
// ---- the ground
const y=new Float32Array(n),pos=new Float32Array(n*3),nor=new Float32Array(n*3);
for(let i=0;i<n;i++){y[i]=(im.data[i*4]*256+im.data[i*4+1])/50-50;pos[i*3]=J.xs[i%w]*M;pos[i*3+1]=y[i]*M;pos[i*3+2]=J.zs[(i/w)|0]*M}
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,l=i?i-1:i,r=i<w-1?i+1:i,u=j?j-1:j,d=j<h-1?j+1:j,a=(y[j*w+l]-y[j*w+r])/(J.xs[r]-J.xs[l]),c=(y[u*w+i]-y[d*w+i])/(J.zs[d]-J.zs[u]),q=1/Math.hypot(a,1,c);nor[k*3]=a*q;nor[k*3+1]=q;nor[k*3+2]=c*q}
const ix=new Uint32Array((w-1)*(h-1)*6);let p=0;for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const k=j*w+i;ix[p++]=k;ix[p++]=k+w;ix[p++]=k+1;ix[p++]=k+1;ix[p++]=k+w;ix[p++]=k+w+1}
const find=(a,v)=>{const up=a[1]>a[0];let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;(up?a[m]<=v:a[m]<=v)?l=m:r=m}return[l,clamp((v-a[l])/(a[r]-a[l]))]};
const high=(X,Z)=>{const[i,f]=find(J.xs,X/M),[j,g]=find(J.zs,Z/M),k=j*w+i;return(y[k]*(1-f)+y[k+1]*f)*(1-g)+(y[k+w]*(1-f)+y[k+w+1]*f)*g};
const gw=940,gh=600,hd=new Uint16Array(gw*gh*4),hf=THREE.DataUtils.toHalfFloat;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=(j*gw+i)*4;hd[k]=hf(high((i+.5)/gw*W-W/2,(j+.5)/gh*D-D/2));hd[k+3]=15360}
const ht=U.H.value=new THREE.DataTexture(hd,gw,gh,THREE.RGBAFormat,THREE.HalfFloatType);ht.minFilter=ht.magFilter=THREE.LinearFilter;ht.needsUpdate=true;
const geo=(P,I,more={})=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(P,3));for(const k in more)g.setAttribute(k,new THREE.BufferAttribute(more[k][0],more[k][1]));if(I)g.setIndex(new THREE.BufferAttribute(I,1));return g};
const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:'precision highp float;'+LIB+fs,side:THREE.DoubleSide,...o});
const VS=`varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,SUN='normalize(vec3(.28,.72,.60))';
const add=(g,m)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;sc.add(o);return o};
add(geo(pos,ix,{normal:[nor,3]}),mat(VS,PHOTO+`uniform float hi;varying vec3 vP,vN;
void main(){vec3 N=normalize(vN),V=normalize(vP-cameraPosition);float d=max(dot(N,${SUN}),0.),y=vP.y*10.;vec3 c=photo(vP.xz)*(.62+.50*d);
 float cliff=smoothstep(.80,.55,N.y);c=mix(c,c*.6+vec3(.17,.15,.13)*(.5+.7*d),cliff*.5);
 float wet=(1.-smoothstep(tide+.05,tide+1.1,y))*step(y,3.4);c*=1.-.24*wet;
 c=dark(c);gl_FragColor=vec4(mix(sky(V),c,edge(vP)),1.);}`));
// ---- sky
const dome=add(new THREE.SphereGeometry(900,32,20),mat(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,`varying vec3 vP;void main(){vec3 d=normalize(vP);vec3 c=sky(d);vec2 q=vec2(atan(d.z,d.x)*90.,d.y*150.);vec2 g=floor(q);float s=step(.985,hs(g))*smoothstep(.45,.0,length(fract(q)-.5));c+=night*s*.9*smoothstep(.03,.25,d.y);
 vec3 m=normalize(vec3(-.42,.33,-.84));float a=dot(d,m);c+=night*(smoothstep(.99962,.99972,a)*vec3(1.,.96,.86)+pow(max(a,0.),900.)*.35);gl_FragColor=vec4(c,1.);}`,{depthWrite:false}));dome.renderOrder=-1;
// ---- the sea
const water=add(new THREE.PlaneGeometry(1700,1300).rotateX(-Math.PI/2).translate(0,0,-350),mat(`varying vec3 vP;uniform float tide;void main(){vP=vec3(position.x,tide*.1,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`,`uniform sampler2D H;uniform float lamp;varying vec3 vP;
void main(){vec2 u=vP.xz/vec2(${W}.,${D}.)+.5,q=clamp(u,.001,.999);float h=texture2D(H,q).r,far=length(max(abs(u-.5)-.5,0.));h=mix(h,-28.,smoothstep(0.,.35,far));
 float dep=tide-h;vec3 V=normalize(vP-cameraPosition);float t=time,ds=length(vP-cameraPosition);
 vec2 w=vP.xz*1.7;float a=ns(w+vec2(t*.5,t*.32))+.5*ns(w*2.3-vec2(t*.7,-t*.4)),b=ns(w+vec2(9.1-t*.42,t*.5))+.5*ns(w*2.1+vec2(t*.5,t*.8));float r=.34*exp(-ds*.013);vec3 N=normalize(vec3((a-.75)*r,1.,(b-.75)*r));
 vec3 c=mix(vec3(.47,.50,.40),vec3(.20,.40,.43),1.-exp(-max(dep,0.)*.55));c=mix(c,vec3(.075,.21,.30),1.-exp(-max(dep,0.)*.11));c*=.62+.5*max(dot(N,${SUN}),0.);c=dark(c);
 float fr=pow(1.-max(dot(-V,N),0.),4.);vec3 R=reflect(V,N);R.y=abs(R.y);c=mix(c,sky(R),clamp(.05+.72*fr,0.,.8));
 c+=(1.-night)*pow(max(dot(R,normalize(vec3(.28,.52,.80))),0.),160.)*.5+night*pow(max(dot(R,normalize(vec3(-.42,.33,-.84))),0.),60.)*vec3(.55,.55,.5);
 float open=smoothstep(8.,-4.,vP.z+vP.x*-.05),z=ns(vP.xz*1.1+t*.12);
 float z2=ns(vP.xz*5.+t*.25),line=smoothstep(.10,.01,abs(dep-.07-.10*z-.05*sin(t*.8+z*6.)))*(.25+.5*z2)*mix(.35,1.,open);float roll=fract(dep*.9+t*.055+z*.35);line+=open*smoothstep(1.6,.7,dep)*smoothstep(.12,.5,dep)*smoothstep(.93,.985,roll)*smoothstep(1.,.99,roll)*z2*.55*smoothstep(60.,20.,ds);
 c=mix(c,mix(vec3(.96,.97,.95),vec3(.30,.36,.50),night),clamp(line,0.,.85));
 float al=clamp(.30+.68*(1.-exp(-dep*.75)),0.,.97)+line*.4;
 float zc=mix(-9.,22.,clamp(u.x,0.,1.)),out_=step(${(W/2).toFixed(1)}-9.,abs(vP.x));al*=mix(1.,smoothstep(zc+4.,zc-9.,vP.z),smoothstep(${(W/2-9).toFixed(1)},${(W/2).toFixed(1)},abs(vP.x)));al*=smoothstep(${(D/2).toFixed(1)},${(D/2-9).toFixed(1)},vP.z);
 c=mix(c,sky(V),smoothstep(160.,620.,ds));if(dep<0.&&far<=0.)discard;gl_FragColor=vec4(c,clamp(al,0.,1.));}`,{transparent:true,depthWrite:false}));water.renderOrder=3;
// ---- the town: walls and roofs
const RH=arr('ringHead',Int16Array),RP=arr('ringPts',Int16Array),wp=[],wa=[],wi=[];let o=0;
for(let i=0;i<RH.length;i+=3){const s=RH[i],b=RH[i+1]*.01,k=RH[i+2];let u=0;for(let j=0;j<k;j++){const a=(o+j)*3,c=(o+(j+1)%k)*3,x0=RP[a]*.01,z0=RP[a+1]*.01,t0=RP[a+2]*.01,x1=RP[c]*.01,z1=RP[c+1]*.01,t1=RP[c+2]*.01,L=Math.hypot(x1-x0,z1-z0)*10,v=wp.length/3;
 wp.push(x0,b,z0,x1,b,z1,x0,t0,z0,x1,t1,z1);const tw=Math.min(t0,t1)*10-b*10;wa.push(0,0,s,L,  L,0,s,L, 0,(t0-b)*10,s,L, L,(t1-b)*10,s,L);wi.push(v,v+1,v+2,v+2,v+1,v+3);u+=L}o+=k}
add(geo(new Float32Array(wp),new Uint32Array(wi),{a:[new Float32Array(wa),4]}),mat(`attribute vec4 a;varying vec4 vA;varying vec3 vP;void main(){vA=a;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec4 vA;varying vec3 vP;
void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(vP-cameraPosition);if(dot(N,V)>0.)N=-N;float d=max(dot(N,${SUN}),0.),s=vA.z;vec3 c,lit=vec3(0.);
 if(s<0.){c=s<-1.5?vec3(.78,.80,.78):vec3(.64,.57,.44)*(.86+.2*ns(vec2(vA.x*.5,vA.y*1.6)));c*=1.-.4*smoothstep(.9,.98,fract(vA.y*.9))*step(-1.5,s);c=mix(c,vec3(.23,.25,.18),smoothstep(4.6,2.6,vP.y*10.)*step(-1.5,s)*.75);}
 else{float k=hs(vec2(s*.013,3.7));c=k<.40?vec3(.66,.45,.36):k<.68?vec3(.90,.87,.79):k<.86?vec3(.72,.61,.45):k<.93?vec3(.78,.84,.86):vec3(.86,.74,.70);
  float n=max(1.,floor(vA.w/2.7)),u=vA.x/vA.w*n,f=(vA.y-1.9)/2.75;vec2 q=vec2(fract(u),fract(f));float on=step(vA.w,400.)*step(1.8,vA.w)*step(0.,f)*step(q.x,.64)*step(.36,q.x)*step(.28,q.y)*step(q.y,.74)*step(vA.y,vA.w<0.?0.:60.);
  float fd=smoothstep(130.,45.,length(vP-cameraPosition));float r=hs(floor(vec2(u,f))+s);vec3 win=vec3(.30,.36,.41);c=mix(c,win,on*mix(.22,.8,fd));lit=on*step(.45,r)*mix(vec3(1.,.62,.22),vec3(1.,.78,.42),fract(r*9.))*1.1;}
 c=dark(c*(.62+.54*d))+lit*night;gl_FragColor=vec4(mix(sky(V),c,edge(vP)),1.);}`,{extensions:{derivatives:true}}));
const RF=arr('roof',Int16Array),rp=new Float32Array(RF.length);for(let i=0;i<rp.length;i++)rp[i]=RF[i]*.01;
add(geo(rp),mat(VS.replace('vN=normal','vN=vec3(0.)'),PHOTO+`varying vec3 vP,vN;void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.y<0.)N=-N;vec3 V=normalize(vP-cameraPosition);vec3 c=photo(vP.xz)*vec3(1.07,1.,.96)*(.64+.56*max(dot(N,${SUN}),0.));gl_FragColor=vec4(mix(sky(V),dark(c),edge(vP)),1.);}`,{extensions:{derivatives:true}}));
// ---- the abbey and St Mary's, straight from the survey
[0,1].forEach(k=>{const a=arr('pv'+k,Int16Array),q=new Float32Array(a.length);for(let i=0;i<q.length;i++)q[i]=a[i]*.01;const g=geo(q,arr('pi'+k,Uint32Array).slice());g.computeVertexNormals();
 add(g,mat(VS,PHOTO+`varying vec3 vP,vN;void main(){vec3 N=normalize(vN);if(N.y<0.)N=-N;vec3 V=normalize(vP-cameraPosition);float s=smoothstep(.85,.5,N.y);vec3 c=mix(photo(vP.xz),vec3(.74,.64,.49)*(.85+.25*ns(vP.xy*9.+vP.zz*7.)),max(s,${k?'.25':'.75'}))*(.50+.66*max(dot(N,${SUN}),0.));vec3 f=${k?'vec3(0.)':'vec3(.42,.29,.12)*smoothstep(5.8,8.6,vP.y)*0.+vec3(.34,.22,.08)*(1.-smoothstep(5.2,7.2,vP.y))'};gl_FragColor=vec4(dark(c)+night*f*s,1.);}`))});
// ---- the strip
const[s0,s1,tops]=J.strip,dx=s1[0]-s0[0],dz=s1[1]-s0[1],SL=Math.hypot(dx,dz),ux=dx/SL,uz=dz/SL,sp=[],si=[];const along=f=>{const k=clamp(f)*(tops.length-1),i=Math.min(tops.length-2,k|0);return tops[i]+(tops[i+1]-tops[i])*(k-i)};
const slab=(f0,f1,hw,up,N)=>{const b=sp.length/3;for(let i=0;i<=N;i++){const f=f0+(f1-f0)*i/N,t=along(f)+up,X=s0[0]+dx*f,Z=s0[1]+dz*f;for(const[a,v]of[[-hw,t-1],[-hw,t],[hw,t],[hw,t-1]])sp.push((X-uz*a)*M,v*M,(Z+ux*a)*M)}for(let i=0;i<N;i++)for(let j=0;j<3;j++){const k=b+i*4+j;si.push(k,k+4,k+1,k+1,k+4,k+5)}for(const e of[b,b+N*4])si.push(e,e+1,e+2,e,e+2,e+3)};
slab(0,1,.65,.08,52);slab(1-5.5/SL,1,1.2,.16,2);
add(geo(new Float32Array(sp),new Uint32Array(si)),mat(VS.replace('vN=normal','vN=vec3(0.)'),PHOTO+`uniform float hi;varying vec3 vP,vN;void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(N.y<0.)N=-N;vec3 V=normalize(vP-cameraPosition);vec3 c=mix(photo(vP.xz),vec3(.80,.72,.55),.45)*(.55+.62*max(dot(N,${SUN}),0.));c=mix(dark(c),vec3(1.,.76,.32),hi*(.55+.15*sin(time*2.)));gl_FragColor=vec4(c,1.);}`,{extensions:{derivatives:true}}));
// ---- the line on out to the outlet named in the public register
const OUT_=[206,-20],od=Math.hypot(OUT_[0]-s1[0],OUT_[1]-s1[1]),dash=new THREE.Group,dm=new THREE.MeshBasicMaterial({color:'#ffc24d',transparent:true,opacity:0,depthTest:false,side:THREE.DoubleSide});
for(let k=6;k<od-8;k+=9){const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.13).rotateX(-Math.PI/2),dm);m.position.set((s1[0]+(OUT_[0]-s1[0])*k/od)*M,0,(s1[1]+(OUT_[1]-s1[1])*k/od)*M);m.rotation.y=-Math.atan2(OUT_[1]-s1[1],OUT_[0]-s1[0]);m.renderOrder=6;dash.add(m)}
for(const[a,b]of[[.0,.28],[.55,.72]]){const m=new THREE.Mesh(new THREE.RingGeometry(a,b,40).rotateX(-Math.PI/2),dm);m.position.set(OUT_[0]*M,0,OUT_[1]*M);m.renderOrder=6;dash.add(m)}sc.add(dash);
// ---- lighthouses and their lamps
const lampT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff6dc');g.addColorStop(.2,'#ffd98acc');g.addColorStop(1,'#ffc25a00');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),lamps=[];
const lamp=(X,Y,Z,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:lampT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));m.position.set(X,Y,Z);m.scale.setScalar(s);m.renderOrder=5;sc.add(m);lamps.push(m)};
J.lights.forEach(([X,Z],i)=>{const H=i?16.5:25.5,b=i?6.3:7,r=i?2.1:2.5,pr=[[r*1.35,0],[r*1.35,H*.10],[r*1.05,H*.11],[r*.86,H*.78],[r*1.15,H*.79],[r*1.15,H*.82],[r*.62,H*.82],[r*.62,H*.94],[.05,H]].map(a=>new THREE.Vector2(a[0]*M,a[1]*M)),g=new THREE.LatheGeometry(pr,20);g.translate(X*M,b*M,Z*M);
 add(g,mat(VS,`varying vec3 vP,vN;void main(){vec3 N=normalize(vN);float t=(vP.y*10.-${b.toFixed(1)})/${H.toFixed(1)};vec3 c=t>.82&&t<.94?vec3(.75,.80,.80):t>.94?vec3(.85):vec3(.86,.77,.58);c*=.5+.62*max(dot(N,${SUN}),0.);gl_FragColor=vec4(dark(c)+(t>.82&&t<.94?night*vec3(1.,.8,.45):vec3(0.)),1.);}`));lamp(X*M,(b+H*.88)*M,Z*M,3.4)});
for(const[X,Z]of J.lamps)lamp(X*M,(Math.max(high(X*M,Z*M),4)+5)*M,Z*M,.95);
// ---- names on the map
const top=(X,Z,u)=>V(X*M,(high(X*M,Z*M)+u)*M,Z*M),mid=f=>V((s0[0]+dx*f)*M,(along(f)+3)*M,(s0[1]+dz*f)*M);
const T_=[['St Mary’s Church',top(J.church[0],J.church[1],18)],['Whitby Abbey',top(J.abbey[0],J.abbey[1],30)],['199 Steps',top(-262,328,8)],['East Pier',V(-24,.95,-6)],['West Pier',V(-41.5,1.1,-6)],['Tate Hill Beach',V(-30,.6,22)],['River Esk',V(-41,.5,30)],['The Scaur',V(1,.3,2.5)],['The strip',mid(.62)],['The slab at the end',mid(.99)],['Saltwick Nab',top(1105,250,12)],['The outlet',V(OUT_[0]*M,.1,OUT_[1]*M)]].map(([t,v])=>{const e=document.createElement('div');e.className='tag'+(/strip|slab|outlet/.test(t)?' gold':'');e.textContent=t;$('tags').append(e);return{e,t,v}});
// ---- one real tide, read by the gauge
const R=J.tide[1],T0=Date.parse(J.tide[0]);let pos_=0,live=null;
const readAt=f=>{const k=clamp(f)*(R.length-1),i=Math.min(R.length-2,k|0);return R[i]+(R[i+1]-R[i])*(k-i)};
const lowest=R.indexOf(Math.min(...R))/(R.length-1);
const sg=(v,d)=>{const t=Math.abs(v).toFixed(d);return(v<0&&+t?'−':'')+t},words=l=>`${sg(l,1)}\u00a0m\u00a0(${sg(l*3.281,0)}\u00a0ft)`;
const clock=(t,o={})=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'Europe/London',...o});
const dry=l=>{let k=0;for(let i=0;i<=100;i++)if(along(i/100)>l)k++;return k/101};
const show=()=>{const l=U.tide.value,d=dry(l);$('lev').textContent=(live?`Whitby, ${live}: `:`${clock(T0+pos_*(R.length-1)*9e5)}: `)+words(l)+(d<.03?'. Strip hidden':d>.97?'. Strip all out':`. ${Math.round(d*SL)} m of strip out`);dirty=1};
const sea=f=>{live=null;pos_=clamp(f);U.tide.value=readAt(pos_);$('tide').value=pos_*1000;$('now').setAttribute('aria-pressed',false);show()};
// ---- the story
const C=(px,py,pz,tx,ty,tz)=>[V(px,py,pz),V(tx,ty,tz)];
const STORY=[
{t:'',s:'Drag to look around, or press Begin and let the story carry you.',c:C(-78,44,58,-20,0,8),m:C(-78,44,58,-24,0,14),f:.12,n:0,g:['St Mary’s Church','Whitby Abbey','East Pier','West Pier']},
{t:'A sunny day in Whitby',s:'We listen to sleep stories on the Calm app, small mysteries set right here. We’ve been, too, and we may have caught the only sunny days of the year.',c:C(-74,17,34,-24,1,16),m:C(-74,17,34,-21,0,22),f:.10,n:0,g:['River Esk']},
{t:'Red roofs, and a church on top',s:'The old town climbs the hill above the River Esk, and 199 steps lead up to St Mary’s. There has been a church there since about 1110. The ruins behind it are Whitby Abbey.',c:C(-52,15,40,-16,2.5,24),m:C(-52,15,40,-14,2,25),f:.10,n:0,g:['St Mary’s Church','Whitby Abbey','199 Steps']},
{t:'Down by the water',s:'Below the church, the East Pier heads out to sea. Down on this east side, my partner found what she thought was a road, and she just kept going, right on out into the sea. At high tide there’s no sign of it.',c:C(-35,10,23,-4,0,6),f:.10,n:0,g:['East Pier']},
{t:'Give it a few hours',s:'Twice a day the sea at Whitby drops by a little over three meters. On a big tide it’s five. This one is real, read by the harbor’s own gauge on Christmas night. Watch the rock.',c:C(-26,17,26,-2,0,1),m:C(-26,17,26,.4,0,1),f:lowest,n:0,g:['The Scaur'],slow:9},
{t:'There it is',s:`A strip of concrete a little over a meter wide, straight as a ruler. It runs ${Math.round(SL)} meters, from the foot of the pier to a wider slab at the edge of the sea.`,c:C(-24,15,20,-3.5,0,2),m:C(-24,16,21,-.4,0,1.6),f:lowest,n:0,hi:1,g:['The strip','The slab at the end']},
{t:'So what is it?',s:'A detailed map made before the First World War shows bare rock and no strip, so it’s newer than that. It lies in a shallow trench of its own, the way a pipe would. And it’s pointing at something.',c:C(9,3.4,-1,-4,-.1,4.5),m:C(9.5,4.4,-.6,-3.2,-.1,5.6),f:lowest,n:0,hi:.35,g:['The strip']},
{t:'The answer was in a register',s:'England keeps a public list of permits to let water out into its rivers and seas. One outlet sits a little over 100 meters past the slab, right on the strip’s own line. It belongs to Whitby’s sewage treatment plant. As far as I can tell, her road is the lid on the town’s drain.',c:C(-12,17,25,7,0,0),m:C(-8,20,25,8,0,2),f:lowest,n:0,hi:1,o:1,g:['The strip','The outlet']},
{t:'The sea takes it back',s:'It’s a short visit. Of 57 low tides on the gauge in December, roughly 40 showed some of the strip, and only ten or so uncovered the whole length. Then the water comes back over the Scaur, and it comes quickly.',c:C(-26,17,26,-2,0,1),f:.93,n:.25,g:['The Scaur'],slow:9},
{t:'Goodnight, Whitby',s:'The strip is under the sea again and the lamps are on. One small riddle solved, one still open: who laid it, and when? If you know, I’d love to hear.',c:C(-68,21,-34,-24,1.5,14),m:C(-68,21,-34,-19,1.5,14),f:.97,n:.86,g:['St Mary’s Church','Whitby Abbey']}];
// eight small secrets, each with a gold dot on the map
const look=(X,Z,d,az,el,up=0)=>{const g=Math.max(high(X*M,Z*M),0)*M+up,a=az*Math.PI/180,e=el*Math.PI/180;return[V(X*M+d*Math.cos(e)*Math.sin(a),g+d*Math.sin(e),Z*M+d*Math.cos(e)*Math.cos(a)),V(X*M,g,Z*M)]};
const SECRETS=[
{t:'Eight town secrets',s:'Whitby has been collecting small mysteries for about 1,400 years. Tap a gold dot, or press Next and take the tour.',c:C(-74,88,125,-20,0,31),m:C(-114,99,110,-28,0,24),f:.1,n:.12,g:[]},
{t:'The headless snakes',s:'People kept finding coiled stone snakes along this shore, and not one had a head. The story went that St. Hild, who founded the first abbey, had prayed a whole plague of them into stone. They’re ammonites, sea creatures from the Jurassic. Dealers carved heads on them to sell to tourists.',c:look(-20,377,17,-28,24,1),at:[-20,377,34],f:.1,n:0,g:[]},
{t:'The song in the cowshed',s:'Around the year 680 a cowherd named Cædmon slipped out of a feast up here because he didn’t know any songs. He fell asleep with the animals, dreamed one, and still had it in the morning. He’s the first English poet whose name we know, and he got there by falling asleep.',c:look(-215,318,13,-50,26,.8),at:[-215,318,9],f:.1,n:.72,g:['St Mary’s Church']},
{t:'The crocodile in the rock',s:'In 1758 a Captain Chapman reported the bones of an “allegator” from the shore about half a mile from town. The Royal Society printed his letter. It was a sea crocodile, about 180 million years old.',c:look(270,183,15,150,24),at:[270,183,2],f:lowest,n:0,g:['The Scaur','Saltwick Nab']},
{t:'The lad in the attic',s:'In 1746 a teenager named James Cook came to learn the sea from John Walker, a Whitby shipowner. The story goes that he slept in the attic here, on Grape Lane, with the other apprentices. The ships he later took around the world were built in this town.',c:look(-296,556,14,-62,32,.4),at:[-296,556,14],f:.1,n:0,g:['River Esk']},
{t:'Twelve leeches and a bell',s:'The town museum used to be upstairs in this building on Pier Road, and its curator, Dr. George Merryweather, built a storm warning out of leeches. There were twelve, in twelve bottles, set in a ring so they could see each other and not get lonely. When a storm was coming, the idea went, up they’d climb and ring the bell.',c:look(-513,356,13,62,28,.4),at:[-513,356,14],f:.06,n:.3,g:[]},
{t:'A name from the library',s:'In August 1890 Bram Stoker was on holiday here. He stopped in at the library on Pier Road, one floor below the old museum, and came across a name in a book: Dracula. He’d also have heard about the Dmitry, a ship that ran aground on Tate Hill Beach five years before. In the novel she’s the Demeter.',c:look(-360,270,24,-70,22,.4),at:[-300,222,3],f:.1,n:.86,g:['199 Steps']},
{t:'The best seat on the ship',s:'It’s a barrel at the top of the mast. William Scoresby, a whaling captain out of Whitby, gets the credit for the crow’s nest. His son went whaling too, and drew snowflakes along the way. This is about where the whalebone arch stands.',c:look(-592,170,15,115,26,.4),at:[-592,170,7],f:.1,n:0,g:['West Pier']},
{t:'Two suns in one day',s:'Whitby faces north. From about the middle of May to the end of July you can stand on this pier and watch the sun come up out of the sea, and that evening watch it go back in.',c:look(-370,-70,17,150,15,1),at:[-379,-116,32],f:.1,n:.42,g:['East Pier']}];
const pins=SECRETS.slice(1).map((s,i)=>{const e=document.createElement('button');e.className='pin';e.textContent=i+1;e.setAttribute('aria-label',s.t);e.onclick=()=>{list=SECRETS;go(i+1)};$('pins').append(e);const[X,Z,u]=s.at;return{e,v:V(X*M,(Math.max(high(X*M,Z*M),0)+u)*M,Z*M)}});
let list=STORY,ch=0,mv=null,walk=0,last=0;const names=new Set;
const tell=k=>{const s=list[k];$('say').innerHTML='<span>'+(s.t?`<b>${s.t}</b><br>`:'')+s.s+'</span>'};
const go=(k,jump)=>{ch=k;const s=list[k],sec=list===SECRETS;tell(k);$('sec').setAttribute('aria-pressed',sec);pins.forEach(({e},i)=>e.classList.toggle('on',i+1===k));walk=0;$('walk').setAttribute('aria-pressed',false);$('prev').disabled=!k;$('next').textContent=k===list.length-1?'Again':k||sec?'Next':'Begin';names.clear();s.g.forEach(g=>names.add(g));
 const[a,b]=fit(cam.aspect<.8&&s.m||s.c);if(sec&&!k)a.sub(b).multiplyScalar(clamp(790/$('stage').offsetHeight,1,1.45)).add(b);mv={a0:cam.position.clone(),b0:oc.target.clone(),a,b,f0:pos_,f:s.f,n0:U.night.value,n:s.n,h0:U.hi.value,h:s.hi||0,o0:dm.opacity,o:s.o||0,l0:U.tide.value,live:!!live,t:0,len:jump||still?.001:(s.slow||3.2)};$('eve').setAttribute('aria-pressed',s.n>.5);dirty=1};
const fit=([a,b])=>{const r=cam.aspect,k=r<.62?1.42:r<.8?1.3:r<1.25?1.12:1,q=a.clone().sub(b).multiplyScalar(k).add(b),t=b.clone();return[q,t]};
$('next').onclick=()=>go((ch+1)%list.length);$('sec').onclick=()=>{list=list===STORY?SECRETS:STORY;go(0)};$('prev').onclick=()=>go(Math.max(0,ch-1));
$('tide').oninput=e=>{if(mv)mv.f=null;sea(+e.target.value/1000)};
$('eve').onclick=()=>{const on=U.night.value<.5;$('eve').setAttribute('aria-pressed',on);mv={n0:U.night.value,n:on?.86:0,t:0,len:still?.001:2.4};dirty=1};
$('walk').onclick=()=>{if(walk){list=STORY;go(5);return}list=STORY;ch=5;$('sec').setAttribute('aria-pressed',false);$('prev').disabled=false;$('next').textContent='Next';names.clear();names.add('The strip');$('walk').setAttribute('aria-pressed',true);U.hi.value=0;dm.opacity=0;sea(lowest);mv={n0:U.night.value,n:0,t:0,len:still?.001:2};$('eve').setAttribute('aria-pressed',false);walk=.0001;$('say').innerHTML='<span><b>Out along the strip</b><br>At the lowest water of a big tide, from the pier to the slab at the end.</span>'};
$('now').onclick=async()=>{const b=$('now');b.disabled=true;try{const j=await(await fetch('https://environment.data.gov.uk/flood-monitoring/id/measures/E71039-level-tidal_level-Mean-15_min-mAOD/readings?_sorted&_limit=3')).json(),q=j.items.filter(i=>typeof i.value==='number');if(!q.length)throw 0;const l=q[0].value,up=q.length>1&&q[0].value>q[q.length-1].value,d=dry(l),age=(Date.now()-Date.parse(q[0].dateTime))/36e5;
 live=clock(q[0].dateTime);const from=U.tide.value;mv={l0:from,l,t:0,len:still?.001:2.5};b.setAttribute('aria-pressed',true);$('say').innerHTML=`<span><b>Whitby’s tide gauge, ${age>30?'last heard from '+new Date(q[0].dateTime).toLocaleDateString('en-US',{month:'long',day:'numeric'}):live+' there'}</b><br>The sea stands ${Math.abs(l).toFixed(1)} meters ${l<0?'below':'above'} the survey’s zero line and is ${up?'rising':'falling'}. ${d<.03?'The strip is under water.':d>.97?'The whole strip is out of the water.':'Part of the strip is out of the water.'}</span>`}
 catch(e){$('say').innerHTML='<span>The tide gauge isn’t answering just now. The slider still has its real tide from Christmas night.</span>'}b.disabled=false};
// ---- the sound of the sea, made on the spot
let au=null;$('snd').onclick=()=>{const on=$('snd').getAttribute('aria-pressed')!=='true';$('snd').setAttribute('aria-pressed',on);if(!au){const A=au=new(window.AudioContext||webkitAudioContext),b=A.createBuffer(1,A.sampleRate*8,A.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=(v+.02*(Math.random()*2-1))/1.02;d[i]=v*3.2}for(let i=0;i<4e3;i++){const k=i/4e3;d[i]=d[i]*k+d[d.length-4e3+i]*(1-k)}
 const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),l=A.createOscillator(),lg=A.createGain(),l2=A.createOscillator(),g2=A.createGain(),m=au.m=A.createGain();s.buffer=b;s.loop=true;s.loopEnd=8-4e3/A.sampleRate;f.type='lowpass';f.frequency.value=620;g.gain.value=.5;l.frequency.value=.11;lg.gain.value=.32;l2.frequency.value=.071;g2.gain.value=260;l.connect(lg).connect(g.gain);l2.connect(g2).connect(f.frequency);m.gain.value=0;s.connect(f).connect(g).connect(m).connect(A.destination);s.start();l.start();l2.start()}au.resume();au.m.gain.linearRampToValueAtTime(on?.55:0,au.currentTime+1.2)};
// ---- drawing
Object.assign(oc,{enableDamping:!still,dampingFactor:.08,minDistance:3,maxDistance:330,maxPolarAngle:1.5});oc.addEventListener('change',()=>dirty=1);oc.addEventListener('start',()=>{if(mv)mv.a=null});
const size=()=>{const r=$('stage').getBoundingClientRect(),was=cam.aspect;rn.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.setViewOffset(r.width,r.height,0,r.height*(cam.aspect<.8?.10:.06),r.width,r.height);cam.updateProjectionMatrix();if(!size.done||Math.abs(was-cam.aspect)>.25)go(ch,1);size.done=1;dirty=1};
const v=V(0,0,0),tags=()=>{const r=$('stage').getBoundingClientRect(),y0=document.querySelector('header').offsetHeight-50,y1=$('panel').offsetTop+40,used=[];T_.forEach(({e,t,v:q})=>{let on=names.has(t);if(on){v.copy(q).project(cam);const x=(v.x+1)/2*r.width,Y=(1-v.y)/2*r.height-26,W=e.offsetWidth;on=v.z<1&&x>4&&x<r.width-20&&Y>y0&&Y<y1;const X=Math.min(x,r.width-W-6);if(on&&used.some(([a,b,c])=>X<a+c&&a<X+W&&Math.abs(b-Y)<24))on=false;if(on){used.push([X,Y,W]);e.style.transform=`translate(${X}px,${Y}px)`}}e.style.visibility=on?'visible':'hidden'});
 const sec=list===SECRETS&&!walk;pins.forEach(({e,v:q},i)=>{let on=sec;if(on){v.copy(q).project(cam);const x=(v.x+1)/2*r.width-19,Y=(1-v.y)/2*r.height-19;on=v.z<1&&x>2&&x<r.width-40&&Y>y0+12&&Y<y1+10;if(on)e.style.transform=`translate(${x}px,${Y}px)`}e.style.visibility=on?'visible':'hidden'})};
const step=dt=>{
 if(mv){mv.t+=dt/mv.len;const e=ease(clamp(mv.t));if(mv.a){cam.position.lerpVectors(mv.a0,mv.a,e);oc.target.lerpVectors(mv.b0,mv.b,e)}if(mv.n!==undefined)U.night.value=mv.n0+(mv.n-mv.n0)*e;if(mv.h!==undefined)U.hi.value=mv.h0+(mv.h-mv.h0)*e;if(mv.o!==undefined)dm.opacity=mv.o0+(mv.o-mv.o0)*e;
  if(mv.f!==undefined&&mv.f!==null){if(mv.live){live=null;const l=readAt(mv.f);pos_=mv.f;U.tide.value=mv.l0+(l-mv.l0)*e;$('tide').value=pos_*1000;$('now').setAttribute('aria-pressed',false);show()}else sea(mv.f0+(mv.f-mv.f0)*e)}
  if(mv.l!==undefined){U.tide.value=mv.l0+(mv.l-mv.l0)*e;show()}if(mv.t>=1)mv=null;dirty=1}
 if(walk){walk=Math.min(1,walk+dt/26);const f=.02+walk*.93,a=mid(f),b=mid(Math.min(1.12,f+.10));a.y+=.16;b.y-=.16;if(f+.10>1){const k=f+.10;b.set((s0[0]+dx*k)*M,.02,(s0[1]+dz*k)*M)}cam.position.lerp(a,walk<.05?.06:.3);oc.target.lerp(b,walk<.05?.06:.3);dirty=1;if(walk>=1){walk=0;$('walk').setAttribute('aria-pressed',false)}}};
const draw=()=>{dash.position.y=Math.max(U.tide.value,-2.2)*M+.06;dash.visible=dm.opacity>.01;U.lamp.value=U.night.value;lamps.forEach((m,i)=>m.material.opacity=U.night.value*(i<2?1:.75));rn.render(sc,cam);tags()};
const tick=t=>{if(window.whitby.hold)return;const dt=Math.min(.05,(t-last)/1000);last=t;step(dt);oc.update();if(!still){U.time.value+=dt;if(scrollY<innerHeight)dirty=1}if(dirty){dirty=0;draw()}requestAnimationFrame(tick)};
window.whitby={secrets:()=>{list=SECRETS},story:()=>{list=STORY},go,step,draw,sea,U,cam,oc,STORY,hold:0,names,T_,lowest,walkAt:k=>{walk=k;step(.0001);for(let i=0;i<60;i++)step(0)}};
new ResizeObserver(size).observe($('stage'));size();step(1);$('msg').remove();requestAnimationFrame(tick)};
start().catch(e=>{console.error(e);$('panel').style.display='none';const s=$('stage');s.style.cssText='background:#0f1a24 url(/blog/img/whitby/cover.jpg) center/cover';const m=$('msg');m.textContent='The 3D map can’t run in this browser, so here’s a picture of it. The whole story is just below.';m.style.cssText='inset:auto 16px 28px;margin:0 auto;max-width:34em;background:#0f1a24d9;padding:12px 16px;border-radius:10px'});
}
