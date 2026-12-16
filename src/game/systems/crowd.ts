import type { SceneLayout } from "@/game/data/scenes";
import type { CapsuleTarget } from "@/game/physics/ballistics";
import { createRng, type Rng } from "@/lib/random";
import type { Appearance } from "./target";

/** Seeded walking crowd on a waypoint graph (MVP_PROMPT §6.7). Pure TS. */

export interface WaypointGraph {
  nodes: { x: number; z: number }[];
  edges: number[][];
}

export type NpcState = "walking" | "paused" | "fleeing" | "down";

export interface Npc {
  id: string;
  appearance: Appearance;
  x: number;
  z: number;
  /** Facing, radians (0 = facing −Z, matching the camera's yaw convention). */
  heading: number;
  speed: number;
  /** Remaining waypoint indices to walk. */
  path: number[];
  node: number;
  pauseS: number;
  walkPhase: number;
  state: NpcState;
  /** Seconds since going down (drives the fall/fade animation). */
  downT: number;
  fleeS: number;
  /** A hit lands when the bullet arrives, not when it is fired. */
  scheduled: { at: number; kind: "down" | "flee" } | null;
}

export interface CrowdState {
  graph: WaypointGraph;
  npcs: Npc[];
  groundY: number;
  t: number;
  rng: Rng;
}

export const NPC_HEIGHT_M = 1.76;
export const NPC_RADIUS_M = 0.3;
export const NPC_HEAD_RADIUS_M = 0.12;
export const FLEE_SPEED_MPS = 3.2;
const PAUSE_RANGE_S: [number, number] = [1, 6];
const SPEED_RANGE: [number, number] = [0.8, 1.5];
const TURN_RATE = 4;

/* ---------- waypoint graph ---------- */

interface Box {
  x: number;
  z: number;
  rotation: number;
  hw: number;
  hd: number;
}

function insideBox(b: Box, x: number, z: number): boolean {
  const c = Math.cos(-b.rotation);
  const s = Math.sin(-b.rotation);
  const dx = x - b.x;
  const dz = z - b.z;
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) < b.hw && Math.abs(lz) < b.hd;
}

/**
 * Jittered grid of walkable points inside the clearing, linked to nearby
 * points when the straight path clears cabins and the well.
 */
export function buildWaypointGraph(
  layout: SceneLayout,
  spacing = 13,
  maxRadius = 66,
): WaypointGraph {
  const rng = createRng(layout.terrain.seed + 211);
  const { clearing } = layout.terrain;
  const blockers: Box[] = [
    ...layout.cabins.map((c) => ({
      x: c.x,
      z: c.z,
      rotation: c.rotation,
      hw: c.w / 2 + 2,
      hd: c.d / 2 + 2,
    })),
    { x: layout.well.x, z: layout.well.z, rotation: 0, hw: 2.5, hd: 2.5 },
  ];
  const blocked = (x: number, z: number) => blockers.some((b) => insideBox(b, x, z));

  const nodes: { x: number; z: number }[] = [];
  for (let gx = -maxRadius; gx <= maxRadius; gx += spacing) {
    for (let gz = -maxRadius; gz <= maxRadius; gz += spacing) {
      const x = clearing.x + gx + rng.range(-3, 3);
      const z = clearing.z + gz + rng.range(-3, 3);
      if (Math.hypot(x - clearing.x, z - clearing.z) > maxRadius) continue;
      if (blocked(x, z)) continue;
      nodes.push({ x, z });
    }
  }

  const reach = spacing * 1.6;
  const edges = nodes.map(() => [] as number[]);
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) > reach) continue;
      let clear = true;
      for (let k = 1; k < 10 && clear; k++) {
        const t = k / 10;
        if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) clear = false;
      }
      if (clear) {
        edges[i].push(j);
        edges[j].push(i);
      }
    }
  }
  return { nodes, edges };
}

/** Breadth-first path from `from` to `to` (excluding `from`); [] if unreachable. */
export function findPath(g: WaypointGraph, from: number, to: number): number[] {
  if (from === to) return [];
  const prev = new Array<number>(g.nodes.length).fill(-1);
  prev[from] = from;
  const queue = [from];
  while (queue.length) {
    const n = queue.shift()!;
    if (n === to) break;
    for (const m of g.edges[n]) {
      if (prev[m] === -1) {
        prev[m] = n;
        queue.push(m);
      }
    }
  }
  if (prev[to] === -1) return [];
  const path: number[] = [];
  for (let n = to; n !== from; n = prev[n]) path.push(n);
  return path.reverse();
}

/* ---------- crowd ---------- */

export function createCrowd(
  seed: number,
  appearances: readonly Appearance[],
  graph: WaypointGraph,
  groundY: number,
): CrowdState {
  const rng = createRng((seed ^ 0xa11ce) >>> 0);
  // Only nodes in the largest connected set are usable.
  const usable = largestComponent(graph);
  const npcs: Npc[] = appearances.map((appearance, i) => {
    const node = rng.pick(usable);
    const n = graph.nodes[node];
    const npc: Npc = {
      id: `npc-${i}`,
      appearance,
      x: n.x + rng.range(-1, 1),
      z: n.z + rng.range(-1, 1),
      heading: rng.range(0, Math.PI * 2),
      speed: rng.range(...SPEED_RANGE),
      path: [],
      node,
      pauseS: rng.range(0, 3),
      walkPhase: rng.range(0, Math.PI * 2),
      state: "paused",
      downT: 0,
      fleeS: 0,
      scheduled: null,
    };
    return npc;
  });
  return { graph, npcs, groundY, t: 0, rng };
}

