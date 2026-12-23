/* The Drive In: dust, steam and one dust devil. Every puff is a quad whose
   whole life is worked out on the graphics chip, so hundreds cost little. */
import * as T from 'three';
const FRAG=`
uniform vec3 sunCol,skyCol;uniform sampler2D noise;
varying vec2 vUv;varying vec4 vTint;varying float vGlow,vLift;varying vec2 vN;
#include <common>
#include <fog_pars_fragment>
void main(){
 vec2 p=vUv*2.-1.;float r=dot(p,p);if(r>1.)discard;
 float n=texture2D(noise,vUv*.55+vN).r*.65+texture2D(noise,vUv*1.3-vN).r*.35;
 float a=(1.-r)*(1.-r)*smoothstep(.18,.78,n+.32*(1.-r))*vTint.a*smoothstep(0.,1.,vLift);
 if(a<.004)discard;
 vec3 c=vTint.rgb*(skyCol*(.8+.25*p.y)+sunCol*(.62+.4*n+vGlow));
 gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
function noiseTexture(){
 const n=128,d=new Uint8Array(n*n*4);let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647;const layers=[];
 for(const c of [4,8,16,32]){const g=Float32Array.from({length:c*c},R);layers.push([c,g])}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,w=.5;for(const [c,g] of layers){const u=x/n*c,q=y/n*c,i=u|0,j=q|0,f=u-i,h=q-j,a=f*f*(3-2*f),b=h*h*(3-2*h),at=(i,j)=>g[(j%c)*c+i%c];v+=w*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b);w*=.5}const k=Math.min(255,v/.9375*255)|0;d.set([k,k,k,255],(y*n+x)*4)}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function dust(scene,max=420){
 const noise=noiseTexture(),shared={time:{value:0},sunCol:{value:new T.Color(1,.8,.6)},skyCol:{value:new T.Color(.4,.45,.5)},sunDir:{value:new T.Vector3(1,.2,0)},wind:{value:new T.Vector3(.75,0,.35)},noise:{value:noise}};
 const base=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);g.instanceCount=max;
 const A={};for(const [k,n] of [['aPos',3],['aVel',3],['aLife',4],['aTint',4]]){A[k]=new T.InstancedBufferAttribute(new Float32Array(max*n),n);A[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,A[k])}
 for(let i=0;i<max;i++)A.aLife.setXYZW(i,-100,1,1,1);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...shared},
  vertexShader:`attribute vec3 aPos,aVel;attribute vec4 aLife,aTint;uniform float time;uniform vec3 wind,sunDir;
varying vec2 vUv;varying vec4 vTint;varying float vGlow,vLift;varying vec2 vN;
#include <common>
#include <fog_pars_vertex>
void main(){
 float t=time-aLife.x,k=t/aLife.y;vUv=uv;vN=fract(aPos.xz*.37+aLife.x*.13)+k*.22;
 if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 p=aPos+aVel*(1.-exp(-1.9*t))/1.9+wind*t*smoothstep(0.,1.6,t);
 float size=mix(aLife.z,aLife.w,sqrt(k));p.y+=size*.28;
 vec4 mv=viewMatrix*vec4(p,1.);float a=aPos.z*3.+aLife.x+k*.7,c=cos(a),s=sin(a);
 vec2 q=mat2(c,s,-s,c)*position.xy*size;q.y*=.82;mv.xy+=q;
 vLift=(p.y+q.y-aPos.y+.12)/.45;
 vec3 view=normalize(p-cameraPosition);vGlow=pow(max(dot(view,sunDir),0.),5.)*1.5;
 vTint=vec4(aTint.rgb,aTint.a*smoothstep(0.,.07,k)*pow(1.-k,1.35)*smoothstep(.9,4.4,-mv.z));
 vec4 mvPosition=mv;gl_Position=projectionMatrix*mv;
 #include <fog_vertex>
}`,fragmentShader:FRAG});
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
 let head=0,lo=max,hi=-1;
 // One dust devil, out on the flat to the west.
 const N=150,dg=new T.InstancedBufferGeometry();dg.index=base.index;dg.setAttribute('position',base.attributes.position);dg.setAttribute('uv',base.attributes.uv);dg.instanceCount=N;
 const seeds=new Float32Array(N*3);for(let i=0;i<N;i++)seeds.set([(i+.5)/N,(i*.61803)%1,(i*.41421)%1],i*3);dg.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3));
 const du={home:{value:new T.Vector3()},amount:{value:0}};
 const devil=new T.Mesh(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...shared,...du},
  vertexShader:`attribute vec3 seed;uniform float time,amount;uniform vec3 home,sunDir;
varying vec2 vUv;varying vec4 vTint;varying float vGlow,vLift;varying vec2 vN;
#include <common>
#include <fog_pars_vertex>
void main(){
 vUv=uv;float h=fract(seed.x+time*.045*(.6+seed.z)),H=h*62.,w=1.3+7.5*h*h+2.*exp(-h*26.);
 float a=seed.y*6.2832+time*(2.9-1.5*h),lean=9.*sin(time*.16)*h*h;
 vec3 p=home+vec3(cos(a)*w+lean+4.*sin(h*5.+time*.5)*h,H,sin(a)*w);
 float size=3.4+13.*h;vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=position.xy*size*vec2(1.,1.25);
 vN=seed.yz*3.;vLift=1.;vec3 view=normalize(p-cameraPosition);vGlow=pow(max(dot(view,sunDir),0.),5.);
 vTint=vec4(.80,.66,.51,amount*.30*smoothstep(0.,.03,h)*pow(1.-h,1.25));
 vec4 mvPosition=mv;gl_Position=projectionMatrix*mv;
 #include <fog_vertex>
}`,fragmentShader:FRAG}));devil.frustumCulled=false;devil.renderOrder=4;scene.add(devil);
 return {shared,devil:{home:du.home.value,set(v){du.amount.value=v;devil.visible=v>.01}},
  puff(t,p,v,life,s0,s1,tint,alpha){const i=head;head=(head+1)%max;A.aPos.setXYZ(i,...p);A.aVel.setXYZ(i,...v);A.aLife.setXYZW(i,t,life,s0,s1);A.aTint.setXYZW(i,...tint,alpha);lo=Math.min(lo,i);hi=Math.max(hi,i)},
  update(t){shared.time.value=t;if(hi>=lo){for(const a of Object.values(A)){a.clearUpdateRanges();a.addUpdateRange(lo*a.itemSize,(hi-lo+1)*a.itemSize);a.needsUpdate=true}lo=max;hi=-1}}
 };
}
