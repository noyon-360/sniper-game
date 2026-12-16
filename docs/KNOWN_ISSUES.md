# Known issues and deviations (MVP)

## Gameplay

- **No lead on moving targets in the hold table.** Walking NPCs move about 1.3 m/s and bullet flight at 300 m is about 0.4 s. The HUD's predicted-impact ring accounts for drop and wind but not target motion. Leading is left to the player. A paused or slow target is easiest.
- **NPC accessories are exaggerated** (larger hats, scarves and bags) so traits can be read at 8x and 300+ m. This is deliberate; identification is the core loop.
- **NPCs use an original low-poly rigged model** (`public/models/civilian.glb`) rather than a third-party CC0 pack. Packs from Kenney or Quaternius need a manual download from the author's site. `docs/ASSETS.md` explains how to drop one in through the asset registry.
- **Limb joints are rigid** (each mesh part follows one bone), so elbows and knees show small gaps when bent. This isn't visible at scope distances.
- **No "wounded and fleeing" animation.** A non-lethal hit flags the target as wounded with a 5 s window to finish the shot. The NPC simply runs off (3.2 m/s).
- **Night** is listed in the data but not playable. If it is ever selected, the scene falls back to dawn lighting.
- **Only Frozen Forest has a 3D layout.** Other areas are locked in the data. A new area without a `SceneLayout` would render the forest.
- **Skill tree is display-only.** Skill points are earned and shown on the results screen, but spending them is not implemented.

## HUD and design deviations from Figma

- The **Range card's lower row reads "WIND DRIFT"** and the red ring in the scope is the _predicted impact point_ (drop + wind for the range under the crosshair). Figma shows static text here. The ring is an addition to make the wind and drop readable.
- **Hover, disabled, focus and pressed states** are not in Figma. They are extensions built from the existing tokens.
- **Settings dialog, pause menu, loading screen, error and no-WebGL screens** have no Figma frames. They reuse Panel, Button and the type tokens.
- The results **level bar** shows progress within the current level (Figma shows a full bar).

## Technical

- **`THREE.Clock` deprecation warning** in the console comes from `@react-three/fiber` 9.x internals, not from game code. It goes away when R3F updates.
- **The rigged crowd costs more than the instanced placeholders**: about 4–6 draw calls per person against about 8 for the whole placeholder crowd. Under headless software rendering it measured about 9 FPS against 19. The "Low" quality preset switches back to the instanced placeholder crowd.
- **60 FPS with 40 NPCs is not verified on real hardware.** Automated checks run under headless software rendering (about 15–25 FPS), which is not representative. Use the "Low" quality preset on weak GPUs and confirm on a mid-range laptop (see `docs/QA.md`).
- **Pointer lock** can be refused by the browser if you re-click within about 1 s of pressing Esc. The "Click to aim" overlay stays up and a second click works.
- **Audio is synthesised placeholders** (Web Audio noise and oscillators): shot, wind loop, heartbeat. There are no asset files yet.
- **Persistence is `localStorage` only.** Clearing site data resets progress. There is no backend, by design for the MVP.
- The **production build is not tuned for mobile or touch**. The game expects a mouse and keyboard.
