/* Railroad Valley: The Drive In.
   Ely, then the two-track, then the breakdown. Hands over to stopped.html,
   which is the walking game, framed on exactly the shot this page ends on. */
import * as T from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {CSM} from 'three/addons/csm/CSM.js';
import {loadTerrainData,createTerrain} from './drive-terrain.js';
import {trail} from './field-trail.js?v=7';
import {scrub,stones,hardware,slab,props} from './drive-road.js';
import {driveJeep} from './drive-jeep.js';
import {dust} from './drive-dust.js';
import {driveSound} from './drive-sound.js?v=3';
import {START,GUARD,WASHBOARD,roadX,roadHeading,across,clockAt,newCar,step,assist,coastDue,coastPath,bump,clamp,ss} from './drive-line.js';
import {CAPTIONS,SIGNS,LAST,cardFor} from './drive-words.js';
const $=id=>document.getElementById(id),rad=Math.PI/180,damp=T.MathUtils.damp,lerp=T.MathUtils.lerp;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(touch)document.body.classList.add('touch');
const sound=driveSound(),wait=s=>new Promise(r=>setTimeout(r,s*1000));
const choice={kit:'country',who:'eventually',flyer:false,fault:['belt','fuel','hose','spark','tyre'][Math.floor(Math.random()*5)]};
{const q=new URLSearchParams(location.search).get('fault');if(['belt','fuel','hose','spark','tyre'].includes(q))choice.fault=q}

/* ---------- Ely ---------- */
const scene_=id=>{for(const s of document.querySelectorAll('.scene'))s.classList.toggle('on',s.id===id)};
let world=null;
// A trip already under way, here or in the older walking game.
try{const kept=k=>{const s=JSON.parse(localStorage.getItem(k));return s?.player&&!s.player.dead&&!s.player.saved?s.player:null},p=kept('railroad.valley.drivein.1');
 if(p){const m=Math.floor((p.clock%24)*60);$('resume').hidden=false;$('resume').lastElementChild.textContent='Day '+p.day+' · '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+' · '+p.water.toFixed(1)+' L left';$('go').textContent='Start again in Ely';$('go').nextElementSibling.textContent='Starting again replaces that trip once you are out there on foot.'}
 if(kept('railroad.valley.signal.field.1'))$('foot').textContent='Carry on your On Foot trip'}catch{}
const ely=new Promise(done=>{
 $('go').onclick=()=>{sound.unlock().then(()=>sound.hum(.8));scene_('s-board')};
 for(const p of document.querySelectorAll('.paper'))p.onclick=()=>{sound.paper();const up=p.classList.contains('up');document.querySelectorAll('.paper.up').forEach(o=>o.classList.remove('up'));if(!up)p.classList.add('up');$('say').textContent=p.dataset.say;if('flyer' in p.dataset)choice.flyer=true;$('coffee').textContent='Take the coffee and go'};
 $('coffee').onclick=()=>{sound.hum(.35);scene_('s-kit')};
 for(const b of document.querySelectorAll('[data-kit]'))b.onclick=()=>{choice.kit=b.dataset.kit;scene_('s-who')};
 for(const b of document.querySelectorAll('[data-who]'))b.onclick=()=>{choice.who=b.dataset.who;scene_('s-load');sound.hum(0);sound.unlock();done()};
});

