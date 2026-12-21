/* ============================================================
   stage.js: the 3D window at the top of the text games

   One canvas, one WebGL renderer, one world per game. The text game
   never waits on it: if WebGL is missing, a file fails to load, or
   the player turns it off, the game underneath is exactly the game it
   was. A world module exports default async (api) => ({...}):

     update(st)       the scene badge or the player changed
     frame(dt, t)     before each draw; return false to skip the draw
     draw()           optional, for worlds that draw in passes
     look             { yaw, pitch } limits for dragging, in radians
     overlay          optional element placed over the canvas

   The models are built in Blender (tools/blender) with their light
   baked into one texture each, so nothing here computes a shadow and
   it runs on a phone.
   ============================================================ */
import * as THREE from '../railroad-valley-3d/vendor/three.module.js';
export { THREE };

export function supported(){
  try{ const c = document.createElement('canvas'); return !!c.getContext('webgl2'); }catch(e){ return false; }
}

const BASE = new URL('./assets/', import.meta.url).href;
const VER = '?v=1';

/* The .glb files here are only geometry and names, so this reads the
   two chunks directly instead of shipping a whole glTF loader. */
export async function glb(name){
  const r = await fetch(BASE + name + '.glb' + VER); if(!r.ok) throw new Error(name + ' ' + r.status);
  const buf = await r.arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8, out = {};
  const T = { 5121:Uint8Array, 5123:Uint16Array, 5125:Uint32Array, 5126:Float32Array }, N = { SCALAR:1, VEC2:2, VEC3:3 };
  const acc = i=>{ const a = j.accessors[i], v = j.bufferViews[a.bufferView];
    return new THREE.BufferAttribute(new T[a.componentType](buf.slice(bin + (v.byteOffset||0) + (a.byteOffset||0), bin + (v.byteOffset||0) + (a.byteOffset||0) + a.count*N[a.type]*T[a.componentType].BYTES_PER_ELEMENT)), N[a.type]); };
  for(const n of j.nodes){ if(n.mesh === undefined) continue;
    const p = j.meshes[n.mesh].primitives[0], g = new THREE.BufferGeometry();
    g.setAttribute('position', acc(p.attributes.POSITION)); if(p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', acc(p.attributes.TEXCOORD_0));
    if(p.attributes.NORMAL !== undefined) g.setAttribute('normal', acc(p.attributes.NORMAL));
    if(p.indices !== undefined) g.setIndex(acc(p.indices));
    if(n.translation || n.rotation || n.scale){ const m = new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation||[0,0,0])), new THREE.Quaternion(...(n.rotation||[0,0,0,1])), new THREE.Vector3(...(n.scale||[1,1,1]))); g.applyMatrix4(m); }
    out[n.name] = g; }
  return out;
}
export function tex(name){
  return new Promise((ok, no)=> new THREE.TextureLoader().load(BASE + name + '.webp' + VER, t=>{ t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
}
export async function heights(name, info){
  const r = await fetch(BASE + name + '.u16.gz' + VER); if(!r.ok) throw new Error(name);
  let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
  if(h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const u = new Uint16Array(b), f = new Float32Array(u.length); for(let i=0;i<u.length;i++) f[i] = u[i]*info.scale + info.offset; return f;
}
export async function json(name){ return (await fetch(BASE + name + '.json' + VER)).json(); }

/* A baked material: one texture, or two blended (day and night), with a tint. */
export function baked(a, b){
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    uniforms: { a:{value:a}, b:{value:b||a}, mixv:{value:0}, ta:{value:new THREE.Color(1,1,1)}, tb:{value:new THREE.Color(1,1,1)}, add:{value:new THREE.Color(0,0,0)}, fogC:{value:new THREE.Color(0,0,0)}, fogD:{value:0}, op:{value:1} },
    vertexShader: 'varying vec2 u; varying float d; void main(){ u=uv; vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvec4 p=modelViewMatrix*q; d=-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform sampler2D a,b; uniform float mixv,fogD,op; uniform vec3 ta,tb,add,fogC; varying vec2 u; varying float d; void main(){ vec3 A=texture2D(a,u).rgb; vec3 c=mix(A*ta,texture2D(b,u).rgb*tb,mixv)+A*add; c=mix(c,fogC,1.-exp(-d*fogD)); gl_FragColor=vec4(c,op); #include <colorspace_fragment>\n}'.replace('gl_FragColor=vec4(c,op); ', 'gl_FragColor=vec4(c,op);\n') });
  return m;
}

/* A soft round puff, used for smoke, dust, mist and glow. */
export function puffTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for(let i=0;i<46;i++){ const a = Math.random()*6.28, r = Math.pow(Math.random(),.7)*34, s = 14+Math.random()*24, g = x.createRadialGradient(64+r*Math.cos(a),64+r*Math.sin(a),0,64+r*Math.cos(a),64+r*Math.sin(a),s);
    g.addColorStop(0,'rgba(255,255,255,.16)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,128,128); }
  const t = new THREE.CanvasTexture(c); return t;
}

export const ease = t => t<=0?0:t>=1?1:t*t*(3-2*t);
export const lerp = (a,b,t)=> a+(b-a)*t;
export const angDiff = (a,b)=> ((a-b+540)%360)-180;

export async function mount(host, worldUrl){
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const small = Math.min(screen.width, screen.height) < 600;
  let pref = 'on'; try{ pref = localStorage.getItem('bg_game_3d') || 'on'; }catch(e){}
  if(pref === 'off'){                                          // turned off last time: load nothing until asked
    host.innerHTML = '<div class="stageBox"><div class="stageBar"><button type="button" class="stageBtn">3D ON</button></div></div>'; host.classList.add('on','off');
    await new Promise(ok=>{ host.querySelector('button').onclick = ok; });
    try{ localStorage.setItem('bg_game_3d','on'); }catch(e){} host.classList.remove('off');
  }
  host.innerHTML = '<div class="stageBox"><div class="stageLoad">SETTING THE SCENE&hellip;</div></div>';
  host.classList.add('on');
  const box = host.firstChild;
  const canvas = document.createElement('canvas'); canvas.className = 'stageCanvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = false;
  let ratio = Math.min(window.devicePixelRatio||1, small ? 1.75 : 2);
  const camera = new THREE.PerspectiveCamera(50, 2, .05, 400);
  const look = { yaw:0, pitch:0, vy:0, vp:0, held:false, touched:0 };
  const api = { THREE, renderer, camera, look, reduce, small, box };
  const world = (await import(worldUrl)).default;
  const W = await world(api);
  box.innerHTML = ''; box.appendChild(canvas); if(W.overlay) box.appendChild(W.overlay);
  const bar = document.createElement('div'); bar.className = 'stageBar';
  bar.innerHTML = '<span class="stageHint">'+(W.hint||'DRAG TO LOOK')+'</span><button type="button" class="stageBtn" data-a="big" aria-label="Make the view bigger">&#x26F6;</button><button type="button" class="stageBtn" data-a="off" aria-label="Turn the 3D view off">3D OFF</button>';
  box.appendChild(bar);

  let docked = null, big = false, on = true, held = null, visible = true, dirty = 3, last = 0, raf = 0, slow = 0;
  function size(){
    const w = canvas.clientWidth, h = canvas.clientHeight; if(!w || !h) return false;
    const bw = Math.round(w*ratio), bh = Math.round(h*ratio);
    if(canvas.width !== bw || canvas.height !== bh){ renderer.setPixelRatio(1); renderer.setSize(bw, bh, false); camera.aspect = w/h; camera.updateProjectionMatrix(); if(W.resize) W.resize(w,h); }
    api.aspect = w/h; return true;
  }
  function render(dt, t){
    if(!size()) return;
    const lim = W.look || {};
    if(!look.held){ look.yaw += look.vy*dt; look.pitch += look.vp*dt; const f = Math.exp(-dt*4); look.vy *= f; look.vp *= f; }
    if(lim.yaw) look.yaw = Math.max(-lim.yaw, Math.min(lim.yaw, look.yaw));
    look.pitch = Math.max(-(lim.down||lim.pitch||.4), Math.min(lim.pitch||.4, look.pitch));
    if(W.frame(dt, t) === false) return;
    renderer.clear(); if(W.draw) W.draw(); else renderer.render(W.scene, camera);
  }
  function loop(now){
    raf = requestAnimationFrame(loop);
    if(!on || !visible || document.hidden || api.paused) { last = now; return; }
    const raw = (now-last)/1000; if(raw < 1/50 && last) return;       // no need for 120 Hz
    last = now; const dt = Math.min(.1, raw);
    if(reduce && !look.held && Math.abs(look.vy) < .01 && dirty <= 0) return;
    dirty--; render(dt, now/1000);
    // a slow device gets fewer pixels, never fewer frames
    if(raw > .045 && raw < .5) slow++; else slow = Math.max(0, slow-1);
    if(slow > 45 && ratio > .8){ ratio = Math.max(.75, ratio*.8); slow = 0; }
  }
  // dragging to look around
  let px = 0, py = 0, pt = 0, sx = 0, sy = 0, st0 = 0;
  canvas.addEventListener('pointerdown', e=>{ if(docked) return; look.held = true; look.touched = 1; px = sx = e.clientX; py = sy = e.clientY; pt = st0 = performance.now(); look.vy = look.vp = 0; canvas.setPointerCapture(e.pointerId); bar.classList.add('used'); });
  canvas.addEventListener('pointermove', e=>{ if(!look.held) return; const k = camera.fov*Math.PI/180/canvas.clientHeight*1.25, dx = (e.clientX-px)*k, dy = (e.clientY-py)*k, n = performance.now(), d = Math.max(.008,(n-pt)/1000);
    look.yaw -= dx; look.pitch += dy; look.vy = -dx/d*.5; look.vp = dy/d*.3; px = e.clientX; py = e.clientY; pt = n; dirty = 3; });
  const up = ()=>{ look.held = false; if(performance.now()-pt > 80) look.vy = look.vp = 0; };
  // a tap that did not drag: some worlds let you step to where you tapped
  canvas.addEventListener('pointerup', e=>{ const was = look.held; up(); if(was && W.tap && !docked && performance.now()-st0 < 380 && Math.hypot(e.clientX-sx, e.clientY-sy) < 8){ const r = canvas.getBoundingClientRect(); look.vy = look.vp = 0; W.tap((e.clientX-r.left)/r.width*2-1, 1-(e.clientY-r.top)/r.height*2); dirty = 200; } }); canvas.addEventListener('pointercancel', up);
  function setBig(v){ big = v; box.classList.toggle('big', v); document.body.style.overflow = v ? 'hidden' : ''; bar.querySelector('[data-a=big]').innerHTML = v ? '&#x2715;' : '&#x26F6;'; dirty = 5; }
  function setOn(v, save){ on = v; host.classList.toggle('off', !v); bar.querySelector('[data-a=off]').textContent = v ? '3D OFF' : '3D ON'; if(!v) setBig(false); if(v && held){ const st = held; held = null; stage.update(st); } if(save) try{ localStorage.setItem('bg_game_3d', v?'on':'off'); }catch(e){} dirty = 5; }
  bar.addEventListener('click', e=>{ const a = e.target.closest('button'); if(!a) return; if(a.dataset.a === 'big') setBig(!big); else setOn(!on, true); });
  addEventListener('keydown', e=>{ if(e.key === 'Escape' && big) setBig(false); });
  if(window.IntersectionObserver) new IntersectionObserver(es=>{ visible = es[es.length-1].isIntersecting; }, {rootMargin:'80px'}).observe(canvas);
  canvas.addEventListener('webglcontextlost', e=>{ e.preventDefault(); host.classList.remove('on'); on = false; });
  raf = requestAnimationFrame(loop);

  const stage = {
    THREE, world:W, api,
    get on(){ return on; },
    update(st){ if(!on){ held = st; return; } if(W.update(st)){ look.yaw = look.pitch = look.vy = look.vp = 0; } dirty = 4; },
    /* Lend the canvas to a scene (the Firefinder) and take it back. */
    dock(el, opts){ if(!on) return false; setBig(false); docked = el; el.insertBefore(canvas, el.firstChild); host.classList.add('lent'); if(W.dock) W.dock(opts); dirty = 5; return true; },
    undock(){ if(!docked) return; docked = null; box.insertBefore(canvas, box.firstChild); host.classList.remove('lent'); if(W.dock) W.dock(null); dirty = 5; },
    send(m){ if(W.send) W.send(m); dirty = 4; },
    step(dt, t){ dirty = 9; render(dt, t); }                              // for the test harness
  };
  return stage;
}
