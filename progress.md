Original prompt: Keep working on the game: build a simple, fun, original 2D jungle adventure platformer with a classic pulp-adventure feel, using reusable art and a small production scope.

## Current slice

- Building a self-contained canvas game called Canopy Run.
- Target loop: run, jump, climb, cross moving logs, collect trail markers, reach the temple gate.
- Visual direction: bold, low-detail shapes with warm jungle colors and practical pulp-adventure props.
- Added a self-contained playable build at `index.html`.
- Added `window.render_game_to_text` and deterministic `window.advanceTime(ms)` hooks for repeatable browser checks.
- Generated a reusable ImageGen asset pack under `assets/` covering the player, backdrop, terrain, hazards, collectibles, traversal props, temple gate, and foliage set dressing.
- Added transparent generated sheets for a grounded bridge kit, six-pose running cycle, four-frame snake animation, and relic fragments.
- Wired the generated canyon backdrop and temple gate into the current renderer with vector fallbacks, leaving the collision and state systems unchanged.
- Swapped the generated player, terrain, hazards, marker, vine, moving-log, and foliage atlas regions into gameplay with vector fallbacks.
- Added data-driven Route 2 (River of Roots), bridge collision surfaces with stone/root anchors, three relic-gated temple objectives per route, checkpoint respawns, motion particles, animated snakes, and a stronger running visual.
- Added pause and mute controls plus procedural WebAudio cues for jumps, landings, pickups, hazards, checkpoints, locks, and wins.
- Added end-of-run results with timer/death/relic summaries and per-route localStorage best times.
- Generated and keyed a normalized Mara movement strip for slide/roll readability, plus six-panel jungle event and four-panel secret cave kits.
- Added deterministic slide/roll physics with a shorter collision body, explicit climb-vs-jump input priority, optional Root-Cut Shortcut routing, and a living ambient layer of monkeys, birds, fireflies, and leaf swirls.
- Added a keyed Route 2 rope-bridge collapse event: wobble warning, camera/particle/audio feedback, broken bridge art, and matching collision removal.
- Added `README.md`, `asset-bible.md`, `package.json`, and a repeatable `tests/smoke.sh`/playtest matrix for the static build.
- Activated the reserved event-kit coconut and falling-branch frames as data-driven reactive hazards with warning, falling, and landed phases; falling objects are telegraph-only and landed objects become collidable.
- Added local speed medals and best-run ghost trails per route; ghost samples are only saved for zero-death runs so checkpoint respawns never create misleading teleports.
- Added interactive supply caches using the existing crate crop: early tutorial cache plus late pressure cache on each route, slide-only break collision, grounded contact shadow, reward counter, audio/notice cue, and checkpoint-safe solved state.
- Added a shared encounter-pocket layering contract: route foliage now declares `groundY` plus back/front depth, front rock pockets are rendered before interactive actors, and bridge/cave/foliage all receive support-surface shadows. Spaced the Route 1 tutorial cache/thorn pair to preserve a fair slide → recover → jump rhythm.
- Added route landmarks and a paused field map: data-driven grounded signs at route transitions, persistent proximity/set-piece secret discoveries, `Tab` map overlay with normalized Mara/landmark/secret positions, and text-state reporting for route navigation.
- Added Route 1's optional Sunken Shrine Cut: a raised-bank cave entrance, reusable shortcut trigger/exit, Shrine Cut landmark, persistent map secret, and a shared `shortcut.secretId` contract with Route 2.
- Added route-specific shortcut rewards: the Sunken Shrine Cut grants a six-second haste blessing that raises run speed, while Root-Cut grants a four-second damage ward; both show HUD/aura feedback and expose deterministic timer state.

## Next polish candidates

- Tune medal thresholds against more real playtest runs once route timings settle.
- Add optional route-branch props using the same `groundY`/`layer` contract instead of bespoke draw-order code.
- Add a third optional branch only after the current haste/ward reward contract has another authored cave or temple payoff to support.

## Validation notes

