# Kenny World — UI Kit V1
Install this directory at `v2/assets/ui/kenny-v1/` on the gameplay branch. Read `asset-manifest.json`. 16 transparent WebP assets extracted from the generated artwork and five editable SVG mobile controls. No 3D models are required for HUD.

## Integration
- Use Phoenix, Explore, Journal icons for live Q/F/J actions. Inventory is reserved until implemented. Keep action labels localized and keyboard hints separate from images.
- Avatar and minimap frames overlay real portrait/map; keep center transparent. Never replace live minimap with a picture. Hide until ready. Use compact reward-star with real count.
- Use cream/gold/purple accents and warm brown text; avoid dark green panels and oversized decorative borders. Use CSS for scalable panels, progress, compass and pressed/focus/disabled states. Button plaque and quest panel are optional decorative images; preserve aspect ratio, do not stretch blindly. Quest tracker should remain compact.
- Mobile joystick base/thumb separate; jump, sprint, interact SVGs and Phoenix icon. Context button only when actionable. Keep multi-touch, safe areas and touch targets >=44 CSS px. Use accessible button labels, no text baked into assets. CSS handles states; honor reduced motion.
- Preserve game logic and localization. Fix raw translation keys and blank map. Do not add mock XP/inventory or currency. Desktop first, mobile second. Capture gameplay screenshots at 1280x720, 1920x1080 and mobile landscape 844x390, both active/completed quest and near interaction. Verify build, existing smoke tests and actual input. Report visual limitations; do not claim acceptance solely from tests.

## Provenance and limits
WebP icons are generated artwork, cropped and alpha-cleaned; minor edge artifacts may remain. Mobile controls are original SVG, simpler in style. Inspect assets in-game at intended size. No runtime integration or physical device testing is included in this kit.
