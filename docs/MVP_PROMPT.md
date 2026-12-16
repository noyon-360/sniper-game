# Overwatch Ghost — MVP Build Prompt (Next.js + Three.js)

> Paste this whole file into Claude Code (VS Code) as the first prompt, or save it as `docs/MVP_PROMPT.md` and say: *"Read CLAUDE.md and docs/MVP_PROMPT.md, then start with the plan and Milestone 0."*

---

## 0. Role and goal

You are a senior full-stack / game-web developer. Build the **MVP** of **Overwatch Ghost**, a browser sniper simulator, using **Next.js (App Router) + TypeScript + Tailwind + Three.js via React Three Fiber**.

The developer is experienced in Flutter/NestJS but new to 3D web games. The purpose of this MVP is to prove the core loop and give them the confidence to grow it into a professional product. Prioritise **clean architecture, working gameplay and fidelity to the Figma design** over feature count.

**Read `CLAUDE.md` first.** It defines the stack, folder structure, design tokens, architecture rules, asset/licensing rules and the Figma node IDs. This document defines *what* to build and in what order.

## 1. Working agreement

1. Start by reading `CLAUDE.md`, then inspect the Figma file (all 7 screens and the Components page) with the Figma MCP tools (`get_design_context`, `get_screenshot`). If the MCP server is unavailable, ask me for exported PNGs.
2. Reply with a **short plan** (what you will build, folder tree, dependencies you will add) before writing code. Wait for my "go".
3. Build **one milestone at a time** (section 9). After each milestone: run `lint`, `typecheck`, `test`, `build`; summarise what changed; list any open questions; **wait for my confirmation** before the next milestone.
4. Use **placeholder primitives** for 3D art first. Do not download models in this MVP unless I ask (see section 8).
5. Commit after each milestone. Do not push.
6. If something is ambiguous, ask one short question rather than guessing.

## 2. Product summary

**Fantasy:** a quiet, patient, observation-driven sniper game. You read the wind, study a crowd, identify one specific person from a description, hold your breath and take one clean shot.

**Core loop:** choose mission → plan loadout → set up → observe and identify → shoot → results → upgrade.

**Platform:** desktop web (Chrome/Edge/Firefox), mouse + keyboard. Mobile is out of scope.

**Visual style:** stylised low-poly, cold palette, matches the Figma UI (dark tactical, amber accent).

## 3. MVP scope

### In scope
- All 7 screens from Figma, implemented as real routes with working navigation and state.
- **1 playable area:** Frozen Forest (dawn and noon variants).
- **1 playable operator:** Erik "Frost" Lahti. Others are shown but locked.
- **1 rifle** with swappable parts that change stats (scope, muzzle, stock, bipod, ammo).
- **1 mission type:** *Identify and eliminate the target* among ~40 walking NPCs.
- Ballistics: bullet drop, simple drag, wind drift.
- Human factors: hold breath, sway, heartbeat pulse.
- Spotter hints, target marking, detection meter, mission timer.
- Results screen with XP, cash, level-ups, and a skill-point counter.
- Persistence in `localStorage` (profile, level, XP, cash, unlocked parts).
- Pause menu and basic settings (mouse sensitivity, volume, quality).

### Out of scope (show in UI as "LOCKED / COMING SOON")
- Other 5 areas, other 3 operators, night time-of-day, other mission types (recon, overwatch, counter-sniper).
- Backend, accounts, leaderboards, multiplayer.
- Real 3D character/gun models (placeholders for now).
- Skill tree purchasing (display only in MVP; points are counted but spending is a later feature).

## 4. Screens and routes (match Figma)

