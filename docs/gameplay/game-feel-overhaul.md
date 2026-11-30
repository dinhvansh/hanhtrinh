# Kenny World — Gameplay & Game Feel Overhaul

## Goal and scope
Make Kenny World feel like a real cozy fantasy adventure game rather than a web dashboard over a 3D scene. Prioritize Desktop, then Mobile using the same gameplay core. Preserve existing world, Kenny/Phoenix assets, science quests, save data, localization and engine. No unrelated features, engine migration, new world or wholesale rewrite. References: PowerZ, Fantasy Life, Lil Gator Game, Zelda Link's Awakening (principles only, no copying assets).

## Audit first
Inspect actual repository architecture, game loop, rendering, input, character, physics/collision, animation clips, camera, companion, quests, HUD, state, localization and performance. Diagnose input latency, frame-dependent movement, abrupt animation, camera jitter, collision, UI blocking input, duplicate listeners, allocations and excessive UI updates. Adapt implementation to existing architecture; do not stop at planning.

## A — Core movement (P0)
- Unified actions: Move, Look, Jump, Sprint, Interact, SummonCompanion, Explore, OpenInventory, OpenMap, OpenQuestLog, Pause. Desktop/mobile adapters share gameplay core; no direct keyboard/touch coupling in character controller.
- Handle key down/up, simultaneous keys, input buffering, sensitivities, focus loss, tab switching, stuck keys and UI focus. Reset inputs on blur/pause.
- Camera-relative normalized movement, smooth acceleration/deceleration and rotation, walk/run, jump/fall/land, gravity, ground detection, slopes, steps and collision. Frame-rate independent; fixed physics timestep where appropriate. No clipping, idle jitter or diagonal speed boost.
- Initial tunables (adjust to world scale and playtest): walk 3 m/s, run 5.5 m/s, acceleration 150ms, deceleration 120ms, rotation smoothing 100–200ms, jump buffer 150ms, coyote time 100ms. Centralize configuration.
- Animation state machine: Idle, Walk, Run, JumpStart, JumpLoop, Fall, Land, Interact, Celebrate. Blend 150–250ms initially; synchronize speed, avoid foot sliding and restarting clips every frame. Inspect clips/skeleton; report missing assets rather than fake animations.
- Third-person camera: damped follow/orbit/zoom, collision avoidance, pitch limits, optional recenter, adjustable sensitivity, FOV ~60°, distance ~4–7 world units adjusted to scale. No sudden turns, jitter or clipping. Comfortable for children.
- Desktop: WASD/arrows move, Space jump, Shift sprint, E interact, Q Phoenix, F explore, B inventory, M map, J journal, right-mouse drag orbit, wheel zoom, Esc pause; fullscreen. Disable shortcuts in text inputs.
- Test movement/camera/animation before continuing.

## B — Game interface (P0/P1)
Desktop 16:9 HUD:
- Top left: Kenny portrait, level/EXP, compact quest tracker and progress.
- Top center: compass and objective direction if supported.
- Top right: minimap and stars/rewards if backed by real data.
- World space: objective marker, distance and contextual interaction prompt.
- Bottom center: compact quick actions Q Phoenix, F Explore, B Inventory.
- Bottom left: area name and contextual notices; bottom right: Esc menu and contextual hints.
- Remove oversized persistent tutorial bar, web-style cards/buttons, rename/restart/language/character-view/debug/version controls from gameplay; move appropriate controls into pause/settings or dev mode.
- HUD must not obscure player or exploration; prioritize readable text and compact icons with keyboard hints.

Mobile: dedicated landscape-first HUD, compact quest/status, minimap/rewards/pause when supported. Left joystick (dead zone, reset on release); right swipe camera, jump/sprint/context action/Phoenix buttons. Multi-touch movement + camera + jump, safe areas, responsive sizes, prevent browser scroll only in gameplay controls; pinch zoom if suitable. Do not simply shrink desktop HUD.

Design system: cozy fantasy, warm playful magical shapes, legible contrast, soft borders and restrained panels. Initial tokens purple #7654B3, gold #F2C75C, cream #FFF4DA, forest #304C3B, overlay #20352F, success #79BE78, danger #E97878. Adapt to assets. Hover/pressed/focus/disabled, subtle transitions, reduced motion, localization. HTML/CSS overlay acceptable.
Components: PlayerStatus, ExperienceBar, QuestTracker, QuestMarker, Compass, Minimap, ActionSlot, InteractionPrompt, DialoguePanel, RewardToast, InventoryPanel, QuestJournal, PauseMenu, SettingsPanel, VirtualJoystick, MobileActionButton, TutorialOverlay.
Only expose real implemented features; defer unsupported inventory/minimap/etc. Do not ship inert placeholders.

