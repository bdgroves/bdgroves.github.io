import {localStop,loop} from './field-route.js';
// Rules and prose adapted from Brooks Groves' Railroad Valley: Nine Litres.
const Engine={refreshStatus(){},log(){},sfxSuccess(){},pick:arr=>arr[Math.floor(Math.random()*arr.length)]};
const terrain=[  { id:'jeep',      name:"The Jeep",             lat:38.3180, lon:-115.7450, t:'road',   el:1460},
  { id:'mill_s',    name:"Windmill, south",      lat:38.2050, lon:-115.7000, t:'water',  el:1482},
  { id:'homestead', name:"The homestead",        lat:38.2650, lon:-115.6720, t:'ruin',   el:1520},
  { id:'trough',    name:"Stock tank",           lat:38.2280, lon:-115.7240, t:'water',  el:1478},
  { id:'cow',       name:"Cattle",               lat:38.2440, lon:-115.7050, t:'bajada', el:1490},
  { id:'mill_n',    name:"Windmill, north",      lat:38.4260, lon:-115.7960, t:'water',  el:1447},
  { id:'cache',     name:"Cairn on the point",   lat:38.3960, lon:-115.6480, t:'ridge',  el:1720},
  { id:'headframe', name:"Collapsed headframe",  lat:38.3680, lon:-115.5750, t:'mine',   el:1960},
  { id:'well',      name:"The well",             lat:38.2620, lon:-115.6760, t:'ruin',   el:1518},
  { id:'tank_e',    name:"Buried tank",          lat:38.3020, lon:-115.6620, t:'water',  el:1545},
  { id:'spring_w',  name:"Seep below the rocks", lat:38.3760, lon:-115.9480, t:'wash',   el:1810},
  { id:'sensor',    name:"Something buried",     lat:38.2900, lon:-115.7860, t:'playa',  el:1436},
  { id:'truck',     name:"A vehicle",             lat:38.3740, lon:-115.8760, t:'bajada', el:1560},
  { id:'baj_e',     name:"East bajada",          lat:38.3260, lon:-115.6300, t:'bajada', el:1610}];