| Route | Figma node | Behaviour |
|---|---|---|
| `/` | `6:116` Main Menu | Start Mission → `/play/area`; Loadout → `/play/loadout`; Operators → `/play/operator`; Training Academy is disabled with a "Soon" chip. Show profile card (rank, level, XP bar) from the store. |
| `/play/area` | `6:158` Area Select | 6 area cards; only Frozen Forest selectable. Time of day: Dawn / Noon selectable, Night locked. Show conditions (wind, visibility, cold, alertness) as StatBars. Continue → `/play/operator`. |
| `/play/operator` | `6:272` Operator Select | 4 cards; only Frost selectable. Show attribute StatBars, passive ability, perks. Continue → `/play/loadout`. |
| `/play/loadout` | `7:119` Loadout | 8 slots list, rifle schematic with highlighted slot, options for the selected slot as ItemCards, live-updating Rifle Stats panel, tools chips. Continue → `/play/briefing`. |
| `/play/briefing` | `7:302` Briefing | Mission text, objectives, tactical map preview, forecast, risk bars, spotter notes, reward preview. Start Mission → `/play/mission`. Back → loadout. |
| `/play/mission` | `8:197` Scope HUD | The game. Full-screen canvas + HUD overlay. |
| `/play/results` | `9:208` Results | Performance rows, shot replay card, XP/level-up, rewards, skill-tree display. Next Mission → `/play/area`; Main Menu → `/`. |

Implement shared UI as components in `src/components/ui`: `Button` (primary/secondary/ghost), `ItemCard` (selected/unselected, tag/title/subtitle), `StatBar` (value + percentage fill, animated), `Chip`, `Panel`, `TopBar` (logo, step indicator, level + cash). Build a hidden `/dev/ui` page that shows each component and state.

## 5. Data model (TypeScript)

Create these types in `src/game/data/types.ts` and fill typed const data in the same folder.

```ts
export type AreaId = 'frozen-forest' | 'desert-ridge' | 'ruined-city' | 'jungle-valley' | 'harbor-cliffs' | 'alpine-pass';
export type TimeOfDay = 'dawn' | 'noon' | 'night';

export interface Area {
  id: AreaId; name: string; tag: string; description: string; locked: boolean;
  conditions: { windStrength: number; visibility: number; coldEffect: number; enemyAlertness: number }; // 0..1
  weatherChips: string[];
  allowedTimes: TimeOfDay[];
}

export interface Operator {
  id: string; codename: string; name: string; description: string; locked: boolean;
  attributes: { steadiness: number; stamina: number; stealth: number; focus: number; calculation: number }; // 0..100
  passive: { name: string; description: string };
  perks: string[];
}

export type PartSlot = 'body' | 'barrel' | 'scope' | 'muzzle' | 'stock' | 'bipod' | 'trigger' | 'ammo';

export interface StatMods {
  damage?: number; accuracy?: number; range?: number; stability?: number; noise?: number; weight?: number; // additive, in stat points
  zoomLevels?: number[];     // scope only, e.g. [4, 8] / [8, 12]
  glint?: number;            // scope: 0..1, affects detection
  muzzleVelocityMul?: number; dragMul?: number; windSensitivityMul?: number; // ammo / barrel
}

export interface Part { id: string; slot: PartSlot; name: string; tag: string; description: string; cost: number; unlockLevel: number; mods: StatMods; }
export interface Loadout { operatorId: string; parts: Record<PartSlot, string>; tools: string[]; }

export interface Mission {
  id: string; name: string; areaId: AreaId; brief: string;
  objectives: { id: string; kind: 'primary' | 'secondary' | 'bonus'; text: string }[];
  timeLimitSec: number; crowdSize: number; rangeMeters: [number, number];
  reward: { xp: number; cash: number; skillPoints: number };
}
```

**Base rifle stats (0–100 scale, tunable):** damage 70, accuracy 70, range 70, stability 60, noise 50, weight 50. Final stats = base + sum of part mods, clamped 0–100. The Rifle Stats panel in the UI reads these live.

