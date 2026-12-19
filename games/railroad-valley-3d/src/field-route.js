// Local walkable landmarks are separate from the long-distance survival network.
// Positions use the same metre offsets as the Jeep. North is negative Z.
export const loop=[
 ['Line pole',-23,-29,'Old glass','A blue insulator, still wired to a crossarm. The pole has been cut back twice. Below the lowest climbing spike, a square of aluminium has been tacked over a much older square.','Gate'],
 ['Gate',-53,-11,'The wire gate','A loop of baling wire holds the gate shut. Three different knots, three different gauges. You can tell which one was wound by a person wearing gloves.','Test box'],
 ['Test box',-31,28,'The test box','Someone has written on the inside of the door in pencil. “Bad pair. Good in the morning.” You remember the sound of the Jeep ticking as it cooled. For a moment you can still hear it.','Jeep']
];
export const distance=(p,x,z)=>Math.hypot(p[1]-x,p[2]-z);
export const bearing=(x,z)=> (Math.atan2(x,-z)*180/Math.PI+360)%360;
export const angleDiff=(a,b)=>((a-b+540)%360)-180;
export const metres=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(2)+' km';
export function localStop(x,z){
 return loop.find(p=>distance(p,x,z)<3.6);
}
export function fieldBlocked(x,z){
 return Math.hypot(x+23,z+29)<.44 ||
  (Math.abs(x+31)<.57&&Math.abs(z-28)<.48) ||
  (Math.abs(x+53)<.31&&Math.abs(z+11)<6.18);
}
export function waypointList(stops,inside=false){
 if(inside)return [['Ladder',0,-1.2],['Bay entrance',.25,-15],['Bottle run',0,-42],['End of the work',-.2,-100]];
 return [stops[0],...loop,...stops.slice(1)];
}
export function navText(p,x,z,yaw){
 const h=(360-yaw*180/Math.PI%360)%360;
 const s=['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8];
 const deg=String(Math.round(h)%360).padStart(3,'0');
 const delta=angleDiff(bearing(p[1]-x,p[2]-z),h);
 const d=distance(p,x,z);
 return [deg+'° '+s, p[0]+' · '+metres(d),d<3.6?'Here':Math.abs(delta)<6?'Ahead':(delta<0?'← ':'→ ')+Math.round(Math.abs(delta))+'°'];
}
// Separate real-time playback speed from the story costs computed per metre.
export function stride(dt,forward,side,yaw,pace,fast,crouch,story){
 const amount=Math.hypot(forward,side);
 const ds=Math.min(.13,Math.max(0,dt))*(crouch ? .98:fast?(story?3.8:6.6):1.8)*pace/Math.max(1,amount);
 return [ds*(side*Math.cos(yaw)-forward*Math.sin(yaw)),-ds*(forward*Math.cos(yaw)+side*Math.sin(yaw))];
}
export function analogue(x,y){
 const len=Math.hypot(x,y);
 if(len<.105)return [0,0];
 const t=Math.min(1,(len-.105)/.895)/len;
 return [x*t,y*t];
}
