import { describe, expect, it } from "vitest";
import { AMMO_PER_MISSION, BOLT_CYCLE_S } from "@/lib/constants";
import { aimProfile } from "./aim";
import {
  consumeFire,
  createMissionSim,
  queueFire,
  setHoldInput,
  stepMissionSim,
  viewAngles,
} from "./mission-sim";
import { aimAnglesTo, forwardFromAngles } from "./scope";

const profile = aimProfile({
  rifleStability: 78,
  rifleWeight: 59,
  steadiness: 82,
  stamina: 74,
  coldEffect: 0.8,
});

describe("mission sim", () => {
  it("is reproducible for a seed", () => {
    const run = () => {
      const s = createMissionSim({
        seed: 9,
        baseWindMps: 6,
        look: { yaw: 0, pitch: 0 },
        eye: [0, 40, 0],
      });
      for (let i = 0; i < 300; i++) stepMissionSim(s, 1 / 60, profile);
      return { wind: s.windNow, offset: s.offset };
    };
    expect(run()).toEqual(run());
  });

  it("fires at most once per bolt cycle and runs out of ammo", () => {
    const s = createMissionSim({
      seed: 1,
      baseWindMps: 6,
      look: { yaw: 0, pitch: 0 },
      eye: [0, 40, 0],
    });
    let fired = 0;
    for (let i = 0; i < 60 * 20; i++) {
      queueFire(s);
      if (consumeFire(s) !== null) fired++;
      stepMissionSim(s, 1 / 60, profile);
      if (i === Math.floor(60 * BOLT_CYCLE_S) - 2) expect(fired).toBe(1);
    }
    expect(fired).toBe(AMMO_PER_MISSION);
    expect(s.ammo).toBe(0);
  });

  it("holding breath shrinks the reticle offset", () => {
    const wander = (hold: boolean) => {
      const s = createMissionSim({
        seed: 3,
        baseWindMps: 6,
        look: { yaw: 0, pitch: 0 },
        eye: [0, 40, 0],
      });
      setHoldInput(s, hold);
      let max = 0;
      for (let i = 0; i < 180; i++) {
        stepMissionSim(s, 1 / 60, profile);
        if (i > 60) max = Math.max(max, Math.abs(viewAngles(s).yaw));
      }
      return max;
    };
    expect(wander(true)).toBeLessThan(wander(false) * 0.5);
  });
});

describe("aim angles", () => {
  it("forwardFromAngles inverts aimAnglesTo", () => {
    const eye = [0, 40, 0] as const;
    const target = [30, 5, -330] as const;
    const f = forwardFromAngles(aimAnglesTo(eye, target));
    const d = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
    const len = Math.hypot(d[0], d[1], d[2]);
    f.forEach((c, i) => expect(c).toBeCloseTo(d[i] / len, 9));
  });
});