**MVP parts (suggested):**
- Scope: `iron` (zoom [1,2], glint 0), `scope-8x` (zoom [4,8], glint 0.4), `scope-12x` (zoom [8,12], glint 0.7, range +10, stability −5).
- Muzzle: `none` (noise +0), `suppressor` (noise −25, range −5).
- Stock: `standard`, `adjustable` (stability +8, weight +4).
- Bipod: `none`, `light-bipod` (stability +10, weight +5).
- Ammo: `standard`, `match` (accuracy +6, range +6, cost higher).
- Body, barrel, trigger: one option each (visible, not changeable) in the MVP.

## 6. Gameplay specification

### 6.1 Mission setup
- Fixed sniper position on a ridge with limited look range (yaw ±60°, pitch −10°…+15°).
- Target zone: a forest clearing with a road, a few cabins and trees. NPCs walk there.
- Target distance range for the MVP: **200–450 m** (tunable constants in `src/lib/constants.ts`). The Figma sample shows 640 m for drama, but at that distance people are too small to identify in the MVP scene.
- Mission duration: 5 minutes (`timeLimitSec: 300`).
- Seeded RNG determines NPC outfits, paths, target identity, and the wind profile. Show the seed in the pause menu; allow `?seed=123` in the URL for reproducible runs.

### 6.2 Controls
| Input | Action |
|---|---|
| Mouse move | Look (scaled by zoom and sensitivity setting) |
| Mouse wheel | Change scope zoom within the scope's `zoomLevels` |
| Shift (hold) | Hold breath (steadies the reticle) |
| E | Mark target (see 6.6) |
| Left click | Fire (bolt-action: 1.2 s cycle time between shots) |
| Esc | Pause |
| Tab (hold) | Show tactical map overlay |

Request pointer lock on the first click inside the canvas. Show a "Click to aim" overlay until locked.

### 6.3 Scope camera and zoom
- Perspective camera. Base vertical FOV 60°. `fov = 60 / zoom` (e.g. 8x → 7.5°).
- Render the scope view as a circular mask (CSS mask or overlay) with the reticle from Figma (crosshair, mil dots, wind hold-off marker). Dark vignette outside the circle.
- Look sensitivity is divided by zoom so aiming stays controllable.

### 6.4 Ballistics (pure functions in `src/game/physics/ballistics.ts`)
Game-tuned, not a real-world calculator.
- Fixed timestep `dt = 1/240 s`. Semi-implicit Euler.
- State: position `p`, velocity `v` (Vector3, metres and metres/second).
- Gravity: `a_g = (0, -9.81, 0)`.
- Air velocity relative to the bullet: `v_rel = v − wind`.
- Drag: `a_d = −k · |v_rel| · v_rel`, with `k = baseDrag · dragMul` (start with `baseDrag ≈ 0.0004`; tune so drop at 300 m is noticeable but fair).
- Muzzle velocity: `850 m/s · muzzleVelocityMul` (tunable, scales with Range stat slightly).
- Stop when the bullet hits something, drops below the terrain, or travels > 1500 m or > 4 s.
- Hit test per step: segment vs. NPC capsule (radius 0.3 m, height 1.8 m, body zones: head sphere r 0.12 m, torso/legs capsule) and vs. terrain heightfield and static obstacles.
- Export `simulateShot(params): ShotResult` (path points, hit info, flight time). Unit-test: zero wind → no lateral drift; wind from left → positive lateral drift to the right; drop increases with distance; deterministic for the same inputs.

### 6.5 Wind (`src/game/physics/wind.ts`)
- Base wind speed from the area conditions (e.g. 2–8 m/s) and direction angle.
- Add gusts: `speed(t) = base · (1 + 0.25·sin(0.35t + φ1) + 0.15·sin(0.9t + φ2))`, plus slow direction wobble ±15°. Seeded phases.
- HUD shows current speed and direction. The visible cues in the scene (flags/smoke/snow particles) must follow the same wind vector.
- A "Wind meter" tool adds a more precise numeric readout; without it the HUD shows a rounded estimate (±1 m/s).

