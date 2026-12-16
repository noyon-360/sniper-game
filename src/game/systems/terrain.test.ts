import { describe, expect, it } from "vitest";
import { getSceneLayout } from "@/game/data/scenes";
import { createHeightFn, hasLineOfSight, scatterTrees, sniperEye } from "./terrain";

const layout = getSceneLayout("frozen-forest");
const heightAt = createHeightFn(layout.terrain);
const { clearing } = layout.terrain;

describe("createHeightFn", () => {
  it("is deterministic for the same config", () => {
    const other = createHeightFn(layout.terrain);
    for (const [x, z] of [
      [0, 0],
      [120, -400],
      [-500, -900],
    ]) {
      expect(other(x, z)).toBe(heightAt(x, z));
    }
  });

  it("keeps the clearing flat", () => {
    const level = heightAt(clearing.x, clearing.z);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      for (const r of [10, 40, clearing.radius - 1]) {
        const h = heightAt(clearing.x + Math.cos(a) * r, clearing.z + Math.sin(a) * r);
        expect(Math.abs(h - level)).toBeLessThan(1e-6);
      }
    }
  });

  it("puts the sniper ridge well above the clearing", () => {
    expect(heightAt(0, 0) - heightAt(clearing.x, clearing.z)).toBeGreaterThan(20);
  });
});

describe("line of sight", () => {
  it("the sniper can see the whole clearing", () => {
    const eye = sniperEye(layout, heightAt);
    const level = heightAt(clearing.x, clearing.z);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
      for (const r of [0, 30, 60]) {
        const x = clearing.x + Math.cos(a) * r;
        const z = clearing.z + Math.sin(a) * r;
        // A standing person's chest height.
        expect(hasLineOfSight(heightAt, eye, [x, level + 1.3, z])).toBe(true);
      }
    }
  });

  it("detects blocked lines", () => {
    expect(hasLineOfSight(heightAt, [0, -100, 0], [0, -100, -300])).toBe(false);
  });
});

describe("scatterTrees", () => {
  const trees = scatterTrees(layout, heightAt);

  it("places the configured number of trees plus accents", () => {
    expect(trees.length).toBe(layout.trees.count + layout.trees.accents.length);
  });

  it("keeps random trees out of the clearing and off the road", () => {
    const random = trees.slice(0, layout.trees.count);
    for (const t of random) {
      expect(Math.hypot(t.x - clearing.x, t.z - clearing.z)).toBeGreaterThanOrEqual(
        layout.trees.clearingMargin,
      );
      expect(Math.abs(t.z - layout.road.z)).toBeGreaterThanOrEqual(
        layout.road.width / 2 + layout.trees.roadMargin,
      );
    }
  });

  it("sits trees on the terrain", () => {
    for (const t of trees.slice(0, 20)) expect(t.y).toBe(heightAt(t.x, t.z));
  });

  it("is deterministic", () => {
    expect(scatterTrees(layout, heightAt)).toEqual(trees);
  });
});
