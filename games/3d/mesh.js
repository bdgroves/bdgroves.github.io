/* The Railroad Valley models, packed small by tools/blender/pack.py: 16-bit
   positions and uvs, 8-bit normals, stored as differences and gzipped.
   No three.js in here, so any page can use it with its own copy. */
const ASSET = new URL('./assets/', import.meta.url).href, VER = '?v=1';
export const assetURL = f => ASSET + f + VER;
export async function unpack(name){
  const r = await fetch(assetURL(name+'.mesh.gz')); if(!r.ok) throw new Error(name);
  let b = await r.arrayBuffer(); const m = new Uint8Array(b,0,2);
  if(m[0]===0x1f && m[1]===0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const hl = new DataView(b).getUint32(0,true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))), u = new Uint8Array(b), out = {}; let o = 4+hl;
  const un = (n,c,k)=>{ const a=new Int32Array(n*c), t=n*c; for(let q=0;q<c;q++){ let v=0; for(let i=0;i<n;i++){ const e=q*n+i; let z=u[o+e]|(u[o+t+e]<<8); if(k>2) z|=u[o+2*t+e]<<16; v+=(z>>>1)^-(z&1); a[i*c+q]=v; } } o+=t*k; return a; };
  for(const h of H){
    const p=un(h.v,3,3), n=un(h.v,3,2), w=un(h.v,2,3), x=un(h.i,1,3), P=new Float32Array(h.v*3), N=new Float32Array(h.v*3), W=new Float32Array(h.v*2);
    for(let i=0;i<h.v;i++){ for(let q=0;q<3;q++){ P[i*3+q]=p[i*3+q]*h.s[q]+h.lo[q]; N[i*3+q]=n[i*3+q]/127; } W[i*2]=w[i*2]*h.us[0]+h.ul[0]; W[i*2+1]=w[i*2+1]*h.us[1]+h.ul[1]; }
    out[h.name] = { position:P, normal:N, uv:W, index:h.v<65536?Uint16Array.from(x):Uint32Array.from(x) };
  }
  return out;
}
/* as geometries, in whichever three.js the caller has */
export async function geometries(THREE, name){
  const R = await unpack(name), out = {};
  for(const k in R){ const g = new THREE.BufferGeometry(), r = R[k]; for(const [a,n] of [['position',3],['normal',3],['uv',2]]) g.setAttribute(a, new THREE.BufferAttribute(r[a],n)); g.setIndex(new THREE.BufferAttribute(r.index,1)); out[k] = g; }
  return out;
}
