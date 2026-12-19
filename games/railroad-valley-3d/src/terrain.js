import * as T from 'three';
const BASE='./assets/';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,t)=>{let v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v)};
export async function loadTerrainData(progress){
 const manifest=await (await fetch(BASE+'terrain.json')).json();
 const loader=new T.TextureLoader();
 const getTex=async(file, color=false, repeat=false)=>{
   let t=await loader.loadAsync(BASE+file);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;
   if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
   return t;
 };
 const heights={}, photos={}, materials={};
 const loadHeight=async(key,m)=>{
   const res=await fetch(BASE+m.file);if(!res.ok)throw Error('Height raster unavailable: '+m.file);
   const raw=await res.arrayBuffer();
   let u=new Uint8Array(raw), buf=raw;
   if(u[0]===31&&u[1]===139)buf=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   const data=new Uint16Array(buf);if(data.length!==m.width*m.width)throw Error('Incorrect DEM length '+key);
   heights[key]={...m,data};
 };
 const promises=[
   ...Object.entries(manifest.heights).map(([key,m])=>loadHeight(key,m)),
   ...Object.entries(manifest.textures).map(async([key,m])=>{photos[key]=await getTex(m.file,true);}),
   ...['playa','gravel','sand','rock'].map(async key=>{materials[key]={color:await getTex(key+'-detail.webp',false,true),normal:await getTex(key+'-normal.webp',false,true)}})
 ];
 let count=0;await Promise.all(promises.map(p=>p.then(()=>progress(++count/promises.length))));
 function read(field,x,z){
   const f=heights[field],w=f.width;
   const u=clamp((x/f.size+.5)*w-.5,0,w-1),v=clamp((z/f.size+.5)*w-.5,0,w-1);
   const ix=Math.floor(u),iz=Math.floor(v),ix1=Math.min(ix+1,w-1),iz1=Math.min(iz+1,w-1);
   const a=lerp(f.data[iz*w+ix],f.data[iz*w+ix1],u-ix),b=lerp(f.data[iz1*w+ix],f.data[iz1*w+ix1],u-ix);
   return lerp(a,b,v-iz)*manifest.encoding.step+manifest.encoding.offset-manifest.baseElevation;
 }
 // Cross-fade elevation sources at their boundary; edges share identical height
 // sampling, so LOD rings remain continuous at the valley scale.
 function height(x,z){
   const d=Math.max(Math.abs(x),Math.abs(z));
   if(d<3600)return read('core',x,z);
   if(d<4000)return lerp(read('core',x,z),read('mid',x,z),smooth(3600,4000,d));
   if(d<15000){
     // Interpolate on the same triangles as the nearby 31.25 m meshes.
     const step=31.25,a=Math.floor(x/step)*step,b=Math.floor(z/step)*step,u=(x-a)/step,v=(z-b)/step;
     const base=read('mid',a+step,b)*u+read('mid',a,b+step)*v;
     if(u+v<=1)return base+read('mid',a,b)*(1-u-v);
     return read('mid',a+step,b)*(1-v)+read('mid',a,b+step)*(1-u)+read('mid',a+step,b+step)*(u+v-1)
   }
   if(d<16000)return lerp(read('mid',x,z),read('far',x,z),smooth(15000,16000,d));
   return read('far',x,z);
 }
 return {manifest,photos,materials,height,heights};
}