terrain.push({id:'twotrack_s',name:'Two-track, south',lat:38.220,lon:-115.780,t:'road',el:1470},{id:'lid',name:'The lid',lat:38.308,lon:-115.786,t:'playa',el:1440},{id:'field',name:'Open valley',lat:0,lon:0,t:'bajada',el:1450});
const N=Object.fromEntries(terrain.map(n=>[n.id,n]));
const TERRAIN={road:{pace:4.0},playa:{pace:4.0},bajada:{pace:3.2},wash:{pace:3.0},ridge:{pace:2.2},mine:{pace:2.5},ruin:{pace:3.5},water:{pace:3.4}};
function metres(a,b){
  const R=6371000, rad=d=>d*Math.PI/180;
  const dp=rad(b.lat-a.lat), dl=rad(b.lon-a.lon);
  const x=Math.sin(dp/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dl/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}
function km(a,b){ return metres(N[a],N[b])/1000; }
// Hours on foot, terrain-weighted, with a climb penalty (Naismith-ish).
function hours(a,b){
  const d = km(a,b);
  const pace = (TERRAIN[N[a].t].pace + TERRAIN[N[b].t].pace)/2;
  const climb = Math.max(0, N[b].el - N[a].el);
  return d/pace + climb/600;
}
function tempAt(h){
  const x = ((h % 24) - 4) / 24 * Math.PI * 2;
  return Math.round(26 - 12 * Math.cos(x));      // ~14C at 04:00, ~38C at 16:00
}
function temp(){ return tempAt(player.clock); }
function clockStr(h){
  const t = ((h % 24) + 24) % 24;
  const hh = Math.floor(t), mm = Math.floor((t - hh) * 60);
  return String(hh).padStart(2,'0') + ':' + String(mm).padStart(2,'0');
}
function isNight(h){ const t=(h%24+24)%24; return t < 5.5 || t >= 20.0; }
function lightWord(){
  const t = (player.clock % 24 + 24) % 24;
  if(t < 4.5)  return 'dark';
  if(t < 6.0)  return 'first grey';
  if(t < 8.0)  return 'early light';
  if(t < 11.0) return 'morning';
  if(t < 15.0) return 'high sun';
  if(t < 18.5) return 'late heat';
  if(t < 20.0) return 'evening';
  return 'dark';
}

/* Litres per hour. Heat drives everything. */
function drinkRate(activity){
  const T = temp();
  const over = Math.max(0, T - 20);
  if(activity === 'walk')  return 0.40 + over * 0.055;
  if(activity === 'shade') return 0.10 + over * 0.016;
  return 0.14 + over * 0.034;                        // resting in the open
}
function heatGain(activity){
  const T = temp();
  if(activity === 'walk')  return Math.max(-6, (T - 30) * 1.7);
  if(activity === 'shade') return Math.min(0, (T - 34) * 0.5) - 5;
  return (T - 33) * 0.6 - 1;
}

function consumeWater(need){
  const buffered=Math.min(player.hydration,need);
  player.hydration-=buffered; need-=buffered;
  const supply=Math.min(need,player.water);
  player.water=Math.max(0,player.water-supply);
  player.canteen=Math.max(0,player.canteen-supply);
  // Automatically refill the canteen from the spare container when needed.
  if(player.canteen<.000001&&player.water>0)player.canteen=Math.min(1,player.water);
  return need-supply;
}
function collectWater(amount){
  const accepted=Math.min(Math.max(0,amount),Math.max(0,player.maxWater-player.water));
  player.water+=accepted;player.canteen=Math.min(1,player.water,player.canteen+accepted);
  return accepted;
}
function sip(){
  const amount=Math.min(.25,player.water,Math.max(0,.5-player.hydration)+(player.dry>0?.25:0));
  if(amount<.000001)return 0;
  player.water-=amount;player.canteen=Math.max(0,player.canteen-amount);
  if(player.canteen<.000001&&player.water>0)player.canteen=Math.min(1,player.water);
  // Some of the drink pays an existing dehydration debt, the rest is a finite buffer.
  const recovery=Math.min(amount,player.dry*.15);
  player.dry=Math.max(0,player.dry-recovery/.15);
  player.hydration=Math.min(.5,player.hydration+amount-recovery);
  return amount;
}
function advance(h,activity){
  if(!Number.isFinite(h)||h<0)throw Error('Invalid elapsed time');
  while(h>1e-10&&!dead()){const step=Math.min(.25,h);advanceStep(step,activity);h-=step}
}
function advanceStep(h, activity){
  player.clock += h;
  while(player.clock >= 24){ player.clock -= 24; player.day += 1; }
  const need = drinkRate(activity) * h;
  const short=consumeWater(need);
  if(short>1e-9){
    // Once you are out, heat and effort decide how fast this goes.
    const T = temp();
    const load = (activity === 'walk' ? 1.7 : activity === 'shade' ? 0.75 : 1.0);
    const heat = 1 + Math.max(0, T - 24) / 22;
    player.dry += h * (short/need) * load * heat;
  }
  player.core  = Math.max(0, Math.min(100, player.core + heatGain(activity) * h));
  if(player.bitten) player.core = Math.min(100, player.core + h * 1.1);
  if(player.sick) consumeWater(h*.06*player.sick);
  if(activity === 'walk'){
    // dehydration makes everything worse, including your feet
    const dry = player.water < 2 ? 1.5 : 1;
    player.feet = Math.min(100, player.feet + h * 2.2 * (player.bitten?1.3:1) * dry);
  } else {
    player.feet = Math.max(0, player.feet - h * 1.4);
  }
  // Nobody starts looking on day one, and if nobody is expecting
  // you, nobody starts looking at all.
  if(player.day >= 2){
    player.searchHeat += h * (player.day >= 3 ? 1.6 : 0.7) * RUN.expected.rate;
  }
  Engine.refreshStatus();
}

/* How wrong things are, in one number. Drives the prose. */
function strain(){
  // Below ~9 L you are on a budget; at zero the clock is player.dry,
  // which is what actually kills you.
  const thirst = player.water <= 0
    ? 70 + Math.min(30, player.dry / 9 * 30)
    : Math.max(0, 70 - player.water/9*70);
  return Math.round(Math.min(100, Math.max(thirst, player.core*0.85, player.feet*0.55)));
}
function condition(){
  const s = strain();
  if(player.water <= 0) return 'critical';
  if(s >= 75) return 'bad';
  if(s >= 50) return 'poor';
  if(s >= 25) return 'worn';
  return 'ok';
}

/* Walking gets slower as you fall apart. */
function paceFactor(){
  let f = 1;
  if(player.feet > 55) f *= 0.82;
  if(player.feet > 80) f *= 0.78;
  if(player.core > 60) f *= 0.85;
  if(player.water < 2) f *= 0.85;
  return f;
}
const EXPECTED = {
  soon: {
    key:'soon',
    line:"You told your sister you would call Tuesday night. It is Sunday. She is the kind of person who calls the county when you do not.",
    hint:"Somebody will miss you, and soon.",
    rate:1.0
  },
  eventually: {
    key:'eventually',
    line:"You mentioned to the guy at the motel in Ely that you were headed down the valley. He nodded. He may or may not have been listening, and you are not on his register past tonight.",
    hint:"Somebody might miss you. Eventually. Maybe.",
    rate:0.35
  },
  nobody: {
    key:'nobody',
    line:"You did not tell anyone. Not because you are careless \u2014 because there was nobody to tell, and because it was going to be a day trip, and because it always has been before.",
    hint:"Nobody knows you are out here.",
    rate:0.0
  }
};

/* ---------------- WHO YOU ARE ---------------- */
const FAULTS = {
  belt:   { name:"serpentine belt",  fixable:true,  dc:8,
            clue:"Shredded rubber on the skid plate and a squeal you ignored for twenty miles.",
            fix:"The spare belt is the right one. Twenty knuckle-splitting minutes and it turns over." },
  fuel:   { name:"fuel pump",        fixable:false, dc:99,
            clue:"Cranks strong, catches for half a second, dies. No pressure at the rail.",
            fix:"" },
  hose:   { name:"upper radiator hose", fixable:true, dc:9,
            clue:"Green all down the block and a puddle already dried to a stain.",
            fix:"Duct tape, a hose clamp, and the last of the drinking water going into the radiator instead of you." },
  spark:  { name:"crank sensor",     fixable:false, dc:99,
            clue:"Cranks and cranks and never once tries to fire. No codes you can read without a scanner.",
            fix:"" },
  tyre:   { name:"two flats",        fixable:true,  dc:9,
            clue:"One sidewall opened on a rock and the spare went soft an hour later.",
            fix:"Plug kit, a lot of pumping, and a tyre that will hold if you drive it like it is made of glass." }
};

/* ---------------- WATER IN THE GROUND ----------------
   Every source is a question, and the answer changes per trip. */
function rollWater(){
  const r = ()=> Math.random();
  return {
    mill_s:  r() < 0.75 ? {L: 4 + Math.random()*6,  foul:true }  : null,
    mill_n:  r() < 0.15 ? {L: 1 + Math.random()*2,  foul:true }  : null,
    trough:  r() < 0.60 ? {L: 3 + Math.random()*5,  foul:true }  : null,
    tank_e:  r() < 0.45 ? {L: 5 + Math.random()*8,  foul:false } : null,
    well:    r() < 0.50 ? {L: 6 + Math.random()*10, foul:false } : null,
    spring_w:r() < 0.55 ? {L: 2 + Math.random()*3,  foul:false } : null
  };
}
function sourceHere(){ return RUN.water[player.at] !== undefined; }

/* ---------------- STATE ---------------- */
let RUN = {};
function rollRun(){
  RUN = {
    fault: Engine.pick(Object.keys(FAULTS)),
    expected: EXPECTED[Engine.pick(['soon','soon','eventually','eventually','nobody','nobody'])],
    water: rollWater(),
    caches: rollCaches(),
    band:  Engine.pick([640, 1160, 720])
  };
}

function freshState(){ return {
  kit:null,
  stats:{MECHANICAL:1, FIELDCRAFT:1, ENDURANCE:1, IMPROVISE:1},
  at:'jeep',
  visited:{jeep:true},
  spotted:{},
  legs:0,
  walked:0,        // km on foot
  clock:14.5,      // hours since midnight, day 1. It broke down in the afternoon.
  day:1,
  water:9.0,       // litres. Everything you have.
  canteen:1, hydration:0, position:null, underground:false,
  core:0,          // heat strain, 0-100
  dry:0,           // effective hours since the water ran out
  feet:0,          // wear, 0-100
  shaded:false,
  searchHeat:0,    // how likely anyone is looking for you yet
  battery:100,     // shared between the radio and the starter motor
  diagnosed:false,
  fixed:false,
  mirror:false,
  mylar:false,
  drank:{},        // sources already emptied
  read:{},         // sources you have assessed from a distance
  note:false,      // did you say where you were going
  threads:[],      // the other situation
  anomaly:0,
  batteries:false,
  readPages:[],    // which sections of the logbook you have read
  pulled:{},       // stashes already emptied
  seenRooms:[],    // rooms entered
  looked:[],       // things examined, as 'room:thing'
  trucks:0,        // times you have been watched
  ravens:0,        // it has been following you
  signed:false,    // did you put your name in the book
  tapped:false,    // found the standpipe
  maxWater:22,     // everything you own, full
  carrierHits:0,   // nights spent on 1530
  repairTries:0,   // how many times you have gone at it
  sick:0,          // from bad water
  bitten:false,
  dead:null,
  saved:null
}; }
let player;
function shadeHere(){
  if(player.underground)return 'good';
  const t = N[player.at].t;
  if(player.at === 'jeep') return 'good';          // the vehicle itself
  if(t === 'mine' || t === 'ruin') return 'good';
  if(t === 'wash' || t === 'ridge') return 'some'; // a cutbank, a boulder
  return 'none';                                   // playa, bajada: nothing
}
function rescueChancePerHour(){
  if(player.underground)return 0;
  const id = player.at;
  const n = N[id];
  // A parked vehicle is a target an aircraft can actually see.
  if(id === 'jeep'){
    return Math.min(0.20, player.searchHeat * 0.0045);
  }
  // Roads depend on traffic, not on anyone looking for you.
  if(n.t === 'road'){
    if(id === 'us6')    return 0.34;
    if(id === 'graded') return 0.055;
    return 0.010;                                   // two-tracks
  }
  // Out in the country, essentially nobody \u2014 unless a search is
  // running and you told them which way you went.
  const base = 0.0008 + Math.min(0.006, player.searchHeat * 0.00012);
  return player.note ? base * 3.2 : base;
}
function rollRescue(hours){
  const p = rescueChancePerHour();
  const miss = Math.pow(1 - p, hours);
  return Math.random() > miss;
}
function found(t){ return player.threads.indexOf(t) !== -1; }
function pickUp(t){
  if(found(t)) return false;
  player.threads.push(t);
  player.anomaly += 1;

  Engine.refreshStatus();
  return true;
}
function lucidity(){
  let l = 100;
  if(player.water < 4) l -= (4 - player.water) * 9;
  l += player.hydration*12;
  if(player.water <= 0) l -= 25;
  l -= player.core * 0.35;
  l -= Math.min(20, player.dry * 2.5);
  if(player.bitten) l -= 10;
  return Math.min(100,Math.max(0, Math.round(l)));
}
/* Pick a description appropriate to how much you can trust yourself.
   plain = you are fine. thin = something is a little off.
   gone = you are in no condition to be a witness to anything. */
function seen(plain, thin, gone){
  const L = lucidity();
  if(L > 70) return plain;
  if(L > 40) return thin;
  return gone;
}


const CACHE_SITES = ['cache','headframe','homestead','mill_s','mill_n','trough','tank_e','well','baj_e','sensor'];

function rollCaches(){
  // Five or six reachable sites have a finite stash this run.
  const sites = CACHE_SITES.slice();
  const out = {};
  const n = 5 + Math.floor(Math.random()*2);
  for(let i=0;i<n;i++){
    const pick = sites.splice(Math.floor(Math.random()*sites.length),1)[0];
    out[pick] = {
      L: 4 + Math.random()*5,
      intact: Math.random() < 0.7,
      note: Math.random() < 0.45
    };
  }
  return out;
}
function cacheHere(){ return RUN.caches[player.at] && !player.pulled[player.at]; }

/* Once you have read him, you know how he thought. */
function knowsHisHabits(){ return found('log') || found('coords'); }
const LOGBOOK = [
  { id:'log1', label:'THE EARLY ENTRIES \u00b7 2001\u20132002', thread:'log',
    plain:
      "<i>04/2001 \u2014 FTF. Drove down from Ely for the Dutchman dump, got skunked, found this instead. Good spot. Left a compass. \u2014 R.H.</i><br><br>" +
      "<i>09/2001 \u2014 Dana with me. She had it in four minutes and I had it in twenty-five and I am not going to hear the end of this. Two amber, one aqua out of the dump below. \u2014 R.H.</i><br><br>" +
      "<i>12/2001 \u2014 Cold, no wind. Walked the fence line out of habit. Spoil along it for about a mile, backfilled rough, no settling yet. Somebody trenched this in the last year or two. Nothing on it above ground.</i><br><br>" +
      "<i>03/2002 \u2014 Antelope on the playa first light, forty head. Dug the east dump, mostly clear glass, one good cobalt base. Trench still bothering me.</i>",
    thin:
      "<i>Drove down from Ely for the Dutchman dump, got skunked, found this instead.</i> \u2026 " +
      "<i>Dana with me. She had it in four minutes and I had it in twenty-five.</i> \u2026 " +
      "<i>Spoil along it for about a mile, backfilled rough, no settling yet.</i><br><br>" +
      "You have to hold the book at arm's length to focus, which is new.",
    gone:
      "Ordinary entries. A man, a girl called Dana, antelope, glass, weather. One of them is about spoil along a fence line and you read that one four times." },

  { id:'log2', label:'THE MIDDLE ENTRIES \u00b7 2002\u20132003', thread:'freq',
    plain:
      "<i>06/2002 \u2014 Walked the trench line 2.6km with the probe. It does not go to the site. It runs past it, parallel, sixty yards this side of the fence. No riser, no pedestal, no marker tape in the spoil. You do not lay cable and not flag it. Nobody lays cable and not flags it.</i><br><br>" +
      "<i>09/2002 \u2014 BLM office in Ely. No permit on file, no work order, girl at the counter could not have been nicer and had no idea what I was describing. Called the co-op too. Not ours.</i><br><br>" +
      "<i>11/2002 \u2014 Bad night, slept in the truck. Ran the AM band for something to do. Carrier on 1530. No modulation, no ID, no fade. It is still there at four in the morning.</i><br><br>" +
      "<i>04/2003 \u2014 1530 again. On four minutes, off eleven seconds, on four minutes. Timed it two hours, never varied by more than a second. That is not a fault. Faults drift.</i>",
    thin:
      "<i>It runs past it, parallel, sixty yards this side of the fence. No marker tape in the spoil.</i> \u2026 " +
      "<i>No permit on file. Not ours.</i> \u2026 <i>Carrier on 1530. No modulation, no ID, no fade.</i> \u2026 " +
      "<i>Never varied by more than a second. That is not a fault. Faults drift.</i>",
    gone:
      "Trench. Parallel. No permit. 1530. Four minutes, eleven seconds. <i>Faults drift.</i> You are getting the words without much of what holds them together." },

  { id:'log3', label:'THE LAST ENTRIES \u00b7 2004', thread:'coords',
    plain:
      "<i>01/2004 \u2014 White pickup on the rise when I came out. Sat the whole time I was at the cairn. Left when I left. No plate I could read at that range.</i><br><br>" +
      "<i>03/2004 \u2014 Two today. I waved. One of them waved back, which I did not expect and have thought about since.</i><br><br>" +
      "<i>05/2004 \u2014 Dug the line at the coordinates below. Grey conduit, thumb gauge, and a sealed enclosure spliced in at a pull point. Stub antenna. Inventory tag, letter-dash-seven-and-year, same format we use. Not our numbers. Photographed it and put the spoil back the way I found it.</i><br><br>" +
      "<i>08/2004 \u2014 Film came back 24 blanks. Could be the lab. Taking the good camera in September and doing it properly.</i><br><br>" +
      "<b>1530 all night now. Not a station.</b><br>" +
      "<span style=\"font-family:monospace;\">38\u00b017.4' N &nbsp; 115\u00b047.2' W</span>",
    thin:
      "<i>Sat the whole time I was at the cairn. Left when I left.</i> \u2026 " +
      "<i>One of them waved back, which I did not expect.</i> \u2026 " +
      "<i>Same format we use. Not our numbers.</i> \u2026 <i>Film came back 24 blanks. Could be the lab.</i> \u2026 " +
      "<i>Taking the good camera in September.</i><br><br><b>1530 all night now. Not a station.</b> And coordinates.",
    gone:
      "White pickup. Waved back. Twenty-four blanks. Going back in September. 1530 all night now, not a station, and a set of numbers you copy onto your hand because you do not trust yourself to keep them any other way." }
];
const BANDS = [
  { khz:640, call:"KFI", city:"Los Angeles",
    night:["A traffic report. Southbound 405 is stacked to the airport and a caller is furious about it. It is 2 a.m. and somebody in Los Angeles is furious about the 405.",
           "Ads for a mattress warehouse in Torrance, delivered with tremendous urgency, to you, here."],
    day:null },
  { khz:1160, call:"KSL", city:"Salt Lake City",
    night:["Regional forecast. Moisture pushing up out of Arizona, thunderstorms possible over the eastern Nevada ranges tomorrow afternoon.",
           "Forecast: high pressure, clear, no precipitation anywhere in the Great Basin for five days."],
    day:null },
  { khz:720, call:"KDWN", city:"Las Vegas",
    night:["Cattle prices, then a county road advisory for Nye and Lincoln. Nothing about a Jeep. Nobody has reported you yet, or nobody has told the radio.",
           "A swap-meet show. A man is trying to sell a horse trailer to nobody at all."],
    day:null },
  { khz:1070, call:"KNX", city:"Los Angeles",
    night:["News on the hour, fading up and down like someone is turning a dial that is not your dial.",
           "It comes in for eleven seconds at a time and goes out for thirty. You listen to eleven-second pieces of the world."],
    day:null },
  { khz:1200, call:"\u2014", city:"nowhere in particular",
    night:["A man is taking calls about lights over Nye County. The caller describes a ridge. You are looking at that ridge.",
           "Somebody is explaining, patiently and at length, what the government has out here. He is wrong about most of it and right about the fence."],
    day:null },
  { khz:1530, call:"", city:"", odd:true,
    night:["A carrier. No modulation, no station identification, no programme. Just something transmitting on 1530 and saying nothing at all.",
           "Still there. Same frequency, same nothing. It was there last night too, if you were listening last night."],
    day:null }
];


/* 1530 is a carrier and nothing else, until you have found enough
   for your own head to start doing the work. */
function carrierLine(){
  const n = player.anomaly;
  if(!found('freq')){
    // You can get there without the logbook. It just takes sitting
    // with it, which is the one thing staying at the Jeep gives you.
    player.carrierHits = (player.carrierHits || 0) + 1;
    if(player.carrierHits === 1)
      return "1530 is not silent and it is not a station either. There is a steady tone sitting on the frequency \u2014 the sound a transmitter makes when it is switched on and nobody is talking into it. " +
             "No music, no voice, no station name, ever. Just a transmitter, on, saying nothing.";
    if(player.carrierHits === 2)
      return "Still there. Same frequency, same nothing. You leave it running while you do other things and it does not go away.";
    if(player.carrierHits === 3)
      return seen(
        "Third listen. You start timing it, because there is nothing else to do with a battery and a dial. It runs about four minutes, drops out for a few seconds, and comes back.",
        "You have started timing it. Four minutes, a gap, four minutes. You are aware that timing a carrier is not a normal way to spend a night.",
        "You time it. You have been timing it. You could not say for how long."
      );
    pickUp('freq');
    return seen(
      "Eleven seconds. The gap is eleven seconds, every four minutes, and you have it twice running now. Nothing that is not a machine keeps time like that.",
      "Eleven seconds, four minutes, eleven seconds. You have it twice and you wanted it both times, and you know what that is worth.",
      "Eleven. Four. Eleven. You have written it on the inside of the door with a pen that is running out."
    );
  }
  if(n <= 2) return seen(
    "This is the frequency out of R.H.'s logbook, and it is doing exactly what he wrote down in 2002: on all night, not a station, a transmitter with nothing on it. " +
    "He noted it twenty-four years ago. It is still here, still on, still saying nothing.",
    "1530. On all night, not a station, exactly as written. Twenty-three years later. You sit with the key on longer than you meant to.",
    "1530 all night now. Not a station. You are reading a dead man's handwriting off the inside of your own eyelids and the carrier is still there."
  );
  if(n <= 4) return seen(
    "The carrier holds steady for four minutes, then drops out for eleven seconds, then comes back. You wait. Four minutes. Eleven seconds. Four minutes.",
    "It goes away for eleven seconds every four minutes. You have timed it twice and got eleven both times, and you are aware that you wanted it to be eleven both times.",
    "Four minutes and then a gap. You have been counting the gaps instead of sleeping and you could not say for how long."
  );
  if(n <= 6) return seen(
    "Under the carrier, very low, there is structure \u2014 a fast repeating tone pattern, the sound a modem makes. It is not talking to you. It is not talking to anybody who listens on this band.",
    "There is something under the carrier. Fast, regular, machine. You know what data sounds like and this sounds like data, and you also know what your own head sounds like at this point.",
    "There is something under it and you cannot tell any more whether the something is in the radio."
  );
  if(!found('digits')){
    pickUp('digits');
    unlockTruck();
    return seen(
      "Four minutes, eleven seconds of nothing, and in the gap tonight \u2014 once, clearly, in the clear \u2014 a woman's voice reading a string of digits. " +
      "Six of them, then six more, then the carrier again.<br><br>You write them down before you have finished deciding whether you heard them. " +
      "Then you sit looking at what you have written, because a number in that format is not a number. It is a place. " +
      "It is about thirteen kilometres west of here, out on the bajada under the Pancakes, and there is nothing there.",
      "Digits in the gap. Six and six. You write them down and then you look at what you have written and understand the format, and it is a position, " +
      "and it is west, under the Pancakes, where there is nothing.",
      "There were numbers and you wrote them on your hand and the hand says a place. West. You do not remember deciding to write it."
    );
  }
  return seen(
    "The carrier, the gap, the carrier. No voice tonight. You wait through six cycles to be sure.",
    "No voice tonight. You wait anyway, longer than you should, with a battery you cannot spare.",
    "Nothing tonight. You keep the key on regardless."
  );
}


function unlockTruck(){player.spotted.truck=true}

const $=id=>document.getElementById(id),saveKey='railroad.valley.signal.field.1';
const dead=()=>player.core>=100?'heat':player.dry>=9?'thirst':'';
function simulate(fn){let orig=player;player={...player};try{return fn()}finally{player=orig}}
function budget(){
 return simulate(()=>{let n=0;const kind=shadeHere()==='none'?'rest':'shade';
 while(!dead()&&n<2000){advance(.5,kind);n++}
 return (n/2)+' h to death · 30 min '+(kind==='shade'?'shade':'rest')+' turns, no rescue'})
}
function forecast(h,a){return simulate(()=>{let w=player.water;advance(h,a);return [
 +(h*60).toFixed(2)+' min',(w-player.water).toFixed(3)+' L',clockStr(player.clock),temp()+'°C','heat '+player.core.toFixed(1)+'/100',dead()?'FATAL · '+dead():''].filter(Boolean).join(' · ')})}
let audio,noise;
function receive(b,quality=lucidity()){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{
   audio??=new AC();audio.resume();
   const t=audio.currentTime,d=5.2,buf=audio.createBuffer(1,Math.floor(audio.sampleRate*d),audio.sampleRate),a=buf.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain(),out=audio.createGain();src.buffer=buf;filter.type='bandpass';filter.frequency.value=b?(quality>70?820:quality>40?1120:1680):1800;
   src.connect(filter).connect(g).connect(out).connect(audio.destination);
   out.gain.setValueAtTime(.0001,t);out.gain.linearRampToValueAtTime(1,t+.08);out.gain.setValueAtTime(1,t+d-.14);out.gain.linearRampToValueAtTime(.0001,t+d);
   g.gain.setValueAtTime(.12,t);g.gain.linearRampToValueAtTime(b?.odd ? .012 : b ? .048 : .10,t+.3);src.start(t);src.stop(t+d);
   if(b?.odd){
     const o=audio.createOscillator(),gain=audio.createGain();o.frequency.value=quality>70?372:quality>40?354:326;o.connect(gain).connect(out);
     // A 60x compressed four-minute carrier and eleven-second dropout.
     g.gain.setValueAtTime(.012,t+3.98);g.gain.linearRampToValueAtTime(.10,t+4);g.gain.setValueAtTime(.10,t+4.18);g.gain.linearRampToValueAtTime(.012,t+4.2);
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.031,t+.22);gain.gain.setValueAtTime(.031,t+3.98);gain.gain.linearRampToValueAtTime(0,t+4);gain.gain.setValueAtTime(0,t+4.18);gain.gain.linearRampToValueAtTime(.031,t+4.2);
     if(quality<=70){const wobble=audio.createOscillator(),depth=audio.createGain();wobble.frequency.value=quality>40?2:4;depth.gain.value=quality>40?8:24;wobble.connect(depth).connect(o.frequency);wobble.start(t);wobble.stop(t+d)}
     o.start(t);o.stop(t+d)
   }
 }catch{}
}