function solar(minutes){ // the same sun as field-main.js
 const g=2*Math.PI/365*(241+(minutes/60-12)/24),{sin,cos}=Math;
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const d=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
 const h=((minutes+eq-4*115.745+420)/4-180)*rad,p=38.318*rad;
 return new T.Vector3(-cos(d)*sin(h),sin(p)*sin(d)+cos(p)*cos(d)*cos(h),sin(p)*cos(d)*cos(h)-cos(p)*sin(d)).applyAxisAngle(new T.Vector3(0,1,0),.778*rad);
}
function finePatch(data,x0,z0,n=128,size=1000){
 const g=new T.BufferGeometry(),P=new Float32Array((n+1)**2*3),N=new Float32Array((n+1)**2*3),U=new Float32Array((n+1)**2*2),I=new Uint32Array(n*n*6);let k=0;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const q=j*(n+1)+i,x=x0+i*size/n,z=z0+j*size/n,d=4;P.set([x,data.height(x,z),z],q*3);
  const a=(data.height(x+d,z)-data.height(x-d,z))/(2*d),b=(data.height(x,z+d)-data.height(x,z-d))/(2*d),l=Math.hypot(a,1,b);N.set([-a/l,1/l,-b/l],q*3);U.set([x/4,-z/4],q*2);
  if(i<n&&j<n){I.set([q,q+n+1,q+1,q+1,q+n+1,q+n+2],k);k+=6}}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();return g;
}
async function build(){
 const phone=touch&&Math.min(screen.width,screen.height)<700;
 const renderer=new T.WebGLRenderer({antialias:!phone,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(61,innerWidth/innerHeight,.068,72000);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;$('view').append(renderer.domElement);
 const sky=new Sky(),U=sky.material.uniforms;sky.scale.setScalar(20000);sky.material.fog=false;scene.add(sky);
 U.cloudCoverage.value=.425;U.cloudScale.value=.00041;U.cloudDensity.value=.82;U.turbidity.value=2.55;U.rayleigh.value=2.6;U.mieCoefficient.value=.004;
 const csm=new CSM({camera:cam,parent:scene,cascades:2,maxFar:phone?64:86,shadowMapSize:phone?1024:2048,shadowBias:-.000025,lightMargin:60,lightFar:260});csm.lights.forEach(l=>l.shadow.normalBias=.012);
 const fill=new T.HemisphereLight(0xc0d9ff,0xc3a78a,1.25);scene.add(fill);scene.fog=new T.FogExp2(0xc4d2dd,.000035);
 const say=(p,t)=>{$('progress').style.width=p+'%';$('loadText').textContent=t};
 const data=await loadTerrainData(p=>say(6+58*p,'Bringing in the valley'));
 const ground=await createTerrain(scene,data,false,csm);
 for(const m of ground.group.children.slice(0,64)){m.geometry.computeBoundingBox();const {min}=m.geometry.boundingBox,x=Math.round(min.x/1000)*1000,z=Math.round(min.z/1000)*1000;if(x>=-1000&&x<=0&&z>=-3000&&z<=0)m.geometry=finePatch(data,x,z)}
 say(70,'Laying out the two-track');await wait(0);
 const plants=await scrub(scene,data,csm,!phone),pebbles=stones(scene,data,csm);
 say(80,'Standing the poles back up');await wait(0);
 hardware(scene,data,csm);trail(scene,data,csm);slab(scene,data,csm);const people=await props(scene,data,csm).catch(e=>console.warn(e));
 say(88,'Loading the Jeep');await wait(0);
 const jeep=driveJeep(scene,csm),air=dust(scene,phone?260:460);air.devil.home.set(roadX(-1180)-330,data.height(-330,-1180),-1000);
 let sunV=solar(412);
 function light(m){
  const v=sunV=solar(m),e=Math.asin(v.y)/rad,day=clamp((e+5)/28,0,1),gold=1-day;
  U.sunPosition.value.copy(v);fill.intensity=.22+day*1.06+gold*.62;renderer.toneMappingExposure=.91+.18*(1-day)+.62*Math.max(0,gold-.2);
  fill.color.set(0xc0d9ff);fill.groundColor.set(0xc3a78a).lerp(new T.Color(0xe09a68),gold*.7);scene.fog.color.set(0xe6b493).lerp(new T.Color(0xb7c6d8),day);scene.fog.density=.000042+gold*.000011;
  csm.lightDirection.copy(v).negate();const i=clamp((e+1)/6,0,1)*(2.45+day*.57)*(1+gold*.85);
  for(const l of csm.lights){l.intensity=i;l.color.set(0xff9d54).lerp(new T.Color(0xfff1dd),day)}
  jeep.carLight(day,1530,100);
  air.shared.sunDir.value.copy(v);air.shared.sunCol.value.set(0xff9d54).lerp(new T.Color(0xfff1dd),day).multiplyScalar(.34+.3*day);air.shared.skyCol.value.set(0xc0d9ff).multiplyScalar(.12+.26*day);
  air.devil.set(ss(560,600,m)*(1-ss(760,840,m)));
 }
 return {renderer,scene,cam,csm,sky,U,data,ground,plants,pebbles,jeep,air,light,phone,say,people};
}

/* ---------- the drive ---------- */
function drive(w){
 const {renderer,scene,cam,csm,sky,U,data,jeep,air,light,phone}=w,canvas=renderer.domElement,H=data.height;
 let c=newCar(),mode='wait',t=0,cab=false,cruise=false,quality=phone?0:touch?1:1,minutes=412,seen=new Set(),coast=null,coastT=0,rest=0,offTime=0,engine=1,gasNow=0,shock=0,ended=false,replay=null;
 const keys=new Set(),hold={gas:0,brake:0,steer:0},look={yaw:0,pitch:0,at:-9,id:null,x:0,y:0},steerPad={id:null,x:0};
 const cp=new T.Vector3(),ct=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),M=new T.Matrix4(),up=new T.Vector3(0,1,0);let lean=-.24,camYaw=c.h,camInit=false,shake=0,out=null;
 function resize(){
  cam.aspect=innerWidth/innerHeight;const px=[1080000,1940000,3750000][quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio,[.95,1.4,2][quality],Math.sqrt(px/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight);fov(0);
 }
 const baseFov=()=>cam.aspect<.63?76:cam.aspect<.85?68:61;let fovNow=0;
 function fov(extra){const f=baseFov()+extra;if(Math.abs(f-fovNow)>.05||cam.userData.a!==cam.aspect){fovNow=f;cam.userData.a=cam.aspect;cam.fov=f;cam.updateProjectionMatrix();csm.updateFrustums()}}
 addEventListener('resize',resize);resize();
 /* captions */
 let capTimer=0;
 function caption(text,s=4.6){$('cap').textContent=text;$('cap').classList.add('on');capTimer=s}
 /* controls */
 const pedal=(id,k)=>{const b=$(id),set=v=>{hold[k]=v;b.classList.toggle('down',!!v)};
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(1);if(k==='brake')setCruise(false)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(0);b.oncontextmenu=e=>e.preventDefault()};
 pedal('gas','gas');pedal('brake','brake');
 const pad=$('wheel');
 pad.onpointerdown=e=>{if(steerPad.id!=null)return;e.preventDefault();steerPad.id=e.pointerId;steerPad.x=e.clientX-hold.steer*60;pad.setPointerCapture(e.pointerId)};
 pad.onpointermove=e=>{if(e.pointerId===steerPad.id){const r=pad.offsetWidth*.52,v=clamp((e.clientX-steerPad.x)/r,-1,1);hold.steer=Math.sign(v)*Math.abs(v)**1.25}};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===steerPad.id){steerPad.id=null;hold.steer=0}};
 function setCruise(v){cruise=v;$('cruise').setAttribute('aria-pressed',String(v));$('cruise').textContent=v?'Cruise on':'Cruise'}
 $('cruise').onclick=()=>setCruise(!cruise);
 function setCab(v){cab=v;camInit=false;look.yaw=look.pitch=0;$('viewBtn').textContent=v?'Chase view':'Cab view'}
 $('viewBtn').onclick=()=>setCab(!cab);
 $('soundBtn').onclick=()=>{sound.unlock();$('soundBtn').textContent=sound.toggle()?'Sound on':'Sound off'};
 $('skip').onclick=()=>leave(true);$('back').onclick=()=>putBack();
 canvas.onpointerdown=e=>{if(look.id==null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;canvas.setPointerCapture(e.pointerId)}};
 canvas.onpointermove=e=>{if(e.pointerId!==look.id)return;const k=3.4/Math.max(innerWidth,innerHeight);look.yaw=clamp(look.yaw-(e.clientX-look.x)*k,-2.9,2.9);look.pitch=clamp(look.pitch-(e.clientY-look.y)*k*.7,-.5,.55);look.x=e.clientX;look.y=e.clientY;look.at=t};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===look.id){look.id=null;look.at=t}};
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^Arrow|Space/.test(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;$('keys').classList.add('off');
  if(e.code==='KeyC')setCab(!cab);if(e.code==='KeyQ')setCruise(!cruise);if(e.code==='KeyM')$('soundBtn').click();if((e.code==='Enter'||e.code==='KeyE')&&!$('out').hidden)$('out').click()});
 addEventListener('keyup',e=>keys.delete(e.code));
 const letGo=()=>{keys.clear();hold.gas=hold.brake=hold.steer=0;steerPad.id=look.id=null;$('gas').classList.remove('down');$('brake').classList.remove('down')};
 addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{letGo();if(document.hidden)sound.ctx?.suspend();else if(sound.ctx)sound.ctx.resume();last=performance.now()});
 async function putBack(){if(mode!=='drive')return;mode='cut';$('fade').classList.add('on');await wait(.75);const z=clamp(c.z,START,-150);Object.assign(c,newCar(z));$('back').hidden=true;offTime=0;camInit=false;mode='drive';$('fade').classList.remove('on')}
 function input(){
  const on=(...k)=>k.some(x=>keys.has(x));let gas=hold.gas,brake=hold.brake,steer=hold.steer;
  if(on('KeyW','ArrowUp'))gas=1;if(on('KeyS','ArrowDown','Space'))brake=1;steer+=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft');
  const g=navigator.getGamepads?.()?.[0];if(g){if(Math.abs(g.axes[0])>.12)steer+=g.axes[0];gas=Math.max(gas,g.buttons[7]?.value||0,g.buttons[0]?.pressed?1:0);brake=Math.max(brake,g.buttons[6]?.value||0,g.buttons[1]?.pressed?1:0)}
  steer=clamp(steer,-1,1);const free=Math.abs(steer)<.04&&steerPad.id==null;
  if(brake>0&&cruise)setCruise(false);
  if(cruise){gas=Math.max(gas,.94);if(free)steer=assist(c)}
  else if(free&&c.v>1&&c.off<7)steer=assist(c,.38);   // a light hand on the wheel, never a rail
  return {gas,brake,steer};
 }
 /* what goes wrong, and what it looks like before it does */
 let stutter=0,squeal=0,steam=0,flat=0,spare=false;
 function trouble(dt){
  const f=choice.fault,z=c.z;stutter=Math.max(0,stutter-dt);squeal=0;
  if(f==='belt'&&z>-1240)squeal=Math.sin(t*1.3)+Math.sin(t*3.1)*.6>.75-1.1*ss(-1240,-300,z)?.5+.5*ss(-900,-250,z):0;
  if(f==='fuel')for(const [k,at,len] of [['f1',-690,.4],['f2',-455,.55],['f3',-330,.5]])if(z>at&&!seen.has(k)){seen.add(k);stutter=len}
  if(f==='hose')steam=ss(-560,-250,z);
  if(f==='tyre'&&z>-315&&!spare){spare=true;tyreStop()}
  for(const [k,[at,text]] of Object.entries(SIGNS[f]||{}))if(z>at&&!seen.has(f+k)){seen.add(f+k);caption(text)}
 }
 async function tyreStop(){
  sound.bang();shake=1;flat=1;mode='cut';$('hud').classList.add('off');const v=c.v;
  for(let i=0;i<34;i++){await wait(.04);c.v=v*(1-i/34)}
  $('fadeText').textContent='A rock opens a sidewall. You put the spare on, and now you do not have a spare.';$('fade').classList.add('on');await wait(4.4);
  Object.assign(c,newCar(Math.min(c.z,-262)));flat=0;camInit=false;mode='drive';$('hud').classList.remove('off');$('fade').classList.remove('on');await wait(.8);$('fadeText').textContent='';
 }
 function die(){
  mode='coast';coast=coastPath(c);coastT=0;setCruise(false);const f=choice.fault;
  if(f==='belt'){sound.slap();shake=.5}if(f==='tyre'){sound.bang();shake=.9;flat=1}
  engine=f==='tyre'?.55:0;caption(LAST[f],5);$('back').hidden=true;$('pedals').style.opacity=$('wheel').style.opacity=.25;$('cruise').hidden=true;
  $('pedals').style.transition=$('wheel').style.transition='opacity 1.2s';$('skip').hidden=true;
 }
 /* one tick of the world */
 const wheelH=[0,0,0,0],vy=[0,0,0,0];let spawn=0,prevGuard=c.z,washed=0;
 function tick(dt){
  t+=dt;let gas=0,brake=0;
  if(mode==='drive'){
   const i=input();gas=i.gas;brake=i.brake;if(stutter>0){gas=0;c.v-=Math.min(c.v,1.6*dt)}
   for(let k=0,n=Math.max(1,Math.ceil(dt/.0085));k<n;k++)step(c,dt/n,{gas,brake,steer:i.steer});
   trouble(dt);
   if(c.z<START-20&&c.h>1.6)c.v*=.97;
   offTime=c.off>9?offTime+dt:0;if(c.z>-70&&c.off>12||c.z>-20||c.off>170)putBack();else $('back').hidden=!(offTime>3);
   if(coastDue(c)&&c.off<30)die();
   minutes=Math.max(minutes,clockAt(c.z));
  }else if(mode==='coast'||mode==='rest'||mode==='out'){
   if(mode==='coast'){coastT+=dt;const p=coast.at(coastT),d=Math.hypot(p.x-c.x,p.z-c.z);c.yaw=(p.h-c.h)/Math.max(dt,1e-3);c.x=p.x;c.z=p.z;c.h=p.h;c.v=p.v;c.dist+=d;c.steer=damp(c.steer,-c.yaw*2,4,dt);c.slip=damp(c.slip,0,5,dt);c.off=0;
    c.ax=damp(c.ax,p.v>.4?-1.4:0,3,dt);if(coastT>=coast.time){mode='rest';rest=0;c.x=c.z=c.h=c.v=0;c.steer=0;parked()}}
   minutes=damp(minutes,870,1.2,dt);if(870-minutes<.1)minutes=870;c.steer=damp(c.steer,0,2,dt);
  }
  const v=Math.abs(c.v);gasNow=gas;
  for(const [z,text] of CAPTIONS[choice.kit])if(mode==='drive'&&c.z>z&&!seen.has(z)){seen.add(z);if(c.z<z+90)caption(text)}
  if(mode==='coast'&&c.z>-74&&!seen.has('slab')){seen.add('slab');caption('Off the left-hand rut, something lying too flat.',4.4)}
  if(capTimer>0&&(capTimer-=dt)<=0)$('cap').classList.remove('on');
  /* suspension: each wheel finds the ground, the body follows on springs */
  const sh=Math.sin(c.h),ch=Math.cos(c.h),at=(s,z)=>[c.x+ch*s+sh*z,c.z-sh*s+ch*z],hs=[];
  for(let i=0;i<4;i++){const w=jeep.wheels[i],[x,z]=at(w.s*.934,w.z);let h=H(x,z)+bump(x,z,c.rough)*ss(.2,3,v)*(calm?.4:1);
   const g=(z-GUARD)*Math.cos(roadHeading(GUARD))+(x-roadX(GUARD))*Math.sin(roadHeading(GUARD));if(Math.abs(g)<1.05&&c.off<2.4)h+=.026*Math.max(0,Math.cos((g+.96)*26.18))-.008;
   hs[i]=h}
  const mid=(hs[0]+hs[1]+hs[2]+hs[3])/4,base=H(c.x,c.z)+.01,pitch=Math.atan2((hs[0]+hs[1]-hs[2]-hs[3])/2,2.52),roll=Math.atan2((hs[1]+hs[3]-hs[0]-hs[2])/2,1.868),B=jeep.body;
  const n=Math.max(1,Math.ceil(dt/.008)),d=dt/n,latA=clamp(c.yaw*c.v,-6,6);
  for(let k=0;k<n;k++){
   const ay=(mid-base-B.y)*230-B.vy*17,ap=(pitch-c.ax*.0135-B.p)*150-B.vp*14,ar=(roll+latA*.0125-B.r)*150-B.vr*13;
   B.vy+=ay*d;B.y+=B.vy*d;B.vp+=ap*d;B.p+=B.vp*d;B.vr+=ar*d;B.r+=B.vr*d;shock=Math.max(shock*Math.exp(-d*9),Math.abs(ay)*.011);
  }
  jeep.car.position.set(c.x,base,c.z);jeep.car.rotation.y=c.h;jeep.chassis.position.y=B.y;jeep.chassis.rotation.set(B.p,0,B.r);
  for(let i=0;i<4;i++)jeep.wheels[i].steer.position.y=.406+clamp(hs[i]-base,-.09,.12);
  if(flat)jeep.wheels[0].steer.position.y-=.05,jeep.chassis.rotation.z-=.022;
  jeep.steer(-c.steer*(.075+.5/(1+(v/5.2)**2)));jeep.roll(c.v*dt);
  pad.firstElementChild.style.transform='rotate('+(c.steer*118).toFixed(1)+'deg)';
  if(engine>0&&mode!=='rest'&&mode!=='out'){const j=.0011*(1-ss(0,9,v));jeep.chassis.position.y+=Math.sin(t*71)*j;jeep.chassis.rotation.z+=Math.sin(t*67)*j*.8}
  /* what the suspension says about it: the odd rut, washboard, and the cattle guard under each axle */
  if(v>2&&(mode==='drive'||mode==='coast')){
   const board=ss(WASHBOARD[0],WASHBOARD[0]+20,c.z)*(1-ss(WASHBOARD[1]-20,WASHBOARD[1],c.z)),go=ss(2,12,v);
   if(Math.random()<dt*go*(.75+8.5*board+5*c.rough)&&t-(tick.hit||0)>.075){tick.hit=t;const k=(.16+.32*Math.random()+.14*board+.3*c.rough)*go;sound.thump(k);shake=Math.max(shake,k*.3)}
   const [fx,fz]=at(0,1.28),g=(fz-GUARD)*Math.cos(roadHeading(GUARD))+(fx-roadX(GUARD))*Math.sin(roadHeading(GUARD));
   if(tick.g<-.96&&g>=-.96&&c.off<2.4){sound.guard(v);shake=Math.max(shake,.45)}tick.g=g;
  }
  /* dust off the back wheels, and the part that catches you up when you stop */
  if(v>1.2){spawn+=dt*v*(phone?2.4:3.9)*(1+.4*c.rough);while(spawn>1){spawn--;const s=Math.random()<.5?-1:1,[x,z]=at(s*(.93+Math.random()*.14),-1.4-Math.random()*.7),k=ss(1,14,v);
    air.puff(t-Math.random()*dt,[x,H(x,z)+.05,z],[sh*c.v*.24+(Math.random()-.5)*1.5+ch*s*.5,.35+Math.random()*1.1*k,ch*c.v*.24+(Math.random()-.5)*1.5-sh*s*.5],2.2+Math.random()*3.8,.35+.3*Math.random(),2.2+Math.random()*3.6*k+c.rough,[.80,.66,.50],(.13+.23*k)*(.7+.5*Math.random()))}}
  if(mode==='coast'&&c.v<5||mode==='rest'&&rest<2.4){tick.w=(tick.w||0)+dt*(phone?12:22);while(tick.w>1){tick.w--;const a=(Math.random()-.5)*7,b=-5-Math.random()*8;const [x,z]=at(a,b);air.puff(t,[x,H(x,z)+.2,z],[(Math.random()-.5),.3+Math.random()*.4,2.6+Math.random()*2.6],3.4+Math.random()*3,1.6,5.5+Math.random()*3,[.82,.70,.55],.15)}}
  const hot=choice.fault==='hose'?Math.max(steam,mode==='coast'||mode==='rest'||mode==='out'?1:0)*(out?1-.95*ss(1.2,5.6,out.t):1):0;
  if(hot>.02){tick.s=(tick.s||0)+dt*(phone?5+22*hot:8+48*hot);while(tick.s>1){tick.s--;const [x,z]=at((Math.random()-.5)*1.1,1.5+Math.random()*.5);air.puff(t,[x,base+1.15,z],[sh*c.v*.72+(Math.random()-.5)*.7,1+Math.random(),ch*c.v*.72+(Math.random()-.5)*.7],.7+Math.random()*1.3,.2,1.3+1.5*hot,[1.9,1.95,2],.15+.34*hot)}}
  sound.update(dt,{v:c.v,gas:gasNow,engine:stutter>0?.12:mode==='rest'||mode==='out'?0:mode==='wait'?ss(.75,1.15,t):engine,rough:c.rough,squeal,steam:hot,radio:mode==='wait'?0:clamp(1-(c.z+2560)/900,0,1)*ss(-2950,-2925,c.z),stopped:mode==='rest'||mode==='out'});
  if(mode==='rest')rest+=dt;if(out)out.t+=dt;
 }
 function parked(){
  engine=0;letGo();$('hud').classList.add('off');document.body.classList.add('cine');
  setTimeout(()=>caption('The key is still turned. The radio is still on.',6),2400);
  setTimeout(()=>{$('out').hidden=false;$('out').focus({preventScroll:true})},4800);
 }
 $('out').onclick=()=>{
  $('out').hidden=true;$('cap').classList.remove('on');sound.door();
  if(cab)setCab(false);out={t:0,a0:Math.atan2(cam.position.x,cam.position.z),r0:0,creaked:false,swap:cam.position.length()<3};if(out.swap){out.a0=-Math.PI+.35}out.r0=out.swap?6.4:Math.hypot(cam.position.x,cam.position.z);out.y0=out.swap?2.2:cam.position.y-H(cam.position.x,cam.position.z);out.look=ct.clone();if(out.a0>0)out.a0-=Math.PI*2;mode='out';
 };
 /* the shot the walking game opens on */
 function lastShot(){
  const k=clamp(.75/cam.aspect,1,1.15),x=-4.25*k,z=5.15*k,yaw=Math.atan2(x,z),pitch=Math.atan(Math.tan(-.084/k)+(H(0,0)-H(x,z))/Math.hypot(x,z));
  return {p:new T.Vector3(x,H(x,z)+1.65,z),q:new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')),a:Math.atan2(x,z),r:Math.hypot(x,z)};
 }
 function camera(dt){
  const v=Math.abs(c.v),narrow=cam.aspect<.85;shake=Math.max(0,shake-dt*2.6);
  if(look.id==null&&t-look.at>1.6&&(v>1||mode!=='drive')){look.yaw=damp(look.yaw,0,2.4,dt);look.pitch=damp(look.pitch,0,2.4,dt)}
  if(mode==='out'){
   const L=lastShot(),k=calm?1:clamp(out.t/6.2,0,1),e=k*k*(3-2*k),a=lerp(out.a0,L.a,e),r=lerp(out.r0,L.r,e);
   cp.set(Math.sin(a)*r,0,Math.cos(a)*r);cp.y=H(cp.x,cp.z)+lerp(out.y0,1.65,e);ct.lerpVectors(out.look,new T.Vector3(0,H(0,0)+1,0),Math.min(1,e*2.4));
   M.lookAt(cp,ct,up);q0.setFromRotationMatrix(M);q0.slerp(L.q,ss(.55,1,k));cam.position.copy(cp);cam.quaternion.copy(q0);fov(0);
   const lift=ss(3.6,4.9,out.t);if(lift>0&&!out.creaked){out.creaked=true;sound.creak()}
   jeep.setHood(lift*(1+.03*Math.sin(Math.min(1,lift)*9)*(1-lift)));if(out.t>4.6)jeep.setRadio(true);
   if(out.t>8.1&&!ended)leave(false);return;
  }
  if(cab){
   const s=jeep.eye;cam.position.copy(s).add(new T.Vector3(0,(Math.random()-.5)*shake*.012,0)).applyMatrix4(jeep.chassis.matrixWorld);
   const b=calm?0:.55;q0.setFromEuler(new T.Euler(-.055+look.pitch*.8-jeep.body.p*b,Math.PI+look.yaw+c.steer*-.10,-jeep.body.r*b,'YXZ'));cam.quaternion.setFromRotationMatrix(jeep.car.matrixWorld).multiply(q0);
   ct.copy(cam.position);fov(narrow?0:3);return;
  }
  const want=c.h-c.slip*.9;let dy=want-camYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));camYaw=camInit?camYaw+dy*(1-Math.exp(-dt*(2.6+v*.06))):want;
  if(mode==='wait'&&!calm){const k=clamp(t/6.4,0,1);look.yaw=-2.55*(1-k*k*(3-2*k));look.pitch=.13*(1-k)}
  const side=mode==='drive'||mode==='wait'?-.24*(1-Math.min(1,Math.abs(look.yaw)*1.4)):0;lean=damp(lean,side,1.6,dt);const a=camYaw+look.yaw+lean,dist=(narrow?7.9:6.3)+v*.075+(mode==='coast'||mode==='rest'?-.5:0),hgt=(narrow?2.75:2.12)+v*.012,p=clamp(look.pitch,-.45,.5);
  const ax=c.x-Math.sin(a)*dist*Math.cos(p),az=c.z-Math.cos(a)*dist*Math.cos(p);
  cp.set(ax,Math.max(H(ax,az)+.35,H(c.x,c.z)+hgt-Math.sin(p)*dist),az);const f=3.6*Math.cos(look.yaw);
  ct.set(c.x+Math.sin(a)*f+Math.cos(a)*lean*-1.5,H(c.x,c.z)+1.22,c.z+Math.cos(a)*f-Math.sin(a)*lean*-1.5);
  if(!calm&&v>1){const j=shake*.03+.0035*ss(5,17,v)*(1+c.rough*2);cp.x+=Math.sin(t*37)*j;cp.y+=Math.sin(t*43+1)*j;ct.y+=Math.sin(t*31+2)*j*.6}
  camInit=true;M.lookAt(cp,ct,up);cam.position.copy(cp);cam.quaternion.setFromRotationMatrix(M);cam.rotateZ(clamp(-c.yaw*.018*v*.12,-.02,.02));fov(calm?0:7*ss(3,17,v));
 }
 let lit=-1;
 function render(){
  if(Math.abs(minutes-lit)>.02){lit=minutes;light(minutes);const m=Math.floor(minutes+.001),s=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');if($('clock').firstChild.textContent!==s)$('clock').firstChild.textContent=s}
  const mph=String(Math.round(Math.abs(c.v)*2.237));if($('speed').firstChild.textContent!==mph)$('speed').firstChild.textContent=mph;
  scene.updateMatrixWorld();
 }
 function draw(dt){
  render();camera(dt);cam.updateMatrixWorld();air.update(t);w.plants.update(t,c.x,c.z,minutes);w.pebbles(c.z);sky.position.copy(cam.position);if(U.time)U.time.value=t;
  csm.update();renderer.render(scene,cam);
 }
 let last=performance.now(),fps=60,settle=0;
 function frame(now){
  const d=(now-last)/1000;last=now;if(document.hidden)return;const dt=clamp(d,0,.05);tick(dt);draw(dt);
  if(d>0&&d<1&&mode!=='wait'){fps=lerp(fps,1/d,.04);settle+=d;if(settle>3.2){settle=0;const q=clamp(quality+(fps<40?-1:fps>55&&!phone?1:0),0,frame.cap??2);if(q<quality)frame.cap=q;if(q!==quality){quality=q;resize()}}}
 }
 async function leave(skipped){
  if(ended)return;ended=true;letGo();$('fadeText').textContent=cardFor(choice,skipped);$('fade').classList.add('on');$('cap').classList.remove('on');$('hud').classList.add('off');
  await wait(skipped?2.2:3);const q=new URLSearchParams({gl:'',kit:choice.kit,who:choice.who,fault:choice.fault});if(choice.flyer)q.set('flyer','1');
  sound.ctx?.close();renderer.setAnimationLoop(null);location.href='./stopped.html?'+q;
 }
 async function begin(){
  tick(.001);draw(0);await renderer.compileAsync?.(scene,cam);
  renderer.setAnimationLoop(frame);$('hud').hidden=false;$('hud').classList.add('off');$('ely').classList.add('gone');document.body.classList.remove('ely');document.body.classList.add('cine');
  sound.crank();$('title').classList.add('on');await wait(calm?3:6.3);look.yaw=look.pitch=0;$('title').classList.remove('on');document.body.classList.remove('cine');mode='drive';$('hud').classList.remove('off');
  await wait(.5);$('ely').remove();if(touch&&!seen.has(CAPTIONS[choice.kit][0][0]))caption('Hold Gas. Drag the wheel to steer, or tap Cruise and look around.',6);setTimeout(()=>$('keys').classList.add('off'),9000);
 }
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 // For the test script: step the clock by hand and draw only the frames it wants.
 return window.RVD={begin,tick,draw,car:c,choice,seen,get mode(){return mode},set mode(v){mode=v},get minutes(){return minutes},set minutes(v){minutes=v},setCab,setCruise,die,jeep,w,cam,look,quality(q){quality=q;resize()},halt(){renderer.setAnimationLoop(null)},place(z,v=0){Object.assign(c,newCar(z));c.v=v;camInit=false;minutes=clockAt(z)},get out(){return out},get coast(){return coast}};
}
Promise.all([build().then(w=>world=w),ely]).then(async([w])=>{w.say(96,'Turning the key');await wait(.05);const d=drive(w);await d.begin()}).catch(e=>{console.error(e);scene_('s-load');$('loadText').textContent='The valley did not load.';$('err').textContent=e.message+'. Try the page again, or play the walking version.'});
window.RVBuild=()=>world&&drive(world);
