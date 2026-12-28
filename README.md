# Canopy Run

A moonlit platformer for the browser. You run a black jaguar with glowing markings through nine jungle trails: run, jump, slide, swing, kick off walls, bounce on caps and outrun a stone idol. Sun shards teach her new moves, hidden moon pearls make her tougher, and the night hunt lays out a new trail every day.

Play it at [austinmadeit.com/demos/canopy-run](https://austinmadeit.com/demos/canopy-run/).

## Play

| | Keys | Touch | Game pad |
| --- | --- | --- | --- |
| Run | Arrows or A and D | Left and right buttons | Stick or cross |
| Jump, hold to go higher | Space, Up, W, Z or K | Jump | A or Y |
| Slide | Down, S, X or Shift | Slide | B, Down or a right shoulder button |
| Pause, start again, mute, full screen | Esc or P, R, M, F | Pause button | Start |

Glowing markings mean one hit is still free. A sun stone gives them back. Each trail hides three sun shards, and twelve of them open the last trail. Best runs come back as a ghost to race.

## How it is made

No engine, no build step and no libraries in the game. `index.html` loads the modules in `src/`.

- `src/sim.js` holds the rules at 120 steps a second. It has no clock and no chance in it, so the same buttons always give the same run.
- `src/trails.js` lays out the trails with the small kit in `src/build.js`. `src/stretches.js` holds pieces of trail that fit together in any order; the trails use them, and `src/hunt.js` strings them together from the date.
- `src/growth.js` lists her moves and coats and what each one costs.
- `src/view.js`, `src/scene.js` and `src/cat.js` draw the picture on a 2D canvas.
- `src/sound.js` makes the music and every sound from oscillators and noise.
- `art/` makes the pictures: a small sculptor (`sdf.mjs`) for the jaguar and the creatures, and a lit painter (`lit.mjs`) for the jungle. The results are the sheets in `assets/`.

All art, music and sound were made for this game. There are no outside assets or fonts.

## Work on it

Serve the folder with any static server, for example `python3 -m http.server`, and open `index.html`.

The tools need Node 22 and `@napi-rs/canvas`:

```sh
npm test                      # every trail can be finished, and every shard reached
node art/make-jaguar.mjs      # sculpt the jaguar again (also: creatures, world, backdrop)
python3 art/soften.py         # after world: ragged fern tips (needs Pillow)
node art/tables.mjs           # then collect the sheet layouts for the game
node tools/shot.mjs 2 3,8,14  # pictures from trail 2 at 3, 8 and 14 seconds
node tools/site.mjs ../austinmadeit-site/public/demos/canopy-run
```

The first Canopy Run, with Mara the explorer, is kept on the branch `mara-original`.
