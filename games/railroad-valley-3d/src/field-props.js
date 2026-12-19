import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const mat=(color,roughness=.8,metalness=.1,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
function box(parent,m,x,y,z,w,h,d){const v=new T.Mesh(new T.BoxGeometry(w,h,d),m);v.position.set(x,y,z);parent.add(v);return v}
function cylinder(parent,m,x,y,z,r,h,axis='y',segments=16){const v=new T.Mesh(new T.CylinderGeometry(r,r,h,segments),m);v.position.set(x,y,z);if(axis==='z')v.rotation.x=Math.PI/2;if(axis==='x')v.rotation.z=Math.PI/2;parent.add(v);return v}
function concrete(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');const a=g.createImageData(512,512);
 let seed=212004;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  let i=(y*512+x)*4,b=142+10*Math.sin(x*.021+Math.cos(y*.015)*3)+6*Math.sin(y*.091)+r()*30;
  a.data.set([b,b*.97,b*.89,255],i)
 }
 g.putImageData(a,0,0);
 for(let i=0;i<900;i++){g.fillStyle=i%3?'#49473d12':'#ece8d21c';g.fillRect(r()*512,r()*512,r()*9+1,r()*32+1)}
 g.fillStyle='#413f3730';g.fillRect(0,0,512,3);g.fillRect(0,0,3,512);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
export function signalProps(scene,data,csm,cam){
 const steel=mat(0x757d7b,.51,.49),rust=mat(0x584139,.85,.4),dark=mat(0x303534,.8,.2),olive=mat(0x59674f,.6,.15),red=mat(0x75362a,.67,.25),rubber=mat(0x252625,.95,.05);
 const sites={};
 function group(id,x,z){const g=new T.Group();g.position.set(x,data.height(x,z),z);scene.add(g);sites[id]=g;return g}
 const lid=group('lid',-3543,1155);box(lid,rust,0,.035,0,1.1,.07,1.1);box(lid,steel,0,.086,0,.98,.05,.98);
 box(lid,dark,0,.117,.19,.24,.016,.16);box(lid,steel,0,.14,.19,.16,.06,.04);
 for(let s of [-1,1]){box(lid,steel,s*.32,.125,-.49,.16,.065,.14)}
 const sensor=group('sensor',-3543,3155);box(sensor,rust,0,.035,0,.68,.07,.49);box(sensor,steel,0,.12,0,.41,.19,.32);
 cylinder(sensor,rust,.16,.29,0,.014,.25);
 const well=group('well',6121,6130);cylinder(well,steel,0,.35,0,.25,.7);box(well,rust,0,.7,0,.53,.08,.55);
 cylinder(well,rust,.12,1.03,0,.022,.62);
 const tank=group('tank_e',7282,1674);cylinder(tank,rust,0,.17,0,1.05,.34);cylinder(tank,steel,.25,.37,0,.44,.13);box(tank,rust,.25,.47,0,.25,.05,.06);
 const truck=group('truck',-11528,-6067);truck.rotation.y=.4;
 box(truck,red,0,.78,0,1.88,.66,4.7);box(truck,red,0,1.09,-1.52,1.88,.35,1.45);
 box(truck,red,0,1.55,-.28,1.75,1.08,1.56);box(truck,steel,0,2.10,-.28,1.79,.08,1.60);
 const window=mat(0x405257,.2,.6);box(truck,window,0,1.65,-1.075,1.43,.58,.055);
 for(let s of [-1,1]){
  box(truck,window,s*.89,1.66,-.32,.05,.56,1.12);
  box(truck,red,s*.85,1.17,1.48,.19,.58,1.82);
  for(let z of [-1.5,1.5]){cylinder(truck,rubber,s*.97,.46,z,.45,.28,'x',28);cylinder(truck,steel,s*1.12,.46,z,.23,.028,'x')}
 }
 box(truck,rust,0,.77,2.4,1.96,.14,.18);box(truck,steel,0,.78,-2.41,1.96,.14,.18);
 box(truck,dark,0,1.03,-2.38,1.35,.31,.055);for(let s of [-1,1])box(truck,mat(0xbfbfb1,.3,.2),s*.78,1.13,-2.39,.29,.22,.055);
 function jug(g,x,y,z,m=olive){
  const shell=new T.Mesh(new RoundedBoxGeometry(.27,.42,.36,3,.033),m);shell.position.set(x,y+.22,z);g.add(shell);
  box(g,m,x,y+.45,z-.035,.145,.046,.085);
  for(const a of [-.05,.05])box(g,m,x+a,y+.482,z-.035,.027,.045,.074);
  box(g,m,x,y+.508,z-.035,.13,.025,.073);
  cylinder(g,steel,x-.065,y+.451,z+.106,.049,.047,'y',16);cylinder(g,dark,x-.065,y+.48,z+.106,.045,.027,'y',14);
  for(const side of [-1,1])for(const a of [-1,1]){
    const rib=box(g,m,x+side*.138,y+.22,z,.017,.368,.024);rib.rotation.x=a*.67
  }
  box(g,dark,x,y+.025,z,.24,.03,.325)
 }
 for(let i=0;i<4;i++)jug(truck,-.49+(i%2)*.46,1.15,.96+Math.floor(i/2)*.45);
 const kit=group('kit',-2.15,2.55);jug(kit,0,0,0);jug(kit,.365,0,.16);
 for(const g of Object.values(sites))g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;csm?.setupMaterial(o.material)}});
 // Soft contact at the foot of each can, also visible in deep shade.
 const shadow=document.createElement('canvas');shadow.width=shadow.height=64;
 const ctx=shadow.getContext('2d'),fade=ctx.createRadialGradient(32,32,1,32,32,32);
 fade.addColorStop(0,'#28190de3');fade.addColorStop(.49,'#311c10a1');fade.addColorStop(1,'#28180e00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const darken=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false});
 for(const [a,b] of [[0,0],[.365,.16]]){
  const pad=new T.Mesh(new T.PlaneGeometry(.61,.79),darken);
  pad.rotation.x=-Math.PI/2;pad.position.set(a,.019,b);kit.add(pad)
 }
 const drink=new T.Group();cam.add(drink);drink.position.set(.31,-.47,-.67);
 const bottle=mat(0x667a6e,.4,.08),cap=mat(0x333b37,.57,.2);
 cylinder(drink,bottle,0,0,0,.083,.25,'y',28);cylinder(drink,bottle,0,.15,0,.055,.05);cylinder(drink,cap,0,.19,0,.052,.045);
 box(drink,mat(0xc7b9a0,.92),0,-.03,.077,.105,.095,.005);drink.visible=false;
 let drinkStart=-Infinity;
 return {animating:now=>now-drinkStart<1400,drink(){drinkStart=performance.now()},update(x,z,game,now){
  for(const [id,g] of Object.entries(sites))g.visible=id==='kit'?((!game.active()||game.unpacked())&&Math.hypot(x,z)<100):game.unlocked(id)&&!game.underground()&&Math.hypot(x-g.position.x,z-g.position.z)<4500;
  let t=(now-drinkStart)/1300;drink.visible=t>=0&&t<1;if(drink.visible){let a=Math.sin(Math.PI*t);drink.position.set(.31-.16*a,-.47+.38*a,-.67+.13*a);drink.rotation.set(-a*.95,0,-a*.45)}
 },collides(x,z){if(sites.kit.visible&&Math.abs(x+1.97)<.52&&Math.abs(z-2.63)<.47)return true;const a=x-sites.truck.position.x,b=z-sites.truck.position.z;return sites.truck.visible&&Math.abs(a*Math.cos(.4)-b*Math.sin(.4))<1.34&&Math.abs(a*Math.sin(.4)+b*Math.cos(.4))<2.68}}
}
export function undergroundScene(){
 const scene=new T.Scene();scene.background=new T.Color(0x161e20);scene.fog=new T.FogExp2(0x161e20,.012);
 const cement=mat(0xada79b,.94,.02,{map:concrete()}),floor=mat(0x746f64,.91,.04,{map:concrete()}),steel=mat(0x777e78,.62,.43),dark=mat(0x313b3b,.77,.2),pipe=mat(0x66777a,.53,.49),light=mat(0xc9e4d9,.38,0,{emissive:0x9acdc5,emissiveIntensity:2}),canvas=mat(0x726f55,.98,.02);
 scene.add(new T.HemisphereLight(0xb3d1cc,0x675b4c,2.0));const sun=new T.DirectionalLight(0xdde7dc,1.2);sun.position.set(-2,4,3);scene.add(sun);
 const closeLight=new T.PointLight(0xcaf8e5,14,13,1.6);scene.add(closeLight);
 // A continuous 3.6m corridor, poured concrete and a six-metre maintenance bay.
 for(let z=-5;z>=-145;z-=10){
  box(scene,floor,0,-.11,z,3.65,.2,10);
  box(scene,cement,-1.9,1.6,z,.23,3.3,10);
  if(z!==-15)box(scene,cement,1.9,1.6,z,.23,3.3,10);
  box(scene,cement,0,3.16,z,3.65,.18,10);
  box(scene,steel,0,3.025,z,2.9,.085,.06);
  box(scene,dark,0,2.98,z,1.75,.075,.32);box(scene,light,0,2.91,z,1.58,.065,.19);
  box(scene,dark,-1.42,2.65,z,.34,.075,10);box(scene,pipe,-1.35,2.77,z,.09,.09,10);
  box(scene,pipe,-1.54,2.77,z,.065,.07,10);box(scene,steel,-1.77,2.38,z,.10,.38,.43);
 }
 box(scene,cement,0,1.6,.12,3.6,3.3,.20);
 box(scene,cement,1.9,1.6,-10.45,.23,3.3,.9);box(scene,cement,1.9,1.6,-19.55,.23,3.3,.9);
 box(scene,floor,5.25,-.11,-15,6.9,.2,8);box(scene,cement,5.25,3.16,-15,6.9,.18,8);
 box(scene,cement,8.55,1.6,-15,.22,3.3,8);box(scene,cement,5.25,1.6,-19.11,6.9,3.3,.22);box(scene,cement,5.25,1.6,-10.89,6.9,3.3,.22);
 box(scene,light,5.25,2.94,-15,1.8,.06,.23);
 // ladder, swept corridor, conduit and standpipe.
 for(let s of [-1,1])cylinder(scene,steel,s*.32,1.55,.03,.035,3.1);
 for(let y=.2;y<3;y+=.28)cylinder(scene,steel,0,y,.08,.025,.65,'x');
 cylinder(scene,pipe,7.7,1.06,-17.5,.055,2.12);cylinder(scene,steel,7.46,1.02,-17.5,.06,.49,'x');
 cylinder(scene,steel,7.22,.92,-17.5,.055,.21);cylinder(scene,dark,7.7,1.63,-17.5,.16,.07,'x');
 box(scene,dark,7.55,.005,-17.5,.49,.018,.44);
 for(let i=0;i<6;i++)box(scene,steel,7.55,.02,-17.68+i*.075,.47,.01,.016);
 // Desk, clipboard, calendar and a compact maintenance cart. No confirmed active robot.
 box(scene,steel,7.57,.79,-12.8,1.35,.085,.72);for(let x of [7.02,8.12])for(let z of [-13.06,-12.54])box(scene,dark,x,.39,z,.06,.78,.06);
 box(scene,mat(0xb9ad93,.94),7.55,.855,-12.8,.31,.023,.44);box(scene,dark,7.63,.89,-12.93,.12,.035,.06);
 box(scene,mat(0xaaa18c),8.39,2.02,-12.8,.03,.44,.38);
 box(scene,dark,6.65,.54,-13.65,.68,.17,.48);box(scene,steel,6.65,.76,-13.83,.64,.34,.09);
 cylinder(scene,dark,6.65,.29,-13.65,.055,.42);cylinder(scene,steel,6.65,.075,-13.65,.31,.08);
 const cart=new T.Group();scene.add(cart);cart.position.set(5,.26,-18);
 box(cart,steel,0,.2,0,.8,.14,1.1);box(cart,dark,0,.52,0,.62,.5,.7);
 for(let x of [-.36,.36])for(let z of [-.46,.46])cylinder(cart,dark,x,0,z,.17,.1,'x');
 box(cart,steel,0,.89,-.11,.45,.17,.3);box(cart,mat(0x2a4141,.3,.36),0,.91,.045,.30,.065,.025);
 // Closed roller door and the propped personnel door.
 for(let y=.2;y<2.75;y+=.15)box(scene,steel,5.5,y,-19,.0+2.5,.13,.095);
 box(scene,dark,3.12,1.1,-19.04,.88,2.2,.11);cylinder(scene,mat(0x8c332a),3.6,.31,-18.85,.09,.59);
 // Bottle bases form an artwork, not a cipher. The bands stop mid-course.
 const palette=[0x553b21,0x825429,0xc29b49,0x6c9d89,0x346e9b,0x165b9d,0x305791,0x708f73,0xa99f64];
 const ringGeo=new T.TorusGeometry(.043,.012,7,12);const centerGeo=new T.CylinderGeometry(.037,.037,.017,12).rotateZ(Math.PI/2);
 for(let row=0;row<9;row++){
  let n=row===8?472:500;
  const glass=mat(palette[row],.22,.25,{emissive:new T.Color(palette[row]),emissiveIntensity:.11});
  const rims=new T.InstancedMesh(ringGeo,glass,n),bases=new T.InstancedMesh(centerGeo,glass,n),o=new T.Object3D();
  for(let j=0;j<n;j++){let z=-40-j*.12;o.position.set(-1.754, .84+row*.128,z);o.rotation.set(0,Math.PI/2,0);o.updateMatrix();rims.setMatrixAt(j,o.matrix);o.rotation.set(0,0,0);o.position.x=-1.766;o.updateMatrix();bases.setMatrixAt(j,o.matrix)}
  scene.add(rims,bases)
 }
 // Folded jacket and notebook, at the end of the work.
 box(scene,canvas,-1.04,.09,-101,.56,.17,.39);box(scene,canvas,-1.18,.19,-100.96,.28,.095,.31);box(scene,dark,-.72,.08,-100.97,.25,.09,.16);
 box(scene,mat(0x9e8c64,.96),-.90,.22,-100.83,.24,.035,.16);
 return {scene,valid(x,z){return (x>-1.55&&x<1.55&&z<-.45&&z>-115)||(x>-1.55&&x<8.15&&z<-11.25&&z>-18.75)},update(x,z){closeLight.position.set(x,2.75,z-1)}}
}
