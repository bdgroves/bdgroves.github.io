import {nightSky} from './night.js';
import {story} from './field-story.js?v=7.2';
import {signalProps,undergroundScene} from './field-props.js?v=7.1';
import {desert,ambience} from './desert.js?v=5';
import {landmarks,stops} from './landmarks.js?v=5';
import * as T from 'three';
import {loadTerrainData,createTerrain} from './terrain.js?v=5';
import {fieldJeep} from './field-jeep.js?v=7';
import {trail} from './field-trail.js?v=7';
import {loop,localStop,navText,waypointList,distance,fieldBlocked,stride,analogue,metres,bearing} from './field-route.js';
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
 let game,carLight,renderer,csm,sun,sky,skyU;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,innerWidth/innerHeight,.068,72000);
 if(gpu){
 const G=await import('three/webgpu');renderer=new G.WebGPURenderer({antialias:!touch});await renderer.init();
 if(!renderer.backend.isWebGPUBackend){renderer.dispose();return boot(false)}
 const {SkyMesh}=await import('three/addons/objects/SkyMesh.js');sky=new SkyMesh();skyU=sky;
 const {CSMShadowNode}=await import('three/addons/csm/CSMShadowNode.js');
 sun=new T.DirectionalLight();sun.castShadow=true;sun.shadow.mapSize.setScalar(1024);sun.shadow.normalBias=.025;sun.shadow.shadowNode=new CSMShadowNode(sun,{cascades:2,maxFar:80});scene.add(sun,sun.target);
 }else{
 renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:'high-performance'});
 const {Sky}=await import('three/addons/objects/Sky.js');sky=new Sky();skyU=sky.material.uniforms;
 const {CSM}=await import('three/addons/csm/CSM.js');csm=new CSM({camera:cam,parent:scene,cascades:2,maxFar:70,shadowMapSize:touch?1024:1536,shadowBias:-.000025,lightMargin:60,lightFar:260});
 csm.lights.forEach(l=>l.shadow.normalBias=.012);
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
 skyU.sunPosition.value.copy(v);fill.intensity=.22+day*1.06;renderer.toneMappingExposure=.91+.18*(1-day);
 scene.fog.color.set(0xe6b493).lerp(new T.Color(0xb7c6d8),day);scene.fog.density=.000042+(1-day)*.000011;
 night.set(e,m);if(e<0)fill.intensity=Math.max(.068,fill.intensity);carLight?.(day,...(game?.receiver()||[1530,100]));
 if(csm)csm.lightDirection.copy(v).negate();else sun.position.copy(v).multiplyScalar(100);
 for(let l of csm?csm.lights:[sun]){l.intensity=clamp((e+1)/6,0,1)*(2.45+day*.57);l.color.set(0xff9d54).lerp(new T.Color(0xfff1dd),day)}
 }
 $('time').oninput=light;light();
 const data=await loadTerrainData(p=>$('progress').style.width=10+75*p+'%');
 $('loadingText').textContent='Building the valley…';
 const ground=await createTerrain(scene,data,gpu,csm);carLight=fieldJeep(scene,data,csm);const outposts=trail(scene,data,csm);light();const sites=landmarks(scene,data,csm);const props=signalProps(scene,data,csm,cam),below=undergroundScene();const models=window.RV_MODELS?await import('./field-models.js?v=8').then(m=>m.models({scene,data,csm,below,touch})).catch(e=>(console.warn(e),null)):null;const update=await desert(scene,data,csm),sound=ambience($("sound"));
 const $ui=$('interface'),sheet=$('sheet'),folio=$('folio'),menu=$('places');
 let x,z,yaw,pitch,quality=touch?0:1,auto=true,stick=[0,0],drag,jid;
 let zoom=false,congested=false,movingLow=false,slowFrames=0,lastMoving=-Infinity;
 let cruise=false,fast=false,crouch=false,head=1.65,phase=0,bob=0,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 let target=loop[0],lastInside=false,stamp='',lastNav=-Infinity,draw=-Infinity,frames=0,elapsed=0;
 const keys=new Set();
 const modal=()=>sheet.open||folio.open;
 const directions=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
 function buttons(){
   for(const [id,on,name] of [['cruise',cruise,'Auto-walk'],['pace',fast,'Fast'],['low',crouch,'Crouch'],['sway',motion,'Head motion']]){
     $(id).setAttribute('aria-pressed',String(on));
     $(id).textContent=id==='cruise'&&on?'Stop':id==='low'&&on?'Stand':id==='sway'?name+(on?' on':' off'):name;
   }
 }
 function restStick(){
   stick=[0,0];jid=null;$('knob').style.transform='none';
 }
 function stop(){
   keys.clear();restStick();drag=null;
   if(cruise){cruise=false;buttons()}
   stamp='';lastNav=-Infinity;
 }
 function release(){
   stop();if(document.pointerLockElement)document.exitPointerLock();
 }
 function stand(){
   head=1.65;phase=bob=0;crouch=fast=false;stop();buttons();
   if(zoom)setZoom(false);
 }
 function visit(i){
   const p=Array.isArray(i)?i:stops[i];
   let [,a,b,dx,dz,angle,look]=p;
   if(p===stops[0]){
     const aspect=innerWidth/innerHeight;
     const k=clamp(.75/aspect,1,1.15);
     dx=-4.25*k;dz=5.15*k;angle=Math.atan2(dx,dz);look=-.084/k;
   }
   x=a+dx;z=b+dz;yaw=angle;pitch=Math.atan(Math.tan(look)+(data.height(a,b)-data.height(x,z))/Math.hypot(dx,dz));
   target=p===stops[0]?loop[0]:p;stand();menu.value=String(stops.indexOf(p));
   return {x,z,yaw,pitch};
 }
 stops.forEach(([title],i)=>menu.add(new Option(title,i)));
 menu.onchange=()=>{if(!game.active()){visit(+menu.value);sheet.close()}};
 visit(0);
 game=story(visit,stops,light,release,p=>{({x,z,yaw,pitch}=p);stand();target=game.underground()?['Bay entrance',.25,-15]:stops[0]},()=>props.drink(),data.height);
 function waypoints(){return waypointList(game.locations(),game.underground())}
 function face(p){
   if(!p)return;
   target=p;release();
   const d=distance(p,x,z);
   if(d>.1){
     yaw=Math.atan2(x-p[1],z-p[2]);
     const incline=game.underground()?0:data.height(p[1],p[2])-data.height(x,z);
     pitch=clamp(Math.atan2(incline-.44,d),-.44,.29);
     game.direction(yaw,pitch);
   }
   if(sheet.open)sheet.close();
 }
 document.addEventListener('field-bearing',e=>face(waypoints().find(p=>p[0]===e.detail)));
 function openSheet(part){
   if(folio.open)return;
   release();
   for(let name of ['learn','bearings','prefs'])$(name).hidden=part!==name;
   if(part==='bearings'){
     const root=$('targets');root.replaceChildren();
     for(const p of waypoints()){
       const b=document.createElement('button');
       const mark=game.marked().includes(p[0])?' ✓':'';
       b.textContent=p[0]+mark;
       const detail=document.createElement('span');
       detail.textContent=metres(distance(p,x,z))+' · '+(Math.round(bearing(p[1]-x,p[2]-z))%360)+'°';
       b.append(detail);b.onclick=()=>face(p);root.append(b);
     }
   }
   $('practice').hidden=game.underground()||Math.hypot(x,z)>125||!!game.stopped();
   if(!sheet.open)sheet.showModal();
   sheet.scrollTop=0;
 }
 $('guide').onclick=()=>openSheet('learn');
 $('options').onclick=()=>openSheet('prefs');
 $('compass').onclick=()=>openSheet('bearings');
 $('done').onclick=()=>sheet.close();
 $('practice').onclick=()=>face(loop[0]);
 $('reset').onclick=()=>{if(!game.active()){visit(0);sheet.close()}};
 for(const d of [sheet,folio])d.addEventListener('close',()=>{stop();light()});
 $('hide').onclick=()=>{release();if(sheet.open)sheet.close();$ui.classList.toggle('hidden')};
 $('restore').onclick=()=>{$ui.classList.remove('hidden');stop()};
 $('cruise').onclick=()=>{if(!game.stopped()){cruise=!cruise;buttons()}};
 $('low').onclick=()=>{crouch=!crouch;fast=false;buttons()};
 $('pace').onclick=()=>{fast=!fast;crouch=false;buttons()};
 $('sway').onclick=()=>{motion=!motion;buttons()};
 function setZoom(on){
   zoom=on;cam.zoom=on?2.65:1;cam.updateProjectionMatrix();csm?.updateFrustums();
   $('zoom').setAttribute('aria-pressed',String(on));$('zoom').textContent=on?'Wide':'Zoom';
   stamp='';
 }
 $('zoom').onclick=()=>setZoom(!zoom);
 function resize(){
   cam.aspect=innerWidth/innerHeight;
   cam.fov=cam.aspect<.63?76:cam.aspect<.85?68:61;
   cam.updateProjectionMatrix();csm?.updateFrustums();
   const pixels=movingLow?275000:[1080000,1940000,3750000][quality];
   renderer.setPixelRatio(Math.min(devicePixelRatio,movingLow ? .66 : [.89,1.32,2][quality],Math.sqrt(pixels/(innerWidth*innerHeight))));
   renderer.setSize(innerWidth,innerHeight);stamp='';
 }
 addEventListener('resize',resize);resize();
 $('quality').onclick=()=>{movingLow=false;if(auto){auto=false;quality=2}else if(quality===0){auto=true;quality=1}else quality--;$('quality').textContent=auto?'Auto quality':['Low','Medium','High'][quality];resize()};
 // Every interruption cancels movement, including a lifted thumb and a background tab.
 addEventListener('blur',stop);addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',stop);
 addEventListener('keydown',e=>{
   if(modal()||e.ctrlKey||e.metaKey||e.altKey)return;
   if(directions.includes(e.code)){e.preventDefault();if(cruise){cruise=false;buttons()}}
   if(e.repeat)return;
   const controls={KeyZ:'zoom',KeyH:'hide',KeyQ:'cruise',KeyC:'low',KeyB:'compass',KeyE:'action',KeyI:'canteen',KeyN:'journal',Slash:'guide'};
   if(controls[e.code]){e.preventDefault();$(controls[e.code])?.click();return}
   if(e.code==='Space'){e.preventDefault();const next=nearby();if(next)next[1]();else $('action').click();return}
   if(e.code==='KeyR'&&!game.active()){visit(0);return}
   if(e.code==='Escape'){stop();$ui.classList.remove('hidden')}
   keys.add(e.code);
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 const joy=$('joy');
 function moveStick(e){
   const r=joy.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,v=r.width*.31;
   stick=analogue(a/v,-b/v);
   $('knob').style.transform='translate('+stick[0]*v+'px,'+(-stick[1]*v)+'px)';
 }
 joy.onpointerdown=e=>{
   if(jid!=null||modal())return;
   e.preventDefault();jid=e.pointerId;joy.setPointerCapture(jid);if(cruise){cruise=false;buttons()}moveStick(e);
 };
 joy.onpointermove=e=>{if(e.pointerId===jid)moveStick(e)};
 joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(e.pointerId===jid)restStick()};
 canvas.ondblclick=()=>$ui.classList.remove('hidden');
 if(touch)document.body.classList.add('touch-controls');
 const turn=(dx,dy)=>{
   const sensitivity=touch?clamp(3.15/Math.max(innerWidth,innerHeight),.0029,.0058):.0031;
   yaw=(yaw-dx*sensitivity/cam.zoom)%(Math.PI*2);pitch=clamp(pitch-dy*sensitivity/cam.zoom,-1.51,1.51);game.direction(yaw,pitch);
 };
 canvas.onpointerdown=e=>{if(!drag&&!modal()){drag=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
 canvas.onpointermove=e=>{if(document.pointerLockElement===canvas||modal())return;if(drag&&drag[0]===e.pointerId){turn(e.clientX-drag[1],e.clientY-drag[2]);drag=[e.pointerId,e.clientX,e.clientY]}};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.[0]===e.pointerId)drag=null};
 $('lock').onclick=async()=>{sheet.close();try{await canvas.requestPointerLock()}catch{$('lock').textContent='Drag to look'}};
 document.onmousemove=e=>{if(document.pointerLockElement===canvas&&!modal())turn(e.movementX,e.movementY)};
 function nearby(){
   if(game.stopped())return null;
   if(game.underground()){
     const label=z>-7?'Ladder':x>1.7?'Maintenance bay':z<-98?'Folded jacket':z<-35?'Bottle run':'';
     return label?['Inspect · '+label,game.menu]:null;
   }
   const mark=localStop(x,z);
   if(mark)return ['Inspect '+mark[0].toLowerCase(),()=>game.inspectStop(mark)];
   if(!game.active())return null;
   if(game.unpacked()&&Math.hypot(x+1.97,z-2.63)<1.18)return ['Check water cans',()=>game.inspect('water')];
   if(Math.hypot(x+.96,z-1.61)<1.65)return ['Tune AM radio',()=>game.inspect('radio')];
   if(Math.hypot(x,z-2.12)<1.8)return ['Check the engine',()=>game.inspect('repair')];
   if(Math.hypot(x-stops[6][1],z-stops[6][2])<3.5)return ['Read the logbook',()=>game.inspect('book')];
   return null;
 }
 function nav(now){
   if(now-lastNav<75)return;
   lastNav=now;
   const v=navText(target,x,z,yaw);
   for(const [i,id] of ['degrees','destination','turn'].entries())if($(id).textContent!==v[i])$(id).textContent=v[i];
   const n=nearby(),el=$('nearby');
   el.hidden=!n;
   if(n&&el.textContent!==n[0])el.textContent=n[0];
   el.onclick=()=>nearby()?.[1]();
 }
 let last=performance.now(),shadowPose=null;
 // Leave the last full-quality frame visible under menus. A slow GPU needs
 // headroom for input even when the only movement is the wind in the scrub.
 function shadows(){
   if(!csm)return;
   let refresh=!movingLow||!shadowPose||
     Math.hypot(x-shadowPose.x,z-shadowPose.z)>1.6||
     Math.abs(yaw-shadowPose.yaw)+Math.abs(pitch-shadowPose.pitch)>.15||
     shadowPose.time!==$('time').value||shadowPose.zoom!==zoom;
   renderer.shadowMap.autoUpdate=!movingLow;
   if(refresh){
     csm.update();renderer.shadowMap.needsUpdate=true;
     shadowPose={x,z,yaw,pitch,time:$('time').value,zoom};
   }
 }
 let previousPose='';

 function frame(now){
   const delta=(now-last)/1000;last=now;
   if(document.hidden||modal()){stamp='';slowFrames=0;return}
   if(delta>.115)slowFrames++;else if(delta<.07)slowFrames=0;
   if(slowFrames>=2||delta>.68&&previousPose!==''&&draw!==-Infinity)congested=true;
   const dt=clamp(delta,0,.13),inside=game.underground();
   if(inside!==lastInside){lastInside=inside;target=inside?['Bay entrance',.25,-15]:game.locations().find(p=>p[0]==='The lid')||stops[0];stand()}
   const f=stick[1]+Number(cruise||keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
   const r=stick[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
   const [dx,dz]=stride(game.stopped()?0:dt,f,r,yaw,game.pace(),fast||keys.has('ShiftLeft')||keys.has('ShiftRight'),crouch,game.active());
   const oldX=x,oldZ=z;
   // Short substeps prevent fast walking through narrow gates at a low frame rate.
   const steps=Math.ceil(Math.hypot(dx,dz)/.14);
   const valid=(a,b)=>inside?below.valid(a,b):
      (Math.abs(a)>1.29||Math.abs(b)>2.48)&&!fieldBlocked(a,b)&&!sites.blocked(a,b)&&!props.collides(a,b);
   for(let i=0;i<steps;i++){
     const nx=clamp(x+dx/steps,-14990,14990),nz=clamp(z+dz/steps,-14990,14990);
     if(valid(nx,z))x=nx;
     if(valid(x,nz))z=nz;
   }
   const dist=Math.hypot(x-oldX,z-oldZ);
   if(dist>0)game.walked({x,z,yaw,pitch},{x:oldX,z:oldZ},inside?0:data.height(x,z)-data.height(oldX,oldZ),now);
   if(modal())return;
   if(cruise&&(game.stopped()||dt>0&&dist<Math.hypot(dx,dz)*.22||
     distance(target,x,z)<2.55&&distance(target,oldX,oldZ)>=2.55||
     !inside&&localStop(x,z)&&localStop(x,z)!==target&&!localStop(oldX,oldZ))){
     cruise=false;buttons();
   }
   nav(now);
   const level=crouch?1.03:1.65;
   head=motion?T.MathUtils.damp(head,level,13,dt):level;
   if(Math.abs(head-level)<.002)head=level;
   phase=(phase+dist*4.12)%(Math.PI*2);
   bob=motion?T.MathUtils.damp(bob,dist>0 ? .017:0,14,dt):0;
   if(bob<.0003)bob=0;
   const pose=[x,z,yaw,pitch,head,inside].join(',');
   if(pose!==previousPose&&previousPose!==''&&stamp!=='')lastMoving=now;
   previousPose=pose;
   const low=auto&&congested&&(dist>0||!!drag||now-lastMoving<480);
   if(low!==movingLow){movingLow=low;resize()}
   if(models?.dirty){models.dirty=false;stamp=''}
   const key=[pose,bob,quality,$('time').value,$('lamp').textContent].join(',');
   if(key===stamp&&(congested||now-draw<250)&&!props.animating(now)){
     // Sound events still need a clock even when the picture stays still.
     if(!inside&&now-(frame.heard||0)>185){frame.heard=now;sound(0,ground.height(x,z),sites.update(now*.001,x,z),+$('time').value)}
     return;
   }
   stamp=key;draw=now;
   props.update(x,z,game,now);models?.update(now*.001,x,z,inside);
   const world=inside?below.scene:scene;
   if(cam.parent!==world)world.add(cam);
   cam.position.set(x,(inside?0:ground.height(x,z))+head+Math.sin(phase*2)*bob,z);
   cam.rotation.set(pitch,yaw,Math.sin(phase)*bob*.25,'YXZ');cam.updateMatrixWorld();
   if(inside){
     below.update(x,z);sound(dist,0,100000,12);
   }else{
     outposts.visible=Math.hypot(x,z)<1100;
     update(now*.001,x,z,+$('time').value,quality);sound(dist,ground.height(x,z),sites.update(now*.001,x,z),+$('time').value);
     ground.update(x,z,quality);sky.position.copy(cam.position);night.move();
     if(skyU.time)skyU.time.value=now*.001;shadows();
   }
   renderer.render(world,cam);
   if(!f&&!r&&!drag){elapsed=frames=0;return}
   frames++;elapsed+=Math.min(.5,delta);
   if(elapsed>2){
     let fps=frames/elapsed;frames=elapsed=0;
     $('stats').textContent=(gpu?'WebGPU':'WebGL 2')+' · '+Math.round(fps)+' fps · '+(inside?'Below the playa':metres(Math.hypot(x,z))+' from Jeep');
     if(auto){
       if(fps>32&&movingLow)congested=false;
       const next=clamp(quality+(fps<(touch?28:43)?-1:fps>(touch?50:58)?1:0),0,2);
       if(next!==quality){quality=next;resize()}
     }
   }
 }
 $('stats').textContent=(gpu?'WebGPU':'WebGL 2')+' · Touch or drag to look';
 game.ready();frame(performance.now());$('loading').style.display='none';renderer.setAnimationLoop(frame);
}
const gl=new URLSearchParams(location.search).has('gl');
boot(!!navigator.gpu&&!gl).catch(e=>{
 console.error(e);if(navigator.gpu&&!gl){location.replace('?gl');return}
 $('loadingText').textContent='Could not load the landscape';
 $('err').textContent=e.message+' — Open the hosted game in a current WebGL 2 browser.';
});
