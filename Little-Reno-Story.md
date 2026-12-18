# Little Reno

By Brooks Groves · December 18, 2026

Fourteen seconds into the first cut of Little Reno, a hot-air balloon photobombed Mackay Mines. So we moved it 56 meters east.

I sent my robot a link to Jatin Gupta’s [Little Peninsula](https://x.com/Jat1nn/status/2134046865574469912), a tiny Stanford and Palo Alto with a working train. Could we do one for the University of Nevada, Reno? I may also have asked if we could make ours better than Stanford’s.

I got my degree in molecular biology at Nevada. These days I make maps for a living. That explains the little detour at stop six. Just when you’d expect the tour to head north toward the stadium, we double back to [Fleischmann Agriculture](https://www.unr.edu/building-directory/max-c-fleischmann-college-of-agriculture-building). That’s where you’ll find the biology department.

We planted 18 elms down each side of the Quad, turned on the lights at Mackay Stadium and put four swans on Manzanita Lake.

The GIS guy in me can tell you it takes one of our swans two minutes and 47 seconds to make a lap. The biology major wants to know if anyone’s timed a real one.

You can search the map for 102 places. If you went to Nevada, which one would you look for first? And what happened there?

Go Pack!

## Notes for the GIS crowd

### Fourteen seconds in

We moved both ends of the balloon’s flight path 56 meters east. The camera, the building and even the little bronze John Mackay stayed put.

### The map

We took building footprints, streets, paths and the Manzanita Lake shoreline from OpenStreetMap. We converted the coordinates to meters on a local grid centered at 39.540° N, 119.815° W. To keep the island dry, we cut a hole in the lake polygon.

### The model

We built the scene in Python on a level surface. We estimated heights and modeled details like the columns at Mackay Mines by hand. Nevada Blue (#143460) and Nevada Silver (#D8E1E9) carry through to the titles.

### The motion

Cars follow street lines. Each swan follows a 113.8-meter loop at 0.68 meters per second. That works out to 167 seconds a lap. WebGL 2 runs the browser map. For the film, we used ModernGL to render eight four-second shots, softened the edges for a miniature look and added an original score.

### Take a look around

Search for “biology” to find stop six. Jump to Mackay Stadium and press D for game night. Press L to hide the labels or Home to head back to the Quad.

---

### Publishing note

The Alumni edition leaves off the Wolf logo. Keep the Wolf edition as a preview until you have [university approval](https://www.unr.edu/marketing-communications/brand/visual-identity/spirit-marks) to use the mark.

An independent alumni project. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). University references include the [building directory](https://www.unr.edu/building-directory), the [arboretum](https://www.unr.edu/arboretum) and the [Nevada color system](https://www.unr.edu/marketing-communications/brand/visual-identity/color-system).