function makePatch(data,x0,z0,w,h,segments,skirt=3){
 const n=segments+1, pos=[],uv=[],norm=[],ind=[];
 // independent central-difference normals keep tile interfaces consistent.
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=x0+i*w/segments,z=z0+j*h/segments,y=data.height(x,z);
   pos.push(x,y,z);uv.push(x/4, -z/4);
   const d=Math.max(2,Math.min(12,w/segments/2));const dx=(data.height(x+d,z)-data.height(x-d,z))/(2*d);const dz=(data.height(x,z+d)-data.height(x,z-d))/(2*d);
   let l=Math.hypot(dx,1,dz);norm.push(-dx/l,1/l,-dz/l);
 }
 for(let j=0;j<segments;j++)for(let i=0;i<segments;i++){
   let a=j*n+i,b=a+1,c=a+n,d=c+1;ind.push(a,c,b,b,c,d);
 }
 // downward side skirts conceal cracks when neighboring chunks have unequal resolution.
 for(const indices of [Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i*n+n-1),Array.from({length:n},(_,i)=>(n-1)*n+n-1-i),Array.from({length:n},(_,i)=>(n-1-i)*n)]){
    let first=pos.length/3;
    for(const k of indices){pos.push(pos[k*3],pos[k*3+1]-skirt,pos[k*3+2]);norm.push(norm[k*3],norm[k*3+1],norm[k*3+2]);uv.push(uv[k*2],uv[k*2+1]);}
    for(let i=0;i<n-1;i++)ind.push(indices[i],indices[i+1],first+i,indices[i+1],first+i+1,first+i);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeBoundingSphere();return g;
}
const shaderHeader=`
varying vec3 vTerrainWorld;
varying vec3 vTerrainN;
uniform sampler2D nearPhoto, corePhoto, farPhoto;
uniform sampler2D playaD, gravelD, sandD, rockD;
uniform sampler2D playaN, gravelN, sandN, rockN;
vec2 aerialUV(float size){return vec2(vTerrainWorld.x/size+.5,.5-vTerrainWorld.z/size);}
float edgeDist(){return max(abs(vTerrainWorld.x),abs(vTerrainWorld.z));}
float slope(){return 1.0-abs(normalize(vTerrainN).y);}
float washMask(){return (1.-smoothstep(1.0,5.0,abs(vTerrainWorld.y-2.0)))*smoothstep(.44,.8,.5+.5*sin(vTerrainWorld.x*.010+sin(vTerrainWorld.z*.012)));}
float trackMask(){
 float x=vTerrainWorld.x-.6*sin(vTerrainWorld.z*.018);
 float t=min(abs(x-.83),abs(x+.83));
 return (1.-smoothstep(.10,.38,t))*(1.-smoothstep(18.,110.,abs(vTerrainWorld.z)));
}
vec3 macroColor(){
 vec2 u=aerialUV(72000.);
 vec3 c=texture2D(farPhoto,u).rgb;
 float coreW=1.-smoothstep(3500.,3999.,edgeDist());
 c=mix(c,texture2D(corePhoto,aerialUV(8000.)).rgb,coreW);
 float nearW=1.-smoothstep(600.,799.,edgeDist());
 return mix(c,texture2D(nearPhoto,aerialUV(1600.)).rgb,nearW);
}
vec4 weights(){
 float s=slope();
 float rock=smoothstep(.035,.25,s);
 float patches=smoothstep(.39,.63,texture2D(sandD,vTerrainWorld.xz/22.).g);
 float gravel=max(.54*patches,smoothstep(9.,42.,vTerrainWorld.y))*(1.-rock);
 float sand=max(washMask()*.55,trackMask()*.82)*(1.-rock)*(1.-gravel);
 float playa=max(0.,1.-rock-gravel-sand);
 return vec4(playa,gravel,sand,rock);
}
vec3 detailColor(vec4 w){
 vec2 u=vec2(vTerrainWorld.x,-vTerrainWorld.z);
 return 2.*(texture2D(playaD,u/3.9).rgb*w.x+texture2D(gravelD,u/3.1).rgb*w.y+texture2D(sandD,u/2.0).rgb*w.z+texture2D(rockD,u/4.).rgb*w.w);
}
vec3 detailNormal(vec4 w){
 vec2 u=vec2(vTerrainWorld.x,-vTerrainWorld.z);
 return texture2D(playaN,u/3.9).xyz*w.x+texture2D(gravelN,u/3.1).xyz*w.y+texture2D(sandN,u/2.).xyz*w.z+texture2D(rockN,u/4.).xyz*w.w;
}
`;
export async function terrainMaterial(data, gpu, csm, detailed){
 if(gpu){
   const G=await import('three/webgpu');const S=await import('three/tsl');
   const {vec2,vec3,float,positionWorld,normalWorldGeometry,texture,mix,smoothstep,abs,max,min,sin,normalMap,cameraPosition,length}=S;
   const pt=positionWorld,edge=max(abs(pt.x),abs(pt.z));
   const aerial=(n,s)=>texture(data.photos[n],vec2(pt.x.div(s).add(.5),pt.z.div(s).negate().add(.5))).rgb;
   let col=aerial('far',72000);
   col=mix(col,aerial('core',8000),float(1).sub(smoothstep(3500,3999,edge)));
   col=mix(col,aerial('near',1600),float(1).sub(smoothstep(600,799,edge)));
   const m=new G.MeshStandardNodeMaterial({roughness:.97,metalness:0});
   if(detailed){
     const rock=smoothstep(.035,.25,float(1).sub(abs(normalWorldGeometry.y)));
     const patches=smoothstep(.39,.63,texture(data.materials.sand.color,pt.xz.div(22)).g);
     const gravel=max(patches.mul(.54),smoothstep(9,42,pt.y)).mul(float(1).sub(rock));
     const wash=float(1).sub(smoothstep(1,5,abs(pt.y.sub(2)))).mul(smoothstep(.44,.8,sin(pt.x.mul(.01).add(sin(pt.z.mul(.012)))).mul(.5).add(.5)));
     const tx=pt.x.sub(sin(pt.z.mul(.018)).mul(.6));
     const track=float(1).sub(smoothstep(.1,.38,min(abs(tx.sub(.83)),abs(tx.add(.83))))).mul(float(1).sub(smoothstep(18,110,abs(pt.z))));
     const sand=max(wash.mul(.55),track.mul(.82)).mul(float(1).sub(rock)).mul(float(1).sub(gravel));
     const playa=max(0,float(1).sub(rock).sub(gravel).sub(sand));
     const u=vec2(pt.x,pt.z.negate());
     const ws=[playa,gravel,sand,rock],ks=['playa','gravel','sand','rock'],sc=[3.9,3.1,2,4];
     let dc=vec3(0),dn=vec3(0);
     for(let i=0;i<4;i++){dc=dc.add(texture(data.materials[ks[i]].color,u.div(sc[i])).rgb.mul(ws[i]));dn=dn.add(texture(data.materials[ks[i]].normal,u.div(sc[i])).rgb.mul(ws[i]));}
     const f=float(1).sub(smoothstep(60,240,length(cameraPosition.sub(pt))));
     const mottling=texture(data.materials.gravel.color,u.div(13.7)).rgb.mul(2).sub(1);
     const t=abs(abs(tx).sub(.83));
     const tread=smoothstep(.07,.12,t).oneMinus().mul(smoothstep(-.18,.2,sin(pt.z.mul(49).add(t.mul(33)))));
     const tr=track.mul(tread.mul(.17).add(.16));
     col=col.mul(mix(vec3(1),dc.mul(2).add(mottling.mul(.51)),f.mul(.97))).mul(float(1).sub(tr)).mul(vec3(1,.944,.854));
     m.normalNode=normalMap(mix(vec3(.5,.5,1),dn,f.mul(.93)),vec2(1.22,1.22));
   }
   m.colorNode=col;return m;
 }
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.97,metalness:0});
 if(csm)csm.setupMaterial(m);
 const inherited=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{
   inherited.call(m,s,r);
   for(const [name,tex] of [['nearPhoto',data.photos.near],['corePhoto',data.photos.core],['farPhoto',data.photos.far],...['playa','gravel','sand','rock'].flatMap(k=>[[k+'D',data.materials[k].color],[k+'N',data.materials[k].normal]])])s.uniforms[name]={value:tex};
   s.vertexShader='varying vec3 vTerrainWorld; varying vec3 vTerrainN;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTerrainWorld=(modelMatrix*vec4(position,1.)).xyz; vTerrainN=normalize(mat3(modelMatrix)*normal);');
   s.fragmentShader=shaderHeader+'\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 landColor=macroColor();
      ${detailed?'vec4 blendW=weights(); float fade=1.-smoothstep(60.,240.,distance(cameraPosition,vTerrainWorld)); vec3 mottling=texture2D(gravelD,vec2(vTerrainWorld.x,-vTerrainWorld.z)/13.7).rgb*2.-1.;       float tt=abs(abs(vTerrainWorld.x-.6*sin(vTerrainWorld.z*.018))-.83);       float tread=(1.-smoothstep(.07,.12,tt))*smoothstep(-.18,.2,sin(vTerrainWorld.z*49.+tt*33.));       landColor*=mix(vec3(1.),detailColor(blendW)+.51*mottling,fade*.97);landColor*=1.-trackMask()*(.16+tread*.17);landColor*=vec3(1.,.944,.854);':''}
      diffuseColor.rgb *= landColor;
   `);
   if(detailed){
     // normal map in world-space projected tangent frame, then converted to view.
     s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec3 dn=detailNormal(weights())*2.-1.;
       dn.xy*=1.08*fade;
       vec3 wn=normalize(vTerrainN);
       vec3 tangent=normalize(vec3(1.,0.,0.)-wn*dot(wn,vec3(1.,0.,0.)));
       vec3 bitangent=normalize(cross(wn,tangent));
       vec3 mapped=normalize(wn*max(.15,dn.z)+tangent*dn.x+bitangent*dn.y);
       normal=normalize(mat3(viewMatrix)*mapped);
     `);
   }
 };
 m.customProgramCacheKey=()=>detailed?'rvTerrainDetail3':'rvTerrainMacro3';return m;
}