Contextual interaction: detect eligible nearby target (~2 world units initial), rank by distance and facing, highlight and show E/context button. Talk, pick up, open, observe, start experiment as supported. Clear prompt out of range; debounce accidental repeats. Avoid permanent web-style action buttons.

Pause/settings: resume, map/journal/inventory/character where supported, settings, exit to main menu if supported. Master/music/SFX volume, camera sensitivity, graphics quality, language, fullscreen, reduced motion, reset with confirmation. Pause gameplay as appropriate; prevent input leaking through menus.

## C — Companion and quest (P1)
Phoenix states: Idle, Follow, Hover, Guide, Interact, Celebrate, ReturnToPlayer. Smooth flight, follow distance/height, obstacle avoidance, recovery if stuck; never obscure Kenny/camera. On Q, respond with animation/audio, guide along valid waypoint/navigation toward quest, subtle trail, wait if player falls behind, guide interaction on arrival.
Game feel: light footsteps, jump/land feedback, interactions, pickup, EXP/reward, companion and menu feedback through audio, animation, particles, highlights and optional supported haptics. Avoid strong camera shake or heavy effects.
Rainbow quest: explore → Phoenix guidance → light station → contextual interaction → science challenge → reward → explore. Preserve existing quest logic and save progress; minimize popups, long reading and excessive clicks. Learning through gameplay.

## D — Optimization and QA
Target stable 60 FPS desktop and 30 FPS mid-range mobile (60 where feasible). Benchmark actual devices/environment; no unverified claims. Profile before optimizing. Avoid per-frame HUD rerenders, duplicate listeners, leaks, excessive particles and collision queries; dispose resources; quality presets if needed. Preserve load times.
Test desktop/mobile, multi-touch, focus loss, diagonal movement, collisions, camera, animation transitions, prompt range, pause input, quest end-to-end, save regression, localization and responsive layout. Run build and existing tests each milestone. Use browser automation where available; capture screenshots and visually inspect. Playtest actual gameplay, not merely CI.
Acceptance: smooth movement and stopping; stable camera; natural transitions; responsive desktop/mobile controls; no stuck keys; contextual interactions; natural Phoenix guidance; compact game HUD; rainbow quest works end-to-end; save intact; no serious console errors; build and regression tests pass.

## Delivery and working rules
Implement vertical slices in order A → B → C → D; test each before next. Reuse components; avoid unnecessary dependencies and regressions. Update existing docs or add gameplay design, input, character, camera, interaction, companion, HUD, performance budget, acceptance criteria and playtest report under docs/gameplay as appropriate; no duplicate docs.
Deliver changed source/files, architecture summary, desktop/mobile screenshots, build/test results, measured profiling if available, fixed issues, remaining blockers and missing animation/assets, run/test instructions and milestone commits if permitted. Report any unverified criteria explicitly.
Do not stop at planning. Implement, run, test, inspect, fix and validate. Do not expand scope into visual overhaul or new educational content.


## Visual refinement

The HUD keeps the Desktop wireframe’s functional placement. On touch screens, the quest stays readable, the touch actions use their own layout, and the contextual interaction only appears in range. The status bar shows actual quest progress and the reward counter shows earned stars. The HUD uses the official [Kenny UI Kit V1](../../v2/assets/ui/kenny-v1/README.md) for icons, portrait and minimap frames, and touch controls. CSS provides the warm cream panels and pastel purple states so quest text, keyboard hints and localization can reflow. The decorative inventory and reward-chest assets have no gameplay controls. Display headings use self-hosted [Lora](https://fonts.google.com/specimen/Lora) with Vietnamese glyphs and the bundled SIL Open Font License.

The visual pass used the clear map markers and key bindings in [Fantasy Life i](https://gamewith.jp/fantasylife-i/499224), the contextual touch controls in [PowerZ](https://www.geekjunior.fr/jeu-video-educatif-powerz-disponible-android-46730/), and the uncluttered center view in [Kena: Bridge of Spirits](https://www.gamepressure.com/kena-bridge-of-spirits/hunter-path/z0f064). Kenny's follow camera was brought closer and aimed higher. The existing character viewer keeps its own camera.

The minimap renders through onboarding, pause and character viewer transitions. It uses the same terrain data and marker positions as the full map. The locale switch updates dynamic HUD and map labels, and newly saved automatic nicknames follow the current language. Previously saved nicknames keep their original spelling.

Run the browser smoke suite against the packaged Web build. Review `island-desktop.png`, `desktop-station.png`, `refinement-map.png`, `island-mobile.png` and `refinement-mobile-portrait.png` in `qa-output/`. For the V1 art pass, review the `kenny-v1-desktop-1280-*.png`, `kenny-v1-desktop-1920-*.png` and `kenny-v1-mobile-844-*.png` captures in the same folder. They cover the active quest, station interaction and completed quest in a live browser. Physical-device FPS and original rig/clip acceptance belong to the gameplay milestones.
