# CLAUDE.md — Overwatch Ghost (Sniper Web Game)

This file tells Claude Code how to work in this repository. Read it fully before making changes. The full MVP brief is in `docs/MVP_PROMPT.md`.

## 1. What this project is

**Overwatch Ghost** is a browser-based sniper simulator built with **Next.js + TypeScript + Three.js (React Three Fiber)**.
The player chooses an area, an operator, a rifle loadout and a mission. In the mission they look through a scope, read wind and distance, **find a specific target person in a crowd of walking NPCs**, take one careful shot, and earn XP and rewards.

The game is about **patience, observation, physics and risk** — not twitch aiming and not gore.

This is the **MVP**. The goal is a small, polished, working vertical slice (1 area, 1 operator, 1 rifle with swappable parts, 1 mission type) that proves the core loop and gives the developer confidence to grow it.

## 2. Design source of truth (Figma)

- File: https://www.figma.com/design/YYP9GL5luDeeDkY9OAcqqF/Overwatch-Ghost---Sniper-Web-Game-UI
- File key: `YYP9GL5luDeeDkY9OAcqqF`
- All screens are 1440×900 on the **Screens** page. Reusable parts are on the **Components** page.

| Screen | Node ID |
|---|---|
| 01 Main Menu | `6:116` |
| 02 Area Select | `6:158` |
| 03 Operator Select | `6:272` |
| 04 Loadout Builder | `7:119` |
| 05 Mission Briefing | `7:302` |
| 06 In-Game Scope HUD | `8:197` |
| 07 Results and Level Up | `9:208` |

| Component | Node ID |
|---|---|
| Button (Primary / Secondary / Ghost) | `2:15` |
| ItemCard (Selected Yes/No) | `2:36` |
| StatBar (Level 5–100) | `5:342` |
| Chip | `2:16` |

### How to read the design
1. If the Figma MCP server is connected, use `get_design_context` and `get_screenshot` with the file key and node IDs above. Treat its output as a **reference to adapt**, not final code. Match the spacing, hierarchy and tokens; use our own components and Tailwind.
2. If the MCP server is not connected, ask the developer to export PNGs of the screens into `docs/design/` and use those.
3. Do not invent new visual styles. If something is missing from the design, extend it using the tokens below and note it in the PR/summary.

### Design tokens (from Figma variables)
Put these in `tailwind.config` / CSS variables. Never hardcode hex values in components.

| Token | Value |
|---|---|
| bg/base | `#0A0E0C` |
| bg/surface | `#111816` |
| bg/raised | `#19221E` |
| border/default | `#2A3832` |
| border/strong | `#43574E` |
| text/primary | `#E9EFEA` |
| text/muted | `#8B9C92` |
| text/inverse | `#0A0E0C` |
| accent/primary | `#F2A93B` |
| accent/primary-dim | `#3A2D14` |
| status/success | `#5FD08A` |
| status/danger | `#E5484D` |
| status/info | `#4FA3FF` |
| radius sm / md / lg | 4 / 8 / 12 px |
| spacing | 4, 8, 12, 16, 24, 32, 48 px |

### Typography (load with `next/font/google`)
| Style | Font | Size / line | Notes |
|---|---|---|---|
| Display | Barlow Condensed Bold | 72 / 76 | letter-spacing 2px |
| Heading | Barlow Condensed Bold | 36 / 40 | letter-spacing 1px |
| Title | Barlow Condensed SemiBold | 22 / 26 | |
| Body | Barlow Regular | 15 / 22 | |
| Label | Barlow SemiBold | 12 / 16 | uppercase, letter-spacing 10% |
| Button | Barlow Condensed SemiBold | 18 / 22 | uppercase, letter-spacing 1.5px |
| Mono | JetBrains Mono Medium | 14 / 20 | numbers, HUD values |

## 3. Tech stack

- **Next.js** (latest stable, App Router) + **TypeScript** (strict) + **Tailwind CSS**
- **three** + **@react-three/fiber** + **@react-three/drei** for the 3D scene
- **zustand** for game and UI state; persist progress with `localStorage` (via zustand `persist`)
- **vitest** for unit tests (physics, scoring, target logic)
- **ESLint + Prettier**; use the package manager already in the repo (default `pnpm`, else `npm`)
- Verify current versions and APIs with `npx create-next-app@latest` and official docs; do not guess APIs from memory.

## 4. Folder structure

```
src/
  app/                    # Next.js routes (App Router)
    page.tsx              # Main menu
    play/
      area/page.tsx
      operator/page.tsx
      loadout/page.tsx
      briefing/page.tsx
      mission/page.tsx    # Game screen (client-only canvas)
      results/page.tsx
  components/
    ui/                   # Button, ItemCard, StatBar, Chip, Panel, TopBar
    hud/                  # Scope overlay, wind, range, breath, ammo, detection, spotter
    screens/              # Screen-level compositions
  game/
    scene/                # R3F scene, camera rig, lighting, terrain, scope camera
    entities/             # Npc, Target, Player (components + data)
    systems/              # crowd, shooting, detection, spotter, scoring (plain TS)
    physics/              # ballistics.ts, wind.ts (pure functions, no React)
    data/                 # areas, operators, rifles, parts, missions, tools (typed const data)
    store/                # zustand stores (profile, loadout, mission)
  lib/                    # utils, constants, random (seeded RNG)
  assets/                 # models, textures (see section 7)
docs/
  MVP_PROMPT.md
  design/                 # optional Figma exports
public/models/            # .glb files served statically
```