export async function createTerrain(scene,data,gpu,csm){
 const detailMat=await terrainMaterial(data,gpu,csm,true),farMat=await terrainMaterial(data,gpu,csm,false);
 const group=new T.Group();scene.add(group);
 const regional=[],core=[];
 for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
   const x=i*1000,z=j*1000;
   const low=makePatch(data,x,z,1000,1000,32,4);
   const m=new T.Mesh(low,detailMat);m.receiveShadow=true;group.add(m);
   core.push({x,z,m,low,high:null});
 }
 for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
   if(i>=-1&&i<1&&j>=-1&&j<1)continue;
   let m=new T.Mesh(makePatch(data,i*4000,j*4000,4000,4000,32,25),farMat);group.add(m);regional.push({m,x:i*4000,z:j*4000,low:m.geometry});
 }
 for(let j=-9;j<9;j+=2)for(let i=-9;i<9;i+=2){
   // The outer ring aligns with the mid crop; split the boundary cells into 4 km sections.
   const x=i*4000,z=j*4000;
   for(let dz=0;dz<8000;dz+=4000)for(let dx=0;dx<8000;dx+=4000){
     const xx=x+dx,zz=z+dz;if(xx>=-16000&&xx<16000&&zz>=-16000&&zz<16000)continue;
     group.add(new T.Mesh(makePatch(data,xx,zz,4000,4000,16,45),farMat));
   }
 }
 let lastX=Infinity,lastZ=Infinity,lastQuality=-1;
 function update(x,z,quality=1){
   if(Math.hypot(x-lastX,z-lastZ)<80&&quality===lastQuality)return;
   lastX=x;lastZ=z;lastQuality=quality;
   for(let t of regional){
     const d=Math.max(t.x-x,x-t.x-4000,t.z-z,z-t.z-4000);
     if(d<460&&!t.high){
       t.high=makePatch(data,t.x,t.z,4000,4000,128,25);t.m.geometry=t.high;t.m.material=detailMat;t.m.receiveShadow=true;
     }else if(d>650&&t.high){t.m.geometry=t.low;t.high.dispose();t.high=null;t.m.material=farMat;t.m.receiveShadow=false}
   }
   for(let t of core){
     const dx=Math.max(t.x-x,0,x-t.x-1000),dz=Math.max(t.z-z,0,z-t.z-1000);
     if(Math.hypot(dx,dz)<(quality===2?1200:quality===1?600:250)){
       if(!t.high)t.high=makePatch(data,t.x,t.z,1000,1000,128,4);
       t.m.geometry=t.high;
     }else{t.m.geometry=t.low;if(t.high){t.high.dispose();t.high=null;}}
   }
 }
 update(0,0,1);
 return {group,update,height:data.height};
}
