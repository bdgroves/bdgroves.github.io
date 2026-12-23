/* The Drive In: field-jeep.js builds one still Jeep with its hood up. This
   takes that same Jeep apart, so the wheels turn, the wheel steers and the
   hood shuts, and puts it back exactly as it was when you stop. */
import * as T from 'three';
import {fieldJeep} from './field-jeep.js?base=7';
const HINGE=[1.166,.939],OPEN=1.12,AXLES=[-1.24,1.28],R=.406,WHEEL=[.445,1.237,.386],RAKE=.49;
export function driveJeep(scene,csm){
 const stage=new T.Scene(),carLight=fieldJeep(stage,{height:()=>0},csm),src=stage.children[0];
 const car=new T.Group(),chassis=new T.Group(),hood=new T.Group(),steering=new T.Group(),stopped=new T.Group(),radio=new T.Group(),wheels=[];
 scene.add(car);car.add(chassis);chassis.add(hood,steering,stopped,radio);
 hood.position.set(0,HINGE[0],HINGE[1]);
 steering.position.set(...WHEEL);steering.rotation.x=RAKE;const spin=new T.Group();steering.add(spin);
 for(const z of AXLES)for(const s of [-1,1]){const steer=new T.Group(),roll=new T.Group();steer.position.set(s*.934,R,z);steer.add(roll);car.add(steer);wheels.push({s,z,steer,roll,front:z>0})}
 const co=Math.cos(OPEN),si=Math.sin(OPEN),ca=Math.cos(RAKE),sa=Math.sin(RAKE);
 // Hood-local coordinates: 0 at the hinge, z running forward along the panel.
 const flat=(y,z)=>{const a=y-HINGE[0],b=z-HINGE[1];return [a*co-b*si,a*si+b*co]};
 const inHood=(x,y,z)=>{if(Math.abs(x)>.76||y<1.12)return false;const [u,w]=flat(y,z);return Math.abs(u)<.1&&w>-.09&&w<1.26};
 const inRadio=(x,y,z)=>x>-1.2&&x<-.55&&y>1.066&&z>1.36&&z<1.9&&x<-.72;
 const which=(p,i)=>{
  const v=[0,3,6].map(k=>[p[i+k],p[i+k+1],p[i+k+2]]),all=f=>v.every(q=>f(...q)),any=f=>v.some(q=>f(...q));
  for(let w=0;w<4;w++){const {s,z}=wheels[w];if(all((x,y,q)=>x*s>.76&&Math.hypot(y-R,q-z)<.446))return w}
  if(all(inHood))return 'hood';
  if(any(inHood)&&any((x,y,z)=>Math.abs(x)>.55&&Math.abs(x)<.67&&y<1.2&&z>1.5))return 'stopped';
  if(all((x,y,z)=>{const a=x-WHEEL[0],b=y-WHEEL[1],c=z-WHEEL[2];return Math.abs(-b*sa+c*ca)<.03&&Math.hypot(a,b*ca+c*sa)<.215}))return 'spin';
  if(all(inRadio))return 'radio';
  if(all((x,y,z)=>Math.abs(x)<.735&&y>1&&z>1&&z<1.83)&&any((x,y)=>y>1.115))return 'stopped';
  return 'body';
 };
 const homes={hood,spin,stopped,radio,body:chassis,0:wheels[0].roll,1:wheels[1].roll,2:wheels[2].roll,3:wheels[3].roll};
 const parts={};
 for(const o of [...src.children]){
  if(!o.isMesh){radio.add(o);continue}                       // the dial glow
  if(o.material.isMeshBasicMaterial){car.add(o);continue}    // contact shade stays on the ground
  const g=o.geometry,p=g.attributes.position.array,lists={};
  for(let i=0;i<p.length;i+=9)(lists[which(p,i)]??=[]).push(i/3);
  for(const [k,list] of Object.entries(lists)){
   const n=new T.BufferGeometry();
   for(const [name,a] of Object.entries(g.attributes)){const s=a.itemSize,out=new a.array.constructor(list.length*3*s);list.forEach((f,j)=>out.set(a.array.subarray(f*s,(f+3)*s),j*3*s));n.setAttribute(name,new T.BufferAttribute(out,s,a.normalized))}
   if(k==='hood')n.translate(0,-HINGE[0],-HINGE[1]);
   else if(k==='spin')n.translate(-WHEEL[0],-WHEEL[1],-WHEEL[2]).rotateX(-RAKE);
   else if(k>=0){const w=wheels[k];n.translate(-w.s*.934,-R,-w.z)}
   const m=new T.Mesh(n,o.material);m.castShadow=o.castShadow;m.receiveShadow=true;homes[k].add(m);parts[k]=(parts[k]||0)+list.length;
  }
  g.dispose();
 }
 const body={y:0,vy:0,p:0,vp:0,r:0,vr:0};
 const api={car,chassis,wheels,parts,carLight,body,hoodAngle:0,
  // 0 is shut, 1 is up on its rods the way the walking game has it.
  setHood(t){api.hoodAngle=t;hood.rotation.x=OPEN*(1-t);const shut=1-t;hood.position.z=HINGE[1]-.02*shut;hood.scale.z=1-.075*shut;hood.position.y=HINGE[0]+.022*shut;stopped.visible=t>.18;},
  setRadio(on){radio.visible=on},
  steer(a){for(const w of wheels)if(w.front)w.steer.rotation.y=a;spin.rotation.z=a*-7.5},
  roll(d){for(const w of wheels)w.roll.rotation.x=(w.roll.rotation.x+d/R)%(Math.PI*2)},
  eye:new T.Vector3(.43,1.50,-.13)
 };
 // Something for the mirror to show: the road behind, and your dust on it.
 const c=document.createElement('canvas');c.width=256;c.height=72;const x=c.getContext('2d'),s=x.createLinearGradient(0,0,0,72);[[0,'#8fb0c4'],[.4,'#d9d6c8'],[.44,'#8d8078'],[.5,'#b09a80'],[1,'#a58d72']].forEach(([a,b])=>s.addColorStop(a,b));x.fillStyle=s;x.fillRect(0,0,256,72);x.fillStyle='#e3cda9';for(let i=0;i<60;i++){x.globalAlpha=.09;x.beginPath();x.arc(128+Math.sin(i*2.4)*i*.8,38-i*.18+Math.cos(i*7)*5,5+i*.27,0,7);x.fill()}x.globalAlpha=1;
 const mt=new T.CanvasTexture(c);mt.colorSpace=T.SRGBColorSpace;const mirror=new T.Mesh(new T.PlaneGeometry(.247,.063),new T.MeshBasicMaterial({map:mt,color:0xb9b4ab}));mirror.position.set(0,1.623,.599);mirror.rotation.y=Math.PI;chassis.add(mirror);
 api.setHood(0);api.setRadio(false);return api;
}
