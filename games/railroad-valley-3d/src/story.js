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

function advance(h, activity){
  player.clock += h;
  while(player.clock >= 24){ player.clock -= 24; player.day += 1; }
  const need = drinkRate(activity) * h;
  const short = Math.max(0, need - player.water);
  player.water = Math.max(0, player.water - need);
  if(player.water <= 0){
    // Once you are out, heat and effort decide how fast this goes.
    const T = temp();
    const load = (activity === 'walk' ? 1.7 : activity === 'shade' ? 0.75 : 1.0);
    const heat = 1 + Math.max(0, T - 24) / 22;
    player.dry += (short > 0 ? h : h) * load * heat;
  }
  player.core  = Math.max(0, Math.min(100, player.core + heatGain(activity) * h));
  if(player.bitten) player.core = Math.min(100, player.core + h * 1.1);
  if(player.sick)   player.water = Math.max(0, player.water - h * 0.06 * player.sick);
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
  const t = N[player.at].t;
  if(player.at === 'jeep') return 'good';          // the vehicle itself
  if(t === 'mine' || t === 'ruin') return 'good';
  if(t === 'wash' || t === 'ridge') return 'some'; // a cutbank, a boulder
  return 'none';                                   // playa, bajada: nothing
}
function rescueChancePerHour(){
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
  if(player.water <= 0) l -= 25;
  l -= player.core * 0.35;
  l -= Math.min(20, player.dry * 2.5);
  if(player.bitten) l -= 10;
  return Math.max(0, Math.round(l));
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


const CACHE_SITES = ['corral','headframe','cache','boundary','pipeline','wash_w','knob_s',
                     'knob_n','twotrack_n','calib','spring_w'];

function rollCaches(){
  // Three or four of the seven sites still hold something.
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

const $=id=>document.getElementById(id),saveKey='railroad.valley.story.4';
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
function receive(b){
 if(!window.AudioContext)return;
 try{
 audio??=new AudioContext();audio.resume();
 const t=audio.currentTime,buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();src.buffer=buf;filter.type='bandpass';filter.frequency.value=b?820:1800;
 src.connect(filter).connect(g).connect(audio.destination);g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(b?.odd?.006:.048,t+.42);g.gain.exponentialRampToValueAtTime(.0001,t+2.94);src.start();
 if(b?.odd){const o=audio.createOscillator(),gain=audio.createGain();o.frequency.value=372;o.connect(gain).connect(audio.destination);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.026,t+.23);gain.gain.setValueAtTime(.026,t+2.35);gain.gain.linearRampToValueAtTime(0,t+2.65);o.start(t);o.stop(t+2.7)}
 }catch{}
}
export function story(visit,stops,light,release){
 const D=$('folio'),bar=$('storyBar'),time=$('time');
 let active=false,origin,canSave=true;
 const where={};stops.forEach((s,i)=>where[terrain[i].id]=s);
 Object.assign(where,{well:['Well',6121,6130,-3,4,-.65,-.23],tank_e:['Buried tank',7282,1674,-3,4,-.65,-.18],sensor:['Dig site',-3543,3155,-3,4,-.65,-.21],truck:['Vehicle',-11528,-6067,-3,4,-.65,-.15],baj_e:['East bajada',10040,-1031,-3,4,-.65,-.09]});
 const ended=()=>player.dead||player.saved;
 function save(){try{localStorage.setItem(saveKey,JSON.stringify({player,RUN}))}catch{canSave=false}}
 function stored(){try{return JSON.parse(localStorage.getItem(saveKey))}catch{return null}}
 function jump(){origin=where[player.at];visit(origin)}
 function report(){return 'Day '+player.day+' · '+clockStr(player.clock)+' · '+temp()+'°C · '+player.water.toFixed(2)+' L · '+condition()+' · '+player.battery+'% battery'}
 function sync(){
 document.body.classList.toggle('playing',active);
 if(!active){bar.innerHTML='<button id="action">Play story</button>';$('action').onclick=intro;$('meter').textContent='';return}
 save();time.value=Math.min(1439,player.clock*60);light();
 $('meter').innerHTML=report()+'<br>'+(ended()?'Trip ended':budget());
 bar.innerHTML='<button id="action">'+(ended()?'Outcome':where[player.at][0]+' · Actions')+'</button><button id="journal">Notes</button>';
 $('action').onclick=hub;$('journal').onclick=notes;
 }
 function page(title,body='',style=''){
 release();if(!D.open)D.showModal();
 D.innerHTML='<div class="eyebrow">Railroad Valley &nbsp; / &nbsp; Nine Litres</div><h2>'+title+'</h2>'+(active?'<div class="info">'+report()+'<br>'+(ended()?'Trip ended':budget())+'</div>':'')+(body?'<p class="'+style+'">'+body+'</p>':'');D.scrollTop=0
 }
 function btn(title,fn,sub='',cls=''){
 let b=document.createElement('button');b.type='button';b.className=cls;b.innerHTML=title+(sub?'<small>'+sub+'</small>':'');b.onclick=fn;D.append(b);return b
 }
 const back=()=>btn('Back to actions',hub,'','back');
 const close=()=>btn('Look around',()=>D.close(),'Local inspection is free. Use Actions to travel.','back');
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
 function free(){active=false;sync();visit(0);D.close()}
 function start(kit){
 rollRun();player=freshState();player.entries=[];player.kit=kit;
 if(kit==='country'){player.stats.FIELDCRAFT+=4;player.stats.MECHANICAL-=2}
 if(kit==='wrench'){player.stats.MECHANICAL+=4;player.stats.FIELDCRAFT-=2;player.water=8}
 if(kit==='careful'){player.stats.IMPROVISE+=2;player.stats.ENDURANCE++;player.water=15;player.mirror=true}
 active=true;jump();sync();
 const e=RUN.expected;result('The Jeep stopped at 14:30.',e.line+'<br><br>'+({soon:'Waiting in the shade of the Jeep is a plan. No search starts today.',eventually:'Waiting is a gamble. The motel clerk might remember you.',nobody:'Nobody is coming to search. Waiting here will not get you found.'})[e.key])
 }
 function kits(){page('Who came out here?',stored()?'Choosing a new traveller replaces this browser’s saved trip.':'Choose what you brought with you.');btn('You know this country',()=>start('country'),'9 L · Fieldcraft +4, Mechanical −2');btn('You work on your own vehicles',()=>start('wrench'),'8 L · Mechanical +4, Fieldcraft −2');btn('You over-prepare',()=>start('careful'),'15 L · Improvise +2, Endurance +1');btn('Back',intro,'','back')}
 function intro(){
 const s=stored();page('Nine Litres','The engine cuts out on a two-track in Railroad Valley. You coast until the tyres stop making noise.<br><br>The key is still turned. The radio is still on.');
 if(s)btn('Resume trip',()=>{player=s.player;RUN=s.RUN;active=true;jump();sync();hub()},'Day '+s.player.day+' · '+where[s.player.at][0]);
 btn(s?'Start another trip':'Begin the story',kits,'Time and water advance with each timed choice.');
 btn('Free walk',free,'Explore with the time slider. Your saved trip stays separate.','back')
 }
 function notes(){page('Field notes',canSave?'Saved on this browser. Reading these notes costs no time.':'This browser cannot save your trip.');back();for(const e of player.entries)btn(e.title,()=>{page(e.title,e.body,'paper');btn('Back to notes',notes);back()},e.date)}
 const roll=(s,d,dc)=>1+Math.floor(Math.random()*d)+player.stats[s]>=dc;
 const odds=(s,d,dc)=>Math.round(Math.min(1,Math.max(0,(d+1+player.stats[s]-dc)/d))*100)+'% chance';
 function wait(h,a){timed('Wait '+(a==='shade'?'in shade':'in the open'),h,a,()=>{player.shaded=a==='shade';if(rollRescue(h))finish('found');else result('Still here',isNight(player.clock)?'The ground gives back the day’s heat. No headlights.':'A gust lifts dust off the ground and carries it away.')})}
 function radio(){
 let night=isNight(player.clock);
 page('Dash radio','<span style="display:block" class="dial">AM &nbsp; 530 ┄ 1710 &nbsp; kHz</span><br>'+(player.battery<4?'Too little battery for another scan.':night?'The band is wide open.':'Daylight. Just a faint hiss.')+' The starter needs 20%. Tuning plays a short sound sample.');
 for(let b of night?BANDS:[null])timed(b?b.khz+' kHz · '+(b.call?b.call+' · '+b.city:'No station listed'):'Scan the band',.5,'shade',()=>{
 receive(b);let line=b?(b.odd?carrierLine():Engine.pick(b.night)):'Static, and one station in Ely so faint it is more an idea than a signal.';
 if(b?.odd&&found('freq')&&player.anomaly>=3)pickUp('carrier');
 result(b?b.khz+' kHz':'Daylight scan',line,radio)
 },'',4);
 if(!night)timed('Wait in the Jeep’s shade until 20:00',20-player.clock,'shade',()=>rollRescue(20-startHour)?finish('found'):radio());
 const startHour=player.clock;
 btn('Key off',hub,'','back')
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
 function take(bad){player.drank[player.at]=true;player.water+=src.L;if(bad)player.sick++;result('Water collected','You take '+src.L.toFixed(2)+' L.'+(bad?' Illness adds 0.06 L to your hourly loss.':''))}
 btn('Fill everything',()=>take(src.foul),'No time cost'+(src.foul?' · illness certain':''));
 if(src.foul)timed('Strain and settle',2,'shade',()=>take(!roll('IMPROVISE',8,7)),odds('IMPROVISE',8,7)+' to avoid illness');back()
 }
 function travel(){
 page('Set out on foot','Choose a leg. The clock advances when you select it. Costs use the original terrain pace and climb allowance.');
 back();
 for(const id of Object.keys(where)){
 if(id===player.at||id==='truck'&&!found('digits')||id==='sensor'&&!found('coords')||id==='well'&&!player.visited.homestead||id==='tank_e'&&!player.visited.baj_e)continue;
 const from=player.at,h=hours(from,id)/paceFactor(),d=km(from,id);
 const risky=isNight(player.clock)&&!player.visited[id]&&N[id].t!=='road'&&N[from].t!=='ridge'&&!player.spotted[id];
 timed(where[id][0]+' · '+d.toFixed(2)+' km',h,'walk',()=>{
 player.legs++;player.walked+=d;
 if(risky&&Math.random()<.35){jump();return result('Lost the line','The ground did not match. You double back to where you started.')}
 player.at=id;player.visited[id]=true;jump();if(rollRescue(h))return finish('found');
 log(where[id][0],d.toFixed(2)+' km on foot. '+report());D.close()
 },risky?'35% risk of losing the line':'')
 }}
 function hub(){
 if(ended())return outcome();
 let id=player.at,shade=shadeHere()!=='none',mode=shade?'shade':'rest';
 page(where[id][0]);
 close();
 if(id==='jeep'){btn('AM radio',radio,'Key on · '+player.battery+'% remaining');btn('Check the Jeep',repair);if(!player.note)btn('Leave a note on the windscreen',()=>{player.note=true;result('Windscreen note','You leave the direction you intend to walk and the time you left.')},'No time cost')}
 if(id==='cache')btn('Open the logbook',book,'Read '+player.readPages.length+' of 3 sections');
 if(sourceHere()&&!player.drank[id])btn('Inspect the water source',water,'No time cost');
 if(id==='sensor'&&!found('sensor'))timed('Dig at the coordinates',2,'rest',()=>{if(!roll('ENDURANCE',20,10))return result('Hard ground','Forty centimetres. Still nothing.');pickUp('sensor');pickUp('serial');result('The buried box','Grey conduit, a stub antenna, a serial in a familiar format. The year is recent. A groundwater monitor would fit. So would a seismic array.')},odds('ENDURANCE',20,10));
 if(id==='truck'&&!found('truck'))btn('Check the cab',()=>{pickUp('truck');result('Keys in the ignition','Faded red paint. Tags expired in 2005. A hat on the seat and four sealed cans under a brittle tarp.')});
 if(id==='truck'&&found('truck')&&!found('tookwater'))btn('Assess the cans',()=>{let ok=roll('FIELDCRAFT',12,7);player.threads.push('tookwater');player.water+=ok?16:7;if(!ok)player.sick++;result('The cans',ok?'You recover 16 litres.':'Seven litres. You feel ill.')},odds('FIELDCRAFT',12,7)+' for 16 L, otherwise 7 L and illness');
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
 if(cacheHere()){let likely=['ridge','ruin','mine'].includes(N[id].t),dc=knowsHisHabits()?(likely?6:8):(likely?9:11);
 timed('Search for a stash',1,mode,()=>{if(!roll('FIELDCRAFT',12,dc))return result('Empty hands','You turn over rock after rock.');let c=RUN.caches[id],amount=c.L*(c.intact?1:.35);player.pulled[id]=true;player.water+=amount;if(c.note)pickUp('habits');result('Under a slab',amount.toFixed(2)+' L recovered.'+(c.note?' A card in the bag reads “2 gal. Rotate next visit. — R.H.”':''))},odds('FIELDCRAFT',12,dc))}
 btn('Travel',travel,'Check walking times and costs');if(shade)wait(4,'shade');wait(2,'rest');
 btn('Field notes',notes);btn('Trip options',intro,'Resume, restart or switch to free walk.','back')
 }
 return {ready(){sync();if(stored())$('action').textContent='Resume story'},active:()=>active,outside:(x,z)=>active&&Math.hypot(x-origin[1],z-origin[2])>45}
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
