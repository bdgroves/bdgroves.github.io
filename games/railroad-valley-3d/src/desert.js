import * as T from 'three';
function random(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
export async function desert(scene,data,csm){
 const obj=new T.Object3D(),col=new T.Color(),patches=[],stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:1}),2400);
 const fade=document.createElement('canvas');fade.width=fade.height=128;const c=fade.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#fffffffa');grad.addColorStop(.32,'#ffffff92');grad.addColorStop(1,'#ffffff00');c.fillStyle=grad;c.fillRect(0,0,128,128);const puff=new T.CanvasTexture(fade);
 let ao=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:puff,color:0x352718,transparent:true,opacity:.56,depthWrite:false}),3600);
 scene.add(stones,ao);if(csm)csm.setupMaterial(stones.material);stones.castShadow=true;stones.receiveShadow=true;
 const atlas=await new T.TextureLoader().loadAsync(new URL('../assets/scrub.webp',import.meta.url).href);atlas.colorSpace=T.SRGBColorSpace;
 for(let i=0;i<4;i++){
 let tex=atlas.clone();tex.repeat.set(.487,.487);tex.offset.set(.006+.5*(i%2),.006+(i<2?.5:0));tex.needsUpdate=true;
 let m=new T.MeshStandardMaterial({map:tex,alphaTest:.44,alphaToCoverage:true,side:T.DoubleSide,roughness:1});
 m.emissive.set(0x615942);m.emissiveMap=m.map;m.emissiveIntensity=.45;if(csm)csm.setupMaterial(m);
 let mesh=new T.InstancedMesh(new T.PlaneGeometry(1.5,1).translate(0,.49,0),m,2100);
 mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);patches.push({mesh,list:[]})
 }
 let lastX=Infinity,lastZ=Infinity;
 function seed(x,z){
 lastX=x;lastZ=z;let count=0,k=0;patches.forEach(p=>p.list=[]);
 function shadow(X,Y,Z,w){if(k>=3600)return;obj.position.set(X,Y+.014,Z);obj.rotation.set(0,0,0);obj.scale.set(w,1,w);obj.updateMatrix();ao.setMatrixAt(k++,obj.matrix)}
 if(Math.hypot(x,z)<35){
 const R=random(121);
 for(let j=0;j<86;j++){
 const ax=R()*16-8,az=R()*16-8;
 if(Math.abs(ax)<1.22)continue;
 for(let n=0;n<9;n++){
 const X=ax+(R()-.5)*1.34,Z=az+(R()-.5)*.98,Y=data.height(X,Z),w=.012+R()**4*.067;
 shadow(X,Y,Z,w*3.5);obj.position.set(X,Y+.24*w,Z);obj.scale.set(w,w*(.21+R()*.32),w*.76);obj.rotation.set(R()*.21,R()*6,R()*.29);obj.updateMatrix();stones.setMatrixAt(count,obj.matrix);stones.setColorAt(count++,col.setScalar(.08+R()*.23).multiply(new T.Color(1,.85,.71)))
 }
 }
 }
 if(Math.hypot(x,z)<110){
 for(const [X,Z,h,i] of [[-3.14,4.76,.52,0],[-3.41,4.01,.29,3],[-2.87,4.12,.32,3],[-2.8,1.3,.31,1],[-3.57,2.11,.39,3],[-1.09,4.74,.41,0],[-1.67,4.99,.28,1],[-2.06,4.55,.17,1],[-3.98,1.46,.32,2],[-4.22,1.7,.17,0],[2.4,3.97,.57,1],[2.9,4.11,.33,0]]){
 const Y=data.height(X,Z);patches[i].list.push({X,Y,Z,h,a:X,count:3});shadow(X,Y,Z,h*2.65)}
 }
 for(let j=Math.floor(z/12)-9;j<=Math.floor(z/12)+9;j++)for(let i=Math.floor(x/12)-9;i<=Math.floor(x/12)+9;i++){
 let r=random((i*731219)^Math.imul(j,923411)^58351);
 for(let n=0;n<14;n++){
 let X=(i+r())*12,Z=(j+r())*12,Y=data.height(X,Z),d=Math.hypot(X-x,Z-z);
 let cover=.13+.17*(.5+.5*Math.sin(.36*X+Math.sin(Z*.24)*3))+Math.max(0,Math.min(.54,Y*.049));
 if(r()>cover||d>94||Math.abs(X-.6*Math.sin(Z*.018))<1.62&&Math.abs(Z)<130)continue;
 const v=r(),h=v<.37?.11+r()*.27:.18+r()**2*.68,p=patches[v<.37?3:v<.68?0:v<.90?1:2];
 p.list.push({X,Y,Z,h,a:r()*3,count:d<14?3:2});shadow(X,Y,Z,h*2.4);
 }
 if(Math.hypot(i*12+6-x,j*12+6-z)>36)continue;
 for(let n=0;n<148&&count<2400;n++){
 const X=(i+r())*12,Z=(j+r())*12,Y=data.height(X,Z),w=.021+r()**4*.094;
 if(Math.hypot(X-x,Z-z)>24||Math.abs(X)<1.2&&Math.abs(Z)<2.4)continue;
 shadow(X,Y,Z,w*3);obj.position.set(X,Y+.24*w,Z);obj.scale.set(w,w*.48,w*.71);obj.rotation.set(r()*.53,r()*6,.24*r());obj.updateMatrix();stones.setMatrixAt(count,obj.matrix);stones.setColorAt(count++,col.setScalar(.12+r()*.29).multiply(new T.Color(1,.85,.68)))
 }
 }
 stones.count=count;ao.count=k;stones.instanceColor.needsUpdate=true;
 for(let o of [stones,ao]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
 }
 const dust=[],r=random(874);
 for(let i=0;i<32;i++){
 let o=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xceac83,opacity:.105,transparent:true,depthWrite:false}));scene.add(o);dust.push(o)
 }
 let prev=0;
 return (t,x,z,m,q)=>{
 let fresh=Math.hypot(lastX-x,lastZ-z)>15;
 if(fresh)seed(x,z);
 if(fresh||t-prev>.08){prev=t;
 for(let {mesh,list} of patches){
 mesh.material.emissiveIntensity=.5*Math.max(0,Math.min(1,(m-355)/60,(1200-m)/60));let k=0;for(let p of list){
 obj.position.set(p.X,p.Y-.018,p.Z);obj.scale.setScalar(p.h);
 for(let b=0;b<p.count&&k<2100;b++){obj.rotation.set(.12,p.a+Math.PI*b/p.count,.067*Math.sin(t*2.25+p.X*.35+p.Z*.11)+.06,'ZXY');obj.updateMatrix();mesh.setMatrixAt(k++,obj.matrix)}
 }mesh.count=k;mesh.instanceMatrix.needsUpdate=true;if(fresh)mesh.computeBoundingSphere()
 }}
 const heat=Math.max(0,Math.min(1,(m-660)/120,(1080-m)/90));
 for(let i=0;i<dust.length;i++){
 let o=dust[i],s=i/32,a=t*1.77+i*3.1,w=3+9*s;
 o.visible=heat>0;o.scale.set(w,w*1.6,1);o.material.opacity=.12*heat*(1-s*.93);
 o.position.set(107+Math.sin(t*.021)*32+s*s*11+Math.cos(a)*w*.18,22*s+data.height(107,-157),-157+Math.sin(a)*w*.23)
 }
 }
}
export function ambience(button){
 let ctx,gain,wind,noise,last=0,dist=0,creak=0;
 button.onclick=async()=>{
 if(!ctx){
 ctx=new AudioContext();noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 gain=ctx.createGain();gain.gain.value=.26;gain.connect(ctx.destination);
 let src=ctx.createBufferSource();src.buffer=noise;src.loop=true;wind=ctx.createBiquadFilter();wind.type='lowpass';wind.frequency.value=450;src.connect(wind).connect(gain);src.start();await ctx.resume()
 }else if(ctx.state==='running')await ctx.suspend();else await ctx.resume();
 button.textContent=ctx.state==='running'?'Mute':'Sound'
 };
 let insect=0;return (moved,h,mill,m)=>{
 if(!ctx||ctx.state!=='running')return;
 let t=ctx.currentTime;dist+=moved;
 if(t-last>.18){wind.frequency.setTargetAtTime(410+150*Math.sin(.6*t)+60*Math.sin(t*2),t,.17);last=t}
 if((m>1080||m<315)&&t>insect){insect=t+.8+Math.random()*2;
 for(let i=0;i<4;i++){let o=ctx.createOscillator(),a=ctx.createGain(),at=t+i*.093;o.frequency.value=3700+Math.random()*140;a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(.025,at+.017);a.gain.linearRampToValueAtTime(0,at+.061);o.connect(a).connect(gain);o.start(at);o.stop(at+.065)}}
 if(mill<85&&t>creak){
 creak=t+3.4+Math.random()*1.5;
 const osc=ctx.createOscillator(),level=ctx.createGain();osc.type='triangle';osc.frequency.setValueAtTime(422,t);osc.frequency.exponentialRampToValueAtTime(716,t+.19);osc.frequency.exponentialRampToValueAtTime(382,t+.57);
 level.gain.setValueAtTime(.0001,t);level.gain.linearRampToValueAtTime(.13*(1-mill/85),t+.08);level.gain.exponentialRampToValueAtTime(.0001,t+.59);osc.connect(level).connect(gain);osc.start();osc.stop(t+.61)
 }
 if(dist<.78)return;dist%=.78;
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),step=ctx.createGain();src.buffer=noise;filter.type='lowpass';filter.frequency.value=(h>3?2450:1250)*(1+Math.random()*.36);
 step.gain.setValueAtTime(.001,t);step.gain.linearRampToValueAtTime(.84,t+.018);step.gain.exponentialRampToValueAtTime(.001,t+.24);src.connect(filter).connect(step).connect(gain);src.start(t,Math.random()*3,.25)
 }
}