- Title screen renders with a clear Enter prompt and the game starts from Enter or canvas click.
- Running advances the player and camera without the live animation loop racing deterministic test steps.
- Jumping clears the first thorn bed and collects the elevated marker.
- Climbing the first vine reports `climbing: true` and lifts the player above the thorn bed.
- Hazard collision enters the lose state; Enter restarts at the beginning with score reset.
- No new console errors were reported by the Playwright client in the checked scenarios.
- After the asset integration, the smoke test still reaches play mode, moves, jumps, collects a marker, and reports the same state fields.
- The atlas gameplay smoke test shows the generated art in motion with no console errors; the climb scenario still reports `climbing: true` and the restart scenario still resets state.
- The first long route attempt exposed a playability issue at the opening gap: jump timing was too exact, and Space silently restarted after a loss. Added a 120ms jump buffer, a slightly stronger jump arc, and Enter/R-only restart semantics.
- A deterministic full-route playtest now reaches the temple gate with `mode: "win"`, `deaths: 0`, and no console errors; the final state reports the same completion message rendered by the end screen.
- Added a translucent HUD backing panel for the route progress copy so it stays readable over the generated backdrop.
- Final verification on a fresh loopback server passed the title/start, movement/jump, lose-with-Space, Enter restart, climbing, and temple-gate win scenarios with no console errors.
- Grounded every bridge collision plane to its support banks after the first visual/physics pass revealed a mismatch.
- Guided Route 1 completion passed with `mode: "win"`, `relics: 3/3`, checkpoint progression through Temple Approach, best-time persistence, and no console errors.
- Guided Route 2 completion passed with `mode: "win"`, `relics: 3/3`, its own 24.3 second best time, and no console errors.
- Checkpoint assertion passed: after a deliberate death past Stone Ledges, `R` respawned at the Stone Ledges spawn with the death count preserved.
- Clean final smoke on a fresh loopback server loaded all generated sheets, rendered the new bridge/relic art, and reported no browser errors.
- Repository smoke passed after the slide/event/doc pass; its screenshot shows the running silhouette, grounded bridge anchors, HUD, and generated terrain with no browser errors.
- Guided Route 1 acceptance passed after the new movement layer with `mode: "win"`, `relics: 3/3`, and no browser errors.
- Guided Route 2 acceptance passed with `mode: "win"`, `relics: 3/3`, and the bridge event reaching both `triggered: true` and `collapsed: true`; captured screenshots show the warning and collapsed scene.
- Shortcut acceptance passed from the lower bank after the climb-control fix: `shortcut.used: true`, safe exit at x=1128, checkpoint progression, and no game errors.
- Reactive hazard acceptance passed: both routes reached coconut/branch `landed` states and still won with 3/3 relics and no browser errors; warning/falling/landed phases are exposed through `render_game_to_text`.
- Replay acceptance passed: a legacy best record normalized to a gold medal, activated a three-sample ghost, rendered the HUD pace label, and produced no browser errors.
- Supply-cache acceptance passed on both routes: Route 1 broke its early cache during a grounded slide; Route 2 completed jump → ledge landing → slide into its corrected landing-pocket cache. Both incremented `supplies` from `0/2` to `1/2`, cleared the lane in screenshots, and produced no browser errors.
- Encounter-pocket acceptance passed: the smoke screenshot shows the Route 1 bridge → bank → front-rock seam with the marker still readable; `setDressingVisible` reports both back and front layers and the browser reported no errors.
- Focused depth pass passed: Route 1 reached the bridge-rock seam in play after slide → jump, and Route 2 reached the raised cave pocket with the cave, torch, sign, ledge, and bridge layers readable; both browser checks reported no errors.
- Landmark/map acceptance passed: Route 1 charted its early cache, `Tab` froze deterministic time, and the field map screenshot showed Mara, three landmarks, one charted secret, and one unknown lead with no browser errors. Route 2 map boot passed with its crossing, Root-Cut, and Broken Bridge landmarks plus two unknown secret leads; the Root-Cut sign and cave pocket remained readable in the gameplay screenshot.
- Optional branch acceptance passed through a deterministic Route 1 fixture: the Sunken Shrine cave/torch rendered on a supported pocket, `Down` set `shortcut.used: true`, the exit landed safely, the linked secret became charted, and the paused map showed the Shrine Cut diamond with no browser errors. The live route smoke also reports the new Route 1 shortcut and three-secret map schema.
- Shortcut reward acceptance passed through deterministic Route 1 and Route 2 fixtures: Shrine blessing raised checked run velocity, its timer froze in the field map and expired cleanly, Rootwind grace blocked an overlapping thorn, and the same thorn became lethal after expiry; screenshots showed the map chart, reward HUD, and player aura with no browser errors.
- Gave runs three hearts with knockback and checkpoint refills, made supply crates solid, added first-time prompts over obstacles, and redrew the title, HUD and result screens with larger type. Checked by driving the deterministic hooks through both routes to a win.
