"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { BufferAttribute, BufferGeometry, type Points } from "three";
import type { MissionSim } from "@/game/systems/mission-sim";
import { createRng } from "@/lib/random";

export interface SnowProps {
  count: number;
  center: readonly [number, number, number];
  box: { x: number; y: number; z: number };
  /** Flakes drift with the sim's live wind — the same vector the ballistics use. */
  simRef: RefObject<MissionSim>;
  color: string;
}

/**
 * Snowfall around the target area. Placed where the scope looks, so flakes
 * read at distance; they drift with the same wind vector the ballistics use.
 */
export function Snow({ count, center, box, simRef, color }: SnowProps) {
  const { geometry, fall } = useMemo(() => {
    const rng = createRng(99);
    const positions = new Float32Array(count * 3);
    const fallSpeed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = center[0] + rng.range(-box.x / 2, box.x / 2);
      positions[i * 3 + 1] = center[1] + rng.range(0, box.y);
      positions[i * 3 + 2] = center[2] + rng.range(-box.z / 2, box.z / 2);
      fallSpeed[i] = rng.range(0.7, 1.4);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    return { geometry: g, fall: fallSpeed };
  }, [count, center, box]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const points = useRef<Points>(null);

  useFrame((_, delta) => {
    if (!points.current) return;
    const dt = Math.min(delta, 0.1);
    // Mutate through the ref: the buffer is updated in place every frame.
    const attr = points.current.geometry.attributes.position as BufferAttribute;
    const p = attr.array as Float32Array;
    const { x: wx, z: wz } = simRef.current.windNow;
    const [minX, maxX] = [center[0] - box.x / 2, center[0] + box.x / 2];
    const [minZ, maxZ] = [center[2] - box.z / 2, center[2] + box.z / 2];
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      p[o] += wx * dt;
      p[o + 1] -= fall[i] * dt;
      p[o + 2] += wz * dt;
      // Wrap around the box so the density stays constant.
      if (p[o] > maxX) p[o] -= box.x;
      else if (p[o] < minX) p[o] += box.x;
      if (p[o + 2] > maxZ) p[o + 2] -= box.z;
      else if (p[o + 2] < minZ) p[o + 2] += box.z;
      if (p[o + 1] < center[1]) p[o + 1] += box.y;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        color={color}
        size={0.14}
        sizeAttenuation
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}
