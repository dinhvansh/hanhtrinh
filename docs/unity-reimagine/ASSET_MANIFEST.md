# Asset production manifest
Status below is based on known repo paths, not binary geometry/rig inspection. Check actual files and licenses before import.
## Reuse (existing)
- v2/storybook/kenny-meshy-web.glb, kenny-soft-smile-meshy-web.glb (choose best official variant), phoenix-meshy-web.glb.
- v2/art-slice/models/: bush, chimney, door, explorer, fence, fern, flowers, grass, pine, rock, roof, tree-a, tree-b, wall, window (GLB). Do not substitute explorer for Kenny.
- v2/assets/models/: cottage-lavender.gltf, phoenix-companion.gltf, rock-moss.gltf, tree-meadow.gltf (older alternatives; prefer newest character models). Recolor cottage roof to honey yellow if needed.
- v2/assets/ui/kenny-v1/ and docs/kenny-art/ references.
- v2/storybook/Millstream.glb and source .blend: inspect for useful environment components.
## New meshes/prefabs — proposed, NOT yet produced
| ID | Asset | Approx size m | Triangle target | Notes |
|---|---|---|---|---|
| SCI-P01 | Canopy kiosk | 3x2x2.6 | 1500–3500 | Modular wood posts, honey cloth; reuse table |
| SCI-P02 | Prism + pedestal | 0.6x0.6x1.1 | 200–600 | Transparent triangular prism separate mesh; pivot at prism center |
| SCI-P03 | White-light projector stand | 0.5x0.5x1.2 | 400–1200 | Adjustable barrel pivot |
| SCI-P04 | Screen/observation board | 1.2x0.2x1.6 | 200–700 | Blank screen; dynamic visuals |
| SCI-P05 | Experiment table | 1.5x0.7x0.85 | 300–900 | Reusable across lessons |
| SCI-P06 | Leaf + dew drop | 0.5x0.4x0.45 | 200–800 | Separate leaf and droplet |
| SCI-P07 | Droplet viewer | 0.7x0.6x1.2 | 500–1400 | Wood/brass frame, transparent lens |
| SCI-P08 | Optional hanging exhibit | 1.8x0.6x2 | 500–1500 | Decorative, defer if unnecessary |
| SCI-P09 | Sluice gate + lever | 1.5x0.4x1.2 | 400–1000 | Separate movable gate and lever |
| SCI-P10 | Sprayer + stand | 0.6x0.6x0.9 | 400–1000 | Separate nozzle pivot |
| ENV-P01 | Bridge | 3x1.5x0.8 | 500–1800 | Reuse if Millstream has suitable bridge |
| ENV-P02 | Lamp/signpost | 0.5x0.5x2 | 200–700 | Reuse wood geometry if possible |
| ENV-P03 | Windmill | 2x2x4 | 1000–3000 | Optional scenery; separate sails |
Targets are starting budgets, not measured geometry. Scale against imported Kenny. New mesh deliverable GLB/FBX and source if available, Y-up/unit meters for glTF, clean normals, origin at ground except moving components, sensible names, UVs, shared material palette. Use 512–1024 textures only where needed. Transparent optics use appropriate URP materials. Verify licenses.
## No external model required
Terrain/path: Unity mesh/terrain; stream/puddle/waterfall: simple mesh/material/particles; white beam/spectrum: lines or meshes; ray diagram: procedural UI; mist and rainbow: lightweight shader/VFX, observer-dependent; interaction marker and journal: UI. No fake magic beam from water into prism.
## Definition of done
Model actually exists, imports without missing textures, scale and pivot checked, visual screenshot reviewed, license/provenance recorded, triangle count measured. A concept sheet or image is not a 3D asset.
