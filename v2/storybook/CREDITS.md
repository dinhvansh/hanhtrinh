# Millstream Hollow

Millstream.blend is the editable Blender 4.3 scene. Millstream.glb is its runtime export. The meadow, stream, flower beds, mountain silhouettes, set dressing, camera and lighting were authored for Phoenix World.

The mill, cottages, stone bridge, well, farm props, lily pads and clouds are from Kay Lousberg’s [KayKit Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0/tree/84fa4e91af6a88989be7c99e0891cede11f2ca38), CC0. Trees, shrubs, ferns and boulders use Quaternius Stylized Nature MegaKit Standard, CC0. The trees have local foliage colour variations. Source revision and license for the nature kit are in ../art-slice/sources.json and ../art-slice/models/nature-license.txt.

Fern Scout and Lantern Phoenix are original Phoenix World characters. Travellers.blend contains both models and the packed, hand-drawn facial expression atlases. Travellers.glb contains the runtime actors and their animation pivots.

Kenny-and-Phoenix.blend and its GLB preserve the earlier Kenny World character pass. Kenny follows the approved costume in docs/kenny-art/02-kenny.png and reuses the original traveller animation pivots and expression atlas. Phoenix retains the original companion mesh in that pass.

The Web game uses kenny-soft-smile-meshy-web.glb and phoenix-meshy-web.glb from the project owner's Meshy exports. The new Kenny uses the approved closed-mouth reference generated from the existing Kenny image. The textured mesh was reduced to 27,000 triangles and rebound to the previous Kenny Mixamo rig with Idle, Walking, Running, and Regular_Jump clips. Phoenix uses the Hover clip added to the supplied mesh. The runtime copies use WebP textures and cap normal and material maps at 1024 pixels. The welcome image was rendered from these runtime copies in the Three.js art preview.
