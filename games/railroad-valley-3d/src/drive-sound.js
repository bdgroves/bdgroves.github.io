/* The Drive In: every sound is made here, nothing is downloaded.
   A six-cylinder, gravel, wind, a rattling load, and a radio losing its station. */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function driveSound(Ctx=globalThis.AudioContext||globalThis.webkitAudioContext){
 let ctx=null,on=true,out,n={},gear=0,rpm=720,cut=0,next=0,beat=0,tick=0,ticks=0,failing=false;
 const buffer=(sec,fn)=>{const b=ctx.createBuffer(1,Math.ceil(sec*ctx.sampleRate),ctx.sampleRate),d=b.getChannelData(0);fn(d,ctx.sampleRate);return b};
 const loop=(b,...chain)=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;let a=s;for(const c of chain){a.connect(c);a=c}s.start();return s};
 const gain=v=>{const g=ctx.createGain();g.gain.value=v;return g},filt=(type,f,q=.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
 function build(){
  out=gain(0);const press=ctx.createDynamicsCompressor();press.threshold.value=-14;press.ratio.value=4;out.connect(press).connect(ctx.destination);
  const white=n.white=buffer(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  // 36 firings at 1200 rpm, no two the same.
  const fire=36,T=60/1200/3,b=buffer(fire*T,(d,sr)=>{for(let k=0;k<fire;k++){const a=.86+.24*Math.random()+(k%6===2?.1:0),at=(k*T+(Math.random()-.5)*.0006)*sr,f=108+Math.random()*10;for(let i=0;i<sr*.05;i++){const t=i/sr,j=(Math.floor(at)+i+d.length)%d.length;d[j]+=a*(.62*Math.sin(6.2832*f*t)*Math.exp(-t*62)+.40*Math.sin(6.2832*f*2.37*t+1)*Math.exp(-t*105)+.24*Math.sin(6.2832*f*4.9*t+2)*Math.exp(-t*170)+.2*(Math.random()*2-1)*Math.exp(-t*240))}}});
  n.tone=filt('lowpass',420,.8);n.engine=gain(0);n.motor=loop(b,n.tone,n.engine);n.engine.connect(out);
  n.stones=gain(0);n.stoneF=filt('bandpass',900,.45);loop(white,n.stoneF,n.stones).playbackRate.value=.8;n.stones.connect(out);
  n.rumble=gain(0);loop(white,filt('lowpass',95,.9),n.rumble).playbackRate.value=.5;n.rumble.connect(out);
  n.wind=gain(0);n.windF=filt('lowpass',420,.4);loop(white,n.windF,n.wind).playbackRate.value=.6;n.wind.connect(out);
  n.hiss=gain(0);loop(white,filt('highpass',2600,.6),n.hiss);n.hiss.connect(out);
  n.squealO=ctx.createOscillator();n.squealO.type='sawtooth';n.squealO.frequency.value=2150;n.squeal=gain(0);n.squealO.connect(filt('bandpass',2350,5)).connect(n.squeal).connect(out);n.squealO.start();
  // Ely: a tired tube light and an ice machine through the wall
  n.hum=gain(0);for(const [f,v,q] of [[120,.030,'sawtooth'],[240,.016,'square'],[59.6,.10,'sine']]){const o=ctx.createOscillator(),g=gain(v);o.type=q;o.frequency.value=f;o.connect(filt('lowpass',900,.5)).connect(g).connect(n.hum);o.start()}loop(white,filt('bandpass',340,.8),gain(.05),n.hum).playbackRate.value=.4;n.hum.connect(out);
  // the radio: a small speaker, a station, and the static that wins
  n.radio=gain(0);const box=filt('bandpass',1250,.55);box.connect(n.radio).connect(out);n.static=gain(.05);loop(white,filt('bandpass',2100,.5),n.static);n.static.connect(box);n.station=gain(.5);n.station.connect(box);
 }
 const ramp=(p,v,t=.08)=>p.setTargetAtTime(v,ctx.currentTime,t);
 function burst(f,len,vol,type='lowpass',q=.8){if(!ctx)return;const t=ctx.currentTime,s=ctx.createBufferSource(),g=gain(0);s.buffer=n.white;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);s.connect(filt(type,f,q)).connect(g).connect(out);s.start(t,Math.random()*2,len+.02)}
 function tone(f0,f1,len,vol,type='sine',to=out,at=0){const t=ctx.currentTime+at,o=ctx.createOscillator(),g=gain(0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(g).connect(to);o.start(t);o.stop(t+len+.02)}
 // A slow steel tune nobody wrote, on a station that is going away.
 const SCALE=[196,220,246.94,293.66,329.63,392,440],PHRASE=[0,2,3,-1,4,3,2,-1,1,2,0,-1,3,5,4,-1];
 const api={
  async unlock(){if(!Ctx)return;try{if(!ctx){ctx=new Ctx();build()}await ctx.resume();ramp(out.gain,on?.8:0,.6)}catch(e){console.warn(e)}},
  toggle(){on=!on;if(ctx)ramp(out.gain,on?.8:0,.05);return on},get on(){return on},get ctx(){return ctx},
  thump(v){if(!ctx||v<.05)return;tone(74,38,.16,.42*clamp(v,0,1));burst(1500,.09,.16*clamp(v,0,1),'bandpass',1.4);if(Math.random()<v*.7)tone(1700+Math.random()*900,1500,.07,.03*v,'triangle')},
  guard(v){if(!ctx)return;v=Math.max(3,v);for(const axle of [0,2.52/v])for(let i=0;i<9;i++){const at=axle+i*.24/v;tone(118,64,.06,.30,'triangle',out,at);tone(655+i*9,610,.045,.05,'square',out,at)}},
  bang(){if(!ctx)return;burst(700,.5,1);tone(120,34,.4,.9)},slap(){if(!ctx)return;for(const d of [0,.07,.13,.24])setTimeout(()=>burst(1800,.07,.5,'bandpass',1.1),d*1000)},
  hum(v){if(ctx)ramp(n.hum.gain,v,v?.5:.25)},
  crank(){if(!ctx)return;for(let i=0;i<6;i++){tone(92+i*3,70,.12,.24,'sawtooth',n.tone,i*.125);tone(410,330,.10,.035,'triangle',out,i*.125)}},
  paper(){burst(3200,.09,.10,'bandpass',.7)},
  creak(){if(!ctx)return;tone(310,470,.5,.05,'sawtooth');tone(520,360,.42,.035,'triangle',out,.45);setTimeout(()=>burst(900,.16,.4),980)},
  door(){if(!ctx)return;burst(420,.2,.7);burst(2200,.06,.22,'bandpass',2);tone(96,52,.18,.5)},
  update(dt,s){ // s: v gas engine(0..1) rough squeal steam radio(1..0) stopped
   if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime,v=Math.abs(s.v);
   const tops=[4.6,8.6,13,19];while(gear<3&&v>tops[gear])(gear++,cut=.16);while(gear>0&&v<tops[gear-1]*.72)gear--;
   cut=Math.max(0,cut-dt);const lo=gear?tops[gear-1]*.72:0,f=clamp((v-lo)/(tops[gear]-lo),0,1.1);
   const want=s.engine>.02?(v<.5?720+s.gas*900:980+f*1750+s.gas*180):60+v*22;rpm+=(want-rpm)*(1-Math.exp(-dt*(cut?14:6)));
   n.motor.playbackRate.setTargetAtTime(clamp(rpm/1200,.05,2.6),t,.03);ramp(n.tone.frequency,430+rpm*.22+s.gas*560*(cut?.3:1),.05);ramp(n.engine.gain,s.engine*(.19+.16*s.gas*(cut?.25:1)),.03);
   ramp(n.stones.gain,clamp(v/17,0,1)**1.3*(.13+.1*s.rough));ramp(n.stoneF.frequency,520+v*48);ramp(n.rumble.gain,clamp(v/17,0,1)*(.75+.7*s.rough));
   ramp(n.wind.gain,.055+.17*clamp(v/17,0,1)**2);ramp(n.windF.frequency,260+v*26+70*Math.sin(t*.6)+45*Math.sin(t*1.9),.2);
   ramp(n.hiss.gain,.09*s.steam,.3);ramp(n.squeal.gain,.045*s.squeal,.04);if(s.squeal)n.squealO.frequency.setTargetAtTime(2100+rpm*.12+60*Math.sin(t*31),t,.01);
   ramp(n.radio.gain,s.radio==null?0:.55,.3);ramp(n.station.gain,.62*clamp(s.radio??0,0,1)*(.72+.28*Math.sin(t*.9)*Math.sin(t*.37)),.2);ramp(n.static.gain,.035+.10*(1-clamp(s.radio??0,0,1)),.4);
   if((s.radio??0)>.02&&t>next){const p=PHRASE[beat++%PHRASE.length];next=t+.62;if(p>=0){const f=SCALE[p];tone(f*.985,f,1.5,.34,'triangle',n.station);tone(f*2,f*2.002,.9,.08,'sine',n.station)}if(beat%4===1)tone(98,97.6,1.1,.3,'triangle',n.station)}
   if(s.stopped&&t>tick){tick=t+.35+ticks*.14+Math.random()*.5;ticks++;tone(3400+Math.random()*1500,2900,.035,.055/(1+ticks*.05),'triangle')}
  }
 };
 return api;
}
