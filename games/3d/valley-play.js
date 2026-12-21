/* ============================================================
   valley-play.js: three things you do with your own hands

   glass    pan the valley through binoculars and find what is out there
   mirror   keep a flash of sun on an aircraft while it crosses
   stars    find north the old way, in the real late-August sky

   Each borrows the 3D picture, runs until it is settled, and calls
   done(result). The game keeps a dice roll beside every one of them.
   ============================================================ */
import { THREE } from './stage.js';
const D=Math.PI/180, TAU=Math.PI*2;
const wrap=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function play(W, o, ctx){
  const { L, eye, puffs, prop, distant, reduce }=ctx, el=o.el; let aimAt=null, yaw=o.yaw||0, pitch=o.pitch||0, fov=o.fov||8, T=0, over=false, idle=0, vx=0, vy=0, held=false, px=0, py=0; const keys=new Set();
  const down=e=>{ if(e.target.closest&&e.target.closest('button')) return; held=true; px=e.clientX; py=e.clientY; vx=vy=0; el.setPointerCapture&&el.setPointerCapture(e.pointerId); idle=0; };
  const move=e=>{ if(!held) return; const k=fov*D/(el.clientHeight||300)*1.05, dx=(e.clientX-px)*k, dy=(e.clientY-py)*k; yaw-=dx/Math.max(.3,Math.cos(pitch)); pitch+=dy; vx=-dx*30; vy=dy*30; px=e.clientX; py=e.clientY; idle=0; };
  const up=()=>{ held=false; }; const kd=e=>{ if(/^Arrow/.test(e.key)&&document.body.contains(el)){ keys.add(e.key); e.preventDefault(); idle=0; } }, ku=e=>keys.delete(e.key);
  el.addEventListener('pointerdown',down); el.addEventListener('pointermove',move); el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); addEventListener('keydown',kd); addEventListener('keyup',ku);
  const stop=()=>{ removeEventListener('keydown',kd); removeEventListener('keyup',ku); puffs([]); }; const finish=(r,wait)=>{ if(over) return; over=true; setTimeout(()=>{ stop(); o.done(r); },wait||0); };
  const steer=(dt,lo,hi)=>{ const s=fov*D*.9*dt; if(keys.has('ArrowLeft')) yaw-=s; if(keys.has('ArrowRight')) yaw+=s; if(keys.has('ArrowUp')) pitch+=s; if(keys.has('ArrowDown')) pitch-=s; if(!held){ yaw+=vx*dt; pitch+=vy*dt; const f=Math.exp(-dt*6); vx*=f; vy*=f; } pitch=clamp(pitch,lo,hi); };
  const E0=eye(), away=(az,e)=>Math.hypot(wrap(az-yaw)*Math.cos(pitch),e-pitch)/D;
  const dirAt=(az,e,r)=>[E0[0]+Math.sin(az)*Math.cos(e)*r,E0[1]+Math.sin(e)*r,E0[2]-Math.cos(az)*Math.cos(e)*r];

  const kinds={
    glass(){
      const a=L.U.at.value, tg=o.targets.map(t=>{ const x=t.x-a.x-E0[0], z=t.z-a.z-E0[2], d=Math.hypot(x,z); return { ...t, d, az:Math.atan2(x,-z), el:Math.atan2(L.H(t.x,t.z)-L.U.h0.value+3-d*d*6.8e-8-E0[1],d), hold:0, hit:false }; }), tol=clamp(.85+.14*(o.mod||0),.6,1.7); fov=7.5; let hint=0;
      // what gives a place away: a mill turning or not, a smear of green, and cattle trails all bending the same way
      prop('mill').then(m=>{ for(const q of tg) if(/^mill/.test(q.id)&&!over){ const ud=m.userData; m.userData={}; const c=m.clone(); m.userData=ud; const p=dirAt(q.az,q.el,q.d*.98); c.position.set(p[0],p[1],p[2]); c.scale.setScalar(q.d*Math.tan(.62*D)/10); c.rotation.y=-q.az+1.2; distant.add(c); q.wheel=c.children[c.children.length-1].children[0]; } });
      const mark=q=>{ const o=[], u=q.d*D, flat=Math.max(.10,Math.sin(-q.el)*1.6), P=(x,y,sz,r,g,b,a)=>{ const p=dirAt(q.az+x*D/Math.cos(q.el),q.el+y*D,q.d*.985); o.push([p[0],p[1],p[2],sz*u,r,g,b,a]); }; const h=i=>Math.abs(Math.sin(i*127.1+q.d)*43758.5)%1;
        if(q.wet){ for(let k=0;k<6;k++){ const a=k*1.047+h(k)*.6; for(let i=2;i<9;i++) P(Math.cos(a+i*.03)*i*.16,Math.sin(a+i*.03)*i*.16*flat,.06,.20,.165,.12,.50*(1-i/10)); } for(let i=0;i<11;i++) P((h(i)-.5)*.62,(h(i+20)-.3)*.10,.15+.10*h(i+40),.060+.035*h(i+3),.125+.055*h(i+5),.034,.80); }
        else for(let i=0;i<7;i++) P((h(i)-.5)*.42,(h(i+20)-.5)*.07,.14+.08*h(i+40),.60,.55,.47,.34);
        if(!/^mill/.test(q.id)) P(0,.03,.055,.05,.05,.05,.95); return o; };
      for(const q of tg) q.pf=mark(q); o.count&&o.count(0,tg.length);
      return (t,dt)=>{ steer(dt,-.80,.10); let best=null; const pf=[]; for(const q of tg){ const w=away(q.az,q.el); if(!q.hit&&(!best||w<best.w)){ best={q,w}; aimAt=[q.az,q.el]; } pf.push(...q.pf); if(q.wheel&&q.wet&&!reduce) q.wheel.rotation.x-=dt*2.2; if(!q.wet&&!q.hit) continue; const p=dirAt(q.az,q.el+(q.hit?.75*D:.02*D),q.d*.97), k=Math.max(0,Math.sin(t*1.9+q.az*40)); if(q.hit) pf.push([p[0],p[1],p[2],q.d*D*.11,-.9,-.5,-.12,.9]); else if(k>.93) pf.push([p[0],p[1],p[2],q.d*D*.12,-1.6,-1.5,-1.2,(k-.93)*13]); }
        puffs(pf); if(best&&best.w<tol*(fov/7.5+.35)){ best.q.hold+=dt; fov+=(3.1-fov)*Math.min(1,dt*2.4); if(best.q.hold>1.0){ best.q.hit=true; o.hit(best.q); const n=tg.filter(q=>q.hit).length; o.count&&o.count(n,tg.length); if(n===tg.length) finish({found:tg.map(q=>q.id)},2600); } } else { fov+=(7.5-fov)*Math.min(1,dt*1.8); for(const q of tg) if(!q.hit) q.hold=Math.max(0,q.hold-dt*2); }
        idle+=dt; hint+=dt; if(best&&hint>5&&best.w>4){ hint=0; const dy=wrap(best.q.az-yaw)/D; o.say(Math.abs(dy)>3?(dy>0?'Something further round to the right.':'Something further round to the left.'):(best.q.el>pitch?'Higher up than that.':'Lower down than that.')); }
        const sw=reduce?0:fov*.010; return { yaw:yaw+Math.sin(t*1.1)*sw*D+Math.sin(t*2.7)*sw*.3*D, pitch:pitch+Math.sin(t*1.5)*sw*.7*D, fov }; };
    },
    mirror(){
      const b0=o.from, span=o.span||64, dur=o.dur||25, need=clamp(5.4-.55*(o.mod||0),2.4,7.5), tol=clamp(1.05+.12*(o.mod||0),.8,1.9); let g=null, sum=0, dip=-1, on=0; fov=15; yaw=(b0-3)*D; pitch=15*D; prop('plane').then(q=>{ g=q; q.position.set(0,-9000,0); distant.add(q); });
      const path=k=>[(b0+span*k)*D,(13+7*Math.sin(k*Math.PI))*D];
      return (t,dt)=>{ if(!over||dip>=0) T+=dt; steer(dt,.02,.9); const k=Math.min(1.15,T/dur), [az,e]=(aimAt=path(k)), sw=(reduce?.25:1)*clamp(.75-.06*(o.mod||0),.3,1), jx=(Math.sin(t*1.7)+.6*Math.sin(t*3.9+1))*.34*sw, jy=(Math.cos(t*1.4)+.6*Math.sin(t*4.6))*.26*sw, ay=yaw+jx*D, ap=pitch+jy*D;
        const w=Math.hypot(wrap(az-ay)*Math.cos(ap),e-ap)/D; on+=((w<tol?1:0)-on)*Math.min(1,dt*9); if(!over&&w<tol) sum+=dt; o.meter&&o.meter(Math.min(1,sum/need),w<tol);
        if(g){ const p=dirAt(az,e,1500); g.position.set(p[0],p[1],p[2]); g.rotation.order='YXZ'; g.rotation.set(0,-(az),0); if(dip>=0){ dip+=dt; g.rotateX(.62*Math.sin(Math.min(Math.PI*2,dip*3.1))); } }
        const pf=[]; { const p=dirAt(az,e,1470); if(on>.05) pf.push([p[0],p[1]+2,p[2],26+30*on,-2.6*on,-2.4*on,-1.9*on,.9*on],[p[0],p[1]+2,p[2],9,-5*on,-5*on,-4.6*on,1]); } puffs(pf);
        if(!over&&sum>=need){ dip=0; o.say('The wing dips.'); finish(true,2600); } else if(!over&&k>=1.12) finish(false,300);
        return { yaw:ay, pitch:ap, fov }; };
    },
    stars(){
      const P=()=>{ const v=L.altaz(2.53,89.26,L.lst()); return [Math.atan2(v[0],-v[2]),Math.asin(v[1])]; }; fov=46; yaw=(o.start||0)*D; pitch=24*D; let hold=0, bad=0, said=0, line=0;
      return (t,dt)=>{ T+=dt; steer(dt,.02,1.35); const [az,e]=(aimAt=P()), w=away(az,e); if(w<2.1){ hold+=dt; } else hold=Math.max(0,hold-dt*2); o.meter&&o.meter(Math.min(1,hold/1.3),w<2.1); const pf=[];
        if(!over&&hold>1.3){ o.say('There. It has not moved all night and it is not going to.'); finish(true,1700); }
        // the other bright ones, and why it is not them
        let hit=null; for(const s of L.STARS){ if(s[2]>2.45||s[1]>88) continue; const v=L.altaz(s[0],s[1],L.lst()); if(v[1]<.03) continue; const q=away(Math.atan2(v[0],-v[2]),Math.asin(v[1])); if(q<1.7&&(!hit||q<hit.q)) hit={q,s}; } if(hit&&!held&&w>=2.1){ bad+=dt; if(bad>1.5&&t-said>6){ said=t; bad=0; o.say(hit.s[2]<1.3?'Too bright. People expect the North Star to be the brightest thing up there, and it is about fiftieth.':hit.s[1]>48&&hit.s[0]>10?'That one is in the Dipper. Follow the two at the end of its bowl.':'Not that one. Give it a minute and it would have moved.'); } } else bad=0;
        if(T>16||o.hint) line=Math.min(1,line+dt*.5); if(line>0){ const v=[[11.03,56.38],[11.06,61.75]].map(s=>L.altaz(s[0],s[1],L.lst())), p=L.altaz(2.53,89.26,L.lst()); const a=new THREE.Vector3(...v[1]), b=new THREE.Vector3(...p), c=new THREE.Vector3(...v[0]); for(let i=1;i<15;i++){ const f=i/15; if(f>line) break; const q=a.clone().lerp(b,f).normalize().multiplyScalar(5000); pf.push([E0[0]+q.x,E0[1]+q.y,E0[2]+q.z,34,-.10,-.13,-.17,.55]); } for(const m of [a,c]){ const q=m.clone().normalize().multiplyScalar(5000); pf.push([E0[0]+q.x,E0[1]+q.y,E0[2]+q.z,190,-.05,-.065,-.085,.5]); } if(!kinds.told){ kinds.told=1; o.say('The two stars at the end of the Dipper\u2019s bowl point at it. Five times the gap between them.'); } } puffs(pf);
        return { yaw, pitch, fov }; };
    }
  };
  const step=kinds[o.play]();
  return { get state(){ return { yaw, pitch, fov, aimAt }; }, pose:(c,t,dt)=>{ const p=step(t,dt); return { ...p, x:E0[0], y:E0[1], z:E0[2] }; }, stop };
}
