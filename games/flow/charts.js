/* ============================================================
   charts.js -- the five games as flow charts.

   Written by hand from the game code, then held to it: run
     node tools/flow-check.js
   and it plays thousands of real games and fails if one of them
   goes somewhere, or rolls something, that is not written here.

   A node is a scene. Its rows are the choices in it.
     k     the button's id in the game (or a list; * matches anything)
     t, n  what it is called, and a short note
     if    when the choice is offered
     r     the roll: {d:die, s:stat, dc:number or S=>number, j:run-to-run wobble}
           or, for percentile, {p:S=>target, s:stat}
     ok,no [where it goes, what it does] when there is a roll
     to    [where it goes, what it does] when there is not
   Destinations: 'id' draws a line. '<id' only makes a link (you go
   back). '<*' means back to wherever you were.
   `into` lists what can be waiting when you arrive at a node.
   `unlocks` are things you learn here that change another scene.
   S holds the stats and the switches at the top of the page.
   ============================================================ */
(function(root){
'use strict';
const half = v => Math.floor(v/2), pct = v => Math.max(5, v);

/* Chance of winning a fight to the finish, worked out blow by blow.
   You swing, then it swings, until one side is at 0. A round where
   nobody is hurt simply repeats, so it is divided out. */
function duel(o){
  const memo = new Map();
  const win = (you, it) => {
    if(it <= 0) return 1;
    if(you <= 0) return 0;
    const key = you*1000 + it;
    if(memo.has(key)) return memo.get(key);
    let w = 0, again = 0;
    const turn = (p, y, h) => {                    // p: chance of getting here; y, h: health left
      if(h <= 0){ w += p; return; }
      for(const d of o.itHits) w += p*o.itTo/o.itHits.length*win(y-d, h);
      const miss = p*(1-o.itTo);
      if(y === you && h === it) again += miss; else w += miss*win(y, h);
    };
    for(const d of o.hits) turn(o.to/o.hits.length, you, it-d);
    turn(1-o.to, you-(o.missCost||0), it);
    const v = again >= 1 ? 0 : w/(1-again);
    memo.set(key, v);
    return v;
  };
  return win(o.you, o.it);
}
const span = (a, b) => { const r = []; for(let i=a;i<=b;i++) r.push(i); return r; };
const over = (die, mod, dc) => Math.max(0, Math.min(1, (die-(dc-mod)+1)/die));

const F = {};

/* ================= KELLATH'S DRIFT ================= */
F['kellaths-drift'] = {
  name:"Kellath's Drift", icon:'🚀', play:'/games/kellaths-drift.html', accent:'#b4532a',
  rule:'Roll 1 to 100. Land on your target or under it.',
  gist:'Get eleven kilometres north to the relay mast before your stamina runs out, then make one good roll. Carry your co-pilot and you both live or neither of you does. Leave him and you have the better odds and he has a clock.',
  pick:[
    {id:'stock', name:'Stock', opts:[['human','Human',{}],['dralasite','Dralasite',{STR:10,STA:10,DEX:-5,RS:-5}],['vrusk','Vrusk',{INT:10,LOG:10,STR:-5,STA:-5}],['yazirian','Yazirian',{DEX:10,RS:10,PER:-5,LDR:-5}]]},
    {id:'train', name:'Training', opts:[['military','Military',{}],['technological','Technological',{}],['biosocial','Biosocial',{}]]}
  ],
  base:{STR:52,STA:52,DEX:52,RS:52,INT:52,LOG:52,PER:52,LDR:52},
  baseNote:'Ability scores are rolled fresh each game. These odds use the average score, 52.',
  flags:[['gear','Found the gear'],['saj','Carrying Saj'],['talk','Saj can still talk'],['slate','Read the old slate']],
  always:[['Stamina reaches 0','end:lost-wounded']],
  nodes:[
    {id:'start', at:[0,0,3], kind:'start', tag:'Character', name:'Build a scout', fn:['startChargen','showStats','chooseSkill','dicePrimer'],
      text:'Pick a stock and a training. Scores are rolled in pairs, about 30 to 69, then your stock changes them. Training adds 15 to the rolls it covers. Your Stamina score is also your health.',
      rows:[{k:['raceNext','toSkill','s:*','begin','go'], t:'Go down', to:['wreck','']}]},
    {id:'wreck', at:[1,0,3], kind:'scene', tag:'Scene 1', name:'The wreck', fn:'scene1',
      text:'Your co-pilot Saj is pinned in the cargo bay. Thess comes up on the radio from the relay overhead. A relay can pass a signal on but cannot start one, so somebody has to reach the mast.',
      rows:[
        {k:'c1a', t:'Search the wreck first', r:{p:S=>pct(half(S.LOG)+(S.train==='technological'?15:0)), s:'Logic'}, ok:['saj','You find a sidearm and climbing line: +10 on three later rolls.'], no:['saj','Nothing found.']},
        {k:'c1b', t:"Don't bother", to:['saj','No gear.']}]},
    {id:'saj', at:[2,0,3], kind:'scene', tag:'The big choice', name:'Take Saj, or leave him', fn:'sajChoice',
      text:'This picks which set of endings you can reach.',
      rows:[
        {k:'s1', t:'Take him with you', to:['go','−10 on the gap and the animal. Each leg costs 5 more stamina, 8 more in the lava. If he can still talk at the mast, +10 on the console.']},
        {k:'s2', t:'Leave him the suit air', to:['go','You travel light. He has 26 hours of air and a ship is 12 hours out from a clean signal, so your walk has about 14 to spend.']}]},
    {id:'go', at:[3,0,3], kind:'place', tag:'The map', name:'Which way north', fn:'traverse@wreck',
      text:'The moon is a map from here, eleven kilometres by any straight way. A leg costs 2 to 5 stamina.',
      rows:[
        {k:'mv0', t:'The scrub belt', n:'2.9 km', to:['scrub','−2 stamina']},
        {k:'mv1', t:'The open ground', n:'3.3 km', to:['flat','−2 stamina']}]},
    {id:'scrub', at:[4,0], kind:'place', tag:'Map', name:'The scrub belt', fn:'traverse@scrub', into:['animal'],
      text:'Chest-high growth that rattles when you pass.',
      rows:[
        {k:'mv0', t:'Down into the bowl', n:'2.4 km', to:['bowl','−2 stamina']},
        {k:'mv1', t:'Up to the rim', n:'3.5 km', to:['rim','−3 stamina']},
        {k:'mv2', t:'Back to the wreck', n:'2.9 km', to:['<go','−2 stamina']}]},
    {id:'flat', at:[4,2], kind:'place', tag:'Map', name:'The open ground', fn:'traverse@flat', into:['animal'],
      text:'Hard pan, no cover.',
      rows:[
        {k:'mv0', t:'To the rim', n:'3.0 km', to:['rim','−2 stamina']},
        {k:'mv1', t:'To the lava field', n:'3.9 km', to:['tubes','−5 stamina. Certain, no roll.']},
        {k:'mv2', t:'Back to the wreck', n:'3.3 km', to:['<go','−2 stamina']}]},
    {id:'animal', at:[4,1], kind:'chance', tag:'Waiting somewhere', name:'The animal', fn:'scene3',
      text:'It is at one of four places, drawn each game: the scrub, the open ground, the lava field or the rim. You meet it once at most.',
      rows:[
        {k:'c3a', t:'Slip past', r:{p:S=>pct(pct(half(S.RS))-(S.saj?10:0)), s:'Reaction'}, ok:['<*','Past it. Carrying Saj costs a little stamina.'], no:['fight','It has your scent.']},
        {k:'c3b', t:'Stand and fight', to:['fight','']}]},
    {id:'bowl', at:[5,0], kind:'place', tag:'Map', name:'The other skiff', fn:['theOtherSkiff','traverse@bowl'],
      text:'Somebody crashed here nineteen years ago and left a note about the crossing.',
      unlocks:[['gap','The slate: +20 to climb around']],
      rows:[
        {k:'w1', t:'Go down and look', n:'−5 stamina', to:['<bowl','Two choices open up.']},
        {k:'w3', t:'Crank the slate and read it', if:'If you went down', r:{p:S=>pct(half(S.LOG)), s:'Logic'}, ok:['<bowl','+20 when you climb around the gap. Rations: +5 to 10 stamina.'], no:['<bowl','Rations only: +5 to 10 stamina.']},
        {k:'w4', t:'Take the rations and go', if:'If you went down', to:['<bowl','+5 to 10 stamina.']},
        {k:'w2', t:'Keep north', to:['<bowl','Skip it.']},
        {k:'mv0', t:'Climb out to the rim', n:'2.7 km', to:['rim','−2 stamina']},
        {k:'mv1', t:'Back up to the scrub', n:'2.4 km', to:['<scrub','−2 stamina']}]},
    {id:'fight', at:[5,1], kind:'fight', tag:'Combat', name:'Fight it', fn:'startCombat',
      text:'You swing, then it swings, until one of you is down. It hits 45 times in 100. Three animals: 28, 31 or 25 health.',
      odds:S=>['Chance you win from full health', duel({you:S.STA, it:28, to:pct(half(S.DEX)+(S.train==='military'?15:0)+(S.gear?10:0))/100, hits:span(6,15).map(x=>x+(S.gear?4:0)), itTo:.45, itHits:span(5,14)})],
      rows:[
        {k:'atk', t:'Attack', r:{p:S=>pct(half(S.DEX)+(S.train==='military'?15:0)+(S.gear?10:0)), s:'Dexterity'}, ok:['<fight','6 to 15 damage, 4 more with the sidearm. At 0 it falls and you walk on.'], no:['<fight','Miss.']}],
      auto:['<*']},
    {id:'tubes', at:[5,2], kind:'place', tag:'Map', name:'The lava field', fn:'traverse@tubes', into:['animal'],
      text:'The way round the gap. No roll to make, but broken glass costs 2 more stamina a leg, 5 if you are carrying Saj.',
      rows:[
        {k:'mv0', t:'North to the mast', n:'3.8 km', to:['mast','−5 stamina']},
        {k:'mv1', t:'Up to the rim', n:'3.1 km', to:['<rim','−4 stamina']}]},
    {id:'rim', at:[6,0], kind:'place', tag:'Map', name:'The rim', fn:'traverse@rim', into:['animal'],
      text:'The end of the easy walking.',
      rows:[
        {k:'mv0', t:'Across the gap', n:'4.7 km', to:['gap','']},
        {k:'mv1', t:'Down to the lava field', n:'3.1 km', to:['<tubes','−4 stamina']},
        {k:'mv2', t:'Back to the scrub', n:'3.5 km', to:['<scrub','−3 stamina']}]},
    {id:'gap', at:[7,0,2], kind:'scene', tag:'Scene 2', name:'The gap', fn:'scene2',
      text:'A rusted line, a broken causeway or a lava tube, drawn each game. You get across either way. The roll decides how much it hurts.',
      rows:[
        {k:'c2a', t:'Take the fast way', r:{p:S=>pct(pct(half(S.RS)+(S.gear?10:0))-(S.saj?10:0)), s:'Reaction'}, ok:['mast','Clean across.'], no:['mast','−5 to 14 stamina.']},
        {k:'c2b', t:'Climb down and around', r:{p:S=>pct(pct(S.STR+(S.slate?20:0))-(S.saj?10:0)), s:'full Strength'}, ok:['mast','Clean across.'], no:['mast','−3 to 12 stamina.']}]},
    {id:'mast', at:[8,0,3], kind:'scene', tag:'Scene 4', name:'The relay mast', fn:'scene4',
      text:'The roll that decides it. Saj has wired one of these before: +10 if he can still talk.',
      rows:[
        {k:'c4a', t:'Re-route the console', r:{p:S=>pct(half(S.LOG)+(S.train==='technological'?15:0)+(S.gear?10:0)+(S.saj&&S.talk?10:0)), s:'Logic'}, ok:[['end:both-clean','end:alone-clean','end:alone-late'],'A clean signal.'], no:['<mast','One more try, below.']},
        {k:'retry', t:'Try the console again', if:'After one failure', r:{p:S=>pct(pct(half(S.LOG)+(S.train==='technological'?15:0)+(S.gear?10:0)+(S.saj&&S.talk?10:0))-10), s:'Logic'}, ok:[['end:both-clean','end:alone-clean','end:alone-late'],'A clean signal, two hours later.'], no:[['end:lost-signal','end:lost-wounded'],'Lost.']},
        {k:'c4b', t:'Force a raw broadcast', r:{p:S=>pct(half(S.LDR)+(S.train==='biosocial'?15:0)), s:'Leadership'}, ok:[['end:both-raw','end:alone-raw'],'A messy signal. Help takes three days.'], no:[['end:lost-signal','end:lost-wounded'],'Lost.']}]},
    {id:'end:both-clean', at:[9,0], kind:'end', mood:'good', name:'Both of you, clean', text:'You carried Saj and fixed the console.', needs:[['saj','s1'],['mast','c4a','ok'],['mast','retry','ok']]},
    {id:'end:both-raw', at:[9,1], kind:'end', mood:'mid', name:'Both of you, the long way', text:'You carried Saj and forced the broadcast. He loses most of one side.', needs:[['saj','s1'],['mast','c4b','ok']]},
    {id:'end:lost-signal', at:[9,2], kind:'end', mood:'bad', name:'Relayed onward', text:'The mast roll failed and you still had more than 30% of your stamina.', needs:[['mast','retry','no'],['mast','c4b','no']]},
    {id:'end:alone-clean', at:[10,0], kind:'end', mood:'good', name:'Clean signal', text:'You left Saj, fixed the console, and got there while he still had twelve hours of air. They reach him in time.', needs:[['saj','s2'],['mast','c4a','ok']]},
    {id:'end:alone-late', at:[11,0], kind:'end', mood:'mid', name:'Clean, and late', text:'You left Saj and fixed the console, but the walk took too long. Turning back, climbing round the gap and a second try at the console are what eat the hours.', needs:[['saj','s2'],['mast','retry','ok']]},
    {id:'end:alone-raw', at:[10,1], kind:'end', mood:'mid', name:'Three days', text:'You left Saj and forced the broadcast. They reach the wreck on day four.', needs:[['saj','s2'],['mast','c4b','ok']]},
    {id:'end:lost-wounded', at:[10,2], kind:'end', mood:'bad', name:'At the mast, or short of it', text:'Stamina ran out on the way, or the mast roll failed with 30% or less left.', needs:[['mast','retry','no'],['mast','c4b','no'],['fight','atk','no']]}
  ]
};

/* ================= OFFLINE PROTOCOL ================= */
const opWin = (S, how) => duel(how === 'strike'
  ? {you:44, it:34, to:over(20,S.COMBAT,13), hits:span(7,14), itTo:over(20,3,14), itHits:span(5,10)}
  : {you:44, it:34, to:over(10,S.ANALYSIS,11), hits:span(11,16), missCost:2, itTo:over(20,3,14), itHits:span(5,10)});
F['offline-protocol'] = {
  name:'Offline Protocol', icon:'🛰️', play:'/games/offline-protocol.html', accent:'#3d6b7d',
  rule:'Roll the die, add your modifier, meet or beat the number.',
  gist:'Two things pick the ending: how many of the five come home, and what you tell Voss. Two things decide whether you are there to see it: your own integrity, and whether the ship likes you enough to come closer.',
  pick:[{id:'chassis', name:'Chassis', opts:[['combat','Combat',{COMBAT:4,SOCIAL:-2}],['recon','Recon',{SENSORS:4,COMBAT:-2}],['diagnostic','Diagnostic',{ANALYSIS:4,SOCIAL:2,COMBAT:-3}]]}],
  base:{COMBAT:1,SENSORS:1,ANALYSIS:1,SOCIAL:1},
  flags:[['core','Read the old unit\u2019s core'],['medic','The medic is alive to help']],
  always:[],
  nodes:[
    {id:'start', at:[0,0,3], kind:'start', tag:'Boot', name:'Choose a chassis', fn:['startBoot','chooseMedia','diePrimer'],
      text:'Your chassis sets four modifiers. The show you queue is something to talk to the ship about.',
      rows:[{k:['loadoutNext','m:*','deploy'], t:'Deploy', to:['transit','']}]},
    {id:'transit', at:[1,0,3], kind:'scene', tag:'Act 1', name:'Eleven hours with the ship', fn:'transit', text:'The transport is called Latitude and it is bored. The game quietly counts how things stand between you. At 4 points it will move the shuttle for you at the end.',
      unlocks:[['pad','4 friendship points: the crossing costs 5 less']],
      rows:[
        {k:'a1a', t:'Talk to it', to:['rig','+1 with Latitude.']},
        {k:'a1b', t:"Don't", to:['rig','Nothing.']}]},
    {id:'rig', at:[2,0,3], kind:'scene', tag:'Act 1', name:'The dark rig', fn:'scene1',
      text:'A rig nobody has paid for in nine years, and something on it is drawing power.',
      rows:[
        {k:'c1a', t:'Full perimeter sweep', r:{d:12,s:'SENSORS',dc:13}, ok:['hatch','You learn what is drawing power. Story only.'], no:['hatch','Nothing.']},
        {k:'c1b', t:"Take the ship's word", to:['hatch','+1 with Latitude.']}]},
    {id:'hatch', at:[3,0,3], kind:'scene', tag:'Act 2', name:'The hatch', fn:'scene2', text:'Locked, not rusted. It opens either way.',
      rows:[
        {k:'c2a', t:'Hack the lock', r:{d:10,s:'ANALYSIS',dc:9}, ok:['lit','Clean.'], no:['lit','−2 integrity.']},
        {k:'c2b', t:'Force it', r:{d:20,s:'COMBAT',dc:11}, ok:['lit','Clean.'], no:['lit','−3 integrity.']}]},
    {id:'lit', at:[4,0,3], kind:'scene', tag:'Act 2', name:'The lit corridor', fn:'scene3', text:'One of the crew walks toward the lights. Who it is changes each game.',
      rows:[
        {k:'c3a', t:'Report it to Voss', r:{d:8,s:'SOCIAL',dc:7}, ok:['bay','Voss notices you. Story only.'], no:['bay','The crew is rattled. Story only.']},
        {k:'c3b', t:'Go and get them yourself', to:['bay','Nobody finds out.']},
        {k:'c3c', t:'Ask Latitude', to:['bay','+2 with Latitude, just for asking.']}]},
    {id:'bay', at:[5,0,2], kind:'scene', tag:'Act 3', name:'The Legacy Unit', fn:'scene4', text:'A guard nobody ever switched off, nine years alone with its last order.',
      rows:[
        {k:'parley', t:'Try to talk to it', r:{d:8,s:'SOCIAL',dc:7}, ok:['cradle','It stands down. No fight at all. +1 with Latitude.'], no:['fight','It takes the handshake for an attack.']},
        {k:'engage', t:'Engage', to:['fight','']}]},
    {id:'fight', at:[6,0,3], kind:'fight', tag:'Contact', name:'The fight', fn:'startCombat',
      text:'34 integrity against your 44. You act, then it hits half the time for 5 to 10.',
      odds:S=>['Chance you win from full integrity', opWin(S,'strike'), 'striking', opWin(S,'disable'), 'going for the disable'],
      rows:[
        {k:'atk', t:'Strike', r:{d:20,s:'COMBAT',dc:13}, ok:['<fight','7 to 14 damage.'], no:['<fight','Nothing.']},
        {k:'disable', t:'Go for the disable', r:{d:10,s:'ANALYSIS',dc:11}, ok:['<fight','11 to 16 damage.'], no:['<fight','−2 integrity.']}],
      auto:[['cradle','It goes down'],['end:shutdown','You go down']]},
    {id:'cradle', at:[7,0,2], kind:'scene', tag:'The cradle', name:'The one before you', fn:'priorUnit', text:'A unit like you stayed on and kept surveying this rig for eight years, kept the guard\u2019s lights on, then locked the front door from inside and switched itself off.',
      unlocks:[['fall','It names the part that fails first: hold the column on 11, not 15']],
      rows:[
        {k:'pu1', t:'Pull its memory core', r:{d:10,s:'ANALYSIS',dc:8}, ok:['fall','You know what will fail. Holding the column drops from 15 to 11.'], no:['fall','The core is corrupt.']},
        {k:'pu2', t:'Leave it', to:['fall','Nothing.']}]},
    {id:'fall', at:[8,0,3], kind:'scene', tag:'Act 4', name:'The collapse', fn:'collapse', text:'Two people, two sides of a gantry, time for one.',
      rows:[
        {k:['pa','pb'], t:'Go for one of them', to:['burn','You save that one. The other is lost.']},
        {k:'pboth', t:'Try to hold the column', n:'Can kill you', r:{d:20,s:'COMBAT',dc:S=>S.core?11:15}, ok:[['burn','end:shutdown'],'Both live. −9 integrity. +1 with Latitude.'], no:[['burn','end:shutdown'],'One is lost. −14 integrity.']}]},
    {id:'burn', at:[9,0,3], kind:'scene', tag:'Act 5', name:'Two charges of gel', fn:'scene5', text:'Somebody is badly burned and so are you. There is enough for one. This is the other place you can lose somebody.',
      rows:[
        {k:'c5a', t:'Spend both on them', to:['hour','They live.']},
        {k:'c5b', t:'Patch yourself', n:'+14 integrity', r:{d:10,s:'ANALYSIS',dc:S=>Math.max(S.ANALYSIS+2,S.medic?6:8)}, ok:['hour','They hold on.'], no:['hour','They die. 2 easier if the medic is alive to help.']}]},
    {id:'hour', at:[10,0,3], kind:'scene', tag:'Act 5', name:'Ninety minutes', fn:'ninetyMinutes', text:'Nothing to do but wait for the window. Both choices make the crossing easier in their own way.',
      unlocks:[['pad','A better line: the crossing costs 3 less']],
      rows:[
        {k:'m1', t:'Watch an episode', to:['ship','+1 with Latitude. It watches too.']},
        {k:'m2', t:'Walk the route to the pad', r:{d:12,s:'SENSORS',dc:8}, ok:['ship','The crossing costs 3 less.'], no:['ship','Nothing.']}]},
    {id:'ship', at:[11,0,3], kind:'scene', tag:'Act 6', name:'Latitude asks', fn:'theQuestion', text:'It already knows your governor module is off. It wants to hear you say so. This does not pick the ending. It decides who is talking to you in it, and what the ship says next time you play.',
      rows:[
        {k:'q1', t:'Say it', to:['ask','+3 with Latitude.']},
        {k:'q2', t:'Deflect', to:['ask','It lets you. It notices.']}]},
    {id:'ask', at:[12,0,3], kind:'scene', tag:'Act 7', name:'Voss asks', fn:'scene6', text:'The same question, from the client. No roll. This is the other half of the ending.',
      rows:[
        {k:'c6a', t:'Tell the truth', to:['pad','']},
        {k:'c6b', t:'Lie', to:['pad','']}]},
    {id:'pad', at:[13,0,3], kind:'chance', tag:'Act 7', name:'Crossing the pad', fn:'crossing', text:'You go last. It costs 7 to 14 integrity: 5 less if Latitude likes you, 3 less if you found a better line. Run out here and they get home without you.',
      rows:[],
      auto:[['end:shutdown','You do not make it'],['end:full-told','Five home, told Voss'],['end:full-quiet','Five home, lied'],['end:told-cost','Fewer, told Voss'],['end:lied-cost','Four home, lied'],['end:written-off','Three home, lied']]},
    {id:'end:full-told', at:[14,0], kind:'end', mood:'good', name:'Full complement', text:'All five home, and you told Voss the truth.', needs:[['fall','pboth','ok'],['burn','c5a'],['burn','c5b','ok'],['ask','c6a']]},
    {id:'end:full-quiet', at:[14,1], kind:'end', mood:'good', name:'Clean and quiet', text:'All five home, and you lied to Voss.', needs:[['fall','pboth','ok'],['burn','c5a'],['burn','c5b','ok'],['ask','c6b']]},
    {id:'end:shutdown', at:[14,2], kind:'end', mood:'bad', name:'Shutdown', text:'Your integrity reached 0: in the fight, under the column, or on the pad.', needs:[['fight','atk','no'],['fight','disable','no'],['fall','pboth','no'],['burn','c5a']]},
    {id:'end:told-cost', at:[15,0], kind:'end', mood:'mid', name:'Something to carry', text:'You lost somebody, or two people, and told Voss the truth.', needs:[['fall','pa'],['fall','pboth','no'],['burn','c5b','no'],['ask','c6a']]},
    {id:'end:lied-cost', at:[15,1], kind:'end', mood:'mid', name:'Clean on paper', text:'You lost one person and lied to Voss.', needs:[['fall','pa'],['fall','pboth','no'],['burn','c5b','no'],['ask','c6b']]},
    {id:'end:written-off', at:[15,2], kind:'end', mood:'bad', name:'Written off', text:'You lost one in the collapse and one to the burn, and lied to Voss.', needs:[['fall','pa'],['fall','pboth','no'],['burn','c5b','no'],['ask','c6b']]}
  ]
};

/* ================= ADJUSTER'S REPORT ================= */
F['adjusters-report'] = {
  name:"Adjuster's Report", icon:'🗂️', play:'/games/adjusters-report.html', accent:'#8b3a2a',
  rule:'Roll the die, add your modifier, meet or beat the number.',
  gist:'Find the one document that breaks the guilty person\u2019s story, put it in front of them, then name them with at least five facts in hand. You have nine hours, and nearly everything costs one. One of three suspects is guilty, drawn fresh each game.',
  pick:[{id:'method', name:'Background', opts:[['forensic','Forensic',{FORENSICS:3,INTERVIEW:-1,PROCEDURE:-1}],['investigator','Investigator',{INTERVIEW:3,FORENSICS:-1,PROCEDURE:-1}],['auditor','Auditor',{OBSERVATION:2,COMPOSURE:1,PROCEDURE:3,INTERVIEW:-1}]]}],
  base:{FORENSICS:1,OBSERVATION:1,INTERVIEW:1,COMPOSURE:1,PROCEDURE:1},
  baseNote:'Every number moves by up to 1 from game to game.',
  counts:[['facts','Facts found',[2,3,4,5],['2 or fewer','3','4','5 or more']]],
  flags:[['thin','Opened his files without a clause']],
  always:[['The nine hours run out','shuttle']],
  nodes:[
    {id:'start', at:[0,0,3], kind:'start', tag:'Brief', name:'Choose your background', fn:['startCase','casePrimer'], text:'A dead engineer, a ruling of accident, eleven million riding on it, and nine hours to the shuttle.',
      rows:[{k:['methodNext','primerGo'], t:'Cycle the lock', to:['annex','']}]},
    {id:'annex', at:[1,0,2], kind:'hub', tag:'Act 1', name:'The annex', fn:['theAnnex','policyScene'], text:'Every search costs an hour, found or not. You can try the same one again.',
      unlocks:[['talk','The suit record breaks Marek']],
      rows:[
        {k:'s1', t:'Work the hatch', n:'1 h', r:{d:12,s:'OBSERVATION',dc:9,j:1}, ok:['<annex','Fact: two sets of boot marks.'], no:['<annex','']},
        {k:'s2', t:'Examine the suit', n:'1 h', r:{d:10,s:'FORENSICS',dc:7,j:1}, ok:['<annex','Fact: the suit record. It breaks Marek.'], no:['<annex','']},
        {k:'s0', t:'Re-read the policy', to:['<annex','Free.']},
        {k:'s3', t:'Move on', to:['records','You cannot come back.']}]},
    {id:'records', at:[2,0,2], kind:'hub', tag:'Act 2', name:'Station records', fn:'theRecords', text:'Same again: an hour a try. You will not have time for all of it.',
      unlocks:[['talk','Two documents that break people, and three clauses to quote']],
      rows:[
        {k:'r1', t:'Door logs', n:'1 h', r:{d:10,s:'FORENSICS',dc:7,j:1}, ok:['<records','Fact: the badge log. It breaks Holt.'], no:['<records','']},
        {k:'r2', t:'Medical filing', n:'1 h', r:{d:12,s:'OBSERVATION',dc:9,j:1}, ok:['<records','Fact: the timeline. It breaks Vann.'], no:['<records','']},
        {k:'r3', t:'His outbound queue', n:'1 h', r:{d:12,s:'OBSERVATION',dc:9,j:1}, ok:['<records','Fact: his unsent message.'], no:['<records','']},
        {k:'r7', t:'Past claims here', n:'1 h', r:{d:10,s:'PROCEDURE',dc:8,j:1}, ok:['<records','Fact: two earlier deaths. You can ask each suspect about them.'], no:['<records','']},
        {k:'r5', t:'The full policy', n:'1 h', r:{d:10,s:'PROCEDURE',dc:8,j:1}, ok:['<records','Fact: Endorsement 4. Also clauses 9.1, 12.4 and 15.2, which you can use on people.'], no:['<records','']},
        {k:'r6', t:'His terminal', to:['files','']},
        {k:'r4', t:'Go and talk to people', to:['talk','You cannot come back unless you win your access back later.']}]},
    {id:'files', at:[2,2], kind:'scene', tag:'The terminal', name:'His private files', fn:['terminalScene','partitionRoom'], text:'Opening them on a weak argument makes the final review 2 harder.',
      unlocks:[['review','His note on the policy is a defence']],
      rows:[
        {k:'t1', t:'Demand it under 9.1', n:'1 h', if:'With the full policy', r:{d:10,s:'PROCEDURE',dc:S=>Math.min(10,10+S.PROCEDURE),j:1}, ok:['<files','Open, and it will stand up.'], no:['<records','']},
        {k:'t2', t:'Just ask', n:'1 h', r:{d:8,s:'INTERVIEW',dc:S=>Math.min(8,8+S.INTERVIEW),j:1}, ok:['<files','Open, but on a thin argument.'], no:['<records','']},
        {k:'open:*', t:'Read what is there', if:'Once open', to:['<files','Free. His own copy of the policy is a fact.']},
        {k:['t3','pq'], t:'Leave', to:['<records','']}]},
    {id:'talk', at:[3,0,2], kind:'hub', tag:'Act 3', name:'Three suspects', fn:'interviewHub', text:'Talk to them in any order, as often as the clock allows. After the second one, somebody moves against you.',
      rows:[
        {k:'i_rec', t:'Back to the records', if:'If you won your access back', to:['<records','']},
        {k:'i_*', t:'Sit down with one', to:['room','']},
        {k:'i_done', t:'Make the call', if:'After one interview', to:['call','']}],
      auto:[['block','After two interviews']]},
    {id:'block', at:[3,2], kind:'scene', tag:'Act 4', name:'Your access is pulled', fn:'obstruction', text:'It happens once. Win and you can go back to the records with whatever hours are left. You also learn who asked, who may or may not be the guilty one.',
      rows:[
        {k:'o1', t:'Compel it under 9.1', n:'1 h', if:'With the full policy', r:{d:10,s:'PROCEDURE',dc:9,j:1}, ok:['<talk','The records are open to you again.'], no:['<talk','']},
        {k:'o2', t:'Argue it', n:'1 h', if:'Without it', r:{d:8,s:'INTERVIEW',dc:S=>Math.min(9,8+S.INTERVIEW),j:1}, ok:['<talk','The records are open to you again.'], no:['<talk','']},
        {k:'o3', t:'Work around it', to:['<talk','']}]},
    {id:'room', at:[4,0,3], kind:'scene', tag:'Act 3', name:'The interview', fn:'interview', text:'The guilty one lies. The innocent ones tell the truth. Getting the lie on the record is the thing the strongest ending needs.',
      unlocks:[['review','A broken story is the best defence you can bring']],
      rows:[
        {k:['p2','p3'], t:'Put their document on the table', n:'1 h', if:'If you found it', to:['<talk','No roll. If they are guilty, their story breaks. If not, they shrug.']},
        {k:'cite:15.2', t:'Quote 15.2: the job title', n:'1 h', if:'With the full policy', r:{d:10,s:'PROCEDURE',dc:8,j:1}, ok:['<room','If they are guilty, their story breaks.'], no:['<room','One try per person.']},
        {k:'cite:12.4', t:'Quote 12.4: duty to disclose', n:'1 h', if:'With the full policy', r:{d:10,s:'PROCEDURE',dc:8,j:1}, ok:['<room','If they are guilty, they are shaken. Not broken.'], no:['<room','One try per person.']},
        {k:'cite:9.1', t:'Quote 9.1: right of access', n:'1 h', if:'With the full policy', r:{d:10,s:'PROCEDURE',dc:8,j:1}, ok:['<room','Story only.'], no:['<room','One try per person.']},
        {k:'p5', t:'Ask about the old death', n:'1 h', if:'With past claims', to:['<room','Guilty people answer a question you did not ask.']},
        {k:'p1', t:'Press', n:'1 h', r:{d:8,s:'INTERVIEW',dc:7,j:1}, ok:['<talk','A tell. Not proof.'], no:['<talk','That door shuts.']},
        {k:'p4', t:'Leave it', to:['<talk','']}]},
    {id:'shuttle', at:[5,2], kind:'chance', tag:'Hour zero', name:'The shuttle is here', fn:'shuttleHere', text:'It lands wherever you are in the game. No more searching, no more questions.', rows:[], auto:[['call','You file on what you have']]},
    {id:'call', at:[6,0,3], kind:'scene', tag:'Acts 4 and 5', name:'Make the call', fn:['theCall','theFiling'], text:'A name, or misadventure. Misadventure pays the eleven million and nobody challenges it.',
      rows:[
        {k:'acc_*', t:'Name one of the three', to:['review','']},
        {k:'acc_none', t:'Find misadventure', to:[['end:closed','end:complicit'],'No review.']}]},
    {id:'review', at:[7,0,3], kind:'scene', tag:'Day 90', name:'The challenge', fn:'theReview', text:'You pick one defence and roll once. The review never tells you whether you named the right person.',
      rows:[
        {k:'d1', t:'The endorsement, 15.2', if:'With the full policy and a broken story', r:{d:10,s:'PROCEDURE',dc:S=>Math.max(S.PROCEDURE+2,Math.min(6+(S.thin?2:0),10+S.PROCEDURE)),j:1}, ok:[['end:clean','end:held'],''], no:['end:overturned','']},
        {k:'d5', t:'His own note on the policy', if:'With his private files', r:{d:10,s:'PROCEDURE',dc:S=>Math.max(S.PROCEDURE+2,Math.min(8+(S.thin?2:0),10+S.PROCEDURE)),j:1}, ok:[['end:clean','end:held','end:wrongheld'],''], no:[['end:overturned','end:wrong'],'']},
        {k:'d3', t:'The contradiction', if:'With a broken story', r:{d:10,s:'PROCEDURE',dc:S=>Math.max(S.PROCEDURE+2,Math.min(7+(S.thin?2:0),10+S.PROCEDURE)),j:1}, ok:[['end:clean','end:held'],''], no:['end:overturned','']},
        {k:'d2', t:'The established facts', n:'Easier with each fact past three', r:{d:10,s:'PROCEDURE',dc:S=>Math.max(S.PROCEDURE+2,Math.min(9+(S.facts>=5?-3:S.facts>=4?-1:S.facts>=3?0:2)+(S.thin?2:0),10+S.PROCEDURE)),j:1}, ok:[['end:clean','end:held','end:wrongheld'],''], no:[['end:overturned','end:wrong'],'']},
        {k:'d4', t:'Withdraw the finding', to:['end:withdrawn','']}]},
    {id:'end:clean', at:[8,0], kind:'end', mood:'good', name:'Sound finding', text:'Right name, broken story, five or more facts, and the review held.', needs:[['room','p2'],['room','cite:15.2','ok'],['call','acc_*'],['review','d1','ok'],['review','d3','ok'],['review','d2','ok'],['review','d5','ok']]},
    {id:'end:held', at:[8,1], kind:'end', mood:'good', name:'Thin but sound', text:'Right name and the review held, but without a broken story or five facts.', needs:[['call','acc_*'],['review','d2','ok'],['review','d5','ok'],['review','d1','ok'],['review','d3','ok']]},
    {id:'end:overturned', at:[8,2], kind:'end', mood:'mid', name:'Right, unproven', text:'Right name. The review threw it out.', needs:[['call','acc_*'],['review','d2','no'],['review','d5','no'],['review','d1','no'],['review','d3','no']]},
    {id:'end:wrongheld', at:[9,0], kind:'end', mood:'bad', name:'Upheld, wrong name', text:'You named an innocent person and it stuck.', needs:[['call','acc_*'],['review','d2','ok'],['review','d5','ok']]},
    {id:'end:wrong', at:[9,1], kind:'end', mood:'bad', name:'Overturned, wrong name', text:'You named an innocent person and the review caught it.', needs:[['call','acc_*'],['review','d2','no'],['review','d5','no']]},
    {id:'end:withdrawn', at:[9,2], kind:'end', mood:'mid', name:'Amended', text:'You backed down on day 84.', needs:[['call','acc_*'],['review','d4']]},
    {id:'end:closed', at:[10,0], kind:'end', mood:'mid', name:'Closed', text:'Misadventure, with four facts or fewer. You did not know.', needs:[['call','acc_none']]},
    {id:'end:complicit', at:[10,1], kind:'end', mood:'bad', name:'Complicit', text:'Misadventure, with five facts or more. You did.', needs:[['call','acc_none']]}
  ]
};

/* ================= JAWBONE RIDGE ================= */
F['jawbone-ridge'] = {
  name:'Jawbone Ridge', icon:'🔥', play:'/games/jawbone-ridge.html', accent:'#b4532a',
  rule:'Roll the die, add your modifier, meet or beat the number.',
  gist:'A season of seven days. Good fixes earn credibility and bad ones spend it. Your credibility on August 29 is the ending.',
  pick:[{id:'bg', name:'Who you are', opts:[['ridge','Grew up here',{EYES:3,INSTRUMENT:1,RADIO:-1}],['manual','Read the manual',{EYES:-1,INSTRUMENT:3,RADIO:1}],['family','Father\u2019s district',{EYES:0,INSTRUMENT:-1,RADIO:3}]]}],
  base:{EYES:0,INSTRUMENT:0,RADIO:0},
  flags:[],
  always:[],
  nodes:[
    {id:'start', at:[0,0,3], kind:'start', tag:'June', name:'Who you are', fn:['start','primer2','pickBackground'], text:'Credibility starts at 3 plus your Radio modifier.',
      rows:[{k:'bgGo', t:'Climb the stairs', to:['dawn','']}]},
    {id:'dawn', at:[1,0,3], kind:'scene', tag:'First light', name:'Set up the Firefinder', fn:'morningRitual', text:'A crooked instrument puts every bearing out the same way, all season, and nothing looks wrong.',
      rows:[
        {k:'orA', t:'Do it properly', r:{d:10,s:'INSTRUMENT',dc:6}, ok:['season','True. No bias.'], no:['season','Out by 0.4 to 1.2 degrees.']},
        {k:'orB', t:'Level it and call it good', to:['season','A bit better than even odds it is out, by 0.5 to 1.9 degrees.']}]},
    {id:'season', at:[2,0,3], kind:'hub', tag:'The calendar', name:'The season', fn:null, into:['smoke','storm','holdover','word','siege'],
      text:'Seven days, always in this order. Then the night of August 29.',
      rows:[
        {k:'-', t:'June 29, July 24, August 19', n:'Real smoke', to:['smoke','July 24 is down the canyon, where the two towers\u2019 lines barely cross.']},
        {k:'-', t:'July 8', n:'Morning mist', to:['smoke','A water dog. It only looks like smoke.']},
        {k:'-', t:'July 14', n:'Dry lightning', to:['storm','Five strikes to write down.']},
        {k:'-', t:'July 19 and August 11', n:'Sleeping fires', to:['holdover','Old strikes waking up.']},
        {k:'-', t:'August 29', n:'The siege', to:['siege','']}],
      auto:[]},
    {id:'storm', at:[3,0], kind:'scene', tag:'July 14', name:'Dry lightning', fn:['theStorm','strike','stormOver'], text:'Five strikes, one at a time, then the morning after.',
      unlocks:[['holdover','A crossed strike can be waiting in the book']],
      rows:[
        {k:'lg', t:'Get it in the book', n:'Each strike', r:{d:10,s:'INSTRUMENT',dc:7}, ok:['<storm','A bearing. Tighter if you beat it well.'], no:['<storm','A loose bearing.']},
        {k:'sk', t:'Let it go', to:['<storm','Not written down.']},
        {k:'cmp', t:'Compare books with Duckwall', if:'If you logged any', r:{d:8,s:'RADIO',dc:6}, ok:['<season','+1 credibility. Strikes that cross become places on the map.'], no:['<season','They are off the air.']},
        {k:'skipc', t:'Leave it', to:['<season','']}],
      auto:['<season']},
    {id:'smoke', at:[3,1], kind:'scene', tag:'A smoke', name:'Smoke, or a water dog?', fn:'sighting', text:'Real on three days. On July 8 it is mist.',
      rows:[
        {k:'look', t:'Glass it first', r:{d:12,s:'EYES',dc:7}, ok:[['ring','<season'],'You know what it is. If it is mist: +1 credibility and the day is over.'], no:[['ring','false'],'You are not sure. If it is mist, you call it in.']},
        {k:'rush', t:'Go straight to the Firefinder', to:[['ring','false'],'If it is mist, you call it in.']}]},
    {id:'holdover', at:[3,2], kind:'scene', tag:'July 19, August 11', name:'A sleeping fire', fn:'holdover', text:'If a strike you crossed is under this smoke, the work is already done.',
      rows:[
        {k:'bk', t:'Go to the book first', to:[['<season','ring'],'Match: +2 credibility, done. No match: read it fresh.']},
        {k:'fresh', t:'Work it fresh', to:['ring','']}]},
    {id:'word', at:[4,0], kind:'chance', tag:'Once, if you are out', name:'A word from Duckwall', fn:'theDisagreement', text:'After two calls with a crooked instrument, he tells you your bearings all lean one way.',
      rows:[
        {k:'dg1', t:'Strip it down and set it right', to:['<season','+1 credibility. Bias gone.']},
        {k:'dg2', t:'Allow for it by eye', to:['<season','Bias cut by about half.']}]},
    {id:'ring', at:[4,1], kind:'scene', tag:'The Firefinder', name:'Take the bearing', fn:'readBearing', text:'You swing the sights yourself. The roll adds the wobble in the air. How far you were off the base counts too.',
      rows:[
        {k:'fast', t:'One reading', r:{d:10,s:'INSTRUMENT',dc:6}, ok:['tape','Up to half a degree of wobble.'], no:['tape','Up to 1.3 degrees.']},
        {k:'slow', t:'Three readings, averaged', r:{d:10,s:'INSTRUMENT',dc:9}, ok:['tape','Under a quarter degree.'], no:['tape','Up to 0.6 degrees.']}]},
    {id:'false', at:[4,2], kind:'scene', tag:'The radio', name:'You called in mist', fn:'callIt!false', text:'They roll an engine for nothing.',
      rows:[], auto:[['<season','\u22122 credibility']]},
    {id:'tape', at:[5,0,2], kind:'scene', tag:'The tape', name:'How far out', fn:'tapeDistance', text:'A distance for the form. If nobody crosses your line, it is also the only thing that says how far out to look. In June you do the size separately. After that it is one job.',
      rows:[
        {k:'tp1', t:'Read the angle, lay the tape', r:{d:12,s:'EYES',dc:8}, ok:['cross','Within about 20%.'], no:['cross','Could be 60% out.']},
        {k:'tp2', t:'You cannot see the base', to:['cross','Left blank.']}]},
    {id:'cross', at:[6,0,2], kind:'scene', tag:'Cross-shot', name:'Ask for a second line', fn:'callDuckwall', text:'One line is a direction. Two lines are a place.',
      rows:[
        {k:'ask', t:'Raise Duckwall', r:{d:8,s:'RADIO',dc:6}, ok:[['size','flat','call'],'A fix. If the lines cross under 20 degrees, see the next box.'], no:[['size','call'],'No answer. No fix, unless you taped it.']},
        {k:'alone', t:'Call it on your line alone', to:[['size','call'],'No fix, unless you taped it.']}]},
    {id:'flat', at:[6,2], kind:'chance', tag:'Down the canyon', name:'The lines lie down', fn:'linesLyingDown', text:'The two towers line up with the canyon, so a small error becomes miles.',
      rows:[
        {k:'nm', t:'Raise North Mountain', if:'Credibility 5 or more', r:{d:8,s:'RADIO',dc:S=>Math.min(8,8+S.RADIO)}, ok:[['size','call'],'A much tighter fix.'], no:[['size','call'],'Nothing comes back.']},
        {k:'asis', t:'Call it as it stands', to:[['size','call'],'']}]},
    {id:'size', at:[7,0,2], kind:'scene', tag:'Item 6', name:'Size it up', fn:'sizeUp', text:'June only, and only for the form.',
      rows:[
        {k:'sz1', t:'Read both edges', r:{d:10,s:'INSTRUMENT',dc:7}, ok:['call','A good number.'], no:['call','A guess.']},
        {k:'sz2', t:'Leave it blank', to:['call','']}]},
    {id:'call', at:[8,0,3], kind:'scene', tag:'The radio', name:'Call it in', fn:'callIt', text:'No roll. Your fix is measured against where the fire really is. Wrong county costs 1 more.',
      table:[['Your fix is','Flat','With the error'],['Inside ¼ mile','+3','+2'],['Inside 1 mile','+1','+1'],['Further out','−3','0'],['No cross, taped within ½ mile','+2','+2'],['No cross, taped within 1½','+1','+1'],['No cross, no tape','−1','0']],
      rows:[
        {k:'firm', t:'Give it to them flat', to:['<season','']},
        {k:'hedge', t:'Give it and the error', to:['<season','']},
        {k:'wait', t:'Ask Duckwall to read again first', if:'If you have a fix', to:['<season','+1 on top.']}]},
    {id:'siege', at:[9,0,3], kind:'scene', tag:'August 29', name:'The siege', fn:'theSiege', text:'The tower burns whatever you do. This happened.',
      rows:[
        {k:'keep', t:'Keep writing anyway', to:[['end:trusted','end:kept','end:green','end:crywolf'],'+2 credibility.']},
        {k:'stop', t:'Put the book down and watch', to:[['end:trusted','end:kept','end:green','end:crywolf'],'']}]},
    {id:'end:trusted', at:[10,0], kind:'end', mood:'good', name:'They ask for you by name', text:'Credibility 9 or more, and three fixes inside a quarter mile.', needs:[['cross','ask','ok'],['holdover','bk'],['siege','keep'],['dawn','orA','ok']]},
    {id:'end:kept', at:[10,1], kind:'end', mood:'good', name:'Asked back', text:'Credibility 5 or more.', needs:[['cross','ask','ok'],['siege','keep']]},
    {id:'end:green', at:[10,2], kind:'end', mood:'mid', name:'A first season', text:'Credibility 1 to 4.', needs:[['siege','stop'],['cross','alone']]},
    {id:'end:crywolf', at:[11,0], kind:'end', mood:'bad', name:'The kid at Smith Peak', text:'Credibility 0 or less.', needs:[['smoke','rush'],['cross','alone']]}
  ]
};

/* ================= RAILROAD VALLEY ================= */
const V = '<valley';
F['railroad-valley'] = {
  name:'Railroad Valley', icon:'🏜️', play:'/games/railroad-valley.html', accent:'#c8922a',
  rule:'Roll the die, add your modifier, meet or beat the number.',
  gist:'Everything is a trade between water, heat and time. You get out by fixing the Jeep, being found, or reaching a road. Ray\u2019s trail is optional, and it is also where the water is.',
  pick:[{id:'kit', name:'You', opts:[['wrench','Fix your own cars',{MECHANICAL:4,FIELDCRAFT:-2}],['country','Know this country',{FIELDCRAFT:4,MECHANICAL:-2}],['careful','Over-prepare',{IMPROVISE:2,ENDURANCE:1}]]}],
  base:{MECHANICAL:1,FIELDCRAFT:1,ENDURANCE:1,IMPROVISE:1},
  flags:[['ray','Read Ray\u2019s logbook']],
  always:[['Core heat reaches 100','end:lost-heat'],['9 hours with no water','end:lost-thirst'],['Somebody finds you, on any walk or wait','out']],
  nodes:[
    {id:'start', at:[0,0,3], kind:'start', tag:'Before you go', name:'Who are you, and who knows?', fn:['startTrip','whoKnows','tripPrimer'],
      text:'You carry 8, 9 or 15 litres. Then the choice that matters most: did you tell your sister, mention it at the motel, or tell nobody? That sets how fast a search builds. Tell nobody and there is no search.',
      rows:[{k:['kitNext','knowNext','primerGo'], t:'The Jeep stops', to:['valley','']}]},
    {id:'valley', at:[1,0,3], kind:'hub', tag:'Every stop', name:'What now?', fn:'arrive', into:['luck'],
      text:'You come back here after everything. What is offered depends on where you are standing, on a map of 37 places.',
      rows:[
        {k:'go:*', t:'Walk', to:[['walk','luck','<valley','<out'],'']},
        {k:['rest:*'], t:'Rest, shade up or wait for dark', to:[['<valley','<out'],'2 to 10 hours. Shade costs a third of the water. Each wait is a chance to be found.']},
        {k:'act:jeep', t:'Work on the Jeep', if:'At the Jeep', to:['jeep','']},
        {k:'act:water', t:'Check for water', if:'At six water places', to:['water','']},
        {k:'act:stash', t:'Search for a stash', n:'1 h', if:'Where Ray hid one', r:{d:12,s:'FIELDCRAFT',dc:S=>Math.max(S.FIELDCRAFT+2,(S.ray?6:9)+(S.open?2:0))}, ok:['<stash',''], no:[V,'2 harder on open ground. You can try again.']},
        {k:'act:read', t:'Glass the valley', n:'1 h', if:'On high ground', r:{d:12,s:'FIELDCRAFT',dc:8,byhand:1}, ok:[V,'You learn which water places are wet.'], no:[V,'']},
        {k:'act:flash', t:'Work the mirror', n:'2 h', if:'High ground, with a mirror or mylar', r:{d:8,s:'IMPROVISE',dc:7,byhand:1}, ok:[V,'The search heats up a lot.'], no:[V,'']},
        {k:['act:note','act:mylar'], t:'Leave a note, or take the mylar', if:'Jeep, or the balloon', to:[V,'A note makes you three times easier to find away from the Jeep. Mylar works as a mirror.']},
        {k:'act:look', t:'Look at where you stopped', n:'10 min', if:'At the Jeep, once', to:[V,'The first trace of Ray. It puts his cairn on your map.']},
        {k:['act:cache'], t:'The ammo can', if:'At the cairn', to:['<cairn','']},
        {k:['act:sensor'], t:'The straight line', if:'On the playa', to:['<box','']},
        {k:['act:mine'], t:'The adit', if:'At the mine', to:['<mine','']},
        {k:['act:truck'], t:'The vehicle', if:'At Ray\u2019s truck', to:['<truck','']},
        {k:['act:lid'], t:'Two kilometres north', n:'1 h', if:'At the line, with his notebook', to:['<lid','']},
        {k:['act:calib','act:home','act:bound'], t:'The masts, the homestead, the boundary', to:['<sights','']}]},
    {id:'walk', at:[2,0], kind:'scene', tag:'On foot', name:'A night walk', fn:'nightScene', text:'Only if it is dark and you have never seen the place. Otherwise you just go.',
      rows:[
        {k:'n1', t:'Find north first', r:{d:12,s:'FIELDCRAFT',dc:7,byhand:1}, ok:[['luck','<valley','<lost','<out'],'1 in 20 you get lost.'], no:[['luck','<valley','<lost','<out'],'About 1 in 3 you get lost.']},
        {k:'n2', t:'Just walk', to:[['luck','<valley','<lost','<out'],'About 1 in 3 you get lost.']},
        {k:'n3', t:'Stay put', to:[V,'']}]},
    {id:'jeep', at:[2,1], kind:'scene', tag:'The Jeep', name:'Fix it', fn:'jeepScene', text:'Five faults, drawn each game. Two of them (fuel pump, crank sensor) cannot be fixed out here.',
      rows:[
        {k:'j1', t:'Work out what is wrong', n:'1 h', r:{d:10,s:'MECHANICAL',dc:8}, ok:['<jeep','You know the fault.'], no:['<jeep','Try again.']},
        {k:'j2', t:'Fix it', n:'2 h', if:'If it can be fixed', r:{d:10,s:'MECHANICAL',dc:S=>S.fault||9}, ok:['<jeep','It runs.'], no:['<jeep','Try again. A belt needs 8, a hose or tyres 9.']},
        {k:'j3', t:'Try anyway', n:'2 h', if:'If it cannot', to:['<jeep','Nothing. −12% battery.']},
        {k:'j4', t:'Drive out', if:'Fixed, with 20% battery', to:[['end:drove-out','<jeep'],'Every radio session costs 4%.']},
        {k:'j5', t:'The radio', to:['radio','']},
        {k:'j6', t:'Back', to:[V,'']}]},
    {id:'water', at:[2,2], kind:'scene', tag:'Water', name:'Is there any in it?', fn:'drinkScene', text:'Six places, each wet or dry for the whole game. The south windmill is the best bet at 3 in 4. The north one is 15 in 100.',
      rows:[
        {k:'w1', t:'Fill everything', to:[V,'From a stock tank it makes you sick, and that costs water every hour.']},
        {k:'w2', t:'Strain it first', n:'2 h', if:'If it is foul', r:{d:8,s:'IMPROVISE',dc:7}, ok:[V,'Clean.'], no:[V,'You take it and get sick.']},
        {k:'w3', t:'Leave it', to:[V,'']}],
      auto:[V]},
    {id:'luck', at:[3,0,3], kind:'chance', tag:'Along the way', name:'What you meet', fn:['ev:*','maybeSnake','maybeTruck'],
      text:'Up to 4 walks in 10 turn something up, and where and when you walk decides what. Horses point at water. Ravens, dust, a sonic boom, bones and lights cost little or nothing. These five ask you something:',
      rows:[
        {k:'e1', t:'A plane: flash it', if:'With a mirror or mylar', r:{d:8,s:'IMPROVISE',dc:8,byhand:1}, ok:[V,'The search heats up.'], no:[V,'']},
        {k:'e2', t:'A plane: wave', to:[V,'Nothing.']},
        {k:'s1', t:'A rattlesnake: back off', r:{d:12,s:'FIELDCRAFT',dc:7}, ok:[V,''], no:[V,'Bitten. Heat climbs from now on.']},
        {k:'s2', t:'A rattlesnake: freeze', r:{d:20,s:'ENDURANCE',dc:9}, ok:[V,''], no:[V,'Bitten.']},
        {k:'t2', t:'A white truck: signal', r:{d:8,s:'IMPROVISE',dc:7}, ok:[V,'They saw you. The biggest search boost there is.'], no:[V,'']},
        {k:['t1','t3'], t:'A white truck: walk up, or ignore it', to:[V,'Nothing. Walking costs an hour.']},
        {k:'b1', t:'Bees at a tank: work around', n:'1 h', r:{d:12,s:'FIELDCRAFT',dc:8}, ok:[V,''], no:[V,'Stung. Heat +12.']},
        {k:'b2', t:'Bees: leave it', to:[V,'']},
        {k:['w1','w2'], t:'A storm: move, or sit it out', to:[V,'Sitting it out brings 2 to 5 litres of rain, a bit under half the time.']}],
      auto:[V]},
    {id:'cairn', at:[4,0], kind:'trail', tag:'Ray\u2019s trail', name:'The cairn', fn:'cacheScene', text:'His logbook, in three sittings, and a can somebody still looks after.',
      unlocks:[['box','Coordinates'],['radio','1530'],['mine','Batteries: light to go in'],['lid','Batteries: light to go down']],
      rows:[
        {k:'page:*', t:'Read the log', n:'30 min each', to:['<cairn','His habits: every stash is 3 easier to find. Then 1530. Then coordinates.']},
        {k:'k2', t:'Take the batteries', to:['<cairn','Light, for the mine and the shaft.']},
        {k:'k5', t:'The card in the lid', if:'After all three', to:['<cairn','His daughter.']},
        {k:'k6', t:'Sign the log', if:'After the card', to:['<cairn','Changes the last page of the game.']},
        {k:'k3', t:'Put the rocks back', to:[V,'']}]},
    {id:'radio', at:[4,1], kind:'trail', tag:'Ray\u2019s trail', name:'1530 on the dial', fn:'radioScene', text:'Only at night. The more you have found out, the more it says. With seven clues, a woman reads out a position.',
      unlocks:[['truck','The position is Ray\u2019s truck']],
      rows:[
        {k:'b:*', t:'Tune a station', n:'30 min', to:['<radio','−4% battery. Below 20% the Jeep will not start.']},
        {k:'rx', t:'Scan by day', to:['<radio','Nothing. −4% battery.']},
        {k:'rq', t:'Key off', to:['<jeep','']}]},
    {id:'box', at:[4,2], kind:'trail', tag:'Ray\u2019s trail', name:'The straight line', fn:'sensorScene', text:'Somebody buried something along it.',
      unlocks:[['lid','This is where you walk north from']],
      rows:[
        {k:'p1', t:'Dig it up', n:'2 h', r:{d:20,s:'ENDURANCE',dc:10}, ok:[V,'A box with a serial number. Two clues.'], no:[V,'Try again.']},
        {k:'p2', t:'Leave it', to:[V,'']}],
      auto:[V]},
    {id:'mine', at:[5,0], kind:'trail', tag:'Ray\u2019s trail', name:'The adit', fn:'mineScene', text:'Good shade at the mouth, and something further in.',
      rows:[
        {k:'m2', t:'Go in with a light', n:'1 h', if:'With the batteries', r:{d:12,s:'FIELDCRAFT',dc:9}, ok:['below','The bottle chamber.'], no:[V,'Bad air. Heat +22.']},
        {k:'m2b', t:'Go in blind', n:'1 h', if:'Without', r:{d:12,s:'FIELDCRAFT',dc:11}, ok:['below','The bottle chamber.'], no:[V,'Bad air. Heat +22.']},
        {k:'m4', t:'Go back in', if:'Once you have been', to:['below','']},
        {k:'m1', t:'Shelter at the mouth', n:'4 h', to:[[V,'<out'],'']},
        {k:'m3', t:'Leave it', to:[V,'']}]},
    {id:'truck', at:[5,1], kind:'trail', tag:'Ray\u2019s trail', name:'Ray\u2019s truck', fn:'truckScene', text:'Hidden until you hear the position, or stumble on it.',
      unlocks:[['lid','His last notebook: there is a lid']],
      rows:[
        {k:'v1', t:'The jerry cans', r:{d:12,s:'FIELDCRAFT',dc:7}, ok:['<truck','+16 litres.'], no:['<truck','+7 litres, and it makes you sick.']},
        {k:'v2', t:'The glovebox', n:'30 min', to:['<truck','His last notebook. There is a lid.']},
        {k:'v4', t:'The cab', to:['<truck','A photograph.']},
        {k:'v3', t:'Step back', to:[V,'']}]},
    {id:'lid', at:[5,2], kind:'trail', tag:'Ray\u2019s trail', name:'The lid', fn:'lidScene', text:'A steel plate in the playa, and air coming up.',
      rows:[
        {k:'l1', t:'Go down with a light', n:'2 h', if:'With the batteries', r:{d:20,s:'ENDURANCE',dc:9}, ok:['below',''], no:[V,'You climb out. Heat +14. It is open now.']},
        {k:'l1b', t:'Go down blind', n:'2 h', if:'Without', r:{d:20,s:'ENDURANCE',dc:14}, ok:['below',''], no:[V,'You climb out. Heat +14. It is open now.']},
        {k:'l4', t:'Go back down', if:'Once it is open', to:['below','']},
        {k:'l2', t:'Shelter in the shaft', n:'4 h', to:[[V,'<out'],'The coolest place in the valley.']},
        {k:'l3', t:'Leave it', to:[V,'']}]},
    {id:'below', at:[6,0,3], kind:'trail', tag:'Underground', name:'Below', fn:['enterRoom','onwardScene'], text:'Under the lid: the foot of the shaft, a maintenance bay, sixty metres of bottle wall, and the end, where his jacket is. In the mine: one chamber. The corridor keeps going north and the game never says where.',
      rows:[
        {k:'look:standpipe', t:'The standpipe in the bay', if:'Under the lid', to:['<below','A working tap. Fills you to 22 litres, once.']},
        {k:'look:*', t:'Look at anything else', to:['<below','A few minutes. Eleven more clues are down here.']},
        {k:'exit:*', t:'Walk on, or climb out', to:[['<below',V],'']}],
      auto:['<below']},
    {id:'stash', at:[7,0], kind:'scene', tag:'Found one', name:'One of Ray\u2019s stashes', fn:'stashScene', text:'4 to 9 litres, or about a third of that if a jug split. Five or six are hidden each game, among eleven places.', rows:[], auto:[V]},
    {id:'sights', at:[7,1], kind:'scene', tag:'Just looking', name:'Masts, homestead, boundary', fn:['calibScene','homesteadScene','boundaryScene'], text:'No rolls. The masts match the serial number on the buried box.', rows:[], auto:[V]},
    {id:'lost', at:[7,2], kind:'chance', tag:'In the dark', name:'You lost the line', fn:'strayed', text:'You walk the full distance and come out somewhere else. The water is spent.', rows:[], auto:[V]},
    {id:'out', at:[8,0,3], kind:'scene', tag:'Any walk, any wait', name:'Somebody finds you', fn:'rescued', text:'Rolled quietly after every walk and wait. The chance depends on where you are.',
      table:[['Where you are','Each hour'],['US 6','34%'],['At the Jeep, after days of searching','up to 20%'],['The graded road','5.5%'],['Two-tracks','1%'],['Anywhere else','under 1%, or about 3 times that if you left a note']],
      rows:[], auto:[['end:rescued-vehicle','At the Jeep'],['end:rescued-road','On a road'],['end:rescued-other','Anywhere else']]},
    {id:'end:drove-out', at:[9,0], kind:'end', mood:'good', name:'Drove out', text:'You found the fault, fixed it, and had 20% battery left to start it.', needs:[['jeep','j1','ok'],['jeep','j2','ok'],['jeep','j4']]},
    {id:'end:rescued-vehicle', at:[9,1], kind:'end', mood:'good', name:'Found at the Jeep', text:'You stayed, and somebody was looking.', needs:[['valley','rest:*'],['valley','act:flash','ok'],['luck','e1','ok'],['luck','t2','ok']]},
    {id:'end:rescued-road', at:[9,2], kind:'end', mood:'good', name:'Found on a road', text:'You walked to one. US 6 is by far the best.', needs:[['valley','go:*']]},
    {id:'end:rescued-other', at:[10,0], kind:'end', mood:'mid', name:'Found out there', text:'A white pickup with no markings.', needs:[['valley','act:note'],['luck','t2','ok']]},
    {id:'end:lost-thirst', at:[10,1], kind:'end', mood:'bad', name:'Thirst', text:'Nine hours after the water ran out. Walking and heat make it sooner.', needs:[]},
    {id:'end:lost-heat', at:[10,2], kind:'end', mood:'bad', name:'Heat', text:'Your core temperature got away from you.', needs:[]}
  ]
};

root.FLOW = F; root.FLOW_ORDER = ['jawbone-ridge','kellaths-drift','offline-protocol','adjusters-report','railroad-valley'];
if(typeof module !== 'undefined') module.exports = root;
})(typeof window !== 'undefined' ? window : {});
