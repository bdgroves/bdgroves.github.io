import * as T from 'three';
export function nightSky(scene,cam,sky,fill){
 let seed=19901;function r(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 const canvas=document.createElement('canvas');canvas.width=3072;canvas.height=1536;
 const ctx=canvas.getContext('2d');let gradient=ctx.createLinearGradient(0,0,0,820);
 gradient.addColorStop(0,'#020510');gradient.addColorStop(.7,'#081121');gradient.addColorStop(1,'#172134');ctx.fillStyle=gradient;ctx.fillRect(0,0,3072,1536);
 const norm=()=>Math.sqrt(-2*Math.log(r()||.005))*Math.cos(6.283*r());
 function center(x){return 766+625*Math.sin(x*Math.PI/1536+.54)}
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<3200;i++){
 const x=r()*3072,y=center(x)+norm()*51,w=8+r()*69;
 const g=ctx.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,i%3?'rgba(100,125,167,.045)':'rgba(209,172,133,.055)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-w,y-w,w*2,w*2)}
 ctx.globalCompositeOperation='source-over';
 for(let i=0;i<1500;i++){let x=r()*3072,y=center(x)+norm()*12+14*Math.sin(x*.04),w=3+r()*22;ctx.fillStyle='rgba(2,5,16,.1)';ctx.beginPath();ctx.arc(x,y,w,0,6.29);ctx.fill()}
 for(let i=0;i<54000;i++){
 let x=r()*3072,y=i<32000?center(x)+norm()*64:Math.acos(2*r()-1)*1536/Math.PI;
 if(y>830||y<0)continue;
 let b=r()**8,w=i<32000?.25+.58*b:.53+1.31*b;
 ctx.globalAlpha=(.24+.76*r())*(i<32000?.66:1);ctx.fillStyle=i%7===0?'#ffddac':'#e1edff';ctx.fillRect(x,y,w,w);
 if(b>.96&&i>32000){ctx.globalAlpha=.14;ctx.beginPath();ctx.arc(x+.85,y+.85,3,0,6.29);ctx.fill()}
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const stars=new T.Mesh(new T.SphereGeometry(60000,64,32),new T.MeshBasicMaterial({map,side:T.BackSide,transparent:true,depthWrite:false,toneMapped:false,fog:false}));stars.renderOrder=-5;scene.add(stars);
 const lamp=new T.SpotLight(0xffedca,0,65,.425,.73,1.85);lamp.position.set(.17,-.18,-.14);lamp.target.position.set(0,-.37,-6);cam.add(lamp,lamp.target);scene.add(cam);
 const btn=document.getElementById('lamp');btn.onclick=()=>{lamp.intensity=lamp.intensity?0:285;btn.textContent=lamp.intensity?'Light on':'Light off';btn.setAttribute('aria-pressed',!!lamp.intensity)};
 addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat)btn.click()});
 return {move(){stars.position.copy(cam.position)},set(e,m){
 let a=T.MathUtils.smoothstep(-e,1,12);stars.visible=a>0;stars.material.opacity=a;stars.rotation.y=(m-1260)*Math.PI/720+1.3;sky.visible=a<1;
 if(a>0){fill.intensity*=1-.927*a;fill.color.set(0xc0d9ff).lerp(new T.Color(0x829ecd),a);scene.fog.color.lerp(new T.Color(0x101a2a),a);scene.fog.density+=a*.00017}
 else fill.color.set(0xc0d9ff);
 }};
}
