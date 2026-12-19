# The Signal
*Building Railroad Valley — Nine Litres, 19 December 2026*

We started with a Jeep that wouldn't start.

Not a particularly unusual occurrence in a game, I suppose, except ours was in Railroad Valley, Nevada, and the player had nine litres of water. Not a magic water meter that fills back up when you find a glowing blue thing, either. Nine litres. You had the heat of the Great Basin coming at you, a whole lot of nothing in several directions, and a decision to make about whether to stay with the Jeep or get out into the country.

And then there was the radio.

The original game was largely a thing of words, maps, decisions and arithmetic. We had built a geographic story around a lineman from Ely named Raymond Hollis, or R.H. He had come to Railroad Valley digging for old bottles, found a trench that wasn't on any print, and spent a considerable amount of time out there doing something that becomes more interesting the more you find out about it. He left water in places he used. He kept writing in the logbook of a geocache tucked under a cairn. His daughter Dana kept coming back to the valley after he stopped coming home.

That was the part of the game I wanted to get right. The landscape and all the weirdness might be the things that draw you in, but there is a human being in the middle of the story.

So, being me, I naturally wanted to get a GIS project in there too.

## Getting the desert into the game

The landscape is built on Railroad Valley itself. The elevation comes from USGS 3DEP, the aerial imagery from NAIP, and we have the whole thing in a proper coordinate system with distances in metres. The mountains in the distance aren't just randomly generated mountains. The broad shape of the basin and range country is actually there.

That was a neat milestone. There is something quite different about standing beside a digital Jeep and looking out at a mountain range that exists in the real world. The landscape began to feel less like scenery and more like a place.

Of course, that turned out to be the relatively easy part.

An aerial photograph looks like a photograph from an airplane, not necessarily like a photograph taken by somebody standing on the ground. We needed rocks and gravel and scrub brush and believable tires and shadows. We needed the sun to move through the sky, and the far-off mountains to behave like the far-off mountains do in the desert. We spent quite a bit of time just trying to get a Jeep to look like a Jeep instead of something we had assembled out of a few blocks.

The earlier versions gave us the terrain, vegetation, daylight, night sky, a vehicle, and a way to look around. But we still had a gap between a really interesting landscape viewer and the game we had in our heads.

## Nine litres, for real this time

By Stage 5, we could walk around a location, but in story mode there was a limit: forty-five metres. You traveled between places using a menu. It worked as a way of porting the original story into a 3D world, but it didn't quite deliver that feeling of heading out into the desert and wondering how far you could get.

In Stage 6, called *The Signal*, we took that limit away. Walking is now part of the survival simulation. You can set off on foot, look around, leave the immediate vicinity of the Jeep, and watch your water supplies change. The longer journeys still have timed travel actions because, well, twelve kilometres is twelve kilometres, even in a computer game.

We made the water more physical too. We start out with a canteen and spare containers, and we can drink and refill them. What we carry and what we use have to add up. There are stashes that can be found, and there may be water left in a container after we've taken as much as we can carry.

The water is not incidental to the adventure. It is the reason the things we find matter. Ray's habit of leaving water out there might be the difference between getting to the next part of his story and never getting there at all.

The radio now has a tunable AM band, and 1530 kHz has a sound rather than just a description. The carrier and the gaps are part of the mystery, and we have to spend a little battery and a little time to listen. As the player's Clarity changes, what they perceive changes too.

And somewhere along the way, if we follow the evidence, there is a lid.

## A little way below the playa

We went back to the original written story for this. The aim wasn't to turn our Nevada survival game into somebody else's science-fiction game. It was to make the things we had already imagined into places you could visit.

We now have a first version of a walkable underground corridor, a maintenance bay, a standpipe that works, a desk and a clipboard. The bottle work is there. So is the jacket and the notebook.

The graphics are still very much a work in progress, but the important thing is that we can move between these spaces. The discovery of running water underground feels very different when the journey above ground has been consuming the water you started with.

There are things we want to leave unresolved. Ray's bottle artwork isn't a code to be cracked. It is something a man made with care in a place where, as far as he knew, very few people would ever see it. And the corridor continues north without the game explaining what is at the other end of it.

I like that. Not everything needs an answer.

## Getting the computer to cooperate

The other great adventure, as it turns out, was getting all of this to run.

It is one thing to draw a large desert in a browser. It is another to ask the browser to draw the desert, update the sky, manage the shadows, animate the vegetation, keep track of your water and then respond instantly when you want to read a notebook.

In a live browser test the desert and the Jeep appeared, and the opening story was there, but a subsequent menu click timed out. We had been doing quite a lot of graphics work behind a dialog where the player was trying to read. So in Stage 6.1 we made a performance pass: a more modest starting resolution, less unnecessary rendering, and a pause in the 3D drawing while the story dialogs are open.

We also used the computer for something that it is quite good at: running the survival rules over and over again. At this checkpoint, seventeen regression tests passed, and we ran three thousand simulated trips across the three knowledge states and two strategies. Something interesting emerged. Staying with the Jeep when nobody knows where you are led to no rescues in that set of trials. When somebody was expected to search soon, staying worked most of the time.

Following the cairn-and-water route gave the nobody-knows player a much better chance, although not as good as the outcome we originally wanted from the complete game. There is work to do there. The current 3D route network is smaller than the original one, so we have to rebuild the full comparison before drawing too many conclusions from the numbers.

The tests are a good start, but they aren't a substitute for actually going into the game, walking around on an iPad, and seeing how it feels. We saw the earlier live Stage 6 opening render; the Stage 6.1 update is now published, but the full device playtests remain ahead of us.

## Where we leave it

At this point, the little landscape experiment has become something closer to an actual game. The Jeep is there, the desert is there, the water is real within the rules of the simulation, and if you spend enough time in the valley you can begin to discover what Ray left behind.

There is a great deal we still want to do. Better graphics, better sounds, a full set of routes, more physical interactions, a much more convincing underground space, maybe a maintenance robot with its own reason for being there. We may need more computing power and a more sophisticated asset pipeline. But we don't need to throw away everything we've built to get there, and we don't need to do it all in the next session.

For now we have stopped at Stage 6.1. The previous version is preserved, the new one has its own entry point, and the source, development notes and tests are on GitHub. The next step is to go back into Railroad Valley and play the thing.

Nine litres. A Jeep that won't start. A strange sound at 1530 on the AM dial.

Let's see where we go.

---

[Play Railroad Valley — Nine Litres: The Signal](https://brooksgroves.com/games/railroad-valley-3d/signal.html?v=6.1) · [Development notes and roadmap](DEVELOPMENT-NOTES.md) · [On the blog](https://brooksgroves.com/blog/railroad-valley-signal-post.html)
