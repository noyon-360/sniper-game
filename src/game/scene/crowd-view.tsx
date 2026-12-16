"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Mesh,
} from "three";
import {
  carryOf,
  coatOf,
  DOWN_COLOR,
  HAT_COLOR,
  MARK_RING_COLOR,
  scarfOf,
  SKIN_TONES,
} from "@/game/data/npc-traits";
import type { Npc } from "@/game/systems/crowd";
import type { MissionSim } from "@/game/systems/mission-sim";
import type { Appearance } from "@/game/systems/target";

/**
 * Placeholder people ("npc" in the asset registry): capsule body, sphere head
 * and primitives for hats, scarves and carried items. Accessories are
 * deliberately oversized (stylised) so they read through an 8x scope at
 * 300+ m — identification is the core of the game. One InstancedMesh
 * per part keeps the whole crowd to a handful of draw calls; swapping in GLB
 * models only touches this file.
 */
type Part = "body" | "head" | "beanie" | "cap" | "tall" | "scarf" | "briefcase" | "bag";

interface PartSpec {
  geometry: () => BufferGeometry;
  /** Local transform relative to the feet (before height scaling). */
  offset: [number, number, number];
  /** Which NPCs show this part, and in what colour. */
  color: (a: Appearance) => string | null;
}

const BODY_R = 0.22;
const BODY_LEN = 1.1;
const NECK_Y = BODY_LEN + BODY_R * 2;

const PARTS: Record<Part, PartSpec> = {
  body: {
    geometry: () => new CapsuleGeometry(BODY_R, BODY_LEN, 4, 8),
    offset: [0, BODY_R + BODY_LEN / 2, 0],
    color: (a) => coatOf(a.coat).color,
  },
  head: {
    geometry: () => new SphereGeometry(0.12, 10, 8),
    offset: [0, NECK_Y + 0.1, 0],
    color: (a) => SKIN_TONES[a.skin] ?? SKIN_TONES[0],
  },
  beanie: {
    geometry: () => new SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    offset: [0, NECK_Y + 0.13, 0],
    color: (a) => (a.hat === "beanie" ? HAT_COLOR : null),
  },
  cap: {
    geometry: () => new CylinderGeometry(0.22, 0.22, 0.07, 10).translate(0, 0, -0.06),
    offset: [0, NECK_Y + 0.2, 0],
    color: (a) => (a.hat === "cap" ? HAT_COLOR : null),
  },
  tall: {
    geometry: () => new CylinderGeometry(0.14, 0.15, 0.42, 10),
    offset: [0, NECK_Y + 0.36, 0],
    color: (a) => (a.hat === "tall" ? HAT_COLOR : null),
  },
  scarf: {
    geometry: () => new TorusGeometry(0.19, 0.1, 6, 12).rotateX(Math.PI / 2),
    offset: [0, NECK_Y - 0.04, 0],
    color: (a) => (a.scarf === "none" ? null : scarfOf(a.scarf).color),
  },
  briefcase: {
    geometry: () => new BoxGeometry(0.14, 0.42, 0.6),
    offset: [0.36, 0.62, 0],
    color: (a) => (a.carry === "briefcase" ? carryOf("briefcase").color : null),
  },
  bag: {
    geometry: () => new BoxGeometry(0.3, 0.52, 0.44),
    offset: [0.4, 0.78, 0],
    color: (a) => (a.carry === "bag" ? carryOf("bag").color : null),
  },
};
const PART_KEYS = Object.keys(PARTS) as Part[];

const FALL_S = 0.6;
const FADE_S = 1.2;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export interface CrowdViewProps {
  simRef: RefObject<MissionSim>;
  /** One per NPC, in crowd order (fixed for this mission). */
  appearances: readonly Appearance[];
}

export function CrowdView({ simRef, appearances }: CrowdViewProps) {
  const count = appearances.length;
  const meshes = useRef<Partial<Record<Part, InstancedMesh | null>>>({});
  const ring = useRef<Mesh>(null);

  const geometries = useMemo(
    () =>
      Object.fromEntries(PART_KEYS.map((k) => [k, PARTS[k].geometry()])) as Record<
        Part,
        BufferGeometry
      >,
    [],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);

  // Base colours per instance; downed NPCs fade towards grey each frame.
  const baseColors = useMemo(
    () =>
      Object.fromEntries(
        PART_KEYS.map((k) => [k, appearances.map((a) => new Color(PARTS[k].color(a) ?? "#000"))]),
      ) as Record<Part, Color[]>,
    [appearances],
  );

  useLayoutEffect(() => {
    for (const k of PART_KEYS) {
      const m = meshes.current[k];
      if (!m) continue;
      appearances.forEach((_, i) => m.setColorAt(i, baseColors[k][i]));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [appearances, baseColors]);

  const tmp = useMemo(
    () => ({
      base: new Matrix4(),
      local: new Matrix4(),
      out: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(0, 0, 0, "YXZ"),
      p: new Vector3(),
      s: new Vector3(),
      c: new Color(),
      down: new Color(DOWN_COLOR),
    }),
    [],
  );

  useFrame(() => {
    const crowd = simRef.current.crowd;
    if (!crowd) return;
    const { base, local, out, q, e, p, s, c, down } = tmp;
    crowd.npcs.forEach((n: Npc, i) => {
      const h = n.appearance.height;
      const walking = n.state === "walking" || n.state === "fleeing";
      const bob = walking ? Math.abs(Math.sin(n.walkPhase)) * 0.04 : 0;
      const fall = n.state === "down" ? Math.min(1, n.downT / FALL_S) * (Math.PI / 2) : 0;
      e.set(-fall, n.heading, 0, "YXZ");
      q.setFromEuler(e);
      p.set(n.x, crowd.groundY + bob, n.z);
      s.set(h, h, h);
      base.compose(p, q, s);
      const fade = n.state === "down" ? Math.min(1, n.downT / FADE_S) : 0;

      for (const k of PART_KEYS) {
        const m = meshes.current[k];
        if (!m) continue;
        if (PARTS[k].color(n.appearance) === null) {
          m.setMatrixAt(i, HIDDEN);
          continue;
        }
        const [ox, oy, oz] = PARTS[k].offset;
        local.makeTranslation(ox, oy, oz);
        out.multiplyMatrices(base, local);
        m.setMatrixAt(i, out);
        if (fade > 0) {
          c.copy(baseColors[k][i]).lerp(down, fade * 0.8);
          m.setColorAt(i, c);
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
      }
    });
    for (const k of PART_KEYS) {
      const m = meshes.current[k];
      if (m) m.instanceMatrix.needsUpdate = true;
    }

    // Subtle ring under a correctly marked target.
    const r = ring.current;
    if (r) {
      const marked = crowd.npcs.find((n) => n.id === simRef.current.markedId);
      r.visible = !!marked && marked.state !== "down";
      if (marked) r.position.set(marked.x, crowd.groundY + 0.04, marked.z);
    }
  });

  if (count === 0) return null;

  return (
    <>
      {PART_KEYS.map((k) => (
        <instancedMesh
          key={k}
          ref={(m: InstancedMesh | null) => {
            meshes.current[k] = m;
          }}
          args={[geometries[k], undefined, count]}
          frustumCulled={false}
        >
          <meshLambertMaterial />
        </instancedMesh>
      ))}
      <mesh ref={ring} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.7, 24]} />
        <meshBasicMaterial color={MARK_RING_COLOR} transparent opacity={0.8} />
      </mesh>
    </>
  );
}
