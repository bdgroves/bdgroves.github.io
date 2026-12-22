/* OFFLINE PROTOCOL in 3D: Corvid-9, dark for nine years, seen through a visor
   that reads its own integrity and gets worse as that does. */
import { rooms } from './rooms.js';
import { ease } from './stage.js';
const haze=[[.26,.14,.055],[.52,.29,.11],0], hz=[.44,.25,.10];
const V={
  chassis:{ show:{legacy:[0,0,0,0]}, orb:{a:.35,el:.10,r:4.0,s:.16}, at:[0,1.08,0], fov:36, sky:[[.012,.018,.024],[.03,.045,.055],0] },
  cradle:{ show:{cradle:1}, cam:[.95,1.62,2.1], at:[-.15,1.10,-1.4], fov:56, motes:1, dolly:.22 },
  transit:{ show:{shuttle:[0,0,0,1.35]}, cam:[7.5,2.6,9.5], at:[0,1.1,0], fov:42, sky:[[.004,.006,.012],[.010,.014,.026],1], yaw:1.6, frame(M,t,s,r){ const o=M.shuttle, w=r?0:1; o.position.y=w*Math.sin(t*.35)*.09; o.rotation.z=w*Math.sin(t*.22)*.02; o.rotation.y=1.35+w*Math.sin(t*.12)*.05; } },
  approach:{ show:{rig:1,shuttle:[38,14,30,2.2]}, cam:[52,19,44], at:[4,7,2], fov:44, sky:haze, fog:.0052, fogC:hz, yaw:.7, frame(M,t,s,r){ const k=r?1:ease(s/16), o=M.shuttle, b=o.userData.b; o.position.set(b[0]-18*k,b[1]-11.2*k+(r?0:Math.sin(t*1.1)*.12),b[2]-23*k); o.rotation.y=2.3-.5*k; o.rotation.z=(1-k)*.12; } },
  door:{ show:{corridor:1}, cam:[.35,1.62,9.6], at:[0,1.25,-10], fov:58, flick:.45, motes:1, yaw:1.2 },
  lit:{ show:{corridor:1}, cam:[-.45,1.62,3.0], at:[.3,1.15,-10], fov:52, flick:.3, motes:1, dolly:.2, yaw:1.2 },
  end:{ show:{corridor:1}, cam:[.2,1.6,-4.2], at:[0,1.3,-11], fov:52, flick:.6, motes:1, dolly:.25, yaw:1.2 },
  bay:{ show:{bay:1,legacy:[0,0,.2,0]}, cam:[.7,1.66,4.7], at:[-.05,1.25,.2], fov:48, motes:1, flick:.25, dolly:.1, yaw:1.1, frame(M,t,s,r,st){ const o=M.legacy, w=r?0:1; o.rotation.y=w*Math.sin(t*.6)*.16; o.position.x=w*Math.sin(t*.45)*.35; o.position.z=.2+w*Math.sin(t*.8)*.22; o.material.uniforms.add.value.setRGB(.25,.08,.04); } },
  stood:{ show:{bay:1,legacy:[-1.15,0,-.7,1.35]}, cam:[1.0,1.62,3.9], at:[-.35,1.2,-.6], fov:46, motes:1, dolly:.14, yaw:1.1, tint:[.92,.97,1], frame(M,t,s,r){ const o=M.legacy, k=r?1:ease(s/5); o.position.x=-.05-1.10*k; o.position.z=.2-.9*k; o.rotation.y=1.35*k; o.material.uniforms.add.value.setRGB(.25-.21*k,.08-.02*k,.04+.05*k); } },
  fall:{ show:{bay:1,column:[-.4,0,-.8,.3]}, cam:[1.5,1.5,4.6], at:[-.5,2.0,-1.2], fov:58, tint:[1.05,.80,.66], flick:.5, motes:1, yaw:1, frame(M,t,s,r){ const k=r?1:ease(s/7); M.column.rotation.z=-.10-.17*k; } },
  quiet:{ show:{bay:1,legacy:[0,0,-1.4,.25]}, cam:[1.6,1.55,2.6], at:[0,1.0,-1.4], fov:44, motes:1, tint:[.85,.92,1], yaw:1 },
  pad:{ show:{rig:1,shuttle:[20,.2,7,-2.5]}, cam:[30.5,3.0,16.5], at:[17,3.2,4], fov:50, sky:haze, fog:.0060, fogC:hz, yaw:1.4 },
  away:{ show:{rig:1,shuttle:[27,5,-4,.95]}, cam:[46,22,52], at:[8,8,6], fov:46, sky:[[.13,.07,.035],[.40,.21,.085],0], fog:.0062, fogC:[.34,.18,.075], yaw:.7, frame(M,t,s,r){ const k=r?.4:ease(s/22), o=M.shuttle; o.position.set(27+10*k,5+17*k,-4-26*k); o.rotation.y=.95; o.rotation.z=-.1; } }
};
export default api=> rooms(api,'offline',['rig','shuttle','column','corridor','legacy','cradle','bay'],V,{
  pick:st=>{ const b=st.badge||''; if(st.view&&V[st.view]&&!/BOOT|SHUTDOWN|QUIET|COSTLY|CLEAN|WRITTEN/.test(b)) return st.view; if(b==='BOOT') return 'chassis'; if(b==='THE CRADLE') return 'cradle'; if(b==='ACT 1') return 'approach'; if(b==='ACT 2') return 'door'; if(b==='ACT 3'||b==='CONTACT') return 'bay'; if(b==='ACT 4') return 'fall'; if(b==='ACT 5') return 'pad'; if(b==='SHUTDOWN') return 'quiet'; return 'away'; },
  hud:(el,st)=>{ const S=st.S||{}, m=S.maxInt||0, f=m?Math.max(0,S.curInt/m):1; el.className='stageHud hud '+(f>.75?'':f>.45?'deg':f>.2?'poor':'fail'); el.innerHTML='<i></i><i></i><i></i><i></i><b>'+(S.loadout?'INTEGRITY '+Math.round(f*100)+'%':'BOOT SEQUENCE')+'</b><s style="transform:scaleX('+f.toFixed(3)+')"></s>'; }
});
