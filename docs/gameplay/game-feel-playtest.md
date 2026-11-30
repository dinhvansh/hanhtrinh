# Game Feel playtest

Checked against the overhaul brief and Desktop and Mobile wireframes from upstream `d66420f`. The current scope is the existing Rainbow Station vertical slice. The science quiz, save format, original world, Kenny and Phoenix GLBs and the two languages are retained.

## Implementation

| Milestone | Playable result |
| --- | --- |
| A | Desktop actions and shared input state, 120 Hz movement steps, normalized diagonal input, buffered jump, coyote time, ground and obstacle checks, camera-relative movement, damped orbit/zoom and animation transitions. |
| B | Desktop HUD maps the SVG positions to the live world. The progress bar represents the existing quest. The minimap and larger map use terrain samples, obstacles and real actor positions. Landscape Mobile uses a left joystick and circular actions on the right. Pause holds the settings, language, Kenny viewer and profile controls. |
| C | Phoenix finds a route around obstacles, waits when ahead, returns when too far away and responds to the station and reward. The light experiment opens the first question directly. Contextual prompts, a reward notice and optional audio give feedback. |
| D | Reduced redundant shadow updates, skipped distant and thin geometry in the shadow pass, throttled navigation and minimap work, and adjusted internal resolution in Auto mode. The static build is packaged and verified separately from the working tree. |

Input adapters publish actions to the shared controller. The controller owns physics state and animation intent. The follow camera consumes this state. The HUD reads camera, terrain and quest state and can dispatch the same actions. Settings persist separately from the existing save.

## Run and verify

```sh
python -m http.server 8767 --bind 127.0.0.1
```

Open `http://127.0.0.1:8767/v2/`. Mouse and keyboard controls are listed in Settings and in the [Web README](../../v2/README.md).

```sh
npm install --no-save --package-lock=false playwright@1.58.2
npx playwright install chromium
node v2/tools/build.mjs
node v2/tools/motion-test.mjs
node v2/tools/companion-test.mjs
node v2/tools/smoke.mjs
node v2/tools/profile.mjs qa-output/profile.json
```

Set `PHOENIX_URL` to the static server URL before running smoke (default `http://127.0.0.1:8000/v2/`) or profile (default port 8767). Profile requires locally installed Chrome. For release validation, serve the directory printed by the build tool and point smoke at that directory's server. Browser captures are written under `qa-output/` alongside the profiles.

## Performance

Windows Chrome, ANGLE D3D11 with Intel Iris Xe. The probe warms the scene, then measures six seconds of idle and six seconds with the forward action held. The compact run uses Chrome touch emulation on the same PC.

| Viewport | Before D idle / moving | Final Auto idle / moving | Final p95 idle / moving |
| --- | --- | --- | --- |
| Desktop 1280 × 720 | 57.2 / 55.2 FPS | 53.8 / 56.0 FPS | 33.3 / 33.1 ms |
| Mobile landscape 844 × 390, emulated | 57.7 / 60.0 FPS | 60.0 / 60.0 FPS | 16.9 / 16.9 ms |

Desktop Auto reduced internal pixel scale to 0.68 in the final run. Results varied between runs, and steady 60 FPS on this Desktop has not been demonstrated. Physical mobile hardware and battery or thermal behavior remain unverified.

The static build passed. Chromium passed all 15 smoke checks against the packaged files, including context range, Rainbow Station through replay, save and locale reload, mouse orbit and zoom, focus reset, Kenny viewer and simultaneous mobile inputs. The original six save checks and the movement and companion test scripts also passed. Remote CI has been configured but was not run from this branch.

## Asset and scope notes

- Kenny has a standing pose plus authored walking, running and one jump clip. JumpStart, JumpLoop, Fall and Land share the jump clip. Interact and Celebrate use the standing pose plus existing head reactions and the reward turn. Separate authored fall, land, interaction and celebration clips are still missing.
- The HUD exposes actual quest progress and the earned star. Inventory, XP, additional currency and an exit to a separate main menu require gameplay systems outside this overhaul. The third Desktop action is the existing quest journal.
- Multi-touch on the landscape HUD was exercised in Chromium with simultaneous stick, look and jump. Touch zoom remains optional and is omitted so those gestures stay independent.
