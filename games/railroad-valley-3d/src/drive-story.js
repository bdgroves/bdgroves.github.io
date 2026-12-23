/* The Drive In: field-story.js, started from the drive instead of from its own
   first page. It presses the story's real buttons, so the rules, the saves and
   the odds are the ones the walking game already uses. Its save has its own
   name: trips begun here never touch trips saved in the walking game. */
const OLD='railroad.valley.signal.field.1',MINE='railroad.valley.drivein.1';
for(const m of ['getItem','setItem','removeItem']){const f=Storage.prototype[m];Storage.prototype[m]=function(k,...a){return f.call(this,k===OLD?MINE:k,...a)}}
import * as S from './field-story.js?base=7.2';
import {ARRIVE} from './drive-words.js';
import {loop} from './drive-route.js';
import {SLAB} from './drive-slab.js';
export const testRules=S.testRules;
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const FLYER='<br><br>April 2004. There was a 2004 on that corkboard this morning.';
const press=re=>{const b=[...$('folio').querySelectorAll('button')].find(b=>re.test(b.textContent));if(!b)throw Error('story button missing: '+re);b.click()};
export function story(...args){
 const api=S.story(...args),ready=api.ready,mark=loop.find(p=>p[0]==='The slab'),plain=mark[4];
 const player=()=>S.testRules.state(),words=()=>{mark[4]=plain.replace('{flyer}',player()?.threads.includes('flyer')?FLYER:'')};words();
 const KIT={country:/know this country/,wrench:/work on your own/,careful:/over-prepare/},WHO={soon:/called your sister/,eventually:/motel guy/,nobody:/told nobody/};
 const keep=()=>{try{localStorage.setItem(OLD,JSON.stringify({player:S.testRules.state(),RUN:S.testRules.run()}))}catch{}};
 let opened=false;
 const look=()=>{const p=player();if(!opened&&api.active()&&p?.marks?.includes('The slab')){opened=true;document.dispatchEvent(new Event('slab-open'));S.testRules.pickUp('trace');p.spotted.cache=true;keep();
  // Step back a pace and look down at it. No time passes.
  const d=2.15,x=SLAB.x-.35,z=SLAB.z+d;args[4]({x,z,yaw:-.12,pitch:-.6});p.position={x,z,yaw:-.12,pitch:-.6}}};
 function arrive(){
  const kit=q.get('kit'),who=q.get('who'),fault=q.get('fault');
  $('action').click();press(/Begin the story|Start another trip/);press(KIT[kit]);press(WHO[who]);
  const p=S.testRules.state(),run=S.testRules.run(),e=run.expected;if(ARRIVE[fault])run.fault=fault;if(q.get('flyer'))S.testRules.pickUp('flyer');words();
  const wait={soon:'Waiting in the shade of the Jeep is a plan. No search starts today.',eventually:'Waiting is a gamble. The motel clerk might remember you.',nobody:'Nobody is coming to search. Waiting here will not get you found.'}[e.key];
  p.entries.push({title:'The drive in',body:(ARRIVE[fault]||'')+(q.get('flyer')?'<br><br>There was a sheet on the corkboard in Ely. Missing: a red Ford three-quarter ton, last seen in this valley in September 2004. Somebody still goes over the phone number in fresh pen.':''),date:'Day 1 · before 14:30'});
  keep();
  const D=$('folio');D.innerHTML='<div class="eyebrow">Railroad Valley &nbsp; / &nbsp; The Drive In</div><h2>The Jeep stopped at 14:30.</h2><p>'+(ARRIVE[fault]||'')+'<br><br>'+e.line+'<br><br>'+wait+'<br><br>About sixty metres back up the track there was a rock lying too flat.</p>';
  const add=(t,sub,fn)=>{const b=document.createElement('button');b.type='button';b.innerHTML=t+'<small>'+sub+'</small>';b.onclick=fn;D.append(b)};
  add('Walk back to the slab','Turns you to face it. Use the stick, or tap Auto-walk.',()=>{D.close();document.dispatchEvent(new CustomEvent('field-bearing',{detail:'The slab'}))});
  add('Check the Jeep first','The engine, the radio and the water.',()=>api.menu());
  add('Look around','',()=>D.close());D.scrollTop=0;
  q.delete('kit');q.delete('resume');q.delete('who');q.delete('fault');q.delete('flyer');history.replaceState(null,'',location.pathname+'?gl');
 }
 api.ready=()=>{ready();setInterval(look,400);
  // Any page that offers a fresh trip can also start it from Ely.
  new MutationObserver(()=>{const D=$('folio'),b=[...D.querySelectorAll('button')].find(b=>/^(New trip|Start another trip|Begin the story)/.test(b.textContent));if(!b||D.querySelector('.ely'))return;const a=document.createElement('button');a.type='button';a.className='ely';a.innerHTML='Drive in from Ely<small>The corkboard, the road and the breakdown · five minutes</small>';a.onclick=()=>{location.href='./drive.html'};b.after(a)}).observe($('folio'),{childList:true});
  if(q.has('resume')&&player()===undefined)setTimeout(()=>{try{$('action').click();press(/Resume trip/);history.replaceState(null,'',location.pathname+'?gl')}catch(e){console.error(e)}},1300);if(KIT[q.get('kit')]&&WHO[q.get('who')])setTimeout(()=>{try{arrive()}catch(e){console.error(e)}},1500)};
 return api;
}
