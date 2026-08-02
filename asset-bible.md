# Canopy Run Asset Bible

This document is the source of truth for the current art pack. Runtime asset keys refer to `assetSources` in [`index.html`](index.html). Every keyed sheet has a vector fallback in the renderer, but the generated PNG is the intended presentation.

## Visual rules

- **Palette:** moss greens, river teal, warm stone, ochre relic metal, and sunset gold.
- **Readability:** the player is warm rust/orange against cool greens; hazards are red-brown; collectibles are gold.
- **Grounding:** any traversal prop that reads as a bridge or ledge needs a visible anchor, bank, or support plane in the route data.
- **Motion:** animated sheets use deterministic frame selection from `state.time`; no random animation is used in gameplay or tests.
- **Transparency:** `*-green.png` files are source/green-screen references. Runtime files are keyed RGBA PNGs unless noted as a photographic backdrop.

## Runtime manifest

| Runtime key | File | Dimensions | Frames/regions | Use case and consumer |
| --- | --- | ---: | --- | --- |
| `backdrop` | `assets/canopy-backdrop.png` | 1672×941 RGB | Full image | Parallax-ready painted jungle valley background; `drawBackground`. |
| `playerSheet` | `assets/mara-sprite-sheet.png` | 1254×1254 RGBA | Atlas regions: idle, step, jump, climb | Fallback/idle, airborne, and climbing Mara poses; `drawPlayer`. |
| `runSheet` | `assets/mara-run-cycle.png` | 1983×793 RGBA | 6 horizontal frames; vertical crop 14–86% | Main grounded running silhouette; `drawPlayer` when horizontal speed exceeds 40. |
| `movementSheet` | `assets/mara-movement-cycle.png` | 384×96 RGBA | 4 normalized frames: stand, slide, roll, rise/run | Slide/roll visual; frames 1–2 are selected from `drawPlayer` while the 32px collision body is active. |
| `terrainKit` | `assets/terrain-kit.png` | 1254×1254 RGBA | Ground tile and stone ledge crops | Repeating banks and ledges; `drawPlatform`. |
| `hazardSheet` | `assets/hazards-collectibles.png` | 1254×1254 RGBA | Thorns, static snake fallback, marker, supply crate | Thorn beds, trail markers, and slideable supply caches; `drawHazard`, `drawMarker`. The crate crop is grounded to a bank surface and breaks only while Mara's shortened slide body overlaps it. |
| `snakeSheet` | `assets/snake-animation.png` | 2172×724 RGBA | 4 horizontal frames; vertical crop 13–83% | Living snake hazard with a breathing/slither cycle; `drawHazard`. |
| `relicSheet` | `assets/relic-fragments.png` | 1983×793 RGBA | 4 horizontal frames; vertical crop 12–86% | Rotating relic fragments; `drawRelic`. |
| `traversalProps` | `assets/traversal-props.png` | 1254×1254 RGBA | Vine and log crops | Climbables and moving-log platforms; `drawClimbable`, `drawMovingPlatform`. |
| `bridgeKit` | `assets/bridge-structure-kit.png` | 1254×1254 RGBA | Span, left anchor, right anchor, broken span | Grounded bridge set piece; `drawBridgeStructure`. Bridge collision surfaces use the same `eventKey` as the visual event. |
| `foliageSet` | `assets/foliage-set-dressing.png` | 1254×1254 RGBA | 4 foliage crops | Route-specific back/front dressing; `drawFoliage(layer)` uses `groundY` plus a contact shadow to seat each prop on its bank. |
| `templeGate` | `assets/temple-gate.png` | 1254×1254 RGBA | Full image | End gate prop; `drawGoal`. |
| `eventKit` | `assets/jungle-event-kit.png` | 2146×733 RGBA | 6 horizontal panels | Ambient life and motion layer; `drawAmbientEvents`. |
| `caveKit` | `assets/secret-cave-kit.png` | 1983×793 RGBA | 4 horizontal panels | Secret cave entrances, torches, shortcut signs, and map/relic reveals on both optional route cuts; `drawShortcut`. |

## Event and frame map

### `eventKit`

| Frame | Meaning | Current placement |
| ---: | --- | --- |
| 0 | Curious monkey | One per route near a readable foreground perch. |
| 1 | Bird flock | High, distant movement layer. |
| 2 | Coconut/fruit prop | Reactive falling hazard on both routes; warning cue, fall, then landed obstacle. |
| 3 | Firefly cluster | Low-contrast evening sparkle; alpha pulses with `state.time`. |
| 4 | Falling branch | Reactive falling hazard on both routes; warning cue, fall, then landed obstacle. |
| 5 | Leaf swirl | Route ambience in open air pockets. |

### `caveKit`

