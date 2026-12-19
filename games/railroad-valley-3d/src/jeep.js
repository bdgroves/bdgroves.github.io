import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function jeep(scene,data,csm){
 const g=new T.Group(), batches=new Map();scene.add(g);g.position.y=data.height(0,0);
 const mat=(color,roughness=.76,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const body=mat(0xc98452),light=mat(0xd99763),rub=mat(0x282626),metal=mat(0x69645a,.43,.48),dark=mat(0x171819),rim=mat(0xb9b4a6,.37,.45),glass=mat(0x425765,.14,.38),red=mat(0x972d19),amber=mat(0xe68526),lamp=mat(0xe2dcc4,.24),roof=mat(0x48453f);
 const dust=new Uint8Array(256*256*4);
 let seed=9857;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<65536;i++){let t=rand(),v=t<.014?85:207+rand()*47;dust.set([v,v,v,255],i*4)}
 const grain=new T.DataTexture(dust,256,256);grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;
 for(let paint of [body,light,rim,rub,roof])paint.map=grain;
 function put(geo,m,x,y,z,a=0,b=0,c=0){
 if(geo.index)geo=geo.toNonIndexed(); geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(a,b,c))).translate(x,y,z);
 if(!batches.has(m))batches.set(m,[]);batches.get(m).push(geo)}
 const box=(m,x,y,z,w,h,d,a=0,b=0,c=0,r=0)=>put(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,a,b,c);
 const cyl=(m,x,y,z,r,h,axis=0)=>put(new T.CylinderGeometry(r,r,h,32),m,x,y,z,axis===2?Math.PI/2:0,0,axis===1?Math.PI/2:0);
 const rod=(m,a,b,r)=>{let v=new T.Vector3(...a),u=new T.Vector3(...b),p=v.clone().lerp(u,.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());put(new T.CylinderGeometry(r,r,v.distanceTo(new T.Vector3(...b)),8).applyQuaternion(q),m,...p.toArray())};
 // Horizon reflection, dust, worn edges and dried mud on the lower panels.
 const env=document.createElement('canvas');env.width=1024;env.height=512;
 let ec=env.getContext('2d'),sky=ec.createLinearGradient(0,0,0,512);
 [[0,'#28578e'],[.38,'#84b0d5'],[.5,'#f8f4ec'],[.51,'#c0ab90'],[1,'#594e46']].forEach(([s,c])=>sky.addColorStop(s,c));ec.fillStyle=sky;ec.fillRect(0,0,1024,512);
 ec.fillStyle='#7c7779';for(let i=0;i<1024;i++)ec.fillRect(i,245+5*Math.sin(i*.042)+3*Math.sin(i*.14)+rand()*3,1,16);
 const reflection=new T.CanvasTexture(env);reflection.mapping=T.EquirectangularReflectionMapping;reflection.colorSpace=T.SRGBColorSpace;
 for(const m of [body,light,glass,lamp,rim,metal]){m.envMap=reflection;m.envMapIntensity=m===glass?1.15:.52}
 glass.metalness=.52;glass.roughness=.11;glass.color.set(0x637883);body.roughness=.48;body.metalness=.18;
 const worn=document.createElement('canvas');worn.width=worn.height=512;let wc=worn.getContext('2d');
 wc.fillStyle='#dfd9c8';wc.fillRect(0,0,512,512);
 for(let i=0;i<2500;i++){let x=rand()*512,y=rand()*512;wc.fillStyle=rand()<.5?'#fff7d614':'#76573612';wc.fillRect(x,y,rand()*40,rand()*13)}
 for(let i=0;i<32000;i++){let x=rand()*512,y=512*(1-rand()**3),r=rand()**4*4+.25;wc.fillStyle=rand()<.35?'#66433352':'#ffeed992';wc.fillRect(x,y,r,r*rand()*1.7)}
 for(let i=0;i<160;i++){let x=rand()*512,y=rand()*512;wc.fillStyle='#57433552';wc.fillRect(x,y,rand()*28,.75);wc.fillStyle='#fff6df6e';wc.fillRect(x,y+1,rand()*23,.7)}
 body.map=new T.CanvasTexture(worn);light.map=body.map;
 const tread=mat(0x393632),trim=mat(0x363636,.47),tan=mat(0xb8a285),brass=mat(0x92673d,.36,.54);
 const ring=(m,x,y,z,R,r,a=0,b=0)=>put(new T.TorusGeometry(R,r,8,40),m,x,y,z,a,b);
 const hose=(points,r,m)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),18,r,7,false),m,0,0,0);
 // Radiator, wiring loom, intake hose, clamps, filler caps, accessory belt.
 box(dark,0,.982,1.783,1.29,.37,.099,0,0,0,.02);
 for(let i=-18;i<=18;i++)box(metal,i*.032,1.169,1.789,.008,.01,.088);
 cyl(brass,.29,1.186,1.782,.046,.026);
 hose([[-.59,1.127,1.49],[-.45,1.229,1.48],[-.34,1.245,1.29],[0,1.19,1.24]],.059,rub);
 for(let i=0;i<9;i++)ring(trim,-.45+i*.014,1.23+i*.002,1.48-i*.021,.059,.006,0,-.6);
 hose([[.47,1.14,1.775],[.372,1.225,1.59],[.233,1.194,1.52]],.034,dark);
 for(let i=0;i<5;i++)hose([[.55,1.13,1.5+i*.026],[.37,1.18,1.42+i*.04],[.2,1.14,1.23+i*.073]],.008,i===1?red:rub);
 for(let i of [-1,1]){cyl(metal,.12*i,1.014,1.689,.091,.048,2);cyl(rim,.12*i,1.014,1.72,.022,.022,2)}
 box(tan,.53,1.13,1.3,.19,.075,.208,0,0,0,.025);cyl(dark,.53,1.18,1.3,.044,.035);
 // Stamped underside of the open hood
 const pitch=-1.12;
 for(let s of [-1,1]){
 box(body,s*.628,1.652,1.115,.053,.075,1.017,pitch);
 rod(body,[s*.58,2.069,1.307],[s*.155,1.29,.94],.032);
 box(trim,s*.513,1.216,.94,.14,.045,.09,pitch);
 for(let y of [1.128,1.741])box(trim,s*.89,y,.30,.027,.033,.806);
 for(let y of [.61,1.12])box(trim,s*.865,y,-.485,.025,.019,2.42);
 box(dark,s*.883,.873,-.129,.013,.49,.013);
 box(trim,s*.88,1.436,-.17,.025,.639,.079);
 box(body,s*.886,.87,.305,.024,.49,.845,0,0,0,.012);
 box(trim,s*.907,.989,.06,.032,.041,.143,0,0,0,.013);
 cyl(metal,s*.907,.912,.065,.018,.023,1);
 box(roof,s*.875,1.443,-1.003,.023,.52,.053);
 box(roof,s*.846,1.79,-.62,.047,.043,2.59);
 rod(trim,[s*.94,1.273,.715],[s*.942,1.456,.686],.018);
 box(glass,s*1.018,1.32,.748,.147,.204,.013,0,-s*.24,0,.006);
 ring(rim,s*.596,1.012,2.002,.115,.009);
 for(let j=-5;j<=5;j++)box(rim,s*.596+j*.018,1.012,2.001,.004,2*Math.sqrt(.011-.000324*j*j),.004);
 box(trim,s*.679,.568,2.147,.183,.18,.112,0,0,0,.027);
 ring(metal,s*.651,.443,2.139,.058,.012);
 for(let z of [-1.24,1.28]){
 ring(rub,s*1.055,.406,z,.321,.077,0,Math.PI/2);
 ring(tread,s*1.129,.406,z,.335,.004,0,Math.PI/2);
 ring(tread,s*1.12,.406,z,.285,.006,0,Math.PI/2);
 ring(rim,s*1.129,.406,z,.218,.012,0,Math.PI/2);
 for(let i=0;i<40;i++){
 const a=i*Math.PI/20,co=Math.cos(a),si=Math.sin(a);
 box(tread,s*1.076,.406+.384*co,z+.384*si,.082,.044,.042,a,s*.23);
 if(i%8===0)cyl(rim,s*1.14,.406+.094*co,z+.094*si,.015,.033,1);
 }
 }
 }
 rod(dark,[.815,1.081,.93],[.855,2.201,.86],.005);
 for(let j=0;j<32;j++){const a=j*Math.PI/16;box(tread,.403*Math.sin(a),1.04+.403*Math.cos(a),-2.07,.052,.039,.32,0,0,-a)}
 box(dark,0,.45,0,1.38,.23,3.72);
 box(body,0,.81,-.48,1.71,.59,2.79,0,0,0,.065);
 box(roof,0,1.42,-.91,1.72,.78,1.95,0,0,0,.075);
 box(roof,0,1.82,-.63,1.78,.135,2.65,0,0,0,.052);
 box(glass,0,1.427,.775,1.66,.708,.055,-.32);
 box(body,0,1.09,.86,1.74,.15,.24);
 box(body,0,.694,1.34,1.5,.37,1.1);
 box(dark,0,.91,1.36,1.34,.12,.9);
 box(metal,0,1.03,1.32,.62,.22,.68,0,0,0,.06);
 for(let i=-3;i<=3;i++){box(rub,0,1.15,1.32+i*.076,.48,.034,.043);box(dark,i*.115,.91,1.94,.073,.36,.028,0,0,0,.015)}
 box(body,0,.9,1.878,1.49,.58,.121,0,0,0,.042);
 box(rub,0,.56,2.025,1.94,.19,.21,0,0,0,.04);
 box(rub,0,.57,-1.978,1.91,.18,.23);
 box(metal,0,.55,2.14,.43,.128,.02);
 const angle=-1.12;
 box(light,0,1.684,1.189,1.462,.083,1.15,angle,0,0,.035);
 box(body,0,1.70,1.145,1.35,.046,1.032,angle);
 for(let s of [-1,1]){
 box(roof,s*.843,1.44,.766,.10,.77,.09,-.32);
 box(trim,s*.845,1.43,.667,.056,.648,.129,-.28);
 box(body,s*.845,1.133,.757,.073,.064,.313);
 box(roof,s*.852,1.68,.606,.069,.143,.17);
 box(trim,s*.871,1.435,.685,.042,.61,.065);
 box(body,s*.85,1.31,.34,.057,.976,1.01,0,0,0,.024);
 box(glass,s*.884,1.44,.293,.019,.565,.795,0,0,0,.008);
 box(glass,s*.87,1.46,-.978,.014,.475,1.414);
 box(rub,s*.904,1.446,.56,.024,.56,.023);
 for(let yy of [.72,.97]){box(metal,s*.89,yy,.726,.032,.061,.118);cyl(rub,s*.91,yy,.742,.013,.084)}
 for(let j=0;j<5;j++)box(dark,s*.818,1.026,1.12+j*.054,.012,.081,.021);
 rod(rub,[s*.15,1.114,.935],[s*.694,1.22,.869],.014);
 
 box(metal,s*.882,.55,.04,.18,.071,1.51);
 box(rub,s*1.018,1.32,.69,.164,.224,.112,0,-s*.24,0,.038);
 rod(rub,[s*.84,1.13,.68],[s*1.02,1.29,.69],.022);
 box(body,s*.755,.93,1.412,.121,.43,1.02);
 box(rub,s*.53,1.022,1.39,.289,.186,.511);
 cyl(dark,s*.596,1.012,1.949,.141,.045,2);cyl(lamp,s*.596,1.012,1.98,.114,.037,2);
 cyl(amber,s*.594,.776,1.95,.058,.043,2);
 box(red,s*.681,.88,-1.89,.174,.19,.048);
 for(let z of [-1.24,1.28]){
 cyl(dark,0,.398,z,.078,1.8,1);
 box(rub,s*.89,.894,z,.355,.101,.835,0,0,0,.034);
 for(let k of [-1,1])box(rub,s*.89,.755,z+k*.456,.35,.096,.323,k*.98);
 const x=s*.934;
 cyl(rub,x,.406,z,.403,.29,1);cyl(dark,s*1.085,.406,z,.296,.02,1);
 cyl(rim,s*1.098,.406,z,.235,.023,1);cyl(metal,s*1.115,.406,z,.163,.021,1);cyl(rim,s*1.138,.406,z,.067,.061,1);
 for(let j=0;j<32;j++){let t=j*Math.PI/16;box(rub,x,.406+.403*Math.cos(t),z+.403*Math.sin(t),.314,.035,.052,t,0,(j%2-.5)*.042);
 if(j%4===0)cyl(dark,s*1.121,.406+.188*Math.cos(t),z+.188*Math.sin(t),.034,.027,1)}
 }
 rod(metal,[s*.61,1.073,1.72],[s*.61,2.063,1.32],.009);
 }
 cyl(rub,0,1.04,-2.067,.406,.306,2);cyl(rim,0,1.04,-2.23,.213,.026,2);
 box(glass,0,1.445,-1.887,1.502,.508,.025);
 // Roof basket, tied-down field case and auxiliary lamps.
 for(let s of [-1,1]){
 for(let j of [-1.53,.12])box(trim,s*.682,1.92,j,.109,.118,.148,0,0,0,.019);
 for(let y of [1.979,2.091])rod(trim,[s*.746,y,-1.68],[s*.746,y,.28],.018);
 for(let j=-1.68;j<=.28;j+=.32)rod(trim,[s*.746,1.979,j],[s*.746,2.091,j],.012);
 cyl(trim,s*.414,.751,2.064,.092,.103,2);cyl(lamp,s*.414,.751,2.12,.078,.013,2);
 for(let i=-1;i<=1;i++)box(trim,s*.414,.751+i*.041,2.131,.148,.007,.009);
 box(rub,s*.92,.398,-1.71,.288,.37,.029,-.097);
 }
 for(let j of [-1.68,.28])rod(trim,[-.746,2.091,j],[.746,2.091,j],.018);
 for(let i=0;i<11;i++)rod(trim,[-.75,1.977,-1.68+i*.196],[.75,1.977,-1.68+i*.196],.017);
 box(mat(0x77715a),.136,2.14,-.985,1.015,.293,.638,0,0,0,.042);
 box(roof,.136,2.286,-.985,1.04,.053,.651,0,0,0,.023);
 for(let x of [-.17,.441]){
 box(tan,x,2.321,-.985,.041,.011,.671);
 for(let z of [-1.314,-.657])box(tan,x,2.154,z,.041,.337,.013);
 }
 const plate=document.createElement('canvas');plate.width=384;plate.height=172;const pc=plate.getContext('2d');
 pc.fillStyle='#e1ddcd';pc.fillRect(0,0,384,172);pc.fillStyle='#314a64';pc.textAlign='center';pc.font='bold 33px serif';pc.fillText('NEVADA',192,36);pc.font='bold 84px monospace';pc.fillText('784 RVL',192,126);pc.font='19px sans-serif';pc.fillText('THE SILVER STATE',192,157);
 const pt=new T.CanvasTexture(plate);pt.colorSpace=T.SRGBColorSpace;const pm=mat(0xffffff);pm.map=pt;box(pm,0,.55,2.154,.35,.145,.004);
 for(const [m,geos] of batches){if(csm)csm.setupMaterial(m);const o=new T.Mesh(mergeGeometries(geos),m);o.castShadow=o.receiveShadow=true;g.add(o)}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;let ctx=canvas.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#140e0aca');gr.addColorStop(.55,'#25160674');gr.addColorStop(1,'#26150700');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
 const shade=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false});
 function occlude(x,z,w,d){const mesh=new T.Mesh(new T.PlaneGeometry(w,d),shade);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.022,z);g.add(mesh)}
 occlude(0,0,3.62,6.09);for(let x of [-.934,.934])for(let z of [-1.24,1.28])occlude(x,z,.86,1.08);
}
