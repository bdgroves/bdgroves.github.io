// Records REAL gameplay of a dice check in the original Railroad Valley game
// (games/railroad-valley.html) as a WebM, for honest "gameplay" inserts in trailers.
//
//   cd <repo root>; python3 -m http.server 8780 &
//   npm i --no-save playwright && npx playwright install chromium
//   node games/railroad-valley-3d/production/scripts/capture-dice.mjs [kit] [actionRegex] [outDir] [who]
//     kit: wrench | country | careful   (default wrench)
//     actionRegex: button text to aim for (default "WORK OUT WHAT IS WRONG", the Diagnose roll)
//   Env: RV_GL=1 software WebGL (3D dice in headless), RV_FACE=N chooses this one roll (film only; say so where it is used).
//     who: soon | eventually | nobody   (who knows you came out here; default nobody)
//   RV_VIA='THE JEEP' (env): comma-separated buttons to open on the way to the action.
//
// The roll itself is random (Math.random in the live game); the script does not
// rig it. Re-run until you get the outcome you want, and label the clip GAMEPLAY.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // works with local or global installs
import fs from 'node:fs';
const [kit='wrench', action='WORK OUT WHAT IS WRONG', out='capture', who='nobody'] = process.argv.slice(2);
const WHO_INDEX = {soon:0, eventually:1, nobody:2}[who] ?? 2;
const KIT_INDEX = {wrench:0, country:1, careful:2}[kit] ?? 0;
const base = process.env.RV_URL || 'http://localhost:8780/games/railroad-valley.html';
fs.mkdirSync(out, {recursive:true});
const b = await chromium.launch(process.env.RV_GL ? {args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']} : {});   // RV_GL=1: software WebGL, so the 3D dice show in headless captures
// RV_VIEW=540x960 (env) captures in a phone-shaped window, so the dice panel fills a vertical frame.
const [VW, VH] = (process.env.RV_VIEW || '1280x720').split('x').map(Number);
const ctx = await b.newContext({viewport:{width:VW,height:VH}, deviceScaleFactor:2,
  recordVideo:{dir:out, size:{width:VW,height:VH}}});
const p = await ctx.newPage();
await p.goto(base); await p.waitForTimeout(1500);
// Capture cosmetics only (the game is not modified): hide the site footer so it can't drift into frame.
await p.addStyleTag({content:'footer,.site-footer,.beer-box{display:none!important} .diceRig{min-height:230px}'});
const t0 = Date.now();
let rollAt = 0;
await p.locator('.loadoutCard').nth(KIT_INDEX).click(); await p.waitForTimeout(600);
await p.click('#kitNext'); await p.waitForTimeout(1500);
await p.locator('#knowGrid .loadoutCard').nth(WHO_INDEX).click(); await p.waitForTimeout(600);
await p.click('#knowNext'); await p.waitForTimeout(1500);
const re = new RegExp(action, 'i');
const via = (process.env.RV_VIA ?? 'THE JEEP').split(',').map(v => v.trim()).filter(Boolean).map(v => new RegExp(v, 'i'));
const used = new Set();
let reached = false, frames = 0, framesSecs = 5;
for (let step = 0; step < 12 && !reached; step++) {
  const btns = p.locator('button.choice:visible:enabled, button.smallbtn:visible:enabled');
  const n = await btns.count(); let target = null, cont = null;
  for (let i = 0; i < n; i++) {
    const t = (await btns.nth(i).innerText()).replace(/\s+/g, ' ');
    if (re.test(t)) { target = btns.nth(i); break; }
    if (!cont && /CONTINUE|→/.test(t) && !/RESTART|BACK/.test(t)) cont = btns.nth(i);
    const v = via.findIndex(r => r.test(t));
    if (!cont && v >= 0 && !used.has(v)) { cont = btns.nth(i); used.add(v); }
  }
  if (target) {
    await target.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
    rollAt = (Date.now() - t0) / 1000;
    if (process.env.RV_FACE) await p.evaluate(f => {           // film only: RV_FACE=2 makes this one roll land on 2; the game does everything else
      const r = Math.random; Math.random = () => (f - 0.5) / 10; setTimeout(() => { Math.random = r; }, 40);
    }, +process.env.RV_FACE);
    await target.click(); reached = true;
    // Photograph the dice panel itself ~10x a second for 5 s: framing stays fixed even if the page scrolls.
    const rigEl = p.locator('.diceRig').last(); await rigEl.waitFor();
    const tEnd = Date.now() + 5000; let k = 0;
    while (Date.now() < tEnd) { await rigEl.screenshot({path:`${out}/frame-${String(k++).padStart(4,'0')}.png`}); }
    frames = k; framesSecs = 5;
    break;
  }
  if (!cont) break;
  await cont.click(); await p.waitForTimeout(1200);
}
if (!reached) console.error('Did not find a button matching', action);
await p.waitForTimeout(300);
const rig = p.locator('.diceRig').last();
let box = null;
if (await rig.count()) {
  box = await rig.boundingBox();
  await rig.screenshot({path:`${out}/dice-${kit}-${action.replace(/\W+/g,'_')}.png`});
  console.log('Result:', (await p.locator('.result-banner').last().innerText()).trim());
}
const video = p.video(); await ctx.close(); await b.close();
const raw = await video.path();
console.log('Video:', raw);
// Stitch the panel frames into a clean clip at their real rate (needs ffmpeg).
if (frames > 1) {
  const fps = (frames / framesSecs).toFixed(3);
  const outMp4 = `${out}/gameplay-${kit}-${action.replace(/\W+/g,'_')}.mp4`;
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('ffmpeg', ['-v','error','-y','-framerate',fps,'-i',`${out}/frame-%04d.png`,
    '-vf',`scale=${Math.max(1080, VW)}:-2:flags=lanczos,fps=30,format=yuv420p`,'-c:v','libx264','-preset','veryfast','-crf','18','-movflags','+faststart',outMp4], {stdio:'inherit'});
  if (r.status === 0) { for (let i = 0; i < frames; i++) fs.rmSync(`${out}/frame-${String(i).padStart(4,'0')}.png`); console.log(`Clip (${frames} frames at ${fps} fps): ${outMp4}`); }
  else console.log(`ffmpeg not found; frames left in ${out}/ at ${fps} fps`);
}
