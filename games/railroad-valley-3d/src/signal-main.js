import {nightSky} from './night.js';
import {story} from './signal-story.js?v=6.2';
import {signalProps,undergroundScene} from './signal-props.js?v=6.1';
import {desert,ambience} from './desert.js?v=5';
import {landmarks,stops} from './landmarks.js?v=5';
import * as T from 'three';
import {loadTerrainData,createTerrain} from './terrain.js?v=5';
import {jeep} from './jeep.js?v=5';
const $=id=>document.getElementById(id),touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const clamp=T.MathUtils.clamp,rad=Math.PI/180;
function solar(minutes){
 // NOAA fractional year approximation, PDT and local UTM grid convergence.
 const g=2*Math.PI/365*(241+(minutes/60-12)/24),{sin,cos}=Math;
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const d=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
 const h=((minutes+eq-4*115.745+420)/4-180)*rad,p=38.318*rad;
 return new T.Vector3(-cos(d)*sin(h),sin(p)*sin(d)+cos(p)*cos(d)*cos(h),sin(p)*cos(d)*cos(h)-cos(p)*sin(d)).applyAxisAngle(new T.Vector3(0,1,0),.778*rad);
}
async function boot(gpu){
 let carLight,renderer,csm,sun,sky,skyU;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,innerWidth/innerHeight,.11,72000);
 if(gpu){
 const G=await import('three/webgpu');renderer=new G.WebGPURenderer({antialias:true});await renderer.init();
 if(!renderer.backend.isWebGPUBackend){renderer.dispose();return boot(false)}
 const {SkyMesh}=await import('three/addons/objects/SkyMesh.js');sky=new SkyMesh();skyU=sky;
 const {CSMShadowNode}=await import('three/addons/csm/CSMShadowNode.js');
 sun=new T.DirectionalLight();sun.castShadow=true;sun.shadow.mapSize.setScalar(1024);sun.shadow.normalBias=.025;sun.shadow.shadowNode=new CSMShadowNode(sun,{cascades:2,maxFar:80});scene.add(sun,sun.target);
 }else{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 const {Sky}=await import('three/addons/objects/Sky.js');sky=new Sky();skyU=sky.material.uniforms;
 const {CSM}=await import('three/addons/csm/CSM.js');csm=new CSM({camera:cam,parent:scene,cascades:2,maxFar:70,shadowMapSize:touch?1024:1536,shadowBias:-.000025,lightMargin:60,lightFar:260});
 csm.lights.forEach(l=>l.shadow.normalBias=.018);
 }
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;
 const canvas=renderer.domElement;$('view').replaceChildren(canvas);
 const fill=new T.HemisphereLight(0xc0d9ff,0xc3a78a,1.25);scene.add(fill);
 sky.scale.setScalar(20000);sky.material.fog=false;scene.add(sky);
 skyU.cloudCoverage.value=.425;skyU.cloudScale.value=.00041;skyU.cloudDensity.value=.82;skyU.turbidity.value=2.55;skyU.rayleigh.value=2.6;skyU.mieCoefficient.value=.004;
 scene.fog=new T.FogExp2(0xc4d2dd,.000035);
 const night=nightSky(scene,cam,sky,fill);
 function light(){
 let m=+$('time').value,v=solar(m),e=Math.asin(v.y)/rad,day=clamp((e+5)/28,0,1);
 $('timeText').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');$('sunText').textContent='Sun '+Math.round(e)+'°';
 skyU.sunPosition.value.copy(v);fill.intensity=.22+day*1.06;renderer.toneMappingExposure=.84+.15*(1-day);
 scene.fog.color.set(0xe6b493).lerp(new T.Color(0xb7c6d8),day);scene.fog.density=.000042+(1-day)*.000011;
 night.set(e,m);carLight?.(day);
 if(csm)csm.lightDirection.copy(v).negate();else sun.position.copy(v).multiplyScalar(100);
 for(let l of csm?csm.lights:[sun]){l.intensity=clamp((e+1)/6,0,1)*(2.45+day*.57);l.color.set(0xff9d54).lerp(new T.Color(0xfff1dd),day)}
 }
 $('time').oninput=light;light();
 const data=await loadTerrainData(p=>$('progress').style.width=10+75*p+'%');
 $('loadingText').textContent='Building the valley…';
 const ground=await createTerrain(scene,data,gpu,csm);carLight=jeep(scene,data,csm);light();const sites=landmarks(scene,data,csm);const props=signalProps(scene,data,csm,cam),below=undergroundScene();const update=await desert(scene,data,csm),sound=ambience($("sound"));
 let x,z,yaw,pitch,quality=touch?0:1,auto=true,stick=[0,0],drag,jid,frames=0,elapsed=0;
 const keys=new Set(),ui=$('interface');
 const menu=$('places');
 stops.forEach(([title],i)=>menu.add(new Option(title,i)));
 function visit(i){
  const [,a,b,dx,dz,angle,look]=Array.isArray(i)?i:stops[i];
  x=a+dx;z=b+dz;yaw=angle;pitch=Math.atan(Math.tan(look)+(data.height(a,b)-data.height(x,z))/Math.hypot(dx,dz));keys.clear();stick=[0,0];menu.value=String(i);
  $('stats').textContent='Free walk · '+Math.round(Math.hypot(x,z))+' m from Jeep';return {x,z,yaw,pitch};
 }
 menu.onchange=()=>{if(!game.active())visit(+menu.value)};
 function reset(){visit(0)}
 reset();
 const game=story(visit,stops,light,()=>{keys.clear();stick=[0,0];drag=null;$('knob').style.transform='none';document.exitPointerLock?.()},p=>{({x,z,yaw,pitch}=p);keys.clear();stick=[0,0];drag=null;},()=>props.drink(),data.height);
 $('reset').onclick=()=>{if(!game.active())reset()};
 $('hide').onclick=$('restore').onclick=()=>ui.classList.toggle('hidden');
 function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();csm?.updateFrustums();renderer.setPixelRatio(Math.min(devicePixelRatio,[.84,1.18,1.85][quality],Math.sqrt([1100000,1850000,3950000][quality]/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)}
 addEventListener('resize',resize);resize();
 $('quality').onclick=()=>{if(auto){auto=false;quality=2}else if(quality===0){auto=true;quality=1}else quality--;$('quality').textContent=auto?'Auto quality':['Low','Medium','High'][quality];resize()};
 addEventListener('keydown',e=>{if($('folio').open)return;if(e.code==='KeyH'&&!e.repeat)$('hide').click();if(e.code==='KeyR'&&!game.active())reset();if(e.code==='KeyE'&&!e.repeat)$('action').click();if(e.code==='KeyI'&&!e.repeat&&game.active())$('canteen')?.click();keys.add(e.code)});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();stick=[0,0];jid=drag=null});
 const joy=$('joy');
 function moveStick(e){const r=joy.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,l=Math.max(38,Math.hypot(a,b));stick=[a/l,-b/l];$('knob').style.transform='translate('+stick[0]*36+'px,'+(-stick[1]*36)+'px)'}
 joy.onpointerdown=e=>{jid=e.pointerId;joy.setPointerCapture(jid);moveStick(e)};
 joy.onpointermove=e=>{if(e.pointerId===jid)moveStick(e)};
 joy.onpointerup=joy.onpointercancel=e=>{if(e.pointerId===jid){stick=[0,0];jid=null;$('knob').style.transform='none'}};
 joy.onlostpointercapture=()=>{stick=[0,0];jid=null;$('knob').style.transform='none'};
 canvas.ondblclick=()=>ui.classList.remove('hidden');
 if(touch){$('hide').title='Double tap the landscape to restore controls';document.body.classList.add('touch-controls');}
 const turn=(dx,dy)=>{yaw-=dx*.0032;pitch=clamp(pitch-dy*.0032,-1.51,1.51)};
 canvas.onpointerdown=e=>{if(!drag){drag=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
 canvas.onpointermove=e=>{if(document.pointerLockElement===canvas)return;if(drag&&drag[0]===e.pointerId){turn(e.clientX-drag[1],e.clientY-drag[2]);drag=[e.pointerId,e.clientX,e.clientY]}};
 canvas.onlostpointercapture=()=>drag=null;
 $('lock').onclick=async()=>{try{await canvas.requestPointerLock()}catch{$('lock').textContent='Drag to look'}};
 document.onmousemove=e=>{if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY)};
 let last=performance.now(),stamp="";
 function frame(now){
 let delta=(now-last)/1000;last=now;let dt=clamp(delta,0,.1);
 // Freeze the expensive renderer behind modal story pages; leave the last image in view.
 if($('folio').open){stamp='';return}
 let f=stick[1]+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),r=stick[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const inside=game.underground();
 let speed=($("folio").open||game.stopped()?0:dt)*(keys.has('ShiftLeft')?(game.active()?2.65:5.5):1.76)*game.pace()/Math.max(1,Math.hypot(f,r));
 const oldX=x,oldZ=z;
 let nx=x+speed*(r*Math.cos(yaw)-f*Math.sin(yaw)),nz=z-speed*(f*Math.cos(yaw)+r*Math.sin(yaw));
 if(inside){if(below.valid(nx,z))x=nx;if(below.valid(x,nz))z=nz}
 else{
   nx=clamp(nx,-14990,14990);nz=clamp(nz,-14990,14990);
   if((Math.abs(nx)>1.26||Math.abs(z)>2.46)&&!sites.blocked(nx,z)&&!props.collides(nx,z))x=nx;
   if((Math.abs(x)>1.26||Math.abs(nz)>2.46)&&!sites.blocked(x,nz)&&!props.collides(x,nz))z=nz;
 }
 const dist=Math.hypot(x-oldX,z-oldZ);
 if(dist>0)game.walked({x,z,yaw,pitch},{x:oldX,z:oldZ},inside?0:data.height(x,z)-data.height(oldX,oldZ),now);
 const key=[x,z,yaw,pitch,quality,innerWidth,innerHeight,$("time").value,inside].join(",");
 if(key===stamp&&now-(frame.draw||0)<180)return;stamp=key;frame.draw=now;
 props.update(x,z,game,now);
 if(inside){
   if(cam.parent!==below.scene)below.scene.add(cam);
   below.update(x,z);cam.position.set(x,1.66,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();
   sound(dist,0,100000,12);renderer.render(below.scene,cam);
 }else{
   if(cam.parent!==scene)scene.add(cam);
   update(now*.001,x,z,+$("time").value,quality);sound(dist,ground.height(x,z),sites.update(now*.001,x,z),+$('time').value);
   ground.update(x,z,quality);cam.position.set(x,ground.height(x,z)+1.66,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();sky.position.copy(cam.position);night.move();if(skyU.time)skyU.time.value=now*.001;csm?.update();renderer.render(scene,cam);
 }

 if(!f&&!r&&!drag){elapsed=frames=0;return}frames++;elapsed+=Math.min(.5,delta);
 if(elapsed>2){let fps=frames/elapsed;frames=elapsed=0;
 $('stats').textContent=(gpu?'WebGPU':'WebGL 2')+' · '+Math.round(fps)+' fps · '+Math.round(Math.hypot(x,z))+' m from Jeep';
 if(auto&&(f||r||drag)){let next=clamp(quality+(fps<(touch?28:48)?-1:fps>(touch?47:58)?1:0),0,2);if(next!==quality){quality=next;resize()}}}
 }
 $('stats').textContent=(gpu?'WebGPU':'WebGL 2')+' · Drag to look';frame(performance.now());game.ready();$('loading').style.display='none';renderer.setAnimationLoop(frame);
}
const gl=new URLSearchParams(location.search).has('gl');
boot(!!navigator.gpu&&!gl).catch(e=>{console.error(e);if(navigator.gpu&&!gl){location.replace('?gl');return}$('loadingText').textContent='Could not load the landscape';$('err').textContent=e.message+' — Open the hosted folder in a current WebGL 2 browser.'});
