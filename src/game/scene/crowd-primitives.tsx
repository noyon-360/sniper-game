"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  CapsuleGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { coatOf, DOWN_COLOR, SKIN_TONES } from "@/game/data/npc-traits";
import type { Npc } from "@/game/systems/crowd";
import type { MissionSim } from "@/game/systems/mission-sim";
import type { Appearance } from "@/game/systems/target";
import { ACCESSORIES } from "./npc-accessories";

/**
 * Primitive people: capsule body, sphere head and the shared accessories.
 * One InstancedMesh per part keeps the whole crowd to a handful of draw
 * calls. Used when the "npc" asset is a primitive, and as the fallback while
 * (or if) the character model fails to load.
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
  beanie: { ...ACCESSORIES.beanie, offset: [0, NECK_Y + 0.13, 0] },
  cap: { ...ACCESSORIES.cap, offset: [0, NECK_Y + 0.2, 0] },
  tall: { ...ACCESSORIES.tall, offset: [0, NECK_Y + 0.36, 0] },
  scarf: { ...ACCESSORIES.scarf, offset: [0, NECK_Y - 0.04, 0] },
  briefcase: { ...ACCESSORIES.briefcase, offset: [0.36, 0.62, 0] },
  bag: { ...ACCESSORIES.bag, offset: [0.4, 0.78, 0] },
};
const PART_KEYS = Object.keys(PARTS) as Part[];

const FALL_S = 0.6;
const FADE_S = 1.2;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export interface CrowdPrimitivesProps {
  simRef: RefObject<MissionSim>;
  /** One per NPC, in crowd order (fixed for this mission). */
  appearances: readonly Appearance[];
}

export function CrowdPrimitives({ simRef, appearances }: CrowdPrimitivesProps) {
  const count = appearances.length;
  const meshes = useRef<Partial<Record<Part, InstancedMesh | null>>>({});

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
    </>
  );
}
