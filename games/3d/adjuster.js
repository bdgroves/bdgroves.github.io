/* ADJUSTER'S REPORT in 3D: a relay station, a cleaned room, a lot of paper,
   and whoever is on the other side of the table. */
import { rooms } from './rooms.js';
const space=[[.004,.006,.014],[.010,.011,.022],1];
const sit=(who,o={})=>({ id:'sit-'+who, show:Object.assign({interview:1},who?{[who]:[0,0,-1.02,0]}:{}), cam:[.34,1.36,1.35], at:[0,1.13,-1.1], fov:34, yaw:.9, dolly:.10, push:14, tint:[1.05,1,.94], frame(M,t,s,r){ if(who&&M[who]) M[who].material.uniforms.ta.value.setRGB(.30,.29,.31); if(who&&M[who]&&!r){ M[who].position.y=Math.sin(t*1.25)*.0032; M[who].rotation.y=Math.sin(t*.31)*.045; } }, ...o });
const V={
  relay:{ show:{relay:1}, orb:{a:.6,el:.22,r:46,s:.03}, at:[0,1,0], fov:42, sky:space },
  close:{ show:{relay:1}, orb:{a:2.2,el:-.02,r:31,s:.02}, at:[0,2,0], fov:46, sky:space },
  annex:{ show:{annex:1}, cam:[1.3,1.64,3.2], at:[-.45,1.32,-3.2], fov:54, yaw:1.5, tint:[1,1,1], motes:1 },
  hatch:{ show:{annex:1}, cam:[.7,1.15,.2], at:[.05,1.15,-3.6], fov:46, yaw:1.3 },
  office:{ show:{office:1}, cam:[1.55,1.68,2.5], at:[-.5,1.12,-1.6], fov:52, yaw:1.4 },
  shelves:{ show:{office:1}, cam:[-.4,1.55,1.3], at:[-3.2,1.3,-.4], fov:50, yaw:1.4 },
  desk:{ show:{office:1}, cam:[.95,1.5,.0], at:[.62,.80,-1.12], fov:36, yaw:.8 },
  screen:{ show:{office:1}, cam:[.12,1.30,-.45], at:[-.05,1.15,-1.6], fov:44, yaw:.8 },
  sheet:{ show:{interview:1}, cam:[.12,1.42,.62], at:[0,.80,-.12], fov:42, yaw:.7 }
};
export default api=> rooms(api,'adjuster',['relay','annex','office','interview','holt','marek','vann'],V,{
  pick:st=>{ const v=st.view||''; if(/^sit-/.test(v)) return sit(v.slice(4)); if(V[v]) return v; return 'relay'; } });