| Frame | Meaning | Current placement |
| ---: | --- | --- |
| 0 | Mossy cave mouth | Route 2 ledge at the Root-Cut Shortcut entrance. |
| 1 | Ancient torch | Paired to the cave mouth to make the entrance readable. |
| 2 | Root-cut direction sign | Points toward the safe shortcut exit. |
| 3 | Map fragments/glyph | Appears at the exit after the shortcut has been used. |

### Interactive supply caches

The fourth `hazards-collectibles` panel is the runtime `supplyCrate` crop. Route data places its collision box at `y = groundY - 46`, while the renderer adds a small contact shadow and transparent padding around the crop. Each route has an early tutorial cache and a later pressure cache. Sliding through a cache marks it broken, increments the route cache count, emits a notice/audio cue, and keeps the solved state through checkpoint respawn.

### `bridgeKit`

The span is drawn between two anchor crops. Route data supplies `groundY`, so anchors sit on the neighboring bank height instead of floating. Route 2’s `old-rope-bridge` event adds a wobble phase, then swaps to the broken crop and removes the matching collision platform after the collapse delay.

### Encounter-pocket layering

Route foliage entries carry `groundY` and `layer: 'back' | 'front'`. Back props render before terrain; front props render after terrain/bridges but before markers, hazards, and Mara, so they add depth without hiding gameplay-critical silhouettes. Bridge anchors, cave mouths, caches, and foliage all use the same contact-shadow convention at their support surface. The first Route 1 bridge demonstrates the intended seam: bridge deck → bank start → front rock pocket → ledge/marker.

### Landmarks and the field map

Route data carries non-collidable `landmarks` with `x`, `groundY`, `layer`, a short label, and a directional hint. `drawLandmarks` renders the sign between front dressing and interactive actors, keeping it seated on the same support surface while preserving hazard/player readability. `secrets` use the same world coordinates, discover by proximity or by completing their linked set piece, and persist through `localStorage` under `canopy-run-secrets-v1`. `Tab` opens the paused `drawMapOverlay`, which normalizes landmark, secret, and Mara positions against each route's `worldWidth`. Route 1's Sunken Shrine Cut and Route 2's Root-Cut Shortcut both use the same `shortcut.secretId` contract: the cave mouth is supported by an existing raised platform, the trigger reaches that platform's top, and the exit lands on the next grounded bank. Optional cuts can also declare a `shortcut.reward` with a type, label, duration, and type-specific tuning: Route 1's `haste` reward raises the movement target, while Route 2's `grace` reward temporarily bypasses hazard damage. `render_game_to_text` exposes `landmarksVisible`, the `secrets` map state, and `shortcutReward` for acceptance checks.

### Shortcut rewards

| Route | Reward data | Gameplay use case |
| --- | --- | --- |
| 1 · Sunken Shrine Cut | `type: 'haste'`, `duration: 6`, `multiplier: 1.18` | Converts the optional detour into a momentum burst for the root-garden run. |
| 2 · Root-Cut Shortcut | `type: 'grace'`, `duration: 4` | Lets the player cross the thorn pocket safely, then restores normal hazard danger. |

## Source and processing inventory

| File group | Role |
| --- | --- |
| `mara-run-cycle-green.png` | Green-screen/source reference for the six-frame run cycle. |
| `mara-sprite-sheet-green.png` | Green-screen/source reference for the player atlas. |
| `terrain-kit-green.png` | Green-screen/source reference for terrain crops. |
| `hazards-collectibles-green.png` | Green-screen/source reference for hazards and markers. |
| `traversal-props-green.png` | Green-screen/source reference for vines/logs. |
| `foliage-set-dressing-green.png` | Green-screen/source reference for foliage crops. |
| `bridge-structure-kit-green.png` | Green-screen/source reference for bridge crops. |
| `snake-animation-green.png` | Green-screen/source reference for the snake strip. |
| `relic-fragments-green.png` | Green-screen/source reference for relic animation. |
| `temple-gate-green.png` | Green-screen/source reference for the temple gate. |
| `jungle-event-kit-source.png` | Raw six-panel generated event strip before neutral checkerboard keying. |
| `secret-cave-kit-source.png` | Raw four-panel generated cave strip before neutral checkerboard keying. |

The normalized Mara movement strip was created by extracting a current Mara idle pose, generating a four-panel movement edit canvas, keying the neutral checkerboard, and normalizing each panel to a shared 96×96 frame. Event and cave strips retain their generated panel layout and are keyed against the neutral background color.

## Authoring checklist

When adding an asset or route prop:

1. Keep the original generated/source file beside the keyed runtime file.
2. Record dimensions, frame count, crop percentages, and the runtime consumer here.
3. Add the asset key to `assetSources` and a frame/region config before using it in a route.
4. Give any interactive prop a data key so visual state, collision state, and `render_game_to_text` can agree.
5. Give route signs and discoverables `groundY`/`layer` or a world coordinate plus a clear reveal condition; do not hide route logic inside drawing code.
6. Add a deterministic test state and inspect at least one screenshot; a loaded asset is not enough if its bank, collision, or layer is wrong.
