/* On Foot 8: the Blender models from the 3D view in Nine Litres, standing in
   the walking build. Everything they replace is still here underneath, only
   hidden, so field.html is exactly the game it was. Collision and the places
   you can press a button are the ones the older shapes set up.
   The outdoor textures hold colour and soft shade only; the sun, the shadows
   and the flashlight are this page's own. Below the lid the light is baked. */
import * as T from 'three';
import {geometries,assetURL} from '../../3d/mesh.js';
const D=Math.PI/180;
export async function models({scene,data,csm,below,touch}){
 const files={},texs={},far=[],spin=[];
 const file=f=>files[f]??=geometries(T,'rv-'+f);
 const tex=n=>texs[n]??=new T.TextureLoader().loadAsync(assetURL('rv_'+n+'.webp')).then(t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=touch?4:8;return t});
 const at=(x,z)=>scene.children.find(o=>o.isGroup&&Math.abs(o.position.x-x)<.5&&Math.abs(o.position.z-z)<.5);
 async function piece(f,name,o={}){
  const [G,map]=await Promise.all([file(f),tex(o.map||name)]);
  const m=new T.MeshStandardMaterial({map,roughness:o.rough??.86,metalness:o.metal??0,side:T.DoubleSide,color:o.tint??0xffffff});csm?.setupMaterial(m);
  const v=new T.Mesh(G[name],m);v.castShadow=v.receiveShadow=true;return v
 }
 async function glass(f,name){const G=await file(f);const m=new T.MeshStandardMaterial({color:0x66727a,roughness:.12,metalness:.3,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});csm?.setupMaterial(m);return new T.Mesh(G[name],m)}
 // Load a place the first time you come within sight of it, then swap it in.
 function place(x,z,build,range=2600){const g=at(x,z);if(g)far.push({x,z,g,build,range,state:0})}
 const add=(g,o,x=0,y=0,z=0,heading=0,s=1)=>{o.position.set(x,y,z);o.rotation.y=-heading*D;o.scale.multiplyScalar(s);g.add(o);return o};
 const ground=(g,x,z)=>data.height(g.position.x+x,g.position.z+z)-g.position.y;
 for(const [i,[x,z]] of [[4110.19,12484.5],[-4614.85,-11924.9]].entries())place(x,z,async g=>{
  const tower=await piece('mill','mill',{metal:.25,rough:.6}),wheel=await piece('mill','mill_wheel',{metal:.3,rough:.5}),vane=await piece('mill','mill_vane',{metal:.3,rough:.5}),tank=await piece('mill','tank',{metal:.2,rough:.6});
  add(g,tower,0,ground(g,0,0)-.12);const head=new T.Group();head.position.y=9.13;head.rotation.y=-1.95;wheel.position.x=.35;head.add(wheel,vane);tower.add(head);spin.push([wheel,i?.0:1.6]);
  add(g,tank,3.7,ground(g,3.7,1.2)-.05,1.2)
 },4200);
 place(6466.29,5791.92,async g=>{
  add(g,await piece('ruin','ruin'),0,ground(g,0,0)-.05,0,-6);const t=await piece('tree','tree');add(g,t,6,ground(g,6,-1)-.1,-1,40,1.32);
  const L=(await file('tree')).leaves,m=new T.MeshStandardMaterial({map:leafTexture(),alphaTest:.42,side:T.DoubleSide,roughness:.9,emissive:0x33401c,emissiveIntensity:.35});csm?.setupMaterial(m);const v=new T.Mesh(L,m);v.castShadow=true;v.receiveShadow=true;t.add(v)
 },4200);
 place(1973.64,9961.59,async g=>{const t=await piece('mill','tank',{metal:.2,rough:.6});add(g,t,0,ground(g,0,0)-.05,0,0,1.38);const w=new T.Mesh(new T.CircleGeometry(1.5,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x2c3a1c,roughness:.08,metalness:.1}));csm?.setupMaterial(w.material);w.position.y=.42;t.add(w)});
 place(3611.87,8163.08,async g=>{for(const [x,z,a] of [[0,0,.3],[-3,-2,2.8],[4,-1,-.47],[6,-5,2.9],[-6,-6,-1.3],[1,-7,.8]]){const c=await piece('life','steer',{tint:[0xffffff,0xc9b7a8,0xe6d2bd][Math.abs(x)%3]});c.position.set(x,ground(g,x,z)-.02,z);c.rotation.y=a;g.add(c)}});
 place(8353.18,-8774.99,async g=>{add(g,await piece('cairn','cairn'),0,ground(g,0,0)-.04,0,-30);add(g,await piece('cairn','can'),.25,ground(g,.25,1.25)+.01,1.25,-20)});
 place(14776.2,-5763.88,async g=>add(g,await piece('mine','headframe'),2.4,ground(g,2.4,-1.4)-.1,-1.4,15),4200);
 place(-3543,1155,async g=>{const s=await piece('dig','shaft',{metal:.3,rough:.55});add(g,s,0,.03,0);const hole=new T.Mesh(new T.PlaneGeometry(1.0,1.0).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x07090a}));hole.position.y=.035;g.add(hole)});
 place(-3543,3155,async g=>add(g,await piece('dig','dig'),0,.62,0));
 place(6121,6130,async g=>add(g,await piece('ruin','well'),0,ground(g,0,0)-.04,0,30));
 place(7282,1674,async g=>add(g,await piece('bits','tanke'),0,-.02,0));
 place(-11528,-6067,async g=>{const t=await piece('truck','truck',{rough:.7}),q=await glass('truck','truck_glass');t.add(q);t.scale.z=-1;add(g,t,0,-.02,0,90)});
 let leaf;function leafTexture(){if(leaf)return leaf;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let s=5;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let i=0;i<46;i++){const a=R()*6.283,r=Math.sqrt(R())*100,z=15+R()*11,g=88+R()*62|0;x.save();x.translate(128+r*Math.cos(a),128+r*Math.sin(a));x.rotate(R()*6.283);x.fillStyle=`rgb(${g*.92|0},${g+8|0},${g*.5|0})`;x.beginPath();x.moveTo(0,z);x.bezierCurveTo(z*1.05,z*.1,z*.6,-z*.8,0,-z*.62);x.bezierCurveTo(-z*.6,-z*.8,-z*1.05,z*.1,0,z);x.fill();x.restore()}
  leaf=new T.CanvasTexture(c);leaf.colorSpace=T.SRGBColorSpace;return leaf}
 // Below the lid: the same corridor, bay and bottle wall as the 3D view.
 let hall=null;
 async function corridor(){
  hall='loading';const G=await file('hall'),names=['hall','foot','alcove','relics'],maps=await Promise.all([...names,'bottles'].map(tex));
  const M=Object.fromEntries(names.map((n,i)=>[n,new T.MeshBasicMaterial({map:maps[i],side:T.DoubleSide,toneMapped:false,fog:false})]));
  const root=new T.Group(),put=(n,x,z,turn=0)=>{const v=new T.Mesh(G[n],M[n]);v.position.set(x,0,z);v.rotation.y=turn;root.add(v);return v};
  put('foot',0,0);put('alcove',0,-18,Math.PI);for(let z=-21;z>-165;z-=9)put('hall',0,z);put('relics',-.55,-101.2);
  const wall=maps[4];wall.wrapS=T.RepeatWrapping;wall.flipY=true;wall.needsUpdate=true;const g=new T.PlaneGeometry(59.04,1.8);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*15);
  const w=new T.Mesh(g,new T.MeshBasicMaterial({map:wall,toneMapped:false,fog:false}));w.rotation.y=Math.PI/2;w.position.set(-1.47,.9,-68);root.add(w);
  for(const o of below.scene.children)if(o.isMesh||o.isGroup)o.visible=false;
  below.scene.fog=new T.FogExp2(0x202524,.011);below.scene.background=new T.Color(0x202524);for(const n of names)M[n].fog=true;w.material.fog=true;below.scene.add(root);
  below.valid=(x,z)=>(x>-1.22&&x<1.22&&z<-.75&&z>-115)||(x>.9&&x<7.0&&z<-12.4&&z>-17.55&&!(x>3.6&&x<5.7&&z<-16.5)&&!(x<2.5&&z>-13.2));
  hall='ready';api.dirty=true
 }
 const api={dirty:false,update(t,x,z,inside){
  if(inside&&!hall)corridor().catch(e=>{console.warn(e);hall='failed'});
  if(!inside)for(const p of far)if(!p.state&&Math.hypot(p.x-x,p.z-z)<p.range){p.state=1;const old=p.g.children.slice();p.build(p.g).then(()=>{for(const o of old)o.visible=false;p.state=2;api.dirty=true}).catch(e=>console.warn('model',e))}
  for(const [w,s] of spin)w.rotation.x=-t*s-.1*Math.sin(t)
 },get ready(){return far.every(p=>p.state!==1)&&hall!=='loading'}};
 return api
}
