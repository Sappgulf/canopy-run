# Canopy Run

Canopy Run is a self-contained canvas platformer about Mara sprinting through three pulp-adventure jungle routes. It is intentionally small: one HTML entry point, generated art sheets, data-driven route definitions, and no runtime framework or server dependency.

## Run locally

```sh
python3 -m http.server 5183 --bind 127.0.0.1
```

Open <http://127.0.0.1:5183> in a browser. The game must be served over HTTP so the generated PNG assets load consistently.

## Controls

- `A/D` or `←/→`: run
- `W/↑/Space`: jump
- `↑/↓` near a vine: climb
- `↓` while grounded: slide/roll
- `Tab`: open the paused field map; nearby secrets and used shortcuts are charted there
- `P`: pause
- `M`: mute or enable sound
- `Enter`, `Space` or `R`: start, or go back to the latest checkpoint after a loss
- `N`: start the route over from the pause or result screen
- `1` / `2` / `3`, or tap a card on the title screen: choose a route
- Hold jump longer to jump higher; land on a snake to stomp it
- `F`: fullscreen

You have three hearts. Thorns, snakes, falling fruit and the river cost one each, and every checkpoint fills them back up. Supply crates are solid: stand on them, or slide through one to open it.

Route 3, Temple Depths, is the long one: real river gaps, moving platforms, two bridges that give way and patrolling snakes.

The first two routes include an optional cave cut. Route 1 has the Sunken Shrine Cut, which grants a short Shrine blessing for faster running; Route 2 has the Root-Cut Shortcut, which grants a brief Rootwind damage ward. Press `↓` while standing at a cave mouth; once used, it appears on the `Tab` field map alongside route landmarks.

## Test

Run the deterministic browser smoke test from the repository root:

```sh
./tests/smoke.sh
```

The script starts a temporary loopback server, drives the bundled Playwright client, captures a screenshot and state JSON in `output/web-game/repo-smoke/`, and fails on browser console/page errors. Set `WEB_GAME_CLIENT_PATH` if the bundled client lives somewhere else.

The full manual acceptance matrix is in [`tests/playtest-matrix.md`](tests/playtest-matrix.md). It covers both route wins, checkpoint respawn, bridge collapse, the shortcut, pause/mute, relic gating, and visual inspection.

## Project map

- [`index.html`](index.html): game loop, route data, physics, rendering, audio, and deterministic test hooks.
- [`assets/`](assets/): keyed PNG atlases and generated source sheets.
- [`asset-bible.md`](asset-bible.md): asset manifest, frame maps, use cases, and authoring rules.
- [`progress.md`](progress.md): implementation history and validation notes.
- [`tests/`](tests/): repeatable smoke actions and the guided playtest checklist.

## Deploy

This is a static site. Deploy the repository root as the Vercel project root with no build command and no output directory. The production deployment should include `index.html` and the complete `assets/` folder.
