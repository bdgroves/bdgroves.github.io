/* The Drive In: the pole, gate and test box as they were, then the road you
   came in on, still standing behind you, and the slab. */
import * as base from './field-trail.js?base';
import {hardware,slab,props} from './drive-road.js';
export function trail(scene,data,csm){
 const group=base.trail(scene,data,csm);
 hardware(scene,data,csm);const open=slab(scene,data,csm);document.addEventListener('slab-open',open);
 props(scene,data,csm).catch(e=>console.warn(e));
 return group;
}
