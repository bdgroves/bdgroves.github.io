/* The Drive In: the short walk round the Jeep, plus the slab you saw as you
   rolled past it. Everything else is field-route.js, unchanged. */
import * as base from './field-route.js?base';
import {SLAB} from './drive-slab.js';
export const loop=[...base.loop,['The slab',SLAB.x,SLAB.z,'Lying too flat','Sixty metres back, off the left-hand rut, there is a slab of rock that is lying too flat.<br><br>Under it, a contractor bag with stones on the neck. In the bag, a gallon water jug, split down one seam a long time ago and dry as paper. Wired to the handle, a strip of survey lath with pencil on it: <b>R.H. 4/04 REPLACE</b>.<br><br>On the back, an arrow pointing north-east, and <b>CAIRN 10 MI</b>.<br><br>Somebody kept water on this road once, for himself. He left himself a note to come back and change it, and nobody came back and changed it.{flyer}<br><br>It is empty, and it is still the best thing that has happened today. A man who does this once does it all over the valley.','Cairn']];
export const {distance,bearing,angleDiff,metres,fieldBlocked,navText,stride,analogue}=base;
export const localStop=(x,z)=>loop.find(p=>base.distance(p,x,z)<3.6);
export function waypointList(stops,inside=false){return inside?base.waypointList(stops,true):[stops[0],loop[3],...loop.slice(0,3),...stops.slice(1)]}
