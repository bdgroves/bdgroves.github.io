/* node drive-tests.mjs : the road, the handling, the breakdown and the words. */
import * as L from './src/drive-line.js';
import {CAPTIONS,SIGNS,LAST,ARRIVE} from './src/drive-words.js';
import {SLAB} from './src/drive-slab.js';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
for(let z=-249;z<=120;z+=1)ok(Math.abs(L.roadX(z)-.6*Math.sin(z*.018))<1e-9,'track matches the walking game at '+z);
for(let z=L.START;z<0;z+=5){const a=(L.roadX(z+2)-2*L.roadX(z)+L.roadX(z-2))/4;ok(Math.abs(a)<1/120,'bend too tight at '+z)}
let was=0;for(let z=L.START;z<=0;z+=10){const m=L.clockAt(z);ok(m>=was,'clock runs backwards at '+z);was=m}
ok(Math.abs(L.clockAt(L.START)-412)<1&&Math.abs(L.clockAt(0)-870)<.01,'leaves at 06:52, stops at 14:30');
const run=(input,dt=1/60,limit=1200)=>{const c=L.newCar();let t=0,wide=0;while(!L.coastDue(c)&&t<limit){const i=input(c,t);for(let k=0;k<2;k++)L.step(c,dt/2,i);t+=dt;wide=Math.max(wide,c.off)}return {c,t,wide}};
for(const dt of [1/120,1/60,1/30,1/20]){const r=run(c=>({gas:.94,steer:L.assist(c)}),dt);ok(r.wide<.5,'cruise leaves the ruts at dt '+dt+': '+r.wide);ok(r.t>120&&r.t<260,'cruise takes '+r.t.toFixed(0)+' s')}
{const r=run(c=>({gas:1,steer:c.v>1&&c.off<7?L.assist(c,.38):0}));ok(r.wide<2.2,'hands off drifts to '+r.wide.toFixed(2))}
{const r=run(c=>({gas:0,steer:0}),1/60,20);ok(r.c.v===0,'does not creep with no gas')}
{const c=L.newCar();c.v=14;for(let i=0;i<120;i++)L.step(c,1/60,{gas:1,steer:1});ok(c.h<L.roadHeading(L.START)-.2,'right on the wheel turns right (west, heading south)')}
{const c=L.newCar();c.v=14;let t=0;while(c.v>0&&t<9){L.step(c,1/60,{brake:1});t+=1/60}ok(t<2.4,'stops from 31 mph in '+t.toFixed(1)+' s')}
// Wherever and however fast the engine quits, you stop on the same spot.
let seed=5;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let i=0;i<4000;i++){
 const c=L.newCar(-L.COAST);c.v=.2+R()*17;c.z=-Math.max(15.5,c.v*c.v/(2*L.COAST)*(.93+.07*R()));c.x=L.roadX(c.z)+(R()-.5)*6;c.h=(R()-.5)*.5;
 if(!L.coastDue(c))continue;const p=L.coastPath(c),e=p.at(p.time+1);
 ok(Math.hypot(e.x,e.z)<1e-6&&e.v===0&&e.h===0,'stops at the Jeep');ok(p.time>3&&p.time<45,'coast lasts '+p.time.toFixed(1)+' s from '+c.v.toFixed(1));
 let last=p.at(0);for(let t=.1;t<p.time;t+=.1){const q=p.at(t);if(Math.hypot(q.x-last.x,q.z-last.z)>p.v0*.1*1.15+.01){ok(false,'jump in the coast');break}last=q}
}
ok(Math.abs(Math.hypot(SLAB.x,SLAB.z)-60)<.5&&SLAB.x>L.roadX(-60)+.83,'slab is sixty metres back, off the left-hand rut');
for(const [k,list] of Object.entries(CAPTIONS)){for(let i=1;i<list.length;i++)ok(list[i][0]-list[i-1][0]>=85,k+' captions too close at '+list[i][0]);for(const [z,t] of list)ok(z>L.START&&z<-650&&t.length<90,'caption '+t)}
for(const f of ['belt','fuel','hose','spark','tyre'])ok(SIGNS[f]&&LAST[f]&&ARRIVE[f],'words for '+f);
console.log(n-bad+' of '+n+' checks pass');process.exit(bad?1:0);
