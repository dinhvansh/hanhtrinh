# Kenny World — Blender production handoff

**Status:** Approved visual direction; implementation and acceptance renders pending. This is an art-only task. Preserve the current playable gameplay, engine, tests, and existing branch work. Do not merge to main.

## Reference pack

The owner approved the latest simplified low-poly concepts. The three generated images are supplied separately in `kenny-art-reference.zip` until copied into this folder:
- `01-world.png` — environment composition, clear paths, stylized village, bridge, river, bright colors.
- `02-kenny.png` — hero turnaround, expressions and animation poses; primary source for Kenny's proportions and outfit.
- `03-modular-assets.png` — modular terrain, props, companion turnaround and simplified geometry.

Use 02 as the canonical character costume (yellow/cream hoodie, dark shorts, brown backpack, yellow/white shoes), because concept sheets vary. Use 03 for simplified geometry, not a mandate to implement every shown object. Use only the stylized references; do not publish original family photos. The reference images are design targets, not runtime textures or rendered evidence.

## Implementation

1. Inspect the existing branch; reuse current working character rigs, assets, gameplay and asset pipeline wherever possible.
2. Build Kenny first in Blender: short black tapered hair, round cheeks, warm smile, chibi silhouette, simplified hair meshes, flat materials. No weapons. Keep idle/walk/run/jump animation.
3. Build Phoenix as a small hovering cream-hooded companion with pink ears, purple cape/orb, friendly face, simple wing shapes. Keep companion behavior.
4. Produce one compact playable hub with a winding path, one cottage, trees, rocks, flowers, a short bridge and stream, and the existing learning station. No extra castle, windmill or map expansion required.
5. Use Blender for asset/scene authoring and GLB export; Three.js for runtime. Reuse appropriately licensed assets, document source/license. No elaborate shaders, hair particles, realistic textures, or heavy postprocessing.
6. Render in Blender and the actual browser, inspect screenshots before moving on. Keep CI single-frame capture and Meshopt support. Do not weaken tests.

## Target budgets (adjust after profiling)
- Kenny 5–10k triangles; Phoenix 2–4k; tree 200–800; house 1–3k.
- Visible triangles <150k, draw calls <100 where practical; shared materials, instancing, textures 512–1024px.
- Aim for 30–60 FPS on mobile; distinguish measured device results from estimates.

## Acceptance
- Rename world-facing labels to Kenny World; Phoenix remains the companion. Keep existing localization.
- Preserve movement, collision, quests, rewards, progress and mobile controls.
- No obvious clipping, broken mesh, missing textures, floating objects or costume inconsistency.
- Actual screenshots: character, Phoenix, environment, gameplay camera, mobile. CI green; playable preview and GLB assets available.
- Work directly on dev/art-slice; commit changes in small coherent units. No planning-only response, feature creep or merge to main.

Start by reading the reference images and current source. Report only changes, renders, measured performance, test/CI results and commit links.
