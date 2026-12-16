import { describe, expect, it } from "vitest";
import { directionHint, regionHint, spotterHint, traitHint } from "./spotter";

const clearing = { x: 0, z: -330 };
const description = {
  coat: "navy",
  accessory: { kind: "hat", value: "beanie" },
  carry: "bag",
} as const;

describe("spotter hints", () => {
  it("narrows the region in the shooter's frame", () => {
    expect(regionHint({ x: 30, z: -360 }, clearing)).toBe(
      "Target is on the far-right side of the clearing.",
    );
    expect(regionHint({ x: -30, z: -300 }, clearing)).toBe(
      "Target is on the near-left side of the clearing.",
    );
    expect(regionHint({ x: 2, z: -332 }, clearing)).toMatch(/middle/);
  });

  it("gives the last known direction", () => {
    expect(directionHint({ x: 0, z: 0, heading: -Math.PI / 2, moving: true })).toBe(
      "Last seen moving right.",
    );
    expect(directionHint({ x: 0, z: 0, heading: Math.PI / 2, moving: true })).toBe(
      "Last seen moving left.",
    );
    expect(directionHint({ x: 0, z: 0, heading: 0, moving: true })).toBe(
      "Last seen moving away from us.",
    );
    expect(directionHint({ x: 0, z: 0, heading: 0, moving: false })).toMatch(/standing still/);
  });

  it("repeats the key traits", () => {
    expect(traitHint(description)).toContain("beanie");
    expect(
      spotterHint(2, { target: { x: 0, z: 0, heading: 0, moving: true }, clearing, description }),
    ).toContain("bag");
  });
});
