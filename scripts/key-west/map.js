const fs=require('fs'),t=require('topojson-client'),ts=require('topojson-simplify'),{geoAlbers,geoPath}=require('d3-geo');
let us=JSON.parse(fs.readFileSync('node_modules/us-atlas/states-10m.json'));
const drop=new Set(['02','15','60','66','69','72','78']);
us.objects.states.geometries=us.objects.states.geometries.filter(g=>!drop.has(g.id));
const W=800,pr=geoAlbers(); const fc0=t.feature(us,us.objects.states); pr.fitWidth(W-16,fc0); let b=geoPath(pr).bounds(fc0); const T=pr.translate(); pr.translate([T[0]-b[0][0]+8,T[1]-b[0][1]+8]); b=geoPath(pr).bounds(fc0); const H=Math.ceil(b[1][1]+8);
let s=ts.presimplify(us); s=ts.simplify(s,ts.quantile(s,.94)); s=ts.filter(s,ts.filterWeight(s,.02));
const P=geoPath(pr).digits?geoPath(pr).digits(1):geoPath(pr);
const outline=P(t.mesh(s,s.objects.states,(a,b)=>a===b)), inner=P(t.mesh(s,s.objects.states,(a,b)=>a!==b));
// outline as a fillable land shape
const land=P(t.merge(s,s.objects.states.geometries));
// route: cumulative miles scaled to the router's own total, thinned to ~0.7 px
const r=JSON.parse(fs.readFileSync('../gh/out/route-scenic.json')),L=r.line; const rad=Math.PI/180;
const hav=(a,b)=>{const d=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2;return 2*3958.8*Math.asin(Math.sqrt(d))};
const c=[0]; for(let i=1;i<L.length;i++)c.push(c[i-1]+hav(L[i-1],L[i])); const k=r.miles/c[c.length-1];
const xy=L.map(p=>pr(p)); // Douglas-Peucker on pixels
const keep=new Uint8Array(L.length); keep[0]=keep[L.length-1]=1; const st=[[0,L.length-1]];
while(st.length){const [a,z]=st.pop();let m=0,mi=-1;const [x1,y1]=xy[a],[x2,y2]=xy[z],dx=x2-x1,dy=y2-y1,q=Math.hypot(dx,dy)||1e-9;for(let i=a+1;i<z;i++){const d=Math.abs(dy*(xy[i][0]-x1)-dx*(xy[i][1]-y1))/q;if(d>m){m=d;mi=i}}if(m>.55){keep[mi]=1;st.push([a,mi],[mi,z])}}
const route=[];for(let i=0;i<L.length;i++)if(keep[i])route.push([+xy[i][0].toFixed(1),+xy[i][1].toFixed(1),+(c[i]*k).toFixed(1)]);
fs.writeFileSync('map.json',JSON.stringify({w:W,h:H,land,inner,route,miles:r.miles,pr:[pr.scale(),pr.translate()]})); console.log(H,land.length,inner.length,route.length);