export function story(visit,stops,light,release,moveTo,drinkFX,heightAt){
 const D=$('folio'),bar=$('storyBar'),time=$('time');
 let active=false,canSave=true,lastSave=0,lastClock=-1,lastUI=0;
 const where={};stops.forEach((s,i)=>where[terrain[i].id]=s);
 Object.assign(where,{well:['Well',6121,6130,-3,4,-.65,-.23],tank_e:['Buried tank',7282,1674,-3,4,-.65,-.18],sensor:['Dig site',-3543,3155,-3,4,-.65,-.21],truck:['Vehicle',-11528,-6067,-3,4,-.65,-.15],baj_e:['East bajada',10040,-1031,-3,4,-.65,-.09],twotrack_s:['Two-track, south',-2916.32,10915.36,-3,4,-.65,-.1],lid:['The lid',-3543,1155,-3,4,-.65,-.21]});
 const ended=()=>player.dead||player.saved;
 function save(){try{localStorage.setItem(saveKey,JSON.stringify({player,RUN}))}catch{canSave=false}}
 function stored(){try{return JSON.parse(localStorage.getItem(saveKey))}catch{return null}}
 function jump(){player.position=visit(where[player.at]);}
 function siteName(){return player.underground?'Below the playa':(where[player.at]?.[0]||'Open valley')}
 function unlocked(id){return !(id==='truck'&&!found('digits')||id==='sensor'&&!found('coords')||id==='well'&&!player.visited.homestead||id==='tank_e'&&!player.visited.baj_e||id==='lid'&&!(found('camera')&&found('sensor')))}
 function nearest(x,z){
   let best='field',d=26;
   for(const [id,s] of Object.entries(where)){if(!unlocked(id))continue;let m=Math.hypot(x-s[1],z-s[2]);if(id==='jeep'&&m>8)continue;if(m<d){d=m;best=id}}
   return best;
 }
 function updateHUD(now=performance.now(),force=false){
   if(!active)return;
   const m=Math.floor(player.clock*60);
   if(m!==lastClock||force){lastClock=m;time.value=Math.min(1439,m);light()}
   if(force||now-lastUI>180){lastUI=now;$('meter').innerHTML='<b>'+player.water.toFixed(2)+' L</b> &nbsp; '+clockStr(player.clock)+' · '+temp()+'°C &nbsp; Day '+player.day+'<br>Clarity '+lucidity()+'% · Battery '+player.battery+'% · '+condition()+'<span class="water-track"><i style="width:'+Math.min(100,player.water/22*100)+'%"></i></span><small>'+siteName()+' · '+player.walked.toFixed(2)+' km on foot</small>';
     document.body.dataset.clarity=lucidity()>70?'clear':lucidity()>40?'thin':'gone';
   }
   if(force||now-lastSave>2500){lastSave=now;save()}
 }
 addEventListener('pagehide',()=>{if(active)save()});
 function report(){return 'Day '+player.day+' · '+clockStr(player.clock)+' · '+temp()+'°C · '+player.water.toFixed(2)+' L · Clarity '+lucidity()+'% · '+condition()+' · '+player.battery+'% battery'}
 function sync(){
 document.body.classList.toggle('playing',active);
 if(!active){delete document.body.dataset.clarity;bar.innerHTML='<button id="action">'+(stored()?'Resume story':'Play story')+'</button>';$('action').onclick=intro;$('meter').textContent='';return}
 updateHUD(performance.now(),true);
 bar.innerHTML='<button id="action">'+(ended()?'Outcome':'Inspect / actions')+'</button><button id="canteen">Water</button><button id="journal">Notes</button>';
 $('action').onclick=hub;$('journal').onclick=notes;$('canteen').onclick=pack;
 }
 function page(title,body='',style=''){
 release();if(!D.open)D.showModal();
 D.innerHTML='<div class="eyebrow">Railroad Valley &nbsp; / &nbsp; Nine Litres</div><h2>'+title+'</h2>'+(active?'<div class="info">'+report()+'<br>'+(ended()?'Trip ended':budget())+'</div>':'')+(body?'<p class="'+style+'">'+body+'</p>':'');D.scrollTop=0
 }
 function btn(title,fn,sub='',cls=''){
 let b=document.createElement('button');b.type='button';b.className=cls;b.innerHTML=title+(sub?'<small>'+sub+'</small>':'');b.onclick=fn;D.append(b);return b
 }
 const back=()=>btn('Back to actions',hub,'','back');
 const close=()=>btn('Look around',()=>D.close(),active?'Move with the stick or WASD. Choose Bearings to find your way.':'','back');
 function log(title,line){player.entries.unshift({title,body:line,date:'Day '+player.day+' · '+clockStr(player.clock)});player.entries.length=Math.min(70,player.entries.length)}
 function result(title,line,next=hub,style=''){log(title,line);sync();page(title,line,style);btn('Continue',next);close()}
 function finish(reason){if(dead())player.dead=dead();else player.saved=reason;sync();outcome()}
 function outcome(){page(player.dead?'The valley':player.saved==='drove'?'The engine catches':'Found',player.dead?(player.dead==='heat'?'Heat strain reached 100.':'Nine effective hours dry. The water was gone long before the light.'):(player.saved==='drove'?'For a moment you keep your hand on the key. Then you put the Jeep in gear.':'Someone has seen you. This time the engine gets louder.'));btn('Field notes',notes);btn('New trip',intro);btn('Free walk',free)}
 function timed(title,h,kind,fn,extra='',battery=0){
 return btn(title,()=>{
 if(ended()||player.battery<battery)return;
 player.battery-=battery;advance(h,kind);if(dead())return finish();
 fn();sync()
 },forecast(h,kind)+(battery?' · −'+battery+'% battery':'')+(extra?' · '+extra:'')).disabled=player.battery<battery
 }
 function free(){if(active)save();active=false;dial=1530;sync();visit(0);D.close()}
 function whoKnows(kit){page('Before you left','Back up four hours, to the gravel outside the motel in Ely, with the Jeep loaded and the morning still cold.<br><br>You have done this drive a hundred times. Did you tell anybody where you were going?');btn('You called your sister',()=>start(kit,'soon'),'The safe one · somebody will miss you, and soon');btn('You mentioned it to the motel guy',()=>start(kit,'eventually'),'The gamble · somebody might miss you. Eventually. Maybe.');btn('You told nobody',()=>start(kit,'nobody'),'The hard one · nobody is coming to look for you');btn('Back',kits,'','back')}
 function start(kit,who){
 dial=1530;
 rollRun();if(who&&EXPECTED[who])RUN.expected=EXPECTED[who];player=freshState();player.entries=[];player.kit=kit;
 if(kit==='country'){player.stats.FIELDCRAFT+=4;player.stats.MECHANICAL-=2;player.water=9}
 if(kit==='wrench'){player.stats.MECHANICAL+=4;player.stats.FIELDCRAFT-=2;player.water=8}
 if(kit==='careful'){player.stats.IMPROVISE+=2;player.stats.ENDURANCE++;player.mirror=true;player.water=15}
 active=true;jump();sync();
 const e=RUN.expected;result('The Jeep stopped at 14:30.',e.line+'<br><br>'+({soon:'Waiting in the shade of the Jeep is a plan. No search starts today.',eventually:'Waiting is a gamble. The motel clerk might remember you.',nobody:'Nobody is coming to search. Waiting here will not get you found.'})[e.key])
 }
 function kits(){page('Who came out here?',stored()?'Choosing a new traveller replaces this browser’s saved trip.':'Choose what you brought with you.');btn('You know this country',()=>whoKnows('country'),'9 L · Fieldcraft +4, Mechanical −2 · the middle of the road');btn('You work on your own vehicles',()=>whoKnows('wrench'),'8 L · Mechanical +4, Fieldcraft −2 · the hardest start');btn('You over-prepare',()=>whoKnows('careful'),'15 L and a signal mirror · Improvise +2, Endurance +1 · the forgiving one');btn('Back',intro,'','back')}
 function intro(){
 const s=stored();page('Nine Litres','The engine cuts out on a two-track in Railroad Valley. You coast until the tyres stop making noise.<br><br>The key is still turned. The radio is still on.<br><br>You have the water you packed: eight, nine or fifteen litres, depending on who you are. Get out alive. Start with the Jeep, or follow a line of old equipment out across the flats.');
 if(s)btn('Resume trip',()=>{player=s.player;RUN=s.RUN;dial=player.dial??1530;active=true;if(player.position)moveTo(player.position);else jump();sync();hub()},'Day '+s.player.day+' · '+(where[s.player.at]?.[0]||'Open valley'));
 btn(s?'Start another trip':'Begin the story',kits,'Every step and timed choice advances the survival simulation.');
 btn('Free walk',free,'Explore with the time slider. Your saved trip stays separate.','back')
 }
 function notes(){page('Field notes',canSave?'Saved on this browser. Reading these notes costs no time.':'This browser cannot save your trip.');back();for(const e of player.entries)btn(e.title,()=>{page(e.title,e.body,'paper');btn('Back to notes',notes);back()},e.date)}
 const roll=(s,d,dc)=>{const n=1+Math.floor(Math.random()*d),m=player.stats[s],ok=n+m>=dc;queueMicrotask(()=>showRoll({s,d,dc,n,m,ok}));return ok};
 // The roll is decided above; this only shows it, the way the original game does, on the page the action just opened.
 let D3=null;if(typeof document!=='undefined')import('./dice3d.js').then(m=>{if(m.supported())D3=m}).catch(()=>{});
 const DIE_SHAPE={8:'polygon(50% 0,100% 50%,50% 100%,0 50%)',10:'polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)',12:'polygon(50% 0,98% 35%,80% 95%,20% 95%,2% 35%)',20:'polygon(50% 0,100% 88%,0 88%)'};
 function showRoll(r){
  if(!D||!D.open||typeof D.querySelector!=='function')return;
  const h=D.querySelector('h2'),title=h?h.textContent:'Check',mod=(r.m>=0?'+':'')+r.m;
  const el=document.createElement('div');el.className='dice-roll';
  el.style.cssText='margin:.6rem 0 .9rem;padding:.7rem .8rem;border:1px solid rgba(120,90,60,.35);background:rgba(240,232,214,.9);color:#2b2620;font:13px/1.4 ui-monospace,Menlo,monospace';
  el.innerHTML='<div style="letter-spacing:.06em;text-transform:uppercase;font-size:11px;opacity:.75">'+title+' ('+r.s+') — d'+r.d+' '+mod+' vs DC '+r.dc+'</div>'+
   '<div style="display:flex;align-items:center;gap:.8rem;margin:.45rem 0"><div class="die" style="width:52px;height:52px;flex:none;clip-path:'+(DIE_SHAPE[r.d]||DIE_SHAPE[12])+';background:#fbf7ee;box-shadow:inset 0 0 0 2px #c9b9a0;display:flex;align-items:center;justify-content:center;font:600 20px Georgia,serif;color:#8a3b26">?</div><div class="sum">Rolling…</div></div>'+
   '<div class="verdict" style="display:none;padding:.35rem .6rem;font-weight:600;letter-spacing:.08em"></div>';
  if(h&&h.after)h.after(el);else D.prepend(el);
  const die=el.querySelector('.die'),sum=el.querySelector('.sum'),v=el.querySelector('.verdict');
  const land=()=>{sum.innerHTML='<b>'+r.n+'</b> '+mod+' = <b>'+(r.n+r.m)+'</b> against DC <b>'+r.dc+'</b>.';
   v.textContent=r.ok?'SUCCESS':'FAILURE';v.style.display='block';v.style.border='1px solid '+(r.ok?'#4c6b3c':'#8a3b26');v.style.color=r.ok?'#3d5a2f':'#8a3b26';v.style.background=r.ok?'rgba(76,107,60,.08)':'rgba(138,59,38,.08)'};
  if(D3&&D3.DICE[r.d]){ // the 3D die (dice3d.js); the flat die below stays as the fallback
   const host=document.createElement('div');host.style.cssText='width:84px;height:84px;flex:none;margin:-10px 0';die.replaceWith(host);
   D3.roll(host,{die:r.d,face:r.n,ms:1200,px:84}).then(land,()=>{host.textContent=r.n;land()});return}
  let k=0;const t=setInterval(()=>{die.textContent=1+Math.floor(Math.random()*r.d);if(++k>9){clearInterval(t);die.textContent=r.n;land()}},70);
 }
 const odds=(s,d,dc)=>Math.round(Math.min(1,Math.max(0,(d+1+player.stats[s]-dc)/d))*100)+'% chance';
 function wait(h,a){timed('Wait '+(a==='shade'?'in shade':'in the open'),h,a,()=>{player.shaded=a==='shade';if(rollRescue(h))finish('found');else result('Still here',isNight(player.clock)?'The ground gives back the day’s heat. No headlights.':'A gust lifts dust off the ground and carries it away.')})}
 let dial=1530;
 function radio(){
   const night=isNight(player.clock),battery=player.battery;
   page('AM receiver','<span class="dial" id="radioValue">'+dial+' kHz · AM</span><br>Turn the dial. The band only opens at night. Listening advances five simulated minutes and plays a short, time-compressed audio sample. The starter needs 20% battery.');
   const panel=document.createElement('div');panel.className='radio-panel';
   panel.innerHTML='<label for="tune">AM frequency</label><input id="tune" type="range" min="530" max="1710" step="10" value="'+dial+'"><div class="radio-scale"><span>530</span><span>1000</span><span>1530</span><span>1710</span></div><div id="signal-strength"></div>';
   D.append(panel);
   function station(){return BANDS.find(b=>b.khz===dial&&night)}
   function show(){player.dial=dial;save();let b=station();$('radioValue').textContent=dial+' kHz · AM';$('signal-strength').textContent=b?(b.odd?'Carrier · no station ID':b.call+' · '+b.city):'No station · static'}
   $('tune').oninput=e=>{dial=+e.target.value;show()};show();
   btn('1530 kHz',()=>{dial=1530;$('tune').value=dial;show()},'Tune directly to the carrier');
   btn('Listen for 5 minutes',()=>{
      if(ended()||player.battery<1)return;
      player.battery-=1;advance(5/60,'shade');if(dead())return finish();
      const b=BANDS.find(b=>b.khz===dial&&isNight(player.clock));receive(b);
      let line=b?(b.odd?carrierLine():Engine.pick(b.night)):(isNight(player.clock)?'Static, and a fragment of a distant broadcast.':'Daylight. The band is dead: nothing but local static until the sun goes down.');
      if(b?.odd&&found('freq')&&player.anomaly>=3)pickUp('carrier');
      result(dial+' kHz',line,radio)
   },forecast(5/60,'shade')+' · −1% battery').disabled=battery<1;
   if(!night){const waitHours=20-player.clock;timed('Wait until 20:00',waitHours,'shade',()=>rollRescue(waitHours)?finish('found'):radio())}
   btn('Back to the Jeep',hub,'','back');close()
 }
 function pack(){
   page('Water inventory','<div class="vessels"><div><div class="bottle"><i style="height:'+Math.min(100,player.canteen*100)+'%"></i></div><b>'+player.canteen.toFixed(2)+' L</b><small>Canteen · 1 L</small></div><div><div class="can"><i style="height:'+Math.min(100,(player.water-player.canteen)/21*100)+'%"></i></div><b>'+Math.max(0,player.water-player.canteen).toFixed(2)+' L</b><small>Spare containers · 21 L</small></div></div><p>Carrying <b>'+player.water.toFixed(2)+' / 22 L</b>. Routine drinking is accounted for automatically during movement and rest. A deliberate sip uses real water and can restore some Clarity.</p><small>Hydration buffer: '+player.hydration.toFixed(2)+' L · Effective dry hours: '+player.dry.toFixed(2)+'</small>');
   btn('Drink up to 250 mL',()=>{
      if(ended())return;let q=sip();if(!q)return;
      advance(1/60,shadeHere()==='none'?'rest':'shade');if(dead())return finish();
      log('A drink',q.toFixed(2)+' L used from your supplies.');sync();D.close();drinkFX();
   },'1 minute · up to 0.25 L').disabled=!!ended()||player.water<=0||(player.hydration>=.49999&&player.dry<=0);
   back();close();
 }
 function repair(){let F=FAULTS[RUN.fault];page('Under the hood',player.diagnosed?F.name+'. '+F.clue:'The engine has gone quiet. The metal is still ticking.');
 if(!player.diagnosed)timed('Diagnose the fault',1,'rest',()=>{player.diagnosed=roll('MECHANICAL',10,8);result('Diagnosis',player.diagnosed?F.name+'. '+F.clue:'An hour gone and you’re no wiser.',repair)},odds('MECHANICAL',10,8));
 else if(player.fixed)btn('Drive out',()=>finish('drove'),player.battery<20?'Starter battery below 20%.':'The engine is ready.').disabled=player.battery<20;
 else if(F.fixable)timed('Repair · attempt '+(player.repairTries+1),2,'rest',()=>{player.repairTries++;player.fixed=roll('MECHANICAL',10,F.dc);result('Repair',player.fixed?F.fix:'It still will not catch.',repair)},odds('MECHANICAL',10,F.dc));
 else timed('Try anyway',2,'rest',()=>result('No luck','You cannot fix this fault with the tools in the Jeep.'),'0% chance',12);
 back()}
 function book(){
 page('The cairn','An ammo can under a slab. Inside, a logbook in a freezer bag. Forty-one entries. Twenty-six in the same hand.');
 for(let p of LOGBOOK)if(!player.readPages.includes(p.id))timed(p.label,.5,'shade',()=>{player.readPages.push(p.id);pickUp(p.thread);result(p.label,seen(p.plain,p.thin,p.gone),book,'paper')});
 if(!player.batteries)btn('Take the four AAs',()=>{player.batteries=true;pickUp('tended');result('The batteries','Best before 2019. Someone came long after the last entry. They changed the batteries and left without signing.',book)},'No time cost');
 if(found('coords')&&!found('daughter'))timed('Read the card in the lid',5/60,'shade',()=>{pickUp('daughter');result('The card in the lid',daughterCard(),book,'paper')});
 if(found('daughter')&&!player.signed)timed('Sign the log',5/60,'shade',()=>{player.signed=true;pickUp('signed');result('Entry forty-two','The golf pencil still writes. You leave the date and what you found, then fold the bag and put the rocks back.',book)});
 btn('Read field notes',notes);back()
 }
 function water(){const src=RUN.water[player.at];if(!src){player.drank[player.at]=true;return result('Dry','There is nothing to take.')}
 page('Water',src.L.toFixed(2)+' L. '+(src.foul?'Warm, green stock water. Illness increases water loss.':'Clear and cold.'));
 function take(bad){let q=collectWater(src.L);src.L-=q;player.drank[player.at]=src.L<.000001;if(bad&&q>0)player.sick++;result('Water collected','You take '+q.toFixed(2)+' L. '+src.L.toFixed(2)+' L remains.'+(bad&&q>0?' Illness adds 0.06 L to your hourly loss.':''))}
 btn('Fill available containers',()=>take(src.foul),'No time cost'+(src.foul?' · illness certain':'')).disabled=player.water>=player.maxWater-.000001;
 if(src.foul)timed('Strain and settle',2,'shade',()=>take(!roll('IMPROVISE',8,7)),odds('IMPROVISE',8,7)+' to avoid illness');back()
 }
 function travel(){
   page('Set out on foot','These are full simulated walking legs from your current position, not free teleports. For local exploration, close this page and walk.');
   back();
   for(const [id,dest] of Object.entries(where)){
      if(id===player.at||!unlocked(id))continue;
      const pos=player.position||{x:0,z:0},from=player.at,dist=Math.hypot(dest[1]+dest[3]-pos.x,dest[2]+dest[4]-pos.z)/1000;
      const pace=(TERRAIN[N[from].t].pace+TERRAIN[N[id].t].pace)/2;
      const h=(dist/pace+Math.max(0,heightAt(dest[1]+dest[3],dest[2]+dest[4])-heightAt(pos.x,pos.z))/600)/paceFactor();
      const risky=isNight(player.clock)&&!player.visited[id]&&N[id].t!=='road'&&N[from].t!=='ridge'&&!player.spotted[id];
      timed(dest[0]+' · '+dist.toFixed(2)+' km',h,'walk',()=>{
        player.legs++;player.walked+=dist;
        if(risky&&Math.random()<.35)return result('Lost the line','The ground did not match. You double back to where you started.');
        player.at=id;player.visited[id]=true;jump();if(rollRescue(h))return finish('found');
        log(dest[0],dist.toFixed(2)+' km on foot. '+report());D.close()
      },risky?'35% risk of losing the line':'')
   }
 }
 function hub(){
 if(ended())return outcome();
 if(player.underground)return belowHub();
 let id=player.at,shade=shadeHere()!=='none',mode=shade?'shade':'rest';
 const mark=player.position&&localStop(player.position.x,player.position.z);
 page(mark?.[0]||siteName(),mark?'You can see the old hardware up close.':id==='field'?'There is no shelter here. Keep walking or choose a timed leg.':'You are close enough to inspect this location.');
 close();
 if(mark)btn('Inspect '+mark[0].toLowerCase(),()=>inspectStop(mark));
 if(id==='jeep'){btn('AM radio',radio,'Key on · '+player.battery+'% remaining');btn('Check the Jeep',repair);if(!player.note)btn('Leave a note on the windscreen',()=>{player.note=true;result('Windscreen note','You leave the direction you intend to walk and the time you left.')},'No time cost')}
 if(id==='lid')btn('Examine the steel plate',lidScene);
 if(id==='cache')btn('Open the logbook',book,'Read '+player.readPages.length+' of 3 sections');
 if(sourceHere()&&!player.drank[id])btn('Inspect the water source',water,'No time cost');
 if(id==='sensor'&&!found('sensor'))timed('Dig at the coordinates',2,'rest',()=>{if(!roll('ENDURANCE',20,10))return result('Hard ground','Forty centimetres. Still nothing.');pickUp('sensor');pickUp('serial');result('The buried box','Grey conduit, a stub antenna, a serial in a familiar format. The year is recent. A groundwater monitor would fit. So would a seismic array.')},odds('ENDURANCE',20,10));
 if(id==='truck'&&!found('truck'))btn('Check the cab',()=>{pickUp('truck');result('Keys in the ignition','Faded red paint. Tags expired in 2005. A hat on the seat and four sealed cans under a brittle tarp.')});
 if(id==='truck'&&found('truck')&&!found('tookwater')&&player.water<player.maxWater-.000001)btn('Assess the cans',()=>{let ok=roll('FIELDCRAFT',12,7);RUN.truckWater??=ok?16:7;RUN.truckFoul??=!ok;let q=collectWater(RUN.truckWater);RUN.truckWater-=q;if(RUN.truckWater<.000001)player.threads.push('tookwater');if(RUN.truckFoul&&q>0)player.sick++;result('The cans','You recover '+q.toFixed(2)+' litres. '+RUN.truckWater.toFixed(2)+' L remains.'+(RUN.truckFoul&&q>0?' You feel ill.':''))},odds('FIELDCRAFT',12,7)+' for 16 L, otherwise 7 L and illness');
 if(id==='homestead')btn('Inspect the cottonwood',()=>{if(!found('cottonwood'))player.threads.push('cottonwood');result('The homestead','Four walls of dry-laid rock, no roof, a stove flue lying in the corner where it fell.<br><br>A cottonwood cannot get water from the sky here. There is not enough sky. It is drinking from something within about six metres of the surface, and it has been for a hundred years.<br><br>Which is presumably why somebody built here, and why there is a well, and why the well is worth trying even though the handle is gone.')},'No time cost');
 if(id==='truck'&&found('truck')&&!found('camera'))timed('Search the glovebox',.5,'shade',()=>{pickUp('camera');result('The Pentax','A tyre gauge, half a roll of mints fused into one object, and a Pentax with the back sprung open and the film gone chalky.<br><br>'+seen(
        "Wedged in with it, a spiral notebook. The last page is dated 09/2004 and it is not an entry, it is a list. " +
        "<i>Trench \u2014 runs N/S not E/W. Site is a decoy? Or site is real and trench is separate.</i> " +
        "<i>1530 gap = 11s. Gap is when the array is talking. Talking to what.</i> " +
        "<i>Walked the line 2km N of the box. There is a lid.</i><br><br>" +
        "That is the last thing written in it. <i>There is a lid.</i>",
        "A notebook. The last page is a list, 09/2004. Trench runs the wrong way. The gap is when the array is talking. " +
        "<i>Walked the line 2km N of the box. There is a lid.</i> That is where it stops.",
        "There is a notebook and the last line of it says there is a lid, and you read that four or five times sitting in the dirt."
      ),hub,'paper')});
 if(id==='truck'&&found('truck')&&!found('photo'))btn('Check the visor',()=>{pickUp('photo');result('The photograph',seen(
        "Tucked into the visor, a photograph gone almost white \u2014 a girl of about thirteen, squinting into the sun, holding up an ammo can with both hands like a fish she caught.",
        "A photograph in the visor, nearly white. A girl of about thirteen holding up an ammo can with both hands.",
        "There is a photograph of a girl holding a box. You put it back where it was."
      ),hub,'paper')},'No time cost');
 if(cacheHere()&&player.water<player.maxWater-.000001){let likely=['ridge','ruin','mine'].includes(N[id].t),dc=knowsHisHabits()?(likely?6:8):(likely?9:11);
 timed('Search for a stash',1,mode,()=>{if(!roll('FIELDCRAFT',12,dc))return result('Empty hands','You turn over rock after rock.');let c=RUN.caches[id];c.remaining??=c.L*(c.intact?1:.35);let amount=collectWater(c.remaining);c.remaining-=amount;player.pulled[id]=c.remaining<.000001;if(c.note)pickUp('habits');result('Under a slab',amount.toFixed(2)+' L recovered. '+c.remaining.toFixed(2)+' L remains.'+(c.note?' A card in the bag reads “2 gal. Rotate next visit. — R.H.”':''))},odds('FIELDCRAFT',12,dc))}
 btn('Travel',travel,'Check walking times and costs');if(shade)wait(4,'shade');wait(2,'rest');
 btn('Field notes',notes);btn('Trip options',intro,'Resume, restart or switch to free walk.','back')
 }
 function lidScene(){
   page('The lid',found('lidopen')?'The lid is where you left it. Cool air is still coming up.':'A metre-square steel plate, flush with the playa, a recessed handle and no lock. Beneath it, a shaft with rungs and cool air moving steadily upward.');
   const first=!found('lidopen'),dc=player.batteries?9:14;
   timed(first?'Descend the sixty rungs':'Return down the ladder',first?2:.5,'shade',()=>{
      if(first&&!roll('ENDURANCE',20,dc)){player.core=Math.min(100,player.core+14);if(dead())return finish();return result('Forty rungs','Your hands stop agreeing to go further. You climb back out.',lidScene)}
      pickUp('lidopen');player.underground=true;player.position={x:0,z:-2,yaw:0,pitch:0};moveTo(player.position);
      result('Foot of the shaft','Sixty rungs. A poured floor, a strip light, and it is on. The corridor is swept. Walk forward to examine it.',belowHub)
   },first?odds('ENDURANCE',20,dc):'You know the way');
   wait(4,'shade');back()
 }
 function belowHub(){
   const p=player.position,z=p.z,x=p.x,atShaft=z>-7&&Math.abs(x)<1.7,atBay=x>1.7&&z<-10&&z>-19,atGlass=z<-35&&z>-98,atEnd=z<=-98;
   page(atShaft?'Foot of the shaft':atBay?'Maintenance bay':atGlass?'The bottle run':atEnd?'Where the work stops':'The corridor','The air is cool, the lights are on. Walk to inspect nearby features.');
   close();btn('Water inventory',pack);
   if(atShaft){
     timed('Examine the cable trays',.15,'shade',()=>{pickUp('recent');result('Recent stickers','Galvanised cable trays, junction boxes. Some inventory stickers carry recent years.',belowHub)});
     timed('Climb back to the surface',.5,'shade',()=>{player.underground=false;player.at='lid';jump();result('Sunlight','Heat rolls over you. You close the lid.',hub)});
   }
   if(atBay){
     timed('Turn the standpipe tap',.15,'shade',()=>{pickUp('tap');const q=collectWater(player.maxWater-player.water);player.tapped=true;result('A working tap','The pipe knocks twice, then runs cold and keeps running. You collect '+q.toFixed(2)+' L. Pressurised water sixty rungs beneath the playa.',belowHub)});
     timed('Read the maintenance clipboard',.15,'shade',()=>{pickUp('schedule');result('Maintenance schedule','The most recent line was signed off four weeks ago. A calendar above the desk is still turned to August 1987.',belowHub,'paper')});
     timed('Inspect the propped door',.15,'shade',()=>{pickUp('propped');result('The open door','AUTHORIZED PERSONNEL ONLY. Propped with a fire extinguisher. The strip lighting continues beyond it.',belowHub)});
   }
   if(atGlass){
     timed('Examine the bottle bases',.15,'shade',()=>{pickUp('below');pickUp('theirpaint');result('The bottle run','Careful colour bands, a cobalt course at head height, even spacing and no cracked bases. Industrial enamel underneath. He used what was here. It is somebody’s work, not a code.',belowHub)});
   }
   if(atEnd){
     timed('Inspect the folded jacket',.15,'shade',()=>{pickUp('kit');result('The jacket','A dead headlamp, a canvas jacket folded rather than dropped, a receipt from September 2004. A spiral notebook.',belowHub)});
     if(found('kit'))timed('Read the last notebook',.15,'shade',()=>{pickUp('answer');result('His last line',seen('<i>They know I come down here. Nobody has ever said anything. I think they like it.</i>','<i>They know I come down here.</i>','You read it again. It is still his handwriting.'),belowHub,'paper')});
     timed('Look north',.15,'shade',()=>{pickUp('north');result('North','The lights remain on. The floor is swept. You stop because the arithmetic catches up with you. You turn back. Whatever is at the other end remains there.',belowHub)});
   }
   wait(2,'shade');btn('Field notes',notes);btn('Trip options',intro,'','back');
 }
 function inspectStop(stop){
   if(!stop||(active&&ended()))return;
   const [name,,,title,body,next]=stop;
   if(active){
     player.marks??=[];
     if(!player.marks.includes(name)){player.marks.push(name);log(title,body);save()}
   }
   page(title,body,'paper');
   btn('Face '+next,()=>{D.close();document.dispatchEvent(new CustomEvent('field-bearing',{detail:next}))},'Turn toward the next landmark. No time passes.');
   close();
 }
 function inspect(kind){
   if(!active||ended()||player.underground)return;
   if(kind==='water')return pack();
   if(player.at==='jeep'&&kind==='radio')return radio();
   if(player.at==='jeep'&&kind==='repair')return repair();
   if(player.at==='cache'&&kind==='book')return book();
   return hub();
 }
 function walked(pos,old,heightDelta,now){
   if(!active||ended())return;
   const d=Math.hypot(pos.x-old.x,pos.z-old.z);
   if(d<.000001)return;
   const previous=player.at;
   player.position=pos;
   if(!player.underground)player.at=nearest(pos.x,pos.z);
   const pace=player.underground?3.2:TERRAIN[N[player.at].t].pace;
   const h=(d/1000/pace+Math.max(0,heightDelta)/600)/paceFactor();
   advance(h,player.underground?'shade':'walk');
   player.walked+=d/1000;
   if(dead())return finish();
   if(!player.underground&&rollRescue(h))return finish('found');
   if(previous!==player.at&&player.at!=='field'){player.visited[player.at]=true;log(siteName(),'Reached on foot. '+report());}
   updateHUD(now,previous!==player.at);
 }
 return {inspectStop,inspect,menu:hub,
   unpacked:()=>active&&!player.underground&&player.at==='jeep'&&player.walked<.008,
   direction(yaw,pitch){if(active&&player.position&&!ended()){player.position.yaw=yaw;player.position.pitch=pitch}},
   receiver:()=>active?[dial,player.battery]:[1530,100],
   marked:()=>active?(player.marks||[]):[],
   locations:()=>active?Object.entries(where).filter(([id])=>unlocked(id)).map(([,loc])=>loc):stops,
   ready(){sync();if(stored())$('action').textContent='Resume story'},active:()=>active,underground:()=>active&&!!player.underground,stopped:()=>active&&!!ended(),outside:()=>false,walked,pace:()=>active?paceFactor():1,clarity:()=>active?lucidity():100,unlocked:id=>active&&unlocked(id)}

}
function daughterCard(){return seen(
        "<i>This cache belonged to my father. He put it here in 2001. He came out here a lot. I came with him sometimes.</i><br><br>" +
        "<i>He stopped coming home in September 2004. He was 51. His truck was never found. Neither was he.</i><br><br>" +
        (found('truck')
          ? "<span style=\"color:var(--rust);\">You know where his truck is. You were standing beside it. " + (found('tookwater')?'You drank his water.':'') + "</span><br><br>"
          : "") +
        "<i>I come out when I can and change the batteries. I have never signed the log. He signed it. I would rather the last name in it stayed his.</i><br><br>" +
        "<i>If you knew him, or you found something of his, there is a number on the back.</i><br><br>" +
        "You turn it over. There is a number. The lamination has lifted along that edge and the last four digits have gone to a grey smear.",

        "<i>He put it here in 2001. He came out here a lot. I came with him sometimes.</i> " +
        "<i>He stopped coming home in September 2004. He was 51.</i><br><br>" +
        (found('truck') ? "<span style=\"color:var(--rust);\">You know where his truck is.</span><br><br>" : "") +
        "<i>I have never signed the log. He signed it.</i><br><br>" +
        "There is a number on the back and the last four digits are gone.",

        "It is from his daughter. He stopped coming home. She changes the batteries and will not sign it. There is a number and you cannot read all of it."
      )}

// Pure rules fixture interface; browser never calls this.
export const testRules={reset(k='nobody'){rollRun();RUN.expected=EXPECTED[k];player=freshState();return player},state:()=>player,run:()=>RUN,advance,sip,collectWater,lucidity,dead,rollRescue,forecast,km,hours,paceFactor,knowsHisHabits,pickUp,carrierLine,rollCaches,rescueChancePerHour,shadeHere};
