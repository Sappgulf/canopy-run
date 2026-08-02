# Canopy Run asset pack

These assets were generated with the built-in ImageGen workflow for the original Canopy Run world: a compact, warm pulp-adventure jungle platformer. The final PNGs are the transparent-ready files; the matching `*-green.png` files preserve the flat chroma-key source for future re-keying or cropping.

## Files

- `mara-sprite-sheet.png` — four equal-width panels: idle, running, jumping, climbing. The climbing panel includes its vine as part of the pose for a readable reference frame.
- `canopy-backdrop.png` — wide atmospheric jungle canyon background with a distant waterfall, designed as a reusable parallax layer.
- `terrain-kit.png` — four equal-width panels: mossy dirt block, chipped stone ledge, lashed wood bridge, rooted jungle bank.
- `hazards-collectibles.png` — four equal-width panels: thorn patch, patterned snake, brass trail marker, expedition supply crate.
- `traversal-props.png` — two equal-width panels: climbable vine and suspended moving-log platform.
- `temple-gate.png` — isolated temple gate goal landmark.
- `foliage-set-dressing.png` — four equal-width panels: broad foreground leaves, palm sapling, mossy rock cluster, hanging vine curtain.

## Integration notes

- Treat every sheet as an atlas with equal-width panels; keep each panel's transparent padding when adding source rectangles.
- The current canvas build still uses its lightweight vector renderer. These assets are staged for the next art pass so gameplay and collision geometry can remain unchanged while visuals are swapped independently.
- Keep the existing green-background sources when making new crops; run the installed chroma-key removal helper again after any crop or resize that introduces a new edge.
