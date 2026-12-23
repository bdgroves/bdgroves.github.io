/* The Drive In: every line of it. Kept apart from the code so it can be read. */
const back={
 country:'Nine litres of water in the back. Plenty, for a day.',
 wrench:'Eight litres of water, and every tool you own.',
 careful:'Fifteen litres of water, a signal mirror, and the feeling you forgot something.'
};
const road=kit=>[
 [-2915,'The pavement ended forty minutes ago.'],
 [-2700,back[kit]],
 [-2500,'The radio gets one station out here, and it is leaving.'],
 [-2262,'A cattle guard, and no cattle.'],
 [-1990,'You stop when you feel like it. That is the whole point of out here.'],
 [-1735,'Horses. They watch you the whole way past.'],
 [-1470,'Washboard. Everything you packed introduces itself.'],
 [-1170,'A dust devil keeps you company for a while, and then loses interest.'],
 [-840,'You have not seen another car since before breakfast.']
];
export const CAPTIONS={country:road('country'),wrench:road('wrench'),careful:road('careful')};
/* Each breakdown gives itself away, if you are paying attention. What you
   notice here is what you find when you check the Jeep later. */
export const SIGNS={
 belt:{a:[-600,'There is a squeal coming from the front. You turn the radio up.']},
 fuel:{a:[-670,'It stumbles once, the way you do on a stair that is not there.'],b:[-430,'And again.']},
 hose:{a:[-540,'Something smells sweet.'],b:[-330,'The needle is a lot further over than it was.']},
 spark:{a:[-560,'The top of the wheel is too hot to hold.']},
 tyre:{a:[-560,'The top of the wheel is too hot to hold.']}
};
export const LAST={
 belt:'A slap under the hood, and every light on the dash at once.',
 fuel:'It coughs, and then it is not running.',
 hose:'White steam. You turn it off yourself, before it can get any worse.',
 spark:'One second there is an engine. The next second there is wind.',
 tyre:'The spare. You feel it go through the seat.'
};
export const cardFor=()=>'The Jeep stopped at 14:30.';
export const ARRIVE={
 belt:'You had been ignoring that squeal for twenty miles.',
 fuel:'It cranks. It wants to. Then it does not.',
 hose:'It ticks as it cools. There is green all down the front of the block.',
 spark:'No smoke, no smell, no noise. It simply stopped being an engine.',
 tyre:'Two flats and one spare. The arithmetic is not complicated.'
};
