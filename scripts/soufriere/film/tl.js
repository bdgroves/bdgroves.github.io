exports.N=1725; const ss=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);}; exports.ss=ss;
exports.fr=t=>{const u=Math.max(0,Math.min(1,(t-13.8)/7.7));return 9*Math.pow(u,2.6);};
const PK=[[0,1],[39.9,1],[41.4,2],[42.2,2],[43.4,3],[44,3],[45.2,4],[45.8,4],[47,5],[99,5]];
exports.per=t=>{let i=0;while(PK[i+1][0]<=t)i++;const a=PK[i],b=PK[i+1];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);};
