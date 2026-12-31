# Whitby in 3D

A live 3D view of Whitby, on the Yorkshire coast of England, with a tide slider, a ten-part story, eight town secrets and a walk along the strip. No build step. Live at https://brooksgroves.com/whitby/ and inside the story, `/blog/whitby-causeway-post.html`.

- `whitby.js`: everything that moves. The words are in `STORY` and `SECRETS`.
- `town.json`: buildings, tide, strip and lamps. `ground.png` holds heights as red*256+green, /50, minus 50 m. It's data: never convert or compress it.
- `photo-*.webp`, `strip.webp`, `eastside.webp`: Environment Agency aerial photograph, September 2012.
- "Tide right now" reads the Environment Agency's gauge E71039 from the visitor's browser.

Built from Environment Agency survey data (Open Government Licence v3.0) and OpenStreetMap: keep both credits. The bake scripts and notes are private, in `brooks-memoir/docs/whitby/`.
