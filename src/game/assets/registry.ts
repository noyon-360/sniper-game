/**
 * Asset registry (CLAUDE.md §5.7). Every 3D thing the scene draws has an id
 * here. Today they are all placeholder primitives; swapping one for a `.glb`
 * means changing its entry to `{ kind: "glb", url }` and teaching its view
 * component to load it — gameplay code never references files directly.
 */
export type AssetId = "pine-tree" | "cabin" | "well" | "road" | "npc";

export type AssetEntry = { kind: "primitive" } | { kind: "glb"; url: string; scale?: number };

export const ASSET_REGISTRY: Readonly<Record<AssetId, AssetEntry>> = {
  "pine-tree": { kind: "primitive" },
  cabin: { kind: "primitive" },
  well: { kind: "primitive" },
  road: { kind: "primitive" },
  npc: { kind: "primitive" },
};

export function getAsset(id: AssetId): AssetEntry {
  return ASSET_REGISTRY[id];
}
