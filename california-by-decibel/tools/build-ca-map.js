const topo=require('topojson-client');
const us=require('us-atlas/states-10m.json');
const fc=topo.feature(us,us.objects.states);
const want={CA:'California',NV:'Nevada',OR:'Oregon',WA:'Washington',AZ:'Arizona',ID:'Idaho',UT:'Utah'};
const S=36, K=Math.cos(41*Math.PI/180), LON0=-126.2, LAT0=49.4, LON1=-112.6, LAT1=32.1;
const px=(lon)=>(lon-LON0)*K*S, py=(lat)=>(LAT0-lat)*S;
function dp(pts,tol){ // Douglas-Peucker on lon/lat
  if(pts.length<3)return pts;
  const [a,b]=[pts[0],pts[pts.length-1]];
  let dmax=0,idx=0;
  for(let i=1;i<pts.length-1;i++){
    const [x,y]=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;
    const d=Math.hypot(x-(a[0]+t*dx),y-(a[1]+t*dy));
    if(d>dmax){dmax=d;idx=i;}
  }
  if(dmax>tol){const l=dp(pts.slice(0,idx+1),tol),r=dp(pts.slice(idx),tol);return l.slice(0,-1).concat(r);}
  return [a,b];
}
function area(r){let s=0;for(let i=0;i<r.length-1;i++)s+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(s/2);}
const out={};
for(const f of fc.features){
  const abbr=Object.keys(want).find(k=>want[k]===f.properties.name); if(!abbr)continue;
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  const biggest=polys.map(p=>p[0]).sort((a,b)=>area(b)-area(a))[0]; // mainland ring only
  const tol='CA NV OR WA'.includes(abbr)?0.015:0.03;
  const ring=dp(biggest,tol);
  out[abbr]='M'+ring.map(([lo,la])=>px(lo).toFixed(1)+' '+py(la).toFixed(1)).join('L')+'Z';
}
const W=((LON1-LON0)*K*S).toFixed(0), H=((LAT0-LAT1)*S).toFixed(0);
const js=`/* Locator map data: state outlines from us-atlas (US Census cartographic boundaries), simplified. */
window.CA_MAP={view:[${W},${H}],S:${S},K:${K.toFixed(5)},lon0:${LON0},lat0:${LAT0},paths:${JSON.stringify(out)}};
`;
require('fs').writeFileSync('../ca-map.js',js);
console.log(W,H,js.length,'bytes',Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.split('L').length])));
