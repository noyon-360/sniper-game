# Overwatch Ghost

A browser sniper simulator about patience, observation and physics. Pick an area, operator and rifle loadout, then find one described person in a crowd of walking NPCs, read the wind and range, and take one careful shot.

This is the MVP vertical slice: 1 area (Frozen Forest), 1 operator (Frost), 1 rifle with swappable parts, 1 mission type. Built with Next.js, TypeScript, Tailwind CSS and Three.js (React Three Fiber).

## Setup

Requires Node 20+ and npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Command                       | What it does                                                    |
| ----------------------------- | --------------------------------------------------------------- |
| `npm run dev`                 | Dev server                                                      |
| `npm run build` / `npm start` | Production build / serve it                                     |
| `npm run lint`                | ESLint (includes the React Compiler rules)                      |
| `npm run typecheck`           | Next route types + `tsc --noEmit`                               |
| `npm test`                    | Vitest unit tests (physics, scoring, crowd, target, detection…) |
| `npm run format`              | Prettier                                                        |

## Controls

| Input              | Action                                          |
| ------------------ | ----------------------------------------------- |
| Mouse              | Look (click the scene first to lock the cursor) |
| Scroll             | Scope zoom                                      |
| Shift (hold)       | Hold breath: steadier aim until it runs out     |
| E                  | Mark the person under the crosshair             |
| Left click / Space | Fire                                            |
| Tab (hold)         | Tactical map                                    |
| Esc                | Pause (settings, restart, quit)                 |
| `` ` ``            | Ballistics debug overlay                        |

Useful URL flags on `/play/mission`: `?seed=123` replays an exact mission, `?debug` shows an FPS readout and exposes the sim as `window.__ogSim`.

## Architecture

```
src/app/            Routes: menu → area → operator → loadout → briefing → mission → results
src/components/     ui/ (Button, ItemCard, StatBar…), hud/ (scope HUD cards), screens/
src/game/data/      Typed content: areas, operators, parts, tools, missions, progression, scenes
src/game/physics/   Ballistics and wind (pure TS, fixed 1/240 s step)
src/game/systems/   Crowd, target, aim, shooting, detection, scoring, results, mission sim (pure TS)
src/game/scene/     React Three Fiber scene: terrain, trees, crowd, camera rig, sim driver
src/game/store/     zustand stores; profile, loadout, selection and settings persist to localStorage
src/game/assets/    Asset registry: which model or primitive each 3D thing uses
src/lib/            Seeded RNG, audio, small hooks and utils
public/models/      GLB models (civilian.glb comes from scripts/build-npc-model.mjs)
```

Key rules (see `.claude/CLAUDE.md` for the full list):

- **Game logic is plain TypeScript** with no React or Three imports, and is unit-tested. One mutable `MissionSim` object holds a mission's state; `stepMissionSim` advances it.
- **React renders, it doesn't simulate.** `SimDriver` steps the sim inside `useFrame` and pushes a HUD snapshot to the mission store 15 times a second. Nothing calls `setState` every frame.
- **Everything random is seeded** (crowd, target, wind), so a seed reproduces a mission exactly.
- **The 3D bundle is client-only** and loads only on `/play/mission` (via `next/dynamic` with `ssr: false`), so menu pages stay small.
- **Assets go through `src/game/assets/registry.ts`.** The crowd draws rigged GLB characters on "High" quality and instanced placeholders on "Low", while loading, or if the model fails to load. See `docs/ASSETS.md` to swap in a CC0 character pack.
- **Design tokens** live in `src/app/globals.css` (`@theme`). Components use token classes (`bg-surface`, `text-ink-muted`, `border-line`…), never raw hex values. 3D material colours live in data files.

## Adding content

All content is typed data in `src/game/data`. The compiler tells you which fields are missing.

### A rifle part

Add an entry to `PARTS` in `parts.ts`:

```ts
{
  id: "barrel-heavy",
  slot: "barrel",
  name: "Heavy barrel",
  tag: "Heavy",
  description: "Stiffer and steadier, but heavier.",
  cost: 1400,
  unlockLevel: 6,
  mods: { accuracy: 8, stability: 4, weight: 6 },
}
```

Parts are **abstract stat modifiers** (`StatMods` in `types.ts`). It shows up in the loadout screen, can be bought once the player reaches `unlockLevel`, and feeds the live stats and the ballistics profile automatically.

### A mission

Add a `Mission` to `MISSIONS` in `missions.ts`. Give it an `areaId`, objectives, a time limit, crowd size, range band, reward, briefing intel and two map layouts (`tacticalMap`, `minimap`). Missions are selected by id from the selection store.

### An area

1. Add the id to `AreaId` in `types.ts` and an `Area` entry in `areas.ts` (`locked: false` to make it playable).
2. Add a `SceneLayout` (terrain, trees, rocks, crowd waypoints, snow) to `SCENE_LAYOUTS` in `scenes.ts`. Areas without a layout fall back to Frozen Forest.
3. Add at least one mission with that `areaId`.

Operators (`operators.ts`), tools (`tools.ts`) and ranks/skill branches (`progression.ts`) follow the same pattern.

## Docs

- `docs/MVP_PROMPT.md`: full MVP brief and numeric specs
- `docs/KNOWN_ISSUES.md`: known gaps and deliberate deviations
- `docs/QA.md`: manual QA checklist
- `docs/ASSETS.md`: third-party asset licenses
