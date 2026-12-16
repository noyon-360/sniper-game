"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferGeometry,
  Line,
  LineBasicMaterial,
  Vector3,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { SCENE_COLORS } from "@/game/data/scenes";
import { shotMetrics, simulateShot, type Vec3 } from "@/game/physics/ballistics";
import { useMissionStore, type ShotSummary } from "@/game/store/mission-store";
import { consumeFire, viewAngles, type MissionSim } from "@/game/systems/mission-sim";
import { forwardFromAngles } from "@/game/systems/scope";
import { applyDispersion, type BallisticProfile } from "@/game/systems/shooting";
import { playShot } from "@/lib/audio";
import { createRng } from "@/lib/random";

export interface ShooterProps {
  simRef: RefObject<MissionSim>;
  eye: readonly [number, number, number];
  ballistics: BallisticProfile;
  heightAt: (x: number, z: number) => number;
}

interface ShotFx {
  path: Vec3[];
  pathDt: number;
  flightTime: number;
  /** Wall-clock start (scene clock) — effects play in real time. */
  start: number;
  impact: Vec3 | null;
}

/** Tracer hidden this close to the muzzle so it never smears across the scope. */
const TRACER_MIN_DIST = 40;
const PUFF_GROW_S = 0.3;
const PUFF_FADE_S = 1.6;

/**
 * Turns queued trigger pulls into simulated shots: runs `simulateShot`, plays
 * the report, animates a tracer, marks the impact, and (debug) draws the path.
 */
export function Shooter({ simRef, eye, ballistics, heightAt }: ShooterProps) {
  const tracer = useRef<Mesh>(null);
  const puff = useRef<Mesh>(null);
  const mark = useRef<Mesh>(null);
  const pathLine = useRef<Line>(null);
  const fx = useRef<ShotFx | null>(null);
  const debugOverlay = useMissionStore((s) => s.debugOverlay);

  const line = useMemo(
    () =>
      new Line(
        new BufferGeometry(),
        new LineBasicMaterial({ color: SCENE_COLORS.debugPath, fog: false, depthTest: false }),
      ),
    [],
  );
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as LineBasicMaterial).dispose();
    },
    [line],
  );

  useFrame((state) => {
    const sim = simRef.current;
    const now = state.clock.elapsedTime;

    // Aim direction is read before consumeFire adds recoil.
    const aimDir = forwardFromAngles(viewAngles(sim));
    const shotIndex = consumeFire(sim);
    if (shotIndex !== null) {
      const dir = applyDispersion(
        aimDir,
        ballistics.dispersionRad,
        createRng((sim.seed + 7919 * (shotIndex + 1)) >>> 0),
      );
      const w = sim.windNow;
      const result = simulateShot({
        origin: eye,
        direction: dir,
        muzzleVelocity: ballistics.muzzleVelocity,
        dragK: ballistics.dragK,
        wind: [w.x * ballistics.windGain, 0, w.z * ballistics.windGain],
        heightAt,
      });
      const m = shotMetrics(eye, aimDir, result.end);
      const summary: ShotSummary = {
        index: shotIndex,
        distanceM: result.distance,
        flightTimeS: result.flightTime,
        dropM: m.dropM,
        dropMil: m.dropMil,
        driftM: m.driftM,
        driftMil: m.driftMil,
        muzzleVelocity: ballistics.muzzleVelocity,
        hit:
          result.hit?.kind === "target"
            ? { id: result.hit.id, zone: result.hit.zone }
            : (result.hit?.kind ?? "none"),
      };
      useMissionStore.getState().recordShot(summary, sim.ammo);
      playShot(ballistics.suppressed);

      fx.current = {
        path: result.path,
        pathDt: result.pathDt,
        flightTime: result.flightTime,
        start: now,
        impact: result.hit ? result.end : null,
      };
      if (pathLine.current) {
        const old = pathLine.current.geometry;
        pathLine.current.geometry = new BufferGeometry().setFromPoints(
          result.path.map((p) => new Vector3(p[0], p[1], p[2])),
        );
        old.dispose();
      }
      if (puff.current) puff.current.visible = false;
    }

    if (fx.current && tracer.current && puff.current && mark.current) {
      animateFx(fx.current, tracer.current, puff.current, mark.current, now, eye);
    }
  });

  return (
    <>
      <mesh ref={tracer} visible={false} frustumCulled={false}>
        <boxGeometry args={[0.07, 0.07, 5]} />
        <meshBasicMaterial color={SCENE_COLORS.tracer} fog={false} transparent opacity={0.9} />
      </mesh>
      <mesh ref={puff} visible={false}>
        <sphereGeometry args={[0.45, 10, 8]} />
        <meshBasicMaterial color={SCENE_COLORS.impactPuff} transparent depthWrite={false} />
      </mesh>
      <mesh ref={mark} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.28, 12]} />
        <meshBasicMaterial color={SCENE_COLORS.impactMark} />
      </mesh>
      <primitive object={line} ref={pathLine} visible={debugOverlay} frustumCulled={false} />
    </>
  );
}

/** Advances the tracer and impact effects for the current shot. */
function animateFx(
  f: ShotFx,
  tr: Mesh,
  pf: Mesh,
  mk: Mesh,
  now: number,
  eye: readonly [number, number, number],
) {
  const elapsed = now - f.start;

  // Tracer: interpolate along the recorded path in real time.
  if (elapsed < f.flightTime) {
    const i = Math.min(f.path.length - 2, Math.floor(elapsed / f.pathDt));
    const a = f.path[i];
    const b = f.path[i + 1];
    const k = Math.min(1, (elapsed - i * f.pathDt) / f.pathDt);
    tr.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    tr.lookAt(b[0], b[1], b[2]);
    const fromEye = Math.hypot(tr.position.x - eye[0], tr.position.z - eye[2]);
    tr.visible = fromEye > TRACER_MIN_DIST;
  } else {
    tr.visible = false;
  }

  // Impact: snow puff that grows and fades, plus a mark left on the ground.
  if (f.impact && elapsed >= f.flightTime) {
    const t = elapsed - f.flightTime;
    const [x, y, z] = f.impact;
    mk.position.set(x, y + 0.03, z);
    mk.visible = true;
    if (t < PUFF_FADE_S) {
      pf.position.set(x, y + 0.2, z);
      pf.scale.setScalar(0.3 + Math.min(1, t / PUFF_GROW_S) * 1.1);
      (pf.material as MeshBasicMaterial).opacity = 0.85 * (1 - t / PUFF_FADE_S);
      pf.visible = true;
    } else {
      pf.visible = false;
    }
  }
}
