import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {loop} from './field-route.js';
export function trail(scene,data,csm){
 const metal=0x615247,porcelain=0x6c9996,oak=0x93643e;
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
 csm?.setupMaterial(m);
 const group=new T.Group();scene.add(group);
 for(const [name,x,z] of loop){
  const base=data.height(x,z),pieces=[];
  const add=(geo,color,px,py,pz)=>{
   geo=geo.toNonIndexed();geo.translate(px,py,pz);
   const rgb=new T.Color(color),a=new Float32Array(geo.attributes.position.count*3);
   for(let j=0;j<a.length;j+=3)rgb.toArray(a,j);
   geo.setAttribute('color',new T.BufferAttribute(a,3));pieces.push(geo);
  };
  const box=(c,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
  const post=(c,x,y,z,r,h)=>add(new T.CylinderGeometry(r*.92,r,h,12),c,x,y,z);
  if(name==='Line pole'){
    post(oak,0,3.24,0,.153,6.79);
    box(oak,0,6.2,.092,3.7,.159,.145);
    for(let i of [-1.6,-1.05,-.55,.55,1.05,1.6]){
     post(metal,i,6.37,.09,.024,.32);
     post(porcelain,i,6.5,.09,.066,.1);
     post(porcelain,i,6.455,.09,.084,.044);
     post(metal,i,6.524,.09,.072,.012);
    }
    for(let i=0;i<13;i++)box(metal,i%2 ? .19:-.19,1.84+i*.33,0,.305,.028,.029);
    for(let i of [-1,1])add(new T.BoxGeometry(.045,1.46,.05).rotateZ(i*-.86),metal,i*.56,5.74,.091);
    box(0xaaa79a,0,1.45,.15,.148,.165,.01);
    for(let j=0;j<5;j++)box(metal,0,1.48-j*.018,.157,.078,.009,.004);
  }else if(name==='Gate'){
    for(let a of [-6,-2,2,6]){
     let h=data.height(x,z-a)-base;
     post(oak,a,h+.649,0,.109,1.64);
    }
    for(let j=0;j<5;j++){
     box(metal,0,.21+j*.256,.04,4,.041,.042);
     for(let a of [-4,4])box(metal,a,.2+j*.239,0,4,.008,.008);
    }
    for(let a of [-1.94,0,1.94])box(metal,a,.72,.04,.052,1.07,.048);
    for(let a of [-1,1])add(new T.BoxGeometry(2.16,.031,.03).rotateZ(a*.48),0x88502c,a,.72,.06);
    for(let j=0;j<4;j++)box(0x977c5d,1.97,.95+j*.027,0,.35,.02,.225);
  }else{
    post(metal,0,.54,0,.082,1.22);
    box(0x848372,0,1.18,0,.55,.72,.317);
    box(0xa19b81,0,1.55,0,.6,.05,.36);
    box(0x393630,0,1.18,-.158,.49,.65,.036);
    for(let i=0;i<6;i++)for(let j of [-1,1]){
     box(i%2?0xa99566:0x786550,j*.096,.99+i*.074,-.197,.164,.044,.038);
     for(let k=0;k<4;k++)box(0xceae76,j*.096-.06+k*.04,.99+i*.074,-.223,.015,.016,.017);
    }
    add(new T.BoxGeometry(.52,.691,.032).rotateY(1.25),0x848372,.34,1.18,-.407);
    add(new T.BoxGeometry(.25,.165,.004).rotateY(1.25),0xc0ae8b,.32,1.245,-.406);
  }
  const o=new T.Mesh(mergeGeometries(pieces),m);o.name=name;o.castShadow=o.receiveShadow=true;
  if(name==='Gate')o.rotation.y=Math.PI/2;
  o.position.set(x,base,z);group.add(o);
 }
 return group;
}
