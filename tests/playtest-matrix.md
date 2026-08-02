# Playtest matrix

The smoke script covers the fast regression path. These guided checks cover the game’s meaningful state changes and should be repeated after route or asset changes.

| Check | Route | Expected evidence |
| --- | --- | --- |
| Title/start | 1 and 2 | Enter starts the selected route; title shows route names and slide verb. |
| Grounded run | 1 | Mara uses the six-frame run strip; camera follows without jitter. |
| Slide/roll | 1 | Down on a bank sets `player.sliding: true`, uses the movement strip, and returns to the 48px body. |
| Jump buffer/coyote | 1 | A jump pressed just before a bank edge still clears the first gap. |
| Climb | 1 and 2 | Up/down at a vine reports `climbing: true`; jumping away returns to normal movement. |
| Living hazards | 1 and 2 | Snakes animate through four frames; thorn beds pulse without changing collision size. |
| Supply caches | 1 and 2 | Reach an early cache, press Down while grounded, verify `player.sliding: true`, `supplies` increments, the cache becomes `broken: true`, and the lane clears visually. |
| Encounter-pocket layering | 1 and 2 | Inspect bridge/cave/foliage screenshots; front props sit on `groundY` seams, contact shadows are visible, and markers/hazards/player remain readable above the dressing. |
| Route landmarks + field map | 1 and 2 | Read a grounded sign in play, press `Tab`, verify time freezes, landmarks are normalized on the route line, unknown secrets show `?`, and a discovered cache/shortcut becomes a charted `◆`. |
| Reactive hazards | 1 and 2 | Coconut/branch cycles through dormant → warning → falling → landed; warning is readable and only the landed object collides. |
| Replay medals + ghost | 1 and 2 | A finished run reports a time medal; a clean best run stores a translucent ghost trail that appears on the next attempt. |
| Ambient life | 1 and 2 | Monkey, birds, fireflies, and leaf swirl render in their authored route locations. |
| Optional cave cuts | 1 and 2 | Reach the Shrine Cut or Root-Cut mouth, press Down, and verify `shortcut.used: true`, a grounded exit, cave reveal, particles, and the linked map secret. |
| Shortcut rewards | 1 and 2 | Shrine Cut reports an active `haste` reward and raises run speed; Root-Cut reports active `grace`, survives an overlapping hazard, then returns to lethal collision after the timer expires. |
| Bridge set piece | 2 | Cross x≈1575; verify wobble notice, `bridgeEvents[0].triggered`, then broken art and `collapsed: true`. |
| Checkpoint respawn | 1 and 2 | Die after a checkpoint, press R, and verify spawn name/index and death count. |
| Relic gate | 1 and 2 | Reaching the temple early shows the locked message; 3/3 relics allows the win state. |
| Pause/mute | 1 | P freezes deterministic time; M updates the HUD and suppresses procedural cues. |
| End flow | 1 and 2 | Win screen shows timer/deaths/best; Enter restarts and 1/2 selects a route. |

Always inspect a screenshot for bridge bank alignment, cave layering, player silhouette, and HUD legibility. Use `window.render_game_to_text()` for state assertions and `window.advanceTime(ms)` for deterministic timing.