## 5. Architecture rules

1. **Game logic is plain TypeScript.** Physics, scoring, crowd, target selection and detection live in `src/game/physics` and `src/game/systems` with **no React or Three imports**. They must be unit-tested.
2. **React renders, it does not simulate.** Per-frame updates happen in `useFrame` or system functions, not in React state. Never call `setState` every frame. Use refs and zustand `getState()` / transient subscriptions for fast-changing values.
3. **Fixed timestep for ballistics** (e.g. 1/240 s) so results are deterministic and testable. Rendering interpolates.
4. **Seeded randomness.** All mission randomness (NPC variety, target choice, wind) goes through a seeded RNG so missions are reproducible and testable.
5. **Data-driven content.** Areas, operators, rifles, parts, tools and missions are typed data in `src/game/data`. Adding content must not require changing engine code.
6. **Canvas is client-only.** The mission page loads the 3D scene with `dynamic(() => import(...), { ssr: false })`.
7. **Asset loading goes through one abstraction** (`useModel(id)` / asset registry) so placeholder primitives can be swapped for `.glb` models without touching gameplay code.
8. **Server code is out of scope for the MVP.** No backend, auth or database yet. Persistence is `localStorage` only. Keep stores serialisable so a backend can be added later.

## 6. Game rules (MVP)

- Mission: **find and eliminate the described target** among ~40 walking NPCs in the Frozen Forest area.
- Player flow: Main menu → Area → Operator → Loadout → Briefing → Mission → Results.
- Controls: mouse look, scroll to zoom the scope, **Shift** hold breath, **E** mark target, **Left click** fire, **Esc** pause, **Tab** map.
- Physics: bullet drop (gravity), simple drag, wind drift, hold-breath steadiness, heart-rate sway. Game-tuned values, not a real-world ballistics calculator.
- Risk: shooting a non-target ends the mission; muzzle flash, scope glint and noise raise detection; detection at 100% fails the mission.
- Progression: XP, level-ups, cash, and unlocks stored in `localStorage`.
- Full numeric specs are in `docs/MVP_PROMPT.md`.

## 7. Assets and licensing

- Prefer **CC0** models (Quaternius, Kenney, KayKit, Poly Pizza) and Mixamo animations. Keep a `docs/ASSETS.md` listing every asset: name, source URL, license, author.
- **Never** add assets without a clear license. Never copy branded real-world weapon models or logos. Use fictional / generic designs.
- Start with **placeholder primitives** (capsules for people, boxes for the rifle). Swap in GLB models in a later step.
- Compress GLBs (Draco or meshopt) and keep each character under ~10k triangles.
- Do not commit files over ~5 MB without asking.

## 8. Content and safety rules

- This is a stylised game. Rifle **parts are abstract stat modifiers** (accuracy, range, stability, noise, weight). Do **not** add real-world firearm build, modification, ammunition-making or tactical how-to content.
- No gore. Hits can use a simple fade, ragdoll-free "down" animation and a subtle effect.
- Targets are fictional characters in a fictional setting. Do not use real people's names or likenesses.

## 9. Code conventions

- TypeScript `strict`. No `any` unless commented why.
- Function components, named exports for components, one component per file.
- Tailwind for styling; use CSS variables for tokens; no inline hex colors.
- File names: `kebab-case.ts(x)`; components: `PascalCase`.
- Keep functions small and pure where possible. Comment *why*, not *what*.
- Accessibility: all menus keyboard-navigable, visible focus states, respect `prefers-reduced-motion`, provide a pause menu and volume/sensitivity settings.
- Performance targets (desktop Chrome): **60 FPS** with ~40 NPCs; initial JS bundle for menu pages kept small (the 3D code only loads on `/play/mission`).

## 10. Commands

```bash
pnpm install        # or npm install
pnpm dev            # start dev server
pnpm build          # production build (must pass before finishing a task)
pnpm lint
pnpm test           # vitest
pnpm typecheck      # tsc --noEmit
```

## 11. How to work in this repo

1. **Work in small milestones** from `docs/MVP_PROMPT.md`. Finish one, make sure `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passes, then summarise and wait for confirmation before starting the next one.
2. **Plan first** for any task that touches more than 3 files: show the plan, then implement.
3. **Use the Figma designs** for every screen. Compare your result to the Figma screenshot before calling a screen done.
4. **Ask before** adding a new dependency, changing the folder structure, or adding a backend.
5. **Write tests** for physics, scoring, target selection and crowd logic.
6. **Commit** after each milestone with a clear message (`feat: ...`, `fix: ...`, `chore: ...`). Do not push unless asked.
7. If a requirement is unclear, ask one short question rather than guessing.

## 12. Definition of done (per milestone)

- Matches the relevant Figma screen(s) visually (layout, tokens, typography).
- No TypeScript, lint or console errors; tests pass; production build passes.
- Keyboard accessible; no layout break at 1280×720 and 1920×1080.
- Short summary of what changed and anything left open.