// Renders a die roll to JPEG frames (24 fps, 4 s roll + 1.5 s hold). Serve the repo root on :8780 first.
//   node render-frames.cjs 1080 1920 frames [d10|d12|d20|d8] [face]
//   then: ffmpeg -framerate 24 -i frames/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 17 roll.mp4
// With no die given it renders the original d10-roll.html (The Prospector, lands on 2).
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const W=+process.argv[2]||1080,H=+process.argv[3]||1920,FPS=24,ROLL=4.0,HOLD=1.5,out=process.argv[4]||'frames',die=process.argv[5],face=process.argv[6];
 fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:540,height:960}});
 const page=die?`dice-roll.html?die=${die}${face?'&face='+face:''}&`:'d10-roll.html?';
 await p.goto(`http://localhost:8780/games/railroad-valley-3d/production/dice/${page}w=${W}&h=${H}&t=0`); await p.waitForFunction(()=>window.diceReady); await p.evaluate(()=>window.diceReady);
 const N=Math.round((ROLL+HOLD)*FPS); const t0=Date.now();
 for(let i=0;i<N;i++){ const t=Math.min(1,(i/FPS)/ROLL); const d=await p.evaluate(t=>{renderAt(t);return document.querySelector('canvas').toDataURL('image/jpeg',0.93)},t);
   fs.writeFileSync(`${out}/f${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')); if(i%24==0) console.log(i,'/',N,((Date.now()-t0)/1000).toFixed(0)+'s'); }
 await b.close(); })();
