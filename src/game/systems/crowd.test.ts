import { describe, expect, it } from "vitest";
import { getSceneLayout } from "@/game/data/scenes";
import {
  buildWaypointGraph,
  createCrowd,
  crowdCapsules,
  findPath,
  pickNpc,
  stepCrowd,
} from "./crowd";
import { generateCrowd } from "./target";

const layout = getSceneLayout("frozen-forest");
const graph = buildWaypointGraph(layout);
const make = (seed: number) => createCrowd(seed, generateCrowd(seed, 40).appearances, graph, 0);

describe("waypoint graph", () => {
  it("covers the clearing with a connected walkable network away from cabins", () => {
    expect(graph.nodes.length).toBeGreaterThan(40);
    const { clearing } = layout.terrain;
    for (const n of graph.nodes) {
      expect(Math.hypot(n.x - clearing.x, n.z - clearing.z)).toBeLessThanOrEqual(66);
    }
    const reachable = graph.nodes.filter((_, i) => i === 0 || findPath(graph, 0, i).length > 0);
    expect(reachable.length / graph.nodes.length).toBeGreaterThan(0.9);
  });
});

describe("crowd", () => {
  it("walks at 0.8–1.5 m/s and stays in the clearing", () => {
    const c = make(3);
    for (const n of c.npcs) {
      expect(n.speed).toBeGreaterThanOrEqual(0.8);
      expect(n.speed).toBeLessThan(1.5);
    }
    const start = c.npcs.map((n) => [n.x, n.z]);
    for (let i = 0; i < 60 * 30; i++) stepCrowd(c, 1 / 60);
    const moved = c.npcs.filter((n, i) => Math.hypot(n.x - start[i][0], n.z - start[i][1]) > 2);
    expect(moved.length).toBeGreaterThan(30);
    const { clearing } = layout.terrain;
    for (const n of c.npcs) expect(Math.hypot(n.x - clearing.x, n.z - clearing.z)).toBeLessThan(72);
  });

  it("is reproducible for a seed", () => {
    const run = () => {
      const c = make(11);
      for (let i = 0; i < 600; i++) stepCrowd(c, 1 / 60);
      return c.npcs.map((n) => [n.x, n.z, n.state]);
    };
    expect(run()).toEqual(run());
  });

  it("scheduled hits land on time; downed NPCs stop and lose their hit capsule", () => {
    const c = make(4);
    const npc = c.npcs[0];
    npc.scheduled = { at: 0.4, kind: "down" };
    expect(crowdCapsules(c).some((k) => k.id === npc.id)).toBe(false);
    stepCrowd(c, 0.2);
    expect(npc.state).not.toBe("down");
    stepCrowd(c, 0.3);
    expect(npc.state).toBe("down");
    const pos = [npc.x, npc.z];
    stepCrowd(c, 1);
    expect([npc.x, npc.z]).toEqual(pos);
  });

  it("a wounded NPC flees faster than walking pace", () => {
    const c = make(6);
    const npc = c.npcs[1];
    npc.scheduled = { at: 0, kind: "flee" };
    stepCrowd(c, 0.01);
    expect(npc.state).toBe("fleeing");
    const p0 = [npc.x, npc.z];
    for (let i = 0; i < 60; i++) stepCrowd(c, 1 / 60);
    expect(Math.hypot(npc.x - p0[0], npc.z - p0[1])).toBeGreaterThan(2);
  });

  it("picks the NPC under the reticle within 2°", () => {
    const c = make(8);
    const eye = [0, 40, 0] as const;
    const n = c.npcs[5];
    const d = [n.x - eye[0], 1.2 * n.appearance.height - eye[1], n.z - eye[2]];
    const len = Math.hypot(d[0], d[1], d[2]);
    const dir = [d[0] / len, d[1] / len, d[2] / len] as const;
    const picked = pickNpc(c, eye, dir, (2 * Math.PI) / 180, 600);
    expect(picked).not.toBeNull();
    // Looking at the sky picks nobody.
    expect(pickNpc(c, eye, [0, 1, 0], (2 * Math.PI) / 180, 600)).toBeNull();
  });
});
