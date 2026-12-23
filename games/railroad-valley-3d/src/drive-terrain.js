/* The Drive In: the same valley, with the two-track carried on north past
   where the walking game lets it fade. Wraps terrain.js and changes nothing in it.
   WebGL only: the match cut needs both pages drawn by the same renderer. */
import {loadTerrainData,createTerrain as base} from './terrain.js?base=5';
import {roadGLSL} from './drive-line.js';
export {loadTerrainData};
const swap=(s,a,b)=>{if(!s.includes(a))throw Error('terrain.js changed: '+a.slice(0,40));return s.replaceAll(a,b)};
export async function createTerrain(scene,data,gpu,csm){
 const ground=await base(scene,data,gpu,csm);
 if(gpu)return ground;
 const mat=ground.group.children[0].material,before=mat.onBeforeCompile;
 mat.onBeforeCompile=(s,r)=>{
  before.call(mat,s,r);
  let f=s.fragmentShader;
  f=swap(f,'float trackMask(){',roadGLSL+`
float gAcross;
float ruts(){
 float w=clamp(fwidth(gAcross),0.,1.2),t=abs(abs(gAcross)-.83);
 return (1.-smoothstep(.13-min(w,.1),.36+w,t))/(1.+w*.9);
}
float along(){return 1.-smoothstep(18.,110.,vTerrainWorld.z);}
float trackMask(){return ruts()*along();}
float oldTrackMask(){`);
  f=swap(f,'vec3 landColor=macroColor();','gAcross=roadAcross(vTerrainWorld);\n vec3 landColor=macroColor();');
  // Lighter where the ground has been turned to dust, scuffed for a width either side.
  f=swap(f,'landColor*=1.-trackMask()*(.16+tread*.17);',`
   float rm=trackMask(),band=(1.-smoothstep(1.05,2.7+fwidth(gAcross),abs(gAcross)))*along();
   float crown=(1.-smoothstep(.12,.42,abs(gAcross)))*along()*fade;
   float lum=dot(landColor,vec3(.3,.55,.15));
   landColor=mix(landColor,mix(vec3(lum),landColor,.6)*vec3(1.30,1.21,1.08),band*.55);
   landColor*=1.-crown*.13;
   float flat_=dot(macroColor(),vec3(.3,.55,.15));
   landColor=mix(landColor,mix(vec3(flat_)*vec3(1.16,1.0,.82),landColor*1.2,.22)*1.34,rm*.86);
   landColor*=1.-rm*tread*.15*fade;`);
  f=swap(f,'abs(abs(vTerrainWorld.x-.6*sin(vTerrainWorld.z*.018))-.83)','abs(abs(gAcross)-.83)');
  f=swap(f,'dn.xy*=1.08*fade;','dn.xy*=1.08*fade*(1.-.72*trackMask());');
  s.fragmentShader=f;
 };
 mat.customProgramCacheKey=()=>'rvTerrainDriveIn2';
 return ground;
}
