import assert from 'node:assert/strict';
import {testRules as r,story} from './src/field-story.js';
let count=0;const check=(name,fn)=>{fn();console.log('PASS',name);count++};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,[a,b].join(' vs '));
let seed=128005;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
check('The shared starting state (before a traveller is applied) is 9 L, one litre in the canteen',()=>{for(const k of ['nobody','eventually','soon']){let p=r.reset(k);assert.equal(p.water,9);assert.equal(p.canteen,1);assert.equal(p.hydration,0);assert.equal(r.run().expected.key,k)}});
check('Walking consumes water and raises heat; resting in shade costs less',()=>{let p=r.reset();r.advance(1,'walk');let used=9-p.water,core=p.core;assert.ok(used>0&&core>0);p=r.reset();r.advance(1,'shade');assert.ok(9-p.water<used&&p.core<core)});
check('Clock advances across midnight exactly and negative time is rejected',()=>{let p=r.reset();p.clock=23.75;r.advance(.5,'rest');near(p.clock,.25);assert.equal(p.day,2);assert.throws(()=>r.advance(-1,'rest'))});
check('Forecast does not mutate the current trip',()=>{let p=r.reset();let old=JSON.stringify(p);r.forecast(3,'walk');assert.equal(JSON.stringify(p),old)});
check('Water cannot exceed container capacity; no negative or non-finite values',()=>{let p=r.reset();near(r.collectWater(100),13);near(p.water,22);near(r.collectWater(4),0);assert.ok(p.canteen>=0&&p.canteen<=1)});
check('Sips conserve total water + hydration and cannot be spammed past buffer cap',()=>{let p=r.reset();near(r.sip(),.25);near(p.water,8.75);near(p.hydration,.25);near(r.sip(),.25);near(r.sip(),0);near(p.water+p.hydration,9);r.advance(.25,'walk');assert.ok(p.hydration<.5&&p.water>=0)});
check('A real drink restores some clarity after a refill and dehydration',()=>{let p=r.reset();p.water=0;p.canteen=0;p.dry=4;r.collectWater(1);const before=r.lucidity();assert.ok(r.sip()>0);assert.ok(r.lucidity()>before);assert.ok(p.dry<4)});
check('Death stops arbitrarily long actions, with finite values',()=>{let p=r.reset();p.water=0;p.canteen=0;r.advance(72,'walk');assert.ok(r.dead());assert.ok(p.day<4);assert.ok(p.water>=0);const old=p.clock;r.advance(2,'rest');near(p.clock,old)});
check('Nobody means zero Jeep rescue probability; no phantom underground rescue',()=>{let p=r.reset('nobody');for(let i=0;i<40;i++){r.advance(.5,'shade');assert.equal(r.rescueChancePerHour(),0)}p=r.reset('soon');p.underground=true;p.searchHeat=50;assert.equal(r.rescueChancePerHour(),0)});
check('Every rolled stash is accessible through an implemented location; no duplicated source IDs',()=>{const allowed=new Set(['cache','headframe','homestead','mill_s','mill_n','trough','tank_e','well','baj_e','sensor']);for(let i=0;i<500;i++){r.reset();const keys=Object.keys(r.run().caches);assert.ok(keys.length===5||keys.length===6);assert.ok(keys.every(k=>allowed.has(k)))}});
check('Original carrier reveals the frequency only after repeated observations or the logbook',()=>{let p=r.reset();for(let i=0;i<3;i++)r.carrierLine();assert.ok(!p.threads.includes('freq'));r.carrierLine();assert.ok(p.threads.includes('freq'));for(const k of ['log','coords','daughter','tended','serial','sensor'])r.pickUp(k);r.carrierLine();assert.ok(p.threads.includes('digits'))});
// Minimal DOM and browser storage fixture for exercising the actual story UI callbacks.
const items=new Map(),events=new Map(),stored=new Map();
class El{
 constructor(id=''){this.id=id;this.textContent='';this.value='';this.children=[];this.open=false;this.disabled=false}
 set innerHTML(s){this.html=s;this.children=[];for(const m of s.matchAll(/id="([^"]+)"/g))items.set(m[1],new El(m[1]))}
 get innerHTML(){return this.html||''}append(e){this.children.push(e)}showModal(){this.open=true}close(){this.open=false}
}
for(const id of ['folio','storyBar','time','meter','action'])items.set(id,new El(id));
globalThis.document={getElementById:id=>items.get(id),createElement:()=>new El(),body:{dataset:{},classList:{toggle(){}}}};
globalThis.localStorage={setItem:(k,v)=>stored.set(k,v),getItem:k=>stored.get(k)??null};
globalThis.window={};globalThis.addEventListener=(k,v)=>events.set(k,v);
const stops=[['Jeep',0,0,-4,5,0,0],['South windmill',4110,12484,-12,14,0,0],['Homestead',6466,5792,-4,15,0,0],['Stock tank',1974,9962,-4,6,0,0],['Cattle',3612,8163,-3,8,0,0],['North windmill',-4615,-11925,7,15,0,0],['Cairn',8353,-8775,-2,4,0,0],['Headframe',14776,-5764,12,6,0,0]];
let pos,fx=0;const g=story(a=>{if(typeof a==='number')a=stops[a];return pos={x:a[1]+a[3],z:a[2]+a[4],yaw:a[5],pitch:a[6]}},stops,()=>{},()=>{},p=>{pos=p},()=>{fx++},()=>0);
const click=(prefix)=>{const e=items.get('folio').children.find(e=>e.innerHTML.startsWith(prefix));assert.ok(e,'Button not present: '+prefix+'; available '+items.get('folio').children.map(e=>e.innerHTML.slice(0,50)));assert.ok(!e.disabled,'disabled: '+prefix);e.onclick()};
const action=()=>items.get('action').onclick();
check('Story UI starts a nine-litre run and shows a real inventory drink',()=>{g.ready();action();click('Begin the story');click('You know this country');click('You called your sister');click('Look around');let p=r.state();assert.equal(p.water,9);items.get('canteen').onclick();click('Drink up to 250 mL');assert.equal(fx,1);assert.ok(p.water<9&&p.hydration>0)});
check('Walking beyond the original 45 m limit consumes real supplies and changes site',()=>{let p=r.state(),w=p.water,h=p.clock;g.walked({x:100,z:0,yaw:0,pitch:0},pos,0,4000);assert.equal(p.at,'field');assert.ok(p.clock>h&&p.water<=w&&p.walked>.1);action();assert.ok(!items.get('folio').children.some(e=>e.innerHTML.startsWith('AM radio')));click('Look around');g.walked({x:-4,z:5,yaw:0,pitch:0},p.position,0,8000);assert.equal(p.at,'jeep')});
check('AM tuning and a 5-minute listen charge battery and store a clue observation',()=>{const p=r.state();p.clock=21;action();click('AM radio');click('1530 kHz');const b=p.battery,h=p.clock;click('Listen for 5 minutes');assert.equal(p.battery,b-1);assert.ok(p.clock>h);assert.equal(p.carrierHits,1);click('Look around')});
check('Travel reaches the original cairn and reading all three pages unlocks coordinates',()=>{const p=r.state();p.clock=6;p.water=9;p.canteen=1;p.core=0;p.hydration=0;action();click('Travel');click('Cairn');assert.equal(p.at,'cache');action();click('Open the logbook');for(const prefix of ['THE EARLY','THE MIDDLE','THE LAST']){click(prefix);click('Continue')}assert.ok(p.threads.includes('coords'));assert.equal(p.readPages.length,3);click('Take the four AAs');assert.equal(p.batteries,true);click('Look around')});
check('Underground access is gated by the notebook and sensor, and the tap fills only to capacity',()=>{const p=r.state();p.threads.push('camera','sensor','lidopen');p.at='lid';p.position={x:-3546,z:1159,yaw:0,pitch:0};p.water=6;p.canteen=1;p.core=0;action();click('Examine the steel plate');click('Return down the ladder');assert.ok(g.underground());click('Look around');g.walked({x:5,z:-15,yaw:0,pitch:0},p.position,0,12000);action();click('Turn the standpipe tap');near(p.water,22);assert.ok(p.threads.includes('tap'));click('Look around')});
check('Walking the bottle gallery and finding the folded jacket preserve original mystery',()=>{const p=r.state();g.walked({x:0,z:-60,yaw:0,pitch:0},p.position,0,16000);action();click('Examine the bottle bases');assert.ok(p.threads.includes('below'));click('Look around');g.walked({x:0,z:-103,yaw:0,pitch:0},p.position,0,20000);action();click('Inspect the folded jacket');click('Continue');click('Read the last notebook');assert.ok(p.threads.includes('answer'));assert.ok(!p.threads.includes('north'));click('Look around');events.get('pagehide')();assert.equal(JSON.parse(stored.get('railroad.valley.signal.field.1')).player.underground,true)});
const simulationSeed=seed;
// On-foot edition. Exercise the same motion, compass and inspection functions used at runtime.
const nav=await import('./src/field-route.js');
check('Compass bearings use north = −Z, east = +X and wrap through zero',()=>{
 assert.deepEqual([[0,-1],[1,0],[0,1],[-1,0]].map(v=>nav.bearing(...v)),[0,90,180,270]);
 near(nav.angleDiff(359,1),-2);near(nav.angleDiff(1,359),2);
 assert.equal(nav.navText(['Gate',-20,0],0,0,Math.PI/2)[2],'Ahead');
});
check('Touch stick ignores drift and clamps diagonals, Shift changes pace, crouch slows it',()=>{
 assert.deepEqual(nav.analogue(.04,.05),[0,0]);near(Math.hypot(...nav.analogue(1,1)),1);
 const move=(f,r,fast=false,low=false)=>Math.hypot(...nav.stride(.1,f,r,0,1,fast,low,true));
 near(move(1,0),move(1,1));assert.ok(move(1,0,true)>move(1,0));assert.ok(move(1,0,false,true)<move(1,0));
 near(nav.stride(.1,1,0,Math.PI/2,1,false,false,true)[0],-.18)
});
check('The short loop is walkable in order with no free survival supplies or story unlocks',()=>{
 const before=stored.get('railroad.valley.signal.1');
 action();click('Trip options');click('Start another trip');click('You know');click('You called');click('Look around');
 const p=r.state(),initial=[...p.threads];let now=22000;
 for(const stop of [...nav.loop,stops[0]]){
  while(nav.distance(stop,p.position.x,p.position.z)>2.55){
    const old=p.position,yaw=Math.atan2(old.x-stop[1],old.z-stop[2]);
    const [dx,dz]=nav.stride(.1,1,0,yaw,g.pace(),true,false,true);
    const x=old.x+dx,z=old.z+dz;assert.ok(!nav.fieldBlocked(x,z));
    g.walked({x,z,yaw,pitch:0},old,0,now+=100);assert.ok(now<100000)
  }
  if(stop===stops[0])break;
  assert.equal(nav.localStop(p.position.x,p.position.z),stop);
  for(let n=0;n<2;n++){g.inspectStop(stop);click('Look around')}
 }
 assert.equal(p.at,'jeep');assert.deepEqual(p.threads,initial);
 assert.equal(p.marks.length,3);assert.equal(p.entries.filter(e=>nav.loop.some(a=>a[3]===e.title)).length,3);
 assert.ok(p.walked>.14&&p.walked<.18&&p.water<9&&p.clock>14.5);
 assert.equal(before,stored.get('railroad.valley.signal.1'));
});
check('Tuning changes the physical dial, persists and only listening consumes battery',()=>{
 const p=r.state();g.inspect('radio');items.get('tune').oninput({target:{value:'1190'}});
 assert.deepEqual(g.receiver(),[1190,100]);click('Listen');assert.deepEqual(g.receiver(),[1190,99]);click('Look around');
 g.direction(1,.25);events.get('pagehide')();
 const saved=JSON.parse(stored.get('railroad.valley.signal.field.1')).player;
 assert.equal(saved.dial,1190);near(saved.position.yaw,1);near(saved.position.pitch,.25);assert.equal(saved.marks.length,3)
});
check('Only unlocked story destinations appear in Bearings, and no remote radio in the field',()=>{
 const p=r.state();assert.ok(!g.locations().some(s=>['Dig site','The lid','Vehicle'].includes(s[0])));
 g.walked({x:-12,z:3,yaw:0,pitch:0},p.position,0,149000);assert.equal(p.at,'field');g.inspect('radio');
 assert.ok(!items.get('folio').children.some(e=>e.innerHTML.startsWith('AM radio')));click('Look around');
 assert.deepEqual(nav.waypointList(stops,true).map(a=>a[0]),['Ladder','Bay entrance','Bottle run','End of the work'])
});
console.log(count+' total regression checks passed.');

seed=simulationSeed; // Same sequence as signal-tests.mjs for direct comparison.
// Exploratory survival harness for the Stage 6 subset (not the original 37-node benchmark).
function simulate(k,strategy){
 const p=r.reset(k);const run=r.run();let rescued=false;
 function tick(h,a){r.advance(h,a);if(!r.dead()&&r.rollRescue(h))rescued=true;return !r.dead()&&!rescued}
 function leg(id){let h=r.hours(p.at,id)/r.paceFactor();r.advance(h,'walk');if(r.dead())return false;p.at=id;if(r.rollRescue(h))rescued=true;return !rescued}
 function stash(){const c=run.caches[p.at];if(!c)return true;const likely=['cache','homestead','headframe','well'].includes(p.at);const dc=r.knowsHisHabits()?(likely?6:8):(likely?9:11);if(!tick(1,r.shadeHere()==='none'?'rest':'shade'))return false;if(1+Math.floor(Math.random()*12)+5>=dc)r.collectWater(c.L*(c.intact?1:.35));return true}
 if(strategy==='cairn-route'){
   // Leave in late afternoon after a short wait; read Ray's pages, then use known water/stash sites and reach the two-track.
   if(tick(3,'shade')&&leg('cache')&&tick(1.5,'shade')){
     r.pickUp('log');r.pickUp('freq');r.pickUp('coords');
     if(stash()&&leg('homestead')&&stash()&&leg('well')){
       const w=run.water.well;if(w)r.collectWater(w.L);stash();
       if(!r.dead()&&!rescued&&leg('trough')){const w2=run.water.trough;if(w2){r.collectWater(w2.L);p.sick++}stash();if(!r.dead()&&!rescued)leg('twotrack_s')}
     }
   }
 }
 while(!r.dead()&&!rescued)tick(.5,r.shadeHere()==='none'?'rest':'shade');
 return rescued;
}
console.log('Exploratory survival trials, 500 per cell (same water/heat/rescue engine; scripted routes, not the legacy 37-node benchmark):');
for(const k of ['nobody','eventually','soon'])for(const mode of ['stay','cairn-route']){let n=0;for(let i=0;i<500;i++)n+=+simulate(k,mode);console.log(k,mode,n+'/500',String(n/5)+'%')}


// Brooks's decisions, Dec 19 2026 (production/03): different water per traveller, who-knows chosen,
// 1530 heard only at night, dice shown for every roll. Run after the trials so their seeded numbers stay comparable.
const before=count;
check('Each traveller starts with their own water: 8 L mechanic, 9 L country, 15 L over-preparer',()=>{for(const [k,L] of [['You work on your own vehicles',8],['You know this country',9],['You over-prepare',15]]){action();click('Trip options');click('Start another trip');click(k);click('You told nobody');assert.equal(r.state().water,L,k);click('Look around')}});
check('Who knows you came out here is the player\'s choice, and the choice sets the search',()=>{for(const [c,k] of [['You called your sister','soon'],['You mentioned it to the motel guy','eventually'],['You told nobody','nobody']]){action();click('Trip options');click('Start another trip');click('You know this country');click(c);assert.equal(r.run().expected.key,k,c);click('Look around')}});
check('By day the band is dead, 1530 included: a daytime listen gives no carrier observation',()=>{const p=r.state();p.clock=13;const hits=p.carrierHits;action();click('AM radio');click('1530 kHz');click('Listen for 5 minutes');assert.equal(p.carrierHits,hits);click('Look around')});
console.log((count-before)+' decision checks passed ('+count+' total).');