### 6.6 Human factors
- **Sway:** reticle offset = `swayAmp · (1 − stabilityFactor) · pattern(t)` where `pattern` is a smooth Lissajous-style noise. `stabilityFactor` comes from the Rifle Stability stat, operator Steadiness, bipod, and area cold effect (partly offset by Frost's passive).
- **Heartbeat pulse:** a small periodic kick tied to heart rate (60–100 BPM; rises with detection/stress and falling stamina).
- **Hold breath:** Shift for up to 5 s (modified by operator Stamina and rifle weight). While holding, sway ×0.15. When the bar empties, sway doubles for 2 s and the bar recharges slowly. Show as the Breath StatBar in the HUD.

### 6.7 NPCs (`src/game/systems/crowd.ts`)
- ~40 NPCs walking between waypoints on paths in the clearing, speed 0.8–1.5 m/s, random pauses 1–6 s.
- Each NPC has a seeded appearance: `coatColor` (6 options), `hat` (none/beanie/cap/tall hat), `scarf` (none/red/blue/green), `carry` (none/briefcase/bag), `height` (0.95–1.08 scale).
- Render as primitives first: capsule body, sphere head, tinted materials, small boxes/rings for hat/scarf/briefcase. Use `InstancedMesh` where possible. Keep everything behind an `NpcView` component so GLB models can replace them later.
- Pathfinding: simple waypoint graph; no navmesh in the MVP.

### 6.8 Target selection and identification
- One NPC is the **target**. Its trait combination (coat colour + one accessory + carried item) is **unique**; decoys may share one or two traits but never the full set.
- Briefing and in-mission "Target card" show the description in words and as a small icon strip (e.g. "Grey coat · red scarf · briefcase").
- **Spotter hints** (if the Spotter tool is equipped): at 0:20 narrows to a region of the clearing; at 0:50 gives the last known direction; at 1:30 repeats the key trait. Show them in the Spotter Callout from Figma. If no spotter tool, no hints.
- **Mark target (E):** looking at an NPC within 2° of the reticle centre and within range marks it. A correct mark gives a bonus and highlights it with a subtle outline. A wrong mark adds +5% detection (the crowd "notices odd behaviour").
- **Fire at wrong person:** mission fails immediately ("Wrong target") with a short result screen path. No XP except a small consolation.
- **Fire and miss everyone:** shot consumed, detection increases, mission continues if ammo remains.

### 6.9 Ammo and detection
- Ammo: 5 rounds per mission.
- Detection meter 0–100%:
  - Each shot: +20% without suppressor, +8% with (scaled by `noise` stat).
  - Scope glint: passive +0.3%/s while zoom ≥ 8x at noon, scaled by the scope's `glint` (none at dawn fog).
  - Wrong mark: +5%.
  - Slow decay of 0.5%/s when not firing.
- Reaching 100% fails the mission ("Compromised").
- Timer reaching 0 fails the mission ("Target lost").

### 6.10 Hit resolution
- Head or torso hit on the target = mission success. Leg hit = target wounded and runs for 5 s (allow one more shot). Keep it bloodless: a short flinch, fade-to-grey, and "Target down" banner.
- Show the **shot replay**: store the ballistic path points and render a simple replay card on the results screen (distance, flight time, wind drift, drop) matching the Figma replay card.

### 6.11 Scoring, XP, levels
- Success base: **500 XP** and the mission's cash reward.
- Bonuses: undetected (detection < 30%) +300 XP; correct mark before the shot +150 XP; under 3:00 +100 XP, under 2:00 +200 XP; first-shot hit +100 XP.
- Failure: 50 XP consolation, no cash.
- Rating: S ≥ 1000 XP, A ≥ 800, B ≥ 600, C otherwise.
- `xpForLevel(n) = round(300 · n^1.4)` cumulative. Level-up grants +1 skill point. Level 13 unlocks the 12x scope (as shown on the Figma results screen).
- Cash buys parts; parts also have an `unlockLevel`.

## 7. HUD (match Figma node `8:197`)

Overlay components in `src/components/hud`:
- Objective bar (top centre): objective text + countdown timer.
- Wind card: speed, direction, "gusting" flag.
- Range card: distance to the point under the reticle; elevation hold and wind hold values (shown only if the Rangefinder / Wind meter tools are equipped, otherwise "—").
- Conditions card: temperature, humidity, fog.
- Breath bar + heart rate card.
- Ammo card (n / 5, ammo type, suppressed flag).
- Detection card with StatBar.
- Spotter callout (bottom left).
- Minimap (bottom right) with player and approximate target zone (not the exact target).
- Controls hint (bottom centre).
- Pause menu, "Click to aim" overlay, success/fail banners.

Update HUD values at ≤ 15 Hz through a zustand transient subscription or refs. Do not re-render the whole HUD every frame.

## 8. 3D scene (stylised placeholders)

- Terrain: a large plane with low-frequency noise displacement, snow-white material with subtle gradient; the clearing is flat.
- Trees: instanced cones on cylinders, ~300–500 instances, darker green; a few near the clearing for cover.
- Props: 3–4 box cabins, a road strip, a fountain or well as a landmark.
- Sky/fog: gradient sky; fog density differs for dawn (cooler, denser) and noon (brighter, clearer).
- Lighting: one directional light (sun) plus hemisphere light; shadows only if 60 FPS holds.
- Snow particles: a small `Points` system driven by the wind vector.
- First-person rifle: not rendered in scope view; optional low-detail rifle silhouette in the loadout screen schematic (SVG/shapes, as in Figma).
- Create `src/game/assets/registry.ts` mapping model IDs → `{ kind: 'primitive' | 'glb', url? }`. Gameplay and views always go through this registry.

**Later (not in this MVP):** replace primitives with CC0 `.glb` models (Quaternius/Kenney/KayKit, Mixamo animations), compress with `gltf-transform`, and document each asset in `docs/ASSETS.md`.

## 9. Milestones and acceptance criteria

### M0 — Project setup
- Create the Next.js app (App Router, TypeScript, Tailwind, ESLint) in the current directory.
- Add `three`, `@react-three/fiber`, `@react-three/drei`, `zustand`, `vitest`, Prettier.
- Add scripts: `dev`, `build`, `lint`, `typecheck`, `test`.
- Create the folder structure from `CLAUDE.md`, a `docs/` folder with this prompt, and `docs/ASSETS.md` (empty table).
- **Accept:** `pnpm dev` shows a placeholder page; `lint`, `typecheck`, `test`, `build` all pass.

### M1 — Design system
- Tailwind theme + CSS variables from the tokens; fonts via `next/font/google` (Barlow Condensed, Barlow, JetBrains Mono).
- Components: Button, ItemCard, StatBar, Chip, Panel, TopBar; `/dev/ui` showcase.
- **Accept:** side-by-side with the Figma Components page looks the same (colours, radii, type, states). StatBar animates between values. Keyboard focus visible.

### M2 — Menu flow (static data, real navigation)
- Implement routes `/`, `/play/area`, `/play/operator`, `/play/loadout`, `/play/briefing`, `/play/results` (results with mock data).
- Typed data for areas, operators, parts, tools, mission; zustand stores for profile, selection, loadout; persist profile.
- Loadout stats compute live from the selected parts; the rifle schematic highlights the selected slot.
- Locked items are visible but not selectable ("LOCKED" chip).
- **Accept:** a user can walk from the main menu to the briefing, and every screen matches its Figma frame at 1440×900 and holds up at 1280×720 and 1920×1080. Stats panel math is covered by unit tests.

### M3 — 3D scene and scope camera
- `/play/mission` with a client-only R3F canvas: terrain, trees, props, sky/fog, snow particles.
- Pointer-lock look with limits, scope zoom with the wheel, circular scope overlay with reticle.
- Dawn/noon lighting variants from the selected time of day.
- **Accept:** stable 60 FPS on a typical laptop; look and zoom feel smooth; scope visuals match Figma.

### M4 — Ballistics and shooting
- Implement `ballistics.ts` and `wind.ts` with tests; shooting (cycle time, recoil kick, muzzle sound placeholder, tracer/impact marker).
- Reticle sway, heartbeat pulse, hold breath with the breath bar.
- Debug overlay (toggle with `` ` ``) showing wind vector, bullet drop, flight time, and an optional ballistic path line.
- **Accept:** tests pass; with no wind the bullet drops but does not drift; with wind it drifts in the correct direction; hold-breath visibly steadies the reticle.

### M5 — Crowd, target and identification
- Seeded NPC crowd walking waypoint paths (instanced where possible).
- Unique target trait generator with a unit test that proves uniqueness across many seeds.
- Target card, spotter hints, mark target (E), correct/wrong-target outcomes, hit zones.
- **Accept:** with 40 NPCs the scene holds 60 FPS; a human can find the target using the description and zoom; wrong target fails the mission; replays are reproducible with `?seed=`.

### M6 — HUD and detection
- Build all HUD cards from Figma, wired to game state with throttled updates.
- Detection system, timer, ammo, pause menu, settings (sensitivity, volume, quality), success/fail banners.
- **Accept:** HUD matches Figma; no per-frame React re-render storms (check with React Profiler); pause freezes simulation and timers.

### M7 — Mission loop, results and progression
- Connect mission outcome → results screen with real data (performance rows, XP, rewards, rating, level-up, skill point).
- Shot replay card from stored ballistic path.
- Persist XP, level, cash, unlocked parts; buying parts with cash; level-based unlocks.
- **Accept:** a full run from the main menu through a mission to the results screen and back works, progress survives a page reload, and a "Reset progress" button exists in settings.

### M8 — Polish and QA
- Sound hooks (simple placeholder audio for shot, wind loop, heartbeat) behind a volume setting.
- Loading screen, error boundary, WebGL-unsupported fallback message.
- Accessibility pass (keyboard navigation in menus, reduced motion).
- README with setup, controls, architecture overview, and how to add an area/part/mission via data files.
- **Accept:** `lint`, `typecheck`, `test`, `build` pass; no console errors; checklist of known issues written to `docs/KNOWN_ISSUES.md`.

### M9 (optional, only if I ask) — Real assets
- Replace placeholder NPCs and rifle with CC0 GLB models; animate with Mixamo clips; compress; record licenses in `docs/ASSETS.md`.

## 10. Testing requirements

Write unit tests (vitest) for:
1. `simulateShot`: no-wind drop, wind drift direction, distance monotonicity, determinism.
2. Wind model: stays within configured bounds; same seed ⇒ same series.
3. Loadout stat calculation, clamping, and part `unlockLevel` rules.
4. Target trait generator: exactly one NPC matches the full target description for 500 random seeds.
5. Scoring/XP/level functions and rating thresholds.
6. Detection accumulation, decay and failure thresholds.

Manual QA checklist (put in `docs/QA.md`): full flow, pause/resume, pointer-lock loss, window resize, reload persistence, low-end laptop performance (quality "Low").

## 11. Non-functional requirements

- 60 FPS target with ~40 NPCs on a mid-range laptop at 1080p; add a "Low" quality preset (fewer trees, no shadows, no particles).
- Initial JS for menu routes must not include Three.js; load the 3D bundle only on `/play/mission`.
- No console errors or hydration warnings.
- Everything configurable lives in `src/lib/constants.ts` or the data files (distances, drag constant, durations, XP values).

## 12. What to do right now

1. Read `CLAUDE.md`.
2. Open the Figma file and review all 7 screens plus the Components page.
3. Reply with: (a) a 10-line summary of your understanding, (b) the folder tree you will create, (c) the dependency list, (d) any questions.
4. After I say "go", complete **M0 and M1 only**, then stop and report.
