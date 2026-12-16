import { describe, expect, it } from "vitest";
import {
  INITIAL_OUTCOME,
  resolveMark,
  resolveShot,
  tickOutcome,
  WOUNDED_WINDOW_S,
} from "./mission-rules";

const T = "npc-7";

describe("resolveShot", () => {
  it("head or torso on the target is a success, revealed when the bullet lands", () => {
    for (const zone of ["head", "torso"] as const) {
      const { outcome, effect } = resolveShot(
        INITIAL_OUTCOME,
        { kind: "target", id: T, zone },
        T,
        3.4,
        4,
      );
      expect(outcome.status).toBe("success");
      expect(outcome.revealAt).toBe(3.4);
      expect(outcome.firstShotHit).toBe(true);
      expect(effect).toBe("target-down");
    }
  });

  it("hitting anyone else fails with wrong target", () => {
    const { outcome, effect } = resolveShot(
      INITIAL_OUTCOME,
      { kind: "target", id: "npc-1", zone: "torso" },
      T,
      1,
      4,
    );
    expect(outcome).toMatchObject({ status: "failed", reason: "wrong-target" });
    expect(effect).toBe("bystander-down");
  });

  it("a miss uses a round and the mission continues", () => {
    const { outcome, effect } = resolveShot(INITIAL_OUTCOME, { kind: "terrain" }, T, 1, 4);
    expect(outcome.status).toBe("active");
    expect(outcome.shotsFired).toBe(1);
    expect(outcome.firstShotHit).toBe(false);
    expect(effect).toBe("miss");
  });

  it("missing the last round fails the mission", () => {
    expect(resolveShot(INITIAL_OUTCOME, null, T, 1, 0).outcome).toMatchObject({
      status: "failed",
      reason: "out-of-ammo",
    });
  });

  it("a leg hit wounds; a second hit succeeds, or the target escapes after 5 s", () => {
    const wounded = resolveShot(INITIAL_OUTCOME, { kind: "target", id: T, zone: "legs" }, T, 2, 4);
    expect(wounded.effect).toBe("target-wounded");
    expect(wounded.outcome.status).toBe("active");
    expect(wounded.outcome.woundedUntil).toBe(2 + WOUNDED_WINDOW_S);

    const finished = resolveShot(wounded.outcome, { kind: "target", id: T, zone: "legs" }, T, 4, 3);
    expect(finished.outcome.status).toBe("success");
    expect(finished.outcome.firstShotHit).toBe(true);

    expect(tickOutcome(wounded.outcome, 6.9).status).toBe("active");
    expect(tickOutcome(wounded.outcome, 7.1)).toMatchObject({
      status: "failed",
      reason: "target-escaped",
    });
  });

  it("ignores shots after the mission has ended", () => {
    const done = resolveShot(
      INITIAL_OUTCOME,
      { kind: "target", id: T, zone: "head" },
      T,
      1,
      4,
    ).outcome;
    expect(resolveShot(done, { kind: "target", id: "npc-2", zone: "head" }, T, 2, 3).outcome).toBe(
      done,
    );
  });
});

describe("resolveMark", () => {
  it("counts correct and wrong marks", () => {
    expect(resolveMark(INITIAL_OUTCOME, T, T)).toMatchObject({
      result: "correct",
      outcome: { markedCorrect: true },
    });
    expect(resolveMark(INITIAL_OUTCOME, "npc-3", T)).toMatchObject({
      result: "wrong",
      outcome: { wrongMarks: 1 },
    });
    expect(resolveMark(INITIAL_OUTCOME, null, T).result).toBe("none");
  });
});
