import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Positions relative to the breakdown in UTM 11N. The remaining fields set the preview camera.
export const stops=[
 ['Jeep',0,0,-4.25,4.85,-.874,-.116],
 ['South windmill',4110.19,12484.5,-12,14,-.62,.217],
 ['Homestead',6466.29,5791.92,-4,15,-.36,.125],
 ['Stock tank',1973.64,9961.59,-4,6,-.47,-.11],
 ['Cattle',3611.87,8163.08,-3,8,-.28,-.06],
 ['North windmill',-4614.85,-11924.9,7,15,.55,.25],
 ['Cairn',8353.18,-8774.99,-2,4,-.47,-.18],
 ['Headframe',14776.2,-5763.88,12,6,1.10,.01]
];
export function landmarks(scene,data,csm){
 let seed=3645;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const v=(...a)=>new T.Vector3(...a),pi=Math.PI,groups=[],wheels=[],herd=[],blocks=[];
 const stone=0xa9957c,iron=0x766656,zinc=0xb5b7b3,wood=0x816043,rust=0x89492b,black=0x332e29;
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
 if(csm)csm.setupMaterial(mat);
 let geo=[],G,X,Z,Y;
 const elevation=(x,z)=>data.height(X+x,Z+z)-Y;
 function add(g,c,p,rot=[0,0,0]){
 if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');if(rot.isQuaternion)g.applyQuaternion(rot);else g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);g.translate(...p);
 let color=new T.Color(c),a=[],n=g.attributes.position.count;
 for(let i=0;i<n;i++){let k=.89+rand()*.16;a.push(color.r*k,color.g*k,color.b*k)}
 g.setAttribute('color',new T.Float32BufferAttribute(a,3));geo.push(g)}
 function flush(parent=G){if(!geo.length)return;let mesh=new T.Mesh(mergeGeometries(geo),mat);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);geo=[];return mesh}
 const box=(c,p,size,r)=>add(new T.BoxGeometry(...size),c,p,r);
 const ball=(c,p,size,r)=>add(new T.SphereGeometry(1,14,9).scale(...size),c,p,r);
 const pipe=(c,a,b,r,r2=r,n=8)=>{let start=v(...a),end=v(...b),delta=end.clone().sub(start);add(new T.CylinderGeometry(r2,r,delta.length(),n),c,start.lerp(end,.5).toArray(),new T.Quaternion().setFromUnitVectors(v(0,1,0),delta.normalize()))};
 function rock(x,y,z,w,h,d,c){let g=new T.DodecahedronGeometry(1,0).scale(w,h,d);add(g,c,[x,y,z],[rand()*.16,rand()*.7,rand()*.15])}
 function block(x,z,a,b){blocks.push([X+x,Z+z,a+.2,b+.2])}
 function fence(z,start,end){
 let last;for(let i=start;i<=end;i+=3){let y=elevation(i,z);pipe(wood,[i,y-.2,z],[i+.08*rand(),y+1.32,z],.063,.047,6);
 if(last)for(let h of [.39,.78,1.16])pipe(iron,[i-3,last.y+h,z],[i,y+h,z],.007,.007,4);last={y}}
 }
 function mill(which){
 const H=9.2,F=(i,h)=>[(i===0||i===3?-1:1)*(1.32-h*.125),h,(i<2?-1:1)*(1.32-h*.125)];
 for(let i=0;i<4;i++){
 let j=(i+1)%4;let [x,,z]=F(i,0),y=elevation(x,z);
 box(0x91897a,[x,y,z],[.43,.49,.43]);block(x,z,.18,.18);
 pipe(iron,[x,y,z],F(i,H),.06,.035,5);
 for(let l=0;l<6;l++){let b=l*1.45,t=b+1.45;pipe(zinc,F(i,b),F(j,t),.014);pipe(iron,F(j,b),F(i,t),.014);pipe(iron,F(i,t),F(j,t),.026)}
 }
 for(let i=0;i<23;i++)pipe(iron,[-.21,i*.34+.25,.52],[.21,i*.34+.25,.52],.021);
 for(let x of [-.21,.21])pipe(iron,[x,0,.52],[x,7.85,.52],.025);
 for(let j=-3;j<=3;j++)box(wood,[0,7.68,j*.155],[1.35,.065,.146]);
 pipe(iron,[0,-.15,0],[0,H,0],.053);pipe(zinc,[0,.1,0],[0,1.6,0],.146);
 box(rust,[0,H,0],[.46,.52,.91]);pipe(iron,[0,H,0],[3.11,H,-1.45],.046);
 box(zinc,[2.84,H,-1.32],[1.57,1.03,.045],[0,.43,0]);box(rust,[3.4,H,-1.55],[.18,1.06,.06],[0,.43,0]);
 pipe(black,[0,H,0],[0,H,.92],.095);
 flush();const rotor=new T.Group();G.add(rotor);rotor.position.set(0,H,.84);wheels.push(rotor);
 for(let i=0;i<18;i++){let a=i*pi/9;
 let blade=new T.BoxGeometry(.53,1.26,.032),p=blade.attributes.position;
 for(let k=0;k<p.count;k++){let y=p.getY(k);p.setX(k,p.getX(k)*(.7+y*.5));p.setZ(k,p.getZ(k)+p.getX(k)*(.37-y*.24))}blade.computeVertexNormals();
 add(blade,which===5&&i%4===1?rust:[0xbcc1bf,0xb3b0a3,0x989991][i%3],[-Math.sin(a)*1.27,Math.cos(a)*1.27,0],[0,0,a]);
 pipe(iron,[0,0,.1],[-Math.sin(a)*1.87,Math.cos(a)*1.87,0],.017);
 }
 for(let r of [.65,1.7])add(new T.TorusGeometry(r,.021,5,54),iron,[0,0,.018]);
 pipe(rust,[0,0,-.15],[0,0,.21],.23,.17,20);flush(rotor);
 fence(-5,-18,18);
 }
 function ruin(){
 function wall(x,z,n,dx,dz,door){
 for(let i=0;i<n;i++){let a=x+i*dx,b=z+i*dz;if(door&&i>=5&&i<8)continue;
 let rows=Math.max(2,Math.round(6+2.5*Math.cos(i*.57)+rand()*2));
 block(a,b,.35,.35);
 for(let j=-1;j<rows;j++){let k=j%2*.21;rock(a+k*dx,.136+j*.254,b+k*dz,dx?.456:.31,.216,dz?.45:.294,[0x8e8173,0x7c6959,0xb7a68a,0x9d856b,0x665749][Math.floor(rand()*5)])}
 }}
 wall(-4,2,13,.65,0,true);wall(-4,-3,13,.65,0,false);wall(-4,-2.6,7,0,.65,false);wall(3.85,-2.6,7,0,.65,false);
 for(let x of [-.94,1.13])box(wood,[x,1.13,2],[.18,2.49,.23]);box(wood,[.11,2.37,2],[2.63,.23,.25],[0,0,.034]);
 for(let i=0;i<7;i++)box(wood,[i*.43-3.68,.46,-.72],[.185,.15,4.65],[.23,rand()*.3,0]);
 for(let i=0;i<115;i++){let x=rand()*10-5,z=rand()*8-4;rock(x,elevation(x,z),z,.06+rand()*.24,.04+rand()*.12,.15,stone)}
 const leaves=document.createElement('canvas');leaves.width=leaves.height=256;
 const ctx=leaves.getContext('2d');
 for(let n=0;n<1450;n++){let t=rand()*2*pi,r=rand()**.62*118,l=128+Math.cos(t)*r,h=128+Math.sin(t)*r;
 ctx.fillStyle=['#6c752d','#7e8635','#444e1f','#9da44a','#a1a343'][n%5];ctx.beginPath();ctx.ellipse(l,h,2+rand()*3,3+rand()*6,t,0,7);ctx.fill()}
 let tex=new T.CanvasTexture(leaves);tex.colorSpace=T.SRGBColorSpace;
 let lm=new T.MeshStandardMaterial({map:tex,alphaTest:.46,side:T.DoubleSide,emissiveMap:tex,emissive:0x797968});
 if(csm)csm.setupMaterial(lm);
 const canopy=new T.InstancedMesh(new T.PlaneGeometry(1,1),lm,1260),leaf=new T.Object3D();canopy.castShadow=true;canopy.receiveShadow=true;G.add(canopy);
 let x=6,z=-1,y=elevation(x,z);block(x,z,.62,.62);
 pipe(0x584b3b,[x,y-.24,z],[x+.23,y+3.34,z],.64,.38,12);
 for(let i=0;i<15;i++){
 let a=i*2.4,k=1.1+rand()*3.3,A=x+Math.cos(a)*k,B=z+Math.sin(a)*k,H=y+6+rand()*3-k*.32;
 let mid=[(x+A)*.5,y+3.7+rand(),(B+z)*.5];pipe(0x5b4934,[x+.16,y+2.15,z],mid,.21,.135);pipe(wood,mid,[A,H,B],.15,.054);
 for(let j=0;j<28;j++){let t=rand()*pi*2,r=rand()*1.99;
 let pos=[A+r*Math.sin(t),H+rand()*2.6-r*.48,B+r*Math.cos(t)];
 if(j%4===0)pipe(wood,[A,H,B],pos,.045,.012,5);
 for(let k=0;k<3;k++){leaf.position.set(...pos);leaf.rotation.set(rand()*1.5,k*pi/3+t,rand()*3);leaf.scale.setScalar(1.28+rand()*.98);leaf.updateMatrix();canopy.setMatrixAt(i*84+j*3+k,leaf.matrix)}
 }
 }
 }
 function tank(){
 block(0,0,2.19,2.19);
 add(new T.CylinderGeometry(2.14,2.14,1.38,72,1,true),0x888e88,[0,.215,0]);
 for(let i=0;i<13;i++)add(new T.TorusGeometry(2.14,.027,6,72),i%5===0?rust:zinc,[0,.07*i,0],[pi/2,0,0]);
 pipe(0x615743,[0,0,0],[0,.11,0],2.12,2.12,72);
 pipe(iron,[2.4,-.2,0],[2.4,1.26,0],.052);pipe(iron,[2.4,1.26,0],[1.78,1.26,0],.05);pipe(iron,[1.78,1.26,0],[1.78,1.08,0],.05);
 fence(-3.6,-21,18);
 }
 function cattle(){
 for(let [i,[x,z,a]] of [[0,0,.3],[-3,-2,2.8],[4,-1,-.47],[6,-5,2.9],[-6,-6,-1.3],[1,-7,.8]].entries()){
 let coat=[0x332d26,0x6d3e25,0x201d1c,0x895338,0x39302b,0x492d21][i],face=i===1||i===4?0xe4d7bf:coat;
 let cow=new T.Group();cow.position.set(x,elevation(x,z),z);cow.rotation.y=a;G.add(cow);block(x,z,1.1,.56);
 ball(coat,[0,1,0],[.93,.49,.42]);ball(coat,[-.61,1.04,0],[.43,.46,.43]);ball(coat,[.6,1.08,0],[.46,.49,.43]);
 for(let s of [-1,1])for(let f of [-1,1]){let A=[f*.68,.92,s*.26],B=[f*.77,.43,s*.24],C=[f*.71,.08,s*.27];pipe(coat,A,B,.183,.083);pipe(coat,B,C,.08,.05);ball(black,C,[.11,.082,.075])}
 pipe(coat,[-.98,1.25,0],[-1.14,.48,.1],.042,.02);ball(black,[-1.14,.45,.1],[.06,.145,.049]);flush(cow);
 let head=new T.Group();cow.add(head);head.position.set(.73,1.17,0);herd.push(head);
 pipe(coat,[0,0,0],[.46,.1,0],.33,.22);ball(face,[.53,.04,0],[.24,.31,.224]);ball(face,[.67,-.105,0],[.202,.251,.169],[0,0,.57]);ball(black,[.78,-.246,0],[.146,.108,.167]);
 for(let s of [-1,1]){ball(black,[.648,.076,.182*s],[.031,.029,.03]);ball(coat,[.46,.204,s*.28],[.087,.053,.164],[s*.29,0,0])}
 flush(head)
 }}
 for(let i=1;i<stops.length;i++){
 [,X,Z]=stops[i];Y=data.height(X,Z);G=new T.Group();G.position.set(X,Y,Z);scene.add(G);groups.push(G);
 if(i===1||i===5)mill(i);
 if(i===2)ruin();if(i===3)tank();if(i===4)cattle();
 if(i===6){block(0,0,.78,.78);for(let j=0;j<6;j++)for(let k=0;k<9-j;k++){let a=2*pi*k/(9-j)+j,b=.64-j*.11;rock(Math.sin(a)*b,.11+j*.19,Math.cos(a)*b,.24,.15,.24,rand()<.5?iron:stone)}
 box(0x51513d,[0,.19,.04],[.4,.27,.25])}
 if(i===7){pipe(iron,[2.88,3.79,-2.78],[4.94,3.79,-2.78],.115);for(let s of [-1,1]){for(let k of [-1,1])pipe(wood,[s*1.84,elevation(s*1.84,k*2)-.25,k*2],[s*.94+3.9,3.83,-2.9],.185,.129,4);
 for(let i=0;i<6;i++)box(wood,[s*1.6,.18+i*.29,i*.1],[.19,.21,6],[i*.1,s*.34,0]);
 add(new T.TorusGeometry(.89,.092,7,40),rust,[3.8+s*.22,3.79,-2.78],[0,pi/2,0]);
 for(let j=0;j<6;j++)box(iron,[3.8+s*.22,3.79,-2.78],[.064,.057,1.74],[j*pi/6,0,0])}
 for(let i=0;i<60;i++){let x=rand()*9-4,z=rand()*7-3;rock(x,elevation(x,z),z,.44,.26,.31,iron)}}
 flush()
 }
 return {blocked:(x,z)=>blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d),
 update(t,x,z){for(let g of groups)g.visible=Math.hypot(g.position.x-x,g.position.z-z)<4400;
 wheels.forEach((w,i)=>w.rotation.z=t*(i?.12:.31)+.08*Math.sin(t));herd.forEach((h,i)=>h.rotation.z=-.58+.64*Math.sin(t*.49+i*2.47));
 return Math.min(...[1,5].map(i=>Math.hypot(stops[i][1]-x,stops[i][2]-z)))}
 }
}
