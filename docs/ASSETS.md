# Assets

Every third-party asset (model, texture, sound, font file) must be listed here with a clear license before it is committed. See CLAUDE.md §7.

Fonts are loaded via `next/font/google` (Barlow, Barlow Condensed, JetBrains Mono — all SIL Open Font License 1.1) and self-hosted at build time.

| Name                                 | Type                                  | Source URL                                         | License                                                 | Author                  | Notes                                                                                                            |
| ------------------------------------ | ------------------------------------- | -------------------------------------------------- | ------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Civilian (rigged NPC, Idle/Walk/Run) | 3D model `public/models/civilian.glb` | Generated in-repo by `scripts/build-npc-model.mjs` | Original work for this project (no third-party content) | Overwatch Ghost project | 604 triangles, 119 KiB, uncompressed (too small to benefit). Regenerate with `node scripts/build-npc-model.mjs`. |

## Swapping in a third-party character pack

The crowd reads everything about the character from the `npc` entry in `src/game/assets/registry.ts` (`CharacterRig`). To use a CC0 pack (for example Quaternius or Kenney animated characters):

1. Download the pack **from the author's own site** and keep its license file. Add a row above with name, source URL, license and author.
2. Export or convert one character to `.glb` with **Idle, Walk and Run** clips. Each walk/run clip should be one gait cycle, because the game drives clip time from the crowd's walk phase.
3. Keep it under ~10k triangles and compress it with meshopt (the game loads meshopt with three's bundled decoder, so no CDN is needed). For example: `npx @gltf-transform/cli optimize in.glb public/models/<name>.glb --compress meshopt`.
4. Add a `CharacterRig` with:
   - the `url`
   - a `scale` that makes the model 1.76 m tall
   - a `yaw` (`Math.PI` if the model faces +Z)
   - the rig's bone names for head, neck, hips and right hand
   - the clip names
   - the material names to tint for coat and skin
   - accessory offsets (metres from each bone, in the character's frame)
5. Point `npc` at it. If the file fails to load, the game falls back to the placeholder crowd and logs a warning.

Mixamo animations are not used: they need an Adobe account and their terms don't allow redistributing the raw files.
