# Manual QA checklist

Run on desktop Chrome against a production build (`npm run build && npm start`). Tick each item before a release.

## Full flow

- [ ] Main menu shows rank, level and XP bar; "Start mission" goes to Area select
- [ ] Area → Operator → Loadout → Briefing work with mouse **and** keyboard only (Tab / Shift+Tab / Enter / Space)
- [ ] Briefing shows the target description; the same description appears in the mission's target card
- [ ] "Start mission" loads the mission with a loading screen, then the "Click to aim" overlay
- [ ] Hitting the described target shows "Target down"; "View results" shows real stats, rating, XP and cash
- [ ] Shooting a bystander fails with "Wrong target"; letting the timer run out fails with "Target lost"
- [ ] Results → "Next mission / Try again" returns to the briefing with a new target

## Pause and resume

- [ ] Esc releases the cursor and opens the pause menu; timer, crowd and detection freeze
- [ ] "Resume" re-locks the cursor and the timer continues from the same value
- [ ] Changing sensitivity or volume in the pause menu takes effect immediately
- [ ] "Restart" starts a fresh mission; "Quit" returns to the briefing without a reward

## Pointer-lock loss

- [ ] Alt-Tab / switching browser tab while aiming pauses the mission (no time passes)
- [ ] Holding Shift or Tab while focus is lost does not leave breath-hold or the map stuck on
- [ ] Re-clicking right after Esc: if the browser refuses the lock, a second click works

## Window resize

- [ ] HUD scales uniformly with no overlap at 1280×720, 1440×900 and 1920×1080
- [ ] Menu screens have no layout breaks at 1280×720 and 1920×1080
- [ ] Resizing during a mission keeps the scope circle round and centred

## Persistence

- [ ] After a mission, reload any page: XP, cash, level and last result are kept
- [ ] A bought part stays owned and equipped after reload
- [ ] Settings (sensitivity, volume, quality) persist after reload
- [ ] Main menu → Settings → Reset progress (confirm) returns to level 1 and $2,000

## Audio and accessibility

- [ ] Shot, wind loop and heartbeat (raised pulse) are audible; volume 0 mutes all of them
- [ ] With OS "Reduce motion" on: recoil kick is reduced (about 30%) and UI transitions/animations are off
- [ ] Every interactive element has a visible focus ring; dialogs trap focus and close with Esc

## Performance (quality "Low")

- [ ] On a low-end laptop, set Pause → Settings → Quality "Low": half snow, lower pixel ratio, placeholder (capsule) crowd
- [ ] Quality "High": rigged people walk with swinging arms and legs; fleeing NPCs run; downed NPCs fall and grey out
- [ ] Mid-range laptop at 1080p, quality "High": ~60 FPS with 40 NPCs (`?debug` shows FPS)
- [ ] Menu routes do not load the Three.js bundle (DevTools → Network on `/`)

## Errors

- [ ] With WebGL disabled (`chrome://settings` → turn off hardware acceleration, or `--disable-webgl`), `/play/mission` shows "3D not available" with a way back to the menu
- [ ] No errors in the console during a full run (the R3F `THREE.Clock` warning is known)