function largestComponent(g: WaypointGraph): number[] {
  const seen = new Array<boolean>(g.nodes.length).fill(false);
  let best: number[] = [];
  for (let s = 0; s < g.nodes.length; s++) {
    if (seen[s]) continue;
    const comp: number[] = [];
    const stack = [s];
    seen[s] = true;
    while (stack.length) {
      const n = stack.pop()!;
      comp.push(n);
      for (const m of g.edges[n]) {
        if (!seen[m]) {
          seen[m] = true;
          stack.push(m);
        }
      }
    }
    if (comp.length > best.length) best = comp;
  }
  return best;
}

function newDestination(c: CrowdState, npc: Npc, farthest = false): void {
  const { graph, rng } = c;
  let dest = npc.node;
  if (farthest) {
    let bestD = -1;
    for (let i = 0; i < graph.nodes.length; i++) {
      const d = Math.hypot(graph.nodes[i].x - npc.x, graph.nodes[i].z - npc.z);
      if (d > bestD && findPath(graph, npc.node, i).length) {
        bestD = d;
        dest = i;
      }
    }
  } else {
    for (let tries = 0; tries < 8 && dest === npc.node; tries++) {
      const cand = rng.int(0, graph.nodes.length - 1);
      if (findPath(graph, npc.node, cand).length) dest = cand;
    }
  }
  npc.path = findPath(graph, npc.node, dest);
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function stepCrowd(c: CrowdState, dt: number): void {
  c.t += dt;
  for (const npc of c.npcs) {
    if (npc.scheduled && c.t >= npc.scheduled.at) {
      if (npc.scheduled.kind === "down") {
        npc.state = "down";
        npc.downT = 0;
      } else {
        npc.state = "fleeing";
        npc.fleeS = 5;
        newDestination(c, npc, true);
      }
      npc.scheduled = null;
    }

    if (npc.state === "down") {
      npc.downT += dt;
      continue;
    }

    if (npc.state === "paused") {
      npc.pauseS -= dt;
      if (npc.pauseS <= 0) {
        newDestination(c, npc);
        npc.state = npc.path.length ? "walking" : "paused";
        if (!npc.path.length) npc.pauseS = c.rng.range(...PAUSE_RANGE_S);
      }
      continue;
    }

    const fleeing = npc.state === "fleeing";
    if (fleeing) {
      npc.fleeS -= dt;
      if (npc.fleeS <= 0) npc.state = "walking";
    }
    if (!npc.path.length) {
      if (fleeing) newDestination(c, npc, true);
      else {
        npc.state = "paused";
        npc.pauseS = c.rng.range(...PAUSE_RANGE_S);
        continue;
      }
    }
    const target = c.graph.nodes[npc.path[0]];
    if (!target) continue;
    const dx = target.x - npc.x;
    const dz = target.z - npc.z;
    const dist = Math.hypot(dx, dz);
    const speed = fleeing ? FLEE_SPEED_MPS : npc.speed;
    if (dist < 0.3) {
      npc.node = npc.path.shift()!;
      continue;
    }
    const step = Math.min(dist, speed * dt);
    npc.x += (dx / dist) * step;
    npc.z += (dz / dist) * step;
    const want = Math.atan2(-dx, -dz);
    npc.heading += wrapAngle(want - npc.heading) * Math.min(1, dt * TURN_RATE);
    npc.walkPhase += dt * speed * 5;
  }
}

/** Hit capsules for everyone still standing. */
export function crowdCapsules(c: CrowdState): CapsuleTarget[] {
  return c.npcs
    .filter((n) => n.state !== "down" && n.scheduled?.kind !== "down")
    .map((n) => ({
      id: n.id,
      x: n.x,
      y: c.groundY,
      z: n.z,
      height: NPC_HEIGHT_M * n.appearance.height,
      radius: NPC_RADIUS_M,
      headRadius: NPC_HEAD_RADIUS_M,
    }));
}

/**
 * NPC nearest the aim direction within `maxAngleRad` and `maxRange`
 * (used for marking with E). Measured to the chest.
 */
export function pickNpc(
  c: CrowdState,
  eye: readonly [number, number, number],
  dir: readonly [number, number, number],
  maxAngleRad: number,
  maxRange: number,
): Npc | null {
  let best: Npc | null = null;
  let bestAngle = maxAngleRad;
  for (const n of c.npcs) {
    if (n.state === "down") continue;
    const dx = n.x - eye[0];
    const dy = c.groundY + 1.2 * n.appearance.height - eye[1];
    const dz = n.z - eye[2];
    const d = Math.hypot(dx, dy, dz);
    if (d > maxRange || d === 0) continue;
    const cos = (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d;
    const angle = Math.acos(Math.min(1, Math.max(-1, cos)));
    if (angle <= bestAngle) {
      bestAngle = angle;
      best = n;
    }
  }
  return best;
}
