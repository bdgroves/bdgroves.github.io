/* The Drive In: where the two-track runs, and how the Jeep handles on it.
   No three.js in here, so drive-tests.mjs can check it in Node.
   Metres from the breakdown. +X is east, +Z is south; you drive south to (0,0). */
export const START=-2950,GUARD=-2300,WASHBOARD=[-1480,-1270],WHEELBASE=2.52;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ss=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
export {clamp,ss};
// Close to the Jeep this is exactly the line the walking game already paints.
export function roadX(z){
 const e=z<0?ss(250,900,-z):0;
 return .6*Math.sin(z*.018)+(e?e*(70*Math.sin(z*.0021+.4)+22*Math.sin(z*.0063+1.3)+7*Math.sin(z*.0137)):0);
}
export const roadSlope=z=>(roadX(z+1)-roadX(z-1))/2;
export const roadHeading=z=>Math.atan(roadSlope(z));
/* Distance across the road, east positive. */
export function across(x,z){const d=roadSlope(z);return (x-roadX(z))/Math.sqrt(1+d*d)}
export const roadGLSL=`
float roadX(float z){
 float e=z<0.?smoothstep(250.,900.,-z):0.;
 return .6*sin(z*.018)+e*(70.*sin(z*.0021+.4)+22.*sin(z*.0063+1.3)+7.*sin(z*.0137));
}
float roadAcross(vec3 p){
 float d=(roadX(p.z+1.)-roadX(p.z-1.))*.5;
 return (p.x-roadX(p.z))*inversesqrt(1.+d*d);
}`;
/* Clock, in minutes after midnight. Gold light lasts for the first part of the
   road, then the day runs on until 14:30, when the story says the Jeep stops. */
export function clockAt(z){
 const p=clamp((z-START)/-START,0,1);
 if(p<.4)return 412+62*(p/.4);
 const t=clamp((p-.4)/.555,0,1);return 474+396*(.41*t+.59*t*t);
}
/* Forward is (sin h, cos h): h=0 faces south. Steer +1 is a right turn. */
export const newCar=(z=START)=>({x:roadX(z),z,h:roadHeading(z),v:0,yaw:0,steer:0,dist:0,slip:0,rough:0,off:0,shock:0,ax:0});
export function assist(c,strength=1){
 const look=7+c.v*.85,tz=c.z+look*Math.cos(roadHeading(c.z)),tx=roadX(tz);
 let e=Math.atan2(tx-c.x,tz-c.z)-c.h;e=Math.atan2(Math.sin(e),Math.cos(e));
 return clamp(-e*3.1*strength,-1,1);
}
export function step(c,dt,{gas=0,brake=0,steer=0}){
 const off=Math.abs(across(c.x,c.z));c.off=off;
 const rough=ss(1.9,5,off),top=(17.2-6.4*rough-8*ss(110,160,off))*(gas>0?.35+.65*gas:1),was=c.v;
 c.rough=rough;
 if(brake>0){
   if(c.v>.25)c.v=Math.max(0,c.v-8.2*brake*dt);
   else c.v=Math.max(-3.4,c.v-2.4*brake*dt);
 }else if(gas>0){
   c.v+=(c.v<0?6:3.7*gas*(1-Math.pow(clamp(c.v/top,0,1.4),1.7)))*dt;
 }else c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),(.55+.018*c.v*c.v*.12+.9*rough)*dt);
 if(c.v>top)c.v-=(c.v-top)*1.6*dt;
 c.steer+=clamp(steer-c.steer,-3.6*dt,3.6*dt);
 // The faster you go the less wheel you need, and loose ground gives way first.
 const angle=c.steer*(.075+.50/(1+Math.pow(Math.abs(c.v)/5.2,2))),want=c.v*Math.tan(angle)/WHEELBASE;
 const grip=(5.4-1.5*rough)/Math.max(1,Math.abs(c.v)),target=-clamp(want,-grip,grip);
 c.yaw+=(target-c.yaw)*(1-Math.exp(-dt*6.5));
 c.h+=c.yaw*dt;
 c.slip+=(c.yaw*c.v*.0135-c.slip)*(1-Math.exp(-dt*5));
 const dir=c.h-c.slip;
 c.x+=Math.sin(dir)*c.v*dt;c.z+=Math.cos(dir)*c.v*dt;c.dist+=c.v*dt;
 if(c.z<START-30){c.z=START-30;c.v=Math.max(0,c.v)}
 c.ax+=((c.v-was)/Math.max(dt,1e-4)-c.ax)*(1-Math.exp(-dt*8));
 return c;
}
/* The engine is gone and you roll. A smooth path from here to the exact spot
   the walking game starts from, slowing evenly so it always stops there. */
export const COAST=.78;
export const coastDue=c=>{const d=Math.hypot(c.x,c.z);return c.z>-1000&&(d<=Math.max(16,c.v*c.v/(2*COAST)))};
export function coastPath(c){
 const d=Math.hypot(c.x,c.z),k=d*1.02,n=160,a=[Math.sin(c.h)*k,Math.cos(c.h)*k],P=[];let len=0;
 for(let i=0;i<=n;i++){
   const t=i/n,t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h3=t3-t2;
   const x=h0*c.x+h1*a[0]+h3*k*.0108,z=h0*c.z+h1*a[1]+h3*k;
   if(i)len+=Math.hypot(x-P[i-1].x,z-P[i-1].z);P.push({x,z,s:len});
 }
 const v0=Math.max(c.v,1.6);
 return {len,v0,a:v0*v0/(2*len),time:2*len/v0,at(t){
   if(t>=this.time)return {x:0,z:0,h:0,v:0,s:len};
   t=Math.max(0,t);const s=v0*t-this.a*t*t/2,v=Math.max(0,v0-this.a*t);
   let lo=0,hi=n;while(hi-lo>1){const m=lo+hi>>1;if(P[m].s<=s)lo=m;else hi=m}
   const p=P[lo],q=P[hi],f=clamp((s-p.s)/Math.max(1e-6,q.s-p.s),0,1);
   const r=P[Math.max(0,lo-1)],u=P[Math.min(n,hi+1)];
   return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,h:v<.02&&lo>n-3?0:Math.atan2(u.x-r.x,u.z-r.z),v,s};
 }};
}
/* Height of the bump under a wheel, in metres. Two-track, washboard, open ground. */
export function bump(x,z,rough){
 const w=ss(WASHBOARD[0],WASHBOARD[0]+25,z)*(1-ss(WASHBOARD[1]-25,WASHBOARD[1],z));
 return (.011+.021*rough)*(Math.sin(z*.93+x*.4)+Math.sin(z*1.71+1.3)*.7+Math.sin(x*1.37+z*.21)*.8)+w*.019*Math.sin(z*7.4);
}
