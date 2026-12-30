// Films every Dakar day from Dakar-2027-Stage-Guide.html, so the films always show the guide's own numbers.
//   node scripts/dakar_films.js [KEY ...]     keys: all P 1 T 2 3 4 5 6 R 7 8 9 10 11 12  (none = every day)
// Needs Playwright's Chromium and ffmpeg. Writes dakar/film/*.mp4, dakar/film/posters/*.jpg and dakar/card/*.jpg (link previews).
// Then run make_dakar_stages.py, make_share_pages.py, make_race_calendars.py and web_images.py.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const fs=require('fs'),os=require('os'),path=require('path'),{spawnSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),FPS=25,SEC=12;
const NAME={all:'00-The-route',P:'01-Prologue',1:'02-Stage-01',T:'03-Transfer',2:'04-Stage-02',3:'05-Stage-03',4:'06-Stage-04',5:'07-Stage-05',6:'08-Stage-06',R:'09-Rest-day',7:'10-Stage-07',8:'11-Stage-08',9:'12-Stage-09',10:'13-Stage-10',11:'14-Stage-11',12:'15-Stage-12'};
const ORDER=['all','P','1','T','2','3','4','5','6','R','7','8','9','10','11','12'];
(async()=>{
 const b=await chromium.launch(),p=await b.newPage();await p.route(/^https?:/,r=>r.abort());p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+path.join(ROOT,'Dakar-2027-Stage-Guide.html'));await p.waitForFunction(()=>{try{return isReady}catch(e){return false}},null,{timeout:120000});
 for(const d of ['film/posters','card'])fs.mkdirSync(path.join(ROOT,'dakar',d),{recursive:true});
 await p.evaluate(()=>{window.__frame=(k,s,w,h)=>{const i=days.findIndex(d=>d.key===k),cv=window.__cv||(window.__cv=document.createElement('canvas'));if(cv.width!==w){cv.width=w;cv.height=h}
  if(k==='all')render(cv,i,false,Math.max(.001,ease((s-.3)/9)));else show(cv,i,s);return cv.toDataURL('image/jpeg',.95).slice(23)};
  window.__card=k=>{const i=days.findIndex(d=>d.key===k),a=document.createElement('canvas');a.width=1920;a.height=1080;render(a,i,false,1);const o=document.createElement('canvas');o.width=1200;o.height=630;const x=o.getContext('2d');x.fillStyle=ink;x.fillRect(0,0,1200,630);x.imageSmoothingQuality='high';x.drawImage(a,40,0,1120,630);const q=document.createElement('canvas');q.width=640;q.height=360;const y=q.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(a,0,0,640,360);return [o,q].map(c=>c.toDataURL('image/jpeg',.9).slice(23))}});
 const film=async(k,w,h,out)=>{const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'dk-'));let last='';const done=k==='all'?9.4:8.7;
  for(let n=0;n<FPS*SEC;n++){if(!last||n/FPS<=done)last=await p.evaluate(a=>__frame(...a),[k,n/FPS,w,h]);fs.writeFileSync(path.join(tmp,String(n).padStart(4,'0')+'.jpg'),Buffer.from(last,'base64'))}
  const r=spawnSync('ffmpeg',['-v','error','-y','-framerate',''+FPS,'-i',path.join(tmp,'%04d.jpg'),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','slow','-crf','20','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out],{stdio:'inherit'});if(r.status)throw Error('ffmpeg');fs.rmSync(tmp,{recursive:true})};
 for(const k of process.argv.slice(2).length?process.argv.slice(2):ORDER){const f=NAME[k];await film(k,1280,720,path.join(ROOT,'../reel-2/dakar',f+'.mp4'));
  const [c,q]=await p.evaluate(k=>__card(k),k);fs.writeFileSync(path.join(ROOT,'dakar/card',f+'.jpg'),Buffer.from(c,'base64'));fs.writeFileSync(path.join(ROOT,'dakar/film/posters',f+'.jpg'),Buffer.from(q,'base64'));
  if(k==='4')await film(k,1920,1080,path.join(ROOT,'../reel-2/Dakar-2027-Stage-04.mp4'))/* big videos live in bdgroves/reel-2, cloned next to this repo */;console.log(f)}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)});
